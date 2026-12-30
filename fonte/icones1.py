# PoE 1: junta so os icones usados em folhas webp. uso: python -I icones1.py <ggg> <pob> <pasta dos icones das joias> <saida> <pasta com puppeteer-core>
import base64, json, re, subprocess, sys, os
ggg, pob, joias, saida, pup = sys.argv[1:6]; os.makedirs(saida, exist_ok=True); aqui = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(f'{aqui}/dados/poe1/arvore.json', encoding='utf8')); SP = json.load(open(f'{ggg}/data.json', encoding='utf8'))['sprites']
z = lambda f: SP[f]['0.5']['coords']; r = lambda c: [c['x'], c['y'], c['w'], c['h']]
folhas, no, tarefas = {}, {}, {}
for tipo, (f, kind) in enumerate((('p', 'normalActive'), ('g', 'notableActive'), ('q', 'keystoneActive'))):
    c = z(kind); usa = sorted({n[6] for n in D['nos'] if n[3] == tipo}); falta = [i for i in usa if i not in c]; print(kind, len(usa), 'sem icone:', falta)
    usa = [i for i in usa if i in c]; tarefas[f] = [['skills', *r(c[i])] for i in usa]
    for n in D['nos']:
        if n[3] == tipo: no[n[0]] = [f, usa.index(n[6])] if n[6] in usa else 0
L = {}
for bloco in re.split(r'\n\t\["', open(f'{pob}/tree-legion.lua', encoding='utf8').read())[1:]:
    if 'legion-active.png' not in bloco: continue
    for m in re.finditer(r'\["(Art/[^"]+)\.dds"\] = \{ \["x"\] = (\d+), \["y"\] = (\d+), \["w"\] = (\d+), \["h"\] = (\d+)', bloco):
        q = ['legion', *map(int, m.groups()[1:])]; L[m[1]] = max(L.get(m[1], q), q, key=lambda x: x[3])
def acha(i):
    i = re.sub(r'\.dds$', '', i)
    if i in L: return L[i]
    for k in ('keystoneActive', 'notableActive', 'normalActive'):
        if i + '.png' in z(k): return ['skills', *r(z(k)[i + '.png'])]
    print('sem icone:', i); return None
leg = []; ef = {}; lid = {}
def poe(i):
    if not i or not acha(i): return -1
    if i not in leg: leg.append(i)
    return leg.index(i)
for f, F in D['fam'].items(): ef[f] = [poe(p[3]) for p in F['pool']]; lid[f] = [poe(l[3]) for l in F['lideres']]
tarefas['l'] = [acha(i) for i in leg]; F = z('frame')
tarefas['m'] = [['frame', *r(F[i])] for i in ('NotableFrameUnallocated', 'NotableFrameAllocated', 'JewelFrameUnallocated', 'JewelFrameAllocated')]
tarefas['k'] = [['frame', *r(F[i])] for i in ('KeystoneFrameUnallocated', 'KeystoneFrameAllocated')]
tarefas['s'] = [['frame', *r(F[i])] for i in ('PSSkillFrame', 'PSSkillFrameActive')]
J = ['VaalCivilization', 'KaruiCivilization', 'MarakethCivilization', 'TemplarCivilization', 'EternalEmpireCivilization', 'ExpeditonCivilization', 'GlintingDespairMurderous', 'GlintingDespairSearching', 'GlintingDespairRiveted', 'GlintingDespairGhastly']
tarefas['j'] = [[i, 0, 0, 0, 0] for i in J]
C = SP['jewelRadius']['1']['coords']; tarefas['c'] = [[['raio', *r(C[i + 'JewelCircle1'])], ['raio', *r(C[i + 'JewelCircle2'])]] for i in ('Vaal', 'Karui', 'Maraketh', 'Templar', 'EternalEmpire', 'Kalguur')]
cel = {'p': [34, 34, 16], 'g': [49, 49, 16], 'q': [68, 69, 8], 'l': [64, 64, len(leg)], 'm': [76, 76, 4], 'k': [109, 111, 2], 's': [51, 51, 2], 'j': [78, 78, 10], 'c': [563, 563, 3]}
arq = {'skills': f'{ggg}/skills-4.jpg', 'legion': f'{pob}/legion-active.png', 'frame': f'{ggg}/frame-4.png', 'raio': f'{ggg}/jewel-radius.png', **{i: f'{joias}/{i}.webp' for i in J}}
json.dump({'arq': {k: 'data:image/' + ('jpeg' if v.endswith('jpg') else v.rsplit('.', 1)[1]) + ';base64,' + base64.b64encode(open(v, 'rb').read()).decode() for k, v in arq.items()}, 'cel': cel, 'tarefas': tarefas}, open(f'{saida}/tarefas.json', 'w'))
subprocess.run(['node', f'{aqui}/recorta.mjs', pup, f'{saida}/tarefas.json', saida], check=True); os.remove(f'{saida}/tarefas.json')
json.dump({'folhas': cel, 'no': no, 'nleg': len(leg), 'efeito': ef, 'lider': lid}, open(f'{saida}/icones.json', 'w'), separators=(',', ':'))
for f in sorted(os.listdir(saida)): print(f, os.path.getsize(f'{saida}/{f}') // 1024, 'KB')
