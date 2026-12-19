// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « TOUS LES AVIS, PAS LES 1 000 PREMIERS » (17 déc., securite-serveur, S3-4, §4.5)
//
//  `tousLesAvis` (api/_lib/avis-clients.js) lisait `limit=1000` : au-delà, les avis les plus anciens disparaissaient
//  et la liste était rendue comme complète. Exécute la vraie fonction sur une base PostgREST simulée qui sert la
//  plage `Range` demandée, plafonnée à `max` lignes par réponse :
//  P1 2 500 avis scellés, plafond 1 000 ⇒ les 2 500 ;
//  P2 plafond 400 (pages courtes) ⇒ les 2 500 quand même (une page courte n'est pas la fin) ;
//  P3 une page du milieu en panne ⇒ undefined (« pas su »), jamais une liste tronquée ;
//  P4 la base répond toujours (page jamais vide) ⇒ undefined au garde-fou, pas une boucle sans fin.
//  Mutation : --mutation=limite ⇒ ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0, n = 0;
const dit = (bon, quoi, detail) => { n++; if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`); };
const SERVICE = 'sb_secret_banc';
const env = { SUPABASE_SERVICE_KEY: SERVICE, SUPABASE_URL: 'https://banc.supabase.co' };

(async () => {
  const src = path.join(R, 'api/_lib/avis-clients.js');
  let t = fs.readFileSync(src, 'utf8');
  if (MUT === 'limite') {
    const a = '`${url}/rest/v1/app_data?id=eq.${ID_AVIS}&select=owner,data&order=updated_at.desc,owner.asc`';
    if (!t.includes(a)) { console.error('mutation : texte introuvable'); process.exit(2); }
    t = t.replace(a, '`${url}/rest/v1/app_data?id=eq.${ID_AVIS}&select=owner,data&order=updated_at.desc,owner.asc&limit=1000`').replace(/if \(!page\.length\) \{ fin = true; break; \}/, 'fin = true; break;');
  }
  const copie = path.join(R, 'api/_lib', `.avis-${process.pid}.mjs`);
  fs.writeFileSync(copie, t);
  let A;
  try { A = await import(pathToFileURL(copie).href); } finally { fs.unlinkSync(copie); }

  const lignes = [];
  for (let i = 0; i < 2500; i++) {
    const owner = `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
    const d = { note: 1 + (i % 10), texte: '', accordPrenom: false, prenom: '', at: new Date(Date.UTC(2026, 0, 1) + i * 60000).toISOString() };
    d.sceau = A.sceauAvis(owner, d, SERVICE);
    lignes.push({ owner, data: d });
  }
  const base = ({ max = 1000, panneA = -1, infini = false } = {}) => async (url, o = {}) => {
    const u = new URL(url);
    const lim = Number(u.searchParams.get('limit')) || Infinity;
    const p = /^(\d+)-(\d+)$/.exec(String((o.headers || {}).Range || ''));
    const de = p ? +p[1] : 0, a = p ? +p[2] : Infinity;
    if (de === panneA) return { ok: false, status: 500, json: async () => ({}) };
    const tranche = infini ? lignes.slice(0, Math.min(max, a - de + 1)) : lignes.slice(de, Math.min(a + 1, de + Math.min(max, lim)));
    if (!infini && de >= lignes.length && de > 0) return { ok: false, status: 416, json: async () => ({}) };
    return { ok: true, status: 206, json: async () => tranche };
  };
  const p1 = await A.tousLesAvis({ env, fetcher: base({ max: 1000 }) });
  dit(Array.isArray(p1) && p1.length === 2500 && new Set(p1.map((x) => x.owner)).size === 2500, 'P1 2 500 avis, plafond 1 000 ⇒ les 2 500', p1 && p1.length);
  const p2 = await A.tousLesAvis({ env, fetcher: base({ max: 400 }) });
  dit(Array.isArray(p2) && p2.length === 2500, 'P2 pages courtes (plafond 400) ⇒ les 2 500 quand même', p2 && p2.length);
  const p3 = await A.tousLesAvis({ env, fetcher: base({ max: 1000, panneA: 1000 }) });
  dit(p3 === undefined, 'P3 une page du milieu en panne ⇒ « pas su », jamais une liste tronquée', p3 && p3.length);
  const p4 = await A.tousLesAvis({ env, fetcher: base({ max: 1000, infini: true }) });
  dit(p4 === undefined, 'P4 la base ne finit jamais ⇒ « pas su » au garde-fou', p4 && p4.length);
  console.log(`\n${ko ? '❌' : '✅'} ${n - ko}/${n}${MUT ? ` (mutation ${MUT})` : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
