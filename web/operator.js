const elements = {
  tokenInput: document.querySelector("#tokenInput"),
  connectBtn: document.querySelector("#connectBtn"),
  cpuModel: document.querySelector("#cpuModel"),
  cpuLoad: document.querySelector("#cpuLoad"),
  memoryUsed: document.querySelector("#memoryUsed"),
  memoryPct: document.querySelector("#memoryPct"),
  uptime: document.querySelector("#uptime"),
  dockerStatus: document.querySelector("#dockerStatus"),
  riskSummary: document.querySelector("#riskSummary"),
  blockedCount: document.querySelector("#blockedCount"),
  processRows: document.querySelector("#processRows"),
  procCount: document.querySelector("#procCount"),
  containers: document.querySelector("#containers"),
  contCount: document.querySelector("#contCount"),
  aiRows: document.querySelector("#aiRows"),
  aiCount: document.querySelector("#aiCount")
};

elements.connectBtn.addEventListener("click", () => {
  const token = elements.tokenInput.value.trim();
  if (!token) {
    alert("Operator token required");
    return;
  }
  connect(token);
});

function connect(token) {
  const protocol = location.protocol === "https:" ? "wss" : "ws";
  const socket = new WebSocket(`${protocol}://${location.host}/ws`, [`dashmon-token-${token}`]);

  socket.addEventListener("message", (event) => {
    const payload = JSON.parse(event.data);
    render(payload);
  });

  socket.addEventListener("close", () => {
    setTimeout(() => connect(token), 2000);
  });
}

function render(payload) {
  const {
    system,
    processes = [],
    docker = { containers: [], reachable: false },
    aiTimeline = [],
    riskCounters = { low: 0, medium: 0, high: 0, critical: 0, blocked: 0 }
  } = payload;
  if (system) {
    elements.cpuModel.textContent = system.cpu.model;
    elements.cpuLoad.textContent = system.cpu.loadAverage.map((n) => n.toFixed(2)).join(" / ");
    elements.memoryUsed.textContent = formatBytes(system.memory.used);
    const pct = ((system.memory.used / system.memory.total) * 100).toFixed(1);
    elements.memoryPct.textContent = `${pct}% of ${formatBytes(system.memory.total)}`;
    elements.uptime.textContent = formatDuration(system.uptimeSeconds);
  }

  const topProcesses = processes.slice(0, 20);
  elements.procCount.textContent = String(processes.length);
  elements.processRows.innerHTML = topProcesses
    .map(
      (proc) =>
        `<tr><td>${proc.pid}</td><td>${escapeHtml(proc.name)}</td><td>${proc.cpuPercent.toFixed(1)}</td><td>${proc.memPercent.toFixed(1)}</td><td>${escapeHtml(proc.user)}</td></tr>`
    )
    .join("");

  elements.dockerStatus.textContent = docker.reachable ? "Connected" : "Unavailable";
  elements.contCount.textContent = String(docker.containers.length);
  elements.containers.innerHTML = docker.containers
    .map(
      (container) =>
        `<article class="container-card"><strong>${escapeHtml(container.name)}</strong><span>${escapeHtml(container.image)}</span><span>${escapeHtml(container.state)} - ${escapeHtml(container.status)}</span><span>${escapeHtml(container.ports || "no ports")}</span></article>`
    )
    .join("");

  elements.riskSummary.textContent = `H:${riskCounters.high} C:${riskCounters.critical}`;
  elements.blockedCount.textContent = `Blocked: ${riskCounters.blocked}`;

  const topAi = aiTimeline.slice(0, 30);
  elements.aiCount.textContent = String(aiTimeline.length);
  elements.aiRows.innerHTML = topAi
    .map((item) => `<tr><td>${new Date(item.timestamp).toLocaleTimeString()}</td><td>${escapeHtml(item.actor)}</td><td>${escapeHtml(item.runId)}</td><td>${escapeHtml(item.command)}</td><td>${escapeHtml(item.decision.riskLevel)}</td><td>${escapeHtml(item.decision.decision)}</td></tr>`)
    .join("");
}

function formatBytes(bytes) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(1)} ${units[unitIndex]}`;
}

function formatDuration(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  return `${days}d ${hours}h ${mins}m`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
