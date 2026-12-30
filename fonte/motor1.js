// Timeless jewel calculation for PoE 1 (own implementation on the same generator as PoE 2).
// Jewels 1-6 take the plain remainder; the Abyss ones (7-10) throw away the biased tail.
let recusa = false;
const abaixo = n => { if (!recusa) return sorteia() % n; if (n < 2) return 0; const max = 4294967296 - 4294967296 % n; let v; do v = sorteia(); while (v >= max); return v % n; };
const entre = (a, b) => b > a ? a + abaixo(b - a + 1) : a;
const semente = (id, n) => { chave[0] = id; chave[1] = n; semeia(2); };
// kind: 0 small, 1 notable, 3 small attribute. Returns [replaced, [effect, ...rolls], ...]: the replacement first, if any, then the additions
const vale = (l, t) => l.filter(x => x[1] & t);
function prepara1(F) { F.r = {}; F.a = {}; for (const [k, t] of [[0, 2], [1, 4], [3, 1]]) { F.r[k] = vale(F.rep, t); F.a[k] = vale(F.add, t); F.a[k].total = F.a[k].reduce((s, x) => s + x[2], 0); } return F; }
function resultado1(F, id, tipo, numero) {
  const v = F.v, n = numero / F.passo; recusa = F.id > 6; let troca = tipo === 3 ? v[0] : tipo === 0 ? v[1] : v[8] >= 100;
  if (tipo === 1 && !troca && v[8]) { semente(id, n); troca = abaixo(101) < v[8]; }
  semente(id, n); if (tipo === 1) abaixo(101);
  const saida = [!!troca], add = F.a[tipo]; let quantas;
  if (troca) {
    let soma = 0, fica = null; for (const r of F.r[tipo]) { soma += r[2]; if (abaixo(soma) < r[2]) fica = r; }
    if (!fica) return saida; saida.push([fica[0], ...fica[3].map(([a, b]) => entre(a, b))]);
    if (!fica[5]) return saida; quantas = entre(fica[4], fica[5]);
  } else { const i = tipo === 3 ? 2 : tipo === 0 ? 4 : 6; quantas = entre(v[i], v[i + 1]); }
  if (add.total) for (let k = 0; k < quantas; k++) { let x = abaixo(add.total), i = 0; while (x >= add[i][2]) x -= add[i++][2]; saida.push([add[i][0], ...add[i][3].map(([a, b]) => entre(a, b))]); }
  return saida;
}
// Abyss jewels do not use a circle: they walk 60 steps along the tree from the socket.
// Walk ported from github.com/Parazeya/abyss-jewels, MIT License, Copyright (c) 2026 poeqol.com
function caminho(rede, soq, numero) {
  recusa = true; semente(soq, numero); const visto = new Set, fila = [[soq, 1]], fim = []; let total = 1;
  for (let passo = 0; passo < 60 && fila.length; passo++) {
    let x = abaixo(total), i = 0; while (i < fila.length - 1 && fila[i][1] <= x) x -= fila[i++][1];
    const [[id, peso]] = fila.splice(i, 1), no = rede.get(id); total -= peso;
    for (const o of no[3]) if (!visto.has(o)) { visto.add(o); const w = rede.get(o)[1]; total += w; fila.push([o, w]); }
    if (no[2]) fim.push(id);
  }
  return fim;
}
