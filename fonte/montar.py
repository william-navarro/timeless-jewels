# builds "../Timeless Jewels.html" (one file, works offline). usage: python -X utf8 montar.py [other output file]
import base64, json, sys
from pathlib import Path
A = Path(__file__).resolve().parent; le = lambda n: (A / n).read_text(encoding='utf8'); js = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
def imagens(I, p): I['img'] = {k: 'data:image/webp;base64,' + base64.b64encode((A / f'{p}/{k}.webp').read_bytes()).decode() for k in I['folhas']}; return I
D2 = json.loads(le('dados/arvore.json')); I2 = json.loads(le('dados/icones/icones.json')); E = json.loads(le('dados/icones-efeitos.json'))
I2['efeito'] = {f: [I2['leg'].index(E[f][p[0]]) for p in F['pool']] for f, F in D2['fam'].items()}
D1 = json.loads(le('dados/poe1/arvore.json')); I1 = json.loads(le('dados/poe1/icones/icones.json')); D1['nos'] = [n[:6] for n in D1['nos']]
for F in D1['fam'].values(): F['lideres'] = [l[:3] for l in F['lideres']]; F['pool'] = [[*p[:3], None, p[4]] for p in F['pool']]
h = le('modelo.html')
for m, c in (('/*CSS*/', le('estilo.css')), ('<!--LIC-->', le('licencas.txt').replace('<', '&lt;')), ('/*MOTOR*/', le('motor.js') + le('motor1.js') + le('comum.js')), ('/*BUSCA*/', le('busca.js')), ('/*APP*/', le('app.js')),
             ('/*ICONES1*/', js(imagens(I1, 'dados/poe1/icones'))), ('/*DADOS1*/', js(D1)), ('/*ICONES2*/', js(imagens(I2, 'dados/icones'))), ('/*DADOS2*/', js(D2))):
    assert h.count(m) == 1, m; h = h.replace(m, c)
s = Path(sys.argv[1]) if len(sys.argv) > 1 else A.parent / 'Timeless Jewels.html'; s.write_text(h, encoding='utf8', newline='\n'); print(s.name, round(s.stat().st_size / 1024), 'KB')
