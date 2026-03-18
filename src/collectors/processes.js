import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const MODEL_RUNTIME_PATTERN = /(ollama|llama|vllm|text-generation|openclaw|python\s+.*transformers|torchrun)/i;

export async function collectProcesses() {
  const command = "ps";
  const args = ["-eo", "pid,user,pcpu,pmem,comm", "--no-headers"];
  try {
    const { stdout } = await execFileAsync(command, args, { timeout: 5000, maxBuffer: 5 * 1024 * 1024 });
    return stdout
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [pid, user, cpuPercent, memPercent, ...nameParts] = line.split(/\s+/);
        const name = nameParts.join(" ");
        return {
          pid: Number(pid),
          user,
          cpuPercent: Number(cpuPercent),
          memPercent: Number(memPercent),
          name,
          isModelRuntime: MODEL_RUNTIME_PATTERN.test(name)
        };
      });
  } catch (error) {
    return {
      warning: "Process collection unavailable",
      details: error instanceof Error ? error.message : String(error),
      entries: []
    };
  }
}
