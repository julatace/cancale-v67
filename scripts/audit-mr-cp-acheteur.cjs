#!/usr/bin/env node
require('./_source-app.cjs').brancher();   // (22 nov., intégration finale) Comptabilite vit dans src/ecrans/ : la lecture d'App.jsx rend le texte entier
require(require('path').join(__dirname, '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT (4 déc., chantier suivi-mr-acheteur) — UN COLIS VENDU PAR MONDIAL RELAY SE LIT AVEC LE CODE POSTAL DE L'ACHETEUR
//  Mesuré sur sa base et chez Mondial Relay (lecture seule) : la route `_mvc` n'accepte que le code postal du
//  DESTINATAIRE (l'adresse de l'acheteur), pas celui du point relais écrit sur l'étiquette. 19 ventes restaient
//  « code postal refusé » pour toujours — dont 5 déjà livrées — et Julien a réimprimé des bordereaux de colis partis.
//  Ce contrôle EXÉCUTE le vrai passage (`passageTransporteurs` ⇒ `passageDeparts`) sur une fausse base PostgREST
//  (formes réelles anonymisées : `email_bord_{tx}`, `email_sale_tx{tx}.adresse` « rue, Ville, CP, FR, France »,
//  `email_invoice_tx{tx}.buyerAddress`) et un faux mondialrelay.fr qui ne renvoie l'écho QU'AU code de l'acheteur.
//   A1 l'adresse ⇒ le code (FR 5 chiffres, zéro de tête gardé ; NL « 5916 NE » ⇒ « 5916NE ») ; jamais un n° de rue ;
//   A2 un colis neuf : le code de l'ACHETEUR est essayé EN PREMIER ⇒ écho ⇒ prouvé, pris en charge ;
//   A3 une ligne déjà « cp-inconnu » (tous les codes de l'étiquette refusés) se relit dès qu'une adresse existe ;
//   A4 sans e-mail de vente : la FACTURE donne le code ;
//   A5 aucune adresse : aucune requête chez Mondial Relay, la ligne le dit ; l'e-mail arrive après ⇒ relu 12 h plus tard ;
//   A6 l'adresse n'est écrite nulle part (seuls les codes) ; un retour (`rt:`) ne prend jamais l'adresse d'un acheteur.
//  `--prouve` : chaque mutation doit rendre ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { prouver } = require('./_mutations-audit.cjs');
const MUTATIONS = {
  'etiquette-avant-acheteur': [['api/_lib/depart-colis.js', "  const a = listeCp(t.cpsAch).find((x) => !refuses.includes(x));\n  if (a) return { cp: a, source: 'acheteur' };\n", '']],
  'adresse-jamais-lue': [['api/_lib/transporteurs-lecture.js', '      if (D.achARelire(vu, maintenant)) {', '      if (false) {']],
  'abandon-definitif': [['api/_lib/depart-colis.js', "  if (t.carrier === 'mondialrelay' && mrSansCodePostal(t)) return msDe(t.achLu) + ACH_RELIRE_MS;", "  if (t.carrier === 'mondialrelay' && mrSansCodePostal(t)) return Infinity;"]],
  'phrase-avant-adresse': [['api/_lib/depart-colis.js', 'export const mrSansCodePostal = (t) => cpsAJour(t) && !!t.achLu && !cpDepartMr(t);', 'export const mrSansCodePostal = (t) => cpsAJour(t) && !cpDepartMr(t);']],
  'nl-lettres-perdues': [['api/_lib/depart-colis.js', ".replace(/[\\s\\u00a0]+/g, '');", ".replace(/[\\s\\u00a0]+.*$/g, '');"]],
  'facture-ignoree': [['api/_lib/transporteurs-lecture.js', "(r && (r.adresse || r.facture))", "(r && r.adresse)"]],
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

// ── Le fragment `_mvc` de Mondial Relay, à la forme MESURÉE (audit-mondialrelay-serveur) ──
const ent = (s) => s.replace(/é/g, '&#233;').replace(/è/g, '&#232;').replace(/à/g, '&#224;').replace(/'/g, '&#39;');
const ETAPES = ["Colis en préparation chez l'expéditeur", 'Colis remis à Mondial Relay', "Colis sur l'agence de livraison", 'Colis disponible au point de retrait', 'Colis livré au destinataire'];
function fragment({ n, cp, k = 3, jours = [] }) {
  const ul = `<ul class="timeline suivi center-element"> ${ETAPES.map((e, i) => `<li${i < k ? ' class="validate"' : ''}> <p>${ent(e)}</p> </li>`).join(' ')} </ul>`;
  const blocs = jours.map(([date, evs]) => `<div class="infos-account"> <div class="bloc mb-0 infos-colis suivre pt10"> <div class="col-xs-4 col-sm-2 col-md-2 col-lg-2 f-left"> <p>${date}</p> </div> <div class="col-xs-7 f-left"> <h5>${ent(evs[0] ? evs[0][1] : '')}</h5> </div> </div> <div class="bloc bg-white detail-infos" style=""> ${evs.map(([h, l]) => `<div class="step-suivi"> <div class="col-xs-4 col-sm-3 col-md-3 "> <p class="center">${h}</p> </div> <div class="col-xs-8 col-sm-9 col-md-9"> <p>${ent(l)}</p> </div> </div>`).join(' ')} </div> </div>`).join(' ');
  const scripts = `<script type="text/javascript"> var culture = 'fr-FR'; var numeroExpedition = '${n}'; </script> <script> window.dataLayer = window.dataLayer || [] dataLayer.push({ 'event': 'Suivi de Colis', 'CodePostal' : '${cp}', 'Pays' : 'FR' }); </script>`;
  return `<div class="grid"> <div class="row"> ${ul} </div> <div class="row"> ${blocs} </div> </div> ${scripts}`;
}
const reponseMvc = (frag) => JSON.stringify({ Success: true, ModelState: [], Message: frag, Action: 'ReplaceDiv', Data: false });
const PAS_DE_COLIS = JSON.stringify({ Success: false, ModelState: [{ Item1: '', Item2: "Il semble qu'il y ait une erreur de saisie. Merci de vérifier vos informations." }], Message: '<ul class="erreurs"><li class="Error">Il semble qu&#39;il y ait une erreur de saisie. Merci de v&#233;rifier vos informations.</li></ul>', Action: null, Data: null });
const J10 = ['10/11/2026', [['18:02', "Colis en préparation chez l'expéditeur"]]];
const J11 = ['11/11/2026', [['17:33', 'Colis pris en charge en Point Relais']]];
const J12 = ['12/11/2026', [['07:32', 'Colis en route vers le point de livraison']]];

// ── Une fausse base à état, à la forme de PostgREST ──────────────────────────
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
  if (o === 'like' || o === 'ilike') { const re = new RegExp('^' + v.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/[*%]/g, '.*') + '$', o === 'ilike' ? 'i' : ''); return x != null && re.test(x); }
  if (o === 'in') return v.replace(/^\(|\)$/g, '').split(',').map((y) => y.replace(/^"|"$/g, '')).includes(x);
  if (o === 'is') return v === 'null' ? x == null : true;
  return true;
};
const filtrer = (u) => {
  const conds = [];
  for (const [k, v] of u.searchParams) { if (['select', 'on_conflict', 'limit', 'order', 'offset'].includes(k)) continue; conds.push((l) => teste(valeur(l, k), v)); }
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
let mr = () => null;   // (URL) ⇒ { status, body } | null
global.fetch = async (url, opts = {}) => {
  const u = new URL(String(url));
  const m = (opts.method || 'GET').toUpperCase();
  const h = opts.headers || {};
  if (!/supabase\.co$/.test(u.hostname)) {
    appels.push({ host: u.hostname, path: u.pathname, n: u.searchParams.get('NumeroExpedition'), cp: u.searchParams.get('CodePostal') });
    const r = u.hostname === 'www.mondialrelay.fr' ? mr(u) : null;
    if (!r) throw new TypeError('fetch failed');
    return new Response(r.body, { status: r.status, headers: { 'content-type': 'application/json; charset=utf-8' } });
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

// ── Une étiquette Mondial Relay INVENTÉE (vrai PDF, texte simple) ────────────
const POINT = 'TABAC DU PORT FICTIF';
async function etiquette(lignes) {
  const { PDFDocument, StandardFonts } = require(path.join(R, 'node_modules', 'pdf-lib'));
  const d = await PDFDocument.create();
  const p = d.addPage([420, 595]);
  const f = await d.embedFont(StandardFonts.Helvetica);
  lignes.forEach((t, i) => p.drawText(t, { x: 20, y: 560 - i * 18, size: 10, font: f }));
  return Buffer.from(await d.save()).toString('base64');
}
const LIGNES_OK = ['EXPEDITEUR : VENDEUR TEST', '1 RUE DU QUAI', '35260 CANCALE', 'DESTINATAIRE : ACHETEUR TEST', `POINT RELAIS : ${POINT}`, '12 RUE IMAGINAIRE', '56000 VANNES', '56300000041234567890123456', 'Mondial Relay SAS 59650 VILLENEUVE D ASCQ'];
const LIGNES_SANS_CP = ['EXPEDITEUR : VENDEUR TEST', 'DESTINATAIRE : ACHETEUR TEST', '56300000071234567890123456'];

(async () => {
  let D = null, L = null, O = null, T = null;
  await essaie('les modules', async () => {
    D = await importer('api/_lib/depart-colis.js');
    L = await importer('api/_lib/transporteurs-lecture.js');
    O = await importer('api/_lib/owner.js');
    T = await importer('api/_lib/transporteurs.js');
    dit(typeof D.cpsDeLEtiquette === 'function' && typeof D.cpDepartMr === 'function' && typeof L.passageTransporteurs === 'function', 'les règles existent (cpsDeLEtiquette, cpDepartMr, passage)');
  });
  if (!D || !L || !O || !T) { console.log(`\n❌ audit-suivi-ventes-mr : ${ko} rouge(s)`); process.exit(1); }
  if (typeof L._reglerPourBanc === 'function') L._reglerPourBanc({ ecartMs: 0 });
  const NOW = Date.now(), H = 3600000;
  const TX1 = '9100000011', TX2 = '9100000012', TX3 = '9100000013', TX4 = '9100000014';
  const N1 = '30000014', N2 = '30000017', N3 = '30000018', N4 = '30000019';
  const ADR = (cp) => `12 rue Imaginaire, Villefictive, ${cp}, FR, France`;

  await essaie('A1 l’adresse', async () => {
    dit(D.cpDeLAdresse(ADR('16600')) === '16600' && D.cpDeLAdresse('1 via Finta, Roma, 00121, IT, Italia') === '00121' && D.cpDeLAdresse('Straat 9, Dorp, 5916 NE, NL, Nederland') === '5916NE', 'A1 le code de l’adresse : FR, IT (zéro de tête gardé), NL lettres collées', J([D.cpDeLAdresse(ADR('16600')), D.cpDeLAdresse('1 via Finta, Roma, 00121, IT, Italia'), D.cpDeLAdresse('Straat 9, Dorp, 5916 NE, NL, Nederland')]));
    dit(D.cpDeLAdresse('25000 rue longue, Ville') === '' && D.cpDeLAdresse('') === '' && D.cpDeLAdresse('rue, Ville, ABCDE, FR, France') === '', 'A1b pas de code pays ⇒ rien (jamais un n° de rue pris pour un code)');
  });

  const bord = async (tx, suivi, lignes) => base.set(`${A}|email_bord_${tx}`, { type: 'bordereau', transaction: tx, suivi, transporteur: 'mondialrelay', receivedAt: new Date(NOW - 20 * H).toISOString(), pdfB64: lignes ? await etiquette(lignes) : null });
  const vente = (tx, adresse) => base.set(`${A}|email_sale_tx${tx}`, { type: 'vente', transaction: tx, adresse, nomComplet: 'Acheteur Fictif' });
  const facture = (tx, adresse) => base.set(`${A}|email_invoice_tx${tx}`, { type: 'facture_pro', transaction: tx, buyerAddress: adresse, buyerName: 'Acheteur Fictif' });
  const passage = (maintenant) => O.contexteVendeur.run({ owner: A }, () => L.passageTransporteurs({ max: 6, budgetMs: 20000, maxDeparts: 6, ...(maintenant ? { maintenant } : {}) }));
  const ligneD = (n) => base.get(`${A}|depart_mondialrelay_${n}`) || null;
  const mrAppels = () => appels.filter((x) => x.host === 'www.mondialrelay.fr');
  const accepte = (n, cpBon) => (u) => {
    if (u.pathname !== '/_mvc/fr-FR/SuiviExpedition/RechercherJsonResponsive') return null;
    const num = u.searchParams.get('NumeroExpedition'), cp = u.searchParams.get('CodePostal');
    if (num !== n || cp !== cpBon) return { status: 200, body: PAS_DE_COLIS };
    return { status: 200, body: reponseMvc(fragment({ n, cp, k: 3, jours: [J12, J11, J10] })) };
  };

  await essaie('A2 colis neuf', async () => {
    base.clear(); appels.length = 0;
    base.set(`${A}|main`, { vrm_colis_collected: [] });
    await bord(TX1, N1, LIGNES_OK);          // l'étiquette : 35260 (vendeur) et 56000 (point relais)
    vente(TX1, ADR('29000'));
    mr = accepte(N1, '29000');
    await passage();
    const l = ligneD(N1), r = mrAppels();
    dit(r.length === 1 && r[0].cp === '29000', 'A2 le code de l’ACHETEUR est essayé en premier (une seule requête)', J(r.map((x) => x.cp)));
    dit(l && l.essaiRes === 'ok' && l.cp === '29000' && l.cpsAch === '29000' && !!l.priseAt, 'A2b l’écho le prouve : pris en charge', J(l && { r: l.essaiRes, cp: l.cp, ach: l.cpsAch, prise: l.priseAt }));
    const tout = JSON.stringify([...base.entries()].filter(([k]) => /depart_/.test(k)));
    dit(!/Imaginaire|Villefictive|Acheteur/.test(tout), 'A6 l’adresse n’est écrite nulle part (seuls les codes postaux)');
  });

  await essaie('A3 ligne bloquée', async () => {
    base.clear(); appels.length = 0;
    base.set(`${A}|main`, { vrm_colis_collected: [] });
    await bord(TX2, N2, LIGNES_OK);
    // La ligne telle qu'elle est sur sa base : étiquette lue (règle d'aujourd'hui), ses codes refusés, 4 essais.
    base.set(`${A}|depart_mondialrelay_${N2}`, { v: 1, sens: 'sortant', suivi: N2, carrier: 'mondialrelay', cpsPdf: '35260,56000', cpsRefuses: '35260,56000', cpsLu: new Date(NOW - 30 * H).toISOString(), cpsV: 2, essai: new Date(NOW - 30 * H).toISOString(), essaiRes: 'cp-inconnu', essais: 4, fini: false, clos: false });
    vente(TX2, 'Straat 9, Dorp, 5916 NE, NL, Nederland');
    mr = accepte(N2, '5916NE');
    await passage();
    const l = ligneD(N2), r = mrAppels();
    dit(r.length === 1 && r[0].cp === '5916NE' && l && l.essaiRes === 'ok' && l.cp === '5916NE', 'A3 une ligne « code postal refusé » se relit avec le code de l’acheteur (NL lettres collées) ⇒ prouvée', J({ r: r.map((x) => x.cp), l: l && { res: l.essaiRes, cp: l.cp } }));
  });

  await essaie('A4 facture', async () => {
    base.clear(); appels.length = 0;
    base.set(`${A}|main`, { vrm_colis_collected: [] });
    await bord(TX3, N3, LIGNES_OK);
    facture(TX3, ADR('07181'));
    mr = accepte(N3, '07181');
    await passage();
    const l = ligneD(N3);
    dit(mrAppels()[0] && mrAppels()[0].cp === '07181' && l && l.essaiRes === 'ok', 'A4 sans e-mail de vente, la facture donne le code (zéro de tête gardé)', J({ r: mrAppels().map((x) => x.cp), res: l && l.essaiRes }));
  });

  await essaie('A5 aucune adresse', async () => {
    base.clear(); appels.length = 0;
    base.set(`${A}|main`, { vrm_colis_collected: [] });
    await bord(TX4, N4, LIGNES_SANS_CP);
    mr = accepte(N4, '44000');
    await passage();
    const l = ligneD(N4);
    dit(mrAppels().length === 0 && l && l.essaiRes === 'cp-inconnu' && !!l.achLu, 'A5 ni étiquette ni adresse ⇒ AUCUNE requête ; la ligne le dit (adresse cherchée)', J(l && { r: l.essaiRes, ach: l.achLu }));
    const m = D.departDeMeta({ id: `depart_mondialrelay_${N4}`, ...Object.fromEntries(Object.entries(l).map(([k, v]) => [k, v == null || typeof v === 'object' ? v : String(v)])) });
    dit(D.mrSansCodePostal(m) === true && Number.isFinite(D.prochainEssaiDepart(m)), 'A5b « sans code postal » mais PAS abandonné pour toujours : l’adresse se recherche', J({ sans: D.mrSansCodePostal(m), quand: D.prochainEssaiDepart(m) }));
    vente(TX4, ADR('44000'));
    await passage(NOW + 2 * H);
    dit(mrAppels().length === 0, 'A5c avant 12 h : rien (aucune relecture en boucle)', J(mrAppels()));
    await passage(NOW + 13 * H);
    const l2 = ligneD(N4);
    dit(mrAppels().length === 1 && mrAppels()[0].cp === '44000' && l2 && l2.essaiRes === 'ok', 'A5d l’e-mail de vente arrivé : relu 12 h plus tard, code de l’acheteur ⇒ prouvé', J({ r: mrAppels().map((x) => x.cp), res: l2 && l2.essaiRes }));
  });

  await essaie('A7 la phrase', async () => {
    const m = D.departDeMeta({ id: 'depart_mondialrelay_30000020', suivi: '30000020', carrier: 'mondialrelay', cpsPdf: '35260,56000', cpsRefuses: '35260,56000', cpsLu: new Date(NOW - H).toISOString(), cpsV: 2, essaiRes: 'cp-inconnu', essais: 4, essai: new Date(NOW - H).toISOString() });
    dit(D.mrSansCodePostal(m) === false, 'A7 tant que l’adresse de l’acheteur n’a pas été cherchée, Ventes ne dit pas « suivi impossible »', J(D.mrSansCodePostal(m)));
  });

  await essaie('A6 retour', async () => {
    dit(D.txVenteDuSortant('vt:9100000011') === '9100000011' && D.txVenteDuSortant('rt:9100000011') === null, 'A6b un bordereau de RETOUR ne prend jamais l’adresse d’un acheteur');
  });

  console.log(ko ? `\n❌ audit-mr-cp-acheteur : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-mr-cp-acheteur : ${ok} verts — un colis vendu Mondial Relay se lit avec le code postal de l’acheteur, prouvé par l’écho, jamais abandonné pour toujours`);
  process.exit(ko ? 1 : 0);
})();
