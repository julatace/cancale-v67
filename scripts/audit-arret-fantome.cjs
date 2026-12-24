#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  L'ARRÊT FANTÔME (23 déc. 2026, ext. 5.794 `arretvisible`) — docs/passation/2026-12-23-arret-fantome.md
//
//  Mesuré chez Julien (lecture seule) : messages et favoris plus lus depuis le 21 déc. 21:47 UTC.
//   · Un « Tout arrêter » posé par un ANCIEN navigateur (5.743, muet depuis) restait `ta.on` dans SA ligne
//     `actions_compte_{uid}_{nav}` ; la nouvelle installation en héritait (`actionsAutresNavigateurs`) ; `piloteFavorisTick`
//     s'arrêtait sur `attenteAvantFavori` → `stop:tout-arrete` AVANT la relecture de la cloche, et la carte du logo ne
//     regardait que CE navigateur : personne ne le voyait.
//   · La boîte apprise de la page vivait dans `chrome.storage.local` de l'ancienne installation : la neuve essayait
//     `/api/v2/inbox`, prenait 404, posait la pause de 24 h, et ne lisait plus rien.
//
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs), deux navigateurs pour le même compte : l'ancien (muet, 5.743)
//  porte `ta.on` dans sa ligne ; le nouveau (celui qu'on exécute) n'a rien posé.
//   A  la cloche des favoris est RELUE malgré l'arrêt ; aucun geste ne part (aucun `suivant` demandé au serveur) ;
//      les gardes de LECTURE restent (une vérification demandée : rien n'est lu).
//   B  l'arrêt se VOIT : `etatSite` (carte du logo, panneau) dit `toutArrete` et d'où il vient (autre navigateur, Chrome · Mac,
//      5.743, muet, ancienne) ; il bloque toujours les gestes (jamais levé seul, même muet ou ancien).
//   C  « Reprendre » lève l'arrêt pour tous : la levée est datée après l'arrêt vu (même d'une horloge en avance), publiée.
//   D  la boîte : une installation neuve, rien d'appris, lit `api.vinted.fr/messaging/main/inbox` ; le 404 de l'ancienne
//      adresse ne pose plus la pause de 24 h ni la panne quand la nouvelle est connue ; la nouvelle morte ⇒ l'ancienne essayée.
//  `AUDIT_BG=<chemin>` juge un autre background.js : le code d'AVANT (origin/main) doit être ROUGE.
//  `--mutation=nom` ; `--prouve` : chaque mutation doit rendre l'audit rouge. Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
let BG = process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'cloche-apres-porte': [["    if (!av || av.ms > 0 || av.stop === 'tout-arrete') await clocheAgentSiDue(uid, st, maintenant, dernierAt);", "    if (!av) await clocheAgentSiDue(uid, st, maintenant, dernierAt);"]],
  'carte-ce-navigateur': [["  let arretTout = null; try { arretTout = await arretToutPourCarte(plateforme === 'vinted' && site && site.id ? String(site.id) : null); } catch (_) { arretTout = null; }", "  let arretTout = null;"]],
  'fantome-leve-seul': [["  if (!d.on) return null;\n  const muet", "  if (!d.on || (d.ou === 'autre' && d.pub > 0 && maintenant - d.pub > ARRET_MUET_MS)) return null;\n  const muet"], ["  const d = cands.sort((a, b) => b.at - a.at)[0];\n  return d.on ? d.at : 0;", "  const d = cands.sort((a, b) => b.at - a.at)[0];\n  return d.on && !(autres && autres.ta && autres.ta.at === d.at && autres.ta.pub && Date.now() - autres.ta.pub > 12 * 3600000) ? d.at : 0;"]],
  'reprise-avant-arret': [["  if (on !== true) { try { const u = await compteConnecte('www.vinted.fr'); const e = await arretToutPourCarte(u); if (e && Number(e.at) > (Number(apres) || 0)) apres = Number(e.at); } catch (_) {} }", ""]],
  'boite-sans-nouvelle': [["  if (/^vinted\\.(?:fr|com|it|de|be|nl|es|pt|at|lu|ie|fi|sk|lt|gr|hr)$/.test(base) && !(await boiteNouvelleMorte())) {", "  if (false) {"]],
  'ancienne-pause': [["    else if (!(await boiteNouvelleConnue())) await noterBoiteAbsente(st);   // 5.794", "    else await noterBoiteAbsente(st);   // 5.794"]],
  'nouvelle-jamais-morte': [["  try { await chrome.storage.local.set({ [BOITE_NOUVELLE_MORTE]: { at: Date.now(), st: Number(st) || 0 } }); } catch (_) {}", ""]],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', timeout: 240000 });
    const rouge = r.status === 1 && /❌ [A-D]\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}${rouge ? '' : '  ' + (r.stdout || '').split('\n').filter((l) => /introuvable|❌/.test(l)).slice(0, 2).join(' | ')}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  let s = fs.readFileSync(BG, 'utf8');
  for (const [a, b] of M) { if (!s.includes(a)) { console.log('mutation introuvable : ' + argMut + ' — ' + a.slice(0, 60)); process.exit(2); } s = s.split(a).join(b); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `bg-fantome-${argMut}-`));
  for (const f of fs.readdirSync(path.dirname(BG))) if (/\.js$/.test(f) && f !== 'background.js') fs.copyFileSync(path.join(path.dirname(BG), f), path.join(dir, f));
  fs.writeFileSync(path.join(dir, 'background.js'), s);
  BG = path.join(dir, 'background.js');
  process.on('exit', () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { ko++; console.log(`  ❌ ${nom} : exception ${String(e && e.stack || e).slice(0, 600)}`); } };
const UID = '111', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', login: 'shop_banc', access_token: 'jeton' };
const H = 3600000;
const ANCIEN = 'aaaaaaaaaaaaaaaa', NEUF = 'bbbbbbbbbbbbbbbb';
const TA = Date.now() - 46 * H;                         // « Tout arrêter » posé il y a 46 h par l'ancien navigateur
const PUB_ANCIEN = new Date(Date.now() - 31 * H).toISOString();   // il se tait depuis 31 h

function lignesBase(o = {}) {
  const l = {
    [`actions_compte_${UID}_${ANCIEN}`]: { uid: UID, nav: ANCIEN, ts: [], lec: [], at: PUB_ANCIEN, v: '5.743.0', ta: { on: o.taOn !== false, at: TA }, ap: { nav: 'chrome', systeme: 'mac' } },
    [`harvest_${UID}_favoris_archive`]: { archiveVersion: 1, type: 'notifications', uid: UID, domain: 'www.vinted.fr', capturedAt: new Date(Date.now() - 40 * H).toISOString(), payload: { notifications: [{ id: 'n-vieux', link: '/items/102/want_it/new?offering_id=202' }] }, creations: [], lecturesLiees: [] },
    [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: new Date(Date.now() - 40 * H).toISOString(), payload: { user: { id: Number(UID), login: 'shop_banc' } } },
  };
  return Object.assign(l, o.lignes || {});
}
function monter(o = {}) {
  const store = Object.assign({ vrmIdNavigateur: NEUF, vrmPiloteFavoris: { relu: { [UID]: { actif: true, pause: false, lot: true, at: Date.now() } } } }, o.store || {});
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], lignes: lignesBase(o), store, vinted: o.vinted, onglets: [{ id: 7, url: 'https://www.vinted.fr/member/' + UID, status: 'complete', active: true }] });
  f.vrm = []; f.pages = [];
  const fetchFond = f.ctx.fetch;
  f.ctx.fetch = async (url, op = {}) => {
    if (String(url).startsWith('https://vrm.center/api/compte')) {
      const c = op.body ? JSON.parse(op.body) : { action: null };
      f.vrm.push(c.action || 'vue');
      const j = c.action === 'auto' ? { ok: true, etat: 'pret', ajoute: true, aVenir: 1 } : c.action === 'suivant' ? { ok: true, travail: null } : { ok: true, vue: { auto: { reglages: { actif: true } }, jobs: [] } };
      return { ok: true, status: 200, json: async () => j };
    }
    if (/vrm\.center\/(vinted-routes|extension-version)\.json/.test(String(url))) return { ok: false, status: 404, json: async () => ({}), text: async () => '{}' };
    return fetchFond(url, op);
  };
  f.ctx.lireEtatFavorisCarte = async () => null;
  f.ctx.compteOngletPourAuto = async () => UID;
  f.ctx.precieuxBloque = async () => false;
  f.ctx.migrerPlageFavoris = async () => {};
  f.ctx.wait = async () => {};
  f.ctx.notifierApp = async () => {};
  f.ctx.lirePageVinted = async (acc, geste, d) => { f.pages.push({ geste, d }); return { ok: true, fin: 'connu', lu: { pages: 1, plusHaute: 1, totalPages: 3 } }; };
  return f;
}
const ligneNeuve = (f) => (f.lignes || {})[`actions_compte_${UID}_${NEUF}`] || null;

(async () => {
  console.log('source : ' + BG);

  console.log('\n── A. Les favoris : « Tout arrêter » d’un vieux navigateur n’arrête plus la LECTURE de la cloche');
  await essaie('A1', async () => {
    const f = monter();
    const r = await f.ctx.piloteFavorisTick(Date.now());
    dit(r && r.etat === 'tout-arrete', 'A1. le tour s’arrête bien sur « Tout arrêter » (les GESTES restent arrêtés)', r);
    dit(f.pages.some((p) => p.geste === 'lireNotifs'), 'A1. la cloche est RELUE malgré l’arrêt (lecture bornée de la page des notifications)', f.pages.map((p) => p.geste));
    dit(!f.vrm.includes('suivant') && !f.vrm.includes('auto'), 'A1. aucun favori demandé au serveur, aucun message ne part', f.vrm);
  });
  await essaie('A2', async () => {
    // Vinted a posé une pause (429/403 : garde de LECTURE) : rien n'est lu, comme avant.
    const f = monter({ store: { vrmPauseVinted: { depuis: Date.now() - 60000, jusqua: Date.now() + 3600000, code: 429 } } });
    await f.ctx.piloteFavorisTick(Date.now());
    dit(!f.pages.some((p) => p.geste === 'lireNotifs'), 'A2. Vinted en pause (429/403) : la cloche n’est PAS relue (gardes de lecture inchangées)', f.pages.map((p) => p.geste));
  });

  console.log('\n── B. L’arrêt se VOIT (carte du logo, panneau) — et bloque toujours les gestes');
  await essaie('B1', async () => {
    const f = monter();
    const e = await f.ctx.etatSite('https://www.vinted.fr/member/' + UID, 7);
    dit(e && e.toutArrete === true, 'B1. la carte du logo dit « Tout arrêté » (l’arrêt d’un AUTRE navigateur du compte compte aussi)', e && { toutArrete: e.toutArrete, arretTout: e.arretTout });
    const a = e && e.arretTout;
    dit(a && a.ou === 'autre' && a.at === TA && a.ap && a.ap.nav === 'chrome' && a.ap.sys === 'mac', 'B1. d’où il vient : un autre navigateur (Chrome · Mac), et depuis quand', a);
    dit(a && a.muet === true && a.depasse === true && a.v === '5.743.0', 'B1. nommé muet (se tait depuis 31 h) et ancien (5.743)', a);
  });
  await essaie('B2', async () => {
    const f = monter();
    const p = await f.ctx.porteDiscretion(UID, 'favori', { sansPrendre: true });
    dit(p && p.code === 'tout-arrete', 'B2. muet et ancien, l’arrêt BLOQUE toujours les gestes (jamais levé seul)', p);
  });
  await essaie('B3', async () => {
    const f = monter({ taOn: false });
    const e = await f.ctx.etatSite('https://www.vinted.fr/member/' + UID, 7);
    dit(e && e.toutArrete === false && !e.arretTout, 'B3. arrêt levé sur l’autre navigateur : rien de dit', e && { toutArrete: e.toutArrete, arretTout: e.arretTout });
  });

  console.log('\n── C. « Reprendre » lève l’arrêt pour TOUS les navigateurs du compte');
  await essaie('C1', async () => {
    // L'arrêt de l'autre ordinateur est daté 90 s dans le futur (horloge en avance) : la reprise doit quand même gagner.
    const f = monter({ lignes: { [`actions_compte_${UID}_${ANCIEN}`]: { uid: UID, nav: ANCIEN, ts: [], at: PUB_ANCIEN, v: '5.743.0', ta: { on: true, at: Date.now() + 50000 } } } });
    const r = await f.ctx.poserToutArrete(false);
    dit(r && r.ok === true, 'C1. « Reprendre » répond', r);
    const autres = await f.ctx.actionsAutresNavigateurs(UID);
    const reste = await f.ctx.toutArreteDepuis(autres);
    dit(reste === 0, 'C1. après « Reprendre », plus aucun arrêt (même daté par une horloge en avance)', { reste, ta: autres && autres.ta, local: f.store.vrmToutArrete });
    const l = ligneNeuve(f);
    dit(l && l.ta && l.ta.on === false && Number(l.ta.at) > Date.now() + 40000, 'C1. la levée est PUBLIÉE dans la ligne de ce navigateur (les autres la lisent)', l && l.ta);
    const p = await f.ctx.porteDiscretion(UID, 'favori', { sansPrendre: true });
    dit(!p || p.code !== 'tout-arrete', 'C1. les gestes peuvent repartir', p);
  });

  console.log('\n── D. La boîte : une installation neuve lit la NOUVELLE adresse sans rien avoir appris');
  const conv = (id) => ({ id, unread: false, updated_at: '2026-12-23T08:00:00Z', description: 'Bonjour', item_photos: [], opposite_user: { id: 9, login: 'acheteur_banc' } });
  const vintedBoite = (etat) => (r) => {
    const ch = r.chemin.split('?')[0];
    if (/\/api\/v2\/users\/current/.test(ch)) return { status: 200, body: { user: { id: Number(UID), login: 'shop_banc' } } };
    if (ch === '/messaging/main/inbox') { etat.nv = (etat.nv || 0) + 1; etat.hote = r.hote; return etat.nouvelleMorte ? { status: 404, body: {} } : { status: 200, body: { conversations: [conv(5001), conv(5002)], pagination: { has_next: false, next_cursor: '' } } }; }
    if (/^\/api\/v2\/inbox/.test(ch)) { etat.an = (etat.an || 0) + 1; return etat.ancienneVit ? { status: 200, body: { conversations: [conv(4001)] } } : { status: 404, body: { code: 404 } }; }
    return { status: 404, body: {} };
  };
  await essaie('D1', async () => {
    const etat = {};
    const f = monter({ taOn: false, vinted: vintedBoite(etat) });
    const r = await f.ctx.lireBoitePourApp(ACC, '/api/v2/inbox?page=1&per_page=20', UID);
    dit(r && r.ok && r.json && Array.isArray(r.json.conversations) && r.json.conversations.map((c) => String(c.id)).join(',') === '5001,5002', 'D1. les messages sont LUS (nouvelle adresse), sans visite de la page', r && { ok: r.ok, code: r.code, raison: r.raison });
    dit(etat.nv >= 1 && /^api\.vinted\.fr$/.test(String(etat.hote || '')), 'D1. lus chez api.vinted.fr/messaging/main/inbox', etat);
    dit(!f.store.vrmBoiteAbsente, 'D1. aucune pause de 24 h posée sur la boîte', f.store.vrmBoiteAbsente);
    const adr = await f.ctx.adresseBoite('www.vinted.fr', 1, 30);
    dit(adr && adr.chemin === '/messaging/main/inbox' && adr.hote === 'api.vinted.fr', 'D1. l’adresse de la boîte (visite, veille, commandes) est la nouvelle quand rien n’est appris', adr);
  });
  await essaie('D2', async () => {
    // L'ancienne répond 404 (essayée par un lecteur qui la connaît encore) : la nouvelle est connue ⇒ ni pause, ni panne.
    const etat = {};
    const f = monter({ taOn: false, vinted: vintedBoite(etat) });
    await f.ctx.apresLectureBoite({ hote: 'www.vinted.fr', chemin: '/api/v2/inbox?page=1&per_page=30', url: '/api/v2/inbox?page=1&per_page=30', appris: false }, 404, null, UID);
    dit(!f.store.vrmBoiteAbsente, 'D2. un 404 de l’ANCIENNE adresse ne met plus la boîte en pause 24 h quand la nouvelle est connue', f.store.vrmBoiteAbsente);
    const adr = await f.ctx.adresseBoite('www.vinted.fr', 1, 30);
    dit(adr && adr.chemin === '/messaging/main/inbox' && !adr.code, 'D2. la boîte reste lisible (pas « boîte inconnue »)', adr);
  });
  await essaie('D3', async () => {
    // La nouvelle morte (404) : mise de côté, l'ancienne est essayée — jamais « rien ne part » tant qu'une adresse vit.
    const etat = { nouvelleMorte: true, ancienneVit: true };
    const f = monter({ taOn: false, vinted: vintedBoite(etat) });
    const r1 = await f.ctx.lireBoitePourApp(ACC, '/api/v2/inbox?page=1&per_page=20', UID);
    const r2 = r1 && r1.ok ? r1 : await f.ctx.lireBoitePourApp(ACC, '/api/v2/inbox?page=1&per_page=20', UID);
    dit(r2 && r2.ok && r2.json && r2.json.conversations.some((c) => String(c.id) === '4001'), 'D3. nouvelle adresse morte : l’ancienne est lue à sa place', { r1: r1 && { ok: r1.ok, code: r1.code }, r2: r2 && { ok: r2.ok, code: r2.code }, etat });
    dit(!f.store.vrmBoiteAbsente, 'D3. l’ancienne qui répond n’est pas mise en pause', f.store.vrmBoiteAbsente);
    const nv0 = etat.nv;
    const r3 = await f.ctx.lireBoitePourApp(ACC, '/api/v2/inbox?page=1&per_page=20', UID);
    dit(r3 && r3.ok && etat.nv === nv0, 'D3. la nouvelle morte n’est plus redemandée à chaque lecture (mise de côté)', { de_plus: etat.nv - nv0, r3: r3 && { ok: r3.ok, code: r3.code } });
    const adr3 = await f.ctx.adresseBoite('www.vinted.fr', 1, 30);
    dit(adr3 && adr3.chemin !== '/messaging/main/inbox', 'D3. l’adresse de la boîte (visite, veille) n’est plus la nouvelle morte', adr3);
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-arret-fantome : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
