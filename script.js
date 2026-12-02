const demoBins = [
  {
    id: "BIN-001",
    name: "Main Entrance",
    location: "Block A",
    fullness: 38,
    distance_cm: 42
  },
  {
    id: "BIN-002",
    name: "Cafeteria",
    location: "Food Court",
    fullness: 86,
    distance_cm: 12
  },
  {
    id: "BIN-003",
    name: "Library",
    location: "Block B",
    fullness: 64,
    distance_cm: 25
  },
  {
    id: "BIN-004",
    name: "Parking Area",
    location: "North Gate",
    fullness: 28,
    distance_cm: 51
  }
];

let bins = [...demoBins];
let threshold = 80;
let pollingTimer = null;

const binsList = document.getElementById("binsList");
const alertsList = document.getElementById("alertsList");
const thresholdInput = document.getElementById("threshold");
const thresholdValue = document.getElementById("thresholdValue");
const connectionMessage = document.getElementById("connectionMessage");

function getStatus(fullness) {
  if (fullness >= threshold) return "full";
  if (fullness >= threshold - 20) return "warning";
  return "normal";
}

function getStatusLabel(status) {
  if (status === "full") return "Needs collection";
  if (status === "warning") return "Getting full";
  return "Normal";
}

function renderDashboard() {
  const normalCount = bins.filter(bin => getStatus(bin.fullness) === "normal").length;
  const fullCount = bins.filter(bin => getStatus(bin.fullness) === "full").length;
  const average = bins.length
    ? Math.round(bins.reduce((sum, bin) => sum + bin.fullness, 0) / bins.length)
    : 0;

  document.getElementById("totalBins").textContent = bins.length;
  document.getElementById("normalBins").textContent = normalCount;
  document.getElementById("fullBins").textContent = fullCount;
  document.getElementById("averageFullness").textContent = `${average}%`;

  binsList.innerHTML = bins.map(bin => {
    const status = getStatus(bin.fullness);
    const color = status === "full"
      ? "#c84444"
      : status === "warning"
        ? "#d49a32"
        : "#16845b";

    const distance = bin.distance_cm ?? bin.distance ?? "—";

    return `
      <article class="bin-card">
        <div class="bin-top">
          <div>
            <p class="bin-name">${escapeHTML(bin.id)} · ${escapeHTML(bin.name || "Waste Bin")}</p>
            <p class="bin-location">${escapeHTML(bin.location || "Location not specified")}</p>
          </div>
          <span class="bin-percent">${bin.fullness}%</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${bin.fullness}%;background:${color}"></div>
        </div>
        <div class="bin-bottom">
          <span>Sensor distance: ${escapeHTML(String(distance))} cm</span>
          <span class="status ${status}">${getStatusLabel(status)}</span>
        </div>
      </article>
    `;
  }).join("");

  const fullBins = bins.filter(bin => getStatus(bin.fullness) === "full");

  alertsList.innerHTML = fullBins.length
    ? fullBins.map(bin => `
        <div class="alert-item">
          <strong>${escapeHTML(bin.id)} · ${bin.fullness}% full</strong>
          <p>${escapeHTML(bin.name || "Waste bin")} needs collection.</p>
        </div>
      `).join("")
    : `<div class="no-alerts">No bins have reached the collection threshold.</div>`;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[character]));
}

function loadDemoData() {
  stopPolling();
  bins = demoBins.map(bin => ({ ...bin }));
  connectionMessage.textContent = "Demo mode is active. The displayed readings are sample data.";
  renderDashboard();
}

function normalizeBins(data) {
  const incomingBins = Array.isArray(data) ? data : data.bins;

  if (!Array.isArray(incomingBins)) {
    throw new Error('API response must contain a "bins" array.');
  }

  return incomingBins.map(bin => {
    const fullness = Number(
      bin.fullness ?? bin.fill_level ?? bin.percentage
    );

    if (!Number.isFinite(fullness)) {
      throw new Error(`Missing fullness value for ${bin.id || "a bin"}.`);
    }

    return {
      id: String(bin.id || "BIN-UNKNOWN"),
      name: String(bin.name || "Waste Bin"),
      location: String(bin.location || "Location not specified"),
      fullness: Math.max(0, Math.min(100, Math.round(fullness))),
      distance_cm: bin.distance_cm ?? bin.distance ?? "—"
    };
  });
}

async function fetchApiData() {
  const url = document.getElementById("apiUrl").value.trim();

  if (!url) {
    connectionMessage.textContent = "Enter your ESP32/API endpoint first.";
    return;
  }

  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Server returned ${response.status}.`);
    }

    const data = await response.json();
    bins = normalizeBins(data);
    renderDashboard();
    connectionMessage.textContent = `Connected. Last updated: ${new Date().toLocaleTimeString()}`;
  } catch (error) {
    connectionMessage.textContent =
      `Could not read the API: ${error.message} Check the URL, Wi-Fi, and CORS settings.`;
  }
}

function stopPolling() {
  if (pollingTimer) {
    clearInterval(pollingTimer);
    pollingTimer = null;
  }
}

function connectToApi() {
  stopPolling();
  fetchApiData();
  pollingTimer = setInterval(fetchApiData, 5000);
}

document.getElementById("demoBtn").addEventListener("click", loadDemoData);
document.getElementById("connectBtn").addEventListener("click", connectToApi);

thresholdInput.addEventListener("input", event => {
  threshold = Number(event.target.value);
  thresholdValue.textContent = `${threshold}%`;
  renderDashboard();
});

loadDemoData();