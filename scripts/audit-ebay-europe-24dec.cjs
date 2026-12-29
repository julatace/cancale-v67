#!/usr/bin/env node
// ── audit-ebay-europe-24dec — LES CINQ POINTS eBAY VALIDÉS PAR JULIEN LE 24 DÉC. (propositions 67 à 71) ──────────────────
// EXÉCUTE le vrai code du serveur (api/_lib/*.js) contre un faux eBay qui sert la FORME documentée de ses réponses
// (Trading XML GetItem / GetFeedback / RespondToFeedback, Finances JSON getTransactions) et une fausse base À ÉTAT.
//   J · 71 le jeton chiffré : rangé chiffré avec la clé, en clair sans elle ; un ancien jeton en clair marche et est
//       rechiffré au rafraîchissement RÉUSSI par une écriture CONDITIONNELLE à sa date ; clé retirée ⇒ « pas su », rien
//       d'effacé, rien envoyé à eBay ; ancienne clé ⇒ ouvre et rechiffre ; « Tout va bien ? » dit l'état.
//   R · 67 retirée par eBay : seulement `AdminEnded = true` relu chez eBay ; vendue / finie par le vendeur / en ligne ⇒
//       rien ; lecture ratée ⇒ « à vérifier », jamais conclu ; liste incomplète ⇒ aucune candidate ; revenue ⇒ sort.
//   A · 68 évaluations : négatives et neutres sans réponse signalées ; répondre exige `confirme`, ≤ 80 caractères,
//       relit l'évaluation (auteur, type, pas déjà répondue) avant d'envoyer ; « fait » seulement relu ; sans Ack ⇒ incertain.
//   G · 69 GPSR : relu champ par champ (incomplet ⇒ refusé, rien ne part), XML `<Regulatory>` ; vide ⇒ rien d'émis ; l'app
//       joint la fiche de la MARQUE de l'article (caractéristique), jamais une autre.
//   F · 70 frais hors vente : NON_SALE_CHARGE sans commande seulement (pub d'une vente exclue), crédit retranché, autre
//       devise jamais additionnée, couverture par mois (« au moins »), fusion qui garde un mois couvert ; l'action
//       `argent` range `horsVenteMois` ; l'app : lu ⇒ retiré du bénéfice, pas lu ⇒ « — » et rien retiré.
//   M · MUTATIONS : chaque règle clé réaffaiblie dans une COPIE ⇒ son contrôle doit passer au rouge.
//   node scripts/audit-ebay-europe-24dec.cjs [--racine copie] [--sans-mutations]
const path = require('path');
const fs = require('fs');
const os = require('os');
const { pathToFileURL } = require('url');
const argv = process.argv;
const RACINE = argv.includes('--racine') ? path.resolve(argv[argv.indexOf('--racine') + 1]) : path.join(__dirname, '..');
const OWNER = '00000000-0000-4000-8000-0000000000aa';
const CLE = 'a'.repeat(64), CLE2 = 'b'.repeat(64);

process.env.SUPABASE_SERVICE_KEY = 'cle-de-banc';
process.env.EBAY_APP_ID = 'app'; process.env.EBAY_CERT_ID = 'cert';
process.env.VRM_DELAI_SORTANT_MAX_MS = '2000';

const rep = (status, body, brut) => ({ ok: status >= 200 && status < 300, status, headers: { get: () => null }, json: async () => body, text: async () => (brut != null ? brut : JSON.stringify(body)) });

async function verifier(R) {
  const res = {};
  const dit = (cle, c, d) => { res[cle] = { ok: !!c, d }; };
  const imp = (f) => import(pathToFileURL(path.join(R, f)).href);
  const chif = await imp('api/_lib/ebay-jeton-chiffre.js');
  const eb = await imp('api/_lib/ebay.js');
  const vig = await imp('api/_lib/ebay-vigilance.js');
  const gpsr = await imp('api/_lib/ebay-gpsr.js');
  const fhv = await imp('api/_lib/ebay-frais-hors-vente.js');
  const tab = await imp('api/_lib/ebay-tableau.js');
  const { lireXmlEbay } = await imp('api/_lib/ebay-gestion.js');

  // ═══ J · 71 ═══════════════════════════════════════════════════════════════════════════════════════════════
  const env = (k) => ({ EBAY_JETON_CLE: k || '' });
  const c1 = chif.chiffrerJeton('v^1.1#i^1#r^1#p^3#f^0#t^Ul4xMF8', env(CLE)), c2 = chif.chiffrerJeton('v^1.1#i^1#r^1#p^3#f^0#t^Ul4xMF8', env(CLE));
  dit('J1 chiffré : préfixe vrmc1, IV neuf à chaque écriture, se rouvre', c1.startsWith('vrmc1:') && c1 !== c2 && chif.dechiffrerJeton(c1, env(CLE)) === 'v^1.1#i^1#r^1#p^3#f^0#t^Ul4xMF8' && !c1.includes('Ul4xMF8'), c1.slice(0, 12));
  dit('J2 sans clé (ou clé mal formée) : rangé en clair, tel quel', chif.chiffrerJeton('abc', env('')) === 'abc' && chif.chiffrerJeton('abc', env('court')) === 'abc' && chif.etatChiffrement(env('court')) === 'mal-formee' && chif.etatChiffrement(env('')) === 'absente' && chif.etatChiffrement(env(CLE)) === 'actif');
  dit('J3 un jeton chiffré qu’aucune clé n’ouvre ⇒ undefined (pas su), jamais une autre valeur', chif.dechiffrerJeton(c1, env(CLE2)) === undefined && chif.dechiffrerJeton(c1, env('')) === undefined && chif.dechiffrerJeton('en-clair', env(CLE)) === 'en-clair');

  // La fausse base À ÉTAT + le faux eBay OAuth.
  const base = new Map();
  let patchs = [], oauth = 0, patchKO = false;
  global.fetch = async (url, o = {}) => {
    const u = decodeURIComponent(String(url));
    const m = o.method || 'GET';
    if (/oauth2\/token/.test(u)) {
      oauth++;
      if (/grant_type=authorization_code/.test(String(o.body))) return rep(200, { access_token: 'acces-neuf', refresh_token: 'REFRESH-NEUF-123', refresh_token_expires_in: 47304000, expires_in: 7200 });
      return rep(200, { access_token: 'acces-' + oauth, expires_in: 7200 });
    }
    if (/\/rest\/v1\/app_data/.test(u)) {
      const id = (/[?&]id=eq\.([^&]+)/.exec(u) || [])[1];
      if (m === 'POST') { for (const r of JSON.parse(o.body)) base.set(r.id, r.data); return rep(201, null); }
      if (m === 'PATCH') {
        patchs.push({ u, corps: JSON.parse(o.body) });
        if (patchKO) return rep(500, { message: 'panne' });
        const cond = (/data->>saved_at=eq\.([^&]+)/.exec(u) || [])[1];
        const d = base.get(id);
        if (!d || (cond != null && String(d.saved_at) !== cond)) return rep(200, []);
        base.set(id, JSON.parse(o.body).data); return rep(200, [{ id }]);
      }
      const d = base.get(id);
      if (!d) return rep(200, []);
      if (/select=refresh_token:data->>refresh_token/.test(u)) return rep(200, [{ refresh_token: d.refresh_token || '', saved_at: d.saved_at == null ? null : String(d.saved_at), jours: d.refresh_expires_days == null ? null : d.refresh_expires_days }]);
      return rep(200, [{ id, data: d }]);
    }
    return rep(404, {});
  };
  process.env.EBAY_RUNAME = 'run'; process.env.EBAY_JETON_CLE = CLE; delete process.env.EBAY_JETON_CLE_ANCIENNE;
  base.clear();
  await eb.exchangeCode('code', OWNER);
  const rangeA = (base.get('ebay_tokens') || {}).refresh_token || '';
  dit('J4 connexion avec la clé : la base reçoit le jeton CHIFFRÉ (jamais en clair), et il se rouvre', rangeA.startsWith('vrmc1:') && !rangeA.includes('REFRESH-NEUF') && chif.dechiffrerJeton(rangeA) === 'REFRESH-NEUF-123' && (base.get('ebay_tokens') || {}).chiffre === 1, rangeA.slice(0, 20));
  const at = await eb.accessToken(OWNER, '', { neuf: true });
  const garde = base.get('ebay_tokens_acces') || {};
  dit('J5 le jeton chiffré sert : un jeton d’accès est obtenu, et le jeton d’accès gardé est chiffré lui aussi', at.ok === true && String(garde.access || '').startsWith('vrmc1:') && !String(garde.access).includes('acces-'), { at, garde: String(garde.access || '').slice(0, 12) });
  delete process.env.EBAY_JETON_CLE;
  base.clear(); await eb.exchangeCode('code', OWNER);
  dit('J6 connexion SANS clé : rangé en clair comme avant (tout continue)', (base.get('ebay_tokens') || {}).refresh_token === 'REFRESH-NEUF-123');
  // Un ANCIEN jeton en clair, puis la clé posée.
  base.clear(); base.set('ebay_tokens', { refresh_token: 'ANCIEN-CLAIR-9', saved_at: 1700000000000, refresh_expires_days: 548 });
  process.env.EBAY_JETON_CLE = CLE; patchs = []; oauth = 0;
  const a1 = await eb.accessToken(OWNER, '');
  const apres = base.get('ebay_tokens') || {};
  const p0 = patchs[0];
  dit('J7 ancien jeton en clair : il MARCHE (aucun compte coupé)', a1.ok === true && oauth === 1, a1);
  dit('J8 … puis il est RECHIFFRÉ au rafraîchissement réussi, par une écriture conditionnelle à SA date de rangement', !!p0 && /data->>saved_at=eq\.1700000000000/.test(p0.u) && String(apres.refresh_token).startsWith('vrmc1:') && chif.dechiffrerJeton(apres.refresh_token) === 'ANCIEN-CLAIR-9' && apres.saved_at === 1700000000000 && apres.refresh_expires_days === 548, { p: p0 && p0.u, apres });
  // Une reconnexion entre-temps (autre saved_at) n'est jamais écrasée.
  base.set('ebay_tokens', { refresh_token: 'ANCIEN-CLAIR-9', saved_at: 1700000000000, refresh_expires_days: 548 });
  const r1 = await eb.lireLigneJeton(OWNER, '');
  base.set('ebay_tokens', { refresh_token: chif.chiffrerJeton('RECONNECTE-7'), saved_at: 1800000000000, refresh_expires_days: 548 });
  const w = await eb.rechiffrerSiBesoin(OWNER, '', r1, 'ANCIEN-CLAIR-9');
  dit('J9 une reconnexion faite entre la lecture et le rechiffrement n’est JAMAIS écrasée', w === false && chif.dechiffrerJeton(base.get('ebay_tokens').refresh_token) === 'RECONNECTE-7');
  base.clear(); base.set('ebay_tokens', { refresh_token: 'ANCIEN-CLAIR-9', saved_at: 1700000000000 }); patchKO = true;
  const a2 = await eb.accessToken(OWNER, '', { neuf: true });
  patchKO = false;
  dit('J10 rechiffrement raté (base en panne) : le geste réussit quand même, le jeton en clair reste', a2.ok === true && base.get('ebay_tokens').refresh_token === 'ANCIEN-CLAIR-9');
  // Clé retirée : jeton chiffré illisible.
  base.clear(); base.set('ebay_tokens', { refresh_token: chif.chiffrerJeton('SECRET-5', env(CLE)), saved_at: 1 });
  process.env.EBAY_JETON_CLE = CLE2; oauth = 0;
  const a3 = await eb.accessToken(OWNER, '', { neuf: true });
  const relie = await eb.hasRefresh(OWNER, '');
  dit('J11 clé changée sans l’ancienne : rien envoyé à eBay, raison « cle-jeton », compte PAS dit déconnecté, rien effacé', a3.ok === false && a3.reason === 'cle-jeton' && oauth === 0 && relie === null && String(base.get('ebay_tokens').refresh_token).startsWith('vrmc1:'), { a3, relie, oauth });
  process.env.EBAY_JETON_CLE_ANCIENNE = CLE; patchs = [];
  const a4 = await eb.accessToken(OWNER, '', { neuf: true });
  dit('J12 l’ancienne clé posée : le jeton s’ouvre, et il est rechiffré avec la NOUVELLE', a4.ok === true && chif.dechiffrerJeton(base.get('ebay_tokens').refresh_token, { EBAY_JETON_CLE: CLE2 }) === 'SECRET-5', a4);
  delete process.env.EBAY_JETON_CLE_ANCIENNE; delete process.env.EBAY_JETON_CLE;
  // « Tout va bien ? » (l'app) : la rangée du propriétaire.
  const tvb = await imp('src/toutVaBienSondes.js');
  const s1 = tvb.sondeJetonEbay({ ok: true, config: { jetonEbay: 'absente' } }), s2 = tvb.sondeJetonEbay({ ok: true, config: { jetonEbay: 'actif' } }), s3 = tvb.sondeJetonEbay({ ok: true, etat: {} });
  dit('J13 « Tout va bien ? » : clé absente ⇒ un geste nommant EBAY_JETON_CLE ; posée ⇒ OK ; pas propriétaire ⇒ aucune rangée', s1 && s1.etat === 'geste' && JSON.stringify(s1.pourquoi).includes('EBAY_JETON_CLE') && s2 && s2.etat === 'ok' && s3 === null);
  const compte = fs.readFileSync(path.join(R, 'api/compte.js'), 'utf8');
  dit('J14 /api/sante rend l’état au propriétaire SEUL (`configPourProprietaire`), jamais la valeur de la clé', /return \{[^}]*jetonEbay: etatChiffrement\(\) \};/.test(compte) && !/process\.env\.EBAY_JETON_CLE\b/.test(compte));

  // ═══ R · 67 ═══════════════════════════════════════════════════════════════════════════════════════════════
  const xmlItem = (id, { statut = 'Completed', admin = null, raison = '' } = {}) => `<?xml version="1.0" encoding="UTF-8"?><GetItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Timestamp>2026-12-24T09:00:00.000Z</Timestamp><Ack>Success</Ack><Version>1149</Version><Item><ItemID>${id}</ItemID><ListingDetails><EndTime>2026-12-23T18:12:00.000Z</EndTime>${raison ? `<EndingReason>${raison}</EndingReason>` : ''}</ListingDetails><SellingStatus>${admin != null ? `<AdminEnded>${admin}</AdminEnded>` : ''}<ListingStatus>${statut}</ListingStatus><QuantitySold>0</QuantitySold></SellingStatus></Item></GetItemResponse>`;
  const lignes = new Map();
  const appels = [];
  const repItem = { '110000000001': xmlItem('110000000001', { admin: 'true' }), '110000000002': xmlItem('110000000002', { admin: 'false', raison: 'NotAvailable' }), '110000000003': xmlItem('110000000003', { statut: 'Active' }), '110000000005': xmlItem('110000000005', { statut: 'Completed' }) };
  const deps = {
    tradingCall: async (t, appel, inner) => { appels.push(appel); const id = (/<ItemID>(\d+)<\/ItemID>/.exec(inner) || [])[1]; const x = repItem[id]; return x ? { ok: true, ack: 'Success', status: 200, xml: x } : { ok: false, ack: '', status: 0 }; },
    lireXml: lireXmlEbay,
    json: async (u) => ({ ok: true, status: 200, data: /listing_id=110000000001/.test(u) && /PRODUCT_SAFETY/.test(u) ? { listingViolations: [{ listingId: '110000000001', complianceType: 'PRODUCT_SAFETY', violations: [{ reasonCode: 'MISSING_REGULATORY', message: 'Informations de sécurité du produit manquantes.' }] }] } : { listingViolations: [] } }),
    lireDonnee: async (id) => (lignes.has(id) ? lignes.get(id) : null),
    modifierDonnee: async (id, o, fn) => { const v = fn(lignes.get(id) || null); if (v === undefined) return false; lignes.set(id, v); return true; },
  };
  const it = (id) => ({ itemId: id, title: 'Article ' + id, sku: 'VRM-' + id.slice(-1) });
  const avant = { complet: true, items: ['110000000001', '110000000002', '110000000003', '110000000004', '110000000005'].map(it) };
  const liste = { ok: true, complet: true, actives: [], programmees: [] };
  const rr = await vig.noterRetireesParEbay({ owner: OWNER, suffixe: '', token: 't', avant, liste, maintenant: Date.parse('2026-12-24T10:00:00Z') }, deps);
  const L = lignes.get('ebay_retirees_ebay') || {};
  dit('R1 seule la fin décidée PAR eBAY (AdminEnded=true) est rangée « retirée par eBay »', rr.fait === true && Object.keys(L.items || {}).join(',') === '110000000001', L.items);
  dit('R2 son motif est celui que la Conformité d’eBay écrit, sa date celle d’eBay', (L.items || {})['110000000001'] && L.items['110000000001'].motif === 'Informations de sécurité du produit manquantes.' && L.items['110000000001'].fin === '2026-12-23T18:12:00.000Z');
  dit('R3 finie par le vendeur, encore en ligne, terminée sans mot d’eBay : rien (jamais déduit d’une absence)', !(L.items || {})['110000000002'] && !(L.items || {})['110000000003'] && !(L.items || {})['110000000005']);
  dit('R4 une relecture ratée garde l’annonce « à vérifier » (jamais conclue)', !!(L.aVerifier || {})['110000000004'] && !(L.items || {})['110000000004']);
  dit('R5 au plus 5 relectures par passage, en GetItem (lecture seule)', appels.length <= 5 && appels.every((a) => a === 'GetItem'), appels);
  appels.length = 0;
  await vig.noterRetireesParEbay({ owner: OWNER, token: 't', avant, liste: { ...liste, complet: false } }, deps);
  dit('R6 une liste INCOMPLÈTE ne prouve aucune absence : aucune candidate nouvelle (seule la « à vérifier » est relue)', appels.length === 1);
  await vig.noterRetireesParEbay({ owner: OWNER, token: 't', avant: { complet: true, items: [] }, liste: { ok: true, complet: true, actives: [it('110000000001')], programmees: [] } }, deps);
  dit('R7 l’annonce revenue en ligne sort de la liste', !((lignes.get('ebay_retirees_ebay') || {}).items || {})['110000000001']);
  const lu0 = new Map(lignes); lignes.clear();
  const rv = await vig.creerVigilanceEbay({ accessToken: async () => ({ ok: false, reason: 'not-connected' }), tradingCall: deps.tradingCall, lireXml: lireXmlEbay, lireDonnee: async () => undefined, ligneDe: (b) => b }).vigilance({}, { owner: OWNER, compte: { suffixe: '' } });
  dit('R8 base muette : `retirees: null` (pas su), jamais une liste vide', rv.body.ok === true && rv.body.retirees === null && rv.body.avis === null);
  void lu0;

  // ═══ A · 68 ═══════════════════════════════════════════════════════════════════════════════════════════════
  const fb = (o) => `<FeedbackDetail><CommentingUser>${o.de}</CommentingUser><CommentingUserScore>12</CommentingUserScore><CommentText>${o.texte}</CommentText><CommentTime>${o.date}</CommentTime><CommentType>${o.type}</CommentType>${o.reponse ? `<FeedbackResponse>${o.reponse}</FeedbackResponse>` : ''}<ItemID>${o.item}</ItemID><Role>Seller</Role><ItemTitle>Article</ItemTitle><FeedbackID>${o.id}</FeedbackID><TransactionID>${o.tx}</TransactionID></FeedbackDetail>`;
  let avis = [
    { id: '901', de: 'acheteur_a', texte: 'Colis arrive en retard', date: '2026-12-20T10:00:00.000Z', type: 'Negative', item: '110000000009', tx: '2000000001' },
    { id: '902', de: 'acheteur_b', texte: 'Correct', date: '2026-12-19T10:00:00.000Z', type: 'Neutral', item: '110000000008', tx: '2000000002' },
    { id: '903', de: 'acheteur_c', texte: 'Parfait', date: '2026-12-18T10:00:00.000Z', type: 'Positive', item: '110000000007', tx: '2000000003' },
    { id: '904', de: 'acheteur_d', texte: 'Bof', date: '2026-12-17T10:00:00.000Z', type: 'Negative', item: '110000000006', tx: '2000000004', reponse: 'Désolé.' },
    { id: '905', de: 'acheteur_e', texte: 'Vieux', date: '2026-01-01T10:00:00.000Z', type: 'Negative', item: '110000000005', tx: '2000000005' },
  ];
  const xmlFb = () => `<?xml version="1.0" encoding="UTF-8"?><GetFeedbackResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><FeedbackDetailArray>${avis.map(fb).join('')}</FeedbackDetailArray><FeedbackDetailItemTotal>5</FeedbackDetailItemTotal><FeedbackScore>120</FeedbackScore></GetFeedbackResponse>`;
  const envoyes = [];
  let ackRepondre = 'Success', afficheReponse = true;
  const depsA = { accessToken: async () => ({ ok: true, token: 't' }), lireXml: lireXmlEbay, lireDonnee: async () => null, ligneDe: (b) => b,
    tradingCall: async (t, appel, inner) => {
      if (appel === 'GetFeedback') return { ok: true, ack: 'Success', status: 200, xml: xmlFb() };
      if (appel === 'RespondToFeedback') { envoyes.push(inner); if (!ackRepondre) return { ok: false, ack: '', status: 0 }; if (afficheReponse) { const id = (/<FeedbackID>(\d+)/.exec(inner) || [])[1]; avis = avis.map((a) => (a.id === id ? { ...a, reponse: 'ok' } : a)); } return { ok: true, ack: ackRepondre, status: 200, xml: '<RespondToFeedbackResponse><Ack>Success</Ack></RespondToFeedbackResponse>' }; }
      return { ok: false, ack: '', status: 0 };
    } };
  const V = vig.creerVigilanceEbay(depsA);
  const lu = await V.vigilance({}, { owner: OWNER, compte: { suffixe: '' } });
  const sig = (lu.body.avis || []).map((a) => a.id).sort().join(',');
  dit('A1 signalées : négatives ET neutres, sans réponse, des 90 derniers jours (positive, répondue, ancienne : non)', sig === '901,902', lu.body.avis);
  const ctx = { owner: OWNER, compte: { suffixe: '' } };
  let r = await V.repondreAvis({ feedbackId: '901', texte: 'Merci, désolé du retard.' }, ctx);
  dit('A2 sans `confirme:true` : refusé, rien envoyé à eBay', r.status === 400 && r.body.reason === 'confirmation' && envoyes.length === 0);
  r = await V.repondreAvis({ feedbackId: '901', texte: 'x'.repeat(81), confirme: true }, ctx);
  dit('A3 plus de 80 caractères (limite d’eBay) : refusé, rien envoyé', r.status === 400 && r.body.reason === 'texte' && envoyes.length === 0);
  r = await V.repondreAvis({ feedbackId: '903', texte: 'Merci', confirme: true }, ctx);
  dit('A4 une évaluation positive : rien envoyé', r.body.ok === false && r.body.reason === 'type' && envoyes.length === 0);
  r = await V.repondreAvis({ feedbackId: '901', de: 'quelqu_un_autre', texte: 'Merci', confirme: true }, ctx);
  dit('A5 l’auteur ne correspond pas : rien envoyé', r.body.ok === false && r.body.reason === 'auteur' && envoyes.length === 0);
  r = await V.repondreAvis({ feedbackId: '901', de: 'acheteur_a', texte: 'Merci <b>, désolé du retard.', confirme: true }, ctx);
  const x0 = envoyes[0] || '';
  dit('A6 envoyé : RespondToFeedback avec FeedbackID, ItemID, TransactionID, TargetUserID, Reply, texte échappé', /<FeedbackID>901<\/FeedbackID><ItemID>110000000009<\/ItemID><TransactionID>2000000001<\/TransactionID><TargetUserID>acheteur_a<\/TargetUserID><ResponseType>Reply<\/ResponseType><ResponseText>Merci &lt;b&gt;, désolé du retard\.<\/ResponseText>/.test(x0), x0);
  dit('A7 « fait » seulement relu chez eBay (la réponse y apparaît)', r.body.ok === true && r.body.fait === true, r.body);
  r = await V.repondreAvis({ feedbackId: '901', texte: 'Encore', confirme: true }, ctx);
  dit('A8 déjà répondue : rien n’est renvoyé', r.body.ok === true && r.body.deja === true && envoyes.length === 1);
  afficheReponse = false;
  r = await V.repondreAvis({ feedbackId: '902', texte: 'Merci', confirme: true }, ctx);
  dit('A9 envoyée mais pas encore relue ⇒ `envoye:true, fait:false` (jamais « fait »)', r.body.ok === true && r.body.fait === false && r.body.envoye === true);
  ackRepondre = ''; avis = avis.map((a) => (a.id === '902' ? { ...a, reponse: '' } : a));
  r = await V.repondreAvis({ feedbackId: '902', texte: 'Merci', confirme: true }, ctx);
  dit('A10 eBay muet ⇒ « incertain » (504), jamais « fait » ni « refusé »', r.status === 504 && r.body.reason === 'incertain');

  // ═══ G · 69 ═══════════════════════════════════════════════════════════════════════════════════════════════
  const fab = { nom: 'Nike European Operations Netherlands B.V.', rue: 'Colosseum 1', ville: 'Hilversum', codePostal: '1213 NL', pays: 'nl', email: 'consumer@nike.example' };
  const g1 = gpsr.gpsrPropre({ fabricant: fab, responsable: null, avertissements: 'Tenir éloigné du feu.' });
  const x1 = gpsr.regulatoryXml(g1.regulatory);
  dit('G1 fiche complète : relue (pays en majuscules), XML <Regulatory><Manufacturer> + <ProductSafety><Component>', !g1.err && g1.regulatory.fabricant.pays === 'NL' && /^<Regulatory><Manufacturer><CompanyName>Nike European Operations Netherlands B\.V\.<\/CompanyName><Street1>Colosseum 1<\/Street1><CityName>Hilversum<\/CityName><PostalCode>1213 NL<\/PostalCode><Country>NL<\/Country><Email>consumer@nike\.example<\/Email><\/Manufacturer><ProductSafety><Component>Tenir éloigné du feu\.<\/Component><\/ProductSafety><\/Regulatory>$/.test(x1), x1);
  const g2 = gpsr.gpsrPropre({ responsable: { nom: 'EU Rep', email: 'rep@example.eu' } });
  dit('G2 personne responsable : type EUResponsiblePerson', /<ResponsiblePersons><ResponsiblePerson><CompanyName>EU Rep<\/CompanyName><Email>rep@example\.eu<\/Email><Types><Type>EUResponsiblePerson<\/Type><\/Types><\/ResponsiblePerson><\/ResponsiblePersons>/.test(gpsr.regulatoryXml(g2.regulatory)));
  dit('G3 incomplet (sans nom, sans contact, pays faux, e-mail faux, avertissement > 120) ⇒ refusé : rien ne part', ['nom', 'contact', 'pays', 'email', 'long'].every((k) => !!gpsr.gpsrPropre(k === 'nom' ? { fabricant: { email: 'a@b.fr' } } : k === 'contact' ? { fabricant: { nom: 'X' } } : k === 'pays' ? { fabricant: { nom: 'X', email: 'a@b.fr', pays: 'France' } } : k === 'email' ? { fabricant: { nom: 'X', email: 'pas-un-mail' } } : { avertissements: 'x'.repeat(121) }).err));
  dit('G4 rien de saisi ⇒ rien n’est émis (l’annonce part au caractère près comme avant)', gpsr.gpsrPropre(undefined).regulatory === null && gpsr.gpsrPropre({ fabricant: { nom: ' ' } }).regulatory === null && gpsr.regulatoryXml(null) === '');
  dit('G5 une injection de balise est échappée', !/<script>/.test(gpsr.regulatoryXml(gpsr.gpsrPropre({ fabricant: { nom: '<script>x', email: 'a@b.fr' } }).regulatory)));
  const route = fs.readFileSync(path.join(R, 'api/ebay.js'), 'utf8');
  dit('G6 la route : `avecSku` relit `gpsr` (`gpsrPropre`, jamais recopié) et `itemXml` émet `regulatoryXml` (publication ET vérification à blanc)', /const gp = gpsrPropre\(it && it\.gpsr\);\s*\n\s*if \(gp\.err\) return \{ err: gp\.err/.test(route) && /gpsr: undefined, regulatory: gp\.regulatory \|\| null/.test(route) && /\(it\.regulatory \? regulatoryXml\(it\.regulatory\) : ''\)/.test(route));
  const app = await imp('src/ebay/gpsr.js');
  const donnees = { parMarque: { nike: { fabricant: fab, responsable: null, avertissements: '' } } };
  const cps = app.avecGpsrEbay({ action: 'publish', item: { aspects: { Marque: 'Nike' } } }, donnees);
  const cpsA = app.avecGpsrEbay({ action: 'publish', item: { aspects: { Marque: 'Adidas' }, title: 'Nike Air' } }, donnees);
  const cpsDe = app.avecGpsrEbay({ action: 'pubverify', item: { aspects: { Marke: ['NIKE'] } } }, donnees);
  dit('G7 l’app joint la fiche de la MARQUE de l’article (caractéristique, tout site), jamais celle d’une autre (le titre ne compte pas)', cps.item.gpsr && cps.item.gpsr.fabricant.nom === fab.nom && cpsA.item.gpsr === undefined && cpsDe.item.gpsr && app.avecGpsrEbay({ action: 'messages' }, donnees).item === undefined);

  // ═══ F · 70 ═══════════════════════════════════════════════════════════════════════════════════════════════
  const T = (o) => ({ transactionId: o.id, transactionType: o.type || 'NON_SALE_CHARGE', bookingEntry: o.sens || 'DEBIT', amount: { value: o.v, currency: o.dev || 'EUR' }, transactionDate: o.date, transactionStatus: 'PAYOUT', ...(o.fee ? { feeType: o.fee } : {}), ...(o.orderId ? { orderId: o.orderId } : {}), ...(o.refs ? { references: o.refs } : {}) });
  const bruts = [
    T({ id: 'n1', fee: 'SUBSCRIPTION_FEE', v: '39.50', date: '2026-11-02T08:00:00.000Z' }),
    T({ id: 'n2', fee: 'INSERTION_FEE', v: '0.35', date: '2026-11-15T08:00:00.000Z', refs: [{ referenceId: '110000000001', referenceType: 'ITEM_ID' }] }),
    T({ id: 'n3', fee: 'AD_FEE', v: '2.10', date: '2026-11-16T08:00:00.000Z', refs: [{ referenceId: '12-34567-89012', referenceType: 'ORDER_ID' }] }),
    T({ id: 'n4', fee: 'AD_FEE', v: '1.00', date: '2026-11-17T08:00:00.000Z', orderId: '12-34567-89013' }),
    T({ id: 'n5', fee: 'INSERTION_FEE', v: '0.35', sens: 'CREDIT', date: '2026-11-20T08:00:00.000Z' }),
    T({ id: 'n6', fee: 'SUBSCRIPTION_FEE', v: '10.00', dev: 'USD', date: '2026-11-21T08:00:00.000Z' }),
    T({ id: 's1', type: 'SALE', v: '80.00', date: '2026-11-05T08:00:00.000Z', orderId: '12-34567-89014' }),
    T({ id: 'n7', fee: 'AD_FEE', v: '4.00', date: '2026-12-01T09:00:00.000Z' }),
    T({ id: 'n8', fee: 'INSERTION_FEE', v: '1.00', date: '2026-09-30T23:30:00.000Z' }),
  ];
  const hv = fhv.fraisHorsVenteBruts(bruts);
  dit('F1 hors vente = NON_SALE_CHARGE qui ne nomme AUCUNE commande (la pub d’une vente est exclue)', hv.length === 6 && !hv.some((x) => x.type === 'AD_FEE' && x.quand === Date.parse('2026-11-16T08:00:00.000Z')), hv.map((x) => x.type));
  const mL = fhv.moisDeLecture(hv, { depuis: '2026-09-26T12:00:00.000Z', complet: true, maintenant: Date.parse('2026-12-24T12:00:00Z') });
  dit('F2 novembre = 39,50 + 0,35 − 0,35 (crédit) = 39,50 € ; l’USD jamais additionné (compté à part)', mL['2026-11'].c === 3950 && mL['2026-11'].autreDevise === 1 && mL['2026-11'].types.SUBSCRIPTION_FEE === 3950, mL['2026-11']);
  dit('F3 couverture : le mois le plus ancien de la fenêtre (septembre, entamé) n’est PAS couvert ; octobre lu sans frais = 0 couvert ; les frais d’une nuit du 30 sept. (UTC) tombent en octobre (heure de Paris)', mL['2026-09'].couvert === false && mL['2026-10'].couvert === true && mL['2026-10'].c === 100 && mL['2026-12'].c === 400, { s: mL['2026-09'], o: mL['2026-10'] });
  const mInc = fhv.moisDeLecture(hv, { depuis: '2026-09-26T12:00:00.000Z', complet: false, maintenant: Date.parse('2026-12-24T12:00:00Z') });
  dit('F4 lecture incomplète (pages restantes) ⇒ aucun mois couvert', Object.values(mInc).every((m) => m.couvert === false));
  const fus = fhv.fusionMois({ '2026-09': { c: 990, couvert: true, n: 3, types: {} } }, mL);
  dit('F5 fusion : un mois COUVERT d’avant n’est pas remplacé par une lecture partielle ; les autres sont mis à jour', fus['2026-09'].c === 990 && fus['2026-11'].c === 3950);
  // L'action `argent` (vraie fonction) range horsVenteMois.
  let rangee = null;
  const pages = { transaction: { transactions: bruts, total: bruts.length } };
  const T2 = tab.creerTableauEbay({ accessToken: async () => ({ ok: true, token: 't' }), tradingCall: async () => ({}), lireXml: () => null, maintenant: () => Date.parse('2026-12-24T12:00:00Z'),
    fetcher: async (u) => { const s = String(u); if (/seller_funds_summary/.test(s)) return rep(200, { totalFunds: { value: '10.00', currency: 'EUR' } }); if (/\/payout\?/.test(s)) return rep(200, { payouts: [], total: 0 }); if (/\/transaction\?/.test(s)) return rep(200, pages.transaction); return rep(404, {}); },
    ranger: async (c, fn) => { rangee = fn(null); return true; } });
  const ra = await T2.argent({}, { owner: OWNER, compte: { suffixe: '' } });
  dit('F6 l’action `argent` (Finances) range `horsVenteMois` dans `ebay_versements`', ra.body.ok === true && rangee && rangee.horsVenteMois && rangee.horsVenteMois['2026-11'] && rangee.horsVenteMois['2026-11'].c === 3950, rangee && rangee.horsVenteMois);
  // L'app : la règle du bénéfice.
  const fApp = await imp('src/ebay/fraisHorsVente.js');
  const etat = { comptes: 2, lus: [{ mois: { '2026-11': { c: 3950, couvert: true, n: 2, types: {} }, '2026-09': { c: 100, couvert: false } } }, { mois: { '2026-11': { c: 1000, couvert: true, n: 1, types: {} } } }] };
  const nov = fApp.fraisEbayDuMois('2026-11', etat), sep = fApp.fraisEbayDuMois('2026-09', etat), aout = fApp.fraisEbayDuMois('2026-08', etat), sans = fApp.fraisEbayDuMois('2026-11', null);
  dit('F7 app : deux comptes lus et couverts ⇒ 49,50 € couverts ; un seul ⇒ « au moins » ; jamais lu ⇒ null (« — ») ; aucun eBay ⇒ rien', nov.euros === 49.5 && nov.couvert === true && sep.couvert === false && sep.euros === 1 && aout.etat === 'pas-lu' && aout.euros === null && sans.etat === 'aucun');
  const appTxt = fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8');
  const corps = (/const comptaChargesMois = \(data, ym\) => \{[\s\S]*?\n\};/.exec(appTxt) || [''])[0];
  let ch = null; try { ch = new Function('chargeAbonnement', 'fraisEbayDuMois', corps + '\nreturn comptaChargesMois;')(() => 0, (ym) => fApp.fraisEbayDuMois(ym, etat)); } catch (_) { ch = null; }
  let chSans = null; try { chSans = new Function('chargeAbonnement', corps + '\nreturn comptaChargesMois;')(() => 0); } catch (_) { chSans = null; }
  const d0 = { depenses: [{ date: '2026-11-03', montant: 12 }] };
  dit('F8 le bénéfice (`comptaChargesMois`) retire les frais LUS (12 € + 49,50 €), ne retire rien d’un mois pas lu, et marche sans le module', ch && ch(d0, '2026-11').total === 61.5 && ch(d0, '2026-08').total === 0 && ch(d0, '2026-08').ebay.etat === 'pas-lu' && chSans && chSans(d0, '2026-11').total === 12, ch && ch(d0, '2026-11'));
  // (29 déc., revue eBay) par commande : un frais hors vente REMBOURSÉ (CREDIT) se retire, il ne s'ajoute pas (3 € puis −3 € ⇒ 0).
  const pc = tab.parCommande([{ type: 'SALE', orderId: '23-1', sens: 'CREDIT', montant: { v: 50, c: 'EUR' }, frais: { v: 6, c: 'EUR' } },
    { type: 'NON_SALE_CHARGE', orderId: '23-1', sens: 'DEBIT', montant: { v: 3, c: 'EUR' } }, { type: 'NON_SALE_CHARGE', orderId: '23-1', sens: 'CREDIT', montant: { v: 3, c: 'EUR' } }], []);
  dit('F9 parCommande : une pub débitée puis remboursée ⇒ autresFrais 0, jamais 6', pc['23-1'] && pc['23-1'].autresFrais === 0, pc['23-1']);
  return res;
}

// ═══ M · MUTATIONS : une COPIE réaffaiblie, le contrôle visé doit tomber ═════════════════════════════════════════
const MUTATIONS = [
  { f: 'api/_lib/ebay.js', de: "&data->>saved_at=eq.${encodeURIComponent(l.savedAt)}", a: '', cle: 'J9' },
  { f: 'api/_lib/ebay.js', de: 'const rangee = chiffrerJeton(refresh);', a: 'const rangee = refresh;', cle: 'J4' },
  { f: 'api/_lib/ebay.js', de: "if (ligne && ligne.brut && estChiffre(ligne.brut) && dechiffrerJeton(ligne.brut) === undefined) return", a: 'if (false) return', cle: 'J11' },
  { f: 'api/_lib/ebay-vigilance.js', de: "if (/^true$/i.test(texte(ss.AdminEnded)))", a: 'if (true)', cle: 'R3' },
  { f: 'api/_lib/ebay-vigilance.js', de: "if (!b || b.confirme !== true) return", a: 'if (false) return', cle: 'A2' },
  { f: 'api/_lib/ebay-vigilance.js', de: "if (f.reponse) return succes({ fait: true, deja: true });", a: '', cle: 'A8' },
  { f: 'api/_lib/ebay-vigilance.js', de: "return succes({ fait: !!(f2 && f2.reponse), envoye: true });", a: 'return succes({ fait: true, envoye: true });', cle: 'A9' },
  { f: 'api/_lib/ebay-gpsr.js', de: "if (!adresse && !x.email && !x.telephone) return", a: 'if (false) return', cle: 'G3' },
  { f: 'api/_lib/ebay-frais-hors-vente.js', de: "if (ID_COMMANDE.test(String(t.orderId || '')) || refCommande(t)) continue;", a: '', cle: 'F1' },
  { f: 'api/_lib/ebay-tableau.js', de: "(t.sens === 'CREDIT' ? -t.montant.v : t.montant.v)) * 100) / 100;\n    }", a: "t.montant.v) * 100) / 100;\n    }", cle: 'F9' },
  { f: 'api/_lib/ebay-frais-hors-vente.js', de: "couvert: complet === true && t0 <= debutMoisParis(ym)", a: 'couvert: complet === true', cle: 'F3' },
  { f: 'src/ebay/gpsr.js', de: "for (const n of NOMS_MARQUE) {", a: "if (aspects) return 'Nike';\n  for (const n of NOMS_MARQUE) {", cle: 'G7' },
];
function copie(dest) {
  fs.mkdirSync(path.join(dest, 'src', 'ebay'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'api'), path.join(dest, 'api'), { recursive: true });
  for (const f of ['src/ebay/gpsr.js', 'src/ebay/fraisHorsVente.js', 'src/toutVaBienSondes.js', 'src/App.jsx', 'package.json']) fs.copyFileSync(path.join(RACINE, f), path.join(dest, f));
  fs.symlinkSync(fs.realpathSync(path.join(RACINE, 'node_modules')), path.join(dest, 'node_modules'));
}

(async () => {
  let ok = 0, ko = 0;
  const res = await verifier(RACINE);
  for (const [m, v] of Object.entries(res)) { if (v.ok) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (v.d !== undefined ? ' — ' + JSON.stringify(v.d).slice(0, 400) : '')); } }
  if (!argv.includes('--sans-mutations')) {
    const tmp = fs.mkdtempSync(path.join(process.env.VRM_TMP || os.tmpdir(), 'mut-ebayeu-'));
    try {
      for (const [i, m] of MUTATIONS.entries()) {
        const dest = path.join(tmp, 'm' + i);
        copie(dest);
        const p = path.join(dest, m.f);
        const s = fs.readFileSync(p, 'utf8');
        if (!s.includes(m.de)) { ko++; console.log(`❌ M${i + 1} la mutation « ${m.cle} » ne trouve plus son texte (${m.f})`); continue; }
        fs.writeFileSync(p, s.replace(m.de, m.a));
        let r2; try { r2 = await verifier(dest); } catch (e) { r2 = { [m.cle + ' (exception)']: { ok: false } }; }
        const touche = Object.entries(r2).find(([k]) => k.startsWith(m.cle + ' '));
        const tombe = !touche || touche[1].ok === false;
        if (tombe) { ok++; console.log(`✅ M${i + 1} mutation ${m.f} ⇒ « ${m.cle} » passe au rouge`); } else { ko++; console.log(`❌ M${i + 1} mutation ${m.f} : « ${m.cle} » reste vert (le contrôle ne peut pas échouer)`); }
      }
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-europe-24dec : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌ audit-ebay-europe-24dec : exception', e); process.exit(1); });
