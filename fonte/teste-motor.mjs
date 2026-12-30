// confere a formula com os exemplos publicados
import fs from 'node:fs'; 
const aqui = new URL('.', import.meta.url), d = JSON.parse(fs.readFileSync(new URL('dados/arvore.json', aqui), 'utf8'));
const c = { m: new Function(fs.readFileSync(new URL('motor.js', aqui), 'utf8') + ';return {interno,resultado,prepara}')() };
const pool = d.fam.heroic.pool, pesos = c.m.prepara(pool.map(p => p[2])), nome = Object.fromEntries(d.nos.map(n => [n[4], n[0]])); let erros = 0;
const ok = (a, b, t) => { if (a !== b) { erros++; console.log('ERRO', t, a, b); } };
const caso = (n, s, oc, l) => { const h = c.m.interno('heroic', d.soquetes[s][0], n); ok(h, oc, 'oculto'); for (const [de, para] of l) ok(pool[c.m.resultado(pesos, nome[de] ?? +de, h)][0], para, de); };
caso(6790, 21984, 17962, [['4810','Survival Plan'],['7782','Sensible Precautions'],['26563','Steel Bastion'],['33229',"Spider's Lesson"],['35564','Born of Middengard'],['55568','Firedancer']]);
caso(7695, 36578, 24014, [['Pin their Motivation','Corrupted Vision'],['Short Temper','Targeted Strike'],['Volatile Grenades','Fiery Leadership'],['Unleash Fire',"Vorana's Fury"],['Unexpected Finesse','Rune Knight'],['Lockdown','Corrupted Vision'],['Presence Present','Born of Middengard'],['Close Confines','Forceful Energies'],['Short Shot','Corrupted Vision'],['Trained Turrets','Corrupted Vision'],['Rapid Reload','Forceful Energies']]);
const t = Date.now(); for (let i = 0; i < 300000; i++) c.m.resultado(pesos, 57785, i & 65535);
console.log(erros ? erros + ' erros' : 'formula ok', (Date.now() - t) / 300 + ' us por passiva');
