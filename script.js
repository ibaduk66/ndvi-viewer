const rasterDefinitions = {
  ndvi: {
    url: "images/lahore_ndvi.png",
    bounds: [
      [31.248773295107146, 74.00451123608104],
      [31.741053111991835, 74.6410477522084],
    ],
    title: "Continuous NDVI",
    subtitle: "Higher values indicate denser vegetation",
    legendTitle: "NDVI legend",
    legend: [
      { label: "Water / bare surface", range: "−1.0 to −0.1", color: "#4e79a7" },
      { label: "Sparse / non-vegetated", range: "−0.1 to 0.2", color: "#d9d9d9" },
      { label: "Low vegetation", range: "0.2 to 0.5", color: "#70ad47" },
      { label: "Dense vegetation", range: "0.5 to 1.0", color: "#174f32" },
    ],
    interpretation:
      "The continuous raster shows a strong urban–vegetation contrast. NDVI is generally lower across Lahore’s dense built-up core, while higher values cluster around the district edges, agricultural tracts, parks, and linear green corridors. The highest values correspond to dense crops or well-watered vegetation.",
  },
  classes: {
    url: "images/lahore_ndvi_classes.png",
    bounds: [
      [31.248773295107146, 74.00451123608104],
      [31.741053111991835, 74.6410477522084],
    ],
    title: "Vegetation classes",
    subtitle: "Interpreted from NDVI thresholds",
    legendTitle: "Vegetation class legend",
    legend: [
      { label: "Water / barren / built-up", range: "NDVI < 0", color: "#dbeafe" },
      { label: "Low vegetation", range: "0 to 0.2", color: "#d8e8a2" },
      { label: "Moderate vegetation", range: "0.2 to 0.5", color: "#70ad47" },
      { label: "High vegetation", range: "0.5 to 1", color: "#0b6623" },
    ],
    interpretation:
      "The classified map emphasizes the spatial pattern of vegetation. Moderate and high vegetation classes form the dominant green areas beyond the compact urban centre, while the lowest class is concentrated in the built-up and bare-surface areas. This is a useful overview for comparing vegetation intensity without the continuous color gradient.",
  },
};

const map = L.map("map", {
  zoomControl: true,
  attributionControl: true,
});

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "&copy; OpenStreetMap contributors",
}).addTo(map);

map.setView([31.52, 74.35], 10);

const state = {
  activeLayer: null,
  rasters: {},
  activeMode: "ndvi",
};

const statusPill = document.getElementById("status-pill");
const statusText = document.getElementById("status-text");
const loadingOverlay = document.getElementById("loading-overlay");
const loadingText = document.getElementById("loading-text");
const legend = document.getElementById("legend");
const legendTitle = document.getElementById("legend-title");
const interpretation = document.getElementById("interpretation");
const mapBadgeTitle = document.getElementById("map-badge-title");
const mapBadgeSubtitle = document.getElementById("map-badge-subtitle");

function setStatus(message, type = "loading") {
  statusText.textContent = message;
  statusPill.classList.toggle("ready", type === "ready");
  statusPill.classList.toggle("error", type === "error");
}

function setLoading(message, visible = true) {
  loadingText.textContent = message;
  loadingOverlay.classList.toggle("hidden", !visible);
}

function renderLegend(definition) {
  legendTitle.textContent = definition.legendTitle;
  legend.replaceChildren(
    ...definition.legend.map((item) => {
      const row = document.createElement("div");
      row.className = "legend-item";

      const swatch = document.createElement("span");
      swatch.className = "swatch";
      swatch.style.background = item.color;

      const label = document.createElement("span");
      label.textContent = item.label;

      const range = document.createElement("span");
      range.className = "range";
      range.textContent = item.range;

      row.append(swatch, label, range);
      return row;
    }),
  );
}

function updatePanel(mode) {
  const definition = rasterDefinitions[mode];
  renderLegend(definition);
  interpretation.textContent = definition.interpretation;
  mapBadgeTitle.textContent = definition.title;
  mapBadgeSubtitle.textContent = definition.subtitle;
}

async function loadRaster(mode) {
  if (state.rasters[mode]) return state.rasters[mode];

  const definition = rasterDefinitions[mode];
  setStatus(`Loading ${definition.title.toLowerCase()}...`);
  setLoading(`Reading ${definition.title.toLowerCase()}...`);

  try {
    const rasterUrl = new URL(definition.url, window.location.href).href;
    await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = resolve;
      image.onerror = reject;
      image.src = rasterUrl;
    });
    state.rasters[mode] = rasterUrl;
    return rasterUrl;
  } catch (error) {
    console.error(error);
    setStatus("Raster could not be loaded", "error");
    setLoading("Raster could not be loaded. Run a local web server and reload.", true);
    throw error;
  }
}

async function showRaster(mode) {
  const definition = rasterDefinitions[mode];
  updatePanel(mode);

  document.querySelectorAll(".layer-button").forEach((button) => {
    const selected = button.dataset.layer === mode;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-checked", String(selected));
  });

  setLoading(`Reading ${definition.title.toLowerCase()}...`);

  try {
    const rasterUrl = await loadRaster(mode);
    if (state.activeLayer) {
      map.removeLayer(state.activeLayer);
    }

    state.activeLayer = L.imageOverlay(rasterUrl, definition.bounds, {
      opacity: 0.88,
    });

    state.activeLayer.addTo(map);
    map.fitBounds(state.activeLayer.getBounds());
    state.activeMode = mode;
    setStatus(`${definition.title} ready`, "ready");
    setLoading("", false);
  } catch (error) {
    console.error(error);
  }
}

document.querySelectorAll(".layer-button").forEach((button) => {
  button.addEventListener("click", () => {
    const mode = button.dataset.layer;
    if (mode !== state.activeMode) showRaster(mode);
  });
});

updatePanel("ndvi");
showRaster("ndvi");
