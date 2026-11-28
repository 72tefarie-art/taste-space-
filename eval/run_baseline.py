import json, math, re, sys
from collections import Counter

d = json.load(open('perfumes.json'))
allp = d['perfumes'] + d['unrated']
def flat(x):
    if isinstance(x, str): return [x]
    if isinstance(x, dict): return sum([flat(v) for v in x.values()], [])
    if isinstance(x, list): return sum([flat(v) for v in x], [])
    return []
def tokens(s):
    return re.findall(r'[a-z]+', s.lower())
docs = {p['name']: tokens(' '.join(flat(p.get('notes', {})))) for p in allp}

ev = json.load(open('eval/draft_queries.json'))
names = list(docs)
N = len(names)
df = Counter()
for t in docs.values(): df.update(set(t))
idf = {w: math.log((1 + N) / (1 + c)) + 1 for w, c in df.items()}

def vec(tokens_):
    c = Counter(tokens_)
    v = {w: tf * idf.get(w, 0) for w, tf in c.items()}
    n = math.sqrt(sum(x * x for x in v.values())) or 1
    return {w: x / n for w, x in v.items()}
def cos(a, b):
    return sum(a[w] * b.get(w, 0) for w in a)
doc_vecs = {n: vec(docs[n]) for n in names}

def precision_at3(rank, rel):
    top = rank[:3]
    return sum(1 for n in top if n in rel) / 3

results = []
for q in ev['queries']:
    qv = vec(tokens(q['query']))
    ranked = sorted(names, key=lambda n: -cos(qv, doc_vecs[n]))
    results.append((q['query'], precision_at3(ranked, set(q['relevant']))))

mean = sum(s for _, s in results) / len(results)
for qtext, s in results:
    print(f"{s:.2f}  {qtext}")
print(f"MEAN Precision@3 (TF-IDF on notes, query words): {mean:.3f} over {len(results)} queries")
