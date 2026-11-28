import json, re, subprocess, math
from collections import Counter

# 1-3. Read the family links straight from perfumes.json (single source of truth).
d = json.load(open('perfumes.json'))
allp = d['perfumes'] + d['unrated']
json_names = [p['name'] for p in allp]
mapping = {p['name']: p['name'] for p in allp if 'family' in p}
parent_of = {n: p['family']['parent'] for p in allp if 'family' in p for n in [p['name']] if p['family'].get('parent')}
children = {}
for c, p in parent_of.items():
    children.setdefault(p, []).append(c)
unmatched = []

# 4. Neighbours: parent, children, and siblings (same parent).
def neighbours(seed):
    out = []
    if seed in parent_of:
        out.append((1, parent_of[seed]))
        out += [(2, s) for s in children.get(parent_of[seed], []) if s != seed]
    out += [(1, c) for c in children.get(seed, [])]
    res = []
    for rank, f in sorted(out, key=lambda x: x[0]):
        if f not in res and f != seed: res.append(f)
    return res

# 5. TF-IDF baseline on notes, same as before.
def flat(x):
    if isinstance(x, str): return [x]
    if isinstance(x, dict): return sum([flat(v) for v in x.values()], [])
    if isinstance(x, list): return sum([flat(v) for v in x], [])
    return []
docs = {p['name']: re.findall(r'[a-z]+', ' '.join(flat(p.get('notes', {}))).lower()) for p in allp}
N = len(docs); df = Counter()
for t in docs.values(): df.update(set(t))
idf = {w: math.log((1 + N) / (1 + c)) + 1 for w, c in df.items()}
def vec(t):
    c = Counter(t); v = {w: tf * idf.get(w, 0) for w, tf in c.items()}
    n = math.sqrt(sum(x * x for x in v.values())) or 1
    return {w: x / n for w, x in v.items()}
dv = {n: vec(t) for n, t in docs.items()}
def tfidf_rank(seed):
    q = dv[seed]
    return sorted([n for n in docs if n != seed], key=lambda n: -sum(q[w] * dv[n].get(w, 0) for w in q))

def p3(rank, rel): return sum(1 for n in rank[:3] if n in rel) / 3

seeds = json.load(open('eval/seed_queries.json'))['seeds']
rows = []
for s in seeds:
    seed = s['seed']; rel = set(s['relevant'])
    fam = neighbours(seed)
    fam_rank = fam + [n for n in tfidf_rank(seed) if n not in fam]
    rows.append((seed, p3(fam_rank, rel), p3(tfidf_rank(seed), rel), len(fam)))

print("unmatched family nodes:", unmatched)
for seed, f, t, nfam in rows:
    print(f"{f:.2f} family  {t:.2f} tfidf  ({nfam} family neighbours)  {seed}")
print(f"MEAN family {sum(r[1] for r in rows)/len(rows):.3f}   MEAN tfidf {sum(r[2] for r in rows)/len(rows):.3f}")
