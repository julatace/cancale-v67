// ════════════════════════════════════════════════════════════════════════════
//  VESTIAIRE · J'AIME : MESSAGES ET OFFRE AUX PERSONNES QUI ONT AIMÉ (28 nov., ext. 5.459)
//
//  Julien : « fais-le toi-même dans l'extension ». Spécification MESURÉE sur son compte :
//  docs/passation/2026-11-28-vestiaire-favoris-protocole.md. Les FORMES ci-dessous la suivent ;
//  toutes les VALEURS sont inventées (le dépôt est public).
//
//  VRAI vc-inject.js + VRAI vc.js + VRAI background.js (`_fond-vm.cjs`), reliés comme dans Chrome,
//  devant une FAUSSE Vestiaire (apiv2) et un FAUX Stream (chat.stream-chat.com). Ce qu'il exige :
//   V1  la cloche relue PAR LA PAGE (pages de 60) ; les personnes par l'identité `{acheteur}-{produit}` ;
//       le pseudo reste dans CE navigateur, la base ne reçoit aucun identifiant de personne ;
//   V2  la liste du panneau : compte de l'onglet, article en vente, exclu (`vrm_crm_exclus`) écarté,
//       liste d'exclusion illisible ⇒ personne de cochable ;
//   V3  rien sans SON clic : sans confirmation, hors de la liste lue, rien ne part (aucune écriture) ;
//   V4  la séquence EXACTE et dans l'ordre : channel → token → query(watch) → query(messages) → read →
//       ≥ 7 s → message ; jeton de la page, Stream de la page (api_key, connection_id, user_id = vendeur) ;
//       40–90 s au hasard entre deux personnes ; journal ; une personne une seule fois ;
//   V5  déjà contacté (message du vendeur dans le fil) ⇒ sauté ; bloqué (globalBlock/channelBlock) ⇒ sauté ;
//   V6  l'offre après le message : % réglé, remontée au plancher, BORNÉE par minOffer/maxOffer, entière,
//       ≥ 3,4 s ; négociation en cours ⇒ pas d'offre ; maxOffer sous le plancher ⇒ pas d'offre ;
//   V7  le texte annonce l'offre ⇒ offre AVANT le message, message seulement si l'offre est acceptée ;
//   V8  arrêts : 429 ⇒ pause, la suite ne part pas ; vérification visible ⇒ rien ne part ; 15/h ⇒ arrêt ;
//       « Tout arrêter » ⇒ la suite ne part pas ;
//   V9  l'app : capacité `vcfavmessages` (5.459.0) et lien vers le panneau.
//  `--prouve` : chaque règle réaffaiblie doit faire rougir l'audit.
// ════════════════════════════════════════════════════════════════════════════
require('./_source-app.cjs').brancher();
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { spawnSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const racine = path.join(__dirname, '..');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? path.resolve(process.argv[i + 1]) : d; };
const F = {
  src: arg('--src', path.join(racine, 'vinted-sync-extension/background.js')),
  inject: arg('--inject', path.join(racine, 'vinted-sync-extension/vc-inject.js')),
  relais: arg('--relais', path.join(racine, 'vinted-sync-extension/vc.js')),
  app: arg('--app', path.join(racine, 'src/App.jsx')),
  ui: arg('--ui', path.join(racine, 'vinted-sync-extension/vrm-ui.js')),
};

if (process.argv.includes('--prouve')) {
  const MUT = [
    ['bloqueIgnore', 'inject', "      if (bloque) return finir({ etape: 'bloque', statut: r.statut, saute: 'bloque' });\n", ''],
    ['dejaIgnore', 'inject', "      if (msgs.some((m) => m && m.type !== 'deleted' && !m.deleted_at && ((m.user && String(m.user.id) === vendeur) || String(m.user_id || '') === vendeur))) return finir({ etape: 'deja', statut: r.statut, saute: 'deja' });\n", ''],
    ['bornesIgnorees', 'inject', "        if (e < minE) e = minE;\n        if (e > maxE) e = maxE;\n", ''],
    ['plancherIgnore', 'inject', "        if (o.plancherCents != null && e * 100 < o.plancherCents) e = Math.ceil(o.plancherCents / 100);\n", ''],
    ['negoIgnoree', 'inject', "        if (reussie(x) && x.json && x.json.data && typeof x.json.data === 'object') return { saute: 'negociation-en-cours' };\n", ''],
    ['offreToujoursApres', 'inject', "      if (o && o.avant === true) {\n        const of = await faireOffre();", "      if (false) {\n        const of = await faireOffre();"],
    ['messageSansAttente', 'inject', "      await attendreFav(Math.max(7000, Number(d.delaiMessageMs) || 0));", '      await attendreFav(0);'],
    ['captchaIgnore', 'inject', "    if (verifVisibleVc()) return { statut: 0, json: null, erreur: 'verification', defi: true, ra: '' };\n", ''],
    ['autreCompteIgnore', 'inject', "    if (!moiId || vendeur !== moiId) return finir({ etape: 'compte', statut: 0, erreur: moiId ? 'autre-compte' : 'compte-pas-su' });\n", ''],
    ['sansConfirmation', 'src', "  if (!msg || msg.confirme !== true) return { ok: false, code: 'confirmer', raison: 'Rien n’est parti : confirme d’abord l’envoi.' };\n", ''],
    ['horsApercu', 'src', "  if (cles.some((c) => !ok.has(c))) return { ok: false, code: 'apercu', raison: 'Une personne choisie n’est plus à contacter : relis la liste.' };\n", ''],
    ['exclusIgnores', 'src', "      if (exclus.has(acheteur)) { await avancer('exclu', 'Dans ta liste d’exclusion : rien n’est parti.', true); continue; }\n", ''],
    ['exclusPasSuCochable', 'src', "      else if (exclus === null) { etat = 'exclus-pas-su'; }\n", ''],
    ['unSeulFois', 'src', "      if ((lf[VCF_FAITS] || {})[cle] || (lf[VC_AIMES_ECRITS] || {})[produit + '|' + acheteur]) { await avancer('deja', 'Déjà contacté : rien n’est reparti.', true); continue; }\n", ''],
    ['pause429Ignoree', 'src', "        if (robot || st === 403 || st === 429 || rep.defi) await poserPauseVc(st || 403, rep.ra);\n", ''],
    ['ecartFixe', 'src', "      const s = await tirerSansRepeter(VCF_ECART, ...(VCF_ECART_S[f.rythme] || VCF_ECART_S.normal));", '      const s = 5;'],
    ['porteFavorisIgnoree', 'src', "      const p = await porteDiscretion('vc:' + compte, 'favori', { manuel: true });\n      if (p) { await finir('arret', p.error); break; }", "      const p = null;\n      if (p) { await finir('arret', p.error); break; }"],
    ['plafondActionsIgnore', 'src', "      const cpt = await compterAction('vc:' + compte, ACTIONS_MAX_HEURE - RESERVE_GESTES, nAct);", '      const cpt = { ok: true, at: Date.now() };'],
    ['journalAbsent', 'src', "        await noterJournal('vc:' + compte, 'favori', offreFaite ? { p: offreFaite.cents / 100 } : {});\n", ''],
    ['jetonTexteSeul', 'inject', "const t = typeof ut === 'string' ? ut : ut && typeof ut === 'object' && typeof ut.token === 'string' ? ut.token : '';", "const t = typeof ut === 'string' ? ut : '';"],
    ['wsPasLu', 'inject', 'noteStreamWs(url, ws); return ws;', 'return ws;'],
    ['entetesExiges', 'inject', '  const entetesFav = () => {\n    const h = {};', '  const entetesFav = () => {\n    if (!entetesApi) return null;\n    const h = {};'],
    ['pasDeConnexionVrm', 'inject', 'if (sp && sp.apiKey && !sp.conn) sp = await connexionStreamFav(sp, jeton, vendeur);', ''],
    ['plancherPasSuOffre', 'src', "        if (pl === undefined) sansOffre = 'plancher-pas-su';\n        else if", '        if'],
    // 5.621 (12 déc., « Rien n'est parti (refus 400) ») : chaque correction réaffaiblie doit rougir.
    ['streamPasRepris', 'inject', 'if (r.statut === 400 && !r.defi && !sp.vrm) {', 'if (false) {'],
    ['streamRepriseSansFin', 'inject', 'if (r.statut === 400 && !r.defi && !sp.vrm) {', 'for (let i = 0; i < 3 && r.statut === 400 && !r.defi; i++) {'],
    ['canalJamaisSaute', 'src', "        if (f.suivi.refusCanal < 2) { await avancer('arret', rl, true, 'refus'); continue; }\n", ''],
    ['canalToujoursSaute', 'src', 'if (f.suivi.refusCanal < 2) {', 'if (true) {'],
    ['refusSansEtape', 'src', "(refus ? raisonRefusVcFav(rep.etape, st, rep.motif, rep.canal) : `Rien n’est parti", "(false ? null : `Rien n’est parti"],
    ['refus5xxSaute', 'src', "const refus = (rep.erreur === 'refus' || rep.erreur === 'introuvable') && st >= 400 && st < 500;", "const refus = (rep.erreur === 'refus' || rep.erreur === 'introuvable') && st >= 400;"],
    ['pseudoPassifPerdu', 'inject', "at: dateMsg({ date: e.date }) || '', pseudo: pseudoDeCarteAime(e.textBody) });", "at: dateMsg({ date: e.date }) || '' });"],
    ['pseudoPremierMot', 'inject', '    return PSEUDO_AIME_OK.test(ps) ? ps : \'\';', "    return /^[^\\s<>\"&]{1,40}$/.test(ps) ? ps : '';"],
    ['pseudoCanalIgnore', 'src', "      if (rep.pseudo) await garderPseudosVc([[acheteur, rep.pseudo]], compte);", ''],
    ['robotLuAimesMuet', 'src', "  if (ok === true && compte) sansRejet(robotLu('vestiaire', compte, 'aimes', lus, nv), 'robot_lu');", ''],
    ['robotLuSansEcriture', 'src', "  if (!change) return true;\n  try { await chrome.storage.local.set({ [VC_AIMES]: tout }); } catch (_) { return false; }\n  const ok = await publierAimesVc(tout, faits, compte);", "  try { await chrome.storage.local.set({ [VC_AIMES]: tout }); } catch (_) { return false; }\n  const ok = await publierAimesVc(tout, faits, compte) || true;"],
    ['streamEndormiReutilise', 'inject', "      if (sp && sp.apiKey && sp.conn && !sp.vrm && !(Date.now() - Number(sp.at || 0) < STREAM_VIVANT_MS)) sp = Object.assign({}, sp, { conn: '' });\n", ''],
    ['streamToujoursNeuf', 'inject', "!(Date.now() - Number(sp.at || 0) < STREAM_VIVANT_MS)", "true"],
    ['diagPasNote', 'src', "(st >= 400 || rep.erreur || rep.defi)) await noterDiagVcFav(rep);", "false) await noterDiagVcFav(rep);"],
    ['diagCodePerduRelais', 'relais', "motif: MOT_FAV(d.motif), code: /", "motif: MOT_FAV(d.motif), codeX: /"],
    ['diagCheminBrut', 'src', "chemin: CHEMINS_VCF[etape] || '',", "chemin: (CHEMINS_VCF[etape] || '') + ' ' + JSON.stringify(rep),"],
    ['gesteVcPerdu', 'src', "f.suivi.geste = gesteVcFav(raison);", ""],
    ['courtRefusPerdu', 'src', "await avancer('arret', r, false, refus ? courtRefusVcFav(rep.etape) : '');", "await avancer('arret', r, false, '');"],
    // 5.690 (17 déc.) : la forme de la page, la relecture, l'arrêt au premier refus de la forme mesurée.
    ['recetteIgnoree', 'inject', "    const r = recetteCanalGardee();\n    if (r) {", "    const r = null;\n    if (r) {"],
    ['recettePasApprise', 'inject', "res.clone().text().then((t) => noteCanalRecette(url, meth, corpsEnvoye, ent, t))", "Promise.resolve()"],
    ['reluRetire', 'inject', "      if (message) {\n        await attendreFav(1200", "      if (false) {\n        await attendreFav(1200"],
    ['canalMesureeSaute', 'src', "if (refus && rep.etape === 'channel' && rep.canal !== 'page' &&", "if (false &&"],
    ['recetteAvecIds', 'inject', "const ids = [['acheteur', m[1]], ['produit', m[2]], ['vendeur', vendeur]];", "const ids = [['acheteur', m[1]], ['produit', m[2]]].filter(() => false);"],
    ['robotLuCapteMuet', 'src', "    if (!coupe) sansRejet(robotLu(plateforme, c, sorte, parId.size, connu ? nouveaux.length : null), 'robot_lu');   // 5.621 (`robotlu`)\n", ''],
    // 5.711 (19 déc.) : « Relire mes articles », le message proposé.
    ['listeAdresseDevinee', 'inject', "      if (!derniereListeVc) return fin({ statut: 0, quoi: 'annonces', erreur: 'liste-pas-vue', moi: moiId });\n", "      if (!derniereListeVc) derniereListeVc = 'https://apiv2.vestiairecollective.com/users/me/product-listings?offset=0&limit=48';\n"],
    ['listeUnePage', 'src', "    off += n;\n    if (!n ||", "    off += n; break;\n    if (!n ||"],
    ['listePauseIgnoree', 'src', "  if (st === 403 || st === 429 || rep.defi === true) { await poserPauseVc(st || 403); if (rep.defi === true)", "  if (false) { await poserPauseVc(st || 403); if (rep.defi === true)"],
    ['listeCaptureIgnoree', 'inject', "        noteAnnonces(u2.href, JSON.stringify(r.json));\n", ''],
    // 20 déc. (V18) : la cloche reconnue par sa forme, réapprise, le sosie écarté, les avis du robot.
    ['clocheParAdresseSeule', 'inject', "      const connue = CLOCHE_CONNUE.test(u.pathname);", "      if (!CLOCHE_CONNUE.test(u.pathname)) return;\n      const connue = true;"],
    ['canalSansLien', 'inject', "    const m = /[?&]channelId=(\\d{3,15}-\\d{3,15})(?:&|$)/.exec(String(l.mobile || l.deeplink || ''));\n    return m ? m[1] : '';", "    return '';"],
    ['sosieAppris', 'src', "  const aimes = (Array.isArray(msg && msg.aimes) ? msg.aimes : []).filter((x) => { const it = x && items[String(x.produit)]; return it && typeof it === 'object' && String(it.compte || '') === String(compte); });", "  const aimes = Array.isArray(msg && msg.aimes) ? msg.aimes : [];"],
    ['recetteClocheIgnoree', 'src', "adresse: recette ? recette.adresse : '' }", "adresse: '' }"],
    ['reapprisMuet', 'src', "      sansRejet(robotAvis('vestiaire', compte, 'cloche_reapprise'), 'robot_avis');\n", ''],
    ['illisibleMuet', 'src', "    sansRejet(robotAvis('vestiaire', compte, 'cloche_illisible'), 'robot_avis');\n", ''],
    ['illisibleGarde', 'src', "    if (recette) await oublierClocheVc();\n", ''],
    ['envolRejoue', 'src', "      if (((lf[VCF_FAITS] || {})[cle] || {}).etat === 'envoi') { await noterFaitVcFav(cle, { etat: 'incertain', raison: 'arrêt pendant l’envoi' });", "      if (false) { await noterFaitVcFav(cle, { etat: 'incertain', raison: 'arrêt pendant l’envoi' });"],
    ['defautPasDit', 'src', "defaut: v.length === 1 && v[0] === VCF_DEFAUT.versions[0] };", "defaut: false };"],
  ];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-vc-favoris-messages-'));
  let tous = true;
  for (const [nom, cle, avant, apres] of MUT) {
    if (process.env.MUT && !new RegExp(process.env.MUT).test(nom)) continue;   // MUT=<regex> : n'en rejouer que quelques-unes
    let txt = fs.readFileSync(F[cle], 'utf8');
    if (!txt.includes(avant)) { console.log(`❌ mutation ${nom} : texte introuvable`); tous = false; continue; }
    txt = txt.replace(avant, apres);
    fs.mkdirSync(path.join(tmp, nom), { recursive: true });
    const fichier = path.join(tmp, nom, path.basename(F[cle]));
    fs.writeFileSync(fichier, txt);
    const args = [__filename, '--' + cle, fichier];
    for (const k of Object.keys(F)) if (k !== cle) args.push('--' + k, F[k]);
    const r = spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 300000 });
    const rouges = ((r.stdout || '').match(/^❌/gm) || []).length;
    const ok = r.status !== 0 && rouges > 0;
    if (!ok) tous = false;
    console.log(`${ok ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouges} contrôle(s) rouge(s)${ok ? '' : ' — LA RÈGLE N’EST PAS PROTÉGÉE'}`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(tous ? '\n✅ chaque règle réaffaiblie fait rougir l’audit' : '\n❌ une mutation passe inaperçue');
  process.exit(tous ? 0 : 1);
}

let ko = 0;
const dit = (ok, nom, det) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${nom}${ok || !det ? '' : ' — ' + String(det).slice(0, 600)}`); };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const copie = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const API = 'https://apiv2.vestiairecollective.com';
const STREAM = 'https://chat.stream-chat.com';
const ORIGINE = 'https://fr.vestiairecollective.com';
const Q = '?isoCountry=FR&x-siteid=1&x-language=fr&x-currency=EUR';
const MOI = '11112222', ART = '66668888', ART2 = '77770000';
const P1 = '30000001', P2 = '30000002', P3 = '30000003', P4 = '30000004';
const SECRET = 'secret-entete-xyz', CLE = 'cleStreamInventee', CONN = 'connexion-inventee-42', JETON = 'jeton.stream.invente.' + 'x'.repeat(40), CLIENT = 'stream-chat-js-v0.0.0-banc';
const PSEUDO = 'meme_pseudo_zz';                         // le MÊME pseudo pour plusieurs personnes : l'identité ne s'y fie jamais
const URL_LISTE = `${API}/users/me/product-listings${Q}&offset=0&limit=48`;
const carteAime = (personne, article, jour = '2026-11-27T10:00:00') => ({ id: 'n' + personne + article, date: jour, type: 'notificationFeed', status: 'seen', category: 'updates',
  textBody: `${PSEUDO} vient d’aimer votre pièce, envoyez lui un message !`, eventType: 'custom_community',
  productLink: { url: '', meta: { data: { id: `${personne}-${article}` }, type: 'chat' }, path: '/chat/', deeplink: `com.vestiairecollective.vestiaire://action?type=buyerSellerChat&productId=${article}&channelId=${personne}-${article}&utm_campaign=Community_like_item_NC_NEW` },
  profileLink: { url: '', path: '/chat/' }, productPicture: { path: `/produit/${article}-1_2.jpg` } });
const autreCarte = { id: 'nx', date: '2026-11-27T09:00:00', eventType: 'custom_activity', textBody: 'Votre article est en vente', productLink: { url: '', meta: null } };
const annonce = (id, cents, type = 'published') => ({ type, [type]: { product: { id, headline: 'Nike', subHeadline: 'Dunk Low', price: { cents, currency: 'EUR', formatted: `${cents / 100} €` }, picturePath: `${id}-1_2.jpg`, path: `/x-${id}.shtml` }, listingDate: '2026-11-01T10:00:00Z' } });

// L'horloge de la PAGE : `etat.decalPage` (ms) l'avance (une page restée sans nouvelle de Stream pendant N minutes).
function datePage(etat) {
  const RD = Date;
  return class DP extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + (Number(etat.decalPage) || 0)); } static now() { return RD.now() + (Number(etat.decalPage) || 0); } };
}
// La FAUSSE Vestiaire + le FAUX Stream : chaque requête notée (étape, méthode, adresse, en-têtes, corps).
function chrome2(bus, opts = {}) {
  const INJ = fs.readFileSync(F.inject, 'utf8'), REL = fs.readFileSync(F.relais, 'utf8');
  const posts = [], appels = [], attentesPage = [];
  const etat = Object.assign({ cloche: [], bloque: {}, deja: {}, nego: {}, envoyes: {}, bornes: { min: 20000, max: 24000 }, statutMessage: () => 201, statutChannel: (c, u, h) => 200, captcha: false }, opts);
  const etape = (m, u, b) => {
    if (/\/notification-feed\/v2/.test(u)) return 'cloche';
    if (/\/chat\/channel\/(\?|$)/.test(u)) return 'channel';
    if (/\/chat\/user\/token$/.test(u)) return 'token';
    if (/stream-chat\.com\/channels\/messaging\/[\w-]+\/query/.test(u)) return b && /"watch":true/.test(b) ? 'watch' : 'messages';
    if (/stream-chat\.com\/channels\/messaging\/[\w-]+\/read/.test(u)) return 'read';
    if (/stream-chat\.com\/channels\/messaging\/[\w-]+\/message/.test(u)) return 'message';
    if (/negotiation-initial-conditions-view/.test(u)) return 'conditions';
    if (/active-negotiation/.test(u)) return 'active';
    if (/\/negotiations\?/.test(u) && m === 'POST') return 'offre';
    return 'autre';
  };
  const routeur = (m, u, b) => {
    if (typeof etat.routesPlus === 'function') { const rp = etat.routesPlus(m, u, b); if (rp) return rp; }   // V18 : des adresses que Vestiaire aurait renommées
    const e = etape(m, u, b);
    if (e === 'cloche') { const off = Number(new URL(u).searchParams.get('offset')) || 0; return { status: 200, body: { data: etat.cloche.slice(off, off + 60), meta: { count: etat.cloche.length } } }; }
    // 5.621 : un refus d'apiv2 a la forme `{ errors: [{ code, title, detail }] }` (valeurs inventées) ; `pseudoCanal` = le nom que
    //   Vestiaire donne à la personne dans la conversation (`data.buyer.username`, même identifiant).
    if (e === 'channel') { const c = JSON.parse(b || '{}'); const s = etat.statutChannel(c, u, etat.dernierH || {}); if (s !== 200) return { status: s, body: s === 400 ? { errors: [{ code: 'bad_request', title: 'Bad Request', detail: 'refus inventé' }] } : {} }; const bId = String(c.buyerId != null ? c.buyerId : (c.buyer && c.buyer.id)), pId = String(c.productId != null ? c.productId : (c.product && c.product.id)), sId = String(c.sellerId != null ? c.sellerId : (c.seller && c.seller.id)); c.buyerId = bId; c.sellerId = sId; const id = `${bId}-${pId}`; return { status: 200, body: { data: { id, type: 'chat_channel', buyer: { id: bId, username: (etat.pseudoCanal || {})[c.buyerId] || PSEUDO, globalBlock: !!etat.bloque[c.buyerId], channelBlock: false }, seller: { id: c.sellerId, globalBlock: false, channelBlock: false }, activity: {} } } }; }
    if (e === 'token' && etat.statutToken && etat.statutToken !== 200) return { status: etat.statutToken, body: { errors: [{ code: 'bad_request', title: 'Bad Request' }] } };
    // 5.562 : la forme MESURÉE le 3 nov. (un objet), plus le texte nu que servait l'audit de la 5.459 (qui cachait le défaut).
    if (e === 'token') return { status: 200, body: { data: { userToken: etat.jetonTexte ? JETON : { token: JETON, provider: 'stream', expirationDate: '2026-12-31T23:59:59Z' } } } };
    const conv = (/channels\/messaging\/([\w-]+)\//.exec(u) || [])[1] || '';
    // 5.621 : la forme d'un refus de Stream (`{ code, message, StatusCode }`, code 4 = entrée refusée) ; `connsMortes` = des
    //   connexions que Stream ne connaît plus (la page ne l'a pas su) ; `watch400` = Stream refuse toujours.
    if (e === 'watch') { const cn = new URL(u).searchParams.get('connection_id') || ''; if (etat.watch400 || (etat.connsMortes || []).includes(cn)) return { status: 400, body: { code: 4, message: `QueryChannel failed with error: "connection_id ${cn} is not valid"`, StatusCode: 400, duration: '0.21ms' } }; return { status: 201, body: { channel: { id: conv, cid: 'messaging:' + conv }, messages: [], read: [] } }; }
    if (e === 'messages') return { status: 201, body: { channel: { id: conv }, messages: (etat.deja[conv] ? [{ id: 'm1', text: 'Bonjour', type: 'regular', user: { id: MOI } }] : [{ id: 'm0', text: 'Hello', type: 'regular', user: { id: conv.split('-')[0] } }]).concat(etat.perdus ? [] : (etat.envoyes[conv] || [])) } };
    if (e === 'read') return { status: 201, body: { event: { type: 'message.read' } } };
    if (e === 'message') { const s = etat.statutMessage(conv); const t = JSON.parse(b || '{}'); if (!(s >= 200 && s < 300)) return { status: s, body: { message: 'non' } }; const mm = { id: 'mm' + appels.length, text: t.message && t.message.text, type: 'regular', user: { id: MOI } }; (etat.envoyes[conv] = etat.envoyes[conv] || []).push(mm); return { status: s, body: { message: mm } }; }
    const p = (/products\/(\d+)\//.exec(u) || [])[1] || '';
    if (e === 'conditions') return { status: 200, body: { data: { type: 'negotiation-initial-conditions', minOffer: { cents: etat.bornes.min, currency: 'EUR' }, maxOffer: { cents: etat.bornes.max, currency: 'EUR' } } } };
    if (e === 'active') return etat.nego[p] ? { status: 200, body: { data: { id: '9001', type: 'negotiation' } } } : { status: 404, body: { message: 'Not found' } };
    if (e === 'offre') { const c = JSON.parse(b || '{}'); return { status: 200, body: { data: { id: '9100' + appels.length, type: 'negotiation', price: { cents: c.offerInWholeNumber * 100, currency: 'EUR' }, minOffer: { cents: etat.bornes.min }, maxOffer: { cents: etat.bornes.max }, isAccepted: false, isClosed: false, lastEvent: { action: 'offer' }, userMessage: 'Votre offre a été envoyée.' } } }; }
    if (/\/users\/me\?/.test(u)) return { status: 200, body: { data: { id: MOI, type: 'user' } } };
    // 5.711 : « Mes articles » PAGINÉ comme Vestiaire (48 par page, `meta.count` = le total) quand `listeTout` est posée.
    if (etat.listeTout && /\/users\/me\/product-listings\?/.test(u)) { const q = new URL(u).searchParams; const off = Number(q.get('offset')) || 0, lim = Number(q.get('limit')) || 48; return { status: etat.statutListe || 200, body: { data: etat.listeTout.slice(off, off + lim), meta: { count: etat.listeTout.length, offset: off } } }; }
    if (u === URL_LISTE) return { status: 200, body: { data: [annonce(ART, 24900), annonce(ART2, 15000, 'sold')], meta: { count: 2, offset: 0 } } };
    if (/stream-chat\.com\/channels\?/.test(u)) return { status: 201, body: { channels: [] } };
    return { status: 404, body: { message: 'introuvable' } };
  };
  const ecoutesPage = [], ecoutesRel = [];
  const winP = {}, winR = {};
  // 17 déc. (5.677) : le capteur remet son PORT PRIVÉ par `window` (origine, ports transmis, livré au tour suivant comme
  // `window.postMessage` : le relais est posé juste après le capteur) ; ce qui passe ensuite sur ce port est noté dans `posts`.
  const diffuser = (m, _o, ports) => { const d = copie(m); posts.push(d); setTimeout(() => { for (const f of ecoutesPage.slice()) f({ source: winP, origin: ORIGINE, data: copie(d), ports: ports || [] }); for (const f of ecoutesRel.slice()) f({ source: winR, origin: ORIGINE, data: copie(d), ports: ports || [] }); for (const pt of (ports || [])) { try { pt.on('message', (x) => posts.push(copie(x))); } catch (_) {} } }, 0); };   // (noté APRÈS la remise : un port démarré ne livre qu'aux écouteurs présents)
  // 5.562 : la messagerie Stream de la page passe par WebSocket ; le 1er message (`health.check`) donne la connexion.
  const wsCrees = [];
  class FauxWS {
    constructor(url) { this.url = String(url); this.l = {}; wsCrees.push(this); Promise.resolve().then(() => { if (!this.ferme && etat.wsRepond !== false) this.emit('message', { data: JSON.stringify({ type: 'health.check', connection_id: etat.wsConn || CONN, me: { id: MOI } }) }); }); }
    addEventListener(t, f) { (this.l[t] = this.l[t] || []).push(f); }
    emit(t, e) { for (const f of (this.l[t] || []).slice()) f(e); }
    close() { if (this.ferme) return; this.ferme = true; this.emit('close', {}); }
  }
  FauxWS.CONNECTING = 0; FauxWS.OPEN = 1; FauxWS.CLOSING = 2; FauxWS.CLOSED = 3;
  Object.assign(winP, { WebSocket: FauxWS, postMessage: diffuser, addEventListener: (t, f) => { if (t === 'message') ecoutesPage.push(f); },
    fetch: async (u, init) => {
      const m = String((init && init.method) || 'GET').toUpperCase(), b = init && typeof init.body === 'string' ? init.body : null;
      etat.dernierH = copie((init && init.headers) || {});
      if (etat.messageSansAccuse && etape(m, String(u), b) === 'message') { appels.push({ e: 'message', u: String(u), m, h: copie((init && init.headers) || {}), b, cred: init && init.credentials, t: Date.now() }); return new Promise(() => {}); }   // 23 déc. : le worker meurt avant l'accusé
      const r = routeur(m, String(u), b);
      appels.push({ e: etape(m, String(u), b), u: String(u), m, h: copie((init && init.headers) || {}), b, cred: init && init.credentials, t: Date.now() });
      const texte = r.body == null ? '' : JSON.stringify(r.body);
      const hd = Object.assign({ 'content-type': 'application/json; charset=utf-8' }, r.headers || {});
      return { status: r.status, ok: r.status >= 200 && r.status < 300, headers: { get: (k) => hd[String(k).toLowerCase()] || null }, clone() { return this; }, text: async () => texte, arrayBuffer: async () => new ArrayBuffer(0) };
    } });
  winP.top = winP; winP.self = winP;
  // Les attentes de la PAGE (≥ 1 s) sont notées puis tenues en 1 ms : l'audit juge leur durée sans l'attendre.
  const stP = (f, ms) => { if (Number(ms) >= 1000) { attentesPage.push({ ms: Number(ms), apres: appels.length ? appels[appels.length - 1].e : '' }); return setTimeout(f, 1); } return setTimeout(f, ms); };
  const stockPage = {};
  const ctxP = { MessageChannel: require('./_canal-banc.cjs').MessageChannelBanc, localStorage: { getItem: (k) => (k in stockPage ? stockPage[k] : null), setItem: (k, v) => { stockPage[k] = String(v); }, removeItem: (k) => { delete stockPage[k]; } }, URLSearchParams, window: winP, document: { currentScript: {}, createElement: () => ({}), head: { appendChild() {} }, addEventListener() {}, getElementById: () => null, readyState: 'complete',
      querySelectorAll: () => (etat.captcha ? [{ getBoundingClientRect: () => ({ width: 300, height: 300 }) }] : []) },
    location: { origin: ORIGINE, hostname: 'fr.vestiairecollective.com', pathname: '/chat/', href: ORIGINE + '/chat/', search: '' }, history: { pushState() {}, replaceState() {} },
    URL, console: { log() {}, warn() {}, error() {} }, setTimeout: stP, clearTimeout, setInterval: () => 0, clearInterval() {}, JSON, Date: datePage(etat), Math, Map, Set, Promise, encodeURIComponent, btoa: (x) => Buffer.from(x, 'latin1').toString('base64'), Uint8Array, ArrayBuffer, String, Number };
  vm.createContext(ctxP); vm.runInContext(INJ, ctxP, { filename: 'vc-inject.js' });
  const ecouteOrdre = [];
  Object.assign(winR, { postMessage: diffuser, addEventListener: (t, f) => { if (t === 'message') ecoutesRel.push(f); } });
  winR.top = winR;
  const uuid = () => 'aaaaaaaa-bbbb-cccc-dddd-' + String(Math.floor(Math.random() * 1e12)).padStart(12, '0');
  const ctxR = { window: winR, self: { crypto: { randomUUID: uuid } }, crypto: { randomUUID: uuid },
    chrome: { runtime: { id: 'banc', sendMessage: (m, cb) => { if (bus) bus(copie(m)); if (cb) cb(); }, lastError: null, onMessage: { addListener(f) { ecouteOrdre.push(f); } } } },
    location: { href: ORIGINE + '/chat/', origin: ORIGINE }, URL, console, setTimeout, clearTimeout, JSON, Date, Math, Map, Set, Number, String };
  vm.createContext(ctxR); vm.runInContext(REL, ctxR, { filename: 'vc.js' });
  const ordre = (m) => new Promise((res) => {
    let rendu = false;
    for (const f of ecouteOrdre) { const r = f(copie(m), { id: 'banc' }, (x) => { rendu = true; res(copie(x)); }); if (r === true) return; }
    if (!rendu) res(undefined);
  });
  // La PAGE elle-même fait une requête (en-têtes de la page, Stream de la page).
  const page = async (m, u, h) => { await winP.fetch(u, { method: m, headers: h || {} }); await attendre(25); };
  const ws = async (u) => { const w = new winP.WebSocket(u); await attendre(30); return w; };
  // 5.690 : la PAGE ouvre elle-même une conversation (son clic sur un j'aime de la cloche) : corps, adresse et en-têtes à ELLE.
  const pageOuvre = async (u, h, corps) => { await winP.fetch(u, { method: 'POST', headers: h || {}, body: JSON.stringify(corps) }); await attendre(40); };
  return { page, ws, wsCrees, posts, appels, ordre, etat, attentesPage, pageOuvre, stockPage };
}

function systeme(opts) {
  let fond = null;
  const ch = chrome2((m) => { if (fond) fond.envoyer(m, { tab: { id: 41, url: ORIGINE + '/chat/' }, frameId: 0 }); }, opts);
  fond = faireFond({ src: F.src, onglets: [{ id: 41, url: ORIGINE + '/chat/', active: true, status: 'complete' }] });
  let decal = 0; const RD = Date;
  class Dv extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + decal); } static now() { return RD.now() + decal; } }
  fond.ctx.Date = Dv;
  const st = fond.ctx.setTimeout;
  fond.ctx.setTimeout = (f, ms) => { const pile = String(new Error().stack); if (Number(ms) > 0 && /attendreVc|secuGeste/.test(pile)) decal += Number(ms); if (/avecDelai/.test(pile)) return setTimeout(f, Math.min(Number(ms) || 0, 20000)); return st(f, ms); };   // la garde d'une réponse de la page : un vrai délai (borné), la page met plusieurs requêtes à répondre
  fond.ctx.__vrmPausesVues = [];
  const ecarts = () => fond.ctx.__vrmPausesVues.filter((x) => x[0] === 'vcfav:ecart').map((x) => x[1]);
  fond.ctx.chrome.tabs.sendMessage = (id, m, o, cb) => {
    if (m && m.__vmrEvt) { fond.j.evts.push(m.evt); if (typeof cb === 'function') cb(); return Promise.resolve(); }
    return ch.ordre(m).then((r) => { if (process.env.DBG) console.log('ORDRE', Date.now(), JSON.stringify(m).slice(0,200), '=>', JSON.stringify(r).slice(0, 300)); return r; });
  };
  const panneau = (action, extra) => fond.envoyer(Object.assign({ from: 'vrm-badge', action }, extra || {}), { tab: { id: 41, url: ORIGINE + '/chat/' }, frameId: 0 });
  return { ch, fond, panneau, ecarts };
}
const ecritures = (S) => S.ch.appels.filter((a) => a.m === 'POST' && a.e !== 'autre');
const pret = async (S, { personnes = [P1, P2], exclus = null, plancher = '230' } = {}) => {
  await S.ch.page('GET', `${API}/users/me${Q}`, { 'x-vc-auth': SECRET }); await attendre(30);
  await S.ch.page('GET', URL_LISTE, { 'x-vc-auth': SECRET }); await attendre(60);
  // La page a ouvert SA messagerie : la clé, la connexion et le client de Stream se lisent sur SA requête.
  await S.ch.page('POST', `${STREAM}/channels?user_id=${MOI}&connection_id=${CONN}&api_key=${CLE}`, { 'x-stream-client': CLIENT, authorization: 'jwt-de-la-page', 'stream-auth-type': 'jwt' });
  S.ch.etat.cloche = personnes.map((p) => carteAime(p, ART)).concat([autreCarte, carteAime(P4, ART2)]);
  S.fond.lignes.vrm_crm_exclus = { liste: exclus || [] };
  if (plancher != null) S.fond.lignes.main = Object.assign({}, S.fond.lignes.main || {}, { vrm_articles_sites: { ['Vestiaire:' + ART]: { min: plancher } } });
};
const reglages = (S, r) => S.panneau('vcFavReglages', { reglages: r });
const finEnvoi = async (S, max = 1500) => { for (let i = 0; i < max; i++) { const f = S.fond.store.vrmVcFavFile; if (f && f.suivi && f.suivi.fin) return f.suivi; await attendre(10); } const f = S.fond.store.vrmVcFavFile; return f && f.suivi; };
const sequence = (S, conv) => { const a = S.ch.appels.filter((x) => x.e !== 'autre' && x.e !== 'cloche'); const d = a.findIndex((x) => x.e === 'channel' && x.b && JSON.parse(x.b).buyerId === conv.split('-')[0]); if (d < 0) return []; const f = a.findIndex((x, k) => k > d && x.e === 'channel'); return a.slice(d, f < 0 ? a.length : f).map((x) => x.e); };

async function principal() {
  if (!fs.readFileSync(F.inject, 'utf8').includes("d.kind !== 'vcfav'")) { dit(false, 'V0 · la page sait lire la cloche et écrire aux j’aime (ordre `vcfav`)', 'absent de vc-inject.js'); return; }
  // ── V1 / V2 : la cloche relue par la page, la liste.
  const S = systeme();
  await pret(S, { personnes: Array.from({ length: 61 }, (_, i) => String(31000000 + i)).concat([P1, P2, P3]), exclus: [{ site: 'vestiaire', id: P3 }, { site: 'vinted', id: P2 }] });
  const r1 = await S.panneau('vcFavLire'); if (process.env.DBG) console.log('R1', JSON.stringify(r1), Date.now());
  const clo = S.ch.appels.filter((a) => a.e === 'cloche');
  dit(r1 && r1.ok === true && clo.length === 2 && /offset=0&limit=60&category=updates/.test(clo[0].u) && /offset=60&limit=60/.test(clo[1].u) && clo.every((a) => a.m === 'GET' && a.h['x-vc-auth'] === SECRET && a.cred === 'include'), 'V1 · la cloche relue PAR LA PAGE, pages de 60, en-têtes et cookies de la page', JSON.stringify({ r1, clo: clo.map((a) => a.u) }));
  const loc = S.fond.store.vrmVcAimes || {};
  dit(loc[ART] && [P1, P2, P3].every((p) => p in loc[ART]) && loc[ART2] && (P4 in loc[ART2]) && Object.keys(loc[ART]).length === 64, 'V1 · chaque j’aime rangé par l’identité {acheteur}-{produit} (64 + 1), la carte « en vente » ignorée', JSON.stringify(Object.keys(loc[ART] || {}).length));
  const ps = S.fond.store.vrmVcFavPseudos || {};
  const base = JSON.stringify(S.fond.lignes.vc_aimes || {});
  dit(ps[P1] === PSEUDO && !base.includes(P1) && !base.includes(PSEUDO), 'V1 · le pseudo reste dans CE navigateur ; la base ne reçoit ni identifiant de personne ni pseudo', base.slice(0, 200));
  const L = await S.panneau('vcFavListe');
  const par = Object.fromEntries(((L && L.rangees) || []).map((x) => [x.cle, x]));
  dit(L && L.ok && par[`${P1}-${ART}`] && par[`${P1}-${ART}`].etat === 'nouveau' && par[`${P1}-${ART}`].cochable === true && par[`${P1}-${ART}`].titre && par[`${P1}-${ART}`].prix === 249, 'V2 · une rangée par personne, clé {acheteur}-{produit}, article et prix lus', JSON.stringify(par[`${P1}-${ART}`]));
  dit(par[`${P3}-${ART}`] && par[`${P3}-${ART}`].etat === 'exclu' && !par[`${P3}-${ART}`].cochable && par[`${P2}-${ART}`].etat === 'nouveau', 'V2 · exclu sur Vestiaire ⇒ écarté ; exclu sur un AUTRE site ⇒ pas concerné', JSON.stringify([par[`${P3}-${ART}`], par[`${P2}-${ART}`]]));
  dit(par[`${P4}-${ART2}`] && par[`${P4}-${ART2}`].etat === 'pas-en-vente' && !par[`${P4}-${ART2}`].cochable, 'V2 · l’article vendu ⇒ pas à contacter', JSON.stringify(par[`${P4}-${ART2}`]));
  const S2 = systeme(); await pret(S2); delete S2.fond.lignes.vrm_crm_exclus;
  S2.fond.lectureKO = () => false;
  await S2.panneau('vcFavLire');
  const orig = S2.fond.ctx.sbGet;
  S2.fond.ctx.sbGet = async (q) => (/vrm_crm_exclus/.test(q) ? null : orig(q));
  const L2 = await S2.panneau('vcFavListe');
  dit(L2 && L2.ok && L2.exclusPasSu === true && L2.rangees.every((x) => !x.cochable), 'V2 · liste d’exclusion illisible ⇒ personne n’est cochable (pas su ≠ non exclu)', JSON.stringify(L2 && L2.rangees.map((x) => x.etat)));
  // ── V3 : rien sans SON clic.
  const n0 = ecritures(S).length;
  dit(n0 === 0, 'V3 · lire la cloche et la liste n’écrit RIEN chez Vestiaire', JSON.stringify(ecritures(S).map((a) => a.e)));
  const r3 = await S.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`] });
  dit(r3 && r3.ok === false && r3.code === 'confirmer' && ecritures(S).length === 0, 'V3 · sans SA confirmation : rien ne part', JSON.stringify(r3));
  const r3b = await S.panneau('vcFavEnvoyer', { cles: [`${P3}-${ART}`], confirme: true });
  dit(r3b && r3b.ok === false && r3b.code === 'apercu' && ecritures(S).length === 0, 'V3 · une personne hors des cochables lues (exclue) : rien ne part', JSON.stringify(r3b));
  // ── V4 : la séquence exacte, deux personnes, sans offre.
  const r4 = await S.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`, `${P2}-${ART}`], confirme: true });
  const e4 = await finEnvoi(S);
  const s1 = sequence(S, `${P1}-${ART}`);
  dit(r4 && r4.ok === true && JSON.stringify(s1) === JSON.stringify(['channel', 'token', 'watch', 'messages', 'read', 'message', 'messages']), 'V4 · ordre exact : channel → token → query(watch) → query(messages) → read → message → fil RELU (5.690)', JSON.stringify({ r4, s1 }));
  const ap = S.ch.appels;
  const ch1 = ap.find((a) => a.e === 'channel');
  dit(ch1 && JSON.stringify(JSON.parse(ch1.b)) === JSON.stringify({ buyerId: P1, sellerId: MOI, productId: ART }) && ch1.h['x-vc-auth'] === SECRET && ch1.cred === 'include', 'V4 · POST /chat/channel/ {buyerId, sellerId, productId} avec les en-têtes et cookies de la page', JSON.stringify(ch1 && ch1.b));
  const st = ap.filter((a) => /stream-chat/.test(a.u) && a.e !== 'autre');
  dit(st.length === 10 && st.every((a) => a.h.authorization === JETON && a.h['stream-auth-type'] === 'jwt' && a.h['x-stream-client'] === CLIENT && new URL(a.u).searchParams.get('user_id') === MOI && new URL(a.u).searchParams.get('connection_id') === CONN && new URL(a.u).searchParams.get('api_key') === CLE && a.cred === 'omit'), 'V4 · Stream : le jeton de /chat/user/token, la clé, la connexion et le client lus sur la page, user_id = le vendeur', JSON.stringify(st.map((a) => [a.e, a.h.authorization === JETON, a.u.slice(0, 120)])));
  const w = ap.find((a) => a.e === 'watch'), m = ap.find((a) => a.e === 'messages'), msg = ap.find((a) => a.e === 'message');
  dit(w && JSON.stringify(JSON.parse(w.b)) === '{"data":{},"state":true,"watch":true,"presence":false}' && m && JSON.stringify(JSON.parse(m.b)) === '{"data":{},"state":true,"messages":{"limit":25,"id_lt":null}}' && msg && Object.keys(JSON.parse(msg.b)).join() === 'message' && Object.keys(JSON.parse(msg.b).message).join() === 'text', 'V4 · les corps mesurés : query(watch), query(messages), message {"message":{"text"}}', JSON.stringify([w && w.b, m && m.b, msg && msg.b]));
  const texte = msg && JSON.parse(msg.b).message.text;
  dit(texte && texte.includes(PSEUDO) && texte.includes('Dunk') && !/[{}]/.test(texte), 'V4 · le texte : SA version, variables remplies ({pseudo}, {article})', texte);
  const avantMsg = S.ch.attentesPage.filter((x) => x.apres === 'read');
  dit(avantMsg.length === 2 && avantMsg.every((x) => x.ms >= 7000), 'V4 · ≥ 7 s entre l’ouverture du fil et le message', JSON.stringify(S.ch.attentesPage));
  const ec = S.ecarts();
  dit(ec.length === 2 && ec.every((x) => x >= 20000 && x <= 60000) && ec[0] !== ec[1], 'V4 · 20 à 60 s (le rythme des favoris Vinted) au hasard entre deux personnes, jamais deux fois le même écart', JSON.stringify(ec));
  const i1 = ap.findIndex((a) => a.e === 'message'), i2 = ap.findIndex((a, i) => i > i1 && a.e === 'channel');
  dit(i2 > i1 && ap[i2].t - ap[i1].t >= 0, 'V4 · une personne APRÈS l’autre (une requête à la fois)', JSON.stringify([i1, i2]));
  const fa = S.fond.store.vrmVcFavFaits || {};
  dit(e4 && e4.fin === 'fini' && e4.faits === 2 && fa[`${P1}-${ART}`] && fa[`${P1}-${ART}`].etat === 'envoye' && fa[`${P2}-${ART}`].etat === 'envoye', 'V4 · « 2 envoyés » : Vestiaire a renvoyé chaque message', JSON.stringify(e4));
  const jr = ((S.fond.store.vrmJournal || {})['vc:' + MOI]) || [];
  dit(jr.filter((e) => e && e.s === 'favori').length === 2, 'V4 · chaque message au journal (vc:{compte}, « favori »)', JSON.stringify(jr));
  dit(((S.fond.store.vrmActions || {})['vc:' + MOI] || []).length === 2, 'V4 · une action comptée par message sous le compte Vestiaire', JSON.stringify(S.fond.store.vrmActions));
  const L4 = await S.panneau('vcFavListe');
  const nMsg = ap.filter((a) => a.e === 'message').length;
  const r4b = await S.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`], confirme: true });
  dit(L4 && L4.rangees.find((x) => x.cle === `${P1}-${ART}`).etat === 'envoye' && r4b && r4b.ok === false && S.ch.appels.filter((a) => a.e === 'message').length === nMsg, 'V4 · une personne UNE seule fois : déjà écrite ⇒ plus cochable, rien ne repart', JSON.stringify(r4b));
  // ── V5 : déjà contacté, bloqué.
  const D = systeme({ deja: { [`${P1}-${ART}`]: true }, bloque: { [P2]: true } }); await pret(D, { personnes: [P1, P2, P3] });
  await D.panneau('vcFavLire'); await D.panneau('vcFavListe');
  await D.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`, `${P2}-${ART}`, `${P3}-${ART}`], confirme: true });
  const e5 = await finEnvoi(D);
  const dm = D.ch.appels.filter((a) => a.e === 'message').map((a) => (/messaging\/([\w-]+)\//.exec(a.u) || [])[1]);
  const fd = D.fond.store.vrmVcFavFaits || {};
  dit(JSON.stringify(dm) === JSON.stringify([`${P3}-${ART}`]) && fd[`${P1}-${ART}`].etat === 'deja' && fd[`${P2}-${ART}`].etat === 'bloque' && e5 && e5.faits === 1 && e5.sautes === 2, 'V5 · déjà contacté (message du vendeur dans le fil) et bloqué (globalBlock) : sautés, seul le troisième reçoit le message', JSON.stringify({ dm, fd, e5 }));
  dit(!D.ch.appels.some((a) => a.e === 'token' && D.ch.appels.indexOf(a) > D.ch.appels.findIndex((x) => x.e === 'channel' && x.b.includes(P2)) && D.ch.appels.indexOf(a) < D.ch.appels.findIndex((x) => x.e === 'channel' && x.b.includes(P3))), 'V5 · bloqué : ni jeton, ni fil, ni message pour cette personne');
  // ── V6 : l'offre après le message : plancher, bornes, entier, ≥ 3,4 s ; négociation en cours ; bornes sous le plancher.
  const O = systeme(); await pret(O, { personnes: [P1], plancher: '230' });
  await O.panneau('vcFavLire'); await O.panneau('vcFavListe');
  await reglages(O, { versions: ['Bonjour {pseudo}, {article} est toujours là.'], offrePct: 10, rythme: 'normal' });
  await O.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`], confirme: true });
  const e6 = await finEnvoi(O);
  const so = sequence(O, `${P1}-${ART}`);
  const of = O.ch.appels.find((a) => a.e === 'offre');
  dit(JSON.stringify(so) === JSON.stringify(['channel', 'token', 'watch', 'messages', 'read', 'message', 'messages', 'conditions', 'active', 'offre']), 'V6 · sans annonce dans le texte : message, relu (5.690), PUIS bornes lues, négociation vérifiée, offre', JSON.stringify(so));
  dit(of && JSON.stringify(JSON.parse(of.b)) === JSON.stringify({ offerInWholeNumber: 230, buyerId: P1, sellerCurrency: 'EUR' }) && /\/products\/66668888\/negotiations\?isoCountry=FR/.test(of.u), 'V6 · −10 % de 249 € = 224,10 € remontée au prix mini (230 €), entière, dans les bornes 200–240 €', JSON.stringify(of && of.b));
  dit(O.ch.attentesPage.slice(Math.max(0, O.ch.attentesPage.findIndex((x) => x.apres === 'message'))).some((x) => ['message', 'messages'].includes(x.apres) && x.ms >= 3400), 'V6 · ≥ 3,4 s avant l’offre', JSON.stringify(O.ch.attentesPage));
  dit(e6 && e6.faits === 1 && (O.fond.store.vrmVcFavFaits || {})[`${P1}-${ART}`].offre === 23000 && ((O.fond.store.vrmActions || {})['vc:' + MOI] || []).length === 2, 'V6 · message + offre : deux actions comptées, l’offre rangée', JSON.stringify([e6, O.fond.store.vrmActions]));
  const B = systeme({ bornes: { min: 21000, max: 22000 } }); await pret(B, { personnes: [P1], plancher: '150' });
  await B.panneau('vcFavLire'); await B.panneau('vcFavListe');
  await reglages(B, { versions: ['Bonjour, {article} est toujours là.'], offrePct: 30 });
  await B.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`], confirme: true }); await finEnvoi(B);
  const ob = B.ch.appels.find((a) => a.e === 'offre');
  dit(ob && JSON.parse(ob.b).offerInWholeNumber === 210, 'V6 · −30 % = 174 € sous minOffer (210 €) ⇒ remontée à 210 € (Vestiaire borne)', JSON.stringify(ob && ob.b));
  const B2 = systeme({ bornes: { min: 15000, max: 20000 } }); await pret(B2, { personnes: [P1], plancher: '230' });
  await B2.panneau('vcFavLire'); await B2.panneau('vcFavListe');
  await reglages(B2, { versions: ['Bonjour, {article} est toujours là.'], offrePct: 10 });
  await B2.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`], confirme: true }); const eb2 = await finEnvoi(B2);
  dit(!B2.ch.appels.some((a) => a.e === 'offre') && B2.ch.appels.some((a) => a.e === 'message') && eb2.faits === 1, 'V6 · maxOffer (200 €) sous le plancher (230 €) ⇒ AUCUNE offre ; le message (qui ne l’annonce pas) part', JSON.stringify(B2.ch.appels.map((a) => a.e)));
  const N = systeme({ nego: { [ART]: true } }); await pret(N, { personnes: [P1] });
  await N.panneau('vcFavLire'); await N.panneau('vcFavListe');
  await reglages(N, { versions: ['Bonjour, {article} est toujours là.'], offrePct: 10 });
  await N.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`], confirme: true }); await finEnvoi(N);
  dit(!N.ch.appels.some((a) => a.e === 'offre') && N.ch.appels.some((a) => a.e === 'active'), 'V6 · une négociation existe (active-negotiation 200) ⇒ pas d’offre', JSON.stringify(N.ch.appels.map((a) => a.e)));
  const PP = systeme(); await pret(PP, { personnes: [P1], plancher: null });
  await PP.panneau('vcFavLire'); await PP.panneau('vcFavListe');
  await reglages(PP, { versions: ['Bonjour, {article} est toujours là.'], offrePct: 10 });
  await PP.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`], confirme: true }); await finEnvoi(PP);
  const opp = PP.ch.appels.find((a) => a.e === 'offre');
  dit(opp && JSON.parse(opp.b).offerInWholeNumber === 224, 'V6 · sans prix mini ni achat connus : l’offre au % réglé (224 €), comme Vinted', JSON.stringify(opp && opp.b));
  const DB = systeme(); await pret(DB, { personnes: [P1], plancher: null });
  DB.fond.lignes.main = Object.assign({}, DB.fond.lignes.main || {}, { vrm_vc_liens: { [ART]: { numero: '12' } }, vinted_annonce_numeros: { 900001: { numero: '12', min: '230' }, 900002: { numero: '12', min: '100' } } });
  await DB.panneau('vcFavLire'); await DB.panneau('vcFavListe');
  await reglages(DB, { versions: ['Bonjour, {article} est toujours là.'], offrePct: 10 });
  await DB.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`], confirme: true }); const edb = await finEnvoi(DB);
  dit(!DB.ch.appels.some((a) => a.e === 'offre') && DB.ch.appels.some((a) => a.e === 'message') && /plancher-pas-su/.test(JSON.stringify(edb.lignes)), 'V6 · le N° de l’article porté par DEUX fiches : plancher pas su ⇒ AUCUNE offre (rien n’est deviné), dit sur la rangée', JSON.stringify(edb && edb.lignes));
  // ── V7 : le texte annonce l'offre ⇒ offre AVANT ; refusée ⇒ pas de message.
  const A = systeme(); await pret(A, { personnes: [P1, P2] });
  await A.panneau('vcFavLire'); await A.panneau('vcFavListe');
  await reglages(A, { versions: ['Bonjour {pseudo}, je te fais une offre à {prix_offre} pour {article} !'], offrePct: 10 });
  A.ch.etat.nego = {};
  await A.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`], confirme: true }); await finEnvoi(A);
  const sa = sequence(A, `${P1}-${ART}`);
  const ma = A.ch.appels.find((a) => a.e === 'message');
  dit(JSON.stringify(sa) === JSON.stringify(['channel', 'token', 'watch', 'messages', 'read', 'conditions', 'active', 'offre', 'message', 'messages']) && ma && JSON.parse(ma.b).message.text.includes('230 €'), 'V7 · le texte annonce l’offre : offre D’ABORD, puis le message avec son prix (230 €)', JSON.stringify({ sa, t: ma && ma.b }));
  A.ch.etat.nego = { [ART]: true };
  await A.panneau('vcFavListe');
  const nA = A.ch.appels.filter((a) => a.e === 'message').length;
  await A.panneau('vcFavEnvoyer', { cles: [`${P2}-${ART}`], confirme: true }); await finEnvoi(A);
  dit(A.ch.appels.filter((a) => a.e === 'message').length === nA && !(A.fond.store.vrmVcFavFaits || {})[`${P2}-${ART}`], 'V7 · l’offre annoncée ne peut pas partir (négociation en cours) ⇒ le message ne part pas, la personne reste à contacter', JSON.stringify(A.fond.store.vrmVcFavFaits));
  // ── V8 : arrêts.
  const T = systeme({ statutMessage: (c) => (c.startsWith(P1) ? 429 : 201) }); await pret(T, { personnes: [P1, P2] });
  await T.panneau('vcFavLire'); await T.panneau('vcFavListe');
  await T.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`, `${P2}-${ART}`], confirme: true });
  const e8 = await finEnvoi(T);
  const t2 = await T.panneau('vcFavListe');
  dit(T.fond.store.vrmPauseVc && e8 && e8.fin === 'arret' && !T.ch.appels.some((a) => a.e === 'channel' && a.b.includes(P2)), 'V8 · un 429 : pause posée, la série s’arrête, la personne suivante n’est pas contactée', JSON.stringify({ e8, pause: T.fond.store.vrmPauseVc }));
  dit(t2 && t2.rangees.find((x) => x.cle === `${P1}-${ART}`).etat === 'nouveau', 'V8 · refusée par Vestiaire (429) : pas comptée « envoyée » (rien d’inventé)', JSON.stringify(t2 && t2.rangees.map((x) => [x.cle, x.etat])));
  const C = systeme({ captcha: true }); await pret(C, { personnes: [P1] });
  C.ch.etat.captcha = false; await C.panneau('vcFavLire'); await C.panneau('vcFavListe'); C.ch.etat.captcha = true;
  await C.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`], confirme: true }); const ec8 = await finEnvoi(C);
  dit(ecritures(C).length === 0 && ec8 && ec8.fin === 'arret' && /vérification/.test(ec8.raison), 'V8 · une vérification anti-robot VISIBLE sur la page : rien ne part, arrêt dit', JSON.stringify(ec8));
  const H = systeme(); await pret(H, { personnes: [P1] });
  await H.panneau('vcFavLire'); await H.panneau('vcFavListe');
  const t15 = Date.now();
  H.fond.store.vrmSortes = { ['vc:' + MOI]: { favori: Array.from({ length: 15 }, () => t15), at: t15 } };
  const rh = await H.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`], confirme: true });
  const sh = await finEnvoi(H);
  // 5.520 : SON envoi est accepté et ATTEND la place libre (la 16e ne part jamais dans l'heure), puis part seule.
  { const l = sh && sh.lignes ? Object.values(sh.lignes).filter((x) => x.etat === 'envoye').map((x) => x.at) : [];
    dit(l.every((at) => at - t15 >= 59 * 60000) && (ecritures(H).length === 0 || l.length >= 1), 'V8 · 15 messages aux j’aime dans l’heure : rien ne part DANS l’heure (la porte des favoris), la suite part seule ensuite', JSON.stringify({ rh, sh })); }
  const X = systeme(); await pret(X, { personnes: [P1, P2] });
  await X.panneau('vcFavLire'); await X.panneau('vcFavListe');
  await X.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`, `${P2}-${ART}`], confirme: true });
  for (let i = 0; i < 400 && !X.ch.appels.some((a) => a.e === 'message'); i++) await attendre(5);
  await X.panneau('vcFavArreter');
  const ex = await finEnvoi(X);
  dit(ex && ex.fin === 'arret' && !X.ch.appels.some((a) => a.e === 'channel' && a.b.includes(P2)), 'V8 · « Tout arrêter » : la personne suivante n’est pas contactée', JSON.stringify(ex));
  const AC = systeme(); await pret(AC, { personnes: [P1] });
  await AC.panneau('vcFavLire'); await AC.panneau('vcFavListe');
  await AC.ch.page('GET', `${API}/users/me${Q}`, { 'x-vc-auth': SECRET });
  AC.ch.appels.length = 0;
  // La page montre maintenant un autre compte que celui que le fond attend.
  const winAutre = await AC.ch.ordre({ from: 'vrm-fond', action: 'vcFav', quoi: 'envoi', compte: '99998888', produit: ART, acheteur: P1, texte: 'Bonjour' });
  dit(winAutre && winAutre.etape === 'compte' && AC.ch.appels.length === 0, 'V8 · la page n’écrit qu’au nom du compte ouvert DANS la page (autre compte ⇒ rien)', JSON.stringify(winAutre));
  // V8 bis — revérifié AVANT chaque personne (pas seulement au lancement) : exclue, déjà écrite, 15/h.
  const RX = systeme(); await pret(RX, { personnes: [P1, P2, P3] });
  await RX.panneau('vcFavLire'); await RX.panneau('vcFavListe');
  const msgOrig = RX.ch.etat.statutMessage;
  RX.ch.etat.statutMessage = (c) => { if (c.startsWith(P1)) { RX.fond.lignes.vrm_crm_exclus = { liste: [{ site: 'vestiaire', id: P2 }] }; RX.fond.store.vrmVcAimesEcrits = Object.assign({}, RX.fond.store.vrmVcAimesEcrits, { [`${ART}|${P3}`]: '2026-11-28T10:00:00Z' }); } return msgOrig(c); };
  await RX.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`, `${P2}-${ART}`, `${P3}-${ART}`], confirme: true });
  const ex2 = await finEnvoi(RX);
  const ch2 = RX.ch.appels.filter((a) => a.e === 'channel').map((a) => JSON.parse(a.b).buyerId);
  dit(JSON.stringify(ch2) === JSON.stringify([P1]) && ex2 && ex2.faits === 1 && ex2.sautes === 2, 'V8 · relu AVANT chaque personne : exclue pendant la série (P2) et déjà écrite depuis (P3) ⇒ ni ouverte ni écrite', JSON.stringify({ ch2, ex2 }));
  const HX = systeme(); await pret(HX, { personnes: [P1, P2] });
  await HX.panneau('vcFavLire'); await HX.panneau('vcFavListe');
  HX.fond.store.vrmSortes = { ['vc:' + MOI]: { favori: Array.from({ length: 14 }, () => Date.now()), at: Date.now() } };
  await HX.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`, `${P2}-${ART}`], confirme: true });
  const hx = await finEnvoi(HX);
  // ⚠️ 5.520 (Julien, 3 déc. : « est-ce que ça marche sur Vestiaire ? ») : la porte disait « VRM reprend dans 59 min » et ARRÊTAIT
  //    la série — rien ne reprenait. Désormais la 16e ATTEND que l'heure libère une place (jamais dans l'heure), puis part seule.
  { const l = hx && hx.lignes ? Object.values(hx.lignes).filter((x) => x.etat === 'envoye').map((x) => x.at).sort((a, b) => a - b) : [];
    dit(HX.ch.appels.filter((a) => a.e === 'message').length === 2 && l.length === 2 && l[1] - l[0] >= 59 * 60000 && hx.fin === 'fini', 'V8 · 14 dans l’heure : UNE personne part (la 15e), la suivante ATTEND l’heure libre (jamais avant), puis part seule — pas d’arrêt qui promet une reprise', JSON.stringify({ n: HX.ch.appels.filter((a) => a.e === 'message').length, hx })); }
  // ── V10 (5.520, Julien : « est-ce que ça marche sur Vestiaire ? ») : un « Tout arrêter » touché AVANT (il y a 3 h, ou depuis
  //    l'app) ne refuse plus SON « Envoyer » avec « touche Reprendre » : son envoi vaut reprise, le message part.
  {
    const TA = systeme(); await pret(TA, { personnes: [P1] });
    await TA.panneau('vcFavLire'); await TA.panneau('vcFavListe');
    TA.fond.store.vrmToutArrete = { on: true, at: Date.now() - 3 * 3600000 };
    const rta = await TA.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`], confirme: true });
    const sta = await finEnvoi(TA);
    dit(rta && rta.ok === true && TA.ch.appels.filter((a) => a.e === 'message').length === 1 && sta && sta.fin === 'fini', 'V10 · « Tout arrêter » touché avant : SON « Envoyer » le lève, le message part (aucun « Reprendre »)', JSON.stringify({ rta, sta }));
  }
  // ── V11 (5.562, 7 déc.) : la VRAIE forme de Vestiaire — jeton en objet (le défaut qui empêchait tout envoi), aucun en-tête
  //    explicite sur apiv2 (cookies seuls), Stream vu seulement par le WebSocket de la page, ou plus du tout (VRM se connecte).
  {
    const URL_WS = `wss://chat.stream-chat.com/connect?json=%7B%7D&api_key=${CLE}&authorization=jwt-de-la-page&stream-auth-type=jwt`;
    const pretReel = async (X) => {
      await X.ch.page('GET', URL_LISTE); await attendre(60);
      X.ch.etat.cloche = [carteAime(P1, ART)];
      X.fond.lignes.vrm_crm_exclus = { liste: [] };
      X.fond.lignes.main = Object.assign({}, X.fond.lignes.main || {}, { vrm_articles_sites: { ['Vestiaire:' + ART]: { min: '230' } } });
    };
    const envoyerUn = async (X) => { await X.panneau('vcFavLire'); const L = await X.panneau('vcFavListe'); const r = await X.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`], confirme: true }); const f = await finEnvoi(X); return { L, r, f }; };
    const streamDe = (X) => X.ch.appels.filter((a) => /stream-chat|stream-io-api/.test(a.u) && a.e !== 'autre');
    // a. le WebSocket de la page seul (aucune requête Stream, aucun en-tête apiv2)
    const A = systeme(); A.ch.etat.wsConn = 'conn-ws-page-7';
    const wsPage = await A.ch.ws(URL_WS); await pretReel(A);
    const ra = await envoyerUn(A);
    const sa = streamDe(A);
    dit(ra.r && ra.r.ok === true && A.ch.appels.filter((a) => a.e === 'message').length === 1 && ra.f && ra.f.fin === 'fini', 'V11 · forme réelle (jeton en objet, cookies seuls, Stream par WebSocket) : le message PART', JSON.stringify({ L: ra.L && ra.L.rangees && ra.L.rangees.map((x) => x.etat), r: ra.r, f: ra.f }));
    dit(sa.length > 0 && sa.every((a) => a.h.authorization === JETON && new URL(a.u).searchParams.get('connection_id') === 'conn-ws-page-7' && new URL(a.u).searchParams.get('api_key') === CLE), 'V11 · Stream : la connexion lue sur le WebSocket de la page, le jeton tiré de l’objet', JSON.stringify(sa.map((a) => [a.e, a.h.authorization === JETON, a.u.slice(0, 140)])));
    dit(A.ch.wsCrees.length === 1, 'V11 · la connexion de la page vivante : VRM n’en ouvre pas d’autre', A.ch.wsCrees.length);
    // b. la connexion de la page fermée : VRM ouvre la sienne avec le jeton de Vestiaire
    const B = systeme(); B.ch.etat.wsConn = 'conn-page-1';
    const wb = await B.ch.ws(URL_WS); wb.close(); B.ch.etat.wsConn = 'conn-vrm-8'; await pretReel(B);
    const rb = await envoyerUn(B);
    const wv = B.ch.wsCrees[1];
    dit(rb.r && rb.r.ok === true && B.ch.appels.filter((a) => a.e === 'message').length === 1 && wv && new URL(wv.url).searchParams.get('authorization') === JETON && new URL(wv.url).searchParams.get('api_key') === CLE, 'V11 · connexion de la page fermée : VRM se connecte (sa clé, le jeton de Vestiaire) et le message part', JSON.stringify({ r: rb.r, f: rb.f, ws: B.ch.wsCrees.map((w) => w.url.slice(0, 160)) }));
    dit(streamDe(B).every((a) => new URL(a.u).searchParams.get('connection_id') === 'conn-vrm-8'), 'V11 · Stream : la connexion de VRM est celle utilisée', JSON.stringify(streamDe(B).map((a) => a.u.slice(0, 140))));
    // c. Stream jamais vu : rien ne part, dit
    const C = systeme(); await C.ch.page('GET', `${API}/users/me${Q}`); await pretReel(C);
    const rc = await envoyerUn(C);
    dit(C.ch.appels.filter((a) => a.e === 'message' || a.e === 'offre').length === 0 && rc.f && /messages Vestiaire/.test(String(rc.f.raison || '')), 'V11 · Stream jamais vu (ni requête ni WebSocket) : rien ne part, la raison le dit', JSON.stringify(rc.f));
    // d. le jeton en texte nu (ancienne forme) reste accepté
    const D = systeme(); D.ch.etat.jetonTexte = true; await D.ch.ws(URL_WS); await pretReel(D);
    const rd = await envoyerUn(D);
    dit(rd.r && rd.r.ok === true && D.ch.appels.filter((a) => a.e === 'message').length === 1, 'V11 · le jeton en texte nu reste accepté', JSON.stringify(rd.f));
  }
  // ── V12 (5.621, 12 déc. — Julien, Mac Chrome, 5.620 : « Envoi arrêté : 0 envoyés, 0 sautés, sur 3. Rien n'est parti (refus 400). »)
  //    Le fond ne disait ni QUELLE requête ni QUOI faire ; une connexion Stream morte (que la page n'a pas vue se fermer) rendait
  //    400 au `query(watch)` et arrêtait tout. Formes servies : refus Stream `{ code: 4, message, StatusCode: 400 }`, refus apiv2
  //    `{ errors: [{ code, title }] }` (valeurs inventées).
  {
    const URL_WS = `wss://chat.stream-chat.com/connect?json=%7B%7D&api_key=${CLE}&authorization=jwt-de-la-page&stream-auth-type=jwt`;
    const pret3 = async (X, personnes = [P1, P2, P3]) => {
      await X.ch.page('GET', `${API}/users/me${Q}`); await X.ch.page('GET', URL_LISTE); await attendre(60);
      X.ch.etat.cloche = personnes.map((p) => carteAime(p, ART));
      X.fond.lignes.vrm_crm_exclus = { liste: [] };
      X.fond.lignes.main = Object.assign({}, X.fond.lignes.main || {}, { vrm_articles_sites: { ['Vestiaire:' + ART]: { min: '230' } } });
      await X.panneau('vcFavLire'); await X.panneau('vcFavListe');
    };
    const envoyer = async (X, ps) => { const r = await X.panneau('vcFavEnvoyer', { cles: ps.map((p) => `${p}-${ART}`), confirme: true }); const f = await finEnvoi(X); return { r, f }; };
    const nb = (X, e) => X.ch.appels.filter((a) => a.e === e).length;
    // 5.690 : la page a déjà ouvert UNE conversation elle-même (la recette apprise) — les refus ci-dessous sont ceux d'UNE personne.
    const apprendre = (X) => X.ch.pageOuvre(`${API}/chat/channel/`, { 'x-vc-auth': SECRET }, { buyerId: '39999999', sellerId: MOI, productId: ART });
    const jamaisNu = (f) => !/Rien n’est parti \(refus 400\)\.?$/.test(String(f && f.raison || '')) && !Object.values((f && f.lignes) || {}).some((l) => /^Rien n’est parti \(refus 400\)\.?$/.test(String(l.raison || '')));
    // a. le cas de Julien : la connexion de la PAGE est morte chez Stream (son WebSocket ne s'est pas fermé) ⇒ 400 au watch ;
    //    VRM ouvre SA connexion avec le jeton de Vestiaire, relit le fil UNE fois, et le message part.
    const A = systeme(); A.ch.etat.wsConn = 'conn-page-morte'; await A.ch.ws(URL_WS);
    A.ch.etat.connsMortes = ['conn-page-morte']; A.ch.etat.wsConn = 'conn-vrm-vive';
    await pret3(A, [P1]);
    const ra = await envoyer(A, [P1]);
    const wa = A.ch.appels.filter((a) => a.e === 'watch').map((a) => new URL(a.u).searchParams.get('connection_id'));
    dit(ra.f && ra.f.fin === 'fini' && ra.f.faits === 1 && nb(A, 'message') === 1, 'V12 · connexion Stream de la page morte (400 au watch) : VRM rouvre SA connexion, relit le fil, le message PART', JSON.stringify({ f: ra.f, wa }));
    dit(JSON.stringify(wa) === JSON.stringify(['conn-page-morte', 'conn-vrm-vive']) && A.ch.wsCrees.length === 2 && new URL(A.ch.wsCrees[1].url).searchParams.get('authorization') === JETON, 'V12 · une seule reprise : la lecture du fil refaite UNE fois, sur la connexion neuve (le jeton de Vestiaire)', JSON.stringify({ wa, ws: A.ch.wsCrees.length }));
    dit(!A.fond.store.vrmPauseVc, 'V12 · un 400 n’est ni 403 ni 429 : aucune pause inventée', JSON.stringify(A.fond.store.vrmPauseVc));
    // b. Stream refuse toujours (400 même sur la connexion de VRM) : aucun message, UNE reprise seulement, l'étape et le geste dits.
    const B = systeme(); B.ch.etat.wsConn = 'conn-page-b'; await B.ch.ws(URL_WS); B.ch.etat.watch400 = true; B.ch.etat.wsConn = 'conn-vrm-b';
    await pret3(B, [P1, P2]);
    const rb = await envoyer(B, [P1, P2]);
    dit(nb(B, 'message') === 0 && nb(B, 'watch') === 2 && rb.f && rb.f.fin === 'arret' && !B.ch.appels.some((a) => a.e === 'channel' && a.b.includes(P2)), 'V12 · Stream refuse toujours : rien ne part, deux lectures du fil au plus, la personne suivante pas contactée', JSON.stringify({ f: rb.f, w: nb(B, 'watch') }));
    dit(/messagerie de Vestiaire a refusé/.test(rb.f.raison) && /\(400\)/.test(rb.f.raison) && /recharge la page/.test(rb.f.raison) && /rien n’est parti/.test(rb.f.raison) && jamaisNu(rb.f), 'V12 · le refus dit son ÉTAPE (la messagerie), son code et le geste, en français simple', rb.f && rb.f.raison);
    // c. Vestiaire refuse d'ouvrir la conversation avec UNE personne (400) : elle est sautée (dit), la suivante reçoit le message.
    const C = systeme({ statutChannel: (c) => (c.buyerId === P1 ? 400 : 200) }); await C.ch.ws(URL_WS);
    await pret3(C, [P1, P2]); await apprendre(C);
    const rc = await envoyer(C, [P1, P2]);
    const lc = (rc.f && rc.f.lignes) || {};
    dit(rc.f && rc.f.fin === 'fini' && rc.f.faits === 1 && rc.f.sautes === 1 && nb(C, 'message') === 1 && C.ch.appels.some((a) => a.e === 'message' && a.u.includes(`${P2}-${ART}`)), 'V12 · conversation refusée pour UNE personne (400) : elle est sautée, la suivante reçoit le message', JSON.stringify(rc.f));
    dit(lc[`${P1}-${ART}`] && lc[`${P1}-${ART}`].etat === 'arret' && /refusé d’ouvrir la conversation/.test(lc[`${P1}-${ART}`].raison) && /\(400\)/.test(lc[`${P1}-${ART}`].raison) && !(C.fond.store.vrmVcFavFaits || {})[`${P1}-${ART}`] && jamaisNu(rc.f), 'V12 · sa rangée dit pourquoi (« refusé d’ouvrir la conversation (400) ») ; rien n’est noté envoyé', JSON.stringify(lc[`${P1}-${ART}`]));
    dit(!nb(C, 'token') || C.ch.appels.findIndex((a) => a.e === 'token') > C.ch.appels.findIndex((a) => a.e === 'channel' && a.b.includes(P2)), 'V12 · refusée : ni jeton, ni fil, ni message pour cette personne');
    // d. deux refus de suite : ce n'est plus la personne, la série s'arrête (le reste n'est pas contacté).
    const D = systeme({ statutChannel: (c) => (c.buyerId === '39999999' ? 200 : 400) }); await D.ch.ws(URL_WS);
    await pret3(D, [P1, P2, P3]); await apprendre(D);
    const rd = await envoyer(D, [P1, P2, P3]);
    dit(rd.f && rd.f.fin === 'arret' && D.ch.appels.filter((a) => a.e === 'channel' && !a.b.includes('39999999')).length === 2 && nb(D, 'message') === 0 && /deux conversations de suite/.test(rd.f.raison) && /recharge la page/i.test(rd.f.raison), 'V12 · deux conversations refusées de suite : la série s’arrête, la troisième n’est pas ouverte, le geste est dit', JSON.stringify(rd.f));
    // e. la clé de la messagerie refusée (400 au token) : dit, rien ne part.
    const E = systeme({ statutToken: 400 }); await E.ch.ws(URL_WS);
    await pret3(E, [P1]);
    const re = await envoyer(E, [P1]);
    dit(nb(E, 'message') === 0 && re.f && re.f.fin === 'arret' && /clé de sa messagerie/.test(re.f.raison) && /\(400\)/.test(re.f.raison) && jamaisNu(re.f), 'V12 · la clé de la messagerie refusée (400) : rien ne part, « recharge la page » dit', JSON.stringify(re.f));
    // f. les gardes ne bougent pas : un 403 sur la conversation pose la pause et arrête tout (jamais « sautée »).
    const G = systeme({ statutChannel: () => 403 }); await G.ch.ws(URL_WS);
    await pret3(G, [P1, P2]);
    const rg = await envoyer(G, [P1, P2]);
    dit(G.fond.store.vrmPauseVc && rg.f && rg.f.fin === 'arret' && nb(G, 'channel') === 1 && rg.f.sautes === 0, 'V12 · un 403 reste un ARRÊT avec pause (jamais une personne sautée)', JSON.stringify({ f: rg.f, p: G.fond.store.vrmPauseVc }));
    // g. une panne de Vestiaire (500) n'est pas un refus de CETTE personne : la série s'arrête, personne n'est « sautée ».
    const H5 = systeme({ statutChannel: () => 500 }); await H5.ch.ws(URL_WS);
    await pret3(H5, [P1, P2]);
    const rh = await envoyer(H5, [P1, P2]);
    dit(rh.f && rh.f.fin === 'arret' && nb(H5, 'channel') === 1 && rh.f.sautes === 0 && nb(H5, 'message') === 0, 'V12 · une panne de Vestiaire (500) sur la conversation : la série s’ARRÊTE, la personne suivante n’est pas tentée', JSON.stringify(rh.f));
    // h. LA CAUSE la plus probable chez Julien (Mac Chrome) : la connexion Stream de la page n'a donné aucun signe de vie depuis
    //    5 min (veille, onglet gelé) et Stream l'a oubliée ⇒ VRM ouvre SA connexion AVANT de lire le fil : UNE lecture, aucun 400.
    const Hs = systeme(); Hs.ch.etat.wsConn = 'conn-page-endormie'; await Hs.ch.ws(URL_WS);
    Hs.ch.etat.connsMortes = ['conn-page-endormie']; Hs.ch.etat.wsConn = 'conn-vrm-neuve';
    await pret3(Hs, [P1]);
    Hs.ch.etat.decalPage = 5 * 60000;
    const rs = await envoyer(Hs, [P1]);
    const ws5 = Hs.ch.appels.filter((a) => a.e === 'watch').map((a) => new URL(a.u).searchParams.get('connection_id'));
    dit(rs.f && rs.f.fin === 'fini' && rs.f.faits === 1 && nb(Hs, 'message') === 1 && JSON.stringify(ws5) === JSON.stringify(['conn-vrm-neuve']) && Hs.ch.wsCrees.length === 2, 'V12 · connexion de la page sans signe de vie depuis 5 min : VRM ouvre SA connexion AVANT le fil — une seule lecture, aucun 400, le message PART', JSON.stringify({ f: rs.f, ws5, ws: Hs.ch.wsCrees.length }));
    // i. la connexion de la page vivante (signe de vie récent) : elle sert telle quelle, aucune autre connexion.
    const Hv = systeme(); Hv.ch.etat.wsConn = 'conn-page-vive'; await Hv.ch.ws(URL_WS);
    await pret3(Hv, [P1]); Hv.ch.etat.decalPage = 20000;
    const rv = await envoyer(Hv, [P1]);
    dit(rv.f && rv.f.faits === 1 && Hv.ch.wsCrees.length === 1 && Hv.ch.appels.filter((a) => a.e === 'watch').every((a) => new URL(a.u).searchParams.get('connection_id') === 'conn-page-vive'), 'V12 · connexion de la page vivante (signe de vie il y a 20 s) : elle sert, VRM n’en ouvre pas d’autre', JSON.stringify({ f: rv.f, ws: Hv.ch.wsCrees.length }));
    // j. le DIAGNOSTIC (Santé du panneau) : le dernier refus — étape, adresse en MODÈLE, code HTTP, code d'erreur du serveur —
    //    sans aucun identifiant de personne, d'article, ni pseudo ; la rangée dit « refus » en court, la série porte le geste.
    const sB = await B.panneau('santeCarte');
    const dB = sB && sB.vcFavDiag;
    dit(dB && dB.etape === 'watch' && dB.statut === 400 && dB.code === '4' && /^POST stream \/channels\/messaging\/\{conversation\}\/query \(watch\)$/.test(dB.chemin) && /channel › token › watch › stream › watch/.test(dB.etapes), 'V12 · Santé : le dernier refus — étape « watch », adresse en modèle, HTTP 400, code Stream 4, étapes faites', JSON.stringify(dB));
    const sC = await C.panneau('santeCarte');
    const dC = sC && sC.vcFavDiag;
    dit(dC && dC.etape === 'channel' && dC.statut === 400 && dC.code === 'bad_request' && dC.chemin === 'POST apiv2 /chat/channel/', 'V12 · Santé : un refus apiv2 — « POST apiv2 /chat/channel/ », HTTP 400, code « bad_request »', JSON.stringify(dC));
    const tout = JSON.stringify([dB, dC]);
    dit(![MOI, P1, P2, P3, ART, PSEUDO, JETON, CLE, 'conn-'].some((x) => tout.includes(x)), 'V12 · Santé : aucun identifiant (compte, personne, article), aucun pseudo, aucun jeton ni connexion', tout);
    const lcB = (B.fond.store.vrmVcFavFile && B.fond.store.vrmVcFavFile.suivi) || {};
    dit(lcB.geste === 'recharger' && Object.values(lcB.lignes || {}).some((l) => l.court === 'messagerie'), 'V12 · la série arrêtée porte son geste (« recharger ») ; la rangée refusée dit son étape en court (« messagerie », 5.690) — refus » en court', JSON.stringify({ g: lcB.geste, l: lcB.lignes }));
  }
  // ── V15 / V16 (5.690, 17 déc. — mesuré : `panel_diag_capture.vc_fav_channel_400 = 3`, la toute PREMIÈRE requête de la série,
  //    `POST apiv2 /chat/channel/` avec le corps du 28 nov., refusée 400 avant tout message ; la page, elle, ouvre ses
  //    conversations en 200 — `vc_recon` : `POST /chat/channel/ → 200`). Le faux Vestiaire n'accepte QUE la forme de la page
  //    (identifiants en nombres, adresse avec ses paramètres, un en-tête à elle) — formes inventées, valeurs inventées.
  {
    const URL_WS = `wss://chat.stream-chat.com/connect?json=%7B%7D&api_key=${CLE}&authorization=jwt-de-la-page&stream-auth-type=jwt`;
    const pret3 = async (X, personnes) => {
      await X.ch.page('GET', `${API}/users/me${Q}`, { 'x-vc-auth': SECRET }); await X.ch.page('GET', URL_LISTE, { 'x-vc-auth': SECRET }); await attendre(60);
      X.ch.etat.cloche = personnes.map((p) => carteAime(p, ART));
      X.fond.lignes.vrm_crm_exclus = { liste: [] };
      X.fond.lignes.main = Object.assign({}, X.fond.lignes.main || {}, { vrm_articles_sites: { ['Vestiaire:' + ART]: { min: '230' } } });
      await X.panneau('vcFavLire'); await X.panneau('vcFavListe');
    };
    const envoyer = async (X, ps) => { const r = await X.panneau('vcFavEnvoyer', { cles: ps.map((p) => `${p}-${ART}`), confirme: true }); const f = await finEnvoi(X); return { r, f }; };
    const nb = (X, e) => X.ch.appels.filter((a) => a.e === e).length;
    const motsCourt = (() => { const m = /vf_court_canal: \{ fr: ["']([^"']*)["']/.exec(fs.readFileSync(F.ui, 'utf8')); return m ? m[1].split(/\s+/).filter((w) => w && w !== '·').length : 99; })();
    // V15 : la forme mesurée refusée (400), aucune recette de la page : la série s'arrête à la PREMIÈRE personne, rien n'est
    //       parti, la rangée dit l'étape et LE geste en ≤ 8 mots.
    const A = systeme({ statutChannel: () => 400 }); await A.ch.ws(URL_WS);
    await pret3(A, [P1, P2, P3]);
    const ra = await envoyer(A, [P1, P2, P3]);
    const la = (ra.f && ra.f.lignes) || {};
    dit(ra.f && ra.f.fin === 'arret' && nb(A, 'channel') === 1 && nb(A, 'message') === 0 && ra.f.faits === 0, 'V15 · conversation refusée (400) sans recette de la page : arrêt à la PREMIÈRE personne, rien ne part, les autres pas tentées', JSON.stringify({ f: ra.f, c: nb(A, 'channel') }));
    dit(la[`${P1}-${ART}`] && la[`${P1}-${ART}`].court === 'canal' && /cloche/.test(String(ra.f.raison || '')) && /rien n’est parti/.test(String(ra.f.raison || '')), 'V15 · la rangée dit l’étape (« canal ») et le geste : ouvrir UN j’aime dans la cloche', JSON.stringify({ l: la[`${P1}-${ART}`], r: ra.f && ra.f.raison }));
    dit(motsCourt <= 8, 'V15 · le geste court tient en 8 mots au plus', motsCourt);
    // V16 : la forme de la PAGE.
    const ENT_PAGE = 'x-vc-chat', VAL_PAGE = 'jeton-chat-page-invente';
    const formePage = (c, u, h) => (c && c.buyer && typeof c.buyer.id === 'number' && c.product && typeof c.product.id === 'number' && /[?&]isoCountry=FR(&|$)/.test(u) && h && h[ENT_PAGE] === VAL_PAGE ? 200 : 400);
    const apprendre = (X) => X.ch.pageOuvre(`${API}/chat/channel/?isoCountry=FR&x-siteid=1`, { 'x-vc-auth': SECRET, [ENT_PAGE]: VAL_PAGE }, { buyer: { id: 39999999 }, product: { id: Number(ART) }, seller: { id: Number(MOI) } });
    //  a. avant d'avoir vu la page ouvrir une conversation : refus 400 à l'ouverture, le geste est donné.
    const B = systeme({ statutChannel: formePage }); await B.ch.ws(URL_WS);
    await pret3(B, [P1, P2]);
    const rb = await envoyer(B, [P1, P2]);
    dit(rb.f && rb.f.fin === 'arret' && nb(B, 'message') === 0 && /cloche/.test(String(rb.f.raison || '')), 'V16 · forme de la page pas encore vue : refus 400 à l’ouverture, rien ne part, « ouvre UN j’aime dans la cloche »', JSON.stringify(rb.f));
    //  b. la page ouvre UNE conversation (son clic dans la cloche) : VRM rejoue SA forme — chaque message part, relu, « envoyé ».
    const C = systeme({ statutChannel: formePage }); await C.ch.ws(URL_WS);
    await pret3(C, [P1, P2]); await apprendre(C);
    const recette = JSON.stringify(C.ch.stockPage);
    const rc = await envoyer(C, [P1, P2]);
    const canaux = C.ch.appels.filter((a) => a.e === 'channel' && !/39999999/.test(a.b));
    dit(rc.f && rc.f.fin === 'fini' && rc.f.faits === 2 && nb(C, 'message') === 2, 'V16 · après la conversation ouverte par la page : les deux messages PARTENT', JSON.stringify({ f: rc.f, c: canaux.map((a) => [a.u, a.b]) }));
    dit(canaux.length === 2 && canaux.every((a) => { const b = JSON.parse(a.b); return typeof b.buyer.id === 'number' && /isoCountry=FR/.test(a.u) && a.h && a.h[ENT_PAGE] === VAL_PAGE; }) && canaux.some((a) => JSON.parse(a.b).buyer.id === Number(P1)) && canaux.some((a) => JSON.parse(a.b).buyer.id === Number(P2)), 'V16 · l’ouverture rejoue la forme de la page (nombres, ses paramètres, son en-tête) avec CETTE personne et CET article', JSON.stringify(canaux.map((a) => [a.u, a.b])));
    const seqC = C.ch.appels.filter((a) => a.e !== 'autre' && a.e !== 'cloche' && a.e !== 'channel').map((a) => a.e);
    dit(seqC.filter((e) => e === 'message').length === 2 && seqC.lastIndexOf('messages') > seqC.lastIndexOf('message'), 'V16 · chaque message est RELU dans le fil après l’envoi (« envoyé » seulement relu)', JSON.stringify(seqC));
    dit(/\$vrm/.test(recette) && ![MOI, ART, '39999999', P1, P2, VAL_PAGE, SECRET].some((x) => recette.includes(x)), 'V16 · la recette gardée dans la page ne contient AUCUN identifiant ni valeur d’en-tête (des noms seulement)', recette);
    //  c. le message ne se relit pas dans le fil : jamais « envoyé ».
    const D = systeme({ statutChannel: formePage, perdus: true }); await D.ch.ws(URL_WS);
    await pret3(D, [P1]); await apprendre(D);
    const rd = await envoyer(D, [P1]);
    const fd = (D.fond.store.vrmVcFavFaits || {})[`${P1}-${ART}`];
    dit(nb(D, 'message') === 1 && rd.f && rd.f.faits === 0 && (!fd || fd.etat !== 'envoye') && /confirm/.test(String(rd.f.raison || '')), 'V16 · message pas relu dans le fil : « pas confirmé », jamais « envoyé »', JSON.stringify({ f: rd.f, fd }));
  }
  // ── V13 (5.621, Julien : « Un acheteur » sur chaque rangée, deux rangées du même article sans dire qui) : le pseudo vient de SA
  //    page — la cloche lue AU PASSAGE (pas seulement « Relire »), la conversation que Vestiaire ouvre ; il reste dans CE navigateur.
  {
    const Pz = systeme(); await Pz.ch.page('GET', `${API}/users/me${Q}`); await Pz.ch.page('GET', URL_LISTE); await attendre(60);
    Pz.fond.lignes.vrm_crm_exclus = { liste: [] };
    const carteNom = (p, nom) => Object.assign(carteAime(p, ART), { textBody: `${nom} vient d’aimer votre pièce, envoyez lui un message !` });
    // la PAGE lit sa cloche (le cas ordinaire : ouvrir la cloche, son profil) — aucun « Relire »
    const clocheUrl = `${API}/notification-feed/v2?offset=0&limit=60&category=updates&${Q.slice(1)}`;
    Pz.ch.etat.cloche = [carteNom(P1, 'amie_du_banc'), carteNom(P2, 'Marie D.'), carteAime(P3, ART)];
    await Pz.ch.page('GET', clocheUrl); await attendre(200);
    const psz = Pz.fond.store.vrmVcFavPseudos || {};
    const Lz = await Pz.panneau('vcFavListe');
    const pz = Object.fromEntries(((Lz && Lz.rangees) || []).map((x) => [x.acheteur, x.pseudo]));
    dit(psz[P1] === 'amie_du_banc' && psz[P2] === 'Marie D.' && pz[P1] === 'amie_du_banc' && pz[P2] === 'Marie D.' && pz[P3] === PSEUDO, 'V13 · la cloche lue AU PASSAGE par la page donne le pseudo de chaque personne (une espace permise) — sans « Relire »', JSON.stringify({ psz, pz }));
    const bz = JSON.stringify(Pz.fond.lignes.vc_aimes || {}) + JSON.stringify(Object.keys(Pz.fond.lignes).filter((k) => /capte_journal|vc_aimes/.test(k)).map((k) => Pz.fond.lignes[k]));
    dit(!!Pz.fond.lignes.vc_aimes && ![P1, P2, P3, 'amie_du_banc', 'Marie D.', PSEUDO].some((x) => bz.includes(x)), 'V13 · la base ne reçoit toujours ni pseudo ni identifiant de personne (des nombres par article)', bz.slice(0, 300));
    // la conversation ouverte par Vestiaire nomme la personne (même identifiant) : son nom est gardé, il remplace « Un acheteur »
    const Qn = systeme({ pseudoCanal: { [P1]: 'nom_de_la_conv' } }); await Qn.ch.ws(`wss://chat.stream-chat.com/connect?json=%7B%7D&api_key=${CLE}&authorization=jwt&stream-auth-type=jwt`);
    await Qn.ch.page('GET', `${API}/users/me${Q}`); await Qn.ch.page('GET', URL_LISTE); await attendre(60);
    Qn.ch.etat.cloche = [Object.assign(carteAime(P1, ART), { textBody: 'Quelqu’un vient d’aimer votre pièce !' })];
    Qn.fond.lignes.vrm_crm_exclus = { liste: [] };
    await Qn.panneau('vcFavLire'); const Lq0 = await Qn.panneau('vcFavListe');
    await Qn.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`], confirme: true }); await finEnvoi(Qn);
    const Lq = await Qn.panneau('vcFavListe');
    const r0 = ((Lq0 && Lq0.rangees) || [])[0] || {}, r1 = ((Lq && Lq.rangees) || [])[0] || {};
    dit(r0.pseudo === '' && r1.pseudo === 'nom_de_la_conv' && (Qn.fond.store.vrmVcFavPseudos || {})[P1] === 'nom_de_la_conv', 'V13 · la conversation ouverte par Vestiaire (`data.buyer`, même identifiant) donne le nom ; jamais un mot pris pour un pseudo (« Quelqu’un »)', JSON.stringify({ avant: r0.pseudo, apres: r1.pseudo }));
  }
  // ── V14 (5.621, `robotlu`) : le robot de la page reçoit ce que chaque lecture a ÉCRIT (des nombres) — les j'aime compris.
  {
    const R = systeme(); await R.ch.page('GET', `${API}/users/me${Q}`); await R.ch.page('GET', URL_LISTE); await attendre(60);
    R.ch.etat.cloche = [carteAime(P1, ART), carteAime(P2, ART)];
    await R.ch.page('GET', `${API}/notification-feed/v2?offset=0&limit=60&category=updates&${Q.slice(1)}`); await attendre(200);
    const lus = (R.fond.store.vrmRobotLus || []).filter((x) => x.p === 'vestiaire');
    const ai = lus.find((x) => x.s === 'aimes');
    dit(ai && ai.c === MOI && ai.lus === 2 && ai.nv === 2, 'V14 · j’aime lus au passage et ÉCRITS : le robot reçoit « 2 j’aime, 2 nouveaux », compte de la page', JSON.stringify(lus));
    dit(!JSON.stringify(R.fond.store.vrmRobotLus || []).match(new RegExp([P1, P2, PSEUDO].join('|'))), 'V14 · des nombres seulement : ni identifiant ni pseudo dans ce que le robot reçoit', JSON.stringify(R.fond.store.vrmRobotLus));
    const nAvant = (R.fond.store.vrmRobotLus || []).length;
    await R.ch.page('GET', `${API}/notification-feed/v2?offset=0&limit=60&category=updates&${Q.slice(1)}`); await attendre(200);
    dit((R.fond.store.vrmRobotLus || []).length === nAvant, 'V14 · la même cloche relue (rien de nouveau, rien écrit) : rien de plus à dire', JSON.stringify(R.fond.store.vrmRobotLus));
    const an = (R.fond.store.vrmRobotLus || []).find((x) => x.s === 'annonces');
    dit(an && an.c === MOI && an.lus >= 1 && (an.nv === null || Number.isInteger(an.nv)), 'V14 · les annonces écrites (lecture de la page) : dites aussi, « pas su » = null à la 1re lecture', JSON.stringify(an));
    const KO = systeme(); await KO.ch.page('GET', `${API}/users/me${Q}`); await attendre(60);
    const up = KO.fond.ctx.supabaseUpsert; KO.fond.ctx.supabaseUpsert = async (t, rows, c) => (rows && rows[0] && rows[0].id === 'vc_aimes' ? false : up(t, rows, c));
    KO.ch.etat.cloche = [carteAime(P1, ART)];
    await KO.ch.page('GET', `${API}/notification-feed/v2?offset=0&limit=60&category=updates&${Q.slice(1)}`); await attendre(200);
    dit(!(KO.fond.store.vrmRobotLus || []).some((x) => x.s === 'aimes'), 'V14 · la base refuse l’écriture : le robot ne dit RIEN des j’aime (jamais « dans VRM » sans écriture acceptée)', JSON.stringify(KO.fond.store.vrmRobotLus));
  }
  // ── V9 : l'app.
  const app = fs.readFileSync(F.app, 'utf8');
  // ── V17 (5.711, 19 déc., Julien : « ça n'a jamais marché, ça ne propose rien ») — mesuré sur la base : les j'aime portaient
  //    sur des articles jamais relus par « Mes articles » ; le panneau les taisait. La page relit « Mes articles » EN ENTIER, à
  //    l'adresse qu'ELLE a demandée (seul `offset` change), et les j'aime apparaissent ; le message proposé est signalé « défaut ».
  {
    const ART3 = '66669055';
    const tout = Array.from({ length: 60 }, (_, i) => annonce(i === 55 ? ART3 : String(66669000 + i), 10000 + i * 100));
    const W = systeme({ listeTout: tout });
    await W.ch.page('GET', `${API}/users/me${Q}`, { 'x-vc-auth': SECRET }); await attendre(30);
    await W.ch.page('GET', URL_LISTE, { 'x-vc-auth': SECRET }); await attendre(80);       // SA page : la 1re page seulement (48)
    W.ch.etat.cloche = [carteAime(P1, ART3)];
    W.fond.lignes.vrm_crm_exclus = { liste: [] };
    await W.panneau('vcFavLire');
    const L0 = await W.panneau('vcFavListe');
    dit(L0 && L0.ok && L0.sansArticle === 1 && !(L0.rangees || []).some((x) => x.produit === ART3), 'V17 · avant : le j’aime d’un article de la page 2 est compté « pas encore lu » (sansArticle = 1), pas montré', JSON.stringify(L0 && { s: L0.sansArticle, n: L0.total }));
    dit(L0 && L0.reglages && L0.reglages.defaut === true && L0.reglages.versions.length === 1, 'V17 · rien d’écrit par lui : le message proposé est marqué « défaut » (le panneau le montre dans SA langue)', JSON.stringify(L0 && L0.reglages));
    const n0 = W.ch.appels.length;
    const RA = await W.panneau('vcFavAnnonces');
    const lec = W.ch.appels.slice(n0).filter((a) => /product-listings/.test(a.u));
    const memeAdresse = lec.every((a) => { const x = new URL(a.u), y = new URL(URL_LISTE); x.searchParams.delete('offset'); y.searchParams.delete('offset'); return x.href === y.href; });
    dit(RA && RA.ok === true && RA.lus === 60 && lec.length === 2 && /offset=0/.test(lec[0].u) && /offset=48/.test(lec[1].u) && memeAdresse && lec.every((a) => a.m === 'GET' && a.h['x-vc-auth'] === SECRET && a.cred === 'include'),
      'V17 · « Relire mes articles » : la PAGE relit Mes articles en entier (offset 0 puis 48), à SON adresse, SES en-têtes, une GET à la fois', JSON.stringify({ RA, u: lec.map((a) => a.u.replace(API, '')) }));
    dit(W.ch.appels.slice(n0).every((a) => a.m === 'GET'), 'V17 · relire n’écrit rien chez Vestiaire', JSON.stringify(W.ch.appels.slice(n0).filter((a) => a.m !== 'GET').map((a) => a.e)));
    const L1 = await W.panneau('vcFavListe');
    const r1 = (L1 && L1.rangees || []).find((x) => x.cle === `${P1}-${ART3}`);
    dit(L1 && L1.sansArticle === 0 && r1 && r1.cochable === true && r1.prix === 155, 'V17 · après : la personne apparaît, cochable, article et prix lus', JSON.stringify(L1 && { s: L1.sansArticle, r1 }));
    const S0 = systeme({ listeTout: tout });
    await S0.ch.page('GET', `${API}/users/me${Q}`, { 'x-vc-auth': SECRET }); await attendre(30);
    const k0 = S0.ch.appels.length;
    const R0 = await S0.panneau('vcFavAnnonces');
    dit(R0 && R0.ok === false && R0.code === 'liste-pas-vue' && /Mes articles/.test(R0.raison) && !S0.ch.appels.slice(k0).some((a) => /product-listings/.test(a.u)), 'V17 · la page n’a jamais demandé Mes articles : AUCUNE adresse devinée, le geste dit (« ouvre Mes articles »)', JSON.stringify(R0));
    const P429 = systeme({ listeTout: tout, statutListe: 429 });
    await P429.ch.page('GET', `${API}/users/me${Q}`, { 'x-vc-auth': SECRET }); await attendre(30);
    P429.ch.etat.statutListe = 200; await P429.ch.page('GET', URL_LISTE, { 'x-vc-auth': SECRET }); await attendre(60); P429.ch.etat.statutListe = 429;
    const R4 = await P429.panneau('vcFavAnnonces');
    dit(R4 && R4.ok === false && R4.code === 'vc-pause' && P429.fond.store.vrmPauseVc, 'V17 · 429 de Vestiaire en relisant : pause posée, rien d’autre', JSON.stringify({ R4, p: P429.fond.store.vrmPauseVc }));
  }
  // ── V18 (20 déc., Julien : « ça s'appelle pas des favoris, c'est des personnes intéressées, dans la cloche » ; « l'extension doit
  //    être intelligente et s'adapter ») — les cartes « intéressé » reconnues par leur FORME ; une adresse renommée (et une forme
  //    un peu changée) est RÉAPPRISE et relue ; un SOSIE (une liste des articles d'AUTRES vendeurs) n'est ni rangé ni appris ;
  //    une adresse qui ne répond plus est oubliée et dite. Le cas de Julien d'abord : la forme MESURÉE dans sa base (lien
  //    `productLink.mobile` « …channelId=…like_item… », AUCUN champ `deeplink`, texte « vient d’aimer votre pièce »).
  {
    const P5 = '30000005', P6 = '30000006', AUTRE = '99990001';
    const ADR_V3 = `${API}/notifications/feed/v3${Q}&kind=updates&offset=0&limit=30`;
    const ADR_SOSIE = `${API}/community/feed${Q}&offset=0&limit=30`;
    const carteMesuree = (personne, article) => ({ id: 'm' + personne, date: '2026-12-19T21:00:00', type: 'notificationFeed', status: 'seen', category: 'updates', cardType: 'profile_text_product', cardTypeV2: 'default',
      textBody: 'quelqu_un vient d’aimer votre pièce, envoyez lui un message !', eventType: 'custom_community',
      productLink: { url: '', path: '', mobile: `com.vestiairecollective.vestiaire://action?type=buyerSellerChat&productId=${article}&channelId=${personne}-${article}&utm_campaign=Community_like_item_NC_NEW`, meta: { type: 'chat', data: { id: `${personne}-${article}` } } } });
    // La forme « un peu changée » : `results[]`, `event_type`, `product_link` sans méta (l'identité dans `channelId=`), texte « intéressé ».
    const carteV3 = (personne, article) => ({ id: 'v3' + personne, date: '2026-12-20T20:00:00', event_type: 'community_interest', text: 'Une personne est intéressée par votre article',
      product_link: { mobile: `com.vestiairecollective.vestiaire://action?type=buyerSellerChat&productId=${article}&channelId=${personne}-${article}` } });
    const etatV3 = { statut: 200 };
    const R = systeme({ routesPlus: (m, u) => {
      if (u.startsWith(`${API}/notifications/feed/v3`)) { const off = Number(new URL(u).searchParams.get('offset')) || 0; return etatV3.statut === 200 ? { status: 200, body: { results: off ? [] : [carteV3(P5, ART)], meta: { count: 1 } } } : { status: etatV3.statut, body: { message: 'non' } }; }
      if (u.startsWith(`${API}/community/feed`)) return { status: 200, body: { results: [carteV3(P6, AUTRE)] } };
      return null;
    } });
    await pret(R);
    R.fond.store.vrmRobotLus = [];
    // (a) SON cas : la cloche de la page, forme mesurée.
    R.ch.etat.cloche = [carteMesuree(P1, ART)];
    await R.ch.page('GET', `${API}/notification-feed/v2${Q}&offset=0&limit=60&category=updates`, { 'x-vc-auth': SECRET }); await attendre(120);
    const locA = R.fond.store.vrmVcAimes || {};
    dit(locA[ART] && (P1 in locA[ART]), 'V18 · SON cas : la carte mesurée (lien `mobile`, sans `deeplink`) est une personne intéressée, rangée par {acheteur}-{article}', JSON.stringify(Object.keys(locA[ART] || {})));
    const dits = (R.fond.store.vrmRobotLus || []).filter((x) => x.s === 'aimes');
    dit(dits.length >= 1 && dits[dits.length - 1].lus >= 1, 'V18 · le robot dit les personnes intéressées lues (nombres de l’écriture acceptée)', JSON.stringify(R.fond.store.vrmRobotLus));
    // (b) Vestiaire renomme l'adresse et change un peu la forme : la page la demande, VRM la reconnaît et l'apprend.
    await R.ch.page('GET', ADR_V3, { 'x-vc-auth': SECRET }); await attendre(150);
    const locB = R.fond.store.vrmVcAimes || {};
    const rec = R.fond.store.vrmVcClocheRecette;
    dit(locB[ART] && (P5 in locB[ART]), 'V18 · adresse renommée + forme changée : la carte est reconnue par sa forme et rangée', JSON.stringify(Object.keys(locB[ART] || {})));
    dit(rec && rec.compte === MOI && /\/notifications\/feed\/v3\?/.test(rec.adresse) && /offset=\{offset\}/.test(rec.adresse) && !/offset=0/.test(rec.adresse), 'V18 · la nouvelle adresse est APPRISE (modèle, seul `{offset}` variable, compte de l’onglet)', JSON.stringify(rec));
    dit((R.fond.store.vrmRobotLus || []).some((x) => x.s === 'avis' && x.a === 'cloche_reapprise'), 'V18 · le robot le dit en une ligne (« adresse réapprise »)', JSON.stringify(R.fond.store.vrmRobotLus));
    // (c) un SOSIE : même forme, articles d'un AUTRE vendeur ⇒ ni rangé, ni appris.
    await R.ch.page('GET', ADR_SOSIE, { 'x-vc-auth': SECRET }); await attendre(150);
    const locC = R.fond.store.vrmVcAimes || {};
    dit(!locC[AUTRE] && R.fond.store.vrmVcClocheRecette && /feed\/v3/.test(R.fond.store.vrmVcClocheRecette.adresse), 'V18 · un sosie (les articles d’autres vendeurs) n’est NI rangé NI appris', JSON.stringify({ autre: locC[AUTRE] || null, rec: R.fond.store.vrmVcClocheRecette }));
    // (d) « Relire » la cloche : à l'adresse apprise, une GET, SES en-têtes, budget de lecture.
    const n1 = R.ch.appels.length;
    const RL = await R.panneau('vcFavLire');
    const lus = R.ch.appels.slice(n1);
    dit(RL && RL.ok === true && lus.length >= 1 && lus.every((a) => a.m === 'GET' && a.u.startsWith(`${API}/notifications/feed/v3`) && a.h['x-vc-auth'] === SECRET) && /offset=0/.test(lus[0].u) && !lus.some((a) => /notification-feed\/v2/.test(a.u)),
      'V18 · « Relire la cloche » relit l’adresse APPRISE (GET, en-têtes de la page), plus l’ancienne', JSON.stringify({ RL, u: lus.map((a) => a.m + ' ' + a.u.replace(API, '')) }));
    // (e) l'adresse apprise ne répond plus : oubliée, dite, le geste (ouvrir la cloche) ; aucune pause inventée.
    etatV3.statut = 404;
    const RK = await R.panneau('vcFavLire'); await attendre(80);
    dit(RK && RK.ok === false && RK.code === 'cloche-illisible' && /cloche/.test(RK.raison) && !R.fond.store.vrmVcClocheRecette && !R.fond.store.vrmPauseVc, 'V18 · adresse qui ne répond plus (404) : oubliée, le geste dit, aucune pause', JSON.stringify({ RK, rec: R.fond.store.vrmVcClocheRecette, p: R.fond.store.vrmPauseVc }));
    dit((R.fond.store.vrmRobotLus || []).some((x) => x.s === 'avis' && x.a === 'cloche_illisible'), 'V18 · le robot dit « cloche illisible : ouvre-la une fois »', JSON.stringify(R.fond.store.vrmRobotLus));
    // (les conversations `vc_messages` portent leur identifiant de conversation, comme avant ; ici : le résumé des intéressés et l'adresse)
    const base = JSON.stringify(R.fond.lignes.vc_aimes || {}), tout = JSON.stringify(R.fond.lignes);
    dit(R.fond.lignes.vc_aimes && ![P1, P5, P6].some((p) => base.includes(p)) && !tout.includes('feed/v3') && !tout.includes(AUTRE), 'V18 · la base ne reçoit ni identifiant de personne, ni adresse apprise, ni l’article du sosie', Object.keys(R.fond.lignes).filter((k) => [P1, P5, P6, 'feed/v3'].some((p) => JSON.stringify(R.fond.lignes[k]).includes(p))).map((k) => k + ':' + [P1, P5, P6, 'feed/v3'].filter((p) => JSON.stringify(R.fond.lignes[k]).includes(p))).join(' '));
  }
  // ── V19 (23 déc., `pannesext`, « aucune action en double, garanti ») : le worker meurt ENTRE l'envoi du message et l'accusé
  //    de Vestiaire (la réponse ne revient jamais). Un fond NEUF, même stockage, reprend la série : la personne en vol passe
  //    « à vérifier » (rien ne lui est renvoyé), la suivante part une fois.
  {
    const A = systeme(); await pret(A); await A.panneau('vcFavLire'); await A.panneau('vcFavListe');
    A.ch.etat.messageSansAccuse = true;
    const rA = await A.panneau('vcFavEnvoyer', { cles: [`${P1}-${ART}`, `${P2}-${ART}`], confirme: true });
    for (let i = 0; i < 800 && !A.ch.appels.some((x) => x.e === 'message'); i++) await attendre(10);
    await attendre(50);
    const enVol = copie(A.fond.store);
    // La mort du worker : le fond A ne fait plus rien (ni lecture de sa file, ni écriture).
    A.fond.ctx.lireFileVcFav = async () => null; A.fond.ctx.noterFaitVcFav = async () => true; A.fond.ctx.poserFileVcFav = async () => true;
    const B = systeme(); await pret(B); await B.panneau('vcFavLire');
    for (const k of Object.keys(enVol)) B.fond.store[k] = copie(enVol[k]);
    await B.fond.ctx.reprendreVcFav();
    const eB = await finEnvoi(B);
    const msgs = (S, p) => S.ch.appels.filter((x) => x.e === 'message' && (/channels\/messaging\/([\w-]+)\//.exec(x.u) || [])[1] === `${p}-${ART}`).length;
    const fa = B.fond.store.vrmVcFavFaits || {};
    dit(rA && rA.ok === true && (enVol.vrmVcFavFaits || {})[`${P1}-${ART}`] && enVol.vrmVcFavFaits[`${P1}-${ART}`].etat === 'envoi' && msgs(A, P1) + msgs(B, P1) === 1 && fa[`${P1}-${ART}`] && fa[`${P1}-${ART}`].etat === 'incertain',
      'V19 · worker tué entre l’envoi et l’accusé : UN seul message à cette personne ; elle passe « à vérifier », rien ne lui est renvoyé', JSON.stringify({ rA, a: msgs(A, P1), b: msgs(B, P1), fait: fa[`${P1}-${ART}`], avant: (enVol.vrmVcFavFaits || {})[`${P1}-${ART}`] }));
    const lg = eB && eB.lignes && eB.lignes[`${P1}-${ART}`];
    dit(msgs(A, P2) + msgs(B, P2) <= 1 && lg && lg.etat === 'incertain' && /regarde la conversation/.test(lg.raison || ''), 'V19 · c’est DIT sur sa rangée (« regarde la conversation avant de recommencer ») ; la suivante n’a reçu qu’au plus un message (la discrétion la retient ici)', JSON.stringify({ p2: msgs(B, P2), lg, fin: eB && eB.fin, raison: eB && eB.raison, l2: eB && eB.lignes && eB.lignes[`${P2}-${ART}`] }));
  }
  dit(/vcfavmessages: '5\.642\.0'/.test(app), 'V9 · l’app connaît la capacité `vcfavmessages` (5.642.0 : refus dits par étape, connexion Stream morte reprise)');
  dit(/robotlu: '5\.642\.0'/.test(app), 'V9 · l’app connaît la capacité `robotlu` (5.642.0 : le robot dit ce que chaque lecture a écrit)');
}

principal().then(() => {
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ messages et offres aux j’aime Vestiaire : protocole, gardes et arrêts tenus');
  process.exit(ko ? 1 : 0);
}).catch((e) => { console.log('❌ audit interrompu :', e && e.stack); process.exit(1); });
