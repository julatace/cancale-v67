#!/usr/bin/env node
// audit-messages-tous-comptes — (24 déc., messages-recents) Messages montre les conversations de CHAQUE compte.
// Julien (24 déc.) : « les conversations récentes ne sont pas lues, du tout » ; « toutes les conversations dans les messages ».
// Forme MESURÉE (lecture seule, sa base, 24 déc.) : 9 boîtes Vinted rangées (`harvest_{uid}_inbox`, `payload.conversations`),
// 300 · 300 · 300 · 300 · 296 · 300 · 245 · 223 · 104 conversations ; le compte de l'onglet en tête (règle du 12 nov.).
// Avant : `let reste = 80` pour TOUS les comptes réunis ⇒ le compte de l'onglet prenait les 80 places, les 8 autres : 0 rangée.
//   M1  chaque compte montre au moins une conversation, ses plus récentes d'abord (l'ordre reçu, jamais retrié ici) ;
//   M2  ce qui n'est pas montré est COMPTÉ (`restent` = total − montrées) et « Voir plus » en ajoute ;
//   M3  l'écran (src/ecrans/FilsTous.jsx) passe par la règle : aucun plafond global `reste`, un bouton `data-msg-voir-plus`
//       par compte qui en a encore, avec le nombre restant ;
//   M4  les 5 langues portent `ms.voirPlus` (pluriel, `{n}`).
// `--prouve` : la règle réaffaiblie (plafond global de 80) doit rendre M1 rouge.
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.resolve(__dirname, '..');
const REGLE = path.join(RACINE, 'src/messages/montresParCompte.js');
const ECRAN = path.join(RACINE, 'src/ecrans/FilsTous.jsx');
const MESURE = [300, 300, 300, 300, 296, 300, 245, 223, 104];

let rouges = 0, verts = 0;
const ok = (c, m) => { if (c) { verts++; console.log('  ✓ ' + m); } else { rouges++; console.log('  ✗ ' + m); } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1').replace(/\{\s*\}/g, '');

function groupesMesures() {
  let t = Date.parse('2026-12-24T14:00:00Z');
  return MESURE.map((n, i) => ({ cle: 'vinted:' + (1000 + i), onglet: i === 0, fils: Array.from({ length: n }, (_, k) => ({ cle: `f${i}_${k}`, at: t - (k * 3600000) - i * 60000 })) }));
}

async function juger(fichierRegle) {
  let mod;
  try { mod = await import(pathToFileURL(fichierRegle).href + '?t=' + Date.now()); } catch (e) { ok(false, 'M0 la règle src/messages/montresParCompte.js se charge (' + String(e.message).slice(0, 80) + ')'); return; }
  const f = mod.filsMontresParCompte;
  ok(typeof f === 'function', 'M0 filsMontresParCompte existe');
  if (typeof f !== 'function') return;
  const G = groupesMesures();
  const r = f(G, {});
  ok(Array.isArray(r) && r.length === G.length, 'M1 un bloc par compte (' + G.length + ')');
  const vides = (r || []).filter((x) => !x || !Array.isArray(x.vus) || x.vus.length === 0).length;
  ok(vides === 0, `M1 chaque compte montre au moins une conversation (comptes sans rangée : ${vides})`);
  ok((r || []).every((x, i) => x && x.vus && x.vus[0] === G[i].fils[0]), 'M1 la plus récente de chaque compte est montrée en tête');
  ok((r || []).every((x, i) => x && x.vus.length + x.restent === G[i].fils.length), 'M2 montrées + restent = toutes, sur chaque compte');
  const plus = f(G, { [G[1].cle]: 100 });
  ok(plus[1].vus.length === Math.min(G[1].fils.length, r[1].vus.length + 100) && plus[0].vus.length === r[0].vus.length, 'M2 « Voir plus » ajoute 100 au compte touché, seulement à lui');
  const tout = f(G, Object.fromEntries(G.map((g) => [g.cle, 10000])));
  ok(tout.every((x) => x.restent === 0) && tout.reduce((s, x) => s + x.vus.length, 0) === MESURE.reduce((a, b) => a + b, 0), 'M2 en touchant « Voir plus » jusqu’au bout, les ' + MESURE.reduce((a, b) => a + b, 0) + ' conversations sont toutes montrées');
}

(async () => {
  console.log('audit-messages-tous-comptes');
  const prouve = process.argv.includes('--prouve');
  if (prouve) {
    const src = fs.readFileSync(REGLE, 'utf8');
    const mut = src.replace(/export function filsMontresParCompte[\s\S]*$/, 'export function filsMontresParCompte(groupes) { let reste = 80; return groupes.map((g) => { const vus = reste > 0 ? g.fils.slice(0, reste) : []; reste -= vus.length; return { g, vus, restent: g.fils.length - vus.length }; }); }\n');
    const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mtc-')), 'regle.mjs');
    fs.writeFileSync(tmp, mut);
    const avant = rouges; await juger(tmp);
    const r = rouges - avant; rouges = 0; verts = 0;
    console.log(r > 0 ? `  ✓ mutation « plafond global de 80 » : ${r} rouge(s)` : '  ✗ mutation « plafond global de 80 » : aucun rouge');
    process.exit(r > 0 ? 0 : 1);
  }
  if (fs.existsSync(REGLE)) await juger(REGLE); else ok(false, 'M0 src/messages/montresParCompte.js existe');
  const e = sansCommentaires(fs.readFileSync(ECRAN, 'utf8'));
  ok(!/let\s+reste\s*=\s*\d+/.test(e), 'M3 aucun plafond global `let reste = N` dans FilsTous');
  ok(/filsMontresParCompte\(\s*groupesFils/.test(e), 'M3 FilsTous passe ses groupes par filsMontresParCompte');
  ok(/data-msg-voir-plus/.test(e) && /data-msg-restent/.test(e) && /restent\s*>\s*0/.test(e), 'M3 un bouton « Voir plus » par compte qui en a encore, avec le nombre restant');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const s = fs.readFileSync(path.join(RACINE, `src/i18n/langues/${l}.js`), 'utf8');
    const m = /"ms\.voirPlus":\s*\{\s*one:\s*"([^"]*)",\s*other:\s*"([^"]*)"\s*\}/.exec(s);
    ok(!!m && m[1].includes('{n}') && m[2].includes('{n}'), `M4 ${l} : ms.voirPlus (pluriel, {n})`);
  }
  console.log(`${verts} vert(s), ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})();
