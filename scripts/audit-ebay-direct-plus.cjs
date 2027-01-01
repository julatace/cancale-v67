// ═════════════════════════════════════════════════════════════════════════════
//  eBAY EN DIRECT — LES ÉVÉNEMENTS EN PLUS (23 déc. 2026, lot idees-dix), EXÉCUTÉ.
//        node scripts/audit-ebay-direct-plus.cjs [--src dossier] [--sans-mutation]
//
//  Julien : « tout ce qu'eBay peut annoncer en direct, comme les messages, comme absolument tout ». Le VRAI module
//  (api/_lib/ebay-temps-reel.js : creerTempsReel, creerAbonnementDirect) et les VRAIS textes de notification
//  (api/_lib/ebay-direct-route.js : notifObjet) sont exécutés, dépendances injectées (fausse base en mémoire, faux
//  Trading). Les notifications sont SIGNÉES comme eBay les signe : Base64(MD5(Timestamp + DevID + AppID + CertID)).
//  Formes : la doc Trading (GetMyMessages, GetFeedback, GetItem, BestOffer « BuyerCounterOffer », retours et litiges
//  avec leur n°). ⚠️ NON MESURÉ sur de vraies notifications. Données INVENTÉES.
//
//  Exigé :
//    A. contre-offre, message, retour (ouverture puis étape), litige, fin d'annonce, avis : chacun rangé chez le bon
//       vendeur, UNE notification, la bonne famille de préférences (`cat`), jamais le pseudo de l'acheteur ;
//    B. rejouée ⇒ 200 « doublon », aucune seconde notification ; chaque ÉTAPE d'un retour sonne une fois ;
//    C. un message de la même annonce dans les 2 min (question puis messagerie) ⇒ rangé, muet ;
//    D. l'ouverture d'un retour tait la veille de l'heure (clé `r:{n°}`) ; un avis ne touche pas la veille ;
//    E. sans identité (aucun n°) ⇒ 200 « sans-identite », rien écrit ; signature fausse ⇒ 412 ;
//    F. l'abonnement : le 1er appel ne porte QUE les 4 événements d'origine, le 2e les événements en plus (sans
//       ApplicationDeliveryPreferences) ; un refus du 2e ne fait pas tomber le 1er (« fait », plus:false, retenté) ;
//       la veille de l'heure pose les événements en plus UNE fois sur un compte déjà allumé ; jamais sur un compte
//       qu'il a éteint ;
//    G. (1er janv. 2027) les noms retirés par eBay jamais demandés ; un nom refusé ne coupe plus les autres (un par un,
//       refus noté) ; tout refusé ou panne ⇒ pas de rafale ;
//    M. MUTATIONS sur une copie de api/_lib : extras dans le 1er appel · message double non tu · extras posés sur un
//       compte éteint · contre-offre lue comme offre ⇒ au moins un contrôle ROUGE chacune.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const SANS_MUTATION = process.argv.includes('--sans-mutation');

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + d)); };

const DEV = 'dev-banc', APP = 'app-banc', CERT = 'cert-banc';
const CLES = { devId: DEV, appId: APP, certId: CERT };
const V1 = '11111111-1111-4111-8111-111111111111';
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const EIAS = 'nY+sHZ2PrBmdj6wVnY+sEZ2PrA2dj6wFk4GlAJeEoQ2dj6x9nY+seQ==';
const cleDe = (e) => crypto.createHash('sha256').update('vrm-ebay-compte|' + e).digest('hex').slice(0, 16);
const CLE = cleDe(EIAS);

// (29 déc.) une notification d'eBay = un horodatage à la milliseconde : deux notifications du banc dans la même
// milliseconde porteraient la même signature (la route refuse maintenant un autre corps sous une signature déjà vue).
let _dernierTs = 0;
const tsUnique = () => { _dernierTs = Math.max(Date.now(), _dernierTs + 1); return new Date(_dernierTs).toISOString(); };
function notification(evenement, interieur, ts = tsUnique(), signature) {
  const sig = signature || crypto.createHash('md5').update(ts + DEV + APP + CERT).digest('base64');
  const corps = `<Resp xmlns="urn:ebay:apis:eBLBaseComponents"><Timestamp>${ts}</Timestamp><Ack>Success</Ack><NotificationEventName>${evenement}</NotificationEventName>`
    + `<RecipientUserID>vendeur_banc</RecipientUserID><EIASToken>${EIAS}</EIASToken>${interieur}</Resp>`;
  return '<?xml version="1.0" encoding="UTF-8"?><soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"><soapenv:Header>'
    + `<ebl:RequesterCredentials xmlns:ebl="urn:ebay:apis:eBLBaseComponents"><ebl:NotificationSignature>${sig}</ebl:NotificationSignature></ebl:RequesterCredentials>`
    + `</soapenv:Header><soapenv:Body>${corps}</soapenv:Body></soapenv:Envelope>`;
}
const ITEM = '<Item><ItemID>110012345678</ItemID><Title>Veste en laine taille M</Title><SKU>VRM-42</SKU></Item>';
const X = {
  contre: () => notification('BestOffer', '<BestOfferArray><BestOffer><BestOfferID>5011111111</BestOfferID><BestOfferCodeType>BuyerCounterOffer</BestOfferCodeType><Price currencyID="EUR">45.0</Price><Status>Pending</Status><Buyer><UserID>acheteur_secret</UserID></Buyer></BestOffer></BestOfferArray>' + ITEM),
  question: () => notification('AskSellerQuestion', '<MemberMessage><MemberMessageExchange><Item><ItemID>110012345678</ItemID><Title>Veste en laine taille M</Title></Item><Question><MessageID>7000000001</MessageID><SenderID>acheteur_secret</SenderID><Body>Dispo ?</Body></Question></MemberMessageExchange></MemberMessage>'),
  m2m: (id = '7000000002', item = '110012345678') => notification('MyMessagesM2MMessage', `<Messages><Message><Sender>acheteur_secret</Sender><MessageID>${id}</MessageID><ItemID>${item}</ItemID><ItemTitle>Sac cabas cuir</ItemTitle><Subject>Question</Subject><Text>&lt;p&gt;Bonjour, envoi rapide ?&lt;/p&gt;</Text></Message></Messages>`),
  retour: (ev) => notification(ev, '<ReturnId>5200000001</ReturnId><OrderId>12-34567-89012</OrderId>' + ITEM),
  litige: () => notification('OrderInquiryOpened', '<InquiryId>5300000001</InquiryId>' + ITEM),
  fin: () => notification('ItemUnsold', ITEM),
  avis: () => notification('FeedbackReceived', '<FeedbackDetailArray><FeedbackDetail><CommentingUser>acheteur_secret</CommentingUser><CommentText>Bof</CommentText><CommentType>Negative</CommentType><FeedbackID>9900000001</FeedbackID><ItemID>110012345678</ItemID><ItemTitle>Montre acier</ItemTitle></FeedbackDetail></FeedbackDetailArray>'),
  annule: () => notification('BuyerCancelRequested', '<CancelId>5400000001</CancelId><LegacyOrderId>12-34567-89012</LegacyOrderId>' + ITEM),
  rappel: () => notification('OrderInquiryReminderForEscalation', '<InquiryId>5300000009</InquiryId>' + ITEM),
  sansId: () => notification('ReturnCreated', '<Item><Title>Sans numéro</Title></Item>'),
};

async function charger(racine) {
  const tr = await import(pathToFileURL(path.join(racine, 'api/_lib/ebay-temps-reel.js')).href + '?' + Math.random());
  process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'cle-banc';
  const route = await import(pathToFileURL(path.join(racine, 'api/_lib/ebay-direct-route.js')).href);
  return { tr, notifObjet: route.notifObjet };
}

function fausseBase() {
  const lignes = new Map();
  const k = (id, o) => o + '|' + id;
  lignes.set(k('ebay_direct_routes', NEUTRE), { routes: { ['k:' + CLE]: { owner: V1, cle: CLE, pseudo: 'vendeur_banc', at: 1 } } });
  return {
    lignes, get: (id, o) => lignes.get(k(id, o)),
    lireDonnee: async (id, o) => (lignes.has(k(id, o)) ? JSON.parse(JSON.stringify(lignes.get(k(id, o)))) : null),
    modifierDonnee: async (id, o, fn) => { const avant = lignes.has(k(id, o)) ? JSON.parse(JSON.stringify(lignes.get(k(id, o)))) : null; const apres = fn(avant); if (apres === undefined) return true; lignes.set(k(id, o), apres); return true; },
  };
}

async function batterie(racine) {
  const res = [];
  const d = (c, m, x) => res.push([!!c, m, x]);
  const { tr, notifObjet } = await charger(racine);
  const base = fausseBase();
  const poussees = [];
  const T = tr.creerTempsReel({
    cles: () => CLES, lireDonnee: base.lireDonnee, modifierDonnee: base.modifierDonnee,
    lireComptes: async () => ({ comptes: [{ cle: CLE, pseudo: 'vendeur_banc', principal: true, suffixe: '' }] }),
    comptesActifs: (r) => r.comptes, cleCompteDe: cleDe,
    pousser: async (n) => { poussees.push(n); }, notifObjet,
  });
  const passe = async (xml) => (await T.traiter(xml));
  const tout = () => JSON.stringify(poussees);

  // A + B
  let r = await passe(X.contre());
  d(r.status === 200 && r.body.sorte === 'contreoffre' && poussees.length === 1 && poussees[0].cat === 'offre', 'A. une contre-offre de l\'acheteur ⇒ « contre-offre », une notification Offres', JSON.stringify([r, poussees]));
  r = await passe(X.contre());
  d(r.status === 200 && r.body.doublon === true && poussees.length === 1, 'B. la même contre-offre rejouée ⇒ doublon, aucune seconde notification', JSON.stringify(r));
  r = await passe(X.retour('ReturnCreated'));
  d(r.status === 200 && r.body.sorte === 'retour' && poussees.length === 2 && poussees[1].cat === 'vente' && /Retour demandé/.test(poussees[1].title), 'A. un retour ouvert ⇒ une notification Ventes « Retour demandé »', JSON.stringify(poussees[1]));
  const veille = base.get('ebay_veille', V1) || {};
  d(!!(veille.vus && veille.vus['r:5200000001']), 'D. l\'ouverture du retour tait la veille de l\'heure (clé r:{n°}, la même que la veille)', JSON.stringify(veille));
  r = await passe(X.retour('ReturnShipped'));
  d(r.status === 200 && poussees.length === 3 && /renvoyé/.test(poussees[2].title), 'B. l\'étape suivante du MÊME retour sonne une fois (sa propre clé)', JSON.stringify(poussees[2]));
  r = await passe(X.retour('ReturnShipped'));
  d(r.body.doublon === true && poussees.length === 3, 'B. la même étape rejouée ⇒ muette', JSON.stringify(r));
  r = await passe(X.litige());
  d(r.status === 200 && r.body.sorte === 'litige' && poussees.length === 4 && poussees[3].cat === 'vente', 'A. une demande ouverte (litige) ⇒ une notification', JSON.stringify(poussees[3]));
  r = await passe(X.fin());
  d(r.status === 200 && r.body.sorte === 'fin' && poussees.length === 5 && poussees[4].cat === 'enligne' && /sans vente/.test(poussees[4].title), 'A. une annonce terminée sans vente ⇒ une notification (famille Rappels)', JSON.stringify(poussees[4]));
  const veilleAvant = JSON.stringify(base.get('ebay_veille', V1));
  r = await passe(X.avis());
  d(r.status === 200 && r.body.sorte === 'avis' && poussees.length === 6 && poussees[5].cat === 'avis' && /négatif/.test(poussees[5].title), 'A. un avis négatif reçu ⇒ famille « Avis négatif reçu »', JSON.stringify(poussees[5]));
  d(JSON.stringify(base.get('ebay_veille', V1)) === veilleAvant, 'D. un avis ne touche pas la mémoire de la veille');
  // C
  r = await passe(X.question());
  const nQ = poussees.length;
  d(r.status === 200 && r.body.sorte === 'message' && nQ === 7, 'A. une question ⇒ une notification Messages', JSON.stringify(r));
  r = await passe(X.m2m('7000000002', '110012345678'));
  d(r.status === 200 && r.body.sorte === 'message' && poussees.length === nQ, 'C. le message de la MÊME annonce juste après la question ⇒ rangé, muet', JSON.stringify([r, poussees.length]));
  r = await passe(X.m2m('7000000003', '110099999999'));
  d(r.status === 200 && poussees.length === nQ + 1 && poussees[nQ].cat === 'message', 'A. un message d\'acheteur sur une autre annonce ⇒ une notification Messages', JSON.stringify(poussees[nQ]));
  const derniers = (base.get('ebay_direct', V1) || {}).derniers || [];
  d(derniers.some((e) => e.sorte === 'avis' && e.note === 'negatif') && derniers.some((e) => e.sorte === 'retour' && e.etape === 'renvoye'), 'A. l\'écran « En direct » reçoit la sorte, l\'étape et la note', JSON.stringify(derniers.slice(0, 3)));
  d(!/acheteur_secret|Bof/.test(tout()) && !/acheteur_secret|Bof/.test(JSON.stringify(base.get('ebay_direct', V1))), 'A. jamais le pseudo ni le texte de l\'acheteur (notifications, mémo)');
  // (1er janv. 2027) l'annulation demandée par l'acheteur, le rappel avant litige
  const nA = poussees.length;
  r = await passe(X.annule());
  d(r.status === 200 && r.body.sorte === 'annulation' && poussees.length === nA + 1 && /Annulation demandée/.test(poussees[nA].title) && /Ne poste pas/.test(poussees[nA].body) && poussees[nA].cat === 'vente', 'A. une annulation demandée par l\'acheteur ⇒ UNE notification « Ne poste pas »', JSON.stringify([r, poussees[nA]]));
  r = await passe(X.annule());
  d(r.body.doublon === true && poussees.length === nA + 1, 'B. rejouée ⇒ muette', JSON.stringify(r));
  d(!!((base.get('ebay_veille', V1) || {}).vus || {})['c:12-34567-89012'], 'D. l\'annulation tait la veille de l\'heure (clé c:{commande})');
  r = await passe(X.rappel());
  d(r.status === 200 && r.body.sorte === 'litige' && /avant le litige/.test((poussees[nA + 1] || {}).title || ''), 'A. le rappel avant litige ⇒ une notification', JSON.stringify(poussees[nA + 1]));
  // E
  const avantE = JSON.stringify([...base.lignes]);
  r = await passe(X.sansId());
  d(r.status === 200 && r.body.ignore === 'sans-identite' && JSON.stringify([...base.lignes]) === avantE, 'E. un retour sans aucun n° ⇒ ignoré, rien écrit', JSON.stringify(r));
  r = await passe(notification('FeedbackReceived', '<FeedbackDetail><FeedbackID>9900000002</FeedbackID></FeedbackDetail>', undefined, 'AAAAAAAAAAAAAAAAAAAAAA=='));
  d(r.status === 412 && JSON.stringify([...base.lignes]) === avantE, 'E. signature fausse ⇒ 412, rien écrit', JSON.stringify(r));

  // F — l'abonnement
  const appels = []; let refusPlus = false, nomRefuse = '', panneReseau = false;
  const base2 = fausseBase();
  const prefs = {};
  const A = tr.creerAbonnementDirect({
    jeton: async () => ({ ok: true, token: 'jeton-banc' }),
    tradingCall: async (tok, appel, inner) => {
      if (appel === 'SetNotificationPreferences') {
        const plus = !/FixedPriceTransaction/.test(inner);
        appels.push({ plus, app: /ApplicationDeliveryPreferences/.test(inner), inner });
        if (plus && panneReseau) return { ok: false, ack: '', err: '' };
        if (plus && nomRefuse && inner.includes('<EventType>' + nomRefuse + '</EventType>')) return { ok: false, ack: 'Failure', err: 'Input data for tag <EventType> is invalid or missing.' };
        if (plus && refusPlus) return { ok: false, ack: true, err: 'refus de banc' };
        for (const m of inner.matchAll(/<EventType>(\w+)<\/EventType><EventEnable>(\w+)<\/EventEnable>/g)) prefs[m[1]] = m[2];
        return { ok: true, ack: true };
      }
      if (appel === 'GetNotificationPreferences') return { ok: true, xml: '<R>' + Object.entries(prefs).map(([e, v]) => `<NotificationEnable><EventType>${e}</EventType><EventEnable>${v}</EventEnable></NotificationEnable>`).join('') + '</R>' };
      return { ok: false };
    },
    identiteEbay: async () => ({ cle: CLE, pseudo: 'vendeur_banc' }),
    lireDonnee: base2.lireDonnee, modifierDonnee: base2.modifierDonnee,
    lireComptes: async () => ({ comptes: [{ cle: CLE, principal: true }] }), comptesActifs: (x) => x.comptes,
    urlDirect: () => 'https://vrm.center/api/ebay-direct', cles: () => CLES,
  });
  const ctx = { owner: V1, compte: { cle: CLE, principal: true, suffixe: '' } };
  refusPlus = true;
  let ra = await A.regler({ confirme: true, actif: true }, ctx);
  const c1 = appels.filter((x) => !x.plus), c2 = appels.filter((x) => x.plus);
  const quatre = c1.length === 1 && (c1[0].inner.match(/<EventType>/g) || []).length === 4 && c1[0].app && !/MyMessagesM2MMessage|FeedbackReceived|Return/.test(c1[0].inner);
  d(quatre, 'F. le 1er appel ne porte QUE les 4 événements d\'origine (et l\'adresse de VRM)', JSON.stringify(c1.map((x) => x.inner.slice(0, 300))));
  d(c2.length >= 1 && !c2[0].app && /FeedbackReceived/.test(c2[0].inner) && /ReturnCreated/.test(c2[0].inner) && /MyMessagesM2MMessage/.test(c2[0].inner), 'F. le 2e appel porte les événements en plus, sans ApplicationDeliveryPreferences', JSON.stringify(c2.map((x) => x.inner.slice(0, 200))));
  const ab1 = ((base2.get('ebay_direct', V1) || {}).abonnements || {}).principal || {};
  d(ra.status === 200 && ra.body.ok === true && ra.body.plus === false && ab1.actif === true && ab1.plus === 0, 'F. eBay refuse les événements en plus : l\'allumage tient, « plus » noté raté', JSON.stringify([ra, ab1]));
  d(!/OrderInquiryOpened|OrderInquiryEscalatedToCase|OrderInquiryClosed/.test(c2[0].inner) && /BuyerCancelRequested/.test(c2[0].inner) && /EBPMyResponseDue/.test(c2[0].inner), 'G. aucun des noms qu\'eBay a retirés n\'est demandé ; l\'annulation et les litiges le sont', c2[0].inner.slice(0, 200));
  d(c2.length > 1 && c2.length <= 6, 'G. tout refusé ⇒ VRM s\'arrête après quelques essais (quota)', String(c2.length));
  appels.length = 0; refusPlus = false; panneReseau = true;
  await A.allumerParDefaut(ctx);
  d(appels.length === 1 && ((base2.get('ebay_direct', V1) || {}).abonnements || {}).principal.plus === 0, 'G. eBay muet (panne) ⇒ pas de rafale un par un, réessayé l\'heure d\'après', String(appels.length));
  panneReseau = false;
  // un SEUL nom refusé ne coupe plus les autres
  nomRefuse = 'ItemSuspended'; appels.length = 0;
  await A.allumerParDefaut(ctx);
  const abG = ((base2.get('ebay_direct', V1) || {}).abonnements || {}).principal || {};
  d(prefs.ReturnCreated === 'Enable' && prefs.MyMessagesM2MMessage === 'Enable' && prefs.FeedbackReceived === 'Enable' && prefs.ItemSuspended !== 'Enable' && JSON.stringify(abG.plusRefus) === '["ItemSuspended"]' && abG.plus >= 1, 'G. eBay refuse UN nom ⇒ tous les autres posés, le refusé noté', JSON.stringify(abG));
  appels.length = 0; await A.allumerParDefaut(ctx);
  const luG = await A.lire({}, ctx);
  d(appels.length === 0 && luG.body.plus === true, 'G. ensuite plus rien n\'est redemandé, l\'écran dit « posés »', JSON.stringify([appels.length, luG.body.plus]));
  nomRefuse = '';
  await base2.modifierDonnee('ebay_direct', V1, (x) => ({ ...x, abonnements: { principal: { ...x.abonnements.principal, plus: 1, plusRefus: [] } } }));
  appels.length = 0;
  let rp = await A.allumerParDefaut(ctx);
  const ab2 = ((base2.get('ebay_direct', V1) || {}).abonnements || {}).principal || {};
  d(rp.fait === true && appels.length === 1 && appels[0].plus && ab2.plus >= 2, 'F. la veille de l\'heure pose les événements en plus sur le compte déjà allumé', JSON.stringify([rp, appels.length, ab2]));
  appels.length = 0;
  rp = await A.allumerParDefaut(ctx);
  d(appels.length === 0, 'F. l\'heure d\'après : plus rien demandé à eBay (une fois)', JSON.stringify(appels.length));
  const lu = await A.lire({}, ctx);
  d(lu.body.plus === true && lu.body.actif === true, 'F. l\'écran relit les événements en plus chez eBay', JSON.stringify(lu.body));
  // éteint par lui
  ra = await A.regler({ confirme: true, actif: false }, ctx);
  appels.length = 0;
  await base2.modifierDonnee('ebay_direct', V1, (x) => ({ ...x, abonnements: { principal: { actif: false, choix: 'vendeur', at: 1 } } }));
  rp = await A.allumerParDefaut(ctx);
  d(appels.length === 0 && rp.fait === false, 'F. un compte qu\'il a éteint ne reçoit jamais les événements en plus', JSON.stringify([rp, appels.length]));
  return res;
}

function mutant(nom, fichier, de, vers) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-direct-plus-'));
  fs.mkdirSync(path.join(tmp, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
  fs.symlinkSync(path.join(RACINE, 'src'), path.join(tmp, 'src'));
  if (fs.existsSync(path.join(RACINE, 'package.json'))) fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(tmp, 'package.json'));
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules')); } catch (_) {}
  const f = path.join(tmp, fichier);
  const s = fs.readFileSync(f, 'utf8');
  if (!s.includes(de)) { fs.rmSync(tmp, { recursive: true, force: true }); return { nom, rouges: -1 }; }
  fs.writeFileSync(f, s.replace(de, vers));
  const r = spawnSync(process.execPath, [__filename, '--src', tmp, '--sans-mutation'], { encoding: 'utf8', timeout: 60000 });
  fs.rmSync(tmp, { recursive: true, force: true });
  return { nom, rouges: ((r.stdout || '').match(/^❌/gm) || []).length };
}

(async () => {
  const res = await batterie(RACINE);
  for (const [c, m, x] of res) dit(c, m, x);
  if (!SANS_MUTATION) {
    const L = 'api/_lib/ebay-temps-reel.js';
    const muts = [
      mutant('extras dans le 1er appel', L, 'const ev = Object.keys(EVENEMENTS).map(', 'const ev = Object.keys({ ...EVENEMENTS, ...EVENEMENTS_PLUS }).map('),
      mutant('message double non tu', L, '          if (choix.muet) return;\n', ''),
      mutant('extras posés sur un compte éteint', L, 'return !!(ab && ab.actif === true && !(Number(ab.plus) >= PLUS_VERSION));', 'return !!(ab && !(Number(ab.plus) >= PLUS_VERSION));'),
      mutant('un nom retiré redemandé', L, "  BuyerCancelRequested: 'annulation',\n", "  BuyerCancelRequested: 'annulation', OrderInquiryOpened: 'litige',\n"),
      mutant('plus de un par un', L, 'if (!ok && w && w.ack) {', 'if (false) {'),
      mutant('rafale sur tout refusé', L, 'if (!pris && refus.length >= SEULS_REFUSES_MAX) break;', ''),
      mutant('contre-offre lue comme offre', L, "=== 'BuyerCounterOffer') sorte = 'contreoffre';", "=== 'BuyerCounterOffer') sorte = 'offre';"),
    ];
    for (const m of muts) dit(m.rouges > 0, `M. mutation « ${m.nom} » ⇒ l'audit passe au rouge — ${m.rouges} contrôle(s) rouge(s)`);
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
