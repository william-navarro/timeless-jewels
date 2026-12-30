const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let guardado = {}; try { guardado = JSON.parse(localStorage.joias || '{}'); } catch {}
// everything that belongs to one game; the switch just changes which one is in use
const FIXO = {
  1: { ligas: ['Covens', 'Hardcore Covens', 'Standard', 'Hardcore'], troca: 'trade/search', tam: [51, 76, 109, 76], ponto: [38, 62, 95], moldura: [.67, .645, .624], lado: [26900, 22000, -860, 100],
    cor: { vanity: '#ff7a70', pride: '#ff9d5c', restraint: '#e6c34a', faith: '#6fce7c', hubris: '#d8d3c4', tragedy: '#5cb8ff', tecrod: '#ff8f7a', ulaman: '#9ad86a', kurgal: '#7fb4ff', amanamu: '#c9a4ff' }, dica: 'life, crit, minion' },
  2: { ligas: ['Conquerors of Wraeclast', 'HC Conquerors of Wraeclast', 'Standard', 'Hardcore'], troca: 'trade2/search/poe2', tam: [40, 68, 96, 80], ponto: [30, 55, 85], moldura: [.68, .71, .57], lado: [25800, 25800, 0, 0],
    cor: { heroic: '#7fbaff', hate: '#bccf55' }, dica: 'life, crit, minion', nome: { heroic: 'Heroic Tragedy', hate: 'Undying Hate' }, stat: { heroic: [21, 22, 23], hate: [24, 25, 26, 27, 28] }, lider: { heroic: [6, 7, 8], hate: [9, 10, 11, 12, 13] } }
};
const ATRIB = /^\+\d+ to (Strength|Dexterity|Intelligence)$/;
function monta(id) {
  const D = JSON.parse($('#d' + id).textContent), I = JSON.parse($('#i' + id).textContent), J = { id, D, I, ...FIXO[id], RAIO: D.raio || 1260 };
  const NOS = J.NOS = D.nos.map(([id, x, y, tipo, nome, txt]) => ({ id, x, y, tipo, nome, txt })), NO = J.NO = new Map(NOS.map(n => [n.id, n]));
  for (const n of NOS) if (n.tipo === 0 && !I.no[n.id] && !/^[A-Z]+$/.test(n.nome)) n.tipo = -1; // mastery emblems: not real passives
  D.elos = D.elos.filter(e => NOS[e[0]].tipo >= 0 && NOS[e[1]].tipo >= 0);
  J.fams = Object.keys(D.fam); for (const f of J.fams) { const F = D.fam[f]; if (id === 2) Object.assign(F, { nome: J.nome[f], passo: 1, min: FAMILIA[f].min, max: FAMILIA[f].max, id: 0 }); }
  J.SOQ = Object.entries(D.soquetes).map(([k, v]) => {
    const [linha, ids, ks] = id === 2 ? v : [0, ...v], n = NO.get(+k), viz = ids.map(i => NO.get(i)).sort((a, b) => Math.hypot(a.x - n.x, a.y - n.y) - Math.hypot(b.x - n.x, b.y - n.y));
    return { id: +k, linha, ids: viz.map(v => v.id), ks, x: n.x, y: n.y, perto: viz.find(v => v.tipo === 1).nome };
  }); J.SOQID = new Map(J.SOQ.map(s => [s.id, s])); J.MAXN = Math.max(...J.SOQ.map(s => s.ids.length));
  // what the calculation needs, in the page and in the workers
  J.dados = { jogo: id, soquetes: Object.fromEntries(J.SOQ.map(s => [s.id, [s.linha, s.ids]])), faixas: Object.fromEntries(J.fams.map(f => [f, [D.fam[f].min, D.fam[f].max, D.fam[f].passo]])) };
  if (id === 2) J.dados.pesos = Object.fromEntries(J.fams.map(f => [f, D.fam[f].pool.map(p => p[2])]));
  else { J.dados.tipos = NOS.map(n => [n.id, n.tipo === 0 && n.txt.length === 1 && ATRIB.test(n.txt[0]) ? 3 : n.tipo]); J.dados.rede = D.rede; J.dados.fam = Object.fromEntries(J.fams.map(f => { const { id, passo, v, rep, add } = D.fam[f]; return [f, { id, passo, v, rep, add }]; })); }
  const g = (id === 2 ? guardado : guardado.poe1) || {}, vazio = v => Object.fromEntries(J.fams.map(f => [f, v()]));
  J.S = { fam: J.fams[0], modo: 'tem', soq: null, num: vazio(() => null), lider: vazio(() => null), quer: vazio(() => new Map), pula: new Set(g.pula || []), todos: false, antes: 'tem', nome: null, fsal: '', liga: J.ligas.includes(g.liga) ? g.liga : J.ligas[0], filtro: '', realce: null, abertos: {} };
  return J;
}
const JOGOS = { 1: monta(1), 2: monta(2) };
let J, D, I, NOS, NO, SOQ, SOQID, MAXN, RAIO, TAM, S, IMG, PEL, PNO, junta;
function usaJogo(id) {
  J = JOGOS[id]; ({ D, I, NOS, NO, SOQ, SOQID, MAXN, RAIO, S } = J); TAM = J.tam;
  if (!J.IMG) { // first time in this game: images and outlines
    J.IMG = {}; for (const f in I.img) { J.IMG[f] = new Image; J.IMG[f].onload = () => desenha(); J.IMG[f].src = I.img[f]; }
    J.junta = abreJogo(J.dados); J.PEL = new Path2D; J.PNO = [new Path2D, new Path2D, new Path2D]; D.elos.forEach(e => traco(J.PEL, e));
    for (const n of NOS) if (n.tipo >= 0 && n.tipo < 3) { const t = J.ponto[n.tipo]; J.PNO[n.tipo].moveTo(n.x + t, n.y); J.PNO[n.tipo].arc(n.x, n.y, t, 0, 7); }
  }
  ({ IMG, PEL, PNO, junta } = J); if (trab) { trab.forEach(w => w.terminate()); trab = null; }
  const r = document.documentElement.style; r.setProperty('--leg', `url(${I.img.l})`); r.setProperty('--nleg', nleg() * 100 + '%'); r.setProperty('--joia', `url(${I.img.j})`); r.setProperty('--njoia', J.fams.length * 100 + '%');
  document.body.dataset.jogo = id; $('.joias').innerHTML = J.fams.map((f, i) => `<button data-j="${f}"><i style="background-position:${lugar(i, J.fams.length)}"></i><span>${D.fam[f].nome}</span></button>`).join('');
  $('#liga').innerHTML = J.ligas.map(l => `<option ${l === S.liga ? 'selected' : ''}>${l}</option>`).join('');
  for (const b of document.querySelectorAll('[data-jogo]')) if (b.tagName === 'BUTTON') { b.classList.toggle('on', +b.dataset.jogo === id); b.setAttribute('aria-pressed', +b.dataset.jogo === id); }
}
function trocaJogo(id) {
  if (id === J.id) return; J.V = V; if (P.on) abreAchar(false); cancelAnimationFrame(anima); dica(null); sobre = null; const antes = S.modo; usaJogo(id);
  if (antes === 'salvas' && S.modo !== 'salvas') { S.antes = S.modo; S.modo = 'salvas'; } else if (antes !== 'salvas' && S.modo === 'salvas') S.modo = S.antes;
  V = J.V || vista(S.soq); salva(); muda(); $('main').scrollTop = 0;
}
const nleg = () => I.nleg || 14, lugar = (i, n) => `${n > 1 ? i / (n - 1) * 100 : 0}% 0`;
const ic = i => i >= 0 ? `<span class="ic" style="background-position:${lugar(i, nleg())}"></span>` : `<span class="ic joia" style="background-position:${lugar(J.fams.indexOf(S.fam), J.fams.length)}"></span>`;
const icEf = e => ic(I.efeito[S.fam][e]), icLid = l => ic(iLid(l)), iLid = l => (J.lider || I.lider)[S.fam][l];
const salva = () => { try { const g = j => ({ liga: JOGOS[j].S.liga, pula: [...JOGOS[j].S.pula] }); localStorage.joias = JSON.stringify({ ...g(2), poe1: g(1), jogo: J.id }); } catch {} };

/* ---------- effect texts ---------- */
// PoE 1 effects have rolled values: {0} in the text is roll 0. Without a jewel the range is shown; with several passives, the total
const n1 = x => String(Math.round(x * 10) / 10);
const linhasDe = (p, l) => p[1].map(t => t.replace(/\{(\d)\}/g, (_, i) => { const [a, b, e] = p[2][i]; return l ? n1(l.reduce((s, c) => s + c[+i + 1], 0) / e) : `(${n1(a / e)}–${n1(b / e)})`; }));
const nomeDe = (p, l) => p[0] || linhasDe(p, l).join(', '), corpoDe = (p, l) => p[0] ? linhasDe(p, l) : [], rola = p => Array.isArray(p[2]) && p[1].some(t => t.includes('{'));
const pequenaMuda = F => J.id === 1 && (F.id === 1 || F.id > 6); // small passives get different effects too
const procuravel = p => J.id === 2 || p[4] & 6 || pequenaMuda(D.fam[S.fam]);
const andante = () => D.fam[S.fam].id > 6; // Abyss jewels walk along the tree instead of using a circle
const incerto = s => andante() && s && D.rede.find(n => n[0] === s.id)[3].some(i => D.praga.includes(i));
const AVISO = '<p class="nota">Large socket: the 3.30 patch added hidden passives here, so this path is not confirmed. Check it in the game before buying.</p>';

/* ---------- jewel ---------- */
const vale1 = (F, n) => Number.isInteger(n) && n >= F.min && n <= F.max && (n - F.min) % F.passo === 0, valido = () => vale1(D.fam[S.fam], S.num[S.fam]);
let efeito = new Map(), ALVO = new Set(), KS = []; // for the jewel being shown: node id -> { t: replaced?, c: [[effect, ...rolls]] }; passives it can change; keystones it takes
function calcula() {
  const s = SOQID.get(S.soq); efeito = new Map(); KS = s && !andante() ? s.ks : [];
  if (s && valido()) for (const [id, t, c] of junta(S.fam, s.id, S.num[S.fam])) if (NO.get(id).tipo === 2) KS = [...KS, NO.get(id).nome]; else efeito.set(id, { t, c });
  ALVO = new Set(s && !andante() ? s.ids : efeito.keys());
}
const tem = (id, q) => efeito.get(id)?.c.some(c => q.has(c[0]));
const lideres = () => { const F = D.fam[S.fam], l = S.lider[S.fam]; return l !== null ? [l] : F.lideres.map((_, i) => i).slice(0, F.antigos ? -1 : undefined); }; // "Any" leaves the legacy one out
function linkTroca(nums) {
  const ids = lideres().map(i => J.id === 2 ? 'explicit.stat_3418580811|' + J.stat[S.fam][i] : 'explicit.pseudo_timeless_jewel_' + D.fam[S.fam].lideres[i][0].toLowerCase());
  const filters = nums.flatMap(n => ids.map(id => ({ id, value: { min: n, max: n } })));
  const q = { query: { status: { option: 'securable' }, stats: [{ type: 'count', value: { min: 1 }, filters }] }, sort: { price: 'asc' } };
  return `https://www.pathofexile.com/${J.troca}/` + encodeURIComponent(S.liga) + '?q=' + encodeURIComponent(JSON.stringify(q));
}
const porVez = () => Math.floor(15 / lideres().length); // the trade site refuses bigger searches
const troca = nums => window.open(linkTroca(nums), '_blank', 'noopener');

/* ---------- search ---------- */
const FONTE_W = $('#motor').textContent + $('#busca').textContent, QTD = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 2));
let trab = null, pedido = 0, faltam = 0, achados = [], total = 0, tBusca;
function ligaTrab() {
  if (trab) return; const u = URL.createObjectURL(new Blob([FONTE_W], { type: 'text/javascript' }));
  trab = Array.from({ length: QTD }, () => { const w = new Worker(u); w.postMessage({ dados: J.dados }); w.onmessage = chegou; return w; });
}
function busca() {
  pedido++; achados = []; faltam = total = 0; S.abertos = {};
  const q = S.quer[S.fam]; if (S.modo !== 'busca' || !q.size || (!S.todos && !S.soq)) return;
  ligaTrab(); const l = S.todos ? SOQ : [SOQID.get(S.soq)]; faltam = total = l.length;
  for (const s of l) trab[SOQ.indexOf(s) % QTD].postMessage({ pedido, fam: S.fam, soq: s.id, quer: [...q.keys()], exige: [...q].filter(e => e[1]), pula: [...S.pula], limite: S.todos ? 400 : 1e5 });
}
function chegou({ data: m }) {
  if (m.pedido !== pedido) return; faltam--; achados.push(m);
  if (!faltam) { clearTimeout(tBusca); tBusca = 0; mostraAchados(); } else if (!tBusca) tBusca = setTimeout(() => { tBusca = 0; mostraAchados(); }, 150);
}
function niveis() {
  const m = new Map(); for (const a of achados) for (const [c, n, l] of a.niveis) { const v = m.get(c) || { n: 0, l: [] }; v.n += n; for (const x of l) v.l.push([x, a.soq]); m.set(c, v); }
  return [...m].sort((a, b) => b[0] - a[0]);
}

// trade batches: the first ones by default, then the next ones; any change in the search goes back to the first
function lotes() {
  const c = JSON.stringify([S.fam, [...S.quer[S.fam]].sort((a, b) => a[0] - b[0]), S.todos || S.soq, S.lider[S.fam], S.liga, [...S.pula].sort()]);
  if (S.loteDe !== c) { S.loteDe = c; S.lote = {}; } return S.lote; // level -> where the last opened batch starts
}

/* ---------- panel ---------- */
const nomeSoq = s => 'Near ' + esc(s.perto);
function pinta() {
  const F = D.fam[S.fam], css = document.documentElement.style; css.setProperty('--cor', J.cor[S.fam]); css.setProperty('--cor2', J.cor[S.fam] + '1f');
  for (const b of document.querySelectorAll('[data-j]')) { b.classList.toggle('on', b.dataset.j === S.fam); b.setAttribute('aria-pressed', b.dataset.j === S.fam); }
  for (const b of document.querySelectorAll('[data-m]')) { b.classList.toggle('on', b.dataset.m === S.modo); b.setAttribute('aria-pressed', b.dataset.m === S.modo); }
  const ns = leSalvas().length; $('[data-m=salvas]').textContent = ns ? `Saved (${ns})` : 'Saved';
  if (S.modo === 'salvas') return mostraSalvas();
  const s = SOQID.get(S.soq);
  const soq = s ? `<div class="rot"><span>Jewel socket: <span style="color:var(--texto)">${nomeSoq(s)}</span></span><button data-a="geral">Change</button></div>`
    : `<div class="vazio"><b>Click a jewel socket on the tree</b>The glowing diamonds are the sockets.</div>`;
  const lid = F.lideres.length < 2 ? '' : `<div class="rot"><span>Conqueror</span></div><div class="chips">${['Any', ...F.lideres.map((l, i) => l[0] + (F.antigos && i === F.lideres.length - 1 ? ' (legacy)' : ''))].map((n, i) => `<button class="chip ${(S.lider[S.fam] ?? -1) === i - 1 ? 'on' : ''}" data-l="${i - 1}">${esc(n)}</button>`).join('')}</div>`;
  if (S.modo === 'tem') {
    const n = S.num[S.fam], f = F;
    $('main').innerHTML = `<div class="rot"><label for="num">Number on the jewel</label><button data-a="cola">Paste item from game</button></div>
      <div class="num"><button data-a="menos" aria-label="Previous number">−</button><input id="num" inputmode="numeric" autocomplete="off" placeholder="${f.min} – ${f.max}" value="${n ?? ''}"><button data-a="mais" aria-label="Next number">+</button></div><div id="erro"></div>${lid}${soq.replace('class="vazio"', 'class="vazio" style="margin-top:16px"')}<div id="res"></div>`;
    mostraJoia();
  } else {
    const q = S.quer[S.fam];
    $('main').innerHTML = `<div class="rot"><label for="fil">What do you want from the jewel?</label>${q.size ? '<button data-a="limpa">Clear</button>' : ''}</div>
      ${q.size ? `<div class="quer">${[...q].map(([i, e]) => `<div>${icEf(i)}<span>${esc(nomeDe(F.pool[i]))}</span>${q.size > 1 || e ? `<label title="Minimum number of ${pequenaMuda(F) ? 'passives' : 'notables'} with ${esc(nomeDe(F.pool[i]))}. 0 = no minimum">min<input type="number" min="0" max="${MAXN}" value="${e}" data-e="${i}" class="${e ? 'on' : ''}"></label>` : ''}<button data-x="${i}" aria-label="Remove ${esc(nomeDe(F.pool[i]))}">✕</button></div>`).join('')}</div><div style="height:7px"></div>` : ''}
      <input class="busca" id="fil" autocomplete="off" placeholder="Search: ${J.dica}…" value="${esc(S.filtro)}"><div class="lista" id="lista"></div>
      <div class="rot"><span>Where</span></div><div class="seg"><button data-t="0" class="${S.todos ? '' : 'on'}">One socket</button><button data-t="1" class="${S.todos ? 'on' : ''}">All ${SOQ.length} sockets</button></div>
      ${S.todos ? '' : soq.replace('class="vazio"', 'class="vazio" style="margin-top:12px"')}${lid}<div id="res"></div>`;
    mostraLista(); mostraAchados();
  }
}
const palavras = () => S.filtro.toLowerCase().split(/\s+/).filter(Boolean);
function mostraLista() {
  const F = D.fam[S.fam], q = S.quer[S.fam], w = palavras(), curta = q.size && !w.length;
  $('#lista').innerHTML = curta ? '' : F.pool.map((p, i) => [p, i]).filter(([p, i]) => !q.has(i) && procuravel(p) && w.every(x => (p[0] + ' ' + p[1].join(' ')).toLowerCase().includes(x))).sort(([a], [b]) => (a[4] === 1) - (b[4] === 1) || (a[0] || a[1][0]).localeCompare(b[0] || b[1][0]))
    .map(([p, i]) => `<button class="ef com" data-q="${i}">${icEf(i)}<div><strong>${esc(nomeDe(p))}</strong><p>${corpoDe(p).map(esc).join('<br>')}</p>${pequenaMuda(F) && p[4] & 1 ? '<small>small passive</small>' : ''}</div></button>`).join('') || '<div class="vazio">No effect with these words.</div>';
}
function agrupa(quais) { // effect -> passives that got it and their rolls
  const m = new Map(); for (const [id, { c }] of efeito) if (!S.pula.has(id) && quais(NO.get(id))) for (const x of c) { if (!m.has(x[0])) m.set(x[0], { ids: [], r: [] }); m.get(x[0]).ids.push(id); m.get(x[0]).r.push(x); }
  return [...m].sort((a, b) => b[1].ids.length - a[1].ids.length);
}
const total1 = (p, r) => r.length > 1 && rola(p) ? ' <em>total</em>' : '';
function mostraJoia() {
  const n = S.num[S.fam], s = SOQID.get(S.soq), F = D.fam[S.fam], f = F;
  $('#erro').innerHTML = n !== null && !valido() ? `<p class="erro">${F.nome} goes from ${f.min} to ${f.max}${f.passo > 1 ? `, in steps of ${f.passo}` : ''}.</p>` : '';
  const l = S.lider[S.fam]; let h = '';
  if (s && valido()) {
    const fora = [...ALVO].filter(i => S.pula.has(i)), conta = t => [...ALVO].filter(i => NO.get(i).tipo === t && !S.pula.has(i)).length;
    const grupo = (quais, era) => agrupa(quais).map(([e, { ids, r }]) => { const p = F.pool[e]; return `<div class="ef com" data-r="${ids.join()}">${icEf(e)}<div><strong>${ids.length > 1 ? `<i>${ids.length}×</i>` : ''}${esc(nomeDe(p, r))}${p[0] ? '' : total1(p, r)}</strong><p>${corpoDe(p, r).map(esc).join('<br>')}${p[0] ? total1(p, r) : ''}</p>${era ? `<small>${ids.every(i => efeito.get(i).t && efeito.get(i).c[0][0] === e) ? 'was' : 'on'} ${[...new Set(ids)].map(i => esc(NO.get(i).nome)).join(', ')}</small>` : ''}</div></div>`; }).join('');
    h = `<div class="rot"><span>${conta(1)} notables change</span><button data-a="troca">Find on trade</button></div>${incerto(s) ? AVISO : ''}`;
    if (KS.length) h += `<div class="ef ks com">${l === null && F.lideres.length > 1 ? '' : icLid(l || 0)}<div><strong>${l === null && F.lideres.length > 1 ? 'Keystone' : esc(F.lideres[l || 0][1])}</strong><p>${l === null && F.lideres.length > 1 ? 'Pick the conqueror to see what the keystone becomes.' : F.lideres[l || 0][2].map(esc).join('<br>')}</p><small>was ${esc(KS.join(', '))}</small></div></div>`;
    h += grupo(n => n.tipo === 1, true); if (J.id === 1 && conta(0)) h += `<div class="rot"><span>${conta(0)} small passives change</span></div>` + grupo(n => n.tipo === 0, false);
    h += fora.length ? `<div class="rot"><span>Ignored: ${fora.map(i => esc(NO.get(i).nome)).join(', ')}</span><button data-a="volta">Restore</button></div>` : `<div class="rot"><span>Click a ${J.id === 1 ? 'passive' : 'notable'} on the tree to ignore it.</span></div>`;
  } else if (andante()) h = `<div class="ef ks com" style="margin-top:10px">${icLid(0)}<div><strong>${esc(F.lideres[0][1])}</strong><p>${F.lideres[0][2].map(esc).join('<br>')}</p><small>replaces the keystones it reaches</small></div></div>${s ? '<p class="nota">This jewel has no circle: it spreads along the tree from the socket. The number decides which passives it reaches.</p>' : ''}`;
  else if (l !== null) h = `<div class="ef ks com" style="margin-top:10px">${icLid(l)}<div><strong>${esc(F.lideres[l][1])}</strong><p>${F.lideres[l][2].map(esc).join('<br>')}</p><small>replaces a keystone inside the radius</small></div></div>`;
  $('#res').innerHTML = h;
}
function mostraAchados() {
  if (S.modo !== 'busca') return; const R = $('#res'), q = S.quer[S.fam]; if (!R) return;
  if (!q.size || (!S.todos && !S.soq)) { R.innerHTML = ''; return; }
  const ns = niveis(), p = porVez(), lt = lotes(), F = D.fam[S.fam]; let h = '';
  if (faltam) h += `<div class="rot"><span>Searching… ${total - faltam} of ${total}</span></div>`;
  else if (!ns.length) h = `<div class="vazio" style="margin-top:14px"><b>No jewel has this</b>Try a lower minimum${S.todos ? '' : ' or search all sockets'}.</div>`;
  if (ns.length && !S.todos && incerto(SOQID.get(S.soq))) h += AVISO;
  for (const [c, v] of ns.slice(0, 4)) {
    v.l.sort((a, b) => a[0] - b[0]); const nums = [...new Set(v.l.map(x => x[0]))], ini = lt[c], fim = ini === undefined ? 0 : ini + p, vistos = new Set(nums.slice(0, fim)), agora = new Set(nums.slice(ini ?? 0, fim));
    const quant = Math.max(S.abertos[c] || (c === ns[0][0] ? 12 : 5), fim ? v.l.findLastIndex(x => vistos.has(x[0])) + 1 : 0), l = v.l.slice(0, quant), prox = Math.max(fim, p), resto = nums.slice(prox, prox + p);
    const bt = (i, t, dicaBt) => `<button class="troca" data-n="${nums.slice(i, i + p).join()}" data-lote="${c},${i}" title="${dicaBt}">${t}</button>`;
    h += `<div class="nivel"><b>${c} ${c > 1 ? 'matches' : 'match'}</b><span>${v.n.toLocaleString('en')} ${v.n > 1 ? 'jewels' : 'jewel'}</span>${nums.length > 1 ? bt(0, `Trade first ${Math.min(p, nums.length)}`, 'Open the first ones on the trade site') : ''}${resto.length ? bt(prox, `Next ${resto.length}`, `Jewels ${prox + 1} to ${prox + resto.length} of ${nums.length.toLocaleString('en')}`) : ''}</div>`;
    h += l.map(([n, s]) => { const o = SOQID.get(s), m = new Map(); for (const [id, , l] of junta(S.fam, s, n)) if (!S.pula.has(id)) for (const x of l) if (q.has(x[0])) m.set(x[0], [...(m.get(x[0]) || []), x]);
      return `<div class="linha ${n === S.num[S.fam] && s === S.soq ? 'on' : ''} ${agora.has(n) ? 'lote' : ''}" data-v="${n},${s}" tabindex="0" role="button"><b>${n}${vistos.has(n) ? '<i title="Already opened on trade">✓</i>' : ''}</b><span>${[...m].sort((a, b) => b[1].length - a[1].length).map(([e, r]) => (r.length > 1 ? r.length + '× ' : '') + esc(rola(F.pool[e]) ? linhasDe(F.pool[e], r).join(', ') : nomeDe(F.pool[e]))).join('; ')}${S.todos ? `<br>${nomeSoq(o)}` : ''}</span><button class="troca" data-n="${n}">Trade</button></div>`; }).join('');
    if (v.l.length > quant) h += `<button class="mais" data-mais="${c}">Show more</button>`;
  }
  const y = $('main').scrollTop; R.innerHTML = h; $('main').scrollTop = y;
}
let tAviso; const avisa = t => { const a = $('#aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), 3200); };
function muda(tudo = true) { calcula(); if (P.on) procura(); if (tudo) { busca(); pinta(); } endereco(); desenha(); }
// the whole view as a short text: goes in the address and in the saved list
function estado(modo = S.modo === 'salvas' ? S.antes : S.modo) {
  const q = [...S.quer[S.fam]].map(([i, e]) => i + (e ? ':' + e : '')).join('.'), p = [['game', J.id === 1 ? 1 : ''], ['jewel', S.fam], ['mode', modo === 'busca' ? 'find' : ''], ['socket', S.soq], ['number', S.num[S.fam]], ['by', S.lider[S.fam] === null ? '' : D.fam[S.fam].lideres[S.lider[S.fam]][0]], ['want', q], ['all', S.todos ? 1 : '']];
  return p.filter(x => x[1]).map(x => x.join('=')).join('&');
}
function endereco() { try { history.replaceState(null, '', '#' + estado()); } catch {} }
function entende(t) {
  const p = new URLSearchParams(t), f = p.get('jewel'), jogo = p.get('game') === '1' ? 1 : 2, { D, SOQID, MAXN } = JOGOS[jogo]; if (!Object.hasOwn(D.fam, f || '')) return null;
  const l = D.fam[f].lideres.findIndex(x => x[0] === p.get('by')), quer = new Map();
  for (const q of (p.get('want') || '').split('.')) { const i = parseInt(q); if (D.fam[f].pool[i]) quer.set(i, q.endsWith('!') ? 1 : Math.min(MAXN, parseInt(q.split(':')[1]) || 0)); }
  return { jogo, fam: f, modo: p.get('mode') === 'find' ? 'busca' : 'tem', todos: p.get('all') === '1', soq: SOQID.has(+p.get('socket')) ? +p.get('socket') : null, num: /^\d{1,6}$/.test(p.get('number') || '') ? +p.get('number') : null, lider: l < 0 ? null : l, quer };
}
function aplica(t) {
  const e = entende(t); if (!e) return false; if (e.jogo !== J.id) { J.V = V; if (P.on) abreAchar(false); usaJogo(e.jogo); if (J.V) V = J.V; salva(); } S.fam = e.fam; S.modo = e.modo; S.todos = e.todos; S.soq = e.soq; S.num[e.fam] = e.num; S.lider[e.fam] = e.lider; S.quer[e.fam] = e.quer; S.filtro = ''; return true;
}

/* ---------- saved ---------- */
// read again before every change: the page can be open in two windows
const leSalvas = () => { try { const l = JSON.parse(localStorage.joiasSalvas || '[]'); return Array.isArray(l) ? l.filter(x => x && typeof x.nome === 'string' && entende(x.e)) : []; } catch { return []; } };
const gravaSalvas = l => { try { localStorage.joiasSalvas = JSON.stringify(l); return true; } catch { avisa('The browser did not let me save.'); return false; } };
const igual = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
function resumo(x) {
  const e = entende(x.e), G = JOGOS[e.jogo], F = G.D.fam[e.fam], s = G.SOQID.get(e.soq), onde = e.modo === 'busca' && e.todos ? 'All sockets' : s ? 'Near ' + s.perto : '';
  const oque = e.modo === 'busca' ? [...e.quer].map(([i, n]) => (n ? n + '+ ' : '') + nomeDe(F.pool[i])).join(', ') : '';
  return { G, fam: e.fam, titulo: F.nome + (e.num !== null ? ' ' + e.num : '') + (e.lider !== null ? ', ' + F.lideres[e.lider][0] : ''), linhas: [oque, `PoE ${G.id}` + (onde ? ', ' + onde : '')].filter(Boolean) };
}
let dlg = { velho: null }; // velho: item being renamed; null when saving the current view
function abreSalvar(velho = null) {
  if (!velho && S.soq === null && S.num[S.fam] === null && !S.quer[S.fam].size) return avisa('Pick a socket, a jewel or an effect first.');
  dlg = { velho }; $('#dtit').textContent = velho ? 'Rename' : 'Save this view'; $('#nome').value = velho || S.nome || ''; $('#dsalva').showModal(); $('#nome').select(); nomeMudou();
}
function nomeMudou() {
  const n = $('#nome').value.trim(), ja = leSalvas().some(x => igual(x.nome, n)) && !(dlg.velho && igual(dlg.velho, n));
  $('#dok').disabled = !n || (ja && !!dlg.velho); $('#dok').textContent = dlg.velho ? 'Rename' : ja ? 'Replace' : 'Save';
  $('#dmsg').textContent = ja ? (dlg.velho ? 'There is already one with this name.' : 'This name exists. It will be replaced.') : '';
}
function confirma() {
  const n = $('#nome').value.trim(); let l = leSalvas();
  if (dlg.velho) { l = l.map(x => x.nome === dlg.velho ? { ...x, nome: n } : x); if (!gravaSalvas(l)) return; if (S.nome === dlg.velho) S.nome = n; }
  else {
    const ids = S.todos && (S.modo === 'busca' || S.antes === 'busca') ? null : [...ALVO], x = { nome: n, e: estado(), p: [...S.pula].filter(i => !ids || ids.includes(i)) };
    if (!gravaSalvas([x, ...l.filter(o => !igual(o.nome, n))])) return; S.nome = n; avisa(`Saved: ${n}`);
  }
  pinta();
}
function abreSalva(nome) {
  const x = leSalvas().find(o => o.nome === nome); if (!x || !aplica(x.e)) return; S.nome = nome; calcula();
  const ids = S.modo === 'busca' && S.todos ? null : [...ALVO]; // ignored notables come back as they were
  for (const i of [...S.pula]) if (!ids || ids.includes(i)) S.pula.delete(i); for (const i of x.p || []) S.pula.add(i);
  salva(); muda(); foca(S.soq); $('main').scrollTop = 0;
}
function mostraSalvas() {
  const l = leSalvas();
  const listas = `<div class="rot"><span>Move the list to another computer or browser</span></div><div class="chips">${l.length ? '<button class="chip" data-a="copialista">Copy list</button>' : ''}<button class="chip" data-a="colalista">Paste list</button></div>`;
  if (!l.length) { $('main').innerHTML = '<div class="vazio"><b>Nothing saved yet</b>Set up a jewel or a search and click Save at the top.</div>' + listas; return; }
  $('main').innerHTML = `<input class="busca" id="fsal" autocomplete="off" aria-label="Search saved" placeholder="Search saved…" value="${esc(S.fsal)}"><div id="lsal" style="margin-top:10px"></div>${listas}`; listaSalvas(l);
}
function listaSalvas(l = leSalvas()) {
  const w = S.fsal.toLowerCase().split(/\s+/).filter(Boolean);
  $('#lsal').innerHTML = l.map(x => [x, resumo(x)]).filter(([x, r]) => w.every(p => (x.nome + ' ' + r.titulo + ' ' + r.linhas.join(' ')).toLowerCase().includes(p))).map(([x, r]) => `<div class="linha salva ${x.nome === S.nome ? 'on' : ''}" data-g="${esc(x.nome)}" tabindex="0" role="button">
    <i style="background-image:url(${r.G.I.img.j});background-size:${r.G.fams.length * 100}% 100%;background-position:${lugar(r.G.fams.indexOf(r.fam), r.G.fams.length)}"></i><span><strong>${esc(x.nome)}</strong>${esc(r.titulo)}${r.linhas.map(t => '<br>' + esc(t)).join('')}</span>
    <button data-ren="${esc(x.nome)}" title="Rename" aria-label="Rename ${esc(x.nome)}">✎</button><button data-del="${esc(x.nome)}" title="Delete" aria-label="Delete ${esc(x.nome)}">✕</button></div>`).join('') || '<div class="vazio">No saved item with these words.</div>';
}
// the whole list as text, to take it to another computer or browser
const MARCA = 'Timeless Jewels saved list\n', naoLista = () => avisa('Use Copy list in the other window first.');
const copiaLista = () => navigator.clipboard.writeText(MARCA + JSON.stringify(leSalvas())).then(() => avisa('List copied. Now use Paste list in the other window.'), () => avisa('The browser did not let me copy.'));
function colaLista(t) {
  t = t.replace(/\r/g, ''); if (!t.startsWith(MARCA)) return false; let n; try { n = JSON.parse(t.slice(MARCA.length)); } catch { return false; } if (!Array.isArray(n)) return false;
  const l = leSalvas(); let c = 0;
  for (const x of n.slice(0, 1000)) {
    if (!x || typeof x.nome !== 'string' || !x.nome.trim() || typeof x.e !== 'string' || !entende(x.e)) continue; const p = (Array.isArray(x.p) ? x.p : []).filter(Number.isInteger);
    let nome = x.nome.trim().slice(0, 60); const ja = l.find(o => igual(o.nome, nome)); if (ja && ja.e === x.e) continue; // already here
    for (let i = 2; l.some(o => igual(o.nome, nome)); i++) nome = `${x.nome.trim().slice(0, 54)} (${i})`; l.push({ nome, e: x.e, p }); c++;
  }
  if (gravaSalvas(l)) avisa(c ? `Added ${c} to the saved list.` : 'Everything in that list was already here.'); if (S.modo !== 'salvas') S.antes = S.modo; S.modo = 'salvas'; pinta(); return true;
}
// item text copied in the game with Ctrl+C
function cola(t) {
  t = t.replace(/Mazcotl/g, 'Ahuana'); // the other name of the same conqueror
  const outro = J.id === 1 ? 2 : 1, ordem = /in tribute to/i.test(t) ? [2] : /in the thrall of/i.test(t) ? [1] : [J.id, outro];
  for (const g of ordem) for (const f of JOGOS[g].fams) for (const [i, l] of JOGOS[g].D.fam[f].lideres.entries()) for (const lin of t.split(/\r?\n/)) {
    if (!lin.includes(l[0]) || /^\s*\{/.test(lin)) continue; const m = lin.match(/\d[\d,.]*/); if (!m) continue;
    if (g !== J.id) trocaJogo(g); S.fam = f; S.modo = 'tem'; S.num[f] = +m[0].replace(/\D/g, ''); S.lider[f] = i; muda(); avisa(`${D.fam[f].nome} ${S.num[f]} (${l[0]})`); return true;
  }
  return false;
}
const naoColou = () => avisa('Hover the jewel in the game, press Ctrl+C, then paste here.');
function mudaNum(n) { S.num[S.fam] = n; muda(false); if (S.modo === 'tem') mostraJoia(); }
function escolhe(id, voa = true) { S.soq = id; if (voa) foca(id); muda(); }

document.addEventListener('click', ev => {
  const b = ev.target.closest('button,[data-v],[data-g]'); if (!b) return; const d = b.dataset, q = S.quer[S.fam];
  if (d.jogo) trocaJogo(+d.jogo);
  else if (d.j) { S.fam = d.j; S.filtro = ''; muda(); }
  else if (d.m) { if (S.modo !== 'salvas') S.antes = S.modo; S.modo = d.m; S.fsal = ''; muda(); }
  else if (d.ren) abreSalvar(d.ren);
  else if (d.del) { if (b.textContent === '✕') { b.textContent = 'Delete?'; b.classList.add('certeza'); setTimeout(() => { b.textContent = '✕'; b.classList.remove('certeza'); }, 3000); } else { gravaSalvas(leSalvas().filter(x => x.nome !== d.del)); if (S.nome === d.del) S.nome = null; pinta(); } }
  else if (d.g) abreSalva(d.g);
  else if (d.a === 'salvar') abreSalvar();
  else if (d.f) { const l = P.grupos[d.f].nos.map(o => o.n); vaiNo(l[(l.indexOf(P.atual) + 1) % l.length]); }
  else if (d.a === 'achar') abreAchar(!P.on);
  else if (d.a === 'fechaachar') abreAchar(false);
  else if (d.a === 'cancela') $('#dsalva').close();
  else if (d.l) { S.lider[S.fam] = +d.l < 0 ? null : +d.l; const y = $('main').scrollTop; pinta(); $('main').scrollTop = y; endereco(); desenha(); }
  else if (d.t) { S.todos = d.t === '1'; muda(); }
  else if (d.q) { q.set(+d.q, 0); S.filtro = ''; muda(); $('#fil').focus({ preventScroll: true }); }
  else if (d.x) { q.delete(+d.x); muda(); }
  else if (d.n) { troca(d.n.split(',').map(Number)); if (d.lote) { const [c, i] = d.lote.split(',').map(Number); lotes()[c] = i; mostraAchados(); } }
  else if (d.v) { const [n, s] = d.v.split(',').map(Number); S.num[S.fam] = n; if (s !== S.soq) { S.soq = s; foca(s); } muda(false); mostraAchados(); }
  else if (d.mais) { S.abertos[d.mais] = (S.abertos[d.mais] || 12) + 30; mostraAchados(); }
  else if (d.a === 'mais' || d.a === 'menos') { const f = D.fam[S.fam], n = S.num[S.fam], p = d.a === 'mais' ? f.passo : -f.passo; mudaNum(n === null ? f.min : Math.max(f.min, Math.min(f.max, Math.round((n - f.min) / f.passo) * f.passo + f.min + p))); $('#num').value = S.num[S.fam]; }
  else if (d.a === 'limpa') { q.clear(); muda(); }
  else if (d.a === 'troca') troca([S.num[S.fam]]);
  else if (d.a === 'volta') { for (const i of ALVO) S.pula.delete(i); salva(); muda(); }
  else if (d.a === 'geral') { S.soq = null; muda(); foca(null); }
  else if (d.a === 'cola') (navigator.clipboard?.readText ? navigator.clipboard.readText() : Promise.reject()).then(t => cola(t) || naoColou(), naoColou);
  else if (d.a === 'copialista') copiaLista();
  else if (d.a === 'colalista') (navigator.clipboard?.readText ? navigator.clipboard.readText() : Promise.reject()).then(t => colaLista(t) || naoLista(), naoLista);
  else if (d.a === 'atualiza') { b.disabled = true; casa.postMessage('update'); }
  else if (d.a === 'depois') $('#nova').hidden = true;
  else if (d.a === 'sobre') $('dialog').showModal();
  else if (d.a === 'fecha') $('dialog').close();
});
document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches?.('.linha') && !ev.repeat) ev.target.click(); });
document.addEventListener('input', ev => {
  if (ev.target.id === 'num') { const t = ev.target.value.replace(/\D/g, '').slice(0, 6); if (t !== ev.target.value) ev.target.value = t; mudaNum(t ? +t : null); }
  if (ev.target.dataset.e) { // typing in the minimum box must not redraw it
    const c = ev.target, n = Math.max(0, Math.min(MAXN, parseInt(c.value) || 0)); if (c.value !== '' && String(n) !== c.value) c.value = n;
    c.classList.toggle('on', n > 0); S.quer[S.fam].set(+c.dataset.e, n); busca(); endereco();
  }
  if (ev.target.id === 'fsal') { S.fsal = ev.target.value; listaSalvas(); }
  if (ev.target.id === 'nome') nomeMudou();
  if (ev.target.id === 'txno') { P.atual = null; procura(); }
  if (ev.target.id === 'fil') { S.filtro = ev.target.value; mostraLista(); }
});
$('#dsalva form').addEventListener('submit', confirma);
addEventListener('storage', ev => { if (ev.key === 'joiasSalvas') pinta(); });
document.addEventListener('paste', ev => { if ($('#dsalva').open) return; const t = ev.clipboardData.getData('text'); if (colaLista(t) || cola(t)) ev.preventDefault(); else if (/\n/.test(t)) { ev.preventDefault(); naoColou(); } });
document.addEventListener('focusin', ev => { if (ev.target.dataset?.e) ev.target.select(); });
document.addEventListener('focusout', ev => { if (ev.target.dataset?.e && ev.target.value === '') ev.target.value = 0; });
$('main').addEventListener('mouseover', ev => { const r = ev.target.closest('[data-r]')?.dataset.r || null; if (r !== S.realce) { S.realce = r; desenha(); } });
$('main').addEventListener('mouseleave', () => { S.realce = null; desenha(); });
$('#liga').onchange = ev => { S.liga = ev.target.value; salva(); mostraAchados(); };

/* ---------- find a node ---------- */
const TIPO = ['Small passive', 'Notable', 'Keystone'], P = { on: false, grupos: [], lista: [], atual: null };
const lidAgora = () => D.fam[S.fam].lideres.length === 1 ? 0 : S.lider[S.fam];
function nomeNovo(n) { // what the jewel being shown turns this node into
  const e = efeito.get(n.id), F = D.fam[S.fam], l = lidAgora(); if (e) return S.pula.has(n.id) || !e.t || !e.c.length ? null : nomeDe(F.pool[e.c[0][0]], [e.c[0]]);
  return n.tipo === 2 && l !== null && KS.includes(n.nome) ? F.lideres[l][1] : null;
}
function procura() {
  const t = $('#txno').value.trim().toLowerCase(), w = t.split(/\s+/), tem = s => !!s && w.every(p => s.toLowerCase().includes(p)), m = new Map(), c = SOQID.get(S.soq) || { x: 0, y: 0 };
  if (t.length > 1) for (const n of NOS) {
    if (n.tipo < 0 || n.tipo > 2 || !I.no[n.id] || !n.txt.length) continue; const novo = nomeNovo(n);
    for (const [nome, virou] of [[n.nome, false], [novo, true]]) if (tem(nome)) { const k = n.tipo + nome + virou; if (!m.has(k)) m.set(k, { nome, tipo: n.tipo, virou, nos: [] }); m.get(k).nos.push({ n, novo }); break; }
  }
  const inicio = x => x.nome.toLowerCase().startsWith(t) ? 0 : 1;
  P.grupos = [...m.values()].sort((a, b) => inicio(a) - inicio(b) || b.tipo - a.tipo || a.nome.localeCompare(b.nome));
  for (const x of P.grupos) x.nos.sort((a, b) => Math.hypot(a.n.x - c.x, a.n.y - c.y) - Math.hypot(b.n.x - c.x, b.n.y - c.y));
  P.lista = P.grupos.flatMap(x => x.nos.map(o => o.n)); if (!P.lista.includes(P.atual)) P.atual = null;
  $('#lno').innerHTML = P.grupos.map((x, i) => { const q = x.nos.length, um = x.nos[0], extra = x.virou ? 'was ' + [...new Set(x.nos.map(o => o.n.nome))].join(', ') : q === 1 && um.novo ? 'becomes ' + um.novo : '';
    return `<button class="no" data-f="${i}"><strong>${esc(x.nome)}</strong><small>${TIPO[x.tipo]}${q > 1 ? ` · ${q} on the tree` : ''}${extra ? ' · ' + esc(extra) : ''}</small></button>`; }).join('') || (t.length > 1 ? '<p>No node with this name.</p>' : '');
  marcaNo();
}
function marcaNo() {
  const i = P.lista.indexOf(P.atual); $('#cont').textContent = P.lista.length ? (i < 0 ? '' : i + 1 + ' of ') + P.lista.length : '';
  [...$('#lno').querySelectorAll('.no')].forEach((b, j) => { const on = i >= 0 && P.grupos[j].nos.some(o => o.n === P.atual); b.classList.toggle('on', on); if (on) b.scrollIntoView({ block: 'nearest' }); });
  desenha();
}
function vaiNo(n) { if (!n) return; P.atual = n; marcaNo(); const k = Math.max(V.k, vista(SOQ[0].id).k); voa({ k, x: n.x - esq() / 2 / k, y: n.y + baixo() / 2 / k }); }
function passaNo(d) { const l = P.lista, i = l.indexOf(P.atual); vaiNo(l[i < 0 ? (d > 0 ? 0 : l.length - 1) : (i + d + l.length) % l.length]); }
function abreAchar(on = true) { P.on = on; $('#achar').hidden = !on; if (on) { procura(); $('#txno').focus(); $('#txno').select(); } else { P.atual = null; P.lista = []; desenha(); } }
document.addEventListener('keydown', ev => {
  const dialogo = $('dialog[open]');
  if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && !ev.shiftKey && ev.key.toLowerCase() === 'f') { ev.preventDefault(); if (!dialogo) abreAchar(); }
  else if (ev.key === 'Escape' && P.on && !dialogo) abreAchar(false);
  else if (ev.target.id === 'txno' && ['Enter', 'ArrowDown', 'ArrowUp'].includes(ev.key)) { ev.preventDefault(); passaNo(ev.key === 'ArrowUp' || ev.shiftKey ? -1 : 1); }
});
$('#lno').addEventListener('mousedown', ev => { if (ev.target.closest('.no')) ev.preventDefault(); }); // keep typing after a click

/* ---------- tree ---------- */
const cv = $('canvas'), g = cv.getContext('2d'); let V = { x: 0, y: 0, k: .035 }, L = 0, A = 0, quadro = 0, anima = null, sobre = null;
const traco = (p, e) => { const a = NOS[e[0]], b = NOS[e[1]]; if (e.length > 2) { const [, , cx, cy, r, a0, a1] = e; p.moveTo(cx + r * Math.cos(a0), cy + r * Math.sin(a0)); p.arc(cx, cy, r, a0, a1, a1 < a0); } else { p.moveTo(a.x, a.y); p.lineTo(b.x, b.y); } };
const dentro = (n, s) => andante() ? ALVO.has(n.id) || n.id === s.id || (n.tipo === 2 && KS.includes(n.nome)) : Math.hypot(n.x - s.x, n.y - s.y) <= RAIO;
let inter = { c: '' }; // links the jewel reaches
function interior(s) {
  const c = [J.id, s.id, andante() ? S.fam + S.num[S.fam] : ''].join(); if (inter.c === c) return inter.p; const e = new Path2D;
  D.elos.forEach(l => { if (dentro(NOS[l[0]], s) && dentro(NOS[l[1]], s)) traco(e, l); }); inter = { c, p: e }; return e;
}
const MOLD = ['s', 'm', 'k']; // frame sheets
function peca(f, i, x, y, m) { const [w, h, col] = I.folhas[f], a = m * h / w; g.drawImage(IMG[f], i % col * w, (i / col | 0) * h, w, h, x - m, y - a, m * 2, a * 2); }
function passiva(n, x, y, viva, leg) {
  const r = TAM[n.tipo] * V.k, f = MOLD[n.tipo], d = J.moldura[n.tipo], o = leg !== undefined ? ['l', leg] : I.no[n.id];
  const l = lidAgora(); if (n.tipo === 2 && l !== null && S.soq && KS.includes(n.nome)) { peca('l', iLid(l), x, y, r * d); viva = true; } else peca(o[0], o[1], x, y, r * d);
  peca(f, viva ? 1 : 0, x, y, r);
}
const largo = () => innerWidth > 760, esq = () => largo() ? 400 : 0, baixo = () => largo() ? 0 : innerHeight * .54;
const tela = n => [(n.x - V.x) * V.k + L / 2, (n.y - V.y) * V.k + A / 2];
function vista(id) { // framing: one socket, or the whole tree
  const s = SOQID.get(id), w = L - esq(), h = A - baixo(), z = RAIO * (andante() ? 3.4 : 2.5), [lx, ly, cx, cy] = s ? [z, z, s.x, s.y] : J.lado, k = Math.min(w / lx, h / ly);
  return { x: cx - esq() / 2 / k, y: cy + baixo() / 2 / k, k };
}
const foca = id => voa(vista(id));
function voa(b) {
  dica(null); sobre = null; const a = { ...V }, t0 = performance.now(), dur = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 520; cancelAnimationFrame(anima);
  const passo = t => { let p = Math.min(1, Math.max(0, (t - t0) / dur)); p = 1 - (1 - p) ** 3; const k = a.k * (b.k / a.k) ** p, q = a.k === b.k ? p : (1 / a.k - 1 / k) / (1 / a.k - 1 / b.k); V = { k, x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q }; desenha(); if (p < 1) anima = requestAnimationFrame(passo); };
  anima = requestAnimationFrame(passo);
}
const desenha = () => { quadro ||= requestAnimationFrame(() => { quadro = 0; pintaArvore(); }); };
function losango(x, y, r) { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); }
function pintaArvore() {
  const dpr = devicePixelRatio || 1, k = V.k, cor = J.cor[S.fam], s = SOQID.get(S.soq), anda = andante(), escuro = s && (!anda || ALVO.size), q = S.quer[S.fam];
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, L, A);
  const mundo = () => g.setTransform(dpr * k, 0, 0, dpr * k, dpr * (L / 2 - V.x * k), dpr * (A / 2 - V.y * k)), px = n => n / k;
  mundo();
  g.strokeStyle = '#6b5d3c'; g.lineWidth = Math.max(9, px(.8)); g.stroke(PEL);
  g.fillStyle = '#6d6143'; if (k < .1) g.fill(PNO[0]); g.fillStyle = '#a58a52'; if (k < .08) g.fill(PNO[1]); g.fillStyle = '#d9b26a'; if (k < .05) g.fill(PNO[2]);
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingQuality = 'high';
  const passivas = f => { for (const n of NOS) if (n.tipo >= 0 && n.tipo < 3 && k >= [.1, .08, .05][n.tipo] && I.no[n.id]) { const [x, y] = tela(n), r = TAM[n.tipo] * k; if (x > -r && y > -r && x < L + r && y < A + r && f(n)) passiva(n, x, y, false); } };
  passivas(n => !escuro || !dentro(n, s));
  if (escuro) { // everything outside the radius goes darker
    const [x, y] = tela(s), R = RAIO * k; g.beginPath(); g.rect(0, 0, L, A); if (!anda) g.arc(x, y, R, 0, 7); g.fillStyle = '#0a0b0e9c'; g.fill('evenodd');
    if (!anda) { const f = g.createRadialGradient(x, y, 0, x, y, R); f.addColorStop(0, cor + '24'); f.addColorStop(1, cor + '0a'); g.beginPath(); g.arc(x, y, R, 0, 7); g.fillStyle = f; g.fill(); }
    mundo(); g.strokeStyle = anda ? cor : '#b1945a'; g.lineWidth = Math.max(10, px(1)); g.stroke(interior(s)); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    passivas(n => !ALVO.has(n.id) && dentro(n, s)); if (k < .1) { g.fillStyle = '#b39a62'; for (const n of NOS) if (n.tipo === 0 && dentro(n, s)) { const [a, b] = tela(n); g.beginPath(); g.arc(a, b, 30 * k, 0, 7); g.fill(); } }
    if (!anda) { g.globalAlpha = .6; if (J.id === 1) peca('c', J.fams.indexOf(S.fam), x, y, R * 1.01); else g.drawImage(IMG[S.fam === 'hate' ? 'a' : 'c'], x - R * 1.015, y - R * 1.015, R * 2.03, R * 2.03); g.globalAlpha = 1; }
  }
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!s && k < .09) { g.font = '600 13px "Palatino Linotype",Palatino,Georgia,serif'; g.textAlign = 'center'; for (const [n, x, y] of D.classes) { const [X, Y] = tela({ x: x * 1.02, y: y * 1.02 }), c = n.split('/').pop(); g.lineWidth = 4; g.strokeStyle = '#0a0b0ee0'; g.strokeText(c, X, Y); g.fillStyle = '#c9b98f'; g.fillText(c, X, Y); } }
  for (const o of SOQ) {
    const [x, y] = tela(o); if (x < -40 || y < -40 || x > L + 40 || y > A + 40) continue; const r = Math.max(7, 88 * k), sel = o === s, h = sobre?.id === o.id;
    if (k >= .08) { const R = 80 * k * (h && !sel ? 1.12 : 1); if (sel || h) { g.shadowColor = cor; g.shadowBlur = 24; } if (s && !sel && !h) g.globalAlpha = .6; peca('m', sel ? 3 : 2, x, y, R); g.shadowBlur = 0; g.globalAlpha = 1; if (sel) peca('j', J.fams.indexOf(S.fam), x, y, R); continue; }
    if (sel || h || !s) { g.shadowColor = cor; g.shadowBlur = h ? 22 : 13; }
    losango(x, y, h || sel ? r * 1.25 : r); g.fillStyle = sel ? cor : '#171a22'; g.fill(); g.shadowBlur = 0; g.strokeStyle = s && !sel && !h ? cor + '88' : cor; g.lineWidth = 2; g.stroke();
  }
  if (s) rotulos(s, cor, q);
  if (P.on) aneis(s);
}
function aneis(s) { // nodes found by name
  for (const n of P.lista) {
    const [x, y] = tela(n), on = n === P.atual, r = Math.max(on ? 11 : 5, TAM[n.tipo] * V.k + (on ? 7 : 4)); if (x < -r || y < -r || x > L + r || y > A + r) continue;
    if (on && V.k >= .1 && !ALVO.has(n.id)) passiva(n, x, y, true);
    g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = on ? '#fff' : '#ff9d5c'; g.lineWidth = on ? 3 : 2; g.shadowColor = g.strokeStyle; g.shadowBlur = on ? 18 : 8; g.stroke(); g.shadowBlur = 0;
    if (on && !ALVO.has(n.id)) { g.font = '600 15px "Palatino Linotype",Palatino,Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#0a0b0ef0'; const t = nomeNovo(n) || n.nome; g.strokeText(t, x, y + r + 14); g.fillStyle = '#fff'; g.fillText(t, x, y + r + 14); }
  }
}
const curto = t => t.length > 40 ? t.slice(0, 38).trimEnd() + '…' : t; // some effects have no name, only a long text
function rotulos(s, cor, q) {
  const F = D.fam[S.fam], k = V.k, cheio = k > .13, real = S.realce?.split(',').map(Number), caixas = [], r = Math.max(5, TAM[1] * k), it = [...ALVO].map(id => ({ n: NO.get(id), e: efeito.get(id), p: S.pula.has(id) })).filter(o => o.n.tipo === 1 || k >= .1 || (S.modo === 'busca' && tem(o.n.id, q)));
  for (const o of it) [o.x, o.y] = tela(o.n); for (const o of it) { const r = Math.max(5, TAM[o.n.tipo] * k); caixas.push([o.x - r - 2, o.y - r - 2, o.x + r + 2, o.y + r + 2]); }
  const [sx, sy] = tela(s); caixas.push([sx - r * 1.8, sy - r * 1.8, sx + r * 1.8, sy + r * 1.8]);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  for (const o of it) {
    const bom = S.modo === 'busca' && q.size ? !!tem(o.n.id, q) : true, forte = real ? real.includes(o.n.id) : bom; o.forte = forte && !o.p;
    const e = !!o.e && !o.p, acesa = o.forte && (e || real), T = TAM[o.n.tipo], R = T * k * (real && o.forte ? 1.15 : 1), luz = o.n.tipo === 1 || real || (S.modo === 'busca' && q.size), leg = e && o.e.t && o.e.c.length ? I.efeito[S.fam][o.e.c[0][0]] : -1;
    if (acesa && luz) { g.beginPath(); g.arc(o.x, o.y, R * .9, 0, 7); g.shadowColor = cor; g.shadowBlur = 26; g.fillStyle = cor; g.fill(); g.shadowBlur = 0; }
    const m = V.k; if (R !== T * k) V.k = R / T; passiva(o.n, o.x, o.y, acesa, leg >= 0 ? leg : undefined); V.k = m;
    if (o.p || (e && !o.forte)) { g.beginPath(); g.arc(o.x, o.y, R, 0, 7); g.fillStyle = o.p ? '#0a0b0ebb' : '#0a0b0e99'; g.fill(); }
  }
  if (!cheio) return;
  for (const o of it.filter(o => o.n.tipo === 1).sort((a, b) => b.forte - a.forte)) { // new name on top, old one below, wherever there is room
    const c = o.e?.c.length && !o.p ? o.e.c[0] : null, novo = c ? nomeDe(F.pool[c[0]], [c]) : null, l1 = novo ? curto(novo) : o.n.nome, l2 = novo ? o.n.nome : o.p ? 'ignored' : ''; g.font = '600 14px "Palatino Linotype",Palatino,Georgia,serif'; let w = g.measureText(l1).width; g.font = '12px "Segoe UI",sans-serif'; w = Math.max(w, l2 ? g.measureText(l2).width : 0); const h = l2 ? 33 : 18, d = r + 5;
    const op = [[o.x - w / 2, o.y + d], [o.x - w / 2, o.y - d - h], [o.x + d, o.y - h / 2], [o.x - d - w, o.y - h / 2], [o.x + d, o.y + d * .5], [o.x - d - w, o.y + d * .5], [o.x + d, o.y - d * .5 - h], [o.x - d - w, o.y - d * .5 - h], [o.x - w / 2, o.y + d + 18], [o.x - w / 2, o.y - d - h - 18]];
    let m = null, mv = 1e9; for (const [x, y] of op) { let v = 0; for (const c of caixas) v += Math.max(0, Math.min(x + w + 3, c[2]) - Math.max(x - 3, c[0])) * Math.max(0, Math.min(y + h, c[3]) - Math.max(y, c[1])); if (v < mv) { mv = v; m = [x, y]; } if (!v) break; }
    const [x, y] = m, meio = x + w / 2; caixas.push([x - 3, y, x + w + 3, y + h]); g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = '#0a0b0ef0'; g.lineWidth = 5; const apaga = real && !o.forte || (S.modo === 'busca' && q.size && !o.forte && novo);
    g.font = '600 14px "Palatino Linotype",Palatino,Georgia,serif'; g.strokeText(l1, meio, y + 9); g.fillStyle = novo ? (apaga ? '#7f7d78' : cor) : o.p ? '#8d92a0' : '#e6e3da'; g.fillText(l1, meio, y + 9);
    if (l2) { g.font = '12px "Segoe UI",sans-serif'; g.strokeText(l2, meio, y + 25); g.fillStyle = apaga ? '#666a75' : '#9a9ea9'; g.fillText(l2, meio, y + 25); }
  }
}
function sob(X, Y) {
  const x = (X - L / 2) / V.k + V.x, y = (Y - A / 2) / V.k + V.y; let m = null, d = 1e9;
  for (const n of NOS) { const soq = n.tipo === 3 && SOQID.has(n.id), r = Math.max(TAM[n.tipo] + 14, (soq ? 15 : S.soq && n.tipo ? 9 : 5) / V.k), h = Math.hypot(n.x - x, n.y - y) - (soq ? r * .6 : 0); if (h < r && h < d && (soq || V.k > .06 || n.tipo === 2)) { d = h; m = n; } }
  return m;
}
function dica(n, X, Y) {
  const d = $('#dica'); if (!n) { d.style.display = 'none'; return; } const s = SOQID.get(S.soq); let h;
  if (n.tipo === 3) { const o = SOQID.get(n.id); if (!o) { d.style.display = 'none'; return; } h = `<b>Jewel socket</b>${andante() ? 'Spreads along the tree' : o.ids.filter(i => NO.get(i).tipo === 1).length + ' notables in radius'}${o.ks.length ? `<br>Keystone: ${esc(o.ks.join(', '))}` : ''}<em>${n.id === S.soq ? nomeSoq(o) : 'Click to use this socket'}</em>`; }
  else {
    const e = efeito.get(n.id), F = D.fam[S.fam], l = lidAgora(), ks = s && n.tipo === 2 && KS.includes(n.nome) && l !== null; h = '';
    if (e) {
      const nome = e.t && e.c.length, l0 = nome ? e.c[0] : null, p0 = l0 && F.pool[l0[0]], mais = e.c.slice(nome ? 1 : 0).flatMap(c => linhasDe(F.pool[c[0]], [c]));
      h = nome ? `<div class="topo">${icEf(l0[0])}<b class="novo">${esc(nomeDe(p0, [l0]))}</b></div>${corpoDe(p0, [l0]).map(esc).join('<br>')}` : `<b>${esc(n.nome)}</b>${n.txt.map(esc).join('<br>')}`;
      if (mais.length) h += `${p0?.[1].length || !nome ? '<br>' : ''}<span class="novo">${mais.map(esc).join('<br>')}</span>`;
      if (nome) h += `<em>was <s>${esc(n.nome)}</s>: ${n.txt.map(esc).join('; ')}</em>`;
    }
    else if (ks) h = `<div class="topo">${icLid(l)}<b class="novo">${esc(F.lideres[l][1])}</b></div>${F.lideres[l][2].map(esc).join('<br>')}<em>was <s>${esc(n.nome)}</s></em>`;
    else h = `<b>${esc(n.nome)}</b>${n.txt.map(esc).join('<br>')}`;
    if (ALVO.has(n.id)) h += `<em>${S.pula.has(n.id) ? 'Ignored. Click to use it again' : "Click to ignore it, if you won't allocate it"}</em>`;
  }
  d.innerHTML = h; d.style.display = 'block'; d.style.left = Math.min(X + 16, L - d.offsetWidth - 10) + 'px'; d.style.top = Math.min(Y + 16, A - d.offsetHeight - 10) + 'px';
}
const dedos = new Map(); let andou = 0;
cv.addEventListener('pointerdown', ev => { cv.setPointerCapture(ev.pointerId); if (!dedos.size) andou = 0; dedos.set(ev.pointerId, [ev.clientX, ev.clientY]); cancelAnimationFrame(anima); });
const zoom = (X, Y, f) => { const k = Math.max(.02, Math.min(1.1, V.k * f)), x = (X - L / 2) / V.k + V.x, y = (Y - A / 2) / V.k + V.y; V = { k, x: x - (X - L / 2) / k, y: y - (Y - A / 2) / k }; desenha(); };
cv.addEventListener('pointermove', ev => {
  const a = dedos.get(ev.pointerId), X = ev.clientX, Y = ev.clientY;
  if (a) {
    const dx = X - a[0], dy = Y - a[1]; andou += Math.abs(dx) + Math.abs(dy);
    if (dedos.size === 2) { const o = [...dedos].find(d => d[0] !== ev.pointerId)[1], v = Math.hypot(a[0] - o[0], a[1] - o[1]), n = Math.hypot(X - o[0], Y - o[1]); if (v > 5) zoom((X + o[0]) / 2, (Y + o[1]) / 2, n / v); V.x -= dx / 2 / V.k; V.y -= dy / 2 / V.k; }
    else { V.x -= dx / V.k; V.y -= dy / V.k; }
    dedos.set(ev.pointerId, [X, Y]); if (andou > 5) { cv.classList.add('arrasta'); dica(null); } desenha(); return;
  }
  const n = sob(X, Y); if (n !== sobre) { sobre = n; desenha(); } dica(n, X, Y); cv.classList.toggle('aponta', !!n && (SOQID.has(n.id) || ALVO.has(n.id)));
});
cv.addEventListener('pointerup', ev => {
  const foi = dedos.delete(ev.pointerId); cv.classList.remove('arrasta'); if (!foi || andou > 5 || dedos.size) return; const n = sob(ev.clientX, ev.clientY); if (!n) return;
  if (SOQID.has(n.id)) { if (n.id !== S.soq) escolhe(n.id); else foca(n.id); }
  else if (ALVO.has(n.id)) { S.pula.has(n.id) ? S.pula.delete(n.id) : S.pula.add(n.id); salva(); const y = $('main').scrollTop; muda(); $('main').scrollTop = y; dica(n, ev.clientX, ev.clientY); }
});
cv.addEventListener('pointercancel', ev => dedos.delete(ev.pointerId));
cv.addEventListener('pointerleave', () => { sobre = null; dica(null); desenha(); });
cv.addEventListener('wheel', ev => { ev.preventDefault(); cancelAnimationFrame(anima); zoom(ev.clientX, ev.clientY, Math.exp(-ev.deltaY * .0014)); }, { passive: false });
$('#geral').onclick = () => foca(null);
function mede() { L = innerWidth; A = innerHeight; const d = devicePixelRatio || 1; cv.width = L * d; cv.height = A * d; cv.style.width = L + 'px'; cv.style.height = A + 'px'; desenha(); }
// inside the installed program: version number and update notice
const casa = window.chrome?.webview;
if (casa) { casa.addEventListener('message', ({ data: m }) => { $('#versao').textContent = m.version; if (m.ready) { $('#nova span').textContent = `Version ${m.ready} is ready.`; $('#nova').hidden = false; } }); casa.postMessage('ready'); }
addEventListener('resize', mede); usaJogo(guardado.jogo === 1 ? 1 : 2); aplica(location.hash.slice(1)); mede(); V = vista(S.soq); muda();
