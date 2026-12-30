import test from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import type { IncomingMessage } from "node:http";
import { mkdtemp, rm } from "node:fs/promises";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Readable } from "node:stream";
import { MAX_BODY_BYTES_ERROR, parseMaxBodyBytes } from "../src/config.js";
import { DEFAULT_MAX_BODY_BYTES, readJsonBody } from "../src/http.js";
import { listenArtifactsServer } from "../src/server.js";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const entry = path.join(pkgRoot, "src", "index.ts");
const TOKEN = "test-shared-token-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const invalidValues = ["", " ", "0", "-1", "1.5", "abc", "NaN", "Infinity", "50MB", "9007199254740992"];

function request(text: string): IncomingMessage {
  return Readable.from([Buffer.from(text)]) as unknown as IncomingMessage;
}

test("default request body limit is 50 MiB when the environment variable is unset", () => {
  assert.equal(DEFAULT_MAX_BODY_BYTES, 50 * 1024 * 1024);
  assert.equal(parseMaxBodyBytes(undefined), 50 * 1024 * 1024);
});

test("environment variable overrides the request body limit", () => {
  assert.equal(parseMaxBodyBytes("1"), 1);
  assert.equal(parseMaxBodyBytes("10485760"), 10 * 1024 * 1024);
  assert.equal(parseMaxBodyBytes("83886080"), 80 * 1024 * 1024);
});

test("invalid request body limit values are rejected", () => {
  for (const value of invalidValues) {
    assert.throws(() => parseMaxBodyBytes(value), { message: MAX_BODY_BYTES_ERROR }, JSON.stringify(value));
  }
});

test("body reader accepts the exact limit and rejects larger bodies", async () => {
  const text = JSON.stringify({ ok: true });
  const bytes = Buffer.byteLength(text);
  assert.deepEqual(await readJsonBody(request(text)), { ok: true });
  assert.deepEqual(await readJsonBody(request(text), bytes), { ok: true });
  await assert.rejects(readJsonBody(request(text), bytes - 1), /request body too large/);
});

test("server applies a custom request body limit to both write endpoints", async () => {
  const dataDir = await mkdtemp(path.join(tmpdir(), "edges-artifacts-limit-"));
  const small = JSON.stringify({
    publish: false,
    files: [{ path: "index.html", content: "ok" }],
  });
  const listening = await listenArtifactsServer({
    token: TOKEN,
    dataDir,
    baseUrl: "http://artifacts.test",
    maxBodyBytes: parseMaxBodyBytes(String(Buffer.byteLength(small))),
    sweepIntervalMs: null,
    listen: { host: "127.0.0.1", port: 0 },
  });
  try {
    const headers = { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" };
    const accepted = await fetch(`${listening.url}/artifacts`, { method: "POST", headers, body: small });
    assert.equal(accepted.status, 201);
    const { id } = (await accepted.json()) as { id: string };
    for (const route of ["/artifacts", `/artifacts/${id}/publish`]) {
      const rejected = await fetch(`${listening.url}${route}`, {
        method: "POST",
        headers,
        body: small + " ",
      });
      assert.equal(rejected.status, 400);
      assert.deepEqual(await rejected.json(), {
        status: "failed",
        errorCode: "VALIDATION_ERROR",
        reason: "request body too large",
      });
    }
  } finally {
    await listening.close();
    await rm(dataDir, { recursive: true, force: true });
  }
});

function serviceEnv(dataDir: string, port: number, limit?: string): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    EDGES_ARTIFACTS_TOKEN: TOKEN,
    EDGES_ARTIFACTS_HOST: "127.0.0.1",
    EDGES_ARTIFACTS_PORT: String(port),
    EDGES_ARTIFACTS_DATA_DIR: dataDir,
    EDGES_ARTIFACTS_BASE_URL: `http://127.0.0.1:${port}`,
  };
  delete env.EDGES_ARTIFACTS_MAX_BODY_BYTES;
  if (limit !== undefined) {
    env.EDGES_ARTIFACTS_MAX_BODY_BYTES = limit;
  }
  return env;
}

test("service exits with code 2 for an invalid body limit", async () => {
  const dataDir = await mkdtemp(path.join(tmpdir(), "edges-artifacts-invalid-limit-"));
  try {
    const result = spawnSync(process.execPath, ["--import", "tsx", entry], {
      cwd: pkgRoot,
      env: serviceEnv(dataDir, 8787, "0"),
      encoding: "utf8",
      timeout: 10_000,
    });
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, /EDGES_ARTIFACTS_MAX_BODY_BYTES must be a positive integer \(bytes\)/);
  } finally {
    await rm(dataDir, { recursive: true, force: true });
  }
});

async function freePort(): Promise<number> {
  const server = net.createServer();
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const port = address.port;
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

for (const limit of [undefined, "200"]) {
  test(`service startup uses ${limit === undefined ? "the default body limit" : "EDGES_ARTIFACTS_MAX_BODY_BYTES"}`, async () => {
    const dataDir = await mkdtemp(path.join(tmpdir(), "edges-artifacts-start-limit-"));
    const port = await freePort();
    const child = spawn(process.execPath, ["--import", "tsx", entry], {
      cwd: pkgRoot,
      env: serviceEnv(dataDir, port, limit),
      stdio: ["ignore", "ignore", "pipe"],
    });
    const exited = new Promise<void>((resolve) => child.once("close", () => resolve()));
    try {
      await new Promise<void>((resolve, reject) => {
        let stderr = "";
        const timer = setTimeout(() => reject(new Error(`service startup timed out: ${stderr}`)), 10_000);
        child.stderr.on("data", (chunk: Buffer) => {
          stderr += chunk.toString();
          if (stderr.includes("artifacts preview listening on")) {
            clearTimeout(timer);
            resolve();
          }
        });
        child.once("error", (error) => {
          clearTimeout(timer);
          reject(error);
        });
        child.once("exit", (code) => {
          clearTimeout(timer);
          reject(new Error(`service exited with ${code}: ${stderr}`));
        });
      });
      const response = await fetch(`http://127.0.0.1:${port}/artifacts`, {
        method: "POST",
        headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" },
        body: JSON.stringify({ files: [{ path: "index.html", content: "x".repeat(300) }] }),
      });
      if (limit === undefined) {
        assert.equal(response.status, 201);
      } else {
        assert.equal(response.status, 400);
        assert.equal(((await response.json()) as { reason: string }).reason, "request body too large");
        return;
      }
      await response.text();
    } finally {
      child.kill("SIGTERM");
      await exited;
      await rm(dataDir, { recursive: true, force: true });
    }
  });
}
