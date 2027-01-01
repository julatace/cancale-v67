// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : UN « NON » PASSAGER NE DÉCLOISONNE PAS LA BASE (29 déc., revue api-sécurité n° 17)
//        node scripts/audit-sonde-cloisonnement.cjs
// ═══════════════════════════════════════════════════════════════════════════
// La sonde `select=owner&limit=1` dit si la base sépare les vendeurs. Un 400 (colonne inconnue, cache de schéma périmé
// pendant une migration) gardé pour TOUTE la vie de l'instance faisait partir chaque lecture du widget SANS filtre de
// vendeur, avec la clé de service : les chiffres de tous les vendeurs mélangés. On EXÉCUTE le vrai api/widget.js
// (`cloisonnee`) et api/_lib/session.js (`baseCloisonnee`) contre une fausse base qui répond 400 puis 200 :
//   K1 le OUI est gardé (aucune nouvelle sonde) ;
//   K2 un NON n'est gardé que 60 s au plus : la sonde suivante, au-delà, relit la base et rend OUI ;
//   K3 une sonde ratée (500) n'est jamais gardée et vaut « pas su » (widget) / « cloisonnée » (session).
'use strict';
const path = require('path');
const { pathToFileURL } = require('url');
let ok = 0, ko = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
(async () => {
  process.env.SUPABASE_URL = 'https://base.exemple'; process.env.SUPABASE_SERVICE_KEY = 'sb_secret_x'; process.env.SUPABASE_ANON_KEY = 'anon';
  let reponses = [], sondes = 0;
  globalThis.fetch = async (url) => { if (/select=owner&limit=1/.test(String(url))) { sondes++; const st = reponses.length ? reponses.shift() : 200; return new Response(st === 200 ? '[]' : '{}', { status: st, headers: { 'content-type': 'application/json' } }); } return new Response('[]', { status: 200 }); };
  const W = await import(pathToFileURL(path.join(RACINE, 'api', 'widget.js')).href);
  const t0 = Date.UTC(2026, 11, 29, 10);
  // Widget
  if (typeof W._oublierSonde === 'function') W._oublierSonde();
  reponses = [400, 200]; sondes = 0;
  const a = await W.cloisonnee(t0), b = await W.cloisonnee(t0 + 30000), c = await W.cloisonnee(t0 + 61000), d = await W.cloisonnee(t0 + 9e9);
  dit(a === false && b === false && sondes >= 1, 'K2 widget : un 400 vaut « non » quelques secondes', `${a},${b}`);
  dit(c === true, 'K2 widget : au-delà de 60 s, la base est relue (200 ⇒ cloisonnée) — jamais « non » pour la vie de l’instance', String(c));
  dit(d === true && sondes === 2, 'K1 widget : le « oui » est gardé (aucune sonde de plus)', `sondes=${sondes}`);
  if (typeof W._oublierSonde === 'function') W._oublierSonde();
  reponses = [500, 200]; sondes = 0;
  const e = await W.cloisonnee(t0), f = await W.cloisonnee(t0 + 1);
  dit(e === null && f === true, 'K3 widget : une sonde ratée vaut « pas su » et n’est pas gardée', `${e},${f}`);
  // Session (Date.now réel : on avance l'horloge)
  const S = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'session.js')).href);
  const vrai = Date.now; let decal = 0; Date.now = () => vrai() + decal;
  reponses = [400, 200]; sondes = 0;
  const g = await S.baseCloisonnee(); decal = 30000; const h = await S.baseCloisonnee(); decal = 61000; const i = await S.baseCloisonnee(); decal = 9e9; const j = await S.baseCloisonnee();
  Date.now = vrai;
  dit(g === false && h === false, 'K2 session : un 400 vaut « non » quelques secondes', `${g},${h}`);
  dit(i === true && j === true && sondes === 2, 'K1-K2 session : au-delà de 60 s la base est relue, puis le « oui » est gardé', `${i},${j}, sondes=${sondes}`);
  console.log(ko ? `\n❌ audit-sonde-cloisonnement : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-sonde-cloisonnement : ${ok} vert(s), 0 rouge`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
