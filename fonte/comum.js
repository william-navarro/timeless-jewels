// Both games behind one door: junta(jewel, socket, number) -> [[node id, replaced?, [[effect, ...rolls], ...]], ...]
function abreJogo(d) {
  if (d.jogo === 2) {
    const p = {}; for (const f in d.pesos) p[f] = prepara(d.pesos[f]);
    return (f, s, n) => { const [linha, ids] = d.soquetes[s], h = interno(f, linha, n); return ids.map(id => [id, true, [[resultado(p[f], id, h)]]]); };
  }
  const tipos = new Map(d.tipos), rede = new Map(d.rede.map(n => [n[0], n])), fam = {}; for (const f in d.fam) fam[f] = prepara1({ ...d.fam[f] });
  return (f, s, n) => {
    const F = fam[f], ids = F.id > 6 ? caminho(rede, s, n) : d.soquetes[s][1];
    return ids.map(id => { const t = tipos.get(id); if (t === 2) return [id, true, []]; const r = resultado1(F, id, t, n); return [id, r[0], r.slice(1)]; });
  };
}
