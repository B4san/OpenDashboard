import { ensureInstallLayout, initConfig, readConfig } from "./config.js";
import { parseArgs } from "./args.js";
import { CONFIG_PATH } from "./constants.js";
import { requireRoot } from "./utils.js";
import { startServer } from "./server.js";
import { createSignedConsultToken } from "./share-links.js";
import { createStorage } from "./storage.js";

export async function runCli(argv) {
  const { command, options } = parseArgs(argv);
  const configPath = typeof options.config === "string" ? options.config : CONFIG_PATH;

  if (command === "install") {
    requireRoot();
    await ensureInstallLayout();
    console.log("dashmon install complete");
    console.log("- config dir: /etc/dashmon");
    console.log("- state dir: /var/lib/dashmon");
    return;
  }

  if (command === "init") {
    requireRoot();
    const result = await initConfig(configPath, { force: options.force === true });
    if (!result.created) {
      console.log(`config already exists at ${result.configPath}`);
      console.log("use --force to regenerate tokens");
      return;
    }
    console.log(`initialized config at ${result.configPath}`);
    console.log(`operator token: ${result.operatorToken}`);
    console.log(`consult token: ${result.consultToken}`);
    return;
  }

  if (command === "start") {
    const config = await readConfig(configPath);
    const server = await startServer(config);
    console.log(`dashmon server listening on http://${config.host}:${config.port}`);
    const stop = async () => {
      await server.close();
      process.exit(0);
    };
    process.on("SIGINT", stop);
    process.on("SIGTERM", stop);
    return;
  }

  if (command === "share-consult") {
    const config = await readConfig(configPath);
    const expiresInSec = Number(options.expires || 3600);
    const scopeRaw = typeof options.scope === "string" ? options.scope : "system,docker,incidents";
    const scope = scopeRaw.split(",").map((item) => item.trim()).filter(Boolean);
    const token = createSignedConsultToken({
      secret: config.consultShareSecret,
      scope,
      expiresInSec
    });
    console.log(`consult token: ${token}`);
    console.log(`consult url: http://${config.host}:${config.port}/consult?share=${encodeURIComponent(token)}`);
    return;
  }

  if (command === "policy-show") {
    const config = await readConfig(configPath);
    const storage = await createStorage({ storagePath: config.storagePath });
    const policy = storage.getActivePolicy();
    storage.close();
    console.log(JSON.stringify(policy, null, 2));
    return;
  }

  if (command === "policy-set") {
    const config = await readConfig(configPath);
    const storage = await createStorage({ storagePath: config.storagePath });
    const mode = options.mode === "alert-only" ? "alert-only" : "enforce";
    const allowPatterns = parseListOption(options.allow);
    const denyPatterns = parseListOption(options.deny);
    const policy = storage.savePolicy({ mode, allowPatterns, denyPatterns });
    storage.close();
    console.log(JSON.stringify(policy, null, 2));
    return;
  }

  printHelp();
}

function printHelp() {
  console.log("dashmon - local infra monitor");
  console.log("");
  console.log("Usage:");
  console.log("  dashmon install");
  console.log("  dashmon init [--force] [--config /path/config.json]");
  console.log("  dashmon start [--config /path/config.json]");
  console.log("  dashmon share-consult [--scope system,docker,incidents] [--expires 3600] [--config /path/config.json]");
  console.log("  dashmon policy-show [--config /path/config.json]");
  console.log("  dashmon policy-set [--mode enforce|alert-only] [--allow regex1,regex2] [--deny regex1,regex2] [--config /path/config.json]");
}

function parseListOption(value) {
  if (typeof value !== "string") {
    return [];
  }
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}
