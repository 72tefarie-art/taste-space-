import json, re, subprocess, math
from collections import Counter

# 1. Extract the family tree from family.html (the data constants only, not the drawing code).
html = open('family.html').read()
script = re.search(r'<script>(.*?)</script>', html, re.S).group(1)
data_part = script[:script.index('const rows')]
js = data_part + "\nconsole.log(JSON.stringify({GG,LB,OTHERS}));"
tree = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)

# 2. Flatten into parent/child edges.
nodes = []
edges = []  # (parent_name, child_name)
def walk(n, parent=None):
    nodes.append(n['n'])
    if parent: edges.append((parent, n['n']))
    for k in n.get('k', []) or []:
        walk(k, n['n'])
for root in [tree['GG'], tree['LB']] + tree['OTHERS']:
    walk(root)

# 3. Match family names to perfumes.json names by word overlap.
d = json.load(open('perfumes.json'))
json_names = [p['name'] for p in d['perfumes'] + d['unrated']]
def words(s): return set(re.findall(r'[a-z0-9]+', s.lower().replace('&', ' ')))
def best(fname):
    fw = words(fname)
    scored = [(len(fw & words(j)) / max(1, len(fw | words(j))), j) for j in json_names]
    return max(scored)
mapping, unmatched = {}, []
for n in set(nodes):
    score, j = best(n)
    if score >= 0.35: mapping[n] = j
    else: unmatched.append((n, round(score, 2)))

# 4. Neighbours: parent, children, and siblings (same parent).
children = {}
parent_of = {}
for p, c in edges:
    children.setdefault(p, []).append(c)
    parent_of[c] = p
def neighbours(seed_json):
    fam_nodes = [f for f, j in mapping.items() if j == seed_json]
    out = []
    for f in fam_nodes:
        if f in parent_of:
            out.append((1, parent_of[f]))
            out += [(2, s) for s in children.get(parent_of[f], []) if s != f]
        out += [(1, c) for c in children.get(f, [])]
    res = []
    for rank, f in sorted(out, key=lambda x: x[0]):
        if f in mapping and mapping[f] != seed_json and mapping[f] not in res:
            res.append(mapping[f])
    return res

# 5. TF-IDF baseline on notes, same as before.
def flat(x):
    if isinstance(x, str): return [x]
    if isinstance(x, dict): return sum([flat(v) for v in x.values()], [])
    if isinstance(x, list): return sum([flat(v) for v in x], [])
    return []
allp = d['perfumes'] + d['unrated']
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
