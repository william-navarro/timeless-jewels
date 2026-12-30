// Timeless jewel calculation for PoE 2 (public formula, own implementation).
const FAMILIA = { heroic: { id: 6, min: 100, max: 8000 }, hate: { id: 7, min: 79, max: 30977 } };
const st = new Uint32Array(4), chave = new Uint32Array(5);
function avanca() {
  let x = (st[0] & 0x7fffffff) ^ st[1] ^ st[2], y = st[3];
  y ^= y << 1; x ^= (x >>> 1) ^ y;
  st[0] = st[1]; st[1] = st[2]; st[2] = y ^ (x << 10); st[3] = x;
  if (x & 1) { st[1] ^= 0x8f7011ee; st[2] ^= 0xfc78ff1f; }
}
function sorteia() {
  avanca();
  const t = st[0] + (st[2] >>> 8) >>> 0;
  return (st[3] ^ t ^ (t & 1 ? 0x3793fdff : 0)) >>> 0;
}
function semeia(n) {
  st[0] = 0; st[1] = 0x8f7011ee; st[2] = 0xfc78ff1f; st[3] = 0x3793fdff;
  const f1 = x => Math.imul(x ^ (x >>> 27), 1664525), f2 = x => Math.imul(x ^ (x >>> 27), 1566083941);
  let r = f1(st[0] ^ st[1] ^ st[3]), i = 1;
  st[1] += r; r += n; st[2] += r; st[0] = r;
  for (let j = 0; j < 7; j++) {
    r = f1(st[i] ^ st[(i + 1) & 3] ^ st[(i + 3) & 3]); st[(i + 1) & 3] += r;
    r += (j < n ? chave[j] : 0) + i; st[(i + 2) & 3] += r; st[i] = r; i = (i + 1) & 3;
  }
  for (let j = 0; j < 4; j++) {
    r = f2(st[i] + st[(i + 1) & 3] + st[(i + 3) & 3] | 0); st[(i + 1) & 3] ^= r;
    r -= i; st[(i + 2) & 3] ^= r; st[i] = r; i = (i + 1) & 3;
  }
  for (let j = 0; j < 8; j++) avanca();
}
function interno(fam, linha, numero) {
  chave[0] = numero; chave[1] = FAMILIA[fam].id; chave[2] = 1; chave[3] = linha; chave[4] = 0;
  semeia(5); return (sorteia() & 0xffff) ^ 0x8000;
}
// cumulative totals and rejection limits, prepared once per pool
function prepara(pesos) {
  let t = 0; const total = pesos.map(p => t += p);
  return { pesos, total, lim: total.map(n => 4294967296 - 4294967296 % n) };
}
// index (in the family pool) of what the notable becomes
function resultado(p, id, oculto) {
  chave[0] = id; chave[1] = oculto; chave[2] = 12345; semeia(3);
  let a = st[0] | 0, b = st[1] | 0, c = st[2] | 0, d = st[3] | 0, fica = 0;
  const { pesos, total, lim } = p, n = pesos.length;
  for (let i = -1; i < n; i++) {
    const tot = i < 0 ? 101 : total[i], max = i < 0 ? 4294967296 - 4294967296 % 101 : lim[i]; let v;
    do {
      let x = (a & 0x7fffffff) ^ b ^ c, y = d ^ (d << 1);
      x ^= (x >>> 1) ^ y; a = b; b = c; c = y ^ (x << 10); d = x;
      if (x & 1) { b ^= 0x8f7011ee; c ^= 0xfc78ff1f; }
      const t = (a + (c >>> 8)) | 0;
      v = (d ^ t ^ (t & 1 ? 0x3793fdff : 0)) >>> 0;
    } while (v >= max);
    if (i >= 0 && v - tot * Math.floor(v / tot) < pesos[i]) fica = i;
  }
  return fica;
}
