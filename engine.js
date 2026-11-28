let catalogData = null;
let currentMode = "fragrance";

async function init() {
  const res = await fetch("data.json");
  catalogData = await res.json();
  document.getElementById("slider-x").addEventListener("input", render);
  document.getElementById("slider-y").addEventListener("input", render);
  setMode("fragrance");
}

function setMode(mode) {
  currentMode = mode;
  document.getElementById("btn-fragrance").classList.toggle("active", mode === "fragrance");
  document.getElementById("btn-books").classList.toggle("active", mode === "books");

  const cfg = catalogData[mode].config;
  document.getElementById("axis-x-label").textContent = cfg.xLabel;
  document.getElementById("axis-y-label").textContent = cfg.yLabel;
  document.getElementById("q-tl").textContent = cfg.quadrants.tl;
  document.getElementById("q-tr").textContent = cfg.quadrants.tr;
  document.getElementById("q-bl").textContent = cfg.quadrants.bl;
  document.getElementById("q-br").textContent = cfg.quadrants.br;

  document.getElementById("exclusions-list").innerHTML = cfg.exclusions
    .map(ex => `<label><input type="checkbox" value="${ex.id}" onchange="render()" /> Exclude: ${ex.label}</label>`)
    .join("");

  render();
}

// Math Step 3: Cosine Similarity
function cosineSimilarity(vecA, vecB) {
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    magA += vecA[i] * vecA[i];
    magB += vecB[i] * vecB[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
}

function render() {
  const x = parseFloat(document.getElementById("slider-x").value);
  const y = parseFloat(document.getElementById("slider-y").value);
  document.getElementById("val-x").textContent = x.toFixed(2);
  document.getElementById("val-y").textContent = y.toFixed(2);

  // Math Step 2: 4D Query Vector Construction
  const queryVec = [x, y, Math.abs(x) * 0.8 + 0.2, Math.abs(y) * 0.8 + 0.2];
  document.getElementById("query-vector").textContent = `[ ${queryVec.map(n => n.toFixed(2)).join(", ")} ]`;

  const excluded = Array.from(document.querySelectorAll("#exclusions-list input:checked")).map(el => el.value);
  const allItems = catalogData[currentMode].items;

  // Math Step 1: Set-Theory Pre-Filter
  const validItems = allItems.filter(item => !item.tags.some(t => excluded.includes(t)));
  document.getElementById("filter-stats").textContent = `${validItems.length} / ${allItems.length} candidates passed guardrails`;

  // Rank by Cosine Similarity
  const ranked = validItems
    .map(item => ({ ...item, score: cosineSimilarity(queryVec, item.vector) }))
    .sort((a, b) => b.score - a.score);

  renderPlot(validItems, ranked.slice(0, 3), x, y);
  renderTable(ranked.slice(0, 5));
}

// Math Step 4: 2D SVG Coordinate Projection
function renderPlot(items, topThree, qx, qy) {
  const rankMap = new Map(topThree.map((item, idx) => [item.id, `0${idx + 1}`]));

  document.getElementById("catalog-dots").innerHTML = items
    .map(item => {
      const cx = item.vector[0] * 100;
      const cy = -item.vector[1] * 100;
      const rankLabel = rankMap.get(item.id);
      const isTop = Boolean(rankLabel);

      const dot = `<circle cx="${cx}" cy="${cy}" r="${isTop ? 4 : 2.5}" fill="${isTop ? "#111111" : "#a3a3a3"}" />`;
      const text = isTop
        ? `<text x="${cx + 6}" y="${cy + 2.5}" font-size="7" font-family="monospace" font-weight="700" fill="#111111">${rankLabel}</text>`
        : "";
      return dot + text;
    })
    .join("");

  const tx = qx * 100;
  const ty = -qy * 100;
  document.getElementById("target-crosshair").innerHTML = `
    <circle cx="${tx}" cy="${ty}" r="6" fill="none" stroke="#111111" stroke-width="1" />
    <line x1="${tx - 9}" y1="${ty}" x2="${tx + 9}" y2="${ty}" stroke="#111111" stroke-width="1" />
    <line x1="${tx}" y1="${ty - 9}" x2="${tx}" y2="${ty + 9}" stroke="#111111" stroke-width="1" />
  `;
}

function renderTable(topItems) {
  const tbody = document.getElementById("results-body");
  tbody.innerHTML = topItems.length === 0
    ? `<tr><td colspan="4">No candidates survived hard exclusion guardrails.</td></tr>`
    : topItems.map((item, i) => `
      <tr>
        <td>0${i + 1}</td>
        <td><strong>${item.title}</strong><br><small>${item.meta}</small></td>
        <td>${item.score.toFixed(3)}</td>
        <td>${item.rationale}<br>${item.tags.map(t => `<span class="tag">${t}</span>`).join("")}</td>
      </tr>`).join("");
}

init();