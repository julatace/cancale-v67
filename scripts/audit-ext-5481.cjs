#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  EXTENSION 5.481.0 (1er déc.) — trois petits changements, jugés sur le VRAI code
//
//  A. `favorisia` — le message aux favoris écrit par l'IA du vendeur (PR #1570, `POST /api/compte?mode=favoris-ia`) :
//   A1  200 `{ok:true,message}` ⇒ CE texte part (offre puis message, comme avant), et rien d'autre de la séquence ne change ;
//   A2  ce qui part vers VRM : l'article SEUL (titre, taille, prix), l'offre (%, prix qui partira), la langue, la devise —
//       JAMAIS le pseudo ni la conversation ; le jeton de la session VRM ;
//   A3  l'appel à l'IA n'est PAS une action Vinted : le même nombre de requêtes vers Vinted et de places du plafond
//       qu'avec un modèle ;
//   A4  tout le reste ⇒ SES modèles, exactement comme avant, en silence : `ok:false` (pas de clé, éteint, plafond,
//       fournisseur), 400, 401, 402, 503, 500, coupure réseau, 8 s dépassées, un texte vide / à trou / interdit sur Vinted ;
//   A5  jamais d'IA pour un texte qu'il a écrit lui-même ; sans offre, ni % ni prix d'offre demandés ; la langue est celle
//       du site ; « pas de clé » ⇒ plus redemandé pendant un moment (une demande par favori sinon).
//  B. `verseLe` — la date de versement Vestiaire, de la page (vrai vc-inject.js) au relais (vrai vc.js) au fond (vrai
//     background.js) : posée seulement quand la frise dit le paiement FAIT, gardée d'une lecture à l'autre (frise sans elle,
//     liste des ventes relue), jamais effacée par un vide.
//  C. La liste des commandes que Vinted ne sert plus (404 / 410 sur `/api/v2/my_orders`) COMPTÉE `lecture_orders_{sold|
//     purchased}_{404|410}` — par les trois chemins de lecture (jetons, cookie, page) — sous une forme que la garde de
//     fraîcheur du serveur (PR #1577, `RE_DIAG_CASSE`, familles) reconnaît ; un 404 ailleurs, un 500, un 200 ne comptent
//     rien ; la lecture fait ce qu'elle faisait.
//  Preuves (§6.1) : `--racine <arbre>` juge un autre arbre (main d'avant : rouge) ; `--prouve` joue chaque mutation (chacune
//  doit rendre l'audit rouge). Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), vm = require('vm');
const { faireFond } = require('./_fond-vm.cjs');
const VC = require('./_vc-vente-orion.cjs');
const ICI = path.join(__dirname, '..');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
let RACINE = arg('--racine') ? path.resolve(arg('--racine')) : ICI;
const EXT = 'vinted-sync-extension';
const MUTATIONS = {
  // L'IA n'est plus appelée (le raccord ôté).
  'ia-pas-appelee': [`${EXT}/background.js`, "if(vIa)choixP.version=vIa;", ""],
  // Le pseudo part vers l'IA.
  'pseudo-envoye': [`${EXT}/background.js`, "  const c = { action: 'generer', article,", "  const c = { action: 'generer', pseudo: x0.pseudo, article,"],
  // Une réponse refusée (ok:false) prise quand même.
  'repli-ignore': [`${EXT}/background.js`, "  if (Number(status) === 200 && j.ok === true) {", "  if (Number(status) === 200 && typeof j.message === 'string') {"],
  // Le texte de l'IA n'est plus relu par la règle de Vinted.
  'ia-sans-relecture': [`${EXT}/background.js`, "  if (!msg || !texteSurVinted(msg).ok) {", "  if (!msg) {"],
  // L'appel à l'IA compté comme une action (une place du plafond prise).
  'ia-compte-action': [`${EXT}/background.js`, "    if (l.message) { noterDiag('favori_ia_ok'); return l.message; }", "    if (l.message) { noterDiag('favori_ia_ok'); const c0 = (await chrome.storage.local.get('vrmActions')).vrmActions || {}; (c0['111'] = c0['111'] || []).push(Date.now() - 5000); await chrome.storage.local.set({ vrmActions: c0 }); return l.message; }"],
  // L'IA aussi pour un texte qu'il a écrit.
  'ia-sur-son-texte': [`${EXT}/background.js`, "choixP.version.lot || texteEnvoi || repriseMoitie) return null;", "choixP.version.lot || repriseMoitie) return null;"],
  // Plus de délai borné.
  'ia-sans-delai': [`${EXT}/background.js`, ", signal: AbortSignal.timeout(FAV_IA_DELAI_MS) });", " });"],
  // « Pas de clé » redemandé à chaque favori.
  'ia-jamais-muet': [`${EXT}/background.js`, "    if (l.muet) _favIaMuetJusqua = maintenant + l.muet;", ""],
  // La date de versement posée même quand le paiement n'est pas fait.
  'verse-sans-done': [`${EXT}/vc-inject.js`, "st.sellerPayment.status === 'done' && typeof", "typeof"],
  // Le relais ne la passe plus.
  'verse-pas-relayee': [`${EXT}/vc.js`, " verseLe: typeof d.verseLe === 'string' ? d.verseLe.slice(0, 40) : '',", ""],
  // Une frise sans elle l'efface.
  'verse-effacee': [`${EXT}/background.js`, "...(verseLeVc(m.verseLe) || verseLeVc(prev.verseLe) ? { verseLe: verseLeVc(m.verseLe) || verseLeVc(prev.verseLe) } : {}),", "verseLe: verseLeVc(m.verseLe),"],
  // La liste des ventes relue l'efface.
  'verse-perdue-liste': [`${EXT}/background.js`, " ...(verseLeVc(prev.verseLe) ? { verseLe: verseLeVc(prev.verseLe) } : {}),", ""],
  // Le 404 des commandes plus compté (jetons).
  'casse-pas-comptee': [`${EXT}/background.js`, "      noterCasseCommandes(endpoint, res.status);   // 5.481 : la liste", "      // 5.481 : la liste"],
  // Le 404 compté sous un nom que le serveur ne rattache à aucun flux.
  'casse-sans-famille': [`${EXT}/background.js`, "return m ? `lecture_orders_${m[1]}_${s}` : null;", "return m ? `lecture_orders_${s}` : null;"],
  // Tout statut compté (un 500 dirait « Vinted a changé »).
  'casse-tout-statut': [`${EXT}/background.js`, "  if (s !== 404 && s !== 410) return null;\n  const m = /", "  if (!(s >= 400)) return null;\n  const m = /"],
  // Le chemin de la page ne compte plus.
  'casse-page-muette': [`${EXT}/background.js`, "    if (o && Array.isArray(o.casse)) for (const c of o.casse) if (Array.isArray(c)) noterCasseCommandes(c[0], c[1]);   // 5.481\n", ""],
};
const argMut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m, ...(arg('--racine') ? ['--racine', arg('--racine')] : [])], { encoding: 'utf8', timeout: 600000 });
    const rouge = r.status === 1 && /❌ [ABC]\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge (' + [...new Set((r.stdout || '').match(/❌ [ABC]\d+/g) || [])].join(' ') + ')' : 'PAS rouge'}`);
    if (!rouge) { rate++; console.log(String(r.stdout || '').slice(-900)); }
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue : ' + argMut); process.exit(2); }
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'ext5481-mut-'));
  fs.cpSync(path.join(RACINE, EXT), path.join(dest, EXT), { recursive: true });
  const f = path.join(dest, M[0]); let s = fs.readFileSync(f, 'utf8');
  if (!s.includes(M[1])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  s = s.split(M[1]).join(M[2]);
  if (argMut === 'pseudo-envoye') s = s.replace("function corpsFavoriIa({ titre, taille, prix, offrePct, prixOffre, langue, devise } = {}) {", "function corpsFavoriIa(x0 = {}) { const { titre, taille, prix, offrePct, prixOffre, langue, devise } = x0;")
    .replace("  const msg = await messageFavoriIa({ titre:", "  const msg = await messageFavoriIa({ pseudo: String((c && c.opposite_user && c.opposite_user.login) || ''), titre:");
  fs.writeFileSync(f, s);
  RACINE = dest;
  process.on('exit', () => { try { fs.rmSync(dest, { recursive: true, force: true }); } catch (_) {} });
}
const BG = path.join(RACINE, EXT, 'background.js');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const court = (r) => JSON.stringify(r && (r.json || r.erreur)).slice(0, 300);

// ── A. Le message écrit par l'IA, sur la vraie séquence des favoris ──────────
const UID = '111';
const ACC = (dom = 'www.vinted.fr') => ({ vinted_user_id: UID, domain: dom, access_token: 'jeton' });
const TEXTE_IA = 'Salut ! Ta paire te plaît ? Elle est encore dispo, je peux te faire un geste si tu veux.';
// `o.ia(corps)` : la réponse de VRM à `mode=favoris-ia` ({ status, body } | { reseau } | { pendre }) ; absent ⇒ 404.
function monter(o = {}) {
  const item = '101', qui = '201';
  const conv = { id: 301, opposite_user: { id: Number(qui), login: 'pseudo_banc' }, transaction: { id: 5001, item_id: Number(item), item_title: 'Basket Inventée 90' }, allow_reply: true, messages: [] };
  const lignes = { main: { vinted_annonce_numeros: { [item]: { numero: '41', min: '40' } } },
    [`harvest_${UID}_listings`]: { capturedAt: new Date().toISOString(), payload: { items: [{ id: Number(item), title: 'Basket Inventée 90', size_title: '42', brand_title: 'Marque Inventée' }] } } };
  const travail = { notificationId: 'n-' + item, itemId: item, recipientId: qui, initiator: 'native-fixture', aimes: 1, message: 'Bonjour {username} !', ...(o.sansOffre ? {} : { offre: { mode: 'pct', valeur: 10, arrondi: false } }) };
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC(o.dom)], lignes, store: Object.assign({ __commeBleamDefaut: true }, o.store || {}),
    onglets: [{ id: 7, url: `https://${o.dom || 'www.vinted.fr'}/`, status: 'complete' }],
    vinted: (e) => {
      if (e.methode === 'POST' && /\/api\/v2\/conversations$/.test(e.chemin)) return { status: 200, body: { conversation: conv, code: 0 } };
      if (e.methode === 'GET' && /\/api\/v2\/conversations\/\d+$/.test(e.chemin)) return { status: 200, body: { conversation: conv } };
      if (e.methode === 'GET' && /\/api\/v2\/transactions\/\d+$/.test(e.chemin)) return { status: 200, body: { transaction: { id: 5001, item_id: Number(item), buyer_id: Number(qui), item_title: 'Basket Inventée 90', item: { id: Number(item), price: { amount: '50.0', currency_code: 'EUR' } } } } };
      if (e.methode === 'POST' && /\/offers$/.test(e.chemin)) return { status: 200, body: { code: 0 } };
      if (e.methode === 'POST' && /\/replies$/.test(e.chemin)) return { status: 200, body: { code: 0 } };
      return { status: 404, body: {} };
    } });
  const fetchFond = f.ctx.fetch;
  f.ia = [];
  f.ctx.fetch = async (url, op = {}) => {
    if (String(url).startsWith('https://vrm.center/api/compte?mode=favoris-ia')) {
      const c = JSON.parse(op.body || '{}'); f.ia.push({ corps: c, entetes: op.headers || {}, brut: String(op.body || ''), signal: !!op.signal });
      const r = o.ia ? o.ia(c) : { status: 404, body: { erreur: 'introuvable' } };
      if (r && r.reseau) throw new TypeError('Failed to fetch');
      if (r && r.pendre) return new Promise((_, ko2) => { if (op.signal) op.signal.addEventListener('abort', () => ko2(new Error('TimeoutError'))); });
      return { ok: r.status >= 200 && r.status < 300, status: r.status, json: async () => (typeof r.body === 'string' ? JSON.parse(r.body) : r.body) };
    }
    if (String(url).startsWith('https://vrm.center/api/compte')) {
      const c = JSON.parse(op.body || '{}');
      const j = c.action === 'consommer' ? { ok: true, uid: UID, suivi: 's', travail } : { ok: true, autorise: true, uid: UID };
      return { ok: true, status: 200, json: async () => j };
    }
    return fetchFond(url, op);
  };
  f.ctx.notifierApp = async () => {};
  f.ctx.__vrmPausesVues = [];
  f.ctx.__vrmPage = {};
  return f;
}
const JETON = 'cccccccc-cccc-4ccc-8ccc-000000000001';
const jouer = (f, dom, opts) => f.ctx.executerMessageFavori(UID, ACC(dom), { jeton: JETON }, opts).catch((e) => ({ erreur: String(e && e.stack || e) }));
const ecrit = (f, re) => f.j.vinted.filter((v) => v.methode !== 'GET' && re.test(v.chemin));
// Le texte réellement TAPÉ dans la page pour le message (étape `message` de la fausse page), sinon le corps de la réponse.
const texteParti = (f) => {
  const e = (f.j.etapesPage || []).filter((x) => x.etape === 'message').pop();
  if (e && e.d && typeof e.d.texte === 'string') return e.d.texte;
  const m = ecrit(f, /\/replies$/).pop(); if (!m) return null;
  try { const b = JSON.parse(m.corps || '{}'); return (b.reply && b.reply.body) || b.body || null; } catch (_) { return null; }
};
const actions = (f) => ((f.store.vrmActions || {})[UID] || []).length;
const CLES_PERMISES = new Set(['action', 'article', 'offrePct', 'prixOffre', 'langue', 'devise', 'ton']);

async function partieA() {
  console.log('\nA1–A3. Le message de l’IA part, sans rien changer d’autre');
  const ref = monter({}); const rRef = await jouer(ref);
  const tRef = texteParti(ref);
  dit(rRef && rRef.json && rRef.json.resultat === 'envoye' && /^Bonjour pseudo_banc/.test(String(tRef)), 'A0 témoin : sans IA joignable (404), le modèle habituel part', court(rRef) + ' texte=' + tRef + ' etapes=' + JSON.stringify((ref.j.etapesPage || []).map((x) => x.etape)));
  const f = monter({ ia: () => ({ status: 200, body: { ok: true, source: 'ia', fournisseur: 'claude', langue: 'fr', ton: 'poli', message: TEXTE_IA, variantes: ['Autre texte.'], utilises: 1, plafond: 50 } }) });
  const r = await jouer(f);
  const o = ecrit(f, /\/offers$/), m = ecrit(f, /\/replies$/);
  dit(r && r.json && r.json.resultat === 'envoye' && texteParti(f) === TEXTE_IA, 'A1 200 `ok:true` ⇒ le texte de l’IA est celui qui part', court(r) + ' texte=' + texteParti(f));
  dit(o.length === 1 && m.length === 1 && f.j.vinted.indexOf(o[0]) < f.j.vinted.indexOf(m[0]), 'A1 la séquence est la même : l’offre (vue) puis le message', f.j.vinted.map((v) => v.methode + ' ' + v.chemin).join(' | '));
  const a = f.ia[0] || {};
  const c = a.corps || {};
  dit(f.ia.length === 1 && c.action === 'generer' && c.article && c.article.titre === 'Basket Inventée 90' && c.article.taille === '42' && c.article.prix === 50 && c.offrePct === 10 && c.prixOffre > 0 && c.prixOffre < 50 && c.langue === 'fr' && c.devise === 'EUR',
    'A2 la demande : l’article (titre, taille, prix), l’offre (10 %, son prix), la langue, la devise', JSON.stringify(c));
  dit(Object.keys(c).every((k) => CLES_PERMISES.has(k)) && Object.keys(c.article || {}).every((k) => ['titre', 'taille', 'prix'].includes(k)) && !/pseudo_banc|201|301|Bonjour/.test(a.brut || ''),
    'A2 ni pseudo, ni identifiant de la personne, ni conversation dans la demande', a.brut);
  dit(/^Bearer jeton\.banc\.defaut$/.test(String((a.entetes || {}).Authorization || '')) && a.signal === true, 'A2 le jeton de la session VRM, et un délai borné (signal)', JSON.stringify(a.entetes));
  dit(f.j.vinted.length === ref.j.vinted.length && actions(f) === actions(ref) && JSON.stringify(f.j.vinted.map((v) => v.methode + ' ' + v.chemin.replace(/\d+/g, 'n'))) === JSON.stringify(ref.j.vinted.map((v) => v.methode + ' ' + v.chemin.replace(/\d+/g, 'n'))),
    `A3 l’appel à l’IA n’est pas une action Vinted : ${f.j.vinted.length} requêtes vers Vinted et ${actions(f)} places du plafond, comme avec un modèle (${ref.j.vinted.length} / ${actions(ref)})`);
  dit(!f.j.vinted.some((v) => /favoris-ia|vrm\.center/.test(v.chemin)), 'A3 rien vers Vinted ne porte la demande à l’IA');

  console.log('\nA4. Tout le reste ⇒ ses modèles, en silence');
  const cas = [
    ['ok:false pas-de-cle', () => ({ status: 200, body: { ok: false, raison: 'pas-de-cle', repli: 'modeles', message: 'Aucune clé.' } })],
    ['ok:false fournisseur', () => ({ status: 200, body: { ok: false, raison: 'fournisseur', detail: 'credit', repli: 'modeles', message: 'Le fournisseur refuse.' } })],
    ['ok:false sortie-refusee', () => ({ status: 200, body: { ok: false, raison: 'sortie-refusee', repli: 'modeles', message: 'x' } })],
    ['400', () => ({ status: 400, body: { erreur: 'article' } })],
    ['401', () => ({ status: 401, body: { erreur: 'session' } })],
    ['402', () => ({ status: 402, body: { erreur: 'abonnement', repli: 'modeles' } })],
    ['503', () => ({ status: 503, body: { erreur: 'pas-su', repli: 'modeles' } })],
    ['500 illisible', () => ({ status: 500, body: '"oups"' })],
    ['réseau coupé', () => ({ reseau: true })],
    ['200 sans message', () => ({ status: 200, body: { ok: true, message: '' } })],
    ['200 texte à trou', () => ({ status: 200, body: { ok: true, message: 'Bonjour {pseudo}, elle te plaît ?' } })],
    ['200 texte interdit sur Vinted', () => ({ status: 200, body: { ok: true, message: 'Écris-moi sur WhatsApp au 06 12 34 56 78 ou à contact@exemple.invalid' } })],
  ];
  for (const [nom, rep] of cas) {
    const g = monter({ ia: rep }); const rg = await jouer(g);
    dit(rg && rg.json && rg.json.resultat === 'envoye' && texteParti(g) === tRef && g.ia.length === 1 && g.j.vinted.length === ref.j.vinted.length,
      `A4 ${nom} ⇒ le modèle habituel part, la séquence inchangée`, court(rg) + ' texte=' + texteParti(g) + ' ia=' + g.ia.length);
  }
  { const g = monter({ ia: () => ({ pendre: true }) }); const t0 = Date.now(); const rg = await Promise.race([jouer(g), attendre(20000).then(() => ({ erreur: 'pendu 20 s : aucun délai ne coupe l’IA' }))]); const dt = Date.now() - t0;
    dit(rg && rg.json && rg.json.resultat === 'envoye' && texteParti(g) === tRef && dt < 14000, `A4 l’IA qui ne répond pas ⇒ coupée (${Math.round(dt / 100) / 10} s), le modèle part`, court(rg)); }

  console.log('\nA5. Ses textes, sans offre, la langue, le silence');
  { const g = monter({ ia: () => ({ status: 200, body: { ok: true, message: TEXTE_IA } }) }); const rg = await jouer(g, undefined, { manuel: true, texte: 'Mon texte à moi, écrit à la main.' });
    dit(rg && rg.json && rg.json.resultat === 'envoye' && g.ia.length === 0 && texteParti(g) === 'Mon texte à moi, écrit à la main.', 'A5 un texte qu’il a écrit lui-même : aucune demande à l’IA, SON texte part', court(rg) + ' ia=' + g.ia.length + ' texte=' + texteParti(g)); }
  { const g = monter({ sansOffre: true, ia: () => ({ status: 200, body: { ok: true, message: TEXTE_IA } }) }); const rg = await jouer(g); const c2 = (g.ia[0] || {}).corps || {};
    dit(rg && rg.json && rg.json.resultat === 'envoye' && texteParti(g) === TEXTE_IA && !('offrePct' in c2) && !('prixOffre' in c2) && ecrit(g, /\/offers$/).length === 0, 'A5 sans offre : ni % ni prix d’offre demandés, aucune offre, le texte de l’IA part', JSON.stringify(c2)); }
  { const f2 = monter({});
    const L = (d) => f2.ctx.langueDomaineVinted(d);
    dit(L('www.vinted.fr') === 'fr' && L('www.vinted.de') === 'de' && L('www.vinted.it') === 'it' && L('www.vinted.es') === 'es' && L('www.vinted.co.uk') === 'en' && L('www.vinted.be') === 'fr' && L('') === 'fr', 'A5 la langue est celle du site (fr, de, it, es, en ; inconnu ⇒ fr)');
    let n = 0; const dep = { fetch: async () => { n++; return { status: 200, json: async () => ({ ok: false, raison: 'pas-de-cle', repli: 'modeles' }) }; } };
    const x = { uid: UID, titre: 'Basket Inventée 90', prix: 50, langue: 'fr', devise: 'EUR' };
    const r1 = await f2.ctx.messageFavoriIa(x, dep), r2 = await f2.ctx.messageFavoriIa(x, dep), r3 = await f2.ctx.messageFavoriIa(x, Object.assign({}, dep, { maintenant: () => Date.now() + 16 * 60000 }));
    dit(r1 === null && r2 === null && r3 === null && n === 2, `A5 « pas de clé » ⇒ plus redemandé pendant 15 min (${n} demandes pour 3 favoris, la 3ᵉ après 16 min)`);
    let n2 = 0; const dep2 = { fetch: async () => { n2++; return { status: 503, json: async () => ({ erreur: 'pas-su' }) }; } };
    const f3 = monter({}); await f3.ctx.messageFavoriIa(x, dep2); await f3.ctx.messageFavoriIa(x, dep2);
    dit(n2 === 2, 'A5 une panne passagère (503) ne fait pas taire l’IA : redemandée au favori suivant'); }
}

// ── B. La date de versement Vestiaire, de la page au fond ───────────────────
const F = { src: BG, inject: path.join(RACINE, EXT, 'vc-inject.js'), relais: path.join(RACINE, EXT, 'vc.js') };
const URL_TL = (pid) => `${VC.API}/contents/timeline/seller?product=${pid}&version=3`;
const frise = ({ paiement = 'done', date = '1er décembre 2026', sansDate = false } = {}) => ({ data: { status: paiement === 'done' ? 'completed' : 'shipmentInProgress', header: { date: '28 novembre 2026' },
  steps: { sellerShipment: { status: 'done', shipmentDetails: { chosenCarrier: { carrierName: 'Transporteur Inventé' }, trackingNumber: 'XW000000002JF' } },
    sellerPayment: Object.assign({ status: paiement }, sansDate ? {} : { displayDate: date, estimatedDisplayDate: '30 novembre 2026' }) } } });
async function partieB() {
  console.log('\nB. La date de versement Vestiaire');
  const S = VC.systeme(F, { next: VC.nextData() });
  await S.p.charge();
  const pid = VC.ART;
  const posts1 = await S.p.demande(URL_TL(pid), frise({ paiement: 'upcoming' })); await attendre(80);
  const t1 = posts1.find((y) => y.kind === 'vctimeline');
  const v1 = ((S.lignes.vc_ventes || {}).ventes || {})[pid] || {};
  dit(t1 && !t1.verseLe && v1.paiementEstime === '28 novembre 2026' && !v1.verseLe, 'B1 paiement pas encore fait ⇒ aucune date de versement (l’estimation reste à part)', JSON.stringify({ t: t1 && t1.verseLe, v: v1.verseLe, e: v1.paiementEstime }));
  const posts2 = await S.p.demande(URL_TL(pid), frise({ paiement: 'done', date: '1er décembre 2026' })); await attendre(80);
  const t2 = posts2.find((y) => y.kind === 'vctimeline');
  const v2 = ((S.lignes.vc_ventes || {}).ventes || {})[pid] || {};
  dit(t2 && t2.verseLe === '1er décembre 2026', 'B2 la page (vc-inject.js) lit la date du paiement FAIT, telle quelle', JSON.stringify(t2 && t2.verseLe));
  dit(v2.verseLe === '1er décembre 2026' && v2.paiementEstime, 'B2 le relais (vc.js) la passe et le fond l’écrit sur la vente, à côté de `paiementEstime`', JSON.stringify({ verseLe: v2.verseLe, est: v2.paiementEstime }));
  await S.p.demande(URL_TL(pid), frise({ paiement: 'done', sansDate: true })); await attendre(80);
  const v3 = ((S.lignes.vc_ventes || {}).ventes || {})[pid] || {};
  dit(v3.verseLe === '1er décembre 2026', 'B3 une frise relue sans la date ne l’efface pas', JSON.stringify(v3.verseLe));
  // La liste des ventes relue (« Mes ventes ») : la vente réécrite garde la date.
  S.p.servir('GET', VC.URL_VENTES, VC.repVentes([VC.venteOts(pid, { status: 'COMPLETED' })]));
  await S.p.demande(VC.URL_VENTES, VC.repVentes([VC.venteOts(pid, { status: 'COMPLETED' })])); await attendre(150);
  const v4 = ((S.lignes.vc_ventes || {}).ventes || {})[pid] || {};
  dit(v4.verseLe === '1er décembre 2026' && (v4.sources || []).length > 0, 'B4 la liste des ventes relue garde la date (prev.verseLe)', JSON.stringify({ verseLe: v4.verseLe, sources: v4.sources }));
  const longue = 'x'.repeat(60);
  const posts5 = await S.p.demande(URL_TL(VC.ART2), frise({ paiement: 'done', date: longue })); await attendre(80);
  const t5 = posts5.find((y) => y.kind === 'vctimeline');
  dit(t5 && t5.verseLe.length === 40, 'B5 un texte trop long est borné à 40 caractères', String(t5 && t5.verseLe && t5.verseLe.length));
}

// ── C. La liste des commandes en 404/410, comptée ────────────────────────────
// La règle du consommateur (PR #1577, api/_lib/garde-fraicheur.js) — recopiée ici : le compteur doit y être reconnu.
const RE_DIAG_CASSE = /(?:^|_)(?:404|410)$|^forme_(?:inconnue|bloquee)_|^ignore_commandes_sans_identite_/;
const FAM_DE_DIAG = [['orders_sold', 'ventes'], ['orders_purchased', 'achats']];
async function partieC() {
  console.log('\nC. La liste des commandes que Vinted ne sert plus');
  const monterC = (statut) => faireFond({ src: BG, connecte: UID, vinted: (e) => (/\/api\/v2\/my_orders\?/.test(e.chemin) ? { status: statut, body: { code: statut } } : /\/api\/v2\/users\/current/.test(e.chemin) ? { status: 200, body: { user: { id: Number(UID) } } } : { status: 404, body: {} }) });
  const casse = (f) => f.j.diags.filter((k) => /^lecture_orders_/.test(k));
  { const f = monterC(404); const r = await f.ctx.fetchAllOrders(ACC(), 'sold', 2, {});
    dit(casse(f).join() === 'lecture_orders_sold_404' && r && Array.isArray(r.my_orders) && r.my_orders.length === 0, 'C1 jetons (`vintedGet`) : 404 sur les ventes ⇒ `lecture_orders_sold_404`, la lecture rend ce qu’elle rendait', JSON.stringify(f.j.diags)); }
  { const f = monterC(410); await f.ctx.fetchAllOrders(ACC(), 'purchased', 2, {});
    dit(casse(f).join() === 'lecture_orders_purchased_410', 'C1 jetons : 410 sur les achats ⇒ `lecture_orders_purchased_410`', JSON.stringify(f.j.diags)); }
  { const f = monterC(404); await f.ctx.fetchAllOrdersCookie('www.vinted.fr', 'purchased', 2);
    dit(casse(f).join() === 'lecture_orders_purchased_404', 'C2 cookie (`vintedGetCookie`) : 404 ⇒ compté', JSON.stringify(f.j.diags)); }
  { const f = monterC(404); f.ctx.csrfDeLOnglet = async () => 'csrf'; let r = null; try { r = await f.ctx.pageActiveFetch(); } catch (e) { r = String(e); }
    const k = casse(f);
    dit(k.includes('lecture_orders_sold_404') && k.includes('lecture_orders_purchased_404') && f.j.vinted.some((v) => v.origine !== 'fond' && /my_orders\?type=sold/.test(v.chemin)), 'C3 page (`pageActiveFetch`) : les 404 vus DANS la page sont comptés par le fond', JSON.stringify({ diags: f.j.diags, r: String(r).slice(0, 80), req: f.j.vinted.map((v) => v.origine + ' ' + v.chemin) })); }
  for (const st of [200, 500, 429]) { const f = monterC(st); await f.ctx.fetchAllOrders(ACC(), 'sold', 1, {});
    dit(casse(f).length === 0, `C4 un ${st} ne compte rien (seuls 404 et 410 disent « la liste n’existe plus »)`, JSON.stringify(f.j.diags)); }
  { const f = monterC(404); await f.ctx.vintedGet(ACC(), '/api/v2/wardrobe/111/items?page=1');
    dit(casse(f).length === 0, 'C4 un 404 sur une autre adresse ne compte rien', JSON.stringify(f.j.diags)); }
  { const f = monterC(404);
    const k = f.ctx.cleCasseCommandes('/api/v2/my_orders?type=sold&page=1&per_page=40', 404);
    const nav = vm.runInContext('RE_DIAG_NAV', f.ctx);
    const fam = FAM_DE_DIAG.find(([x]) => String(k).includes(x));
    dit(!!k && nav.test(k) && RE_DIAG_CASSE.test(k) && fam && fam[1] === 'ventes', 'C5 le compteur est publié par navigateur (`lecture_`) et la garde de fraîcheur le rattache au flux « ventes »', JSON.stringify({ k, fam })); }
}

(async () => {
  console.log(`Extension 5.481.0 — ${RACINE === ICI ? 'cet arbre' : RACINE}`);
  // `AbortSignal.timeout` tient une minuterie qui ne garde pas Node en vie : le banc s'en charge pendant qu'il joue.
  const vivant = setInterval(() => {}, 1000);
  for (const p of [partieA, partieB, partieC]) { try { await p(); } catch (e) { dit(false, `${p.name} a levé`, e && e.stack); } }
  clearInterval(vivant);
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
