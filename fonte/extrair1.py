# PoE 1: junta a arvore oficial da GGG, as tabelas do jogo e os textos do Path of Building num JSON enxuto.
# uso: python -I extrair1.py <pasta ggg> <pasta com as tabelas .json.gz> <pasta pob> <saida.json>
import collections, gzip, json, math, re, sys
ggg, tab, pob, saida = sys.argv[1:5]; RAIO = 1800
def lua(p):
    s = re.sub(r'^\s*--.*$', '', open(p, encoding='utf8').read(), flags=re.M); s = s[s.index('{', s.index('return')):]
    s = re.sub(r'\[(\d+)\]\s*=\s*', r'"\1":', s); s = re.sub(r'\["((?:[^"\\]|\\.)*)"\]\s*=\s*', r'"\1":', s); s = re.sub(r',(\s*[}\]])', r'\1', s)
    return json.JSONDecoder(strict=False).raw_decode(s)[0]
T = json.load(open(f'{ggg}/data.json', encoding='utf8')); N = T['nodes']; C = T['constants']; R = C['orbitRadii']; Q = C['skillsPerOrbit']
A16 = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330]
ang = lambda n: math.radians(A16[n['orbitIndex']] if Q[n['orbit']] == 16 else 360 * n['orbitIndex'] / Q[n['orbit']])
grp = lambda n: T['groups'][str(n['group'])]
def pos(n): r = R[n['orbit']]; return grp(n)['x'] + r * math.sin(ang(n)), grp(n)['y'] - r * math.cos(ang(n))
andaime = lambda n: n.get('isProxy') or 'parent' in n.get('expansionJewel', {})
serve = lambda n: 'group' in n and not andaime(n) and not any(n.get(k) for k in ('ascendancyName', 'isMastery', 'isBlighted')) and 'classStartIndex' not in n and str(n['group']) in T['groups']
ids = sorted((k for k in N if k != 'root' and serve(N[k])), key=int); idx = {k: i for i, k in enumerate(ids)}
tipo = lambda n: 3 if n.get('isJewelSocket') else 2 if n.get('isKeystone') else 1 if n.get('isNotable') else 0
linhas = lambda n: [t.replace('\n', ' ') for t in n.get('stats', [])]
nos = [[int(k), *map(round, pos(N[k])), tipo(N[k]), N[k].get('name', ''), linhas(N[k]), N[k]['icon']] for k in ids]
elos = []; visto = set()
for k in ids:
    a = N[k]
    for m in a.get('out', []):
        p = (min(k, m), max(k, m))
        if m not in idx or p in visto: continue
        visto.add(p); b = N[m]; e = [idx[k], idx[m]]; x1, y1 = pos(a); x2, y2 = pos(b)
        if a['group'] == b['group'] and a['orbit'] == b['orbit'] and a['orbit']:
            cx, cy = grp(a)['x'], grp(a)['y']; a0 = math.atan2(y1 - cy, x1 - cx); d = (math.atan2(y2 - cy, x2 - cx) - a0 + math.pi) % (2 * math.pi) - math.pi
            e += [round(cx, 1), round(cy, 1), R[a['orbit']], round(a0, 4), round(a0 + d, 4)]
        elos.append(e)
soq = {}
for k in ids:
    if tipo(N[k]) != 3: continue
    x, y = pos(N[k]); perto = [m for m in ids if m != k and math.dist((x, y), pos(N[m])) < RAIO]
    soq[k] = [[int(m) for m in perto if tipo(N[m]) < 2], [N[m]['name'] for m in perto if tipo(N[m]) == 2]]
# ligacoes na ordem do jogo (entrada, depois saida), para as joias do Abismo, que andam pela arvore
anda = lambda n: not n.get('isMastery') and 'classStartIndex' not in n
rede = {}; fila = list(soq)
while fila:
    k = fila.pop()
    if k in rede: continue
    n = N[k]; l = [m for m in n.get('in', []) + n.get('out', []) if m in N and m != 'root' and anda(N[m])]; s = n.get('stats', [])
    w = 25 if n.get('isNotable') else 1 if len(s) == 1 and re.fullmatch(r'\+\d+ to (Strength|Dexterity|Intelligence)', s[0]) else 5
    rede[k] = [int(k), w, int(not n.get('isJewelSocket') and not andaime(n) and 'ascendancyName' not in n), [int(m) for m in l]]; fila += l
starts = [n for n in N.values() if 'classStartIndex' in n]
cls = [[T['classes'][n['classStartIndex']]['name'], *map(round, pos(n))] for n in starts]

P = lua(f'{pob}/LegionPassives.lua'); le = lambda n: json.load(gzip.open(f'{tab}/{n}.json.gz', 'rt', encoding='utf8'))
S = le('alternate_passive_skills'); D = le('alternate_passive_additions'); V = le('alternate_tree_versions'); ST = le('stats')
PN = {n['id']: n for n in P['nodes'].values()}; PA = list(P['additions'].values()); assert len(PA) == len(D)
FAM = [('vanity', 'Glorious Vanity', 1, 100, 8000, 1, [('Xibaqua', 1, 0), ('Ahuana', 2, 1), ('Doryani', 3, 0), ('Zerphi', 2, 0)], 1),
       ('pride', 'Lethal Pride', 2, 10000, 18000, 1, [('Kaom', 1, 0), ('Rakiata', 2, 0), ('Akoya', 3, 1), ('Kiloava', 3, 0)], 1),
       ('restraint', 'Brutal Restraint', 3, 500, 8000, 1, [('Balbala', 1, 1), ('Asenath', 2, 0), ('Nasima', 3, 0), ('Deshret', 1, 0)], 1),
       ('faith', 'Militant Faith', 4, 2000, 10000, 1, [('Maxarius', 1, 1), ('Dominus', 2, 0), ('Avarius', 3, 0), ('Venarius', 1, 0)], 1),
       ('hubris', 'Elegant Hubris', 5, 2000, 160000, 20, [('Cadiro', 1, 0), ('Victario', 2, 0), ('Caspiro', 3, 1), ('Chitus', 3, 0)], 1),
       ('tragedy', 'Heroic Tragedy', 6, 100, 8000, 1, [('Vorana', 1, 0), ('Uhtred', 2, 0), ('Medved', 3, 0)], 0),
       ('tecrod', 'Festering Vengeance', 7, 100, 8000, 1, [('Tecrod', 0, 0)], 0), ('ulaman', 'Extinguishing Grasp', 8, 100, 8000, 1, [('Ulaman', 0, 0)], 0),
       ('kurgal', 'Baleful Dominion', 9, 100, 8000, 1, [('Kurgal', 0, 0)], 0), ('amanamu', 'Destructive Aspiration', 10, 100, 8000, 1, [('Amanamu', 0, 0)], 0)]
def texto(p, d): # troca cada faixa "(7-12)" por {i}, o numero sorteado i, e guarda a faixa crua e a escala
    sd = [x.strip() for x in p['sd'].values()]; rolos = []; ordem = []
    for i, s in enumerate(d['StatsKeys'][:4]):
        a, b = d.get(f'Stat{i+1}Min', d.get(f'Var{2*i+4}')), d.get(f'Stat{i+1}Max', d.get(f'Var{2*i+5}'))
        rolos.append([a, b]); q = p['stats'].get(ST[s]['Id'])
        if q and a != b: ordem.append((q['index'], i, q['min'], q['max']))
    for _, i, a, b in sorted(ordem):
        alvo = f'({a:g}-{b:g})'
        for j, t in enumerate(sd):
            if alvo in t: sd[j] = t.replace(alvo, '{%d}' % i, 1); e = rolos[i][1] / b; rolos[i].append(round(e) if e != 1 else 1); break
        else: print('  faixa sem lugar', p['id'], alvo, sd)
    if any('(' in t and re.search(r'\(\d', t) for t in sd): print('  faixa sobrando', p['id'], sd)
    return [t for t in sd if t], rolos
fam = {}
for chave, nome, v, mn, mx, passo, lid, leg in FAM:
    pool, onde = [], {}
    def efeito(n, t, r, ic, not_): # o mesmo texto e o mesmo efeito, venha de onde vier
        k = (n, *t)
        if k not in onde: onde[k] = len(pool); pool.append([n, t, [[a, b, (e or [1])[0]] for a, b, *e in r], ic, 0])
        pool[onde[k]][4] |= not_; return onde[k]
    rep, add, ks = [], [], {}
    for d in S:
        if d['AlternateTreeVersionsKey'] != v: continue
        p = PN[d['Id']]
        if 4 in d['PassiveType']: ks[d['Var18'], d['Var24']] = [d['Name'], [x for x in p['sd'].values()], d['DDSIcon']]; continue
        t, r = texto(p, d); tp = sum(1 << (x - 1) for x in d['PassiveType'])
        rep.append([efeito(d['Name'].strip(), t, r, d['DDSIcon'], 2 if tp == 4 else 1), tp, d['SpawnWeight'], [x[:2] for x in r], d['RandomMin'], d['RandomMax']])
    for d, p in zip(D, PA):
        if d['AlternateTreeVersionsKey'] != v: continue
        t, r = texto(p, d); tp = sum(1 << (x - 1) for x in d['PassiveType']); igual = [i for i, x in enumerate(pool) if x[1] == t]
        if igual:
            for x, (a, b, *_) in zip(pool[igual[0]][2], r): x[0] = min(x[0], a); x[1] = max(x[1], b)
        if igual: pool[igual[0]][4] |= 4 if tp & 4 else 8
        add.append([igual[0] if igual else efeito('', t, r, None, 4 if tp & 4 else 8), tp, d['SpawnWeight'], [x[:2] for x in r]])
    w = V[v]; fam[chave] = {'nome': nome, 'id': v, 'min': mn, 'max': mx, 'passo': passo, 'v': [int(w['Var1']), int(w['Var2'])] + [w[f'Var{i}'] for i in range(3, 10)],
        'lideres': [[n, *ks.get((a, b), ks.get((0, 0)) if len(lid) == 1 else None)] for n, a, b in lid], 'antigos': leg, 'pool': pool, 'rep': rep, 'add': add}
    print(chave, len(pool), 'efeitos', len(rep), 'trocas', len(add), 'adicoes', [l[1] for l in fam[chave]['lideres']])
praga = [int(k) for k in rede if str(N[k].get('proxyKey', '')).startswith('Blightcore')] # novos na 3.30
json.dump({'raio': RAIO, 'praga': praga, 'nos': nos, 'elos': elos, 'soquetes': soq, 'rede': list(rede.values()), 'classes': cls, 'fam': fam}, open(saida, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(len(nos), 'nos', len(elos), 'elos', len(soq), 'soquetes', len(rede), 'na rede', cls); print(collections.Counter(len(v[1]) for v in soq.values()), max(len(v[0]) for v in soq.values()))
