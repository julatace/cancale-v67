#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  À DISTANCE : LE TOUR D'ÉCRITURE EST RENDU QUAND LA PRISE ÉCHOUE (14 déc., audit des automatismes)
//
//  En « mode ordinateur allumé », `distanceTickUn` prend le tour d'écriture (`discretion_partagee.ecriture`, 60 s) AVANT la
//  prise conditionnelle de la commande. Mesuré sur origin/main du 14 déc. : la prise annulée / sans réponse, ou le stockage
//  local en panne, sortaient SANS `tourRendre()` — les autres profils lisaient « un autre compte de cet ordinateur agit » et
//  attendaient jusqu'à 60 s alors que rien ne se passait.
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs), la commande fabriquée par l'app (`nouvelleCommandeDistance`) :
//   T1  la prise est refusée (la ligne a changé entre-temps) ⇒ aucun geste, le tour (pris d'abord) est RENDU, le local vidé ;
//   T2  la prise reste sans réponse (base en panne) ⇒ pareil ;
//   T3  le stockage local ne s'écrit pas ⇒ aucun geste, tour rendu ;
//   T4  la prise réussit ⇒ le geste part, le tour est rendu après (la règle d'avant reste).
//  `--src <background.js>` : une autre copie (rouge attendu sur origin/main) ; `--mutation nom` ; `--prouve`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const { pathToFileURL } = require('url');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
let BG = cheminSource();
const MUTATIONS = {
  // Le tour n'est plus rendu sur une prise ratée.
  'prise-sans-rendu': ["if (pris !== true) { issues.push(pris === null ? 'pas-su' : 'annulee'); await rendreTour(); return", "if (pris !== true) { issues.push(pris === null ? 'pas-su' : 'annulee'); return"],
  // Le tour n'est plus rendu sur un stockage en panne.
  'stockage-sans-rendu': ["issues.push('stockage'); await rendreTour(); return", "issues.push('stockage'); return"],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); if (a) return a.slice(11); const i = process.argv.indexOf('--mutation'); return i > 0 ? process.argv[i + 1] : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const rouge = r.status === 1 && /❌/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge (le contrôle ne la voit pas)'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue : ' + argMut); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8');
  if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  BG = path.join(os.tmpdir(), `bg-dist-tour-${argMut}-${process.pid}.js`);
  fs.writeFileSync(BG, s.split(M[0]).join(M[1]));
  process.on('exit', () => { try { fs.unlinkSync(BG); } catch (_) {} });
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } };
const MOI = '0b0b0b0b-0000-4000-8000-00000000000a', UID = '111';

async function chargerApp() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dist-tour-'));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  fs.copyFileSync(path.join(R, 'src', 'aDistance.js'), path.join(dir, 'aDistance.js'));
  fs.copyFileSync(path.join(R, 'src', 'compatSafari.js'), path.join(dir, 'compatSafari.js'));
  try { return await import(pathToFileURL(path.join(dir, 'aDistance.js')).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

// Un profil en « mode ordinateur allumé », un onglet vinted.fr de CE compte, une commande « répondre » en attente.
// `prise` : 'ok' | 'refusee' (la ligne a changé) | 'panne' (la base ne répond pas à la prise).
function ordinateur(A, { prise = 'ok' } = {}) {
  const st = { vrmSession: { access_token: 'jeton.banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user_id: MOI, email: 'banc@exemple.fr' }, vrmCloisonne: true, vrmServeur: { on: true, at: Date.now() } };
  const c = A.nouvelleCommandeDistance({ geste: 'repondre', site: 'vinted', compte: UID, args: { conv: '5123', texte: 'Oui, toujours disponible' }, owner: MOI, alea: 'banc0001', maintenant: Date.now() - 2000 });
  const f = faireFond({ src: BG, lignes: {}, store: st, connecte: UID, onglets: [{ id: 7, url: 'https://www.vinted.fr/inbox', status: 'complete', pinned: true, windowId: 1 }],
    comptes: [{ vinted_user_id: UID, login: 'compte_un', domain: 'www.vinted.fr', access_token: 'j1' }],
    vinted: (e) => (e.methode === 'POST' ? { status: 200, body: { code: 0, message: { id: 9 } } } : { status: 200, body: { conversation: { id: 5123, messages: [] } } }) });
  try { f.ctx.compteConnecte = async () => UID; } catch (_) {}
  f.ctx.WebSocket = undefined;
  const gestes = [];
  const exec0 = f.ctx.distanceExecuter;
  f.ctx.distanceExecuter = async (...a) => { gestes.push(a[0] && a[0].geste); return exec0(...a); };
  const tours = [];
  const tour0 = f.ctx.tourAvantEcriture;
  f.ctx.tourAvantEcriture = async (...a) => { const r = await tour0(...a); tours.push({ r, ecriture: JSON.parse(JSON.stringify(((f.lignes.discretion_partagee || {}).data || f.lignes.discretion_partagee || {}).ecriture || {})) }); return r; };
  const table = { [c.id]: { id: c.id, owner: MOI, data: c.data } };
  const orig = f.ctx.fetch;
  const rep = (status, body) => ({ ok: status >= 200 && status < 400, status, headers: { get: () => 'application/json' }, json: async () => body, text: async () => JSON.stringify(body) });
  let prises = 0;
  f.ctx.fetch = async (url, opts = {}) => {
    const u = decodeURIComponent(String(url)); const m = (opts.method || 'GET').toUpperCase();
    if (/\/rest\/v1\/app_data\?/.test(u) && /cmd_dist_/.test(u)) {
      const eq = /[?&]id=eq\.([^&]+)/.exec(u), like = /[?&]id=like\.cmd_dist_/.test(u);
      if (m === 'GET') { let rows = like ? Object.values(table) : (eq && table[eq[1]] ? [table[eq[1]]] : []); if (/meta->>etat=eq\.attente/.test(u)) rows = rows.filter((r) => r.data.etat === 'attente'); return rep(200, rows.map((r) => ({ id: r.id, owner: r.owner, data: JSON.parse(JSON.stringify(r.data)) }))); }
      if (m === 'PATCH') {
        const cond = (/meta->>etat=eq\.([^&]+)/.exec(u) || [])[1]; const r = eq && table[eq[1]];
        let corps = {}; try { corps = JSON.parse(opts.body || '{}'); } catch (_) {}
        if (corps.data && corps.data.etat === 'pris' && cond === 'attente') {
          prises++;
          if (prise === 'panne') return rep(503, { message: 'indisponible' });
          if (prise === 'refusee') return rep(200, []);
        }
        if (!r || (cond && r.data.etat !== cond)) return rep(200, []);
        r.data = corps.data; return rep(200, [{ id: r.id }]);
      }
    }
    return orig(url, opts);
  };
  const ecriture = () => ((f.lignes.discretion_partagee || {}).data || f.lignes.discretion_partagee || {}).ecriture || {};
  return { f, c, gestes, tours, ecriture, prises: () => prises, ligne: () => table[c.id].data, posts: () => f.j.vinted.filter((x) => x.methode !== 'GET') };
}
const tourLibre = (o) => !o.ecriture().par && !(o.f.store.vrmServeurTour && o.f.store.vrmServeurTour.compte);
const tourEtaitPris = (o) => o.tours.length === 1 && o.tours[0].r === null && !!o.tours[0].ecriture.par;

(async () => {
  const A = await chargerApp();
  console.log('T1 — la prise est refusée (la ligne a changé entre-temps)');
  {
    const o = ordinateur(A, { prise: 'refusee' });
    await o.f.ctx.distanceTick('banc');
    dit(tourEtaitPris(o) && o.prises() === 1, 'le tour a bien été pris avant la prise (le cas est réel)', { tours: o.tours, prises: o.prises() });
    dit(o.gestes.length === 0 && o.posts().length === 0, 'aucun geste ne part', o.gestes);
    dit(tourLibre(o), 'le tour est RENDU (ligne partagée libre, local vidé)', { ecriture: o.ecriture(), local: o.f.store.vrmServeurTour });
  }
  console.log('T2 — la prise reste sans réponse (base en panne)');
  {
    const o = ordinateur(A, { prise: 'panne' });
    await o.f.ctx.distanceTick('banc');
    dit(tourEtaitPris(o) && o.gestes.length === 0, 'tour pris, aucun geste', { tours: o.tours.length, gestes: o.gestes });
    dit(tourLibre(o), 'le tour est RENDU', { ecriture: o.ecriture(), local: o.f.store.vrmServeurTour });
  }
  console.log('T3 — le stockage local ne s’écrit pas');
  {
    const o = ordinateur(A);
    o.f.ctx.ecrireDistVus = async () => false;
    await o.f.ctx.distanceTick('banc');
    dit(tourEtaitPris(o) && o.gestes.length === 0 && o.posts().length === 0, 'tour pris, aucun geste', { tours: o.tours.length, gestes: o.gestes });
    dit(tourLibre(o), 'le tour est RENDU', { ecriture: o.ecriture(), local: o.f.store.vrmServeurTour });
  }
  console.log('T4 — la prise réussit');
  {
    const o = ordinateur(A);
    await o.f.ctx.distanceTick('banc');
    // (le geste lui-même peut reprendre / prolonger le tour : seul le premier, celui d'avant la prise, est jugé ici)
    dit(o.tours.length >= 1 && o.tours[0].r === null && !!o.tours[0].ecriture.par && o.gestes.length === 1 && o.ligne().etat === 'fait' && tourLibre(o), 'le geste part une fois, puis le tour est rendu (la règle d’avant reste)', { gestes: o.gestes, etat: o.ligne().etat, ecriture: o.ecriture() });
  }
  console.log(`\n${ko ? '❌' : '✅'} à distance, tour d’écriture rendu : ${ok} bon(s), ${ko} défaut(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
