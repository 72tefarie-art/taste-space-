# TASTE-SPACE // Hybrid Vector Retrieval Engine

**Live Demo:** [https://taste-space-rho.vercel.app](https://taste-space-rho.vercel.app)

A zero-cold-start, neuro-symbolic recommendation and retrieval engine that separates **deterministic constraint guardrails** from **4D vector similarity ranking**. Demonstrated across two distinct domains—**01 Scent Chemist** (fragrance + lotion layering) and **02 Book Concierge** (hobby-to-pacing discovery)—powered by a single, shared mathematical core.

---

## Architecture & Retrieval Pipeline

Most LLM-based recommenders rely on generative guesswork, frequently hallucinating catalog items or violating hard user exclusions (e.g., migraine triggers or dealbreaker tropes). **Taste-Space** enforces a strict, deterministic retrieval pipeline before any presentation occurs:

```text
[ User Sliders & Exclusions ]
        │
        ▼
1. Deterministic Metadata Pre-Filter   ──► Removes candidates with excluded tags before scoring
        │
        ▼
2. 4D Query Vector Construction        ──► Maps signed polarity + intensity bias
        │
        ▼
3. Cosine Similarity Ranking (cos θ)   ──► Ranks candidates by directional similarity
        │
        ▼
4. 2D Affine SVG Coordinate Projection ──► Real-time spatial explainability
```

---

## Mathematical Specification

1. **Set-Theory Pre-Filtering:** Given catalog $C$ and active exclusion set $E$, valid candidates are isolated prior to scoring:
$$C_{valid}=\{x∈C∣Tags(x)∩E=∅\}$$

2. **4D Query Vector Mapping:** Two continuous UI axes ($x,y∈[−1,1]$) construct a 4-dimensional vector capturing both directional polarity and magnitude intensity:
$$\mathbf{q}=[x,y,0.8∣ x∣ +0.2,0.8∣ y∣ +0.2]$$

3. **Cosine Similarity Scoring:** Every valid candidate vector $\mathbf{v}$ is ranked via normalized inner product:
$$cos (θ)=\frac{\mathbf{q}⋅\mathbf{v}}{∥ \mathbf{q}∥ ∥ \mathbf{v}∥ }$$

4. **Explainable Spatial Telemetry:** Normalized coordinates $(v_{1},v_{2})$ are projected onto a $220×220$ inline SVG quadrant alongside live query vector readouts and $cos θ$ scores.

---

## Engineering Design Decisions

* **Zero-Cost Edge Execution (`$0.00` Runtime):** Item embeddings are pre-computed into static JSON payloads. All filtering, vector math, and SVG rendering execute client-side in milliseconds with zero backend infrastructure, API keys, or cold-start latency.
* **Domain-Agnostic Core:** Swapping between fragrance chemistry and editorial book discovery requires zero changes to `engine.js`—only a schema-compliant JSON catalog (`data.json`).
* **Zero-Dependency Stack:** Built in vanilla JavaScript (ES6+), HTML5/SVG, CSS3, and JSON for permanent maintainability and instant portability.

---

## Enterprise & B2B Applicability

While demonstrated on sensory fragrance pairing and editorial curation, this retrieval architecture generalizes directly to high-precision commercial search where semantic "vibe" matching must obey strict rules:

* **Allergen & Contraindication-Safe CPG Discovery:** Filtering cosmetic actives or food allergens prior to preference ranking.
* **Compliance-Gated B2B Catalog Search:** Enforcing safety, voltage, or regulatory exclusions before ranking industrial parts.
* **Permission-Aware Enterprise RAG:** Isolating user access tiers at the retrieval layer before semantic similarity scoring.

---

## Repository Structure

```text
taste-space/
├── index.html   # Swiss-lab console UI & inline 2D SVG quadrant
├── style.css    # Utilitarian hairline grid & monospace telemetry styling
├── engine.js    # Deterministic pre-filter, 4D cosine math & SVG renderer
├── data.json    # Pre-computed vector catalogs & metadata guardrails
└── README.md    # Architecture & mathematical documentation
```

---

## Local Setup

No build step or package installation required. Serve the root directory with any static server (e.g., `npx serve .` or VS Code Live Server) so `fetch("data.json")` resolves cleanly.
