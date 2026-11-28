# TASTE-SPACE // Hybrid Vector Retrieval Engine

**Live Demo:** [https://your-vercel-url.vercel.app](https://your-vercel-url.vercel.app)

A zero-cold-start, neuro-symbolic recommendation and retrieval engine that separates **deterministic constraint guardrails** from **4D vector similarity ranking**. Demonstrated across two distinct domains—**01 Scent Chemist** (fragrance + lotion layering) and **02 Book Concierge** (hobby-to-pacing discovery)—powered by a single, shared mathematical core.

---

## Architecture & Retrieval Pipeline

Most LLM-based recommenders rely on generative guesswork, frequently hallucinating catalog items or violating hard user exclusions (e.g., migraine triggers or dealbreaker tropes). **Taste-Space** enforces a strict, deterministic retrieval pipeline before any presentation occurs:

```text
[ User Sliders & Exclusions ]
        │
        ▼
1. Deterministic Metadata Pre-Filter   ──► Guarantees 0% leakage of excluded tags
        │
        ▼
2. 4D Query Vector Construction        ──► Maps signed polarity + intensity bias
        │
        ▼
3. Cosine Similarity Ranking (cos θ)   ──► Computes exact directional alignment
        │
        ▼
4. 2D Affine SVG Coordinate Projection ──► Real-time spatial explainability
```
