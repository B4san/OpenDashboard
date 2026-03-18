import { cpus, freemem, totalmem, loadavg, uptime } from "node:os";

export async function collectSystem() {
  const cpuList = cpus();
  const cores = cpuList.length;
  return {
    timestamp: Date.now(),
    cpu: {
      cores,
      model: cpuList[0]?.model ?? "unknown",
      loadAverage: loadavg()
    },
    memory: {
      total: totalmem(),
      free: freemem(),
      used: totalmem() - freemem()
    },
    uptimeSeconds: uptime()
  };
}
