#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LA CAUSE VRAIE D'ABORD, ET UN PLAN B (2 janv. 2027)
//      node scripts/audit-cause-vraie.cjs [--src background.js] [--mutation=nom] [--prouve]
//  Julien : « l'extension disait de la merde : que Vinted avait changé la page alors que c'était juste moi qui avais coupé les favoris.
//  […] si une méthode marche pas, elle en teste plusieurs. » Le VRAI background.js tourne dans un vm (scripts/_fond-vm.cjs).
//   C  cinq gestes (favoris, republication, dépôt, réponse, baisse de prix) × chaque cause d'arrêt, posée au moment où une étape de la page
//      échoue ⇒ la bonne phrase (ou la bonne raison de la file), jamais « Vinted a changé », jamais un nom de code ;
//   E  les favoris éteints à CHAQUE étape de l'envoi ⇒ un arrêt voulu, aucune erreur, plus rien ne part ;
//   D  « un bouton manque » seulement au 2e essai séparé ; B  une voie échoue ⇒ la suivante réussit, UN seul effet ; un refus, un captcha,
//      un 403 ou une écriture sans réponse ⇒ aucune autre voie.
//  Données inventées.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), vm = require('vm');
const { faireFond } = require('./_fond-vm.cjs');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
let SRC = arg('--src') ? path.resolve(arg('--src')) : path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  // SON arrêt n'est plus regardé : l'étape rendue telle quelle.
  'sans-cause-arret': ["return avecCause(acc, tabId, etape, d, o, { depuis, essais: essai, garde: arr });", 'return o;'],
  'sans-favoris-eteints': ["|| (d && d.favori && await autoEteintEnVol(uidEtape).catch(() => false) ? { code: 'favoris-eteints' } : null);", ';'],
  'arret-dit-pause': ["r && r.arret ? 'autorisation_expiree' : 'pause_vinted'", "'pause_vinted'"],
  'voulu-dit-panne': ['if (avant && o.voulu === true) return', 'if (false) return'],
  'accuse-au-premier': ['if (n >= 2 && reg.pret', 'if (n >= 1 && reg.pret'],
  'article-pas-lu': ["  if (reg.vendu) return rend('article-vendu');\n", ''],
  'sans-recharge': ['if (await rechargerTravail(tabId, etape, d)) continue;', ''],
  'sans-autre-voie': ['return parPage(); }', 'return r; }'],
  'autre-voie-apres-refus': ['(!Number(r.status) || Number(r.status) >= 500)', 'true'],
};
if (process.argv.includes('--prouve')) {
  const noms = Object.keys(MUTATIONS); let rate = 0, i = 0;
  const un = () => new Promise((ok) => { const m = noms[i++]; if (!m) return ok(); cp.execFile(process.execPath, [__filename, '--mutation=' + m], { maxBuffer: 1e8 }, (e, out) => { const rouge = !!e && e.code === 1 && /❌ [CEDB]/.test(out); console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`); if (!rouge) rate++; un().then(ok); }); });
  Promise.all([un(), un()]).then(() => process.exit(rate ? 1 : 0));
} else {
const mut = (process.argv.find((x) => x.startsWith('--mutation=')) || '').slice(11);
if (mut) {
  const s = fs.readFileSync(SRC, 'utf8'), M = MUTATIONS[mut]; if (!M || !s.includes(M[0])) { console.log('mutation introuvable : ' + mut); process.exit(2); }
  SRC = path.join(os.tmpdir(), `bg-cause-${mut}-${process.pid}.js`); fs.writeFileSync(SRC, s.split(M[0]).join(M[1])); process.on('exit', () => { try { fs.unlinkSync(SRC); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; if (!mut) console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 420) : '')); } };
const UID = '111', JETON = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', UUID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' };
const iso = () => new Date().toISOString(), jpeg = (s) => 'data:image/jpeg;base64,' + Buffer.from('JPEG' + s).toString('base64');
const CATALOGUE = JSON.stringify({ catalogs: [{ id: 1, title: 'Hommes', catalogs: [{ id: 6, title: 'Chaussures', catalogs: [{ id: 1234, title: 'Baskets' }, { id: 1243, title: 'Bottes' }] }] }] });
const ITEM = { id: 9101, title: 'Basket test 42', description: 'Très bon état, boîte', price: '60.0', currency: 'EUR', catalog_id: 1234, brand_id: 53, brand: 'Nike', color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, assigned_photos: [{ id: 501 }] };
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_testAAAA0001/f800/1.jpeg'];

function monter(o = {}) {
  const conv = { id: 301, opposite_user: { id: 201, login: 'pseudo_banc' }, transaction: { id: 5001, item_id: 101 }, allow_reply: true, messages: [] };
  const lignes = { main: { capturedAt: iso(), vinted_annonce_numeros: { 101: { numero: '41', min: '40' }, 9101: { numero: '12' } } }, vinted_item_details: {}, vinted_catalogue: { corps: CATALOGUE }, panel_num_reserves: { attente: {}, items: {} },
    vrm_vinted_modele: { 9101: { corps: JSON.stringify({ item: ITEM }), uid: UID, at: iso() } }, coffre_111_9101: { id: '9101', uid: UID, title: ITEM.title, price: 60, desc: ITEM.description, photos: PHOTOS } };
  let n = 500; const posts = [];
  const f = faireFond({ src: SRC, connecte: UID, comptes: [ACC], lignes, ongletsVrais: true, cdn: () => ({ status: 200 }), store: { __commeBleamDefaut: true, vrmModifChemin: 'interface', ...(o.store || {}) },
    vinted: (e) => {
      if (o.vinted) { const x = o.vinted(e); if (x) return x; }
      if (e.methode !== 'GET' && !/attributes$/.test(e.chemin)) posts.push(e.methode + ' ' + e.chemin);
      if (/\/inbox-notifications\//.test(e.chemin)) return { status: 200, body: { notifications: [{ id: 'n-banc', entry_type: 20 }] } };
      if (/\/conversations$/.test(e.chemin) || /\/api\/v2\/conversations\/\d+$/.test(e.chemin)) return { status: 200, body: { conversation: conv, code: 0 } };
      if (/\/api\/v2\/transactions\/\d+$/.test(e.chemin)) return { status: 200, body: { transaction: { id: 5001, item_id: 101, item: { id: 101, price: { amount: '50.0', currency_code: 'EUR' } } } } };
      if (/\/(offers|replies|delete)$/.test(e.chemin)) return { status: 200, body: { code: 0 } };
      if (/item_upload\/attributes$/.test(e.chemin)) return { status: 200, body: { attributes: [{ code: 'size', configuration: { options: [{ id: 56, title: '42' }] } }, { code: 'condition', configuration: { options: [{ id: 2, title: 'Très bon état' }] } }] } };
      if (/item_upload\/colors$/.test(e.chemin)) return { status: 200, body: { colors: [{ id: 1, title: 'Noir' }, { id: 12, title: 'Blanc' }] } };
      if (/item_upload\/items\/9101$/.test(e.chemin) && e.methode === 'GET') return { status: 200, body: { item: { ...ITEM, price: { amount: '60.0', currency_code: 'EUR' }, photos: [{ id: 501 }] } } };
      if (/\/api\/v2\/photos$/.test(e.chemin)) return { status: 200, body: { id: ++n } };
      if (/item_upload\/drafts\/?$/.test(e.chemin)) return { status: 200, body: { draft: { id: 88001 } } };
      return { status: 404, body: {} };
    } });
  f.posts = posts; f.accuses = [];
  const fetchFond = f.ctx.fetch;
  f.ctx.fetch = async (url, x = {}) => {
    if (String(url).startsWith('https://vrm.center/api/compte')) {
      const c = JSON.parse(x.body || '{}'); if (c.action === 'terminer') f.accuses.push(c);
      const j = c.action === 'consommer' ? { ok: true, uid: UID, suivi: 's', travail: { notificationId: 'n-banc', itemId: '101', recipientId: '201', initiator: 'native-fixture', aimes: 1, message: 'Bonjour {username} !', offre: { mode: 'pct', valeur: 10, arrondi: false } } } : { ok: true, autorise: true, uid: UID };
      return { ok: true, status: 200, json: async () => j };
    }
    return fetchFond(url, x);
  };
  f.ctx.notifierApp = async () => {}; f.ctx.__vrmPausesVues = [];
  f.regard = { pret: true, n: 40, ligne: true };
  f.ctx.regarderPage = async () => f.regard;   // ce que la page montre : l'audit le règle (le juge, lui, est le vrai)
  return f;
}
const prendre = (p) => Promise.resolve().then(p).catch((e) => ({ erreur: String(e && e.stack || e) }));
const GESTES = {
  favoris: { etape: 'message', jouer: (f) => { vm.runInContext(`_autoEnVol='${UID}';_autoEnVolDebut=Date.now();`, f.ctx); return prendre(() => f.ctx.executerMessageFavori(UID, ACC, { jeton: JETON })); } },
  republication: { etape: 'supprimer', jouer: (f) => prendre(() => f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: UID, id: '9101', num: '12', prix: 54, titre: 'Basket test 42', confirme: true, methode: 'formulaire' })) },
  'depot': { etape: 'photos', jouer: (f) => prendre(() => f.ctx.creerVintedFiche({ cmd: 'creerVintedFiche', uid: UID, confirme: true, reponses: { catalog_id: '1234' }, fiche: { id: 'nab12', numero: '77', titre: 'Nike test', description: 'Très bon état', prix: 65, marque: 'Nike', taille: '42', etat: 'Très bon état', couleur: 'Noir', photos: [jpeg('1')] } })) },
  reponse: { etape: 'message', jouer: (f) => prendre(() => f.ctx.gesteAppParInterface(ACC, UID, 'POST', '/api/v2/conversations/301/replies', { body: { reply: { body: 'Bonjour' } } })) },
  prix: { etape: 'prix', jouer: (f) => prendre(() => f.ctx.baisserPrixVinted({ cmd: 'baisserPrixVinted', uid: UID, id: '9101', prix: 54, prixAvant: 60, confirme: true })) },
};
// L'étape `etape` échoue (rien n'est parti) ; `poser` joue la cause à ce moment-là. `fois` : combien d'échecs avant que la page réponde.
function casser(f, etape, poser, rep = { ok: false, code: 'selecteur', manque: 'message-envoyer' }, fois = Infinity) {
  const vrai = f.ctx.etapeFormulaireBrute; f.casses = 0;
  f.ctx.etapeFormulaireBrute = async (acc, tab, e, d) => { if (e !== etape || f.casses >= fois) return vrai(acc, tab, e, d); f.casses++; if (f.casses === 1) { f.avant = f.posts.length; if (poser) await poser(f, tab); } return { ...rep }; };
}
const tt = Date.now;
const SANS_DEPOT = ['favoris', 'republication', 'reponse', 'prix'];   // un article qui n'existe pas encore n'est ni vendu ni réservé
const CAUSES = {
  'tout arrêté': { poser: (f) => { f.store.vrmToutArrete = { on: true, at: tt() }; }, re: /arrêté par toi|Tout arrêter/i, fav: ['autorisation_expiree', 'tout_arrete'] },
  'favoris éteints': { pour: ['favoris'], poser: (f) => { f.store.vrmFavEteint = { [UID]: tt() }; }, fav: ['autorisation_expiree', 'tout_arrete'] },   // « tout_arrete » : l'offre était déjà partie
  '« Arrêter » du dépôt': { pour: ['depot'], poser: (f) => { f.ctx.depotArreteParLui = async () => true; }, re: /arrêté par toi/i },
  'onglet fermé': { poser: (f) => { f.ctx.chrome.tabs.get = async () => { throw new Error('No tab'); }; }, rep: { ok: false, code: 'script' }, re: /onglet/i, fav: ['onglet_vinted'] },
  'onglet rechargé': { rep: { ok: false, code: 'script' }, re: /onglet|recharg/i, fav: ['onglet_vinted'] },
  'page en chargement': { poser: (f) => { f.regard = { pret: false }; }, re: /se charger/i, fav: ['onglet_vinted'] },
  'autre compte': { poser: (f) => { f.ctx.compteConnecte = async () => '222'; }, re: /compte/i, fav: ['compte_vinted_different'] },
  'session expirée': { poser: (f) => { f.ctx.compteConnecte = async () => null; f.regard = { pret: true, n: 9, ligne: true, connexion: true }; }, re: /session|connect/i, fav: ['compte_vinted_absent', 'session_extension'] },
  captcha: { poser: (f) => { f.store.vrmCaptcha = { [UID]: { depuis: tt(), quoi: 'captcha' } }; }, re: /vérif|robot/i, fav: ['vinted_robot'] },
  '403 / 429': { poser: (f) => { f.store.vrmPauseVinted = { jusqua: tt() + 600000, depuis: tt(), status: 429 }; }, re: /pause|ralentir|attend/i, fav: ['pause_vinted'] },
  'réseau coupé': { poser: (f) => { f.regard = { pret: true, n: 40, ligne: false }; }, re: /connexion internet/i, fav: ['onglet_vinted'] },
  'article vendu': { pour: SANS_DEPOT, poser: (f) => { f.regard = { pret: true, n: 40, ligne: true, vendu: true }; }, re: /vendu/i, fav: ['article_vendu'] },
  'article réservé': { pour: SANS_DEPOT, poser: (f) => { f.regard = { pret: true, n: 40, ligne: true, reserve: true }; }, re: /réservé/i, fav: ['annonce_indisponible'] },
  'article supprimé': { pour: SANS_DEPOT, poser: (f) => { f.regard = { pret: true, n: 40, ligne: true, retire: true }; }, re: /plus sur Vinted/i, fav: ['annonce_indisponible'] },
  'acheteur parti': { pour: ['favoris', 'reponse'], poser: (f) => { f.regard = { pret: true, n: 40, ligne: true, acheteur: true }; }, re: /acheteur/i, fav: ['conversation_refusee'] },
  'pas su': { re: /pas pu finir/i, fav: ['element_introuvable'] },
};
const MENT = /Vinted (?:a|vient de) chang|chang\w* (?:sa|la|une) page|message-envoyer|élément «/i;
const dits = (r) => { const t = []; const v = (x, k) => { if (typeof x === 'string') { if (/^(raison|error|texte|message|dit)$/.test(k)) t.push(x); } else if (x && typeof x === 'object') for (const c of Object.keys(x)) v(x[c], Array.isArray(x) ? k : c); }; v(r, ''); return t.join(' ¦ '); };

(async () => {
  // ── témoins : chaque geste aboutit quand rien ne casse, et passe bien par l'étape cassée plus bas
  for (const [g, G] of Object.entries(GESTES)) { const f = monter(); let vu = 0; casser(f, '-'); const v0 = f.ctx.etapeFormulaireBrute; f.ctx.etapeFormulaireBrute = (a, t, e, d) => { if (e === G.etape) vu++; return v0(a, t, e, d); }; const r = await G.jouer(f); dit(vu > 0 && f.posts.length > 0 && !r.erreur, `C0 témoin ${g} : l'étape « ${G.etape} » est jouée, le geste part`, { vu, posts: f.posts, r }); }
  // ── C
  for (const [nom, C] of Object.entries(CAUSES)) for (const [g, G] of Object.entries(GESTES)) {
    if (C.pour && !C.pour.includes(g)) continue;
    const f = monter(); casser(f, G.etape, C.poser, C.rep); const r = await G.jouer(f), txt = dits(r) || String(f.ctx.raisonSansPage(r)), journal = JSON.stringify(f.store);
    const bon = g === 'favoris' ? C.fav.includes(String(r && r.json && r.json.raison)) : C.re.test(txt);
    dit(f.casses > 0 && bon && !MENT.test(txt) && !/Vinted a chang/i.test(journal) && f.posts.length === f.avant, `C ${nom} · ${g}`, { casses: f.casses, apres: f.posts.slice(f.avant), txt, raison: r && r.json, code: r && r.code, r: txt ? undefined : r });
  }
  // ── E : éteindre les favoris à chaque étape de l'envoi
  { const f0 = monter(); casser(f0, '-'); const etapes = [], v0 = f0.ctx.etapeFormulaireBrute; f0.ctx.etapeFormulaireBrute = (a, t, e, d) => { if (!etapes.includes(e)) etapes.push(e); return v0(a, t, e, d); }; await GESTES.favoris.jouer(f0);
    dit(etapes.length >= 3, 'E0 témoin : les étapes de l’envoi', etapes);
    for (const e of etapes) { const f = monter(); casser(f, e, CAUSES['favoris éteints'].poser); const r = await GESTES.favoris.jouer(f), j = (r && r.json) || {};
      dit(['autorisation_expiree', 'tout_arrete'].includes(j.raison) && !/element/.test(String(j.cause || '')) && f.posts.length === f.avant && !MENT.test(JSON.stringify([r, f.store])), `E favoris éteints pendant « ${e} » ⇒ arrêt voulu, plus rien ne part`, { j, apres: f.posts.slice(f.avant) }); } }
  // ── D : « un bouton manque » seulement prouvé
  { const f = monter(); casser(f, 'message'); const r1 = await GESTES.reponse.jouer(f); const m = f.store.vrmManquesPage || {}; for (const k of Object.keys(m)) m[k] = m[k].map((t) => t - 60000);
    const r2 = await GESTES.reponse.jouer(f), t1 = dits(r1), t2 = dits(r2);
    dit(/pas pu finir/.test(t1) && /Un bouton manque/.test(t2) && !MENT.test(t1 + t2), 'D « un bouton manque » au 2e essai séparé seulement, sans nom de code', { t1, t2 });
    const g = monter(); casser(g, 'message'); g.regard = { pret: true, n: 2, ligne: true }; g.store.vrmManquesPage = JSON.parse(JSON.stringify(m)); const r3 = await GESTES.reponse.jouer(g);
    dit(!/bouton manque/.test(dits(r3)), 'D une page presque vide n’est jamais une preuve', dits(r3)); }
  // ── B : plan B
  const interf = (f, geste = 'message', d = {}) => prendre(() => f.ctx.interfaceVinted(ACC, geste, { conv: '301', route: UUID, texte: 'Bonjour', ...d }));
  const messages = (f) => f.j.vinted.filter((v) => v.methode === 'POST' && /\/replies$/.test(v.chemin));
  for (const [nom, statut, veut] of [['la lecture sans réponse (500)', 500, 1], ['la lecture refusée (404)', 404, 0], ['un 403', 403, 0]]) {
    const f = monter({ vinted: (e) => (e.methode === 'GET' && /conversations\//.test(e.chemin) ? { status: statut, body: {} } : null) }); const r = await interf(f);
    dit(messages(f).length === veut && (veut ? r.ok === true : r.ok !== true), `B requête → boutons de la page : ${nom} ⇒ ${veut} message`, { n: messages(f).length, r }); }
  { const f = monter({ store: { vrmOngletTravail: { tabId: 7, at: Date.now() } } }); casser(f, 'message', null, undefined, 3); const r = await GESTES.reponse.jouer(f);
    dit(r && r.ok === true && f.casses === 3 && messages(f).length === 1 && (f.j.recharges || []).length === 1, 'B trois échecs ⇒ l’onglet de travail rechargé une fois, l’étape réussit, UN message', { r, casses: f.casses, n: messages(f).length, re: f.j.recharges }); }
  for (const [nom, rep] of [['captcha', { ok: false, code: 'captcha' }], ['envoyé, sans réponse', { ok: false, code: 'sans-reponse', parti: true }]]) {
    const f = monter({ store: { vrmOngletTravail: { tabId: 7, at: Date.now() } } }); casser(f, 'message', null, rep); const r = await GESTES.reponse.jouer(f);
    dit(f.casses === 1 && !messages(f).length && !(f.j.recharges || []).length && r.ok !== true, `B ${nom} ⇒ aucun autre essai, aucun rechargement`, { casses: f.casses, r }); }
  console.log(`${ko ? '❌' : '✅'} audit-cause-vraie : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
}
