# TASTE-SPACE // Hybrid Vector Retrieval Engine

**Live Demo:** [https://taste-space-rho.vercel.app](https://taste-space-rho.vercel.app)

> **In Plain English:** Taste-Space is a recommendation tool. You set two mood sliders, and it first removes anything you've ruled out (like a note you personally avoid or a plot trope you dislike). Then it ranks the remaining perfumes or books by how closely they match your mood and plots them on a live map.

A hybrid retrieval engine that combines **deterministic metadata pre-filtering** with **4D cosine similarity ranking**. It runs two demo catalogs—**01 Scent Chemist** (fragrance and lotion layering) and **02 Book Concierge** (hobby-to-pacing discovery)—on the same core code.

---

## Architecture & Retrieval Pipeline

Retrieval here is deterministic. Exclusions are applied as hard filters before any ranking happens, so an excluded item can never appear in the results. Ranking is a fixed mathematical function of the slider positions and each item's stored vector, so the same inputs always produce the same output.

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

## Data Provenance

The item vectors and tags in `data.json` are **hand-curated feature values**, scored and tagged in advance. They are not weights produced by training a neural network or language model, and the app makes no calls to any AI model at runtime.

---

## Engineering Design Decisions

* **Zero-Cost Client-Side Execution:** The catalog is a static JSON file. Filtering, vector math, and SVG rendering all run in the browser, with no backend, API keys, or server to maintain.
* **Domain-Agnostic Core:** Switching between fragrance and book catalogs requires no changes to `engine.js`, only a catalog in the same JSON schema as `data.json`.
* **Zero-Dependency Stack:** Vanilla JavaScript (ES6+), HTML5/SVG, CSS3, and JSON. No frameworks or libraries.

---

## Possible Applications (Not Benchmarked)

The same filter-then-rank pattern could support internal tools where some records must be excluded for policy reasons before ranking. The demo catalogs are the only data this project has been run on, and the workflows below are design ideas, not tested results.

| Department | Workflow | Hard Exclusion Filter (`tags`) | Similarity Axes (`x, y`) |
| :--- | :--- | :--- | :--- |
| **HR & Recruiting** | Candidate-to-role matcher | Excludes candidates missing work authorization, expired certifications, or location mismatches | **X:** Solo specialist ↔ Cross-team lead<br>**Y:** Execution-focused ↔ Strategy-focused |
| **Legal & Compliance** | Clause and policy retriever | Excludes expired templates, invalid jurisdictions, or restricted access tiers | **X:** Standard boilerplate ↔ Custom terms<br>**Y:** Conservative ↔ Flexible |
| **Support & Sales** | Ticket and account routing | Excludes agents at capacity, language mismatches, or missing tier clearance | **X:** Self-serve fix ↔ High-touch escalation<br>**Y:** Technical issue ↔ Account or billing |

In a retrieval-augmented generation (RAG) setup, a deterministic filter like this could narrow a large record set to a few compliant matches before any language model sees them. This project does not include a language model or any RAG pipeline.

---

## Repository Structure

taste-space/
├── index.html         # Swiss-lab console UI & inline 2D SVG quadrant
├── style.css          # Utilitarian hairline grid & monospace telemetry styling
├── engine.js          # Deterministic pre-filter, 4D cosine math & SVG renderer
├── data.json          # Hand-curated vector catalogs & metadata tags
├── perfumes.html      # Perfume note map (see below)
├── perfumes.js        # Perfume map logic
├── perfumes.json      # Perfume ratings and note data
├── family.html        # Perfume family tree
├── recommendations.html  # Want list and supply-pressure simulator
├── eval/              # Draft test set and TF-IDF baseline
└── README.md          # Architecture & mathematical documentation

Local Setup

No build step or package installation required. Serve the root directory with any static server (e.g., `npx serve .` or VS Code Live Server) so `fetch("data.json")` resolves cleanly.

## Perfume Pages and Evaluation

The repo also holds a perfume set built from personal ratings and Fragrantica note data:

- `perfumes.html` / `perfumes.js`: a note map of loved, liked, and disliked perfumes, with a query point and a ranked table.
- `family.html`: a hand-drawn family tree of the perfumes. The relationships are personal judgements, not facts.
- `recommendations.html`: a want-list and discovery page with a supply-pressure simulator. Specific supply figures are not yet sourced.
- `perfumes.json`: the perfume data (12 rated, 67 unrated).
- `eval/`: a draft test set of 30 scent queries with suggested matches, and a TF-IDF baseline script (`eval/run_baseline.py`).

**Current results (honest):** the note map does not separate loved from disliked perfumes better than always guessing the larger group (6 of 12 correct against 8 of 12). The TF-IDF baseline on the draft test set scores Precision@3 of 0.47 over 30 queries. The test labels were drafted from the same notes TF-IDF reads, so this number is likely inflated. Browser embeddings have not been run yet.
