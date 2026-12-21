#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — UNE VENTE VESTIAIRE EXPÉDIÉE DEVIENT « ENVOYÉE » (16 déc., vestiaire-suivi)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « Le bordereau a bien été capté, l'annonce a bien été envoyée, mais ça n'a pas dû prendre en compte le
// numéro de suivi, et lorsque le mail de confirmation d'envoi est arrivé, ça n'a pas mis à jour dans VRM comme quoi ça
// a bien été expédié. » Ce contrôle EXÉCUTE le vrai code (§4.10) : la route `api/email-inbound.js`, le passage serveur
// `passageTransporteurs` (fausse base PostgREST à la forme réelle, un vrai PDF fabriqué par pdf-lib) et le vrai
// `background.js` de l'extension (`_fond-vm.cjs`). Formes MESURÉES de `vc_ventes` (2026-12-11-vestiaire-a-expedier.md :
// `etat: 'ACTION_NEEDED'`, `sources: ['ventes']`, `aExpedier: false`, `bordereau: { id: 'vc_label_{pid}', at }`).
// Aucune donnée réelle : n°, réf, titres, adresses inventés. ⚠️ La forme RÉELLE de l'e-mail d'expédition de Vestiaire
// n'a jamais été vue : les e-mails ci-dessous ne fabriquent que ce que la règle exige (un sujet qui constate l'envoi,
// une réf ou un n° de suivi) — aucune mise en page n'est supposée.
//   S  le serveur lit chez le transporteur le n° d'une vente à envoyer « ACTION_NEEDED » (avant : jamais, `aExpedier` seul) ;
//   P  le n° manquant est lu sur LE bordereau de CETTE vente (`vc_label_{pid}`), une fois, jamais un autre ;
//   E  l'e-mail d'expédition relié par la réf ⇒ la vente sort de « à envoyer » ; par le n° exact ⇒ idem ;
//   I  50 ventes au même titre : seule celle de la réf bouge ; réf inconnue, deux réf, réf ≠ n° ⇒ rien, gardé « à vérifier » ;
//   R  un rappel « il vous reste … pour expédier » n'est jamais une expédition ; lecture ratée ⇒ 503, rien écrit ;
//   X  l'extension (5.675) garde la preuve de l'e-mail quand elle relit « Mes ventes ».
// `--prouve` : chaque mutation doit rendre ROUGE.
'use strict';
require(require('path').join(__dirname, '_horloge-notif.cjs'));
const path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { prouver } = require('./_mutations-audit.cjs');
const MUTATIONS = {
  'drapeau-seul': [['api/_lib/depart-colis.js', "const suivre = v.aExpedier === true || aExpedierVc(v) ||", "const suivre = v.aExpedier === true ||"]],
  'email-pas-une-preuve': [['api/_lib/vestiaire-regle.js', "  if (tEm) return { prouvee: true, t: tEm, preuve: 'email' };", '']],
  'titre-identite': [['api/_lib/vestiaire-expedition.js', "const parPid = pid ? entrees.filter(([id, v]) => id === pid || String(v.productId == null ? '' : v.productId) === pid) : [];", "const parPid = pid ? entrees.filter(([id, v]) => id === pid || String(v.productId == null ? '' : v.productId) === pid || String(v.titre || '') === String((entrees.find(([i]) => i === pid) || [0, {}])[1].titre || '#')) : [];"]],
  'deux-refs-acceptees': [['api/_lib/vestiaire-expedition.js', "  if (refs.length > 1) return { ok: false,", "  if (false) return { ok: false,"]],
  'contradiction-ignoree': [['api/_lib/vestiaire-expedition.js', "    if (parSuivi.some(([id]) => id !== choisie[0])) return rien(", "    if (false) return rien("]],
  'condition-prise': [['api/_lib/vestiaire-expedition.js', "  return SUJET_ENVOI.test(s) && !SUJET_PAS_ENVOI.test(s);", "  return SUJET_ENVOI.test(s);"]],
  'suivi-ecrase': [['api/_lib/vestiaire-expedition.js', "  if (!normaliserSuivi(v.suivi) && lu.chronopost) {", "  if (lu.chronopost) {"]],
  'etiquette-pas-lue': [['api/_lib/transporteurs-lecture.js', "  try { vcVentes = await completerSuiviVcParEtiquette(vcVentes); } catch (_) {}", '']],
  'etiquette-relue': [['api/_lib/transporteurs-lecture.js', "  const c = cands.find(([id, v]) => dejaLu.get(id) !== String(v.bordereau.at || ''));", "  const c = cands[0];"]],
  'ext-oublie-preuve': [['vinted-sync-extension/background.js', "      ...(prev.expedieEmail && typeof prev.expedieEmail === 'object' && prev.expedieEmail.at ? { expedieEmail: prev.expedieEmail } : {}),", '']],
  'aucune-garde': [['api/email-inbound.js', "        await garderInconnu(corpsBrut, mail, 'Vestiaire : ' + raison, '', true);", '']],
};
if (process.argv.includes('--prouve')) { prouver(__filename, R, MUTATIONS, ['vinted-sync-extension']); return; }

process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'banc-cle-service';
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + d)); };
const essaie = async (m, f) => { try { await f(); } catch (e) { dit(false, m + ' — le contrôle a pu s’exécuter', String((e && e.stack) || e).split('\n').slice(0, 3).join(' ').slice(0, 300)); } };
const importer = (p) => import('file://' + path.join(R, p));
const J = (x) => JSON.stringify(x);

const A = '11111111-2222-4333-8444-555555555555';
const ADR = 'relais-vc-banc_7q@privaterelay.appleid.com';
const FROM = '"Vestiaire Collective" <noreply_at_vestiairecollective_com_zz99yy88xx@privaterelay.appleid.com>';
process.env.VRM_OWNER_UID = A;
process.env.EMAIL_INBOUND_SECRET = 'cle-banc-vc-exp';
process.env.VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
try { const webpush = require(path.join(R, 'node_modules', 'web-push')); webpush.setVapidDetails = () => {}; webpush.sendNotification = async () => ({ statusCode: 201 }); } catch (_) {}

// ── Une fausse base à la forme de PostgREST (owner, id, data ; meta ; select projeté ; in., like., eq.) ──
const base = new Map();
let etat = {};
const rep = (c, s = 200) => new Response(typeof c === 'string' ? c : JSON.stringify(c), { status: s, headers: { 'content-type': s >= 500 ? 'text/html' : 'application/json' } });
const chemin = (obj, ch) => { let v = obj; for (const seg of ch.split(/->>|->/)) v = v == null ? undefined : v[seg.replace(/^"|"$/g, '')]; return v; };
const metaDe = (d) => { const m = {}; if (d && typeof d === 'object') for (const [k, v] of Object.entries(d)) { if (v == null || typeof v === 'object') continue; const s = String(v); if (s.length <= 600) m[k] = s; } return m; };
const valeur = (l, k) => {
  if (k === 'id') return l.id; if (k === 'owner') return l.owner;
  if (k.startsWith('meta->>')) return metaDe(l.data)[k.slice(7)];
  if (k.startsWith('data->')) { const v = chemin(l.data, k.replace(/^data(->>|->)/, '')); return v == null ? undefined : (typeof v === 'object' ? JSON.stringify(v) : String(v)); }
  return undefined;
};
const teste = (x, op) => {
  const i = op.indexOf('.'); const o = op.slice(0, i), v = op.slice(i + 1);
  if (o === 'eq') return x === v;
  if (o === 'neq') return x !== v;
  if (o === 'like' || o === 'ilike') { const re = require('./_like.cjs').likeRegex(v, o === 'ilike' ? 'i' : ''); return x != null && re.test(x); }
  if (o === 'in') return v.replace(/^\(|\)$/g, '').split(',').map((y) => y.replace(/^"|"$/g, '')).includes(x);
  if (o === 'is') return v === 'null' ? x == null : true;
  if (o === 'not') return op.includes('is.null') ? x != null : true;
  if (o === 'gte') return x != null && x >= v;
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
const lecturesEtiquette = [];
global.fetch = async (url, opts = {}) => {
  const u = new URL(String(url));
  const m = (opts.method || 'GET').toUpperCase();
  const h = opts.headers || {};
  if (!/supabase\.co$/.test(u.hostname)) { appels.push({ host: u.hostname, corps: String(opts.body || ''), url: String(url) }); throw new TypeError('fetch failed'); }
  if (u.pathname !== '/rest/v1/app_data') return rep([]);
  const id = (u.searchParams.get('id') || '').replace(/^eq\./, '');
  if (m === 'GET') {
    if (u.searchParams.get('select') === 'owner' && u.searchParams.get('limit') === '1') return rep([{ owner: A }]);
    if (id === 'vrm_email_owners') return rep([{ owner: A, data: { adresses: { [ADR]: { owner: A } } } }]);
    if (/vrm_email_preuve_/.test(u.search)) { const { idPreuve } = await importer('api/_lib/preuve-adresse.js'); return rep([{ id: idPreuve(A, ADR), owner: A, adresse: ADR, etat: 'prouvee' }]); }
    if (etat.lectureKO && id === etat.lectureKO) return rep('<html>522</html>', 522);
    if (/^vc_label_\d+$/.test(id)) lecturesEtiquette.push(id);
  }
  if (m === 'POST') {
    const prefer = entete(h, 'Prefer');
    const faits = [];
    for (const r of JSON.parse(opts.body || '[]')) { const cle = `${r.owner || A}|${r.id}`; if (/ignore-duplicates/.test(prefer) && base.has(cle)) continue; base.set(cle, JSON.parse(JSON.stringify(r.data))); faits.push({ id: r.id }); }
    return /return=representation/.test(prefer) ? rep(faits, 201) : new Response('', { status: 201 });
  }
  if (m === 'PATCH') {
    const corps = JSON.parse(opts.body || '{}');
    const rev = u.searchParams.get('data->>rev');
    const t = filtrer(new URL(String(url).replace(/&?data->>rev=[^&]*/, ''))).filter((l) => (rev === 'is.null' ? l.data.rev == null : !rev || String(l.data.rev) === rev.replace(/^eq\./, '')));
    for (const l of t) base.set(`${l.owner}|${l.id}`, JSON.parse(JSON.stringify(corps.data)));
    return rep(t.map((l) => ({ id: l.id })));
  }
  if (m === 'DELETE') { for (const l of filtrer(u)) base.delete(`${l.owner}|${l.id}`); return new Response(null, { status: 204 }); }
  const sel = u.searchParams.get('select') || '';
  return rep(filtrer(u).map((l) => projeter(l, sel)));
};

// ── Un vrai PDF d'étiquette Chronopost INVENTÉ (texte simple, pdf-lib) ──
async function etiquette(lignes) {
  const { PDFDocument, StandardFonts } = require(path.join(R, 'node_modules', 'pdf-lib'));
  const d = await PDFDocument.create();
  const p = d.addPage([841.89, 595.28]);
  const f = await d.embedFont(StandardFonts.Helvetica);
  lignes.forEach((t, i) => p.drawText(t, { x: 20, y: 560 - i * 18, size: 10, font: f }));
  return Buffer.from(await d.save()).toString('base64');
}

const H = 3600e3, NOW = Date.now();
const iso = (ms) => new Date(ms).toISOString();
// Une vente « à envoyer » telle que l'extension 5.600+ la range (forme mesurée le 11 déc.).
const venteAEnvoyer = (pid, o = {}) => ({ productId: pid, ref: '', etat: 'ACTION_NEEDED', sources: ['ventes'], aExpedier: false, date: iso(NOW - 30 * H),
  statutVc: 'shipmentInProgress', etapesVc: { sellerShipment: 'pending', sellerPayment: 'upcoming' }, etapesAt: iso(NOW - 20 * H),
  bordereau: { id: 'vc_label_' + pid, at: iso(NOW - 20 * H) }, titre: 'Gucci Cabas en cuir', photo: '', compte: '9001', suivi: '', transporteur: '', ...o });
const ventes = () => ((base.get(`${A}|vc_ventes`) || {}).ventes) || {};
const inconnus = () => [...base.keys()].filter((x) => x.startsWith(A + '|email_inconnu_')).map((x) => base.get(x));
const faireRes = () => { const x = { code: null, corps: null }; x.status = (c) => { x.code = c; return x; }; x.json = (b) => { x.corps = b; return x; }; x.setHeader = () => {}; x.end = () => x; return x; };
let n = 0;
const email = (sujet, corps) => ({ messageId: `<vc-exp-${++n}@banc>`, from: FROM, to: ADR, subject: sujet, text: corps, html: `<html><body><table><tr><td>${corps.replace(/\n/g, '<br>')}</td></tr></table></body></html>`, attachments: [], source: 'gmail-v2', authentification: 'mx.google.com; dkim=pass header.i=@privaterelay.appleid.com; dmarc=pass header.from=privaterelay.appleid.com', sourceDate: iso(NOW - 2 * H) });

(async () => {
  let D = null, L = null, O = null, RG = null, X = null, route = null;
  await essaie('les modules', async () => {
    D = await importer('api/_lib/depart-colis.js');
    L = await importer('api/_lib/transporteurs-lecture.js');
    O = await importer('api/_lib/owner.js');
    RG = await importer('api/_lib/vestiaire-regle.js');
    try { X = await importer('api/_lib/vestiaire-expedition.js'); } catch (_) { X = null; }
    route = await importer('api/email-inbound.js');
  });
  if (!D || !L || !O || !RG || !route) { console.log(`\n❌ audit-vestiaire-expedition : ${ko} rouge(s)`); process.exit(1); }
  if (typeof L._reglerPourBanc === 'function') L._reglerPourBanc({ ecartMs: 0, delaiMs: 0 });
  const passage = () => O.contexteVendeur.run({ owner: A }, () => L.passageTransporteurs({ max: 6, budgetMs: 20000, maxDeparts: 6 }));
  const envoyer = async (body, e = {}) => { etat = e; const res = faireRes(); await route.default({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': 'cle-banc-vc-exp' }, body }, res); etat = {}; return res; };
  const chrono = () => appels.filter((a) => /chronopost/i.test(a.host));
  const pourSuivi = (s) => chrono().filter((a) => a.corps.includes(s) || a.url.includes(s));

  // ── S : la vente à envoyer ACTION_NEEDED est lue chez le transporteur ──
  await essaie('S', async () => {
    const v = venteAEnvoyer('70001', { suivi: 'XW123456785TS', transporteur: 'Chronopost' });
    const s = D.sortantsDuVendeur({ vcVentes: { '70001': v } });
    dit(s.some((x) => x.cle === 'vc:70001' && x.suivi === 'XW123456785TS'), 'S1 une vente « ACTION_NEEDED » (aExpedier: false, forme mesurée) avec son n° est un colis sortant à lire', J(s));
    base.clear(); appels.length = 0;
    base.set(`${A}|vc_ventes`, { ventes: { '70001': v } });
    await passage();
    dit(pourSuivi('XW123456785TS').length >= 1, 'S2 le passage serveur interroge Chronopost pour CE n° (avant : jamais)', J(appels.map((a) => a.host)));
    const fini = venteAEnvoyer('70002', { suivi: 'XW123456786TS', transporteur: 'Chronopost', etat: 'COMPLETED', etapesVc: { sellerShipment: 'done', sellerDelivery: 'done' } });
    const annulee = venteAEnvoyer('70003', { suivi: 'XW123456787TS', transporteur: 'Chronopost', etat: 'CANCELLED', etapesVc: {} });
    const s2 = D.sortantsDuVendeur({ vcVentes: { '70002': fini, '70003': annulee } });
    dit(s2.length === 0, 'S3 une vente terminée ou annulée n’est pas lue (rien de plus interrogé)', J(s2));
  });

  // ── P : le n° manquant lu sur LE bordereau de CETTE vente ──
  await essaie('P', async () => {
    base.clear(); appels.length = 0; lecturesEtiquette.length = 0;
    const autres = {}; for (let i = 0; i < 50; i++) autres['7100' + String(i).padStart(2, '0')] = venteAEnvoyer('7100' + String(i).padStart(2, '0'), { bordereau: null });
    base.set(`${A}|vc_ventes`, { ventes: { ...autres, '70010': venteAEnvoyer('70010') } });
    base.set(`${A}|vc_label_70010`, { productId: '70010', at: iso(NOW - 20 * H), suivi: '', transporteur: '', b64: await etiquette(['CHRONOPOST', 'EXPEDITEUR : VENDEUR BANC', 'DESTINATAIRE : VESTIAIRE COLLECTIVE', 'XW 123 456 788 TS']) });
    await passage();
    const v = ventes()['70010'];
    dit(v && v.suivi === 'XW123456788TS' && v.transporteur === 'Chronopost', 'P1 le n° de suivi est lu sur le bordereau de CETTE vente et rangé', J(v && { s: v.suivi, t: v.transporteur }));
    dit(Object.entries(ventes()).filter(([id]) => id !== '70010').every(([, x]) => !x.suivi), 'P2 les 50 autres ventes (même titre) restent sans n° — aucun n° prêté', '');
    dit(v && v.etat === 'ACTION_NEEDED' && v.aExpedier === false && v.bordereau && v.bordereau.id === 'vc_label_70010', 'P3 rien d’autre n’est touché (état, drapeau, bordereau)', J(v && { e: v.etat, a: v.aExpedier }));
    dit(pourSuivi('XW123456788TS').length >= 1, 'P4 dans le même passage, ce n° est lu chez Chronopost', J(chrono().length));
    // Un PDF sans n° : noté, jamais relu tant que le bordereau ne change pas.
    base.clear(); lecturesEtiquette.length = 0;
    base.set(`${A}|vc_ventes`, { ventes: { '70011': venteAEnvoyer('70011') } });
    base.set(`${A}|vc_label_70011`, { productId: '70011', at: iso(NOW - 20 * H), b64: await etiquette(['CHRONOPOST', 'ETIQUETTE SANS NUMERO LISIBLE']) });
    await passage(); await passage();
    dit(lecturesEtiquette.filter((x) => x === 'vc_label_70011').length === 1 && !ventes()['70011'].suivi, 'P5 un bordereau sans n° lisible est lu UNE fois, rien n’est inventé', J(lecturesEtiquette));
    // Un n° déjà rangé n'est jamais remplacé (ni relu).
    base.clear(); lecturesEtiquette.length = 0;
    base.set(`${A}|vc_ventes`, { ventes: { '70012': venteAEnvoyer('70012', { suivi: 'XW123456789TS', transporteur: 'Chronopost' }) } });
    base.set(`${A}|vc_label_70012`, { productId: '70012', at: iso(NOW - 20 * H), b64: await etiquette(['CHRONOPOST', 'XW 999 999 999 TS']) });
    await passage();
    dit(ventes()['70012'].suivi === 'XW123456789TS' && lecturesEtiquette.length === 0, 'P6 un n° déjà rangé n’est ni relu ni remplacé', J(ventes()['70012'].suivi));
  });

  // ── E / I / R : l'e-mail d'expédition ──
  const exp = (ref, extra = '') => email(`Votre article a été expédié (#${ref})`, `Bonne nouvelle ! Votre article est en route.\nRéf : ${ref}\nGucci\nCabas en cuir\n${extra}`);
  await essaie('E', async () => {
    base.clear();
    const lot = {}; for (let i = 0; i < 50; i++) lot['7200' + String(i).padStart(2, '0')] = venteAEnvoyer('7200' + String(i).padStart(2, '0'), { suivi: 'XW2000000' + String(i).padStart(2, '0') + 'TS', transporteur: 'Chronopost' });
    base.set(`${A}|vc_ventes`, { ventes: lot });
    const d0 = { ventes: ventes() };
    dit((RG.colisVcAPoster(d0) || []).length === 50, 'E0 les 50 ventes au même titre sont « à envoyer » avant l’e-mail', String((RG.colisVcAPoster(d0) || []).length));
    const r = await envoyer(exp('720007'));
    const v = ventes()['720007'];
    dit(r.code === 200 && r.corps && r.corps.type === 'expedition-vestiaire' && r.corps.productId === '720007', 'E1 l’e-mail est lu « expédition Vestiaire », relié à SA vente par la réf', J(r.corps));
    dit(v && v.expedieEmail && v.expedieEmail.at && RG.expeditionVc(v).prouvee && !RG.aExpedierVc(v), 'E2 la vente est envoyée (preuve « e-mail », datée), plus « à envoyer »', J(v && v.expedieEmail));
    const reste = RG.colisVcAPoster({ ventes: ventes() }) || [];
    dit(reste.length === 49 && !reste.some((x) => x.id === '720007'), 'I1 50 ventes au même titre : seule celle de la réf sort de « à envoyer »', String(reste.length));
    dit(v && v.etat === 'ACTION_NEEDED' && v.aExpedier === false && v.suivi === 'XW200000007TS', 'E3 l’état lu et le n° rangé ne sont pas touchés', J(v && { e: v.etat, s: v.suivi }));
    const etatAvant = J(ventes());
    const r2 = await envoyer(exp('720007'));
    dit(r2.code === 200 && J(ventes()) === etatAvant, 'E4 rejeu ⇒ rien de plus', '');
    // Par le n° EXACT, sans réf.
    const r3 = await envoyer(email('Votre colis est en route', 'Votre article a été pris en charge par Chronopost.\nNuméro de suivi : XW200000012TS\n'));
    dit(r3.code === 200 && r3.corps && r3.corps.productId === '720012' && RG.expeditionVc(ventes()['720012']).prouvee, 'E5 sans réf : le n° de suivi EXACT d’une vente la relie', J(r3.corps));
    dit((RG.colisVcAPoster({ ventes: ventes() }) || []).length === 48, 'E6 … et seule elle de plus sort de « à envoyer »', '');
  });
  await essaie('E7', async () => {
    base.clear();
    base.set(`${A}|vc_ventes`, { ventes: { '70020': venteAEnvoyer('70020') } });
    const r = await envoyer(exp('70020', 'Numéro de suivi : XW300000001TS'));
    const v = ventes()['70020'];
    dit(r.code === 200 && v && v.suivi === 'XW300000001TS' && v.transporteur === 'Chronopost' && RG.expeditionVc(v).prouvee, 'E7 le n° manquant est rangé depuis l’e-mail relié par la réf (forme propre Chronopost)', J(v && { s: v.suivi, t: v.transporteur }));
  });
  await essaie('E8', async () => {
    base.clear();
    base.set(`${A}|vc_ventes`, { ventes: { '70021': venteAEnvoyer('70021', { suivi: 'XW500000001TS', transporteur: 'Chronopost' }) } });
    await envoyer(exp('70021', 'Numéro de suivi : XW500000009TS'));
    const v = ventes()['70021'];
    dit(v && v.suivi === 'XW500000001TS' && RG.expeditionVc(v).prouvee, 'E8 un n° déjà rangé n’est jamais remplacé par celui d’un e-mail', J(v && v.suivi));
  });
  await essaie('I', async () => {
    base.clear();
    base.set(`${A}|vc_ventes`, { ventes: { '70030': venteAEnvoyer('70030', { suivi: 'XW400000001TS', transporteur: 'Chronopost' }), '70031': venteAEnvoyer('70031', { suivi: 'XW400000002TS', transporteur: 'Chronopost' }) } });
    const avant = J(ventes());
    const nI = inconnus().length;
    const r1 = await envoyer(exp('79999'));
    dit(r1.code === 200 && r1.corps && r1.corps.garde === true && J(ventes()) === avant && inconnus().length === nI + 1, 'I2 réf inconnue ⇒ rien rangé, e-mail gardé entier « à vérifier »', J(r1.corps));
    const g = inconnus().slice(-1)[0];
    dit(g && g.type === 'inconnu' && /aucune vente Vestiaire/.test(g.raison || '') && /79999/.test(g.brut || ''), 'I3 … avec la raison et le corps entier', J(g && { t: g.type, r: g.raison }));
    const r2 = await envoyer(email('Votre article a été expédié (#70030)', 'Réf : 70031\nGucci Cabas en cuir'));
    dit(r2.corps && r2.corps.garde === true && J(ventes()) === avant, 'I4 deux réf différentes ⇒ rien rangé, gardé', J(r2.corps));
    const r3 = await envoyer(exp('70030', 'Numéro de suivi : XW400000002TS'));
    dit(r3.corps && r3.corps.garde === true && J(ventes()) === avant, 'I5 la réf d’une vente et le n° d’une AUTRE ⇒ rien rangé, gardé', J(r3.corps));
    const r4 = await envoyer(email('Votre colis est en route', 'Votre article a été pris en charge.\nGucci Cabas en cuir'));
    dit(r4.corps && r4.corps.garde === true && J(ventes()) === avant, 'I6 ni réf ni n° (seulement le titre) ⇒ rien rangé, gardé', J(r4.corps));
  });
  await essaie('R', async () => {
    base.clear();
    base.set(`${A}|vc_ventes`, { ventes: { '70040': venteAEnvoyer('70040') } });
    await envoyer(email('Il vous reste 6 jours pour expédier votre vente (#70040)', 'Expédiez votre article avant le lundi 21 décembre, ou votre vente sera automatiquement annulée.\nRef : 70040'));
    dit(!RG.expeditionVc(ventes()['70040']).prouvee && RG.aExpedierVc(ventes()['70040']), 'R1 le rappel « il vous reste … pour expédier » ne dit jamais « envoyée »', J(ventes()['70040'].expedieEmail || null));
    dit(X && !X.estSujetExpeditionVc('Pensez à expédier votre article (#70040)') && !X.estSujetExpeditionVc('Votre vente a été annulée (#70040)') && !X.estSujetExpeditionVc('Commande annulée : votre article a été envoyé trop tard (#70040)') && !X.estSujetExpeditionVc('Votre article a été expédié et livré (#70040)') && X.estSujetExpeditionVc('Your item has been shipped (#70040)'), 'R2 un rappel ou une annulation ne sont pas une expédition ; l’anglais est lu', '');
    const avant = J(ventes());
    const r = await envoyer(exp('70040'), { lectureKO: 'vc_ventes' });
    dit(r.code === 503 && J(ventes()) === avant, 'R3 lecture de vc_ventes ratée ⇒ 503, rien écrit', String(r.code));
    base.set(`${A}|vc_ventes`, { ventes: { '70041': venteAEnvoyer('70041', { etat: 'CANCELLED' }) } });
    const r5 = await envoyer(exp('70041'));
    dit(r5.corps && r5.corps.garde === true && !ventes()['70041'].expedieEmail, 'R4 une vente annulée chez Vestiaire n’est jamais dite envoyée (gardé à vérifier)', J(r5.corps));
  });

  // ── X : l'extension relit « Mes ventes » sans effacer la preuve ──
  await essaie('X', async () => {
    const { faireFond } = require('./_fond-vm.cjs');
    const v0 = { ...venteAEnvoyer('70050'), expedieEmail: { at: iso(NOW - H), recuLe: iso(NOW - H) }, acheteurId: '123456' };
    const f = faireFond({ src: path.join(R, 'vinted-sync-extension/background.js'), lignes: { vc_ventes: { ventes: { '70050': v0 } } } });
    await f.ctx.rangerVcVentesMaintenant({ source: 'ventes', ventes: [{ id: '70050', productId: '70050', etat: 'ACTION_NEEDED', titre: 'Gucci Cabas en cuir', suivi: '', transporteur: '' }], compte: '9001', origine: 'page' });
    const v = f.lignes.vc_ventes && f.lignes.vc_ventes.ventes && f.lignes.vc_ventes.ventes['70050'];
    dit(v && v.expedieEmail && v.expedieEmail.at === v0.expedieEmail.at && RG.expeditionVc(v).prouvee, 'X1 l’extension relit « Mes ventes » : la preuve de l’e-mail reste, la vente reste envoyée', J(v && v.expedieEmail));
    dit(v && v.acheteurId === '123456', 'X2 … et l’acheteur lu sur la frise n’est plus effacé', J(v && v.acheteurId));
  });

  console.log(ko ? `\n❌ audit-vestiaire-expedition : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-vestiaire-expedition : ${ok} verts — une vente Vestiaire expédiée devient « envoyée » par identité, jamais par le titre`);
  process.exit(ko ? 1 : 0);
})();
