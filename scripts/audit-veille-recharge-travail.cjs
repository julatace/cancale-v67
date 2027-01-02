#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  MODE ORDINATEUR ALLUMÉ : LA VEILLE NE RECHARGE JAMAIS UN ONGLET OÙ VRM TRAVAILLE (14 déc., audit des automatismes)
//
//  Mesuré sur origin/main du 14 déc. : au 3ᵉ échec de lecture de la boîte, la veille faisait `chrome.tabs.reload` de l'onglet
//  vinted.fr retenu SANS regarder si une action y travaillait (seul le sas des favoris était gardé). L'onglet de travail est
//  épinglé et souvent adopté : c'est souvent le même. Le rechargement cassait l'étape du formulaire (« à vérifier »).
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs) :
//   V1  une entrée de la file « en cours » : trois lectures ratées ⇒ AUCUN rechargement, `echecs` reste à 3 ; la file finie,
//       la lecture ratée suivante recharge (une fois) ;
//   V2  l'écran d'action vivant (`vrmActionEnCours`) ⇒ aucun rechargement ;
//   V3  l'onglet de travail occupé sur CET onglet ⇒ aucun rechargement ;
//   V4  un dépôt « en cours » ⇒ aucun rechargement ;
//   V5  rien ne travaille ⇒ 3ᵉ échec : AUCUN rechargement (29 déc., Julien : « ça réouvre en boucle des pages Vinted ») ;
//   V6  deux onglets épinglés, dont l'onglet de travail ⇒ la veille retient l'AUTRE.
//  `AUDIT_BG=<chemin>` ou `--src <chemin>` : un autre background.js (rouge attendu sur origin/main) ; `--mutation nom` ; `--prouve`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
let BG = process.env.AUDIT_BG || cheminSource();
const MUTATIONS = {
  // La garde n'est plus consultée.
  'sans-garde': ["const occupe = echecs >= 3 && etat.onglet ? await serveurTravailIci(etat.onglet).catch(() => 'pas-su') : '';", "const occupe = '';"],
  // La file n'est plus regardée.
  'file-ignoree': ["if (f.entrees.some((e) => e && e.etat === 'cours')) return 'file';", ''],
  // L'onglet de travail occupé n'est plus regardé.
  'travail-ignore': ["if (m && m.tabId === onglet && Number(m.occupe) > 0 && maintenant - Number(m.occupe) < TRAVAIL_OCCUPE_MS) return 'travail';", ''],
  // L'onglet de travail redevient le premier épinglé venu.
  'travail-pris': ['epingles.find((x) => x.id !== travail) || ', ''],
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
  BG = path.join(os.tmpdir(), `bg-veille-recharge-${argMut}-${process.pid}.js`);
  fs.writeFileSync(BG, s.split(M[0]).join(M[1]));
  process.on('exit', () => { try { fs.unlinkSync(BG); } catch (_) {} });
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(d).slice(0, 600) : '')); } };
const UID = '111', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' };

const veille = (o = {}) => {
  const store = Object.assign({ __commeBleamDefaut: true, vrmServeur: { on: true, at: Date.now() }, vrmCloisonne: true,
    vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'rt', expires_at: Date.now() + 3600000, user_id: '0b0b0b0b-0000-4000-8000-00000000000a', email: 'banc@exemple.fr' } }, o.store || {});
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], lignes: { main: { vinted_annonce_numeros: {} } }, store,
    onglets: o.onglets || [{ id: 7, url: 'https://www.vinted.fr/inbox', status: 'complete', pinned: true }],
    vinted: () => ({ status: 500, body: {} }) });   // la boîte ne se lit pas (une lecture RATÉE, partie chez Vinted)
  f.recharges = [];
  f.ctx.chrome.tabs.reload = async (id) => { f.recharges.push(id); };
  f.ctx.notifierApp = async () => {};
  f.ctx.compterLecture = async () => ({ ok: true });
  f.tick = async () => { const e = f.store.vrmServeurEtat; if (e) e.prochain = 0; return f.ctx.serveurTick('banc'); };
  return f;
};
const fileCours = () => ({ v: 1, pause: '', pauseAt: 0, entrees: [{ id: 'f1', sorte: 'repub', site: 'vinted', uid: UID, etat: 'cours', debut: Date.now(), inst: 'autre' }], faites: [] });

(async () => {
  console.log('V1 — une action de la file en cours');
  {
    const f = veille();
    f.store.vrmFile = fileCours(); f.store.vrmFile.entrees[0].inst = require('vm').runInContext('FILE_INSTANCE', f.ctx);   // un geste du fond VIVANT : celui d'un fond mort est dit et retiré au démarrage (<coupures-regle>)
    for (let i = 0; i < 3; i++) await f.tick();
    const e = f.store.vrmServeurEtat || {};
    dit(f.recharges.length === 0, 'trois lectures ratées pendant l’action : l’onglet n’est PAS rechargé', JSON.stringify({ recharges: f.recharges, e }));
    dit(Number(e.echecs) === 3, '`echecs` reste à 3 (le rechargement attend)', JSON.stringify(e.echecs));
    f.store.vrmFile = { v: 1, pause: '', pauseAt: 0, entrees: [], faites: [] };
    await f.tick();
    dit(f.recharges.length === 0, 'la file finie : la lecture ratée suivante ne recharge JAMAIS son onglet (29 déc., décision de Julien)', JSON.stringify({ recharges: f.recharges, e: f.store.vrmServeurEtat }));
  }
  console.log('V2 — l’écran d’action vivant');
  {
    // (posé par CE worker, `inst` : un écran d'un worker mort est éteint au démarrage — 5.583)
    const f = veille();
    const inst = require('vm').runInContext('FILE_INSTANCE', f.ctx);
    for (let i = 0; i < 3; i++) { f.store.vrmActionEnCours = { v: 1, actif: true, enCours: true, maj: Date.now(), quoi: 'repub', inst }; await f.tick(); }
    dit(f.recharges.length === 0, 'aucun rechargement', JSON.stringify(f.recharges));
  }
  console.log('V3 — l’onglet de travail occupé sur cet onglet');
  {
    const f = veille({ store: { vrmOngletTravail: { tabId: 7, uid: UID, depuis: Date.now(), maj: Date.now(), occupe: Date.now() } } });
    // (tenu « occupé » à chaque passage : un geste en cours)
    for (let i = 0; i < 3; i++) { f.store.vrmOngletTravail.occupe = Date.now(); await f.tick(); }
    dit(f.recharges.length === 0, 'aucun rechargement', JSON.stringify(f.recharges));
  }
  console.log('V4 — un dépôt en cours');
  {
    const f = veille({ store: { vrmDepotLot: { v: 1, uid: UID, ids: ['x'], i: 0, mode: 'publier', etat: 'cours', prochain: Date.now() + 3600e3, fiches: {} } } });
    for (let i = 0; i < 3; i++) await f.tick();
    dit(f.recharges.length === 0, 'aucun rechargement', JSON.stringify(f.recharges));
  }
  console.log('V5 — rien ne travaille');
  {
    const f = veille();
    for (let i = 0; i < 3; i++) await f.tick();
    dit(f.recharges.length === 0, 'rien ne travaille, 3ᵉ échec : toujours aucun rechargement (29 déc.)', JSON.stringify({ recharges: f.recharges, e: f.store.vrmServeurEtat }));
  }
  console.log('V6 — deux onglets épinglés, dont l’onglet de travail');
  {
    const f = veille({ onglets: [{ id: 7, url: 'https://www.vinted.fr/items/new', status: 'complete', pinned: true }, { id: 9, url: 'https://www.vinted.fr/inbox', status: 'complete', pinned: true }],
      store: { vrmOngletTravail: { tabId: 7, uid: UID, depuis: Date.now(), maj: Date.now(), occupe: 0 } } });
    await f.ctx.serveurOnglet();
    dit(Number((f.store.vrmServeurEtat || {}).onglet) === 9, 'la veille retient l’autre onglet épinglé', JSON.stringify(f.store.vrmServeurEtat));
  }
  console.log(`\n${ko ? '❌' : '✅'} veille, rechargement retenu pendant le travail : ${ok} bon(s), ${ko} défaut(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
