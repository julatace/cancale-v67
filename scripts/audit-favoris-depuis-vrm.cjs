// ════════════════════════════════════════════════════════════════════════════
//  LES MESSAGES AUX FAVORIS PILOTÉS DEPUIS VRM (5 déc., ext. 5.560.0 — capacité `favorispilote`) — EXÉCUTÉ
//      node scripts/audit-favoris-depuis-vrm.cjs [--prouve] [--src background.js]
//
//  Julien (5 déc.) : « je veux aussi pouvoir contrôler depuis VRM les envois de messages aux favoris ». Ce qui tourne ici :
//   · la règle de l'app (src/aDistance.js : la commande `favorisPilote` ; src/favorisPilote/pilote.js : l'écran) ;
//   · le VRAI background.js dans un vm (scripts/_fond-vm.cjs), la file `cmd_dist_*` à état, `chrome.storage.local` à état ;
//     le serveur des favoris (`apiFavorisCarte`) et l'aperçu (`apercuCarteFrais`) remplacés par des espions qui COMPTENT,
//     le vrai `favorisCarte` « lancer » (levée de « Tout arrêter », sélection ∩ cochables) exécuté.
//   A  la règle : pause / reprendre / arreter = une commande permise sans confirmation ; un autre geste refusé ; lancer
//      exige SA confirmation ; la clé dédoublonne deux touchers ;
//   B  l'écran (pure) : états des rangées, « Déjà contacté » jamais cochable, choix ∩ cochables, n/N, pause de Vinted et son
//      heure, SA pause, « Pas parti » relançable, porte fermée ⇒ aucun geste permis, raison « maj » / « connexion » ;
//   C  LANCER : une commande ⇒ UN lancement, seulement les cochables (un « Déjà contacté » demandé n'est jamais envoyé) ;
//   D  PAUSE : SA pause posée (la même que la fenêtre), la présence la dit ; pendant une pause de Vinted elle passe, et la
//      pause de Vinted RESTE ; aucune requête Vinted ; l'espacement entre gestes ne la retient pas ;
//   E  REPRENDRE : SA pause levée, la pause de Vinted et l'arrêt « vérification » restent ;
//   F  TOUT ARRÊTER : la file arrêtée chez VRM (une fois), l'envoi d'ici fini « arret », « Tout arrêter » posé ; puis UNE
//      nouvelle sélection part tout de suite (aucun « Reprendre ») — le drapeau levé par le lancement ;
//   G  AUTRE COMPTE : une commande pour un autre compte n'est pas prise, rien ne change ;
//   H  PAS CONNECTÉ : sans session VRM, la file n'est pas lue, rien n'est fait ;
//   I  RELANCER : les « Pas parti » (cochables à nouveau) relancés par une commande, jamais un déjà contacté.
//  `--prouve` : chaque mutation rougit au moins un contrôle. Aucune donnée réelle : tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const { spawnSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const BG = (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : path.join(RACINE, 'vinted-sync-extension', 'background.js'); })();

const MUTATIONS = {
  // l'extension prend une commande de n'importe quel compte
  'tout-compte': ['bg', "if (st && String(st.uid) === String(c.compte)) return {};", 'if (st) return {};'],
  // le pilotage attend l'espacement de 8–25 s comme un geste sur Vinted
  'espacement': ['bg', "(x.c.geste !== 'favorisPilote' && t < suivant", '(t < suivant'],
  // « Tout arrêter » ne pose plus l'arrêt
  'arret-mou': ['bg', "  try { await poserToutArrete(true); } catch (_) {}\n  await leverPauseFile();\n  await finirActionEnCours('arret').catch(() => {});", "  await finirActionEnCours('arret').catch(() => {});"],
  // le lancement oublie l'intersection avec les cochables
  // (deux gardes l'une derrière l'autre : la sélection de la commande ET `lancer` — les deux affaiblies)
  'sans-cochables': ['bg', ["const choix = cochables.filter((x) => !voulus || voulus.has(String(x.id))).slice(0, FAVORIS_CARTE_MAX);", "const choix = (Array.isArray(ap.tous) ? ap.tous : []).filter((x) => !voulus || voulus.has(String(x.id))).slice(0, FAVORIS_CARTE_MAX);"],
    ["      ecartes = sel.filter((id) => !ok.has(id));", "      ecartes = [];"]],
  // l'écran rend un déjà contacté cochable
  'deja-cochable': ['pilote', "  if (x.envoi === 'envoye') return 'deja';", "  if (x.envoi === 'envoye') return 'choisir';"],
  // la porte fermée laisse « Pause » permis
  'porte-ouverte': ['pilote', "pause: { visible: !saPause, permis: ok && actif", "pause: { visible: !saPause, permis: actif"],
};
const MUT = (() => { const i = process.argv.indexOf('--mutation'); return i > 0 ? process.argv[i + 1] : ''; })();

if (process.argv.includes('--prouve')) {
  const lancer = (extra) => spawnSync(process.execPath, [__filename, ...extra], { encoding: 'utf8', timeout: 600000 });
  const b = lancer([]); let rate = b.status === 0 ? 0 : 1;
  console.log(`${b.status === 0 ? '✅' : '❌'} code tel quel : ${b.status === 0 ? 'vert' : 'ROUGE'}`);
  for (const m of Object.keys(MUTATIONS)) {
    const r = lancer(['--mutation', m]); const rouges = String(r.stdout).split('\n').filter((l) => /❌/.test(l));
    const bon = r.status !== 0 && rouges.length > 0; if (!bon) rate++;
    console.log(`${bon ? '✅' : '❌'} mutation « ${m} » : ${bon ? `rouge (${rouges.length})` : 'RESTE VERTE'}`);
    for (const l of rouges.slice(0, 2)) console.log('     ' + l.trim());
  }
  process.exit(rate ? 1 : 0);
}

const { faireFond } = require('./_fond-vm.cjs');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'favvrm-'));
function source(quoi, fichier) {
  let s = fs.readFileSync(fichier, 'utf8');
  const m = MUTATIONS[MUT];
  if (m && m[0] === quoi) {
    const paires = Array.isArray(m[1]) ? m.slice(1) : [[m[1], m[2]]];
    for (const [x, y] of paires) { if (!s.includes(x)) { console.log(`❌ mutation ${MUT} : texte introuvable`); process.exit(2); } s = s.replace(x, y); }
  }
  return s;
}
async function chargerModule(nom, texte, autres = []) {
  const dir = fs.mkdtempSync(path.join(TMP, 'm-'));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  fs.writeFileSync(path.join(dir, nom), texte);
  for (const a of autres) fs.copyFileSync(path.join(RACINE, 'src', a), path.join(dir, a));
  return import(pathToFileURL(path.join(dir, nom)).href);
}

const MOI = '0b0b0b0b-0000-4000-8000-00000000000a';
const UID = '111', UID2 = '222';
const H = 3600000;
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); } };

// L'aperçu (la VRAIE forme de api/_lib/favoris-carte.js `tous`) : n1, n3 cochables ; n2 déjà contacté (envoyé avant) ;
// n4 « pas parti » d'un lot d'avant, à nouveau cochable ; n5 conversation déjà commencée.
const TOUS = [
  { id: 'n1', itemId: '9001', pseudo: 'lea', titre: 'Nike P-6000', prix: 85, envoi: 'a_envoyer', cochable: true, photo: '' },
  { id: 'n2', itemId: '9002', pseudo: 'max', titre: 'Nike P-6000', prix: 85, envoi: 'envoye', cochable: false, photo: '' },
  { id: 'n3', itemId: '9003', pseudo: 'zoe', titre: 'Samba', prix: 60, envoi: 'a_envoyer', cochable: true, photo: '' },
  { id: 'n4', itemId: '9004', pseudo: 'tom', titre: 'Dunk', prix: 95, envoi: 'a_envoyer', cochable: true, pasEnvoye: 'offre_refusee', photo: '' },
  { id: 'n5', itemId: '9005', pseudo: 'ana', titre: 'Vans', prix: 40, envoi: 'pas_envoye', raisonEnvoi: 'conversation', cochable: false, photo: '' },
];

function monter({ src, session = true, connecte = UID, favoris = null, pauseVinted = false, captcha = false, toutArrete = false, suivant = 0 } = {}) {
  const st = {};
  if (session) st.vrmSession = { access_token: 'jeton.vrm.banc', refresh_token: 'rt', expires_at: Date.now() + H, user_id: MOI, email: 'banc@exemple.fr' };
  else st.__sansSession = true;
  st.vrmCloisonne = true;
  if (favoris) st.vrmFavorisCarte = favoris;
  if (pauseVinted) st.vrmPauseVinted = { jusqua: Date.now() + 30 * 60000, statut: 429, depuis: Date.now() };
  if (captcha) st.vrmCaptcha = { [UID]: { depuis: Date.now() - 60000, quoi: 'captcha' } };
  if (toutArrete) st.vrmToutArrete = { on: true, at: Date.now() - 1000 };
  if (suivant) st.vrmDistSuivant = suivant;
  const comptes = [{ vinted_user_id: UID, login: 'compte_un', domain: 'www.vinted.fr', access_token: 'j1' }, { vinted_user_id: UID2, login: 'compte_deux', domain: 'www.vinted.fr', access_token: 'j2' }];
  const f = faireFond({ src, lignes: {}, store: st, connecte, comptes, onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }] });
  const etat = { connecte };
  f.ctx.activeAccountId = async () => etat.connecte;
  f.ctx.activeUidForDomain = async () => etat.connecte;
  f.ctx.compteConnecte = async () => etat.connecte;
  f.ctx.WebSocket = undefined;
  const table = {}, presences = {}, api = [], push = [];
  // Le serveur des favoris : chaque appel noté ; `lancer` rend une file active.
  f.ctx.apiFavorisCarte = async (uid, action, donnees) => { api.push({ uid: String(uid), action, donnees: donnees ? JSON.parse(JSON.stringify(donnees)) : null }); return { ok: true, status: 200, json: { vue: { active: action === 'lancer', lot: 'L1', jobs: [] }, carte: null } }; };
  f.ctx.apercuCarteFrais = async () => ({ ok: true, apercu: { etat: 'pret', tous: JSON.parse(JSON.stringify(TOUS)), reglages: { version: 1, message: 'Bonjour' } } });
  f.ctx.noterApercuCarte = async () => {};
  f.ctx.travailDabord = async () => ({ tabId: 7 });
  f.ctx.planifierFavorisCarte = () => {};
  f.ctx.actionsAutresNavigateurs = async () => null;
  f.ctx.cadenceCompte = async () => ({ pauseMin: 20, pauseMax: 60 });
  f.ctx.sansSessionPourEcrire = async () => !session;
  const orig = f.ctx.fetch;
  const rep = (status, body) => ({ ok: status >= 200 && status < 400, status, headers: { get: () => 'application/json' }, json: async () => body, text: async () => JSON.stringify(body) });
  f.ctx.fetch = async (url, opts = {}) => {
    const u = decodeURIComponent(String(url)), m = (opts.method || 'GET').toUpperCase();
    if (/^https:\/\/vrm\.center\/api\/push/.test(u)) { push.push(1); return rep(200, { ok: true }); }
    if (/\/rest\/v1\/app_data/.test(u) && m === 'POST' && /presence_/.test(String(opts.body || ''))) { for (const r of JSON.parse(opts.body)) presences[r.id] = r; return rep(201, []); }
    if (/\/rest\/v1\/app_data\?/.test(u) && /cmd_dist_/.test(u)) {
      const eq = /[?&]id=eq\.([^&]+)/.exec(u), like = /[?&]id=like\.cmd_dist_/.test(u);
      if (m === 'GET') {
        let rows = like ? Object.values(table) : (eq && table[eq[1]] ? [table[eq[1]]] : []);
        if (/meta->>etat=eq\.attente/.test(u)) rows = rows.filter((r) => r.data.etat === 'attente');
        rows.sort((a, b) => a.id.localeCompare(b.id));
        return rep(200, rows.map((r) => ({ id: r.id, owner: r.owner, data: JSON.parse(JSON.stringify(r.data)) })));
      }
      if (m === 'PATCH') {
        const own = (/[?&]owner=eq\.([^&]+)/.exec(u) || [])[1], cond = (/meta->>etat=eq\.([^&]+)/.exec(u) || [])[1];
        const r = eq && table[eq[1]]; let corps = {}; try { corps = JSON.parse(opts.body || '{}'); } catch (_) {}
        if (!r || (own && r.owner !== own) || (cond && r.data.etat !== cond)) return rep(200, []);
        r.data = corps.data; return rep(200, [{ id: r.id }]);
      }
    }
    return orig(url, opts);
  };
  return Object.assign(f, { table, presences, api, push, etat, store: st });
}
const tick = (f) => (typeof f.ctx.distanceTick === 'function' ? f.ctx.distanceTick('banc') : Promise.resolve({ absent: true }));
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const ENVOI = (actif = true, uid = UID) => ({ v: 1, uid, dom: 'www.vinted.fr', actif, debut: Date.now() - 60000, total: 2, file: { envoyes: 1, total: 2 }, attente: null, prochain: Date.now() + 40000,
  fin: null, items: [{ id: '9001', n: 'n1', photo: '', titre: 'Nike P-6000' }], sel: ['n1', 'n3'], jobs: [], travail: 7 });

(async () => {
  const D = await chargerModule('aDistance.js', fs.readFileSync(path.join(RACINE, 'src', 'aDistance.js'), 'utf8'), ['compatSafari.js']);
  let P = null; try { P = await chargerModule('pilote.js', source('pilote', path.join(RACINE, 'src', 'favorisPilote', 'pilote.js'))); } catch (e) { dit(false, 'B0 src/favorisPilote/pilote.js se charge', e.message); }
  let seq = 0;
  const cmd = (o) => D.nouvelleCommandeDistance(Object.assign({ owner: MOI, alea: 'fv' + String(++seq).padStart(6, '0'), maintenant: Date.now() - 3000 }, o));
  // Une commande que la règle refuse (le code d'avant : `favorisPilote` inconnu) ⇒ rouge, et une ligne vide à sa place.
  const poser = (f, c) => {
    if (!c) { dit(false, 'la règle refuse la commande (favorisPilote inconnu ?)'); const id = 'cmd_dist_absente' + (++seq); f.table[id] = { id, owner: MOI, data: { etat: 'absente' } }; return id; }
    f.table[c.id] = { id: c.id, owner: MOI, data: JSON.parse(JSON.stringify(c.data)) }; return c.id;
  };

  // ══ A : LA RÈGLE ══
  const cp = ['pause', 'reprendre', 'arreter'].map((q) => cmd({ geste: 'favorisPilote', site: 'vinted', compte: UID, args: { quoi: q } }));
  dit(cp.every((c) => c && !D.adistCommande(c.data).refus && c.data.cle === `vinted:${UID}:favorisPilote:${c.data.args.quoi}`), 'A1 pause · reprendre · arreter : une commande permise SANS confirmation, clé = le geste sur CE compte', cp.map((c) => c && c.data.cle));
  dit(cmd({ geste: 'favorisPilote', site: 'vinted', compte: UID, args: { quoi: 'envoyer' } }) === null && cmd({ geste: 'favorisPilote', site: 'leboncoin', compte: 'abc', args: { quoi: 'pause' } }) === null,
    'A2 un autre geste, un autre site ⇒ aucune commande');
  dit(cmd({ geste: 'favoris', site: 'vinted', compte: UID, args: { ids: ['n1'] } }) === null && !!cmd({ geste: 'favoris', site: 'vinted', compte: UID, args: { ids: ['n1'] }, confirme: true }),
    'A3 lancer (favoris) exige SA confirmation');
  const pr = D.adistPresence({ id: 'presence_aaaaaaaaaaaaaaaa', atMs: String(Date.now()), comptes: [], favoris: { uid: UID, actif: true, fait: 3, total: 5, pause: 'oui', vintedJusqua: Date.now() + 9e5, cours: 'n1', x: '<b>' } }, Date.now());
  dit(pr && pr.favoris && pr.favoris.pause === 'oui' && pr.favoris.fait === 3 && pr.favoris.cours === 'n1' && !('x' in pr.favoris) && D.adistPresence({ id: 'presence_aaaaaaaaaaaaaaaa', atMs: '1', comptes: [] }, 2).favoris === null,
    'A4 la présence : l’envoi aux favoris lu champ par champ (liste blanche), absent ⇒ null', pr && pr.favoris);

  // ══ B : L'ÉCRAN ══
  if (P) {
    const t = Date.now();
    const porteOk = { ok: true }, porteMaj = { ok: false, raison: 'retard' }, porteNon = { ok: false, raison: 'aucune' };
    const vue = { active: true, lot: 'L1', prochain: t + 30000, jobs: [{ notificationId: 'n1', etat: 'envoye', lot: 'L1', envoyeLe: t - 60000 }, { notificationId: 'n3', etat: 'attente', lot: 'L1' }, { notificationId: 'n4', etat: 'refuse', raison: 'offre_refusee', aucunEnvoi: true, lot: 'L1' }] };
    const pres = [{ id: 'aaaaaaaaaaaaaaaa', atMs: t - 5000, allume: true, favoris: { uid: UID, actif: true, fait: 1, total: 3, cours: 'n3', pause: '', vintedJusqua: t + 600000 } }];
    const v = P.vuePilote({ apercu: { tous: TOUS }, vue, presences: pres, uid: UID, porte: porteOk, choix: new Set(['n2', 'n5', 'n1']), maintenant: t });
    const e = Object.fromEntries(v.lignes.map((l) => [l.id, l.etat]));
    dit(e.n1 === 'envoye' && e.n3 === 'cours' && e.n4 === 'pas' && e.n2 === 'deja' && e.n5 === 'deja', 'B1 rangées : ✓ Envoyé, En cours (le favori de l’ordinateur), Pas parti, Déjà contacté ×2', e);
    dit(v.lignes.find((l) => l.id === 'n1').heure === t - 60000 && v.fait === 1 && v.total === 3, 'B2 l’heure d’envoi et n/N (le lot en cours)', { fait: v.fait, total: v.total });
    dit(v.choisis.length === 0 && !v.lignes.find((l) => l.id === 'n2').cochable && !v.lignes.find((l) => l.id === 'n5').cochable, 'B3 un déjà contacté n’est jamais cochable, jamais choisi', v.choisis);
    dit(v.etat === 'vinted' && v.jusqua === t + 600000, 'B4 pause de Vinted : « ⏸ Vinted · reprise hh:mm », compte à rebours vers SON heure', { etat: v.etat, jusqua: v.jusqua });
    dit(v.relance.join() === 'n4', 'B5 « Relancer » : les Pas parti à nouveau cochables seulement', v.relance);
    const v2 = P.vuePilote({ apercu: { tous: TOUS }, vue, presences: [{ ...pres[0], favoris: { ...pres[0].favoris, vintedJusqua: 0, pause: 'oui' } }], uid: UID, porte: porteOk, maintenant: t });
    dit(v2.etat === 'pause' && v2.gestes.reprendre.visible && v2.gestes.reprendre.permis && !v2.gestes.pause.visible, 'B6 SA pause : « ⏸ Pause », Reprendre à la place de Pause', v2.gestes);
    const v3 = P.vuePilote({ apercu: { tous: TOUS }, vue, presences: pres, uid: UID, porte: porteNon, choix: new Set(['n3']), maintenant: t });
    dit(Object.values(v3.gestes).every((g) => !g.permis) && v3.gestes.envoyer.visible && v3.gestes.arreter.visible && v3.porte === 'connexion', 'B7 extension pas connectée : gestes visibles, aucun permis, « Extension pas connectée »', v3.gestes);
    // (29 déc., revue messages) la vraie raison de la porte, courte : jamais « pas connectée » pour une session expirée ou un compte restreint.
    dit(['session', 'compte-restreint', 'compte-banni', 'page-vinted', 'pas-ouvert'].map((r) => P.raisonPorte({ ok: false, raison: r })).join() === 'session,restreint,bloque,pageVinted,pasOuvert', 'B7b session expirée, compte restreint ou bloqué, page changée, Vinted pas ouvert : SA raison, pas « pas connectée »');
    dit(P.vuePilote({ apercu: { tous: TOUS }, vue, presences: pres, uid: UID, porte: porteMaj, maintenant: t }).porte === 'maj', 'B8 extension trop ancienne : « Mets l’extension à jour »');
    const v4 = P.vuePilote({ apercu: { tous: TOUS }, vue: { active: false, lot: 'L1', jobs: [{ notificationId: 'n1', etat: 'envoye', lot: 'L1' }, { notificationId: 'n3', etat: 'annule', lot: 'L1' }] }, presences: [], uid: UID, porte: porteOk, choix: new Set(['n3']), maintenant: t });
    dit(v4.etat === 'arrete' && v4.lignes.find((l) => l.id === 'n3').etat === 'pas' && !v4.gestes.arreter.permis, 'B9 après Tout arrêter : « Arrêté », le reste « Pas parti »', { etat: v4.etat });
    const v5 = P.vuePilote({ apercu: { tous: TOUS }, vue: { active: false, lot: null, jobs: [] }, presences: [], uid: UID, porte: porteOk, choix: new Set(['n1', 'n3', 'n2']), maintenant: t });
    dit(v5.gestes.envoyer.permis && v5.choisis.join() === 'n1,n3', 'B10 une nouvelle sélection part tout de suite (Envoyer permis, sans Reprendre)', v5.choisis);
    dit(P.vuePilote({ apercu: { tous: TOUS }, vue: { active: true, lot: 'L1', jobs: [] }, presences: [{ ...pres[0], atMs: t - 10 * 60000 }], uid: UID, porte: porteOk, maintenant: t }).live === null, 'B11 une présence de plus de 3 min ne dit plus rien de l’envoi');
  }

  // ══ C : LANCER ══
  {
    const f = monter({ src: BG_SRC() });
    const id = poser(f, cmd({ geste: 'favoris', site: 'vinted', compte: UID, args: { ids: ['n1', 'n2', 'n5'] }, confirme: true }));
    await tick(f); await attendre(30);
    const l = f.api.filter((x) => x.action === 'lancer');
    dit(l.length === 1 && JSON.stringify(l[0].donnees.selection) === '["n1"]', 'C1 une commande ⇒ UN lancement, seulement le cochable (n2, n5 « Déjà contacté » jamais envoyés)', f.api);
    dit(f.table[id].data.etat === 'fait', 'C2 l’issue écrite (fait)', f.table[id].data);
    const id2 = poser(f, cmd({ geste: 'favoris', site: 'vinted', compte: UID, args: { ids: ['n2', 'n5'] }, confirme: true }));
    f.api.length = 0; delete f.store.vrmDistSuivant;
    await tick(f); await attendre(30);
    dit(!f.api.some((x) => x.action === 'lancer') && f.table[id2].data.etat === 'refuse', 'C3 seulement des déjà contactés ⇒ rien n’est lancé, refusé', { api: f.api, d: f.table[id2].data.etat });
  }
  // ══ D : PAUSE ══
  {
    const f = monter({ src: BG_SRC(), favoris: ENVOI(), pauseVinted: true, suivant: Date.now() + 5 * 60000 });
    const id = poser(f, cmd({ geste: 'favorisPilote', site: 'vinted', compte: UID, args: { quoi: 'pause' } }));
    await tick(f); await attendre(2100);
    const file = f.store.vrmFile;
    dit(f.table[id].data.etat === 'fait' && file && (file.pause === 'oui' || file.pause === 'apres'), 'D1 SA pause posée (la même que la fenêtre), commande faite — pendant une pause de Vinted, malgré l’espacement', { etat: f.table[id].data.etat, pause: file && file.pause });
    dit(f.store.vrmPauseVinted && f.store.vrmPauseVinted.jusqua > Date.now() && f.j.vinted.length === 0, 'D2 la pause de Vinted RESTE, aucune requête à Vinted', f.j.vinted);
    const p = Object.values(f.presences).pop();
    dit(p && p.data && p.data.favoris && p.data.favoris.pause && p.data.favoris.uid === UID && p.data.favoris.vintedJusqua > Date.now(), 'D3 la présence publie l’envoi : SA pause et la pause de Vinted (VRM les montre en direct)', p && p.data && p.data.favoris);
    dit(Number(f.store.vrmDistSuivant) === Number(f.store.vrmDistSuivant) && f.api.length === 0, 'D4 un geste sur la file ne touche pas le serveur des favoris', f.api);
    const id2 = poser(f, cmd({ geste: 'favorisPilote', site: 'vinted', compte: UID, args: { quoi: 'pause' } }));
    await tick(f);
    dit(['fait'].includes(f.table[id2].data.etat) && (f.store.vrmFile.pause === 'oui' || f.store.vrmFile.pause === 'apres'), 'D5 une 2ᵉ pause ne change rien (déjà en pause)', f.table[id2].data);
  }
  // ══ E : REPRENDRE ══
  {
    const f = monter({ src: BG_SRC(), favoris: ENVOI(), captcha: true, pauseVinted: true });
    f.store.vrmFile = { v: 1, entrees: [], faites: [], pause: 'oui', pauseAt: Date.now() - 1000 };
    const id = poser(f, cmd({ geste: 'favorisPilote', site: 'vinted', compte: UID, args: { quoi: 'reprendre' } }));
    await tick(f); await attendre(30);
    dit(f.table[id].data.etat === 'fait' && !f.store.vrmFile.pause, 'E1 SA pause levée', { etat: f.table[id].data.etat, pause: f.store.vrmFile.pause });
    dit(f.store.vrmPauseVinted && f.store.vrmCaptcha && f.store.vrmCaptcha[UID], 'E2 la pause de Vinted et l’arrêt « vérification » restent (aucune garde levée)');
    const f2 = monter({ src: BG_SRC() });
    const id2 = poser(f2, cmd({ geste: 'favorisPilote', site: 'vinted', compte: UID, args: { quoi: 'pause' } }));
    await tick(f2);
    dit(f2.table[id2].data.etat === 'attente' && !(f2.store.vrmFile && f2.store.vrmFile.pause), 'E3 aucun envoi mené ici ⇒ la pause attend (l’ordinateur qui mène l’envoi la prendra), rien ne change', f2.table[id2].data);
  }
  // ══ F : TOUT ARRÊTER, puis une nouvelle sélection ══
  {
    const f = monter({ src: BG_SRC(), favoris: ENVOI() });
    f.store.vrmFile = { v: 1, entrees: [], faites: [], pause: 'oui', pauseAt: Date.now() - 1000 };
    const id = poser(f, cmd({ geste: 'favorisPilote', site: 'vinted', compte: UID, args: { quoi: 'arreter' } }));
    await tick(f); await attendre(30);
    const st = f.store.vrmFavorisCarte;
    dit(f.api.filter((x) => x.action === 'arreter').length === 1 && st && st.actif === false && st.fin && st.fin.raison === 'arret', 'F1 la file arrêtée chez VRM (une fois), l’envoi d’ici fini « arret »', { api: f.api, st: st && st.fin });
    dit(f.store.vrmToutArrete && f.store.vrmToutArrete.on === true && !f.store.vrmFile.pause && f.table[id].data.etat === 'fait', 'F2 « Tout arrêter » posé, aucune pause de file ne lui survit', { ta: f.store.vrmToutArrete, pause: f.store.vrmFile.pause });
    f.api.length = 0;
    const id2 = poser(f, cmd({ geste: 'favoris', site: 'vinted', compte: UID, args: { ids: ['n3'] }, confirme: true }));
    await tick(f); await attendre(30);
    dit(f.api.filter((x) => x.action === 'lancer').length === 1 && f.store.vrmToutArrete && f.store.vrmToutArrete.on === false && f.table[id2].data.etat === 'fait',
      'F3 puis UNE nouvelle sélection part tout de suite : l’arrêt levé par SON envoi, aucun « Reprendre »', { api: f.api, ta: f.store.vrmToutArrete, etat: f.table[id2].data.etat });
  }
  // ══ G : AUTRE COMPTE ══
  {
    const f = monter({ src: BG_SRC(), favoris: ENVOI() });
    const id = poser(f, cmd({ geste: 'favorisPilote', site: 'vinted', compte: UID2, args: { quoi: 'pause' } }));
    const id2 = poser(f, cmd({ geste: 'favorisPilote', site: 'vinted', compte: UID2, args: { quoi: 'arreter' } }));
    await tick(f); await tick(f); await attendre(30);
    dit(f.table[id].data.etat === 'attente' && f.table[id2].data.etat === 'attente' && !(f.store.vrmFile && f.store.vrmFile.pause) && f.store.vrmFavorisCarte.actif === true && f.api.length === 0 && !f.store.vrmToutArrete,
      'G1 commandes pour un AUTRE compte : pas prises, l’envoi de CE compte continue, rien n’est arrêté', { a: f.table[id].data.etat, b: f.table[id2].data.etat, api: f.api });
  }
  // ══ H : PAS CONNECTÉ ══
  {
    const f = monter({ src: BG_SRC(), session: false, favoris: ENVOI() });
    const id = poser(f, cmd({ geste: 'favorisPilote', site: 'vinted', compte: UID, args: { quoi: 'arreter' } }));
    await tick(f); await attendre(30);
    dit(f.table[id].data.etat === 'attente' && f.api.length === 0 && f.store.vrmFavorisCarte.actif === true && !f.store.vrmToutArrete, 'H1 extension sans session VRM : rien n’est lu ni fait', { etat: f.table[id].data.etat, api: f.api });
  }
  // ══ I : RELANCER ══
  {
    const f = monter({ src: BG_SRC() });
    poser(f, cmd({ geste: 'favoris', site: 'vinted', compte: UID, args: { ids: ['n4'] }, confirme: true }));
    await tick(f); await attendre(30);
    const l = f.api.filter((x) => x.action === 'lancer');
    dit(l.length === 1 && JSON.stringify(l[0].donnees.selection) === '["n4"]', 'I1 « Relancer » : le Pas parti à nouveau cochable part, par UNE commande', f.api);
  }
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {}
  console.log(`\n${ok} verts, ${ko} rouges.`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });

// La source du fond (mutée s'il le faut), écrite dans un fichier que faireFond lit.
function BG_SRC() {
  if (BG_SRC.f) return BG_SRC.f;
  const p = path.join(TMP, 'background.js'); fs.writeFileSync(p, source('bg', BG)); BG_SRC.f = p; return p;
}
