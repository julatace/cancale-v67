// ════════════════════════════════════════════════════════════════════════════
//  UN MESSAGE ENVOYÉ DEPUIS VRM, EXÉCUTÉ PAR L'ORDINATEUR (3 déc. 2026, ext. 5.513.0)
//  Julien : « lorsque je vais envoyer un message […] sans avoir besoin d'être sur mon Vinted, simplement quand
//  l'extension est connectée, le message ne s'envoie pas ».
//
//  Le VRAI chemin, exécuté de bout en bout : la ligne `cmd_dist_*` fabriquée par l'app (src/aDistance.js
//  `nouvelleCommandeDistance`, la forme réelle) → `distanceTick` du vrai background.js (scripts/_fond-vm.cjs) → prise
//  conditionnelle → `executerPourApp` → geste par la PAGE vinted.fr (fausse page) → réponse lue → issue écrite dans la
//  ligne → l'app la relit (`vueCommandeDistance` + `phraseSuivi`) et dit « envoyé ».
//
//  LA CAUSE (rouge sur le code d'avant) : sans onglet vinted.fr ouvert dans le Chrome de l'ordinateur (fermé, ou déchargé
//  par Chrome), `distPeutPartir` demandait à `travailDabord` d'ouvrir l'onglet de travail… qui exigeait lui-même un onglet
//  vinted.fr déjà ouvert (`pageVintedPour`). La commande restait « en attente » pour toujours, et la ligne ne disait rien :
//  l'app montrait « en file » sans fin.
//    D1  pas d'onglet, cookie de CE compte ⇒ l'extension rouvre vinted.fr (épinglé, arrière-plan) et le message part : « fait »
//    D2  même chose en « mode ordinateur allumé » (tour d'écriture pris puis rendu)
//    D3  l'app relit la ligne : « envoyé » (phraseSuivi = fait)
//    D4  onglet déchargé par Chrome ⇒ rechargé (pas un second onglet vinted.fr à sa place), le message part
//    D5  le cookie dit un AUTRE compte (un autre profil) ⇒ rien n'est ouvert, rien ne part, la ligne n'est pas touchée
//    D6  l'onglet ne peut pas s'ouvrir ⇒ rien ne part, la ligne DIT pourquoi (attente + raison), une seule écriture
//    D7  pause de Vinted (429) ⇒ rien ne part, la ligne le DIT ; l'app dit « pas encore parti : … »
//    D8  garde-fous : une requête POST au plus, partie de la PAGE (aucun Authorization), au nom du compte de l'onglet
//  `--src chemin` : un autre background.js (preuve sur le code d'avant). `--prouve` : chaque mutation rougit ≥ 1 contrôle.
//  Aucune donnée réelle : comptes, conversations et textes inventés.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const { spawnSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const iSrc = process.argv.indexOf('--src');
const BG = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(RACINE, 'vinted-sync-extension', 'background.js');
const { faireFond } = require('./_fond-vm.cjs');

const MUTATIONS = {
  'onglet-exige': ["const ot = await ouvrirVintedPourDistance(c.compte);", "const ot = await travailDabord({ uid: c.compte, dom: 'www.vinted.fr' }, null);"],
  'raison-muette': ["if (leMien && phrase && String(x.d.attend || '') !== p.attend)", "if (false)"],
  'autre-compte-ouvre': ["if (!actif || String(actif) !== String(uid)) return { refus: 'compte' };", "if (!actif) return { refus: 'compte' };"],
  'raison-partout': ["if (leMien && phrase && String(x.d.attend || '') !== p.attend)", "if (phrase)"],
};
const MUT = process.env.MUTATION || '';
let SRC = fs.readFileSync(BG, 'utf8');
if (MUT) {
  const m = MUTATIONS[MUT]; if (!m) throw new Error('mutation inconnue ' + MUT);
  if (!SRC.includes(m[0])) throw new Error('mutation introuvable ' + MUT);
  SRC = SRC.split(m[0]).join(m[1]);
}
const tmpSrc = path.join(os.tmpdir(), `bg-messages-distance-${process.pid}.js`);
fs.writeFileSync(tmpSrc, SRC);
process.on('exit', () => { try { fs.unlinkSync(tmpSrc); } catch (_) {} });

if (process.argv.includes('--prouve')) {
  let tous = true;
  for (const nom of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { MUTATION: nom }), encoding: 'utf8', timeout: 300000 });
    const rouge = /❌/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ${rouge ? 'rougit au moins un contrôle' : 'NE ROUGIT RIEN'}`);
    if (!rouge) tous = false;
  }
  process.exit(tous ? 0 : 1);
}

const MOI = '0b0b0b0b-0000-4000-8000-00000000000a', UID = '111', AUTRE = '222';
let ok = 0, ko = 0;
const dit = (bon, m, d) => { if (bon) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); } };

async function chargerApp(fichiers) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'msg-dist-'));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  for (const [nom, src] of fichiers) fs.copyFileSync(path.join(RACINE, src), path.join(dir, nom));
  try { return await import(pathToFileURL(path.join(dir, fichiers[0][0])).href); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

// Un ordinateur : un profil Chrome, le cookie vinted.fr de `connecte`, les onglets donnés, la file `cmd_dist_*` du vendeur.
function ordinateur({ A, connecte = UID, onglets = [], serveur = false, pause = false, creerKO = false, texte = 'Oui, toujours disponible' }) {
  const st = { vrmSession: { access_token: 'jeton.banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user_id: MOI, email: 'banc@exemple.fr' }, vrmCloisonne: true };
  if (serveur) st.vrmServeur = { on: true, at: Date.now() };
  if (pause) st.vrmPauseVinted = { jusqua: Date.now() + 30 * 60000, statut: 429, depuis: Date.now() };
  const c = A.nouvelleCommandeDistance({ geste: 'repondre', site: 'vinted', compte: UID, args: { conv: '5123', texte }, owner: MOI, alea: 'banc0001', maintenant: Date.now() - 2000 });
  const f = faireFond({ src: tmpSrc, lignes: {}, store: st, connecte, onglets,
    comptes: [{ vinted_user_id: UID, login: 'compte_un', domain: 'www.vinted.fr', access_token: 'j1' }, { vinted_user_id: AUTRE, login: 'compte_deux', domain: 'www.vinted.fr', access_token: 'j2' }],
    vinted: (e) => (e.methode === 'POST' ? { status: 200, body: { code: 0, message: { id: 9 } } } : { status: 200, body: { conversation: { id: 5123, messages: [] } } }) });
  try { f.ctx.compteConnecte = async () => connecte; } catch (_) {}
  f.ctx.WebSocket = undefined;
  const crees = [], recharges = [];
  const tabs = f.ctx.chrome.tabs;
  const creer0 = tabs.create;
  tabs.create = async (o = {}) => { crees.push(Object.assign({}, o)); if (creerKO) throw new Error('refusé'); return creer0(o); };
  tabs.reload = async (id) => { recharges.push(id); const t = onglets.find((x) => x.id === id); if (t) { t.status = 'complete'; t.discarded = false; } };
  const table = { [c.id]: { id: c.id, owner: MOI, data: c.data } };
  const patchs = [];
  const orig = f.ctx.fetch;
  const rep = (status, body) => ({ ok: status >= 200 && status < 400, status, headers: { get: () => 'application/json' }, json: async () => body, text: async () => JSON.stringify(body) });
  f.ctx.fetch = async (url, opts = {}) => {
    const u = decodeURIComponent(String(url)); const m = (opts.method || 'GET').toUpperCase();
    if (/\/rest\/v1\/app_data\?/.test(u) && /cmd_dist_/.test(u)) {
      const eq = /[?&]id=eq\.([^&]+)/.exec(u), like = /[?&]id=like\.cmd_dist_/.test(u);
      if (m === 'GET') { let rows = like ? Object.values(table) : (eq && table[eq[1]] ? [table[eq[1]]] : []); if (/meta->>etat=eq\.attente/.test(u)) rows = rows.filter((r) => r.data.etat === 'attente'); return rep(200, rows.map((r) => ({ id: r.id, owner: r.owner, data: JSON.parse(JSON.stringify(r.data)) }))); }
      if (m === 'PATCH') {
        const cond = (/meta->>etat=eq\.([^&]+)/.exec(u) || [])[1]; const r = eq && table[eq[1]];
        let corps = {}; try { corps = JSON.parse(opts.body || '{}'); } catch (_) {}
        patchs.push(corps.data && corps.data.etat);
        if (!r || (cond && r.data.etat !== cond)) return rep(200, []);
        r.data = corps.data; return rep(200, [{ id: r.id }]);
      }
    }
    return orig(url, opts);
  };
  const tick = async () => { const r = await f.ctx.distanceTick('banc'); delete f.store.vrmDistSuivant; return r; };
  const ligne = () => table[c.id].data;
  const posts = () => f.j.vinted.filter((x) => x.methode !== 'GET');
  return { f, c, tick, ligne, posts, crees, recharges, patchs, onglets };
}
// Ce que l'app lit (projection scalaire `SELECT_DISTANCE`) puis dit.
const vueApp = (A, S, c, d) => S.phraseSuivi(A.vueCommandeDistance(Object.assign({ id: c.id }, d, { demandeLe: String(d.demandeLe), expire: String(d.expire) })));

(async () => {
  const A = await chargerApp([['aDistance.js', 'src/aDistance.js'], ['compatSafari.js', 'src/compatSafari.js']]);
  const S = await chargerApp([['suivi.js', 'src/agir/suivi.js']]);
  const essaie = async (m, fn) => { try { await fn(); } catch (e) { dit(false, m + ' — a levé', String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };

  await essaie('D1', async () => {
    const o = ordinateur({ A });
    await o.tick();
    const d = o.ligne();
    dit(d.etat === 'fait' && o.posts().length === 1 && /\/conversations\/5123\/replies$/.test(o.posts()[0].chemin),
      'D1 aucun onglet vinted.fr, cookie de CE compte ⇒ le message part (« fait », un envoi)', { etat: d.etat, code: d.code, raison: d.raison, posts: o.posts().map((x) => x.chemin) });
    dit(o.crees.length === 1 && o.crees[0].pinned === true && o.crees[0].active === false && /^https:\/\/www\.vinted\.fr\/inbox$/.test(o.crees[0].url),
      'D1b l’extension a rouvert UN onglet vinted.fr épinglé, en arrière-plan, sans prendre la main', o.crees);
    const v = vueApp(A, S, o.c, d);
    dit(v.etat === 'fait' && v.cle === 'agir.suivi.fait', 'D3 l’app relit la ligne et dit « envoyé »', v);
    const p = o.posts()[0] || {};
    const ent = p.entetes || {};
    dit(p.origine === 'page' && !Object.keys(ent).some((k) => /^authorization$/i.test(k)), 'D8 la requête part de la PAGE vinted.fr, sans Authorization', { origine: p.origine, ent });
  });
  await essaie('D2', async () => {
    const o = ordinateur({ A, serveur: true });
    await o.tick();
    const tour = (o.f.lignes.discretion_partagee || {}).ecriture || {};
    dit(o.ligne().etat === 'fait' && o.posts().length === 1 && !tour.par, '« mode ordinateur allumé » : même chose, et le tour d’écriture est rendu'.replace(/^/, 'D2 '), { etat: o.ligne().etat, tour });
  });
  await essaie('D4', async () => {
    const onglets = [{ id: 7, url: 'https://www.vinted.fr/inbox', status: 'unloaded', discarded: true, pinned: true, windowId: 1 }];
    const o = ordinateur({ A, onglets });
    await o.tick();
    dit(o.ligne().etat === 'fait' && o.recharges.includes(7) && !o.crees.some((x) => /\/inbox$/.test(String(x.url))),
      'D4 onglet déchargé par Chrome ⇒ rechargé (pas un second onglet vinted.fr ouvert à sa place), le message part', { etat: o.ligne().etat, recharges: o.recharges, crees: o.crees });
  });
  await essaie('D5', async () => {
    const o = ordinateur({ A, connecte: AUTRE });
    await o.tick(); await o.tick();
    const d = o.ligne();
    dit(d.etat === 'attente' && !d.raison && !d.attend && o.posts().length === 0 && o.crees.length === 0 && o.patchs.length === 0,
      'D5 un AUTRE compte dans ce Chrome (autre profil) ⇒ rien ouvert, rien envoyé, la ligne n’est pas touchée', { d: { etat: d.etat, raison: d.raison }, crees: o.crees, patchs: o.patchs });
  });
  await essaie('D5b', async () => {
    // Le compte a basculé ENTRE la lecture des comptes ouverts et l'ouverture : l'ouverture relit le cookie elle-même.
    const o = ordinateur({ A, connecte: AUTRE });
    const r = await o.f.ctx.ouvrirVintedPourDistance(UID);
    dit(r && r.refus === 'compte' && o.crees.length === 0 && o.recharges.length === 0, 'D5b l’ouverture relit le cookie : un autre compte ⇒ aucun onglet ouvert pour lui', { r, crees: o.crees });
  });
  await essaie('D6', async () => {
    const o = ordinateur({ A, creerKO: true });
    await o.tick(); await o.tick(); await o.tick();
    const d = o.ligne();
    const v = vueApp(A, S, o.c, d);
    dit(d.etat === 'attente' && d.attend === 'onglet' && /vinted/i.test(String(d.raison)) && o.posts().length === 0,
      'D6 l’onglet ne peut pas s’ouvrir ⇒ rien ne part, la ligne DIT pourquoi (en attente + raison)', { etat: d.etat, attend: d.attend, raison: d.raison });
    dit(o.patchs.length === 1, 'D6b la raison est écrite UNE fois (pas à chaque passage)', o.patchs);
    dit(v.etat === 'attente' && v.cle === 'agir.suivi.attend' && /vinted/i.test(String(v.vars.raison)), 'D6c l’app dit « pas encore parti : … », jamais « envoyé »', v);
  });
  await essaie('D7', async () => {
    const o = ordinateur({ A, pause: true, onglets: [{ id: 7, url: 'https://www.vinted.fr/inbox', status: 'complete', pinned: true, windowId: 1 }] });
    await o.tick(); await o.tick();
    const d = o.ligne();
    dit(d.etat === 'attente' && d.attend === 'pause' && /ralentir/.test(String(d.raison)) && o.posts().length === 0 && o.patchs.length === 1,
      'D7 pause de Vinted ⇒ rien ne part (garde-fou intact), la ligne le DIT une fois', { etat: d.etat, attend: d.attend, raison: d.raison, patchs: o.patchs });
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-messages-distance : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
