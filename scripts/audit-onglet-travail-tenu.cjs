#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  L'ONGLET DE TRAVAIL TENU (ext. 5.559.0 — `travailtenu` ; écrit le 1er déc. pour la 5.479.0, PR #1596, jamais fusionnée ;
//  refait sur main le 5 déc.)
//
//  Julien, 1er déc. 14:41, compte vendeurx_f, panneau → Messages aux favoris, 1 favori « avec offre » : « Envoi arrêté : l'onglet
//  de travail de VRM a été fermé », « 0 sur 1 envoyés · 1 annulé » — il n'avait rien fermé. « Corrige, elle ne marche pas. »
//  Avant : toute disparition du n° de l'onglet de travail (vue par `tabs.onRemoved`) pendant une série valait « fermé par lui »
//  ⇒ arrêt ; déchargé (économiseur de mémoire de Chrome), parti ailleurs ou renuméroté (`tabs.onReplaced`), il était abandonné
//  pour un DEUXIÈME onglet de travail épinglé (l'ancien restait là, la file gardait l'ancien n°).
//  On EXÉCUTE le VRAI background.js (scripts/_fond-vm.cjs, `ongletsVrais` : un onglet fermé ou déchargé refuse l'injection,
//  comme Chrome) devant la fausse page vinted.fr ; un favori AVEC offre est envoyé de bout en bout et l'onglet est dérangé
//  au milieu (après la lecture de la conversation, au geste suivant) :
//   T1  déchargé par Chrome ⇒ rechargé (le MÊME onglet), l'envoi se termine, une offre et un message, une fois ; l'onglet
//       est tenu (`autoDiscardable: false`) pendant qu'il travaille ;
//   T2  parti ailleurs (hors Vinted) ⇒ ramené sur Vinted, aucun deuxième onglet, envoyé une fois ;
//   T3  renuméroté par Chrome (`onReplaced`) ⇒ suivi, envoyé une fois, jamais « fermé » ;
//   T4  remplacé par VRM lui-même ⇒ jamais compté comme fermé, envoyé une fois ;
//   T5  disparu PENDANT un geste de VRM ⇒ rouvert UNE fois, la suite repart de l'étape atteinte, envoyé une fois ;
//       disparu une 2ᵉ fois dans la série ⇒ arrêt (jamais une boucle d'onglets) ;
//   T6  fermé par LUI, hors des gestes de VRM ⇒ rien ne part, la file s'arrête (« travail_ferme »), et le panneau dit
//       « Reprendre » (un seul bouton) ; aucune écriture deux fois.
//  Depuis la 5.549 (5 déc., « comme Vintex ») les favoris partent par les REQUÊTES de la page (chemin par défaut) ; « Lancer »
//  ouvre toujours l'onglet de travail et la file s'arrête toujours s'il est « fermé ». T0–T6 jugent le chemin par les clics
//  (réserve, `vrmFavorisChemin = 'interface'`, celui qui travaille DANS l'onglet) ; R1–R4 le chemin par défaut :
//   R1  renuméroté par Chrome après « Lancer » ⇒ suivi : le même onglet sert, aucun deuxième, la file continue ;
//   R2  remplacé par VRM lui-même ⇒ la file continue (jamais « travail_ferme ») ;
//   R3  déchargé par Chrome ⇒ rechargé, le MÊME onglet ;
//   R4  tenu (`autoDiscardable: false`) pendant la série, rendu à Chrome à la fin ; fermé par LUI ⇒ la file s'arrête.
//  5.568 (Julien, 7 déc. : « ça ouvre des onglets alors qu'il y en a déjà de disponibles ») : « Lancer » ADOPTE son onglet
//  vinted.fr déjà ouvert (ici le n° 7, le seul) au lieu d'en ouvrir un épinglé : « aucun deuxième onglet » se lit désormais
//  « aucun onglet créé » (T0–T4, T6, R1, R3) ; T5 rouvre UN onglet (le sien a disparu pendant un geste) ; remplacé par VRM
//  (T4, R2), son onglet à lui n'est jamais fermé par VRM. Tout le reste (rechargé, ramené, suivi, rouvert une fois, arrêt
//  dit quand il le ferme) vaut pour l'onglet adopté.
//  `--racine <arbre>` juge un autre arbre (le code d'avant : rouge) ; `--prouve` joue chaque mutation (chacune rouge).
//  Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const ICI = path.join(__dirname, '..');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
let RACINE = arg('--racine') ? path.resolve(arg('--racine')) : ICI;
const EXT = 'vinted-sync-extension';
const MUTATIONS = {
  // Déchargé : plus rechargé (l'ancien comportement : un deuxième onglet).
  'sans-recharge': [`${EXT}/background.js`, "{ try { await chrome.tabs.reload(t.id); noterDiag('travail_recharge'); } catch (_) {} t = await attendreOnglet(t.id, null, 30000); }", '{ t = null; }'],
  // Jamais tenu contre l'économiseur de mémoire.
  'sans-tenir': [`${EXT}/background.js`, "  try { await chrome.tabs.update(tabId, { autoDiscardable: !tenir }); } catch (_) {}", ''],
  // 5.568 : son SEUL onglet Vinted (le travail) disparu : « aucun onglet » au lieu de « rouvert une fois » / « fermé, c'est dit ».
  'seul-onglet-muet': [`${EXT}/background.js`, "!t && (Number(mem.perduAt) > 0 || Number(mem.fermeAt) > 0)) pg = { sansPage: true };", "false) pg = { sansPage: true };"],
  // 5.568 : on rouvre un onglet épinglé au lieu d'adopter le sien.
  'sans-adoption': [`${EXT}/background.js`, "  { const ad = await adopterOngletTravail(acc, uid, opts); if (ad) return ad; }", ''],
  // Parti ailleurs : plus ramené.
  'sans-ramener': [`${EXT}/background.js`, "      if (t && !ongletDuDomaine(t, domaine)) { const ok = await naviguerTravail(", "      if (false) { const ok = await naviguerTravail("],
  // Le n° qui change n'est plus suivi.
  'sans-renumero': [`${EXT}/background.js`, "(m && m.tabId === retire ? { ...m, tabId: ajoute,", "(false ? { ...m, tabId: ajoute,"],
  // Disparu pendant un geste : compté comme fermé par lui.
  'pendant-ferme': [`${EXT}/background.js`, "  return pendant ? { ...m, perduAt: Date.now() } : { ...m, fermeAt: Date.now() };", "  return { ...m, fermeAt: Date.now() };"],
  // Le geste n'est plus refait après la perte de l'onglet.
  'sans-reprise': [`${EXT}/background.js`, "      if (essai >= 1 || !sur || tabUtilise == null || !(await ongletTravailBouge(tabUtilise, t0))) break;", "      break;"],
  // Rouvert sans limite (une 2ᵉ perte ne s'arrête plus).
  'sans-limite': [`${EXT}/background.js`, "        if (Number(mem.rouvertAt) > 0 && Number(mem.rouvertAt) >= Number(mem.serie || 0)) {", "        if (false) {"],
  // Fermé par lui : plus arrêté.
  'ferme-ignore': [`${EXT}/background.js`, "      if (serieEnCours && Number(mem.fermeAt) > 0 && !mem.fermeDit)", "      if (false)"],
  // La série finie, l'onglet n'est plus rendu à l'économiseur de mémoire de Chrome.
  'sans-rendre': [`${EXT}/background.js`, "  if (st && !st.actif && st.fin) { try { await rendreOngletTravail(); } catch (_) {} }", ''],
  // Le panneau ne dit plus « Reprendre ».
  'sans-reprendre': [`${EXT}/vrm-badge.js`, "r === 'travail_ferme' ? TU('c_reprendre') : ", ''],
};
const argMut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', timeout: 600000 });
    const rouge = r.status === 1 && /❌ [TR]\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge (' + [...new Set((r.stdout || '').match(/❌ [TR]\d+/g) || [])].join(' ') + ')' : 'PAS rouge'}`);
    if (!rouge) { rate++; console.log(String(r.stdout || '').slice(-1200)); }
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue : ' + argMut); process.exit(2); }
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'tenu-mut-'));
  fs.cpSync(path.join(RACINE, EXT), path.join(dest, EXT), { recursive: true });
  const f = path.join(dest, M[0]); const s = fs.readFileSync(f, 'utf8');
  if (s.split(M[1]).length !== 2) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  fs.writeFileSync(f, s.replace(M[1], M[2]));
  RACINE = dest;
  process.on('exit', () => { try { fs.rmSync(dest, { recursive: true, force: true }); } catch (_) {} });
}
const BG = path.join(RACINE, EXT, 'background.js');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 700) : '')); } };

const UID = '111', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' };
// Un favori AVEC offre (le cas de Julien), ancienne messagerie : la conversation lue par la page, l'offre, puis le message.
function monter(o = {}) {
  const item = '101', qui = '201';
  const conv = { id: 301, opposite_user: { id: Number(qui), login: 'pseudo_banc' }, transaction: { id: 5001, item_id: Number(item) }, allow_reply: true, messages: [] };
  const lignes = { main: { vinted_annonce_numeros: { [item]: { numero: '41', min: '40' } } } };
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], lignes, ongletsVrais: true, ...(o.onglets ? { onglets: o.onglets } : {}), store: Object.assign({ __commeBleamDefaut: true, vrmFavorisChemin: 'interface' }, o.store || {}),
    vinted: (e) => {
      if (e.methode === 'POST' && /\/api\/v2\/conversations$/.test(e.chemin)) return { status: 200, body: { conversation: conv, code: 0 } };
      if (e.methode === 'GET' && /\/api\/v2\/conversations\/\d+$/.test(e.chemin)) return { status: 200, body: { conversation: conv } };
      if (e.methode === 'GET' && /\/api\/v2\/transactions\/\d+$/.test(e.chemin)) return { status: 200, body: { transaction: { id: 5001, item_id: Number(item), buyer_id: Number(qui), item: { id: Number(item), price: { amount: '50.0', currency_code: 'EUR' } } } } };
      if (e.methode === 'POST' && /\/offers$/.test(e.chemin)) return { status: 200, body: { code: 0 } };
      if (e.methode === 'POST' && /\/replies$/.test(e.chemin)) return { status: 200, body: { code: 0 } };
      return { status: 404, body: {} };
    } });
  const fetchFond = f.ctx.fetch;
  f.ctx.fetch = async (url, op = {}) => {
    if (String(url).startsWith('https://vrm.center/api/compte')) {
      const c = JSON.parse(op.body || '{}');
      const j = c.action === 'consommer' ? { ok: true, uid: UID, suivi: 's', travail: { notificationId: 'n-' + item, itemId: item, recipientId: qui, initiator: 'native-fixture', aimes: 1, message: 'Bonjour {username} !', offre: { mode: 'pct', valeur: 10, arrondi: false } } } : { ok: true, autorise: true, uid: UID };
      return { ok: true, status: 200, json: async () => j };
    }
    return fetchFond(url, op);
  };
  f.ctx.notifierApp = async () => {};
  f.ctx.__vrmPausesVues = [];
  f.ctx.__vrmPage = {};
  // Le DÉRANGEMENT : joué une fois, à l'injection qui suit l'étape `apres` (au milieu de l'envoi, dans un geste de VRM).
  if (o.deranger) {
    const exec0 = f.ctx.chrome.scripting.executeScript; let fait = false;
    f.ctx.chrome.scripting.executeScript = async (x) => {
      const vues = (f.j.etapesPage || []).map((e) => e.etape);
      if (!fait && Array.isArray(x && x.files) && vues.includes(o.apres || 'lireConversation')) { fait = true; f.derange = await o.deranger(f, travailId(f)); }
      return exec0(x);
    };
  }
  return f;
}
const travailId = (f) => (f.store.vrmOngletTravail || {}).tabId;
const travailCrees = (f) => (f.j.ongletsOptions || []).filter((o) => o && o.pinned === true).length;
const jouer = (f) => f.ctx.executerMessageFavori(UID, ACC, { jeton: 'cccccccc-cccc-4ccc-8ccc-000000000001' }).catch((e) => ({ erreur: String(e && e.stack || e) }));
const ecrit = (f, re) => f.j.vinted.filter((v) => v.methode !== 'GET' && re.test(v.chemin));
const uneFois = (f) => ecrit(f, /\/offers$/).length === 1 && ecrit(f, /\/replies$/).length === 1;
const court = (f, r) => JSON.stringify({ r: r && (r.json || r.erreur), o: ecrit(f, /\/offers$/).length, m: ecrit(f, /\/replies$/).length, crees: travailCrees(f), fermes: f.j.fermes || [], recharges: f.j.recharges || [], memo: f.store.vrmOngletTravail, etapes: (f.j.etapesPage || []).map((e) => e.etape), diags: f.j.diags.filter((d) => /travail|reprise|interface_/.test(d)) }).slice(0, 900);
// Avant l'envoi : la série commence (« Lancer » ouvre l'onglet de travail, comme `travailDabord`).
async function commencer(f) { await f.ctx.ongletTravailVinted(ACC, UID, { serie: false }); return travailId(f); }

(async () => {
  console.log('\nT0. Sans dérangement : envoyé une fois, l’onglet tenu');
  { const f = monter(); await commencer(f); const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'envoye' && uneFois(f) && travailCrees(f) === 0 && travailId(f) === 7 && f.store.vrmOngletTravail.adopte === true, 'T0 envoyé : une offre, un message, SON onglet adopté, aucun onglet ouvert', court(f, r)); }

  console.log('\nT1. Déchargé par Chrome au milieu de l’envoi');
  { const f = monter({ deranger: async (f2, id) => { await f2.ctx.chrome.tabs.discard(id); return id; } });
    const id0 = await commencer(f); const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'envoye' && uneFois(f), 'T1 l’envoi se termine : une offre et un message, une fois', court(f, r));
    dit(travailCrees(f) === 0 && travailId(f) === id0 && (f.j.recharges || []).includes(id0), 'T1 le MÊME onglet est rechargé (aucun onglet ouvert)', court(f, r));
    dit((f.j.tenus || []).some(([id, a]) => id === id0 && a === false), 'T1 l’onglet de travail est tenu contre l’économiseur de mémoire (`autoDiscardable: false`)', JSON.stringify(f.j.tenus || [])); }

  console.log('\nT2. Parti ailleurs (hors Vinted) au milieu de l’envoi');
  { const f = monter({ deranger: async (f2, id) => { const t = (await f2.ctx.chrome.tabs.query({})).find((x) => x.id === id); if (t) t.url = 'https://www.google.com/'; return id; } });
    const id0 = await commencer(f); const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'envoye' && uneFois(f), 'T2 l’envoi se termine, une fois', court(f, r));
    dit(travailCrees(f) === 0 && travailId(f) === id0 && f.j.diags.includes('travail_ramene'), 'T2 ramené sur Vinted : aucun onglet ouvert', court(f, r)); }

  console.log('\nT3. Renuméroté par Chrome (`onReplaced`) au milieu de l’envoi');
  { const f = monter({ deranger: async (f2, id) => { f2.j.renumeroter(id, 555); return 555; } });
    await commencer(f); const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'envoye' && uneFois(f), 'T3 l’envoi se termine, une fois', court(f, r));
    dit(travailCrees(f) === 0 && travailId(f) === 555 && (f.store.vrmOngletTravail.anciens || []).includes(7) && !(Number((f.store.vrmOngletTravail || {}).fermeAt) > 0), 'T3 le nouveau n° est suivi, jamais « fermé », aucun onglet ouvert', court(f, r)); }

  console.log('\nT4. Remplacé par VRM lui-même au milieu de l’envoi');
  { const f = monter({ deranger: async (f2, id) => { if (typeof f2.ctx.remplacerOngletTravail === 'function') await f2.ctx.remplacerOngletTravail(ACC, UID, {}); else await f2.ctx.chrome.tabs.remove(id); return id; } });
    const id0 = await commencer(f); const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'envoye' && uneFois(f), 'T4 l’envoi se termine, une fois', court(f, r));
    dit(!(f.j.fermes || []).includes(id0) && !(Number((f.store.vrmOngletTravail || {}).fermeAt) > 0) && travailId(f) === id0 && travailCrees(f) === 0, 'T4 remplacé par VRM : jamais « fermé par lui », SON onglet n’est jamais fermé par VRM, aucun onglet ouvert (29 déc.)', court(f, r)); }

  console.log('\nT5. Disparu PENDANT un geste de VRM');
  { const f = monter({ deranger: async (f2, id) => { await f2.ctx.chrome.tabs.remove(id); return id; } });
    const id0 = await commencer(f); const r = await jouer(f);
    // ⚠️ 29 déc. (<onglet-de-lui>, Julien : « ça m'a ouvert sur un onglet », « ça réouvre en boucle des pages Vinted ») : VRM n'OUVRE plus aucun onglet de travail (`ouvrirOngletTravail` sans `creer` ⇒ refus `onglet`) — remplace « rouvert une fois » : son onglet disparu pendant un geste ⇒ l'envoi s'arrête, dit
    //   (refus `onglet_vinted`), aucun onglet ouvert, rien d'écrit deux fois.
    dit(r && r.json && r.json.resultat === 'refuse' && r.json.raison === 'onglet_vinted' && ecrit(f, /\/replies$/).length === 0 && ecrit(f, /\/offers$/).length <= 1, 'T5 disparu pendant un geste : l’envoi s’arrête et le dit (« onglet »), rien deux fois', court(f, r));
    dit(travailCrees(f) === 0 && !f.j.diags.includes('travail_rouvert') && f.j.diags.includes('travail_pas_ouvert'), 'T5 aucun onglet rouvert par VRM (le dit au diagnostic)', court(f, r)); }
  { // une 2ᵉ perte dans la même série ⇒ arrêt, rien de plus
    let n = 0;
    const f = monter({ deranger: async (f2, id) => { await f2.ctx.chrome.tabs.remove(id); return id; } });
    await commencer(f);
    const exec1 = f.ctx.chrome.scripting.executeScript;
    f.ctx.chrome.scripting.executeScript = async (x) => { if (Array.isArray(x && x.files) && f.j.diags.includes('travail_rouvert') && f.j.diags.includes('interface_offre_ok') && n === 0) { n++; try { await f.ctx.chrome.tabs.remove(travailId(f)); } catch (_) {} } return exec1(x); };
    const r = await jouer(f);
    dit(r && r.json && r.json.resultat !== 'envoye' && ecrit(f, /\/replies$/).length === 0 && ecrit(f, /\/offers$/).length <= 1 && travailCrees(f) === 0, 'T5 disparu (et rien rouvert) ⇒ arrêt, aucun onglet ouvert, rien deux fois', court(f, r)); }

  console.log('\nT6. Fermé par LUI, hors des gestes de VRM');
  { const f = monter(); const id0 = await commencer(f);
    await new Promise((ok2) => setTimeout(ok2, 5));
    await f.j.fermerParLui(id0);
    for (let k = 0; k < 200 && !(Number((f.store.vrmOngletTravail || {}).fermeAt) > 0); k++) await new Promise((ok2) => setTimeout(ok2, 5));
    const r = await jouer(f);
    dit(r && r.json && r.json.resultat !== 'envoye' && ecrit(f, /./).length === 0 && travailCrees(f) === 0, 'T6 rien ne part, aucun onglet rouvert en douce', court(f, r)); }
  { // la file de la carte s'arrête et le dit
    const f = monter(); const id0 = await commencer(f);
    f.store.vrmFavorisCarte = { v: 1, uid: UID, dom: 'www.vinted.fr', actif: true, debut: Date.now() - 1000, total: 1, sel: ['n-101'], jobs: [['n-101', 'attente', '', 1]], travail: id0 };
    await f.j.fermerParLui(id0);
    for (let k = 0; k < 200 && !(Number((f.store.vrmOngletTravail || {}).fermeAt) > 0); k++) await new Promise((ok2) => setTimeout(ok2, 5));
    await f.ctx.tickFavorisCarte();
    const st = f.store.vrmFavorisCarte || {};
    dit(st.actif === false && st.fin && st.fin.raison === 'travail_ferme' && ecrit(f, /./).length === 0, 'T6 la file de la carte s’arrête (« travail_ferme »), rien ne part', JSON.stringify({ actif: st.actif, fin: st.fin })); }
  { // 5.568 : deux onglets vinted.fr à lui ; l'adopté (celui qu'il ne regarde pas) fermé par LUI ⇒ arrêt dit, l'autre n'est pas pris en douce
    const f = monter({ onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete', active: true, index: 0 }, { id: 9, url: 'https://www.vinted.fr/catalog', status: 'complete', active: false, index: 1 }] });
    const id0 = await commencer(f);
    await new Promise((ok2) => setTimeout(ok2, 5));
    await f.j.fermerParLui(id0);
    for (let k = 0; k < 200 && !(Number((f.store.vrmOngletTravail || {}).fermeAt) > 0); k++) await new Promise((ok2) => setTimeout(ok2, 5));
    const r = await jouer(f);
    dit(id0 === 9 && r && r.json && r.json.resultat !== 'envoye' && ecrit(f, /./).length === 0 && travailCrees(f) === 0 && f.j.diags.includes('travail_ferme'), 'T6 deux onglets à lui : l’adopté fermé par lui ⇒ arrêt dit (« travail_ferme »), rien ne part, l’autre jamais pris en douce', court(f, r)); }
  { const b = fs.readFileSync(path.join(RACINE, EXT, 'vrm-badge.js'), 'utf8'), u = fs.readFileSync(path.join(RACINE, EXT, 'vrm-ui.js'), 'utf8');
    const ligne = (/\n {4}f6_fin_travail: \{ fr: '([^']*)'/.exec(u) || [])[1] || '';
    dit(/r === 'travail_ferme' \? TU\('c_reprendre'\)/.test(b) && /Tu as fermé/.test(ligne), 'T6 le panneau dit une ligne calme et « Reprendre »', ligne); }

  // ── Le chemin par DÉFAUT (5.549, requêtes de la page) : l'onglet de travail ouvert par « Lancer », la file de la carte ──
  const DEF = { vrmFavorisChemin: 'requetes' };
  const carte = (f, id0) => { f.store.vrmFavorisCarte = { v: 1, uid: UID, dom: 'www.vinted.fr', actif: true, debut: Date.now() - 1000, total: 1, sel: ['n-101'], jobs: [['n-101', 'attente', '', 1]], travail: id0 }; };
  const arreteFerme = (f) => { const st = f.store.vrmFavorisCarte || {}; return st.actif === false && !!st.fin && st.fin.raison === 'travail_ferme'; };
  const etatCarte = (f) => JSON.stringify({ st: (({ actif, fin, attente }) => ({ actif, fin, attente }))(f.store.vrmFavorisCarte || {}), memo: f.store.vrmOngletTravail, crees: travailCrees(f), fermes: f.j.fermes || [], recharges: f.j.recharges || [], diags: f.j.diags.filter((d) => /travail/.test(d)) }).slice(0, 700);
  const tick = async (f) => { try { await f.ctx.tickFavorisCarte(); } catch (e) { f.erreurTick = String(e && e.stack || e); } };

  console.log('\nR1. Chemin par défaut : renuméroté par Chrome après « Lancer »');
  { const f = monter({ store: DEF }); const id0 = await commencer(f); carte(f, id0);
    f.j.renumeroter(id0, 555); await new Promise((ok2) => setTimeout(ok2, 20));
    const ot = await f.ctx.ongletTravailVinted(ACC, UID, {});
    dit(ot && ot.tabId === 555 && travailCrees(f) === 0 && f.j.diags.includes('travail_renumerote'), 'R1 le même onglet (nouveau n°) sert : aucun onglet ouvert', JSON.stringify(ot) + ' ' + etatCarte(f));
    await tick(f);
    dit(!arreteFerme(f) && !(Number((f.store.vrmOngletTravail || {}).fermeAt) > 0), 'R1 la file continue : jamais « fermé »', etatCarte(f)); }

  console.log('\nR2. Chemin par défaut : remplacé par VRM lui-même');
  { const f = monter({ store: DEF }); const id0 = await commencer(f); carte(f, id0);
    if (typeof f.ctx.remplacerOngletTravail === 'function') await f.ctx.remplacerOngletTravail(ACC, UID, {}); else await f.ctx.chrome.tabs.remove(id0);
    await new Promise((ok2) => setTimeout(ok2, 20)); await tick(f);
    // ⚠️ 29 déc. (<onglet-de-lui>, Julien : « ça m'a ouvert sur un onglet », « ça réouvre en boucle des pages Vinted ») : VRM n'OUVRE plus aucun onglet de travail (`ouvrirOngletTravail` sans `creer` ⇒ refus `onglet`) : « remplacer » garde SON onglet, n'en ouvre aucun.
    dit(!arreteFerme(f) && !(f.j.fermes || []).includes(id0) && travailId(f) === id0 && travailCrees(f) === 0, 'R2 remplacé par VRM : la file continue (jamais « travail_ferme »), SON onglet jamais fermé, aucun onglet ouvert', etatCarte(f)); }

  console.log('\nR3. Chemin par défaut : déchargé par Chrome');
  { const f = monter({ store: DEF }); const id0 = await commencer(f);
    await f.ctx.chrome.tabs.discard(id0);
    const ot = await f.ctx.ongletTravailVinted(ACC, UID, {});
    dit(ot && ot.tabId === id0 && travailCrees(f) === 0 && (f.j.recharges || []).includes(id0), 'R3 rechargé : le MÊME onglet, aucun onglet ouvert', JSON.stringify(ot) + ' ' + etatCarte(f)); }

  console.log('\nR4. Chemin par défaut : tenu pendant la série, rendu à la fin ; fermé par LUI ⇒ arrêt');
  { const f = monter({ store: DEF }); const id0 = await commencer(f);
    const tenu = (f.j.tenus || []).some(([id, a]) => id === id0 && a === false);
    await f.ctx.poserEtatFavorisCarte({ v: 1, uid: UID, actif: false, fin: { at: Date.now(), raison: 'fini' } });
    const rendu = (f.j.tenus || []).some(([id, a]) => id === id0 && a === true);
    dit(tenu && rendu, 'R4 `autoDiscardable: false` pendant la série, rendu à Chrome à la fin', JSON.stringify(f.j.tenus || [])); }
  { const f = monter({ store: DEF }); const id0 = await commencer(f); carte(f, id0);
    await f.j.fermerParLui(id0);
    for (let k = 0; k < 200 && !(Number((f.store.vrmOngletTravail || {}).fermeAt) > 0); k++) await new Promise((ok2) => setTimeout(ok2, 5));
    await tick(f);
    dit(arreteFerme(f) && ecrit(f, /./).length === 0, 'R4 fermé par LUI ⇒ la file s’arrête (« travail_ferme »), rien ne part', etatCarte(f)); }

  console.log(`\n${ko ? '❌' : '✅'} audit-onglet-travail-tenu : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
