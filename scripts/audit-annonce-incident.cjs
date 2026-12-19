#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// LE BANDEAU D'INCIDENT DE JULIEN — node scripts/audit-annonce-incident.cjs [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// (18 déc., idée 3) La VRAIE route (api/compte.js?mode=annonce), exécutée sur une
// fausse base en mémoire, et la vraie règle d'affichage de l'app (src/annonceIncident.js) :
//   A1 GET public : aucune ligne ⇒ annonce null ; active ⇒ { id, texte, at, fin } seuls ;
//      finie ou retirée ⇒ null ; base muette ⇒ 503 (jamais « rien ») ; gardée 30 s au cache ;
//   A2 POST : pas de session ⇒ 401 ; session pas sue ⇒ 503 ; un AUTRE compte ⇒ 403 et RIEN
//      d'écrit ; le propriétaire ⇒ écrit sous le propriétaire NEUTRE, texte nettoyé (balises
//      retirées), fin = durée choisie ; durée inventée / texte trop long ⇒ 400, rien écrit ;
//      lecture ratée avant l'écriture ⇒ 503, rien écrit ; « retirer » ⇒ GET rend null ;
//   A3 l'app : fermée sur l'appareil ⇒ cachée, une NOUVELLE revient ; finie ⇒ cachée ;
//      réponse ratée ⇒ rien ; le bandeau est RENDU dans la coque (`<BandeauAnnonce/>`) et
//      le panneau des Réglages n'existe que pour le propriétaire (`proprioInst &&`).
// `--prouve` : chaque mutation doit rendre l'audit ROUGE.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const R = path.join(__dirname, '..');

if (process.argv.includes('--prouve')) {
  const MUTS = [
    ['api/_lib/annonce-incident.js', 'autre compte accepté', "if (String(u).toLowerCase() !== String(p).toLowerCase()) return { code: 403", "if (false) return { code: 403"],
    ['api/_lib/annonce-incident.js', 'retirée encore montrée', "if (!data || typeof data !== 'object' || data.retiree === true) return null;", "if (!data || typeof data !== 'object') return null;"],
    ['api/_lib/annonce-incident.js', 'finie encore montrée', "fin <= maintenant || at >", "false || at >"],
    ['api/_lib/annonce-incident.js', 'lecture ratée ⇒ écrit quand même', "if (precedente === undefined) return { code: 503", "if (false) return { code: 503"],
    ['api/_lib/annonce-incident.js', 'balises gardées', ".replace(/[<>]/g, '')", ""],
    ['api/_lib/annonce-incident.js', 'pas su ⇒ « rien »', "if (a === undefined) return { code: 503, corps: { ok: false, raison: 'pas-su' } };", ""],
    ['src/annonceIncident.js', 'fermée revient', "if (Array.isArray(fermees) && fermees.includes(a.id)) return null;", ""],
    ['src/App.jsx', 'bandeau jamais rendu', "        <BandeauAnnonce/>\n", ""],
    ['src/ecrans/Reglages.jsx', 'panneau à tous', "      proprioInst && { id:'annonce-incident'", "      { id:'annonce-incident'"],
  ];
  let rouges = 0;
  for (const [F, nom, avant, apres] of MUTS) {
    const f = path.join(R, F); const src = fs.readFileSync(f, 'utf8');
    if (!src.includes(avant)) { console.log(`❌ mutation « ${nom} » : motif introuvable`); continue; }
    try {
      fs.writeFileSync(f, src.replace(avant, apres));
      const r = spawnSync(process.execPath, [__filename], { cwd: R, encoding: 'utf8', timeout: 240000 });
      if (r.status !== 0) rouges++;
      console.log(`${r.status !== 0 ? '✅' : '❌'} mutation « ${nom} » ⇒ ${r.status !== 0 ? 'ROUGE' : 'encore vert'}`);
    } finally { fs.writeFileSync(f, src); }
  }
  console.log(`\n${rouges === MUTS.length ? '✅' : '❌'} ${rouges}/${MUTS.length} mutations rouges`);
  process.exit(rouges === MUTS.length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d !== '' ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
const JULIEN = '11111111-1111-4111-8111-111111111111';
const AUTRE = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const JETONS = { 'a.jeton-julien.b': { id: JULIEN }, 'a.jeton-autre.b': { id: AUTRE } };
const BASE = { ligne: null, lectureKO: false, authKO: false, ecritures: [] };
const rep = (c, st = 200) => new Response(typeof c === 'string' ? c : JSON.stringify(c), { status: st, headers: { 'content-type': 'application/json' } });
global.fetch = async (url, o = {}) => {
  const u = new URL(String(url)); const p = u.pathname;
  const h = Object.fromEntries(Object.entries(o.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
  if (p.endsWith('/auth/v1/user')) { if (BASE.authKO) return rep({}, 503); const x = JETONS[String(h.authorization || '').replace(/^Bearer /, '')]; return x ? rep(x) : rep({ msg: 'jwt' }, 401); }
  if (p.endsWith('/rest/v1/vrm_reglages')) return rep([{ valeur: JULIEN }]);
  if (p.endsWith('/rest/v1/app_data') && u.searchParams.get('id') === 'eq.vrm_annonce_incident') {
    if (BASE.lectureKO) return rep({ message: 'down' }, 500);
    if (u.searchParams.get('owner') !== 'eq.' + NEUTRE) return rep([]);
    return rep(BASE.ligne ? [{ data: BASE.ligne }] : []);
  }
  if (p.endsWith('/rest/v1/app_data') && (o.method || 'GET') === 'POST') {
    const rows = JSON.parse(o.body || '[]');
    BASE.ecritures.push(rows);
    const r = rows.find((x) => x.id === 'vrm_annonce_incident');
    if (r && r.owner === NEUTRE) BASE.ligne = r.data;
    return rep('', 201);
  }
  return rep([]);
};
const faireRes = () => { const x = { code: null, corps: null, entetes: {} }; x.status = (c) => { x.code = c; return x; }; x.json = (b) => { x.corps = JSON.parse(JSON.stringify(b)); return x; }; x.setHeader = (a, b) => { x.entetes[a] = b; }; x.end = () => x; return x; };

(async () => {
  process.env.SUPABASE_SERVICE_KEY = 'sb_secret_invente_service';
  process.env.VRM_OWNER_UID = JULIEN;
  const compte = await import('file://' + path.join(R, 'api', 'compte.js'));
  const lib = await import('file://' + path.join(R, 'api', '_lib', 'annonce-incident.js'));
  const app = await import('file://' + path.join(R, 'src', 'annonceIncident.js'));
  const appel = async (methode, jeton, body) => { const res = faireRes(); await compte.default({ method: methode, query: { mode: 'annonce' }, headers: jeton ? { authorization: 'Bearer ' + jeton } : {}, body }, res); return res; };
  const get = async () => { lib.oublierAnnonce(); return appel('GET', null); };

  // ── A1 GET public
  let g = await get();
  dit(g.code === 200 && g.corps.ok === true && g.corps.annonce === null, 'A1 aucune ligne ⇒ annonce null', g.corps);
  dit(/public/.test(g.entetes['Cache-Control'] || '') && /s-maxage=30/.test(g.entetes['Cache-Control'] || ''), 'A1 gardée 30 s au cache partagé', g.entetes);
  const t = Date.now();
  BASE.ligne = { id: 'a1', texte: 'Vinted a changé, on corrige', at: new Date(t - 60e3).toISOString(), fin: new Date(t + 3600e3).toISOString(), retiree: false, secret: 'x' };
  g = await get();
  dit(g.corps.annonce && g.corps.annonce.id === 'a1' && JSON.stringify(Object.keys(g.corps.annonce).sort()) === '["at","fin","id","texte"]', 'A1 active ⇒ id, texte, at, fin — rien d’autre', g.corps);
  BASE.ligne = { ...BASE.ligne, fin: new Date(t - 1000).toISOString() };
  g = await get(); dit(g.code === 200 && g.corps.annonce === null, 'A1 finie ⇒ null', g.corps);
  BASE.ligne = { ...BASE.ligne, fin: new Date(t + 3600e3).toISOString(), retiree: true };
  g = await get(); dit(g.code === 200 && g.corps.annonce === null, 'A1 retirée ⇒ null', g.corps);
  BASE.lectureKO = true; g = await get(); BASE.lectureKO = false;
  dit(g.code === 503 && g.corps.ok === false, 'A1 base muette ⇒ 503 (pas su, jamais « rien »)', [g.code, g.corps]);

  // ── A2 POST
  BASE.ligne = null; BASE.ecritures = [];
  let p = await appel('POST', null, { texte: 'Bonjour à tous' });
  dit(p.code === 401 && !BASE.ecritures.length, 'A2 sans session ⇒ 401, rien écrit', p.code);
  BASE.authKO = true; p = await appel('POST', 'a.jeton-julien.b', { texte: 'Bonjour à tous' }); BASE.authKO = false;
  dit(p.code === 503 && !BASE.ecritures.length, 'A2 session pas sue ⇒ 503, rien écrit', p.code);
  p = await appel('POST', 'a.jeton-autre.b', { texte: 'Je pirate le bandeau' });
  dit(p.code === 403 && !BASE.ecritures.length, 'A2 un AUTRE compte ⇒ 403, rien écrit', [p.code, BASE.ecritures.length]);
  p = await appel('POST', 'a.jeton-julien.b', { texte: 'x'.repeat(201) });
  dit(p.code === 400 && !BASE.ecritures.length, 'A2 texte trop long ⇒ 400, rien écrit', p.code);
  p = await appel('POST', 'a.jeton-julien.b', { texte: 'Bonjour à tous', heures: 999 });
  dit(p.code === 400 && !BASE.ecritures.length, 'A2 durée inventée ⇒ 400, rien écrit', p.code);
  BASE.lectureKO = true; p = await appel('POST', 'a.jeton-julien.b', { texte: 'Vinted a changé' }); BASE.lectureKO = false;
  dit(p.code === 503 && !BASE.ecritures.length, 'A2 lecture ratée avant l’écriture ⇒ 503, rien écrit', p.code);
  const avant = Date.now();
  p = await appel('POST', 'a.jeton-julien.b', { texte: '  Vinted a <b>changé</b>\n quelque chose, on corrige  ', heures: 6 });
  const e = BASE.ecritures.flat()[0] || {};
  dit(p.code === 200 && p.corps.ok === true && e.owner === NEUTRE && e.id === 'vrm_annonce_incident', 'A2 le propriétaire ⇒ écrit sous le propriétaire NEUTRE', [p.code, e.owner, e.id]);
  dit(e.data && e.data.texte === 'Vinted a bchangé/b quelque chose, on corrige', 'A2 texte nettoyé (aucune balise, espaces ramassés)', e.data && e.data.texte);
  const duree = e.data ? Date.parse(e.data.fin) - Date.parse(e.data.at) : 0;
  dit(Math.abs(duree - 6 * 3600e3) < 2000 && Date.parse(e.data.at) >= avant - 1000, 'A2 fin = durée choisie (6 h)', duree);
  g = await get(); dit(g.corps.annonce && g.corps.annonce.id === e.data.id, 'A2 tout le monde la lit aussitôt', g.corps);
  BASE.ecritures = [];
  p = await appel('POST', 'a.jeton-autre.b', { retirer: true });
  dit(p.code === 403 && !BASE.ecritures.length, 'A2 un AUTRE compte ne la retire pas', p.code);
  p = await appel('POST', 'a.jeton-julien.b', { retirer: true });
  g = await get();
  dit(p.code === 200 && BASE.ecritures.length === 1 && g.corps.annonce === null, 'A2 « retirer » ⇒ plus personne ne la voit', [p.code, g.corps]);

  // ── A3 l'app
  const m = Date.now();
  const r = { ok: true, annonce: { id: 'a9', texte: 'Info', at: new Date(m).toISOString(), fin: new Date(m + 3600e3).toISOString() } };
  dit(app.annonceAMontrer(r, []) && app.annonceAMontrer(r, []).id === 'a9', 'A3 active ⇒ montrée');
  dit(app.annonceAMontrer(r, ['a9']) === null, 'A3 fermée sur l’appareil ⇒ cachée');
  dit(app.annonceAMontrer({ ok: true, annonce: { ...r.annonce, id: 'a10' } }, ['a9']) !== null, 'A3 une NOUVELLE annonce revient');
  dit(app.annonceAMontrer({ ok: true, annonce: { ...r.annonce, fin: new Date(m - 1).toISOString() } }, []) === null, 'A3 finie ⇒ cachée');
  dit(app.annonceAMontrer({ ok: false }, []) === null && app.annonceAMontrer(null, []) === null, 'A3 réponse ratée ⇒ rien');
  const sansCom = (s) => s.replace(/\/\/[^\n]*/g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
  const appJsx = sansCom(fs.readFileSync(path.join(R, 'src', 'App.jsx'), 'utf8'));
  dit((appJsx.match(/<BandeauAnnonce\/>/g) || []).length === 1 && /function BandeauAnnonce\(/.test(appJsx), 'A3 le bandeau est RENDU dans la coque');
  const reg = sansCom(fs.readFileSync(path.join(R, 'src', 'ecrans', 'Reglages.jsx'), 'utf8'));
  dit(/proprioInst && \{ id:'annonce-incident'/.test(reg), 'A3 le panneau des Réglages : propriétaire seul');
  const comp = fs.readFileSync(path.join(R, 'src', 'composants', 'AnnonceProprietaire.jsx'), 'utf8');
  dit(new RegExp(`TEXTE_MAX = ${lib.TEXTE_MAX};`).test(comp), 'A3 la limite de texte du panneau = celle du serveur');

  console.log(`\n${ok} OK, ${ko} KO`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
