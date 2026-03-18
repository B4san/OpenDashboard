const elements = {
  tokenInput: document.querySelector("#tokenInput"),
  connectBtn: document.querySelector("#connectBtn"),
  cpuLoad: document.querySelector("#cpuLoad"),
  memoryUsed: document.querySelector("#memoryUsed"),
  dockerStatus: document.querySelector("#dockerStatus"),
  containers: document.querySelector("#containers"),
  contCount: document.querySelector("#contCount"),
  incidentCount: document.querySelector("#incidentCount"),
  incidentRows: document.querySelector("#incidentRows")
};

elements.connectBtn.addEventListener("click", () => {
  const token = elements.tokenInput.value.trim();
  if (!token) {
    alert("Consult token required");
    return;
  }
  connect(token);
});

function connect(token) {
  const protocol = location.protocol === "https:" ? "wss" : "ws";
  const shareFromUrl = new URLSearchParams(location.search).get("share");
  const wsProtocol = shareFromUrl ? `dashmon-share-${shareFromUrl}` : `dashmon-token-${token}`;
  const socket = new WebSocket(`${protocol}://${location.host}/ws${shareFromUrl ? `?share=${encodeURIComponent(shareFromUrl)}` : ""}`, [wsProtocol]);

  socket.addEventListener("message", (event) => {
    const payload = JSON.parse(event.data);
    render(payload);
  });

  socket.addEventListener("close", () => {
    setTimeout(() => connect(token), 2500);
  });
}

function render(payload) {
  const { system, docker, incidents = [] } = payload;
  if (system) {
    elements.cpuLoad.textContent = system.cpu.loadAverage.map((n) => n.toFixed(2)).join(" / ");
    elements.memoryUsed.textContent = formatBytes(system.memory.used);
  }
  if (docker) {
    elements.dockerStatus.textContent = docker.reachable ? "Connected" : "Unavailable";
    elements.contCount.textContent = String(docker.containers.length);
    elements.containers.innerHTML = docker.containers
      .map(
        (container) =>
          `<article class="container-card"><strong>${escapeHtml(container.name)}</strong><span>${escapeHtml(container.image)}</span><span>${escapeHtml(container.state)} - ${escapeHtml(container.status)}</span></article>`
      )
      .join("");
  }

  elements.incidentCount.textContent = String(incidents.length);
  elements.incidentRows.innerHTML = incidents
    .slice(0, 20)
    .map((item) => `<tr><td>${new Date(item.timestamp).toLocaleTimeString()}</td><td>${escapeHtml(item.actor)}</td><td>${escapeHtml(item.runId)}</td><td>${escapeHtml(item.riskLevel)}</td><td>${escapeHtml(item.decision)}</td></tr>`)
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

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
