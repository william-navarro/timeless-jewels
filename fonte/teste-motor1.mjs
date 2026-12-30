// Confere o motor do PoE 1 com as tabelas do Path of Building. uso: node teste-motor1.mjs <pasta luts> <pasta tabelas> <NodeIndexMapping.lua> [passo das sementes]
import fs from 'node:fs'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
const [, , luts, tab, mapa, passo = '1'] = process.argv, aqui = fileURLToPath(new URL('.', import.meta.url)), P = +passo;
const { prepara1, resultado1, caminho } = new Function(fs.readFileSync(aqui + 'motor.js', 'utf8') + fs.readFileSync(aqui + 'motor1.js', 'utf8') + ';return{prepara1,resultado1,caminho}')();
const D = JSON.parse(fs.readFileSync(aqui + 'dados/poe1/arvore.json')), nos = new Map(D.nos.map(n => [n[0], n])), praga = new Set(D.praga), rede = new Map(D.rede.filter(n => !praga.has(n[0])).map(n => [n[0], [n[0], n[1], n[2], n[3].filter(o => !praga.has(o))]])); // the reference paths are older than the hidden 3.30 passives
const atrib = /^\+\d+ to (Strength|Dexterity|Intelligence)$/, tipo = n => n[3] === 0 && n[5].length === 1 && atrib.test(n[5][0]) ? 3 : n[3];
const gz = f => zlib.gunzipSync(fs.readFileSync(`${tab}/${f}`)).toString(), S = JSON.parse(gz('alternate_passive_skills.json.gz')), A = JSON.parse(gz('alternate_passive_additions.json.gz'));
const lua = fs.readFileSync(mapa, 'utf8'), idx = new Map([...lua.matchAll(/^nodeIDList\[(\d+)\] = \{ index = (\d+), size = (\d+)/gm)].map(m => [+m[2], [+m[1], +m[3]]]));
const g2 = {}; for (const m of lua.matchAll(/localIdToGlobalId"\]\[(\d+)\]\[(\d+)\] = (\d+)/g)) (g2[m[1]] ??= {})[m[2]] = +m[3];
const NOT = +lua.match(/sizeNotable"\] = (\d+)/)[1], NP = 337;
// numero global do PoB para cada troca/adicao, na mesma ordem das nossas listas
for (const F of Object.values(D.fam)) { let i = 0; const s = S.map((d, k) => [d, k]).filter(([d]) => d.AlternateTreeVersionsKey === F.id && !d.PassiveType.includes(4)); F.rep.forEach(r => r.pob = s[i++][1] + NP); i = 0; const a = A.map((d, k) => [d, k]).filter(([d]) => d.AlternateTreeVersionsKey === F.id); F.add.forEach(r => r.pob = a[i++][1]); }
// refaz o resultado com os numeros do PoB no lugar do efeito
const cru = F => prepara1({ ...F, rep: F.rep.map(r => [r.pob, ...r.slice(1)]), add: F.add.map(r => [r.pob, ...r.slice(1)]) });
let ruim = 0; const conta = (nome, n, e, ex) => { console.log(nome, n.toLocaleString('pt-BR'), 'conferidos,', e, 'diferentes', ex.length ? ex.slice(0, 4).join(' | ') : ''); ruim += e || !n; };
const quais = process.env.SO?.split(',');
for (const [k, arq] of [['pride', 'LethalPride'], ['restraint', 'BrutalRestraint'], ['faith', 'MilitantFaith'], ['hubris', 'ElegantHubris'], ['tragedy', 'HeroicTragedy']]) {
  if (quais && !quais.includes(k)) continue; const F = cru(D.fam[k]), b = zlib.inflateSync(fs.readFileSync(`${luts}/${arq}.zip`)), tam = (F.max - F.min) / F.passo + 1; let n = 0, e = 0; const ex = [];
  for (const [i, [id]] of idx) { if (i >= NOT || !nos.has(id) || nos.get(id)[3] !== 1) continue;
    for (let s = 0; s < tam; s += P) { const c = b[i * tam + s], q = g2[F.id]?.[c] ?? c, r = resultado1(F, id, 1, F.min + s * F.passo)[1][0]; n++; if (r !== q) { e++; if (ex.length < 4) ex.push(`${id}/${F.min + s * F.passo}: ${r} x ${q}`); } } }
  conta(k, n, e, ex);
}
if (!quais || quais.includes('vanity')) {
  const F = cru(D.fam.vanity), b = zlib.inflateSync(Buffer.concat([0, 1, 2, 3, 4].map(i => fs.readFileSync(`${luts}/GloriousVanity.zip.part${i}`)))), tam = 7901, N = idx.size; let o = N * tam, n = 0, e = 0; const ex = [];
  for (let i = 0; i < N; i++) { const [id, size] = idx.get(i), no = nos.get(id); let p = o; o += size;
    for (let s = 0; s < tam; s++) { const l = b[i * tam + s], x = p; p += l; if (!no || no[3] > 1 || s % P) continue; n++;
      const r = resultado1(F, id, tipo(no), 100 + s), v = [...b.subarray(x, x + l)], c = r.slice(1), q = l > 3 ? [...c.slice(1).map(y => g2[1]?.[y[0]] ?? y[0]), ...c.slice(1).flatMap(y => y.slice(1))] : c.flat(), w = l > 3 ? v.map((y, j) => j < l / 2 ? g2[1]?.[y] ?? y : y) : [g2[1]?.[v[0]] ?? v[0], ...v.slice(1)];
      if (q.join() !== w.slice(0, q.length).join()) { e++; if (ex.length < 4) ex.push(`${id}/${100 + s}: ${q} x ${w}`); } } }
  conta('vanity', n, e, ex);
}
if (!quais || quais.includes('abismo')) {
  const T = { 7: 'tecrod', 8: 'ulaman', 9: 'kurgal', 10: 'amanamu' }, C = {}; for (const f of Object.values(T)) C[f] = cru(D.fam[f]);
  for (const arq of ['abyss_lut.txt.gz', 'abyss_tail_draws.txt.gz']) { let n = 0, e = 0, fora = 0; const ex = [];
    for (const l of gz(arq).trim().split('\n')) { const [L, j, s, id, v] = l.split(' '); if (L !== 'S') continue; const no = nos.get(+id); if (!no || no[3] > 1) { fora++; continue; } n++;
      const F = C[T[j]], r = resultado1(F, +id, tipo(no), +s), t = r.slice(1).map((c, i) => `${r[0] && !i ? 1 : 2}:${c[0]}:${c.slice(1)}`).join(';') || '-'; if (t !== v) { e++; if (ex.length < 4) ex.push(`${j}/${id}/${s}: ${t} x ${v}`); } }
    conta(arq + ` (${fora} de fora)`, n, e, ex); }
  let n = 0, e = 0; const ex = []; for (const l of gz('abyss_regions.txt.gz').trim().split('\n')) { const [q, s, v] = l.split(' '); n++; const r = caminho(rede, +q, +s).join(); if (r !== (v ?? '')) { e++; if (ex.length < 2) ex.push(`${q}/${s}: ${r.slice(0, 60)} x ${v?.slice(0, 60)}`); } } conta('caminhos', n, e, ex);
}
console.log(ruim ? 'FALHOU' : 'TUDO OK'); process.exitCode = +!!ruim;
