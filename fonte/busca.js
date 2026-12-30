// worker: keeps one result table per jewel and socket, so changing the wanted effects is instant
const tabelas = {};
let dados = null, junta = null;
function tabela(fam, soq) { // one entry per effect: which passive (no) got which effect (ef); ini says where each number starts
  const k = fam + soq; if (tabelas[k]) return tabelas[k];
  const [min, max, passo] = dados.faixas[fam], n = (max - min) / passo + 1, ini = new Uint32Array(n + 1); let no = new Uint16Array(n * 48), ef = new Uint8Array(n * 48), t = 0;
  for (let i = 0; i < n; i++) {
    for (const [id, , l] of junta(fam, soq, min + i * passo)) for (const c of l) {
      if (t === no.length) { const a = new Uint16Array(t * 1.5 | 0), b = new Uint8Array(a.length); a.set(no); b.set(ef); no = a; ef = b; }
      no[t] = id; ef[t++] = c[0];
    }
    ini[i + 1] = t;
  }
  return tabelas[k] = { ini, no: no.slice(0, t), ef: ef.slice(0, t) };
}
onmessage = ({ data: m }) => {
  if (m.dados) { dados = m.dados; junta = abreJogo(dados); return; }
  const { pedido, fam, soq, quer, exige, pula, limite } = m, { ini, no, ef } = tabela(fam, soq), [min, , passo] = dados.faixas[fam];
  const q = new Uint8Array(256), fora = new Uint8Array(65536), conta = new Uint16Array(256), niveis = {}; for (const e of quer) q[e] = 1; for (const id of pula) fora[id] = 1;
  for (let i = 0; i < ini.length - 1; i++) {
    let c = 0, ultimo = -1; conta.fill(0);
    for (let j = ini[i]; j < ini[i + 1]; j++) if (q[ef[j]] && !fora[no[j]]) { conta[ef[j]]++; if (no[j] !== ultimo) { c++; ultimo = no[j]; } }
    if (!c || !exige.every(([e, n]) => conta[e] >= n)) continue; // at least n of that one
    (niveis[c] ??= []).push(min + i * passo);
  }
  // only the four best levels travel back; the rest is just counted
  const ordem = Object.keys(niveis).map(Number).sort((a, b) => b - a);
  postMessage({ pedido, soq, niveis: ordem.map((c, i) => [c, niveis[c].length, i < 4 ? niveis[c].slice(0, limite) : []]) });
};
