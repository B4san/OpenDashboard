import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const MODEL_IMAGE_PATTERN = /(ollama|vllm|text-generation|llama|openclaw|huggingface)/i;

export async function collectDockerSummary() {
  const args = [
    "ps",
    "-a",
    "--format",
    "{{.ID}}\t{{.Names}}\t{{.Image}}\t{{.State}}\t{{.Status}}\t{{.Ports}}"
  ];

  try {
    const { stdout } = await execFileAsync("docker", args, { timeout: 7000 });
    const containers = stdout
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [id, name, image, state, status, ports] = line.split("\t");
        return {
          id,
          name,
          image,
          state,
          status,
          ports: ports || "",
          isModelContainer: MODEL_IMAGE_PATTERN.test(`${name} ${image}`)
        };
      });

    return { reachable: true, containers };
  } catch (error) {
    return {
      reachable: false,
      error: error instanceof Error ? error.message : String(error),
      containers: []
    };
  }
}
