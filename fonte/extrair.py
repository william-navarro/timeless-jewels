# Junta os dados publicos (Timeless Atlas + arvore do Path of Building) num JSON enxuto.
# uso: python -I extrair.py <pasta do atlas> <tree.json do PoB> <saida.json>
import json, math, sys
atlas, pob, saida = sys.argv[1:4]
def js(f, name):
    s = open(f'{atlas}/{f}', encoding='utf8').read(); i = s.index('{', s.index(name))
    return json.JSONDecoder().raw_decode(s[i:])[0]
G = js('graph.js', 'const Atlas'); D = js('data.js', 'const DATA')
s = open(f'{atlas}/jewel.js', encoding='utf8').read(); i = s.index('{', s.index('slotRows'))
linhas = json.JSONDecoder().raw_decode(s[i:])[0]
T = json.load(open(pob, encoding='utf8')); N = T['nodes']; C = T['constants']; R = C['orbitRadii']
ang = lambda n: C['orbitAnglesByOrbit'][n['orbit']][n['orbitIndex']]
grp = lambda n: T['groups'][n['group'] - 1]
def pos(n):
    r = R[n['orbit']]; return grp(n)['x'] + r * math.sin(ang(n)), grp(n)['y'] - r * math.cos(ang(n))
ids = sorted(G, key=int); idx = {k: i for i, k in enumerate(ids)}
nos = []
for k in ids:
    n = N[k]; x, y = pos(n); t = G[k][2]
    nos.append([int(k), round(x), round(y), t, n.get('name', ''), n.get('stats', [])])
elos = []; visto = set()
for k in ids:
    a = N[k]
    for c in a.get('connections', []):
        m = str(c['id'])
        if m not in idx or (min(k, m), max(k, m)) in visto: continue
        visto.add((min(k, m), max(k, m))); b = N[m]
        x1, y1 = pos(a); x2, y2 = pos(b); d = math.dist((x1, y1), (x2, y2)); o = c['orbit']; e = [idx[k], idx[m]]
        if d == 0: continue
        if a['group'] == b['group'] and a['orbit'] == b['orbit'] and a['orbit'] and o in (0, 2147483647):
            cx, cy, r = grp(a)['x'], grp(a)['y'], R[a['orbit']]
        elif o and abs(o) < len(R) and d < 2 * R[abs(o)]:
            r = R[abs(o)]; p = math.sqrt(r * r - d * d / 4) * (1 if o > 0 else -1)
            cx = x1 + (x2 - x1) / 2 + p * (y2 - y1) / d; cy = y1 + (y2 - y1) / 2 - p * (x2 - x1) / d
        else: elos.append(e); continue
        a0 = math.atan2(y1 - cy, x1 - cx); a1 = math.atan2(y2 - cy, x2 - cx)
        dif = (a1 - a0 + math.pi) % (2 * math.pi) - math.pi
        elos.append(e + [round(cx, 1), round(cy, 1), r, round(a0, 4), round(a0 + dif, 4)])
soq = {k: [linhas[k], [n[0] for n in t['nodes']], [z[0] if isinstance(z, list) else z for z in t['ks']]] for k, t in D['trees']['1_0'].items()}
cls = [['/'.join(n['classesStart']), round(grp(n)['x']), round(grp(n)['y'])] for n in N.values() if 'classesStart' in n]
peso = {'heroic': [1000,1000,250,1000,500,500,500,500,500,500,500,500,250,1000,1000,500,500,500,500,500,500,500,500,500,500,500,1000,500,500,500,500,500,250,500,1000,500,500], 'hate': [100] * 29}
fam = {f: {'pool': [[n, D['stats'][f][i], peso[f][i]] for i, n in enumerate(D['pool'][f])], 'lideres': [[l['leader'], l['name'], l['stats']] for l in D['leaders'][f]]} for f in ('heroic', 'hate')}
json.dump({'nos': nos, 'elos': elos, 'soquetes': soq, 'classes': cls, 'fam': fam}, open(saida, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(len(nos), 'nos', len(elos), 'elos', sum(len(e) > 2 for e in elos), 'arcos', len(soq), 'soquetes', sum(bool(v[2]) for v in soq.values()), 'com keystone')
