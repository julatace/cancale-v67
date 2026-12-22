#!/usr/bin/env node
// AUDIT — « Nouveau » : tout ce qui est capté est en surbrillance tant qu'il n'a pas été vu (21 déc. 2026, src/vu/nouveaute.js).
// Exécute la VRAIE règle (module pur) sur des cas réels de forme :
//   A. amorce : la première fois, rien de ce qui existe ne s'allume ; avant l'amorce, rien n'est nouveau ;
//   B. nouveau ⇒ vu ⇒ éteint ; un temps de capture qui avance (nouveau message) rallume ;
//   C. `updated_at` est IGNORÉ (la colonne ment, CLAUDE.md §4.3) ;
//   D. « pas su » (aucun temps, temps illisible, temps dans l'avenir) ⇒ pas de surbrillance ;
//   E. élagage : au plus N par genre, une ligne élaguée ne se rallume jamais ;
//   F. deux appareils : la fusion du nuage (src/fusionNuage.js `fusion3`) garde les vus des deux ;
//   G. branchement : la clé est dans SYNC_KEYS, la coque branche le registre, chaque écran porte sa marque.
// `--mutation` : réaffaiblit chaque règle dans une copie du module et exige que l'audit devienne ROUGE.
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { pathToFileURL } = require('url');

const RACINE = path.resolve(__dirname, '..');
const SRC = path.join(RACINE, 'src/vu/nouveaute.js');

async function verifier(cheminModule, { silencieux = false } = {}) {
  const M = await import(pathToFileURL(cheminModule).href + '?v=' + Math.random());
  const { fusion3 } = await import(pathToFileURL(path.join(RACINE, 'src/fusionNuage.js')).href);
  const echecs = [];
  const ok = (cond, msg) => { if (!cond) echecs.push(msg); };
  const H = Date.UTC(2026, 11, 21, 10, 0, 0);
  const min = 60e3;

  // A. amorce
  ok(!M.estNouveau(null, 'ventes', 'tx1', H), 'A1 sans registre, une vente ne peut pas être nouvelle');
  let r = M.amorcer(null, 'ventes', H);
  ok(r && r.depuis && r.depuis.ventes === H, 'A2 l’amorce pose « depuis » au moment présent');
  ok(!M.estNouveau(r, 'ventes', 'ancienne', H - 5 * min), 'A3 une vente captée AVANT l’amorce ne s’allume pas');
  ok(M.amorcer(r, 'ventes', H + min) === null, 'A4 l’amorce ne se refait pas (une seule fois par genre)');
  ok(!M.estNouveau(r, 'achats', 'x', H + min), 'A5 un genre pas amorcé n’allume rien');

  // B. nouveau ⇒ vu ⇒ éteint ; rallumé si le temps avance
  ok(M.estNouveau(r, 'ventes', 'tx2', H + 2 * min), 'B1 une vente captée après l’amorce est nouvelle');
  ok(M.compter(r, 'ventes', [{ id: 'tx2', t: H + 2 * min }, { id: 'old', t: H - min }, { id: 'tx3', t: H + 3 * min }]) === 2, 'B2 le compte = 2 nouvelles');
  const r2 = M.marquerVus(r, 'ventes', [{ id: 'tx2', t: H + 2 * min }], H + 4 * min);
  ok(r2 && !M.estNouveau(r2, 'ventes', 'tx2', H + 2 * min), 'B3 vue ⇒ plus nouvelle');
  ok(r2 && M.estNouveau(r2, 'ventes', 'tx3', H + 3 * min), 'B4 une autre reste nouvelle');
  ok(r2 && M.estNouveau(r2, 'messages', 'x', 1) === false, 'B5 un genre n’allume pas l’autre');
  const rm = M.amorcer(r2, 'messages', H);
  const rm2 = M.marquerVus(rm, 'messages', [{ id: 'c1', t: H + min }], H + 2 * min);
  ok(rm2 && !M.estNouveau(rm2, 'messages', 'c1', H + min), 'B6 conversation vue ⇒ éteinte');
  ok(rm2 && M.estNouveau(rm2, 'messages', 'c1', H + 10 * min), 'B7 un nouveau message (temps qui avance) la rallume');
  const rHorloge = M.marquerVus(rm2, 'messages', [{ id: 'c2', t: H + 30 * min }], H + 20 * min);   // horloge de l'appareil en retard
  ok(rHorloge && !M.estNouveau(rHorloge, 'messages', 'c2', H + 30 * min), 'B8 une horloge en retard ne laisse pas une ligne vue allumée');
  ok(M.marquerVus(r2, 'ventes', [{ id: 'tx2', t: H + 2 * min }], H + 5 * min) === null, 'B9 rien de neuf vu ⇒ rien à écrire');

  // C. updated_at ignoré
  const futur = new Date(H + 3600e3).toISOString();
  ok(M.tempsCapture({ updated_at: futur }, undefined, H) === null, 'C1 une ligne qui n’a que `updated_at` n’a PAS de temps de capture');
  ok(M.tempsCapture({ updatedAt: futur }, undefined, H) === null, 'C2 `updatedAt` ignoré aussi');
  ok(M.tempsCapture({ updated_at: futur, data: { capturedAt: H - min } }, undefined, H) === H - min, 'C3 data.capturedAt gagne, updated_at jamais lu');
  ok(M.tempsCapture({ updated_at: futur }, ['updated_at', 'capturedAt'], H) === null, 'C4 même demandé, `updated_at` n’est jamais lu');
  ok(!M.CHAMPS_TEMPS.includes('updated_at') && !M.CHAMPS_TEMPS.includes('updatedAt'), 'C5 la liste des champs ne contient pas updated_at');

  // D. pas su
  for (const [t, nom] of [[null, 'null'], [undefined, 'undefined'], [NaN, 'NaN'], ['', 'vide'], ['pas une date', 'texte'], [0, 'zéro'], [-5, 'négatif']]) {
    ok(!M.estNouveau(r, 'ventes', 'p-' + nom, t), `D1 temps ${nom} ⇒ pas de surbrillance`);
    ok(M.versMs(t, H) === null, `D2 versMs(${nom}) ⇒ null`);
  }
  ok(M.versMs(H + 400 * 86400e3, H) === null, 'D3 un temps loin dans l’avenir est faux ⇒ pas su');
  ok(M.versMs(Math.floor((H + min) / 1000), H) === H + min - ((H + min) % 1000), 'D4 des secondes (Vinted) sont lues en ms');
  ok(M.versMs(new Date(H).toISOString(), H) === H, 'D5 une date ISO est lue');
  ok(!M.estNouveau(r, 'ventes', '', H + min) && !M.estNouveau(r, 'ventes', null, H + min), 'D6 sans identité ⇒ rien (jamais par titre)');

  // E. élagage
  let re = M.amorcer(null, 'favoris', H);
  const items = [1, 2, 3, 4, 5].map((i) => ({ id: 'f' + i, t: H + i * min }));
  for (const x of items) re = M.marquerVus(re, 'favoris', [x], H + x.t - H + min, 3) || re;
  ok(Object.keys(re.vus.favoris).length === 3, 'E1 au plus 3 identités gardées (borne)');
  ok(!M.estNouveau(re, 'favoris', 'f1', H + min) && !M.estNouveau(re, 'favoris', 'f2', H + 2 * min), 'E2 une ligne élaguée (déjà vue) ne se rallume pas');
  ok(M.estNouveau(re, 'favoris', 'f9', H + 60 * min), 'E3 une vraie nouveauté après l’élagage s’allume encore');
  const gros = M.amorcer(null, 'emails', H); let rg = gros;
  rg = M.marquerVus(rg, 'emails', Array.from({ length: M.MAX_PAR_GENRE + 50 }, (_, i) => ({ id: 'e' + i, t: H + 1 + i })), H + 1e7);
  ok(Object.keys(rg.vus.emails).length === M.MAX_PAR_GENRE, 'E4 la borne par défaut est tenue (' + M.MAX_PAR_GENRE + ')');
  ok(JSON.stringify(rg).length < 120000, 'E5 un genre plein reste petit dans la ligne `main` (< 120 Ko)');

  // F. deux appareils
  const base = M.amorcer(null, 'ventes', H);
  const a = M.marquerVus(base, 'ventes', [{ id: 'A', t: H + min }], H + 2 * min);
  const b = M.marquerVus(base, 'ventes', [{ id: 'B', t: H + min }], H + 3 * min);
  const f = fusion3(base, a, b);
  ok(f && !M.estNouveau(f, 'ventes', 'A', H + min) && !M.estNouveau(f, 'ventes', 'B', H + min), 'F1 vu sur l’iPhone ET sur l’ordinateur : les deux éteints après fusion');

  // G. branchement (le code réel)
  const app = fs.readFileSync(path.join(RACINE, 'src/App.jsx'), 'utf8');
  const sync = app.slice(app.indexOf('const SYNC_KEYS = ['), app.indexOf('];', app.indexOf('const SYNC_KEYS = [')));
  ok(/\bCLE_CAPTES_VUS\b/.test(sync), 'G1 la clé du registre est dans SYNC_KEYS (vu sur un appareil, éteint partout)');
  ok(/brancherNouveautes\(\{\s*load,\s*save,\s*onCloudReady\s*\}\)/.test(app), 'G2 la coque branche le registre après la lecture du nuage');
  const marques = {
    'src/natif/ecrans/Ventes.jsx': 'genre="ventes"', 'src/natif/ecrans/AnnoncesCartes.jsx': 'genre="annonces"', 'src/BoiteEmails.jsx': 'genre="emails"',
    'src/ecrans/Comptabilite.jsx': "genre:'messages'", 'src/favorisPilote/Centre.jsx': 'genre="favoris"', 'src/natif/RetraitsPoints.jsx': 'genre="retraits"',
    'src/ecrans/Leboncoin.jsx': 'genre="leboncoin"', 'src/ecrans/Vestiaire.jsx': 'genre="vestiaire"', 'src/ecrans/Ebay.jsx': 'genre="ebay"',
    'src/ecrans/FilsTous.jsx': 'genre="messages"', 'src/natif/ecrans/AchatsV3.jsx': 'genre="retraits"',
  };
  for (const [f2, m] of Object.entries(marques)) ok(fs.readFileSync(path.join(RACINE, f2), 'utf8').includes(m), `G3 ${f2} porte la marque ${m}`);
  ok(M.GENRES_FORTS.includes('emails') && M.GENRES_FORTS.includes('retraits'), 'G4 e-mails et retraits ont la variante forte (Julien : « mets l’accent sur ça »)');

  if (!silencieux) {
    if (echecs.length) { console.log('✗ audit-nouveautes-captees : ' + echecs.length + ' échec(s)'); for (const e of echecs) console.log('  · ' + e); }
    else console.log('✓ audit-nouveautes-captees : amorce, nouveau → vu, updated_at ignoré, pas su, élagage, deux appareils, branchement');
  }
  return echecs;
}

const MUTATIONS = [
  ['amorce ignorée (tout ce qui existe s’allume)', 'if (t <= depuis) return false;', ''],
  ['updated_at lu', "if (c === 'updated_at' || c === 'updatedAt') continue;", ''],
  ['updated_at dans la liste des champs', "export const CHAMPS_TEMPS = Object.freeze(['capturedAt',", "export const CHAMPS_TEMPS = Object.freeze(['updated_at', 'capturedAt',"],
  ['pas su allumé', "if (!genre || id == null || id === '' || !Number.isFinite(t) || t <= 0) return false;", "if (!genre || id == null || id === '') return false; if (!Number.isFinite(t)) return true;"],
  ['vu ignoré', 'return !(Number.isFinite(vu) && t <= vu);', 'return true;'],
  ['élagage sans relever l’amorce', 'const depuis = Math.max(Number(r.depuis[genre]) || 0, plafond);', 'const depuis = Number(r.depuis[genre]) || 0;'],
  ['pas d’élagage', 'if (ids.length <= max) return r;', 'return r;'],
  ['avenir accepté', 'if (ms < PLANCHER_MS || ms > maintenant + AVENIR_TOLERE_MS) return null;', ''],
];

(async () => {
  const echecs = await verifier(SRC);
  let rouge = echecs.length > 0;
  if (process.argv.includes('--mutation')) {
    const texte = fs.readFileSync(SRC, 'utf8');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nouv-mut-'));
    for (const [nom, de, vers] of MUTATIONS) {
      if (!texte.includes(de)) { console.log('✗ mutation introuvable : ' + nom); rouge = true; continue; }
      const f = path.join(dir, 'nouveaute-' + Math.random().toString(36).slice(2) + '.mjs');
      fs.writeFileSync(f, texte.replace(de, vers));
      const e = await verifier(f, { silencieux: true });
      if (e.length) console.log(`✓ mutation « ${nom} » ⇒ rouge (${e.length} échec(s), ex. ${e[0]})`);
      else { console.log(`✗ mutation « ${nom} » n’a rien fait rougir`); rouge = true; }
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
  process.exit(rouge ? 1 : 0);
})();
