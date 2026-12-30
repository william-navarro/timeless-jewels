# Extrai do Path of Building so os icones usados e junta em folhas. uso: python -I icones.py <pob> <saida> <pasta com puppeteer-core>
# As texturas .dds sao "arrays": empilhando a imagem grande de cada camada vira uma imagem alta que o ffmpeg le.
import base64, json, struct, subprocess, sys, os
BC7, TAREFAS = [], []; pob, saida, puppeteer = sys.argv[1:4]; os.makedirs(saida, exist_ok=True)
aqui = os.path.dirname(os.path.abspath(__file__)); T = json.load(open(f'{pob}/tree.json', encoding='utf8')); C = T['ddsCoords']; N = T['nodes']
D = json.load(open(f'{aqui}/dados/arvore.json', encoding='utf8'))
def folha(arq, camadas, nome, corte=None, escala=None, col=16, q=93):
    b = open(f'{pob}/dds/{arq}.dds', 'rb').read(); h, w = struct.unpack('<2I', b[12:20]); mips = struct.unpack('<I', b[28:32])[0]
    bb = 8 if arq.endswith('BC1') else 16; tam = lambda l: max(1, (max(1, w >> l) + 3) // 4) * max(1, (max(1, h >> l) + 3) // 4) * bb
    passo = sum(tam(l) for l in range(mips)); cab = bytearray(b[:148]); n = len(camadas)
    cab[12:16] = struct.pack('<I', h * n); cab[20:24] = struct.pack('<I', tam(0) * n); cab[28:32] = struct.pack('<I', 1); cab[140:144] = struct.pack('<I', 1)
    dados = b''.join(b[148 + (c - 1) * passo:148 + (c - 1) * passo + tam(0)] for c in camadas); cw, ch = corte or (w, h); s = escala or cw; sh = round(ch * s / cw)
    if bb == 8: open(f'{saida}/{nome}.dds', 'wb').write(bytes(cab) + dados)
    else: BC7.append({'nome': nome, 'w': w, 'h': h * n, 'b64': base64.b64encode(dados).decode()})
    TAREFAS.append((nome, 'dds' if bb == 8 else 'png', f'untile=1x{n},crop={cw}:{ch}:0:0,scale={s}:{sh}:flags=lanczos,format=rgba,tile={min(col, n)}x{-(-n // col)}:color=black@0', q))
    return [s, sh, min(col, n)]
c = lambda a: C[a + '.dds.zst']
usa = {N[str(n[0])]['icon'] for n in D['nos'] if n[3] != 3}; a64, a128 = c('skills_64_64_BC1'), c('skills_128_128_BC1')
p64 = sorted(usa & set(a64)); p128 = sorted((usa & set(a128)) - set(p64)); falta = usa - set(p64) - set(p128); print('sem icone (maestrias)', len(falta))
L = c('legion_128_128_BC1'); leg = ['KalguuranStrNotable', 'KalguuranDexNotable', 'KalguuranIntNotable', 'AbyssStrNotable', 'AbyssDexNotable', 'AbyssIntNotable', 'KalguuranStrKeystone', 'KalguuranDexKeystone', 'KalguuranIntKeystone', 'AmanamusDefiance', 'KulemaksSovereignty', 'KurgasAmbition', 'TecrodsBrutality', 'UlamansVision']
g = c('group-background_160_164_BC7'); ks = c('group-background_228_232_BC7'); ps = c('group-background_112_112_BC7'); js = c('jewel-sockets_160_164_BC7'); lc = c('legion_572_572_BC7'); base = 'art/textures/interface/2d/2dart/uiimages/ingame/'
F = {'p': folha('skills_64_64_BC1', [a64[i] for i in p64], 'p'), 'g': folha('skills_128_128_BC1', [a128[i] for i in p128], 'g', escala=128),
     'l': folha('legion_128_128_BC1', [L[f'Art/2DArt/SkillIcons/passives/{i}.dds'] for i in leg], 'l', q=94),
     'm': folha('group-background_160_164_BC7', [g[i][4] for i in ('NotableFrameUnallocated', 'NotableFrameAllocated', 'JewelFrameUnallocated', 'JewelFrameAllocated')], 'm', (151, 152), q=94),
     'k': folha('group-background_228_232_BC7', [ks['KeystoneFrameUnallocated'][4], ks['KeystoneFrameAllocated'][4]], 'k', (217, 221), q=94),
     's': folha('group-background_112_112_BC7', [ps['PSSkillFrame'][4], ps['PSSkillFrameActive'][4]], 's', (102, 102), q=94),
     'j': folha('jewel-sockets_160_164_BC7', [js['Heroic Tragedy'][4], js['Undying Hate'][4]], 'j', (151, 152), q=95),
     'c': folha('legion_572_572_BC7', [lc[base + f'passiveskillscreenkalguuranjewelcircle{i}.dds'][4] for i in (2,)], 'c', (562, 562), col=2),
     'a': folha('legion_1032_1032_BC7', [1], 'a', (1023, 1023), escala=800)}
open(f'{saida}/bc7.json', 'w').write(json.dumps(BC7)); subprocess.run(['node', f'{aqui}/bc7.mjs', puppeteer, f'{saida}/bc7.json', saida], check=True); os.remove(f'{saida}/bc7.json')
for nome, ext, vf, q in TAREFAS:
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{saida}/{nome}.{ext}', '-vf', vf, '-frames:v', '1', '-c:v', 'libwebp', '-q:v', str(q), '-compression_level', '6', f'{saida}/{nome}.webp'], check=True); os.remove(f'{saida}/{nome}.{ext}')
onde = {**{i: ['p', k] for k, i in enumerate(p64)}, **{i: ['g', k] for k, i in enumerate(p128)}}
json.dump({'folhas': F, 'no': {n[0]: onde.get(N[str(n[0])]['icon'], 0) for n in D['nos'] if n[3] != 3}, 'leg': leg}, open(f'{saida}/icones.json', 'w'), separators=(',', ':'))
for f in sorted(os.listdir(saida)): print(f, os.path.getsize(f'{saida}/{f}') // 1024, 'KB')
