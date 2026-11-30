#!/usr/bin/env node
require(require('path').join(__dirname, '_horloge-notif.cjs'));   // heures calmes : midi (Paris)
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT (30 nov.) — « VENTES À IMPRIMER JUSTE » : le colis déposé sort, l'imprimé est « à déposer »
//  Julien (30 nov.) : « Dans les ventes, ça me met que j'ai un colis à faire, un bordereau imprimé. Tu me
//  mets qu'il y en a 3. Bah non, il n'y en a pas 3, il y en a 2 à envoyer. Il y en a un que j'ai imprimé,
//  comme ça tu peux pas savoir, mais l'autre a été expédié. Donc tu me mets pas à vérifier, tu vérifies
//  sur le site du transporteur et tu me l'enlèves à imprimer. »
//  LA CAUSE (mesurée dans le code) : le serveur ne lisait chez le transporteur que le n° écrit dans
//  l'E-MAIL du bordereau (`meta->>suivi`). Le n° n'est souvent QUE sur l'étiquette (`suiviPdf`), et une
//  étiquette captée par l'extension sans e-mail n'avait aucun sortant : la vente déposée n'était jamais
//  lue, aucune ligne `depart_` ⇒ la règle unique (`ventesPartiesParPreuve`) la gardait « à envoyer »
//  (3 au lieu de 2), puis « à vérifier » une fois sa date estimée passée.
//  Ce contrôle EXÉCUTE le vrai passage du serveur (`passageTransporteurs` ⇒ `passageDeparts`) sur une
//  fausse base PostgREST et de faux transporteurs aux formes MESURÉES (Chronopost SOAP `trackSkybillV2`,
//  Vinted Go `tracking_events`, Mondial Relay `_mvc` — reprises de audit-colis-sortants et
//  audit-suivi-ventes-mr), puis la règle de l'app/du widget/des rappels sur ce qu'il a écrit.
//   J1 son cas : 3 ventes (imprimée pas déposée · déposée chez le transporteur · à imprimer) ⇒
//      2 à envoyer (1 à imprimer, 1 à déposer), 1 partie ;
//   J2 le n° lu sur l'étiquette (suiviPdf) est interrogé chez le transporteur ;
//   J3 une étiquette captée SANS e-mail est interrogée (Vinted Go) ; Mondial Relay : son code postal lu
//      sur LA ligne captée (jamais devinée) ;
//   J4 les formes réelles : Chronopost DB/DC, Vinted Go shipped/created, Mondial Relay « remis », et les
//      e-mails Colissimo « en cours d’acheminement » / Relais Colis « disponible dans votre Relais
//      Colis » ⇒ parti ; « information » ⇒ rien ;
//   J5 un libellé inconnu du transporteur ⇒ « à vérifier » AVEC le texte lu (`lectureAVerifier`) ;
//   J6 identité : un n° porté par deux ventes ou par un achat n'est jamais lu, une étiquette sans sa
//      ligne captée (aucune date) non plus ;
//   J7 litiges : un e-mail qui porte le n° de transaction d'une vente en litige ne fait plus une 2e ligne
//      sans article ; « délai non lu » dit pourquoi quand Vinted n'écrit aucun délai ;
//   J8 la passe « colis » de 15 min visite le vendeur d'un bordereau à `suiviPdf` seul ou d'une étiquette.
//  Données INVENTÉES (dépôt public). `--prouve` : chaque mutation doit rendre ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { prouver } = require('./_mutations-audit.cjs');
const MUTATIONS = {
  'suivi-pdf-ignore-serveur': [['api/_lib/depart-colis.js', "export const suiviBordSortant = (b) => (b ? (String(b.suivi || '').trim() || String(b.suiviPdf || '').trim()) : '');", "export const suiviBordSortant = (b) => (b ? String(b.suivi || '').trim() : '');"]],
  'etiquettes-seules-ignorees': [['api/_lib/depart-colis.js', "  const et = etiquettes && typeof etiquettes === 'object' ? etiquettes : {};", '  const et = {};']],
  'etiquette-sans-date-lue': [['api/_lib/depart-colis.js', '    if (!lab || lab.cap == null) continue;', '']],
  'imprime-compte-a-imprimer': [['api/_lib/depart-vente.js', "  if (imprime) return 'a-deposer';", "  if (imprime) return 'a-imprimer';"]],
  'parti-reste-a-envoyer': [['api/_lib/depart-vente.js', "  if (raison) return 'parti';", '']],
  'inconnu-muet': [['api/_lib/depart-vente.js', "  if (depart.etat !== 'inconnu' && depart.etat !== 'incident') return null;", '  return null;']],
  'mr-label-pdf-oublie': [['api/_lib/transporteurs-lecture.js', "idPdf: it.idPdf || null } : { idPdf: it.idPdf || null });", "idPdf: null } : { idPdf: null });"]],
  'litige-tx-ignore': [['src/litiges.js', "    const o = (e.txMail ? (parTransaction(", "    const o = (false ? (parTransaction("]],
  'frequent-sans-suivipdf': [['api/_lib/colis-frequent.js', "    `app_data?id=like.email_bord_*&meta->>suiviPdf=not.is.null", "    `app_data?id=like.email_bord_*&meta->>suiviPdfX=not.is.null"]],
};
if (process.argv.includes('--prouve')) { prouver(__filename, R, MUTATIONS); return; }

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (m, f) => { try { await f(); } catch (e) { dit(false, m + ' — le contrôle a pu s’exécuter', String((e && e.stack) || e).split('\n').slice(0, 3).join(' ').slice(0, 300)); } };
const importer = (p) => import('file://' + path.join(R, p));
const J = (x) => JSON.stringify(x);

const A = '11111111-2222-3333-4444-555555555555';
process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
process.env.VRM_OWNER_UID = A;
process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
for (const k of ['LAPOSTE_OKAPI_KEY', 'UPS_CLIENT_ID', 'UPS_CLIENT_SECRET']) delete process.env[k];
try { const webpush = require(path.join(R, 'node_modules', 'web-push')); webpush.setVapidDetails = () => {}; webpush.sendNotification = async () => ({ statusCode: 201 }); } catch (_) {}

const H = 3600000;
const iso = (ms) => new Date(ms).toISOString();
// ── Formes MESURÉES des transporteurs (reprises des audits existants) ────────
const cpXml = (sky, evs) => `<?xml version="1.0"?><soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><ns1:trackSkybillV2Response xmlns:ns1="http://cxf.tracking.soap.chronopost.fr/"><return><errorCode>0</errorCode><listEventInfoComp>${evs.map((e) => `<events><code>${e.code}</code><eventDate>${iso(e.ms)}</eventDate><eventLabel>${e.libelle}</eventLabel><officeLabel>VANNES - FR - TEST</officeLabel><zipCode>99999</zipCode></events>`).join('')}<skybillNumber>${sky}</skybillNumber></listEventInfoComp></return></ns1:trackSkybillV2Response></soap:Body></soap:Envelope>`;
const vgJson = (evs) => JSON.stringify({ tracking_events: evs.map((e, i) => ({ id: 'e' + i, message: e.group, timestamp: iso(e.ms), metadata: {}, group: e.group, state: 'delivery' })), meta: {} });
const ent = (s) => s.replace(/é/g, '&#233;').replace(/è/g, '&#232;').replace(/à/g, '&#224;').replace(/'/g, '&#39;');
const ETAPES_MR = ["Colis en préparation chez l'expéditeur", 'Colis remis à Mondial Relay', "Colis sur l'agence de livraison", 'Colis disponible au point de retrait', 'Colis livré au destinataire'];
function fragmentMr({ n, cp, k = 3, jours = [] }) {
  const ul = `<ul class="timeline suivi center-element"> ${ETAPES_MR.map((e, i) => `<li${i < k ? ' class="validate"' : ''}> <p>${ent(e)}</p> </li>`).join(' ')} </ul>`;
  const blocs = jours.map(([date, evs]) => `<div class="infos-account"> <div class="bloc mb-0 infos-colis suivre pt10"> <div class="col-xs-4 col-sm-2 col-md-2 col-lg-2 f-left"> <p>${date}</p> </div> <div class="col-xs-7 f-left"> <h5>${ent(evs[0] ? evs[0][1] : '')}</h5> </div> </div> <div class="bloc bg-white detail-infos" style=""> ${evs.map(([h, l]) => `<div class="step-suivi"> <div class="col-xs-4 col-sm-3 col-md-3 "> <p class="center">${h}</p> </div> <div class="col-xs-8 col-sm-9 col-md-9"> <p>${ent(l)}</p> </div> </div>`).join(' ')} </div> </div>`).join(' ');
  const scripts = `<script type="text/javascript"> var culture = 'fr-FR'; var numeroExpedition = '${n}'; </script> <script> window.dataLayer = window.dataLayer || [] dataLayer.push({ 'event': 'Suivi de Colis', 'CodePostal' : '${cp}', 'Pays' : 'FR' }); </script>`;
  return `<div class="grid"> <div class="row"> ${ul} </div> <div class="row"> ${blocs} </div> </div> ${scripts}`;
}
const reponseMvc = (frag) => JSON.stringify({ Success: true, ModelState: [], Message: frag, Action: 'ReplaceDiv', Data: false });
const PAS_DE_COLIS_MR = JSON.stringify({ Success: false, ModelState: [{ Item1: '', Item2: "Il semble qu'il y ait une erreur de saisie. Merci de vérifier vos informations." }], Message: '<ul class="erreurs"><li class="Error">Il semble qu&#39;il y ait une erreur de saisie. Merci de v&#233;rifier vos informations.</li></ul>', Action: null, Data: null });

// ── Une fausse base à état, à la forme de PostgREST (celle d'audit-suivi-ventes-mr) ──
const base = new Map();
const rep = (c, s = 200) => new Response(typeof c === 'string' ? c : JSON.stringify(c), { status: s, headers: { 'content-type': 'application/json' } });
const chemin = (obj, ch) => { let v = obj; for (const seg of ch.split(/->>|->/)) v = v == null ? undefined : v[seg]; return v; };
const metaDe = (d) => { const m = {}; if (d && typeof d === 'object') for (const [k, v] of Object.entries(d)) { if (v == null || typeof v === 'object') continue; const s = String(v); if (s.length <= 600) m[k] = s; } if (d && d.pdfB64) m._pdf = 'true'; return m; };
const valeur = (l, k) => {
  if (k === 'id') return l.id; if (k === 'owner') return l.owner;
  if (k.startsWith('meta->>')) return metaDe(l.data)[k.slice(7)];
  if (k.startsWith('data->>') || k.startsWith('data->')) { const v = chemin(l.data, k.replace(/^data(->>|->)/, '')); return v == null ? undefined : (typeof v === 'object' ? JSON.stringify(v) : String(v)); }
  return undefined;
};
const teste = (x, op) => {
  const i = op.indexOf('.'); const o = op.slice(0, i), v = op.slice(i + 1);
  if (o === 'eq') return x === v;
  if (o === 'neq') return x !== v;
  if (o === 'like' || o === 'ilike') { const re = new RegExp('^' + v.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/[*%]/g, '.*') + '$', o === 'ilike' ? 'i' : ''); return x != null && re.test(x); }
  if (o === 'in') return v.replace(/^\(|\)$/g, '').split(',').map((y) => y.replace(/^"|"$/g, '')).includes(x);
  if (o === 'is') return v === 'null' ? x == null : true;
  if (o === 'not') { const r = op.slice(i + 1); if (r === 'is.null') return x != null; if (r.startsWith('in.')) return !teste(x, r); return true; }
  if (o === 'gte') return x != null && String(x) >= v;
  if (o === 'lt') return x != null && String(x) < v;
  return true;
};
const filtrer = (u) => {
  const conds = [];
  for (const [k, v] of u.searchParams) { if (['select', 'on_conflict', 'limit', 'order', 'offset', 'or'].includes(k)) continue; conds.push((l) => teste(valeur(l, k), v)); }
  return [...base.entries()].map(([cle, d]) => { const i = cle.indexOf('|'); return { owner: cle.slice(0, i), id: cle.slice(i + 1), data: d }; }).filter((l) => conds.every((c) => c(l)));
};
const projeter = (l, sel) => {
  if (!sel || sel === '*') return { owner: l.owner, id: l.id, data: l.data };
  const o = {};
  for (const part of sel.split(',')) {
    const [alias, ch] = part.includes(':') ? part.split(/:(.+)/) : [part.split(/->>|->/).pop(), part];
    if (ch === 'id' || ch === 'owner') { o[alias] = l[ch]; continue; }
    if (ch === 'data') { o[alias] = l.data; continue; }
    if (ch.startsWith('meta->>')) { const v = metaDe(l.data)[ch.slice(7)]; o[alias] = v == null ? null : v; continue; }
    const v = chemin(l.data, ch.replace(/^data(->>|->)/, ''));
    o[alias] = v === undefined ? null : (/->>[^>]*$/.test(ch) && v != null && typeof v !== 'object' ? String(v) : v);
  }
  return o;
};
const entete = (h, k) => { for (const [x, v] of Object.entries(h || {})) if (x.toLowerCase() === k.toLowerCase()) return String(v); return ''; };
const appels = [];
let transporteur = () => null;   // (URL) ⇒ { status, ctype, body } | null
global.fetch = async (url, opts = {}) => {
  const u = new URL(String(url));
  const m = (opts.method || 'GET').toUpperCase();
  const h = opts.headers || {};
  if (!/supabase\.co$/.test(u.hostname)) {
    appels.push({ host: u.hostname, path: u.pathname, n: u.searchParams.get('skybillNumber') || u.searchParams.get('NumeroExpedition') || u.pathname.split('/').pop(), cp: u.searchParams.get('CodePostal') });
    const r = transporteur(u);
    if (!r) throw new TypeError('fetch failed');
    return new Response(r.body, { status: r.status, headers: { 'content-type': r.ctype } });
  }
  if (u.pathname !== '/rest/v1/app_data') return rep([]);
  if (m === 'POST') {
    const prefer = entete(h, 'Prefer');
    const faits = [];
    for (const r of JSON.parse(opts.body || '[]')) { const cle = `${r.owner || A}|${r.id}`; if (/ignore-duplicates/.test(prefer) && base.has(cle)) continue; base.set(cle, r.data); faits.push({ id: r.id }); }
    return /return=representation/.test(prefer) ? rep(faits, 201) : new Response('', { status: 201 });
  }
  if (m === 'PATCH') { const corps = JSON.parse(opts.body || '{}'); const t = filtrer(u); for (const l of t) base.set(`${l.owner}|${l.id}`, corps.data); return rep(t.map((l) => ({ id: l.id }))); }
  if (m === 'DELETE') { for (const l of filtrer(u)) base.delete(`${l.owner}|${l.id}`); return new Response(null, { status: 204 }); }
  const sel = u.searchParams.get('select') || '';
  return rep(filtrer(u).map((l) => projeter(l, sel)));
};
async function etiquettePdf(lignes) {
  const { PDFDocument, StandardFonts } = require(path.join(R, 'node_modules', 'pdf-lib'));
  const d = await PDFDocument.create();
  const p = d.addPage([420, 595]);
  const f = await d.embedFont(StandardFonts.Helvetica);
  lignes.forEach((t, i) => p.drawText(t, { x: 20, y: 560 - i * 18, size: 10, font: f }));
  return Buffer.from(await d.save()).toString('base64');
}

(async () => {
  let D = null, V = null, L = null, O = null, F = null, LI = null, EC = null;
  await essaie('les modules', async () => {
    D = await importer('api/_lib/depart-colis.js');
    V = await importer('api/_lib/depart-vente.js');
    L = await importer('api/_lib/transporteurs-lecture.js');
    O = await importer('api/_lib/owner.js');
    F = await importer('api/_lib/colis-frequent.js');
    EC = await importer('api/_lib/etat-colis-email.js');
    LI = await importer('src/litiges.js');
    dit(typeof L.passageTransporteurs === 'function' && typeof V.ventesPartiesParPreuve === 'function', 'les règles existent (passage du serveur, règle du départ)');
  });
  if (!D || !V || !L || !O) { console.log(`\n❌ audit-ventes-a-imprimer-juste : ${ko} rouge(s)`); process.exit(1); }
  if (typeof L._reglerPourBanc === 'function') L._reglerPourBanc({ ecartMs: 0 });
  const NOW = Date.now();
  const fn = (o, k) => (o && typeof o[k] === 'function' ? o[k] : () => { throw new Error(k + ' absente'); });
  const passage = (maintenant) => O.contexteVendeur.run({ owner: A }, () => L.passageTransporteurs({ max: 6, budgetMs: 20000, maxDeparts: 6, ...(maintenant ? { maintenant } : {}) }));
  const departsDeLaBase = () => D.departsParSuivi([...base.entries()].filter(([k]) => k.startsWith(A + '|depart_')).map(([k, d]) => projeter({ owner: A, id: k.slice(A.length + 1), data: d }, D.SELECT_DEPART_META)));

  // ── SON CAS : trois ventes Vinted, toutes « à expédier » chez Vinted (liste pas relue depuis 9 jours) ──
  const TX_IMPRIME = '9700000001', TX_DEPOSE = '9700000002', TX_APRINT = '9700000003';
  const N_IMPRIME = 'XW300000001TS', N_DEPOSE = 'XW300000002TS', N_APRINT = 'VGS0000000000003';
  const recu = iso(NOW - 4 * 24 * H);
  const remplirSonCas = () => {
    base.clear(); appels.length = 0;
    base.set(`${A}|main`, { vrm_colis_collected: [] });
    // Bordereaux reçus par e-mail SANS n° dans l'e-mail : le n° est celui lu sur l'étiquette à la réception (`suiviPdf`).
    base.set(`${A}|email_bord_${TX_IMPRIME}`, { type: 'bordereau', transaction: TX_IMPRIME, suivi: '', suiviPdf: N_IMPRIME, transporteurPdf: 'chronopost', pdfLu: 'ok', receivedAt: recu, pdfB64: 'JVBERi0x' });
    base.set(`${A}|email_bord_${TX_DEPOSE}`, { type: 'bordereau', transaction: TX_DEPOSE, suivi: '', suiviPdf: N_DEPOSE, transporteurPdf: 'chronopost', pdfLu: 'ok', receivedAt: recu, pdfB64: 'JVBERi0x' });
    // La 3e : étiquette captée par l'extension (aucun e-mail), son n° relu sur le PDF (`vrm_bord_transporteurs.pdf`).
    base.set(`${A}|harvest_123456_label_${TX_APRINT}`, { uid: '123456', tx: TX_APRINT, capturedAt: recu, pdfB64: 'JVBERi0x' });
    base.set(`${A}|vrm_bord_transporteurs`, { v: 1, pdf: { [TX_APRINT]: { t: 'vinted', s: N_APRINT } }, pdfVus: {} });
  };
  const repTransporteurs = (u) => {
    if (u.hostname === 'ws.chronopost.fr') {
      const n = u.searchParams.get('skybillNumber');
      if (n === N_DEPOSE) return { status: 200, ctype: 'text/xml', body: cpXml(n, [{ code: 'DC', ms: NOW - 80 * H, libelle: 'Envoi en cours de préparation' }, { code: 'DB', ms: NOW - 50 * H, libelle: 'Pris en charge' }, { code: 'TT', ms: NOW - 20 * H, libelle: 'Acheminement' }]) };
      return { status: 200, ctype: 'text/xml', body: cpXml(n, [{ code: 'DC', ms: NOW - 80 * H, libelle: 'Envoi en cours de préparation' }]) };
    }
    if (u.hostname === 'carrier.vintedgo.com') return { status: 200, ctype: 'application/json', body: vgJson([{ group: 'created', ms: NOW - 70 * H }]) };
    return null;
  };

  let partis = null, departs = null;
  await essaie('J1–J3 son cas, de bout en bout', async () => {
    remplirSonCas();
    transporteur = repTransporteurs;
    await passage();
    const lus = appels.map((x) => x.n);
    dit(lus.includes(N_DEPOSE) && lus.includes(N_IMPRIME), 'J2 le n° lu sur SON étiquette (`suiviPdf`, aucun n° dans l’e-mail) est interrogé chez Chronopost', J(lus));
    dit(lus.includes(N_APRINT), 'J3 l’étiquette captée par l’extension SANS e-mail est interrogée chez Vinted Go', J(lus));
    departs = departsDeLaBase();
    const d2 = departs && departs.get(N_DEPOSE);
    dit(!!(d2 && d2.priseAt && Date.parse(d2.priseAt) === NOW - 50 * H), 'J2b déposé : prise en charge datée du « DB » (pas de la préparation)', J(d2 && d2.priseAt));
    const d1 = departs && departs.get(N_IMPRIME);
    dit(!!(d1 && !d1.priseAt && d1.essaiRes === 'ok'), 'J2c imprimé, pas déposé : Chronopost lu, « en préparation » seul ⇒ rien de prouvé', J(d1 && { p: d1.priseAt, r: d1.essaiRes }));
    // La règle de l'app, du widget et des rappels (une seule) sur ce que le serveur a écrit.
    const bordsParTx = { [TX_IMPRIME]: { transaction: TX_IMPRIME, suivi: '', suiviPdf: N_IMPRIME, receivedAt: recu }, [TX_DEPOSE]: { transaction: TX_DEPOSE, suivi: '', suiviPdf: N_DEPOSE, receivedAt: recu } };
    partis = V.ventesPartiesParPreuve({ txs: [TX_IMPRIME, TX_DEPOSE, TX_APRINT], bordsParTx, departs, lignesEmail: [], etiquettes: { [TX_APRINT]: { t: 'vinted', s: N_APRINT } } });
    dit(partis.size === 1 && partis.has(TX_DEPOSE) && /Chronopost l’a pris en charge/.test(partis.get(TX_DEPOSE).phrase), 'J1 la vente déposée est PARTIE (« Chronopost l’a pris en charge le … ») ; les deux autres non', J([...partis.entries()].map(([k, v]) => [k, v.phrase])));
    const etape = fn(V, 'etapeEnvoiVente');
    const imprimes = new Set([TX_IMPRIME, TX_DEPOSE]);   // il avait imprimé les deux premières
    const etapes = [TX_IMPRIME, TX_DEPOSE, TX_APRINT].map((tx) => etape({ aExpedier: true, raison: partis.get(tx) || null, imprime: imprimes.has(tx), pret: true }));
    const c = fn(V, 'compterEnvois')(etapes);
    dit(c.aEnvoyer === 2 && c.aImprimer === 1 && c.aDeposer === 1 && c.partis === 1 && c.sansBordereau === 0, 'J1b son écran : 2 à envoyer (1 à imprimer, 1 à déposer), 1 partie — plus « 3 »', J({ etapes, c }));
    dit(etape({ aExpedier: false, raison: null, imprime: true, pret: true }) === null && etape({ aExpedier: true, raison: null, imprime: false, pret: false }) === 'sans-bordereau', 'J1c annulée ⇒ hors liste ; aucun bordereau ⇒ « sans bordereau »');
  });

  await essaie('J3b Mondial Relay : étiquette captée seule, code postal lu sur SA ligne', async () => {
    base.clear(); appels.length = 0;
    base.set(`${A}|main`, { vrm_colis_collected: [] });
    const TX = '9700000010', N = '30000099';
    base.set(`${A}|harvest_123456_label_${TX}`, { uid: '123456', tx: TX, capturedAt: iso(NOW - 30 * H), pdfB64: await etiquettePdf(['EXPEDITEUR : VENDEUR TEST', 'DESTINATAIRE : ACHETEUR TEST', 'POINT RELAIS : TABAC FICTIF', '56000 VANNES', 'Mondial Relay SAS 59650 VILLENEUVE D ASCQ']) });
    base.set(`${A}|vrm_bord_transporteurs`, { v: 1, pdf: { [TX]: { t: 'mondialrelay', s: N } }, pdfVus: {} });
    transporteur = (u) => {
      if (u.hostname !== 'www.mondialrelay.fr') return null;
      if (u.searchParams.get('NumeroExpedition') !== N || u.searchParams.get('CodePostal') !== '56000') return { status: 200, ctype: 'application/json; charset=utf-8', body: PAS_DE_COLIS_MR };
      return { status: 200, ctype: 'application/json; charset=utf-8', body: reponseMvc(fragmentMr({ n: N, cp: '56000', k: 2, jours: [['29/11/2026', [['17:33', 'Colis pris en charge en Point Relais']]], ['28/11/2026', [['18:02', "Colis en préparation chez l'expéditeur"]]]] })) };
    };
    await passage();
    const l = base.get(`${A}|depart_mondialrelay_${N}`);
    const r = appels.filter((x) => x.host === 'www.mondialrelay.fr');
    dit(!!(l && l.cpsPdf === '56000' && r.length === 1 && r[0].cp === '56000'), 'J3b le PDF lu est celui de la ligne CAPTÉE (harvest_…_label_…) : code postal 56000, une requête', J({ cps: l && l.cpsPdf, r }));
    dit(!!(l && l.priseAt && l.cp === '56000'), 'J3c l’écho prouve le code postal : pris en charge', J(l && { p: l.priseAt, cp: l.cp, r: l.essaiRes }));
  });

  await essaie('J4 les formes réelles des transporteurs (dépôt prouvé ou non)', async () => {
    const T = await importer('api/_lib/transporteurs.js');
    const prise = fn(D, 'priseEnCharge');
    const cp = (evs) => T.lireReponseChronopost(200, 'text/xml', cpXml('XW300000050TS', evs), { suivi: 'XW300000050TS' });
    dit(prise(cp([{ code: 'DC', ms: NOW - 9 * H, libelle: 'Prépa' }, { code: 'DB', ms: NOW - 5 * H, libelle: 'Pris en charge' }]), 'chronopost') === NOW - 5 * H, 'Chronopost DC → DB ⇒ déposé (date du DB)');
    dit(prise(cp([{ code: 'DC', ms: NOW - 9 * H, libelle: 'Prépa' }]), 'chronopost') === null, 'Chronopost DC seul (étiquette) ⇒ rien');
    const vg = (evs) => T.lireReponseVintedGo(200, 'application/json', vgJson(evs), { suivi: 'VGS0000000000050' });
    dit(prise(vg([{ group: 'shipped', ms: NOW - 6 * H }, { group: 'created', ms: NOW - 9 * H }]), 'vinted') === NOW - 6 * H && prise(vg([{ group: 'created', ms: NOW - 9 * H }]), 'vinted') === null, 'Vinted Go shipped ⇒ déposé ; created seul ⇒ rien');
    // Colissimo, Relais Colis : pas lus chez le transporteur (décision du 16 nov.) — leurs E-MAILS font foi, par le n° EXACT.
    const ligneEmail = (carrier, suivi, subject) => ({ carrier, suivi, subject, status: EC.etatColisDepuisTexte(subject, ''), sens: 'sortant', receivedAt: iso(NOW - 10 * H) });
    const bords = { 9700000020: { transaction: '9700000020', suivi: '6A41000000777', receivedAt: iso(NOW - 40 * H) }, 9700000021: { transaction: '9700000021', suivi: '4100000500777', receivedAt: iso(NOW - 40 * H) }, 9700000022: { transaction: '9700000022', suivi: '6A41000000778', receivedAt: iso(NOW - 40 * H) } };
    const lignes = [ligneEmail('colissimo', '6A41000000777', 'Votre colis est en cours d’acheminement'), ligneEmail('relaiscolis', '4100000500777', 'Votre colis est disponible dans votre Relais Colis'), ligneEmail('colissimo', '6A41000000778', 'Information sur votre colis')];
    const m = V.ventesPartiesParPreuve({ txs: Object.keys(bords), bordsParTx: bords, lignesEmail: lignes });
    dit(lignes[0].status === 'transit' && lignes[1].status === 'available' && m.has('9700000020') && m.has('9700000021'), 'Colissimo « en cours d’acheminement » et Relais Colis « disponible dans votre Relais Colis » (n° EXACT de SON bordereau) ⇒ parti', J({ s: lignes.map((x) => x.status), partis: [...m.keys()] }));
    dit(!m.has('9700000022'), 'un e-mail qui ne constate rien (« Information sur votre colis ») ⇒ reste à envoyer', J(lignes[2].status));
  });

  await essaie('J5 un libellé inconnu ⇒ « à vérifier » AVEC le texte lu', async () => {
    const av = fn(V, 'lectureAVerifier');
    const x = av({ carrier: 'chronopost', essaiRes: 'ok', etat: 'inconnu', derLib: 'Envoi en attente de complément d’adresse', priseAt: null });
    dit(!!(x && x.texte === 'Envoi en attente de complément d’adresse' && x.nom === 'Chronopost'), 'inconnu ⇒ le texte du transporteur est dit, avec son nom', J(x));
    dit(av({ carrier: 'chronopost', essaiRes: 'ok', etat: 'en_route', detail: 'prepare', derLib: 'Envoi en cours de préparation' }) === null && av({ essaiRes: 'bloque', etat: 'inconnu', derLib: 'x' }) === null && av({ essaiRes: 'ok', etat: 'inconnu', derLib: 'x', priseAt: iso(NOW) }) === null && av(null) === null, 'rien à dire : étiquette seule, lecture refusée, déjà déposé, rien lu');
    const fs = require('fs');
    const app = fs.readFileSync(path.join(R, 'src/ecrans/Comptabilite.jsx'), 'utf8');
    dit(/lectureTransporteurVente\(e\.txn, b\)/.test(app) && /envois\.transpAVerifier/.test(app), 'Ventes : la rangée porte la note « À vérifier · <transporteur> dit « … » »');
  });

  await essaie('J6 identité', async () => {
    const s = D.sortantsDuVendeur({
      bords: [{ transaction: '9700000030', suivi: '', suiviPdf: 'XW300000030TS', receivedAt: iso(NOW - 20 * H) }, { transaction: '9700000031', suivi: '', suiviPdf: 'XW300000030TS', receivedAt: iso(NOW - 20 * H) }],
      etiquettes: { 9700000032: { t: 'chronopost', s: 'XW300000032TS' }, 9700000033: { t: 'chronopost', s: 'XW300000033TS' }, 9700000030: { t: 'chronopost', s: 'XW300000099TS' } },
      labels: [{ id: 'harvest_1_label_9700000032', tx: '9700000032', cap: iso(NOW - 10 * H) }],
    });
    const it = D.departsAInterroger({ sortants: s, departs: new Map(), entrants: new Set(), maintenant: NOW, max: 10, parTransporteur: 10 }).map((x) => x.suivi);
    dit(!it.includes('XW300000030TS'), 'un n° porté par DEUX ventes ⇒ ambigu, jamais lu', J(it));
    dit(it.includes('XW300000032TS') && !it.includes('XW300000033TS'), 'une étiquette relue sans SA ligne captée (aucune date) ⇒ pas lue (jamais un vieux n° relu sans fin)', J(it));
    dit(!it.includes('XW300000099TS'), 'une étiquette dont la transaction a déjà son e-mail : le n° de l’e-mail/étiquette de la transaction, pas un second', J(it));
    const achat = D.departsAInterroger({ sortants: D.sortantsDuVendeur({ bords: [{ transaction: '9700000040', suivi: '', suiviPdf: 'XW300000040TS', receivedAt: iso(NOW - 20 * H) }] }), entrants: new Set(['XW300000040TS']), maintenant: NOW, max: 10, parTransporteur: 10 });
    dit(achat.length === 0, 'un n° qui est aussi un ACHAT ⇒ jamais lu comme départ', J(achat));
  });

  await essaie('J7 litiges : une identité, une ligne', async () => {
    const vente = { transaction_id: 9700000050, conversation_id: '', title: 'nike air max 1 athletic department bleu taille 44', status: 'Transaction suspendue', transaction_user_status: 'needs_action', date: iso(NOW - 6 * 24 * H) };
    const brut = 'Bonjour, L’acheteur a signalé un problème avec la commande. Voir la transaction : https://www.vinted.fr/member/transactions/9700000050';
    const res = LI.litigesEnCours({ ventes: [vente], achats: [], emails: [{ id: 'email_inconnu_x1', subject: 'Action requise : problème avec la commande « nike air max 1 athletic department bleu taille 44 »', receivedAt: iso(NOW - 2 * 24 * H), brut }], etats: () => null, numeroDe: () => '124' });
    const actifs = res.lignes.filter((l) => !l.ancien);
    dit(actifs.length === 1 && actifs[0].commande && actifs[0].num === '124' && actifs[0].genre === 'probleme', 'l’e-mail qui porte le n° de SA transaction rejoint la ligne de la vente (N°124) : plus de « Litige » sans article', J(actifs.map((l) => [l.cle, l.genre, l.num])));
    dit(fn(LI, 'raisonSansDelai')(actifs[0]) === 'vinted-aucun', '« délai non lu » dit pourquoi : Vinted n’écrit aucun délai pour un litige', fn(LI, 'raisonSansDelai')(actifs[0]));
    const deux = LI.litigesEnCours({ ventes: [vente], achats: [], emails: [{ id: 'email_inconnu_x2', subject: 'Action requise : problème avec la commande « nike air max 1 athletic department bleu taille 44 »', receivedAt: iso(NOW - 2 * 24 * H), brut: 'https://www.vinted.fr/member/transactions/9700000051 https://www.vinted.fr/member/transactions/9700000052' }], etats: () => null, numeroDe: () => '124' });
    dit(deux.lignes.filter((l) => !l.ancien).length === 2, 'deux n° de transaction dans l’e-mail : on ne choisit pas (jamais par le titre)');
  });

  await essaie('J8 la passe « colis » de 15 min visite ces vendeurs', async () => {
    const q = fn(F, 'requetesColisDus')(NOW);
    dit(q.some((x) => /email_bord_\*&meta->>suiviPdf=not\.is\.null/.test(x)) && q.some((x) => /harvest_\*_label_\*&meta->>tx=not\.is\.null&meta->>capturedAt=gte\./.test(x)), 'un bordereau au n° d’étiquette seul, ou une étiquette captée, fait visiter son vendeur (1re lecture sans attendre le cron du matin)', J(q.slice(-3)));
  });

  console.log(ko ? `\n❌ audit-ventes-a-imprimer-juste : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-ventes-a-imprimer-juste : ${ok} verts — le colis déposé sort (le transporteur tranche), l’imprimé est « à déposer », jamais « 3 »`);
  process.exit(ko ? 1 : 0);
})();
