import { execFileSync, spawn } from "node:child_process";
import { createServer } from "node:net";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const portfolioRoot = fileURLToPath(new URL("../..", import.meta.url));

function findChromium() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  try {
    return execFileSync("which", ["chromium"], { encoding: "utf8" }).trim();
  } catch {
    throw new Error("Chromium was not found. Set CHROMIUM_PATH to a Chromium executable.");
  }
}

async function findOpenPort() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const { port } = server.address();
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function startVite() {
  const port = await findOpenPort(), url = `http://127.0.0.1:${port}`;
  const env = { ...process.env, PORT: String(port), BASE_PATH: "/" };
  delete env.REPL_ID;
  const vite = spawn(process.execPath, [
    path.join(portfolioRoot, "node_modules/vite/bin/vite.js"),
    "--config", path.join(portfolioRoot, "vite.config.ts"),
    "--host", "127.0.0.1", "--port", String(port), "--strictPort",
  ], { cwd: portfolioRoot, env, stdio: ["ignore", "pipe", "pipe"] });
  let output = "";
  vite.stdout.setEncoding("utf8").on("data", (chunk) => { output += chunk; });
  vite.stderr.setEncoding("utf8").on("data", (chunk) => { output += chunk; });
  const stop = async () => {
    if (vite.exitCode !== null) return;
    vite.kill("SIGTERM");
    await new Promise((resolve) => vite.once("exit", resolve));
  };

  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (vite.exitCode !== null) throw new Error(`Vite exited before becoming ready:\n${output}`);
    try {
      if ((await fetch(url)).ok) return { url, stop };
    } catch {
      // The server is still starting.
    }
    await delay(100);
  }
  await stop();
  throw new Error(`Vite did not become ready at ${url}:\n${output}`);
}

/**
 * Opens a browser and the site it tests: the build in PORTFOLIO_BUILD_DIRECTORY, which mockServices
 * serves on localhost:4173, or else a dev server of its own. Call close() when the tests are done.
 */
export async function openSite() {
  const built = Boolean(process.env.PORTFOLIO_BUILD_DIRECTORY);
  const server = built ? null : await startVite();
  const browser = await chromium.launch({ executablePath: findChromium(), headless: true, args: ["--no-sandbox"] });
  return {
    browser, built, baseUrl: server?.url ?? "http://localhost:4173",
    async close() { await browser.close(); await server?.stop(); },
  };
}
