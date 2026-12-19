#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT — « ENVOYER LA FACTURE À L'ACHETEUR » (29 nov., lot factures-acheteur)
// ═════════════════════════════════════════════════════════════════════════════
// Exécute le VRAI code contre une fausse base (forme réelle : app_data owner/id/data, projections `alias:data->…`,
// PATCH `return=representation` conditionné par `data->>rev`, POST 409, merge-duplicates) :
//   A  la règle pure src/facturePro/envoiAcheteur.js : régime de TVA absent ⇒ AUCUNE facture (dit) ; e-mail seulement
//      à une adresse prouvée ; « envoyée » jamais sans preuve ; couverture « N sur M » ; message prêt ;
//   B  la numérotation : un compteur qui ne repart jamais à 1 ⇒ AUCUN faux trou au changement d'année, un vrai trou dit ;
//   C  le lien signé (api/_lib/facture-lien.js par la VRAIE route) : un lien par pièce, PDF servi, ouverture notée,
//      jeton retouché / expiré / coupé ⇒ 404, brouillon et reçu d'achat refusés ;
//   D  l'avoir Leboncoin / eBay (api/_lib/facture-autres.js) : la même série que Vinted, jamais deux fois, la facture
//      gardée et marquée ; deux pièces ⇒ deux numéros (jamais un doublon) ;
//   E  régime absent ⇒ le serveur refuse d'émettre (aucun numéro pris).
// Aucune donnée réelle : vendeur, acheteurs, SIRET (clé de Luhn calculée) inventés.
// `--prouve` : chaque mutation doit rendre l'audit ROUGE.
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawnSync } = require('child_process');
const RACINE_DEPOT = path.resolve(__dirname, '..');
const racine = process.env.AUDIT_RACINE || RACINE_DEPOT;
const MUET = !!process.env.AUDIT_RACINE;
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; if (!MUET) console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' (planté)', String((e && e.stack) || e).slice(0, 400)); } };
const luhn = (s) => { let t = 0; for (let i = 0; i < s.length; i++) { let n = +s[s.length - 1 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } t += n; } return t % 10 === 0; };
const SIREN = (() => { for (let k = 0; k < 10; k++) if (luhn('90012345' + k)) return '90012345' + k; })();
const SIRET = (() => { for (let k = 0; k < 100000; k++) { const s = SIREN + String(k).padStart(5, '0'); if (luhn(s)) return s; } })();

// ── La fausse base ─────────────────────────────────────────────────────────
const A = '11111111-1111-4111-8111-111111111111';
const NEUTRE = '00000000-0000-0000-0000-000000000000';
let base = new Map();
const pannes = new Set();
const requetes = [];
const cle = (o, i) => `${o}|${i}`;
const val = (data, chemin) => { let v = { data }; for (const seg of chemin.split(/->>?/)) v = v == null ? undefined : v[seg]; return v; };
const contient = (a, b) => (Array.isArray(b) ? Array.isArray(a) && b.every((x) => a.some((y) => contient(y, x))) : b && typeof b === 'object' ? a && typeof a === 'object' && Object.entries(b).every(([k, v]) => contient(a[k], v)) : a === b);
const projeter = (r, selBrut) => {
  const sel = (selBrut || 'data').split(',');
  return Object.fromEntries(sel.map((x) => {
    const [al, src] = x.includes(':') ? x.split(':') : [x.split(/->>?/).pop(), x];
    if (src === 'id') return [al, r.id]; if (src === 'owner') return [al, r.owner]; if (src === 'data') return [al, r.data];
    const v = val(r.data, src);
    return [al, v == null ? null : /->>[A-Za-z_0-9]+$/.test(src) && typeof v !== 'string' ? String(v) : v];
  }));
};
global.fetch = async (u, o = {}) => {
  const url = new URL(u);
  const methode = (o.method || 'GET').toUpperCase();
  requetes.push({ methode, url: decodeURIComponent(url.search), owner: (url.searchParams.get('owner') || '').replace(/^eq\./, '') });
  const rep = (code, corps) => ({ ok: code >= 200 && code < 300, status: code, json: async () => corps, text: async () => JSON.stringify(corps), headers: { get: () => null } });
  if (!url.pathname.endsWith('/rest/v1/app_data')) return rep(404, {});
  const q = url.searchParams;
  const idq = q.get('id') || '';
  const owner = (q.get('owner') || '').replace(/^eq\./, '');
  const autres = [...q.entries()].filter(([k]) => !['id', 'owner', 'select', 'on_conflict', 'order', 'limit'].includes(k)).map(([k, v]) => `${k}=${v}`);
  if (methode === 'GET') {
    if (q.get('select') === 'owner' && q.get('limit') === '1') return rep(200, [{ owner: A }]);  // la base sépare les vendeurs
    if ([...pannes].some((p) => decodeURIComponent(url.search).includes(p))) return rep(522, '<html>');
    let lignes = [...base.entries()].map(([k, d]) => { const i = k.indexOf('|'); return { owner: k.slice(0, i), id: k.slice(i + 1), data: d }; });
    if (owner) lignes = lignes.filter((r) => r.owner === owner);
    if (idq.startsWith('eq.')) lignes = lignes.filter((r) => r.id === idq.slice(3));
    else if (idq.startsWith('like.')) { const re = new RegExp('^' + idq.slice(5).replace(/[.]/g, '\\.').replace(/\*/g, '.*') + '$'); lignes = lignes.filter((r) => re.test(r.id)); }
    else if (idq.startsWith('in.(')) { const ids = idq.slice(4, -1).split(','); lignes = lignes.filter((r) => ids.includes(r.id)); }
    else if (idq) throw new Error('filtre id inconnu du banc : ' + idq);
    if (!owner && !/vrm_pro_facture/.test(idq)) return rep(400, { message: 'lecture sans vendeur' });
    for (const f of autres) {
      const m = /^(data(?:->>?[A-Za-z_]+)+)=(eq|cs|gte|is)\.(.*)$/.exec(f);
      if (!m) throw new Error('filtre inconnu du banc : ' + f);
      const [, ch, op, v] = m;
      lignes = lignes.filter((r) => { const x = val(r.data, ch); return op === 'eq' ? String(x) === v : op === 'gte' ? x != null && String(x) >= v : op === 'is' ? (v === 'null' ? x == null : true) : contient(x, JSON.parse(v)); });
    }
    return rep(200, lignes.map((r) => projeter(r, q.get('select'))));
  }
  if (methode === 'POST') {
    const lignes = JSON.parse(o.body);
    const fusion = /merge-duplicates/.test((o.headers || {}).Prefer || (o.headers || {}).prefer || '');
    for (const l of lignes) { if (!l.owner) return rep(400, {}); if (base.has(cle(l.owner, l.id)) && !fusion) return rep(409, { message: 'doublon' }); }
    for (const l of lignes) base.set(cle(l.owner, l.id), JSON.parse(JSON.stringify(l.data)));
    return rep(201, null);
  }
  if (methode === 'PATCH') {
    const id = idq.replace(/^eq\./, ''); const k = cle(owner, id);
    if (!owner || !base.has(k)) return rep(200, []);
    const d = base.get(k);
    const passe = autres.every((f) => { let m; if ((m = /^data->>rev=eq\.(.*)$/.exec(f))) return d && String(d.rev) === m[1]; if (f === 'data->>rev=is.null') return d && d.rev == null; if ((m = /^data->>n=eq\.(\d+)$/.exec(f))) return String(d.n) === m[1]; if ((m = /^data=eq\.(\d+)$/.exec(f))) return JSON.stringify(d) === m[1]; throw new Error('filtre PATCH inconnu : ' + f); });
    if (!passe) return rep(200, []);
    base.set(k, JSON.parse(o.body).data);
    return rep(200, [{ id }]);
  }
  if (methode === 'DELETE') { const id = idq.replace(/^eq\./, ''); base.delete(cle(owner, id)); return rep(204, null); }
  return rep(405, {});
};

const faireRes = () => { const r = { code: 0, corps: null, entetes: {}, envoye: null }; r.setHeader = (k, v) => { r.entetes[k.toLowerCase()] = v; }; r.status = (c) => { r.code = c; return { json: (j) => { r.corps = j; return r; }, send: (b) => { r.envoye = b; return r; }, end: () => r }; }; return r; };
const CFG = { nom: 'Atelier Exemple', forme: 'EI', siret: SIRET, adresse: '1 rue des Essais', codePostal: '75011', ville: 'Paris', tva_regime: 'franchise', prefixe: 'FA', email: 'atelier@exemple.test', comptesFacture: { 'leboncoin:compte-essai': true } };

(async () => {
  process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
  delete process.env.FACTURE_LIEN_SECRET;
  const imp = (p) => import(path.join(racine, p));
  let R, REG, REGLE;
  await essaie('A0', async () => { R = await imp('src/facturePro/envoiAcheteur.js'); REG = await imp('src/facturePro/registre.js'); REGLE = await imp('src/facturePro/regle.js'); });
  if (!R) { console.log(`❌ ${ko} rouge(s)`); process.exit(1); }

  // ══ A : la règle pure ══════════════════════════════════════════════════════
  await essaie('A', async () => {
    const b0 = R.bloqueFacture({ ...CFG, tva_regime: '' });
    dit(b0 && b0.code === 'regime' && b0.champ === 'tva_regime' && /régime de TVA/.test(b0.texte), 'A1 régime de TVA absent ⇒ AUCUNE facture, et c’est dit (jamais deviné)', JSON.stringify(b0));
    dit(R.bloqueFacture({ ...CFG, tva_regime: 'inventé' }) && R.bloqueFacture({ ...CFG, tva_regime: 'inventé' }).code === 'regime', 'A2 régime inconnu ⇒ pas choisi');
    dit(R.bloqueFacture(CFG) === null && R.bloqueFacture({ ...CFG, siret: '' }).code === 'fiche', 'A3 fiche complète ⇒ rien ne bloque ; SIRET absent ⇒ le manque nommé');
    const cV = R.cheminsEnvoi({ site: 'vinted', piece: { emise: true }, emailProuve: 'acheteur@exemple.test', cfg: CFG });
    const cL = R.cheminsEnvoi({ site: 'leboncoin', piece: { emise: true }, emailProuve: 'devine@exemple.test', cfg: CFG });
    const cR = R.cheminsEnvoi({ site: 'vinted', piece: { emise: true }, emailProuve: 'a@exemple.test', cfg: { ...CFG, tva_regime: '' } });
    const ch = (c, k) => c.chemins.find((x) => x.cle === k) || {};
    dit(ch(cV, 'email').ok === true && ch(cL, 'email').ok === false && ch(cL, 'conversation').ok === true && cR.chemins.length === 0 && cR.bloque.code === 'regime',
      'A4 e-mail seulement à l’adresse PROUVÉE (Vinted Pro) ; Leboncoin : la conversation ; régime absent : aucun chemin', JSON.stringify({ v: ch(cV, 'email'), l: ch(cL, 'email') }));
    const E = (f, o) => R.etatEnvoiFacture(f, o || {}).cle;
    dit(E({ emiseLe: 'x', envoi: { etat: 'refusee', message: 'Le serveur a refusé' } }) === 'echec' && R.etatEnvoiFacture({ emiseLe: 'x', envoi: { etat: 'refusee', message: 'Le serveur a refusé' } }).raison === 'Le serveur a refusé',
      'A5 un envoi refusé ⇒ « échec » avec SA raison (jamais « envoyée »)');
    dit(E({ emiseLe: 'x', envoi: { etat: 'en-cours' } }) === 'en-cours' && E({ emiseLe: 'x', envoi: { etat: 'incertaine' } }) === 'incertaine' && E({ emiseLe: 'x' }) === 'emise' && E({ emiseLe: 'x' }, { lien: { exp: 1 } }) === 'lien-pret',
      'A6 en cours, incertaine, émise, lien prêt : jamais « envoyée » sans preuve');
    dit(E({ emiseLe: 'x', envoi: { etat: 'envoyee', at: '2026-11-20T10:00:00Z' } }) === 'envoyee' && E({ emiseLe: 'x' }, { vue: { n: 2, premiere: '2026-11-21T10:00:00Z' } }) === 'lien-ouvert' && E({ emiseLe: 'x', annuleePar: 'AV-2026-0001' }) === 'annulee' && E(null) === 'a-faire',
      'A7 envoyée (réponse du serveur d’envoi), lien ouvert (ouverture notée), annulée par un avoir');
    const nov = (j) => Date.parse(`2026-11-${String(j).padStart(2, '0')}T12:00:00Z`);
    const cv = R.couvertureFactures({ mois: '2026-11', ventes: [{ id: 'email_invoice_tx1001', t: nov(3) }, { id: 'email_invoice_tx1002', t: nov(4) }, { id: 'email_invoice_tx1002', t: nov(4) }, { id: 'email_invoice_tx1003', t: nov(5) }, { id: 'email_invoice_tx1004', t: Date.parse('2026-10-31T23:30:00Z') }],
      pieces: new Map([['email_invoice_tx1001', { emiseLe: 'x', envoi: { etat: 'envoyee' } }], ['email_invoice_tx1003', { emiseLe: 'x' }]]) });
    dit(cv.m === 4 && cv.n === 2 && cv.envoyees === 1 && cv.manque.map((x) => x.id).join() === 'email_invoice_tx1002,email_invoice_tx1004', 'A8 couverture : 2 facturées sur 4 ventes Pro du mois (heure de Paris), une vente comptée une fois, les manques nommés', JSON.stringify(cv));
    const t = R.texteConversation({ numero: 'FA-2026-0042', lien: 'https://vrm.center/f/abc', prenom: 'Camille Exemple' });
    dit(/FA-2026-0042/.test(t) && /https:\/\/vrm\.center\/f\/abc/.test(t) && /Camille/.test(t) && !/Exemple/.test(t) && R.texteConversation({ numero: 'FA-1', lien: 'javascript:alert(1)' }) === '',
      'A9 le message prêt : le n°, le lien https, le prénom seul ; un lien qui n’est pas https ⇒ rien');
    dit(R.idPieceVente('vinted', '24068954156') === 'email_invoice_tx24068954156' && R.idPieceVente('leboncoin', '123456789') === 'email_invoice_lbc123456789' && R.idPieceVente('vinted', 'Nike Air') === '',
      'A10 l’identité d’une pièce = le n° de SA plateforme (jamais un titre)');
  });

  // ══ B : la numérotation, sur la suite entière ══════════════════════════════
  await essaie('B', async () => {
    const rows = [];
    for (let n = 1; n <= 40; n++) rows.push({ id: 'email_invoice_tx' + (5000 + n), type: 'facture_pro', numero: `FA-2026-${String(n).padStart(4, '0')}`, emiseLe: '2026-12-0' + (1 + (n % 9)) + 'T10:00:00Z' });
    rows.push({ id: 'email_invoice_tx5041', type: 'facture_pro', numero: 'FA-2027-0041', emiseLe: '2027-01-02T10:00:00Z' });
    const t = REG.trousNumerotation(rows);
    dit(t.facture.manquants.length === 0 && t.facture.max === 41, 'B1 1er janvier : FA-2027-0041 suit FA-2026-0040 (compteur continu) ⇒ AUCUN faux trou', JSON.stringify(t.facture.manquants.slice(0, 5)));
    rows.push({ id: 'email_invoice_tx5043', type: 'facture_pro', numero: 'FA-2027-0043', emiseLe: '2027-01-03T10:00:00Z' });
    const t2 = REG.trousNumerotation(rows);
    dit(t2.facture.manquants.join() === '42', 'B2 un vrai numéro pris sans pièce (42) reste dit', JSON.stringify(t2.facture.manquants));
    const t3 = REG.trousNumerotation([{ id: 'email_invoice_tx1', type: 'facture_pro', numero: 'FA-2026-0001', emiseLe: 'x' }, { id: 'email_invoice_lbc2', type: 'facture_pro', numero: 'VRM-2026-0002', emiseLe: 'y' }]);
    dit(t3.facture.manquants.length === 0, 'B3 un préfixe changé en cours de route ne crée pas de trou (une seule suite)', JSON.stringify(t3.facture));
  });

  const L = await imp('api/_lib/facture-lien.js').catch((e) => { dit(false, 'C0 api/_lib/facture-lien.js', String(e)); return null; });
  const FP = await imp('api/_lib/facture-pro.js');
  const FA = await imp('api/_lib/facture-autres.js');
  const appel = async (corps) => { const r = faireRes(); await FP.routeFacturePro({ method: 'POST' }, r, { vendeur: { id: A }, corps, acces: true, cloisonnee: true }); return r; };
  const appelAutre = async (corps) => { const r = faireRes(); await FA.routeFactureAutre({ method: 'POST' }, r, { vendeur: { id: A }, corps, acces: true, cloisonnee: true }); return r; };
  const contenu = (numero) => REGLE.contenuFacture(CFG, { acheteur: { nom: 'Camille Exemple', adresse: '8 rue des Exemples\n75011 Paris', email: 'camille@exemple.test' }, designation: 'Paire (exemple)', centimes: 4500, venteLe: '2026-11-20T10:00:00Z', reference: '7300000001', plateforme: 'Vinted' }, { numero, emiseLe: Date.parse('2026-11-20T11:00:00Z') });
  base.set(`${A}|vrm_pro_facture`, { ...CFG });
  base.set(`${A}|email_invoice_tx7300000001`, { type: 'facture_pro', number: 'FA-2026-0001', status: 'emise', contenu: contenu('FA-2026-0001'), emiseLe: '2026-11-20T11:00:00.000Z', transaction: '7300000001', rev: 'r1', retourB64: 'QUJD' });
  base.set(`${A}|email_invoice_tx7300000002`, { type: 'facture_pro', number: 'FA-2026-0002', status: 'draft', transaction: '7300000002', rev: 'r2' });
  base.set(`${A}|email_invoice_tx7300000003`, { type: 'recu', number: 'VINTED-1', status: 'recu', contenu: { numero: 'x' }, emiseLe: 'x', transaction: '7300000003' });

  // ══ C : le lien signé ═════════════════════════════════════════════════════
  if (L) await essaie('C', async () => {
    const r1 = await appel({ action: 'lien', confirme: true, id: 'email_invoice_tx7300000001' });
    const u1 = r1.corps && r1.corps.lien && r1.corps.lien.url;
    dit(r1.code === 200 && /^https:\/\/vrm\.center\/f\/[A-Za-z0-9_-]{32}\.[0-9a-z]{6,10}\.[A-Za-z0-9_-]{22}$/.test(u1 || ''), 'C1 un lien signé pour une facture ÉMISE', JSON.stringify(r1.corps));
    const r2 = await appel({ action: 'lien', confirme: true, id: 'email_invoice_tx7300000001' });
    dit(r2.corps && r2.corps.lien && r2.corps.lien.url === u1 && r2.corps.deja === true, 'C2 le même lien tant qu’il vit (un lien par pièce)');
    const j1 = u1.split('/f/')[1];
    const voir = async (j, maintenant) => { const r = faireRes(); await L.servirLienFacture({ method: 'GET', query: { j } }, r, { env: process.env, ...(maintenant ? { maintenant } : {}) }); return r; };
    const s1 = await voir(j1);
    dit(s1.code === 200 && s1.envoye && Buffer.from(s1.envoye).slice(0, 5).toString() === '%PDF-' && /application\/pdf/.test(s1.entetes['content-type'] || '') && /noindex/.test(s1.entetes['x-robots-tag'] || '') && /no-store/.test(s1.entetes['cache-control'] || ''),
      'C3 le lien sert LE PDF de la pièce (noindex, no-store)', `${s1.code} ${JSON.stringify(s1.entetes)}`);
    const vues = (base.get(`${A}|vrm_facture_liens`) || {}).v || {};
    dit(vues.email_invoice_tx7300000001 && vues.email_invoice_tx7300000001.n === 1 && vues.email_invoice_tx7300000001.premiere, 'C4 l’ouverture est NOTÉE (la preuve « lien ouvert le … »), sans adresse IP', JSON.stringify(vues));
    const relus = requetes.filter((q) => q.methode === 'GET' && /email_invoice_tx7300000001/.test(q.url) && /select=data(&|$)/.test(q.url) && q.owner === A).length;
    const sert = requetes.filter((q) => q.methode === 'GET' && /select=contenu:data->contenu/.test(q.url)).length;
    dit(sert >= 1, 'C5 le service lit la pièce PROJETÉE (jamais le formulaire de retour en base64)', String(relus));
    // (17 déc., securite-serveur, S3-10) une ouverture notée par heure au plus, et le même frein que les autres liens publics.
    const ecritVues = () => requetes.filter((q) => q.methode !== 'GET' && /vrm_facture_liens/.test(q.url)).length;
    const ev0 = ecritVues();
    const s1b = await voir(j1);
    const vb = ((base.get(`${A}|vrm_facture_liens`) || {}).v || {}).email_invoice_tx7300000001 || {};
    dit(s1b.code === 200 && ecritVues() === ev0 && vb.n === 1, 'C5b rouvert dans l’heure ⇒ servi, AUCUNE écriture de vue', `${s1b.code} écritures +${ecritVues() - ev0} n=${vb.n}`);
    const s1c = await voir(j1, Date.now() + 61 * 60000);
    const vc = ((base.get(`${A}|vrm_facture_liens`) || {}).v || {}).email_invoice_tx7300000001 || {};
    dit(s1c.code === 200 && vc.n === 2, 'C5c rouvert plus d’une heure après ⇒ la vue est notée', `n=${vc.n}`);
    const codes = [];
    for (let k = 0; k < 25; k++) codes.push((await voir(j1)).code);
    const servis = 3 + codes.filter((c) => c === 200).length, premier429 = codes.indexOf(429);
    const r429 = faireRes(); await L.servirLienFacture({ method: 'GET', query: { j: j1 } }, r429, { env: process.env });
    dit(premier429 >= 0 && servis <= 20 && codes.slice(premier429).every((c) => c === 429) && r429.code === 429 && Number(r429.entetes['retry-after']) > 0,
      'C5d le lien martelé ⇒ 429 avec Retry-After (au plus 20 PDF par minute et par jeton)', `servis ${servis}, 1er 429 à ${premier429}`);
    const DV = await imp('api/_lib/debit-vendeur.js'); DV._viderDebits();
    const faux = j1.slice(0, -2) + (j1.endsWith('AA') ? 'BB' : 'AA');
    dit((await voir(faux)).code === 404 && (await voir('nimporte-quoi')).code === 404, 'C6 un jeton retouché ou inventé ⇒ 404');
    dit((await voir(j1, Date.now() + 91 * 86400000)).code === 404, 'C7 un jeton expiré ⇒ 404');
    const ixAvant = [...base.entries()].filter(([k]) => k.startsWith('00000000-0000-0000-0000-000000000000|jeton_facture_'));
    const c = await appel({ action: 'lien-couper', confirme: true, id: 'email_invoice_tx7300000001' });
    dit(c.code === 200 && (await voir(j1)).code === 404, 'C8 coupé ⇒ l’ancien lien rend 404 tout de suite');
    for (const [k, v] of ixAvant) base.set(k, v);   // un index qui n'a pas pu être retiré (panne) : le jeton est RE-COMPARÉ à la pièce
    dit((await voir(j1)).code === 404, 'C8b index périmé resté en base ⇒ 404 quand même (jeton re-comparé à la pièce)');
    const r3 = await appel({ action: 'lien', confirme: true, id: 'email_invoice_tx7300000001' });
    dit(r3.corps.lien && r3.corps.lien.url !== u1 && (await voir(r3.corps.lien.url.split('/f/')[1])).code === 200, 'C9 un nouveau lien (autre jeton) après la coupure');
    const d = await appel({ action: 'lien', confirme: true, id: 'email_invoice_tx7300000002' });
    const rc = await appel({ action: 'lien', confirme: true, id: 'email_invoice_tx7300000003' });
    const sx = await appel({ action: 'lien', confirme: true, id: 'harvest_1_orders_sold' });
    dit(d.code === 409 && rc.code === 409 && sx.code === 400, 'C10 brouillon, reçu d’achat, ligne étrangère : aucun lien', `${d.code} ${rc.code} ${sx.code}`);
    const fac = base.get(`${A}|email_invoice_tx7300000001`);
    dit(fac && fac.contenu && fac.contenu.numero === 'FA-2026-0001' && fac.number === 'FA-2026-0001' && fac.retourB64 === 'QUJD', 'C11 la pièce émise ne change pas (instantané, numéro, pièce jointe gardés)');
    const ix = [...base.keys()].filter((k) => k.startsWith('00000000-0000-0000-0000-000000000000|jeton_facture_'));
    dit(ix.length === 1 && !ix[0].includes(r3.corps.lien.url.split('/f/')[1]), 'C12 l’index neutre : UNE ligne par lien vivant, jamais le jeton en clair');
  });

  // ══ D : l'avoir Leboncoin / eBay ══════════════════════════════════════════
  await essaie('D', async () => {
    const cl = REGLE.contenuFacture(CFG, { acheteur: { nom: 'Lou Exemple', adresse: '2 rue des Essais\n69001 Lyon' }, designation: 'Paire Leboncoin (exemple)', centimes: 3000, venteLe: '2026-11-10T10:00:00Z', reference: '123456789', plateforme: 'Leboncoin' }, { numero: 'FA-2026-0003', emiseLe: Date.parse('2026-11-11T10:00:00Z') });
    base.set(`${A}|email_invoice_lbc123456789`, { type: 'facture_pro', plateforme: 'leboncoin', reference: '123456789', number: 'FA-2026-0003', status: 'emise', contenu: cl, emiseLe: '2026-11-11T10:00:00.000Z', rev: 'l1' });
    base.set(`${A}|email_invoice_lbc223456789`, { type: 'facture_pro', plateforme: 'leboncoin', reference: '223456789', number: 'FA-2026-0004', status: 'emise', contenu: { ...cl, numero: 'FA-2026-0004' }, emiseLe: '2026-11-12T10:00:00.000Z', rev: 'l2' });
    const a1 = await appelAutre({ action: 'avoir', confirme: true, plateforme: 'leboncoin', ref: '123456789' });
    const a1b = await appelAutre({ action: 'avoir', confirme: true, plateforme: 'leboncoin', ref: '123456789' });
    const a2 = await appelAutre({ action: 'avoir', confirme: true, plateforme: 'leboncoin', ref: '223456789' });
    const n1 = a1.corps && a1.corps.avoir && a1.corps.avoir.numero; const n2 = a2.corps && a2.corps.avoir && a2.corps.avoir.numero;
    dit(a1.code === 200 && /^AV-\d{4}-0001$/.test(n1 || '') && a1b.corps.deja === true && a1b.corps.avoir.numero === n1, 'D1 l’avoir d’une facture Leboncoin : numéroté, jamais deux fois', JSON.stringify([n1, a1b.corps && a1b.corps.avoir && a1b.corps.avoir.numero]));
    dit(n2 && n2 !== n1 && /-0002$/.test(n2), 'D2 deux pièces ⇒ deux numéros d’avoir (jamais un doublon)', `${n1} ${n2}`);
    const f = base.get(`${A}|email_invoice_lbc123456789`); const av = base.get(`${A}|email_invoice_avlbc123456789`);
    dit(f && f.contenu && f.contenu.numero === 'FA-2026-0003' && f.annuleePar === n1 && av && av.type === 'avoir_pro' && av.contenu.totaux.ttc === -3000 && av.origine === 'FA-2026-0003' && av.plateforme === 'leboncoin',
      'D3 la facture reste, intacte, marquée « annulée par » ; l’avoir reprend son instantané, signe inversé');
    const aV = await appel({ action: 'avoir', confirme: true, tx: '7300000001' });
    dit(aV.corps.avoir && /-0003$/.test(aV.corps.avoir.numero), 'D4 la MÊME série d’avoirs que Vinted (AV-…-0003 ensuite)', aV.corps.avoir && aV.corps.avoir.numero);
    const sans = await appelAutre({ action: 'avoir', confirme: true, plateforme: 'leboncoin', ref: '999999999' });
    dit(sans.code === 409, 'D5 aucune facture émise ⇒ rien à annuler (409)', String(sans.code));
    const rows = [...base.entries()].filter(([k]) => k.startsWith(A + '|email_invoice_')).map(([k, x]) => ({ id: k.split('|')[1], numero: x.number, type: x.type, emiseLe: x.emiseLe }));
    const t = REG.trousNumerotation(rows);
    dit(t.avoir.manquants.length === 0 && t.avoir.max === 3, 'D6 le registre ne voit aucun trou d’avoir', JSON.stringify(t.avoir));
  });

  // ══ E : régime absent ⇒ le serveur n'émet rien ════════════════════════════
  await essaie('E', async () => {
    base.set(`${A}|lbc_ventes`, { ventes: { '323456789': { txId: '323456789', isSeller: true, price: 2500, dateVente: '2026-11-25T10:00:00Z', title: 'Paire (exemple)', account: 'compte-essai', stepStatus: 'done' } } });
    base.set(`${A}|vrm_pro_facture`, { ...CFG, tva_regime: '' });
    const avant = JSON.stringify(base.get(`${A}|vrm_invoice_counter`) || null);
    const r = await appelAutre({ action: 'emettre', confirme: true, plateforme: 'leboncoin', ref: '323456789', acheteur: { nom: 'Sam Exemple', adresse: '3 rue des Essais\n13001 Marseille' } });
    const apres = JSON.stringify(base.get(`${A}|vrm_invoice_counter`) || null);
    dit(r.code === 409 && r.corps.erreur === 'incomplet' && (r.corps.manquants || []).some((m) => m.champ === 'tva_regime') && avant === apres && !base.has(`${A}|email_invoice_lbc323456789`),
      'E1 régime de TVA absent ⇒ aucune facture, aucun numéro pris, le manque nommé', JSON.stringify(r.corps));
    base.set(`${A}|vrm_pro_facture`, { ...CFG });
    const r2 = await appelAutre({ action: 'emettre', confirme: true, plateforme: 'leboncoin', ref: '323456789', acheteur: { nom: 'Sam Exemple', adresse: '3 rue des Essais\n13001 Marseille' } });
    const r3 = await appelAutre({ action: 'emettre', confirme: true, plateforme: 'leboncoin', ref: '323456789', acheteur: { nom: 'Sam Exemple', adresse: '3 rue des Essais\n13001 Marseille' } });
    dit(r2.code === 200 && r3.corps.deja === true && r3.corps.facture.numero === r2.corps.facture.numero && /TVA non applicable, art\. 293 B du CGI/.test(JSON.stringify(base.get(`${A}|email_invoice_lbc323456789`).contenu)),
      'E2 régime choisi ⇒ émise une seule fois pour CETTE vente (même n° au second clic), mention 293 B écrite', JSON.stringify([r2.corps.facture && r2.corps.facture.numero, r3.corps.facture && r3.corps.facture.numero]));
  });

  // ══ F : le texte du message, réglable (29 nov., lot factures-acheteur-2) ═══
  let MC = null;
  await essaie('F', async () => {
    MC = await imp('src/facturePro/messageConversation.js');
    const v = MC.validerModeleConv;
    dit(v('Bonjour {client}, voici {lien}').ok === false && v('Bonjour {client}, voici {lien}').inconnues.join() === 'client', 'F1 une variable inconnue est REFUSÉE (nommée)', JSON.stringify(v('Bonjour {client}, voici {lien}')));
    dit(v('Voici {numero}').code === 'lien' && v('Voici {lien').code === 'accolade' && v('x}{lien}').code === 'accolade' && v('a'.repeat(1001) + '{lien}').code === 'long' && v('{lien}').ok,
      'F2 sans {lien} refusé ; accolade seule refusée ; trop long refusé');
    const tousOk = MC.LANGUES_CONV.every((l) => v(MC.MESSAGES_CONV_DEFAUT[l]).ok && MC.remplirMessageConv(MC.MESSAGES_CONV_DEFAUT[l], MC.EXEMPLE_CONV, l).includes(MC.EXEMPLE_CONV.lien));
    dit(MC.LANGUES_CONV.join() === 'fr,en,es,it,de' && tousOk, 'F3 le texte proposé existe dans 5 langues, chacun valide et rempli');
    const t1 = MC.remplirMessageConv('Bonjour {prenom}, {document} {numero} ({montant}) : {lien} — {boutique}', { numero: 'FA-2026-0042', lien: 'https://vrm.center/f/x', prenom: 'Camille Exemple', centimes: 4500, boutique: 'Atelier Exemple' }, 'fr');
    dit(t1 === 'Bonjour Camille, la facture FA-2026-0042 (45,00 €) : https://vrm.center/f/x — Atelier Exemple', 'F4 toutes les variables remplies (prénom seul, montant écrit en français)', t1);
    dit(MC.remplirMessageConv('Bonjour {prenom}, {lien}', { numero: 'FA-1', lien: 'https://vrm.center/f/x' }) === 'Bonjour, https://vrm.center/f/x', 'F5 prénom inconnu : retiré avec son espace (jamais « Bonjour , »)');
    dit(MC.remplirMessageConv('{montant} {lien}', { numero: 'FA-1', lien: 'https://vrm.center/f/x' }) === '' && MC.remplirMessageConv('Bonjour {client} {lien}', { numero: 'FA-1', lien: 'https://vrm.center/f/x' }) === '' && MC.remplirMessageConv('{lien}', { numero: 'FA-1', lien: 'http://x' }) === '',
      'F6 montant inconnu, variable inconnue, lien non https ⇒ RIEN (jamais un texte brut)');
    const perso = MC.messagePiece({ nom: 'Atelier', messageConv: 'Salut {client} {lien}' }, MC.EXEMPLE_CONV);
    dit(perso.refus && perso.refus.code === 'inconnue' && !perso.texte, 'F7 un texte enregistré refusé (écrit hors de l’app) n’est jamais remplacé en silence par le défaut : refus dit', JSON.stringify(perso));
    const es = MC.messagePiece({ nom: 'Atelier', messageConvLangue: 'es' }, MC.EXEMPLE_CONV);
    dit(/^Hola Camille, aquí tiene la factura FA-2026-0042/.test(es.texte || ''), 'F8 la langue choisie (espagnol) donne le texte proposé espagnol', es.texte);
    const tc = R.texteConversation({ numero: 'FA-2026-0042', lien: 'https://vrm.center/f/abc', prenom: 'Camille', cfg: { messageConv: 'Coucou {prenom} : {lien}' } });
    dit(tc === 'Coucou Camille : https://vrm.center/f/abc', 'F9 l’app prend le texte de SA fiche (le même que le serveur)', tc);
    dit(MC.etatCapaciteConv({ adistance: '5.436.0' }, () => 'ok') === 'pas-encore' && MC.etatCapaciteConv({ factureconv: '9.0.0' }, () => 'retard') === 'retard' && MC.etatCapaciteConv({ factureconv: '9.0.0' }, () => 'ok') === 'ok',
      'F10 capacité absente de la table ⇒ « pas encore », même si extSait dirait « ok » (clé inconnue)');
    const app = fs.readFileSync(path.join(racine, 'src/App.jsx'), 'utf8');
    const table = (app.match(/const EXT_CAPACITES = \{([^}]*)\}/) || [])[1] || '';
    dit(table && !/\bfactureconv\s*:/.test(table), 'F11 aucune capacité inventée : `factureconv` n’est PAS dans EXT_CAPACITES (l’extension ne le sait pas encore)');
  });

  // ══ G : la route « conversation-envoyee » (preuve, une fois, lecture KO ⇒ rien) ═══
  await essaie('G', async () => {
    const TXG = '7400000001';
    const idG = `email_invoice_tx${TXG}`;
    base.set(`${A}|${idG}`, { type: 'facture_pro', number: 'FA-2026-0090', status: 'emise', contenu: contenu('FA-2026-0090'), emiseLe: '2026-11-20T11:00:00.000Z', transaction: TXG, rev: 'g1' });
    const sansPreuve = await appel({ action: 'conversation-envoyee', id: idG, conversation: '990001', message: '' });
    dit(sansPreuve.code === 400 && sansPreuve.corps.erreur === 'preuve' && !base.get(`${A}|${idG}`).conv, 'G1 sans l’identifiant du message rendu par la plateforme ⇒ refusé, rien d’écrit');
    const sansLien = await appel({ action: 'conversation-envoyee', id: idG, conversation: '990001', message: '55501' });
    dit(sansLien.code === 409 && sansLien.corps.erreur === 'pas-de-lien', 'G2 pièce sans lien valable ⇒ jamais « posté »', JSON.stringify(sansLien.corps));
    await appel({ action: 'lien', confirme: true, id: idG });
    const cmd = MC.nouvelleCommandeConv({ owner: A, compte: '123', tx: TXG, conversation: '990001', piece: idG, numero: 'FA-2026-0090', message: 'Bonjour, https://vrm.center/f/x' });
    base.set(`${A}|${MC.idCommandeConv(idG)}`, { ...cmd });
    const autreConv = await appel({ action: 'conversation-envoyee', id: idG, conversation: '990002', message: '55501' });
    dit(autreConv.code === 409 && autreConv.corps.erreur === 'conversation' && !base.get(`${A}|${idG}`).conv, 'G3 une autre conversation que celle de la commande ⇒ refusée');
    base.set(`${A}|${MC.idCommandeConv(idG)}`, { ...cmd, message: 'texte changé après le dépôt' });
    const retouche = await appel({ action: 'conversation-envoyee', id: idG, conversation: '990001', message: '55501' });
    dit(retouche.code === 409 && retouche.corps.erreur === 'commande', 'G4 une commande retouchée après le dépôt (empreinte) ⇒ refusée');
    base.set(`${A}|${MC.idCommandeConv(idG)}`, { ...cmd });
    const avantKo = JSON.stringify(base.get(`${A}|${idG}`));
    pannes.add(`id=eq.${idG}`);
    const ko1 = await appel({ action: 'conversation-envoyee', id: idG, conversation: '990001', message: '55501' });
    pannes.delete(`id=eq.${idG}`);
    dit(ko1.code === 503 && JSON.stringify(base.get(`${A}|${idG}`)) === avantKo && base.get(`${A}|${MC.idCommandeConv(idG)}`).etat === 'attente', 'G5 lecture KO ⇒ 503, RIEN d’écrit (ni la pièce, ni la commande)');
    const okG = await appel({ action: 'conversation-envoyee', id: idG, conversation: '990001', message: '55501' });
    const p = base.get(`${A}|${idG}`);
    dit(okG.code === 200 && p.conv && p.conv.message === '55501' && p.conv.conversation === '990001' && p.envoi.etat === 'envoyee' && p.envoi.via === 'conversation' && base.get(`${A}|${MC.idCommandeConv(idG)}`).etat === 'fait' && MC.convPostee(p),
      'G6 la preuve ⇒ « posté dans la conversation » noté (conv, envoi, journal), la commande « fait »', JSON.stringify(okG.corps));
    const nEnvois = p.envois.length; const revAvant = p.rev;
    const bis = await appel({ action: 'conversation-envoyee', id: idG, conversation: '990001', message: '55501' });
    const autre = await appel({ action: 'conversation-envoyee', id: idG, conversation: '990001', message: '55502' });
    const p2 = base.get(`${A}|${idG}`);
    dit(bis.code === 200 && bis.corps.deja === true && autre.code === 409 && autre.corps.erreur === 'deja' && p2.envois.length === nEnvois && p2.rev === revAvant && p2.conv.message === '55501',
      'G7 double appel ⇒ UNE fois (le même rejoué : « déjà », un autre refusé, rien réécrit)');
    // Sans commande (posté depuis le panneau) : la conversation doit être CELLE de la vente (liste des ventes Vinted).
    const TXH = '7400000002'; const idH = `email_invoice_tx${TXH}`;
    base.set(`${A}|${idH}`, { type: 'facture_pro', number: 'FA-2026-0091', status: 'emise', contenu: contenu('FA-2026-0091'), emiseLe: '2026-11-20T11:00:00.000Z', transaction: TXH, rev: 'h1' });
    await appel({ action: 'lien', confirme: true, id: idH });
    base.set(`${A}|harvest_123_orders_sold`, { capturedAt: '2026-11-23T07:13:00.000Z', payload: { my_orders: [{ transaction_id: Number(TXH), conversation_id: 880001, price: { amount: '45.0', currency_code: 'EUR' }, date: '2026-11-20T10:00:00Z' }] } });
    const faux = await appel({ action: 'conversation-envoyee', id: idH, conversation: '880009', message: '77701' });
    const vrai = await appel({ action: 'conversation-envoyee', id: idH, conversation: '880001', message: '77701' });
    dit(faux.code === 409 && faux.corps.erreur === 'conversation-pas-prouvee' && vrai.code === 200 && base.get(`${A}|${idH}`).conv.via === 'panneau',
      'G8 sans commande : seule la conversation que Vinted donne à CE n° de transaction est acceptée', JSON.stringify([faux.corps, vrai.corps]));
    const ebayRefuse = await appel({ action: 'conversation-envoyee', id: 'email_invoice_ebay12-34567-89012', conversation: '1', message: '1' });
    dit(ebayRefuse.code === 400, 'G9 une pièce eBay ne passe pas par cette route (messagerie eBay à part)');
  });

  // ══ H : (18 déc., décision de Julien) les ventes qui ATTENDENT leur preuve ne partent PLUS seules — son toucher ;
  //       la commande de l'envoi auto (avant le 18 déc. : « partent seules », 30 jours — FA-0041/0042 le 18 déc. à 05:13) ═══
  await essaie('H', async () => {
    const maintenant = Date.parse('2026-11-30T12:00:00Z');
    const vieux = new Date(maintenant - 5 * 86400000).toISOString();
    const it = { etat: 'a-envoyer', venteLe: vieux, envois: 0 };
    const cfgA = { envoiAuto: true, envoiAutoDepuis: '2026-11-16T15:00:00Z' };
    dit(REG.eligibleAuto(it, { cfg: cfgA, essai: { issue: 'pas-prouvee', at: new Date(maintenant - 3 * 3600000).toISOString() }, maintenant, recuLe: new Date(maintenant - 60000).toISOString() }) === false,
      'H1 (18 déc.) une vente de 5 jours notée « pas prouvée » ne part PLUS seule quand la preuve revient (même son e-mail relu à l’instant)');
    dit(REG.eligibleAuto(it, { cfg: cfgA, essai: null, maintenant }) === false && REG.eligibleAuto({ ...it, venteLe: new Date(maintenant - 31 * 86400000).toISOString() }, { cfg: cfgA, essai: { issue: 'pas-prouvee', at: vieux }, maintenant }) === false,
      'H2 une vente jamais vue dans sa fenêtre reste à SON clic ; au-delà de 30 jours, plus rien de seul');
    // Le passage complet (le VRAI factureAutoVendeur) : e-mail de vente vieux de 5 jours (hors fenêtre de 48 h), liste
    // des ventes Vinted RELUE maintenant, journal « pas prouvée » ⇒ (18 déc.) RIEN n'est émis ni envoyé : son toucher.
    const TXA = '7500000001';
    const venteT = Date.parse(vieux);
    base.set(`${A}|vrm_pro_facture`, { ...CFG, envoiAuto: true, envoiAutoDepuis: '2026-11-16T15:00:00Z', envoiPar: 'vrm' });
    base.set(`${A}|email_sale_${TXA}`, { transaction: TXA, pro: true, receivedAt: new Date(venteT + 60000).toISOString(), prix: '45,00', email: 'camille@exemple.test', nomComplet: 'Camille Exemple', adresse: '8 rue des Exemples, 75011, Paris, FR, France', uid: '123', designation: 'Paire (exemple)' });
    base.set(`${A}|harvest_123_orders_sold`, { capturedAt: new Date(maintenant).toISOString(), payload: { my_orders: [{ transaction_id: Number(TXA), conversation_id: 880101, price: { amount: '45.0', currency_code: 'EUR' }, date: vieux, status: 'Commande finalisée', title: 'Paire (exemple)' }] } });
    base.set(`${A}|vrm_facture_auto`, { v: 1, at: vieux, pause: null, essais: { [TXA]: { issue: 'pas-prouvee', raison: 'la vente n’est pas (encore) lue', at: new Date(maintenant - 3 * 3600000).toISOString() } }, rev: 'j1' });
    const AU = await imp('api/_lib/factures-auto.js');
    const env = { ...process.env, RELANCES_SMTP_HOTE: 'smtp.exemple.invalid', RELANCES_SMTP_PORT: '465', RELANCES_SMTP_UTILISATEUR: 'u', RELANCES_SMTP_MOT_DE_PASSE: 'p', RELANCES_EXPEDITEUR: 'factures@exemple.test' };
    const r = await AU.factureAutoVendeur(A, { maintenant, env, acces: async () => true });
    const f = base.get(`${A}|email_invoice_tx${TXA}`);
    const j = base.get(`${A}|vrm_facture_auto`);
    dit(r.fait === true && r.envoyees === 0 && !(f && f.emiseLe) && j.essais[TXA] && j.essais[TXA].issue === 'pas-prouvee',
      'H3 (18 déc.) le VRAI passage complet ne reprend PAS la vente en attente : rien d’émis, rien d’envoyé (son toucher)', JSON.stringify({ r, essai: j && j.essais[TXA], emise: !!(f && f.emiseLe) }));
    // Pour H4 : la facture émise par SON toucher (la même forme qu'une pièce émise).
    base.set(`${A}|email_invoice_tx${TXA}`, { type: 'facture_pro', number: 'FA-2026-0092', status: 'emise', contenu: contenu('FA-2026-0092'), emiseLe: new Date(maintenant).toISOString(), transaction: TXA, rev: 'h3' });
    // La commande déposée pour l'extension (réglage `convAuto`) : une par pièce, l'identité de la vente.
    const C = await imp('api/_lib/facture-conversation.js');
    const cfgC = { ...CFG, convAuto: true, convAutoDepuis: '2026-11-29T10:00:00Z' };
    const commandes = [{ transaction_id: Number(TXA), conversation_id: 880101, uid: '123' }];
    const d1 = await C.deposerConvAuto(A, cfgC, { tx: TXA, commandes, creerLienFn: (o, b, x) => L.creerLien(o, b, x, process.env, maintenant), maintenant });
    const c1 = base.get(`${A}|cmd_fconv_tx${TXA}`);
    const d2 = await C.deposerConvAuto(A, cfgC, { tx: TXA, commandes, creerLienFn: (o, b, x) => L.creerLien(o, b, x, process.env, maintenant), maintenant });
    dit(d1 === 'deposee' && d2 === 'deja' && c1 && c1.conversation === '880101' && c1.compte === '123' && c1.etat === 'attente' && /https:\/\/vrm\.center\/f\//.test(c1.message) && MC.commandeConvIntacte(c1),
      'H4 envoi auto + réglage allumé ⇒ UNE commande (conversation et compte de CETTE vente, texte rempli, empreinte) ; jamais deux', JSON.stringify([d1, d2]));
    const d3 = await C.deposerConvAuto(A, { ...CFG }, { tx: TXA, commandes, creerLienFn: L.creerLien, maintenant });
    const d4 = await C.deposerConvAuto(A, cfgC, { tx: '7500000009', commandes: [], creerLienFn: L.creerLien, maintenant });
    dit(d3 === 'eteint' && d4 === 'sans-conversation', 'H5 réglage éteint (défaut) ⇒ rien ; vente sans conversation lue ⇒ rien');
    const at = REG.attenteVentesVinted({ auto: { essais: [{ issue: 'pas-prouvee' }, { issue: 'pas-prouvee' }, { issue: 'envoyee' }] }, ventesVinted: { derniere: '2026-11-23T07:13:53.143Z' } }, maintenant);
    dit(at && at.n === 2 && at.depuis === '2026-11-23T07:13:53.143Z' && REG.attenteVentesVinted({ auto: { essais: [{ issue: 'pas-prouvee' }] }, ventesVinted: { derniere: new Date(maintenant - 3600000).toISOString() } }, maintenant) === null && REG.attenteVentesVinted({ auto: { essais: [{ issue: 'pas-prouvee' }] }, ventesVinted: null }, maintenant) === null,
      'H6 « En attente : tes ventes Vinted ne sont plus relues depuis le … » : dit avec le nombre ; relues ⇒ rien ; pas su ⇒ rien');
  });

  // ══ I : le lien par message eBay (Trading AddMemberMessageAAQToPartner) ═══
  await essaie('I', async () => {
    const EM = await imp('api/_lib/facture-ebay-message.js');
    const OID = '12-34567-89012'; const idE = `email_invoice_ebay${OID}`;
    const ce = REGLE.contenuFacture(CFG, { acheteur: { nom: 'Noa Exemple', adresse: '5 rue des Essais\n31000 Toulouse' }, designation: 'Paire eBay (exemple)', centimes: 6000, venteLe: '2026-11-25T10:00:00Z', reference: OID, plateforme: 'eBay' }, { numero: 'FA-2026-0095', emiseLe: Date.parse('2026-11-26T10:00:00Z') });
    base.set(`${A}|vrm_pro_facture`, { ...CFG });
    base.set(`${A}|${idE}`, { type: 'facture_pro', plateforme: 'ebay', reference: OID, number: 'FA-2026-0095', status: 'emise', contenu: ce, emiseLe: '2026-11-26T10:00:00.000Z', rev: 'e1' });
    const appels = [];
    let reponse = { status: 200, ok: true, ack: 'Success', xml: '<AddMemberMessageAAQToPartnerResponse><Timestamp>2026-11-29T10:00:00.000Z</Timestamp><Ack>Success</Ack><CorrelationID>corr-1</CorrelationID></AddMemberMessageAAQToPartnerResponse>' };
    const deps = { jeton: async () => ({ ok: true, token: 'jeton-essai' }), lireCommandes: async () => [{ orderId: OID, _compte: 'principal', creationDate: new Date().toISOString(), buyer: { username: 'acheteur_essai' }, lineItems: [{ legacyItemId: '110000000001', title: 'Paire' }] }, { orderId: '99-99999-99999', _compte: 'principal', buyer: { username: 'autre_acheteur' }, lineItems: [{ legacyItemId: '110000000002' }] }],
      tradingCall: async (t, appel, inner) => { appels.push({ appel, inner }); return reponse; } };
    const ctx = { owner: A, compte: { principal: true } };
    const nc = await EM.envoyerFactureEbay({ id: idE, orderId: OID }, ctx, deps);
    dit(nc.status === 400 && appels.length === 0, 'I1 sans confirmation ⇒ rien envoyé');
    pannes.add(`id=eq.${idE}`);
    const k = await EM.envoyerFactureEbay({ id: idE, orderId: OID, confirme: true }, ctx, deps);
    pannes.delete(`id=eq.${idE}`);
    dit(k.status === 503 && appels.length === 0 && !base.get(`${A}|${idE}`).ebayMsg, 'I2 lecture KO ⇒ 503, rien envoyé, rien écrit');
    const r1 = await EM.envoyerFactureEbay({ id: idE, orderId: OID, confirme: true }, ctx, deps);
    const p = base.get(`${A}|${idE}`);
    dit(r1.status === 200 && appels.length === 1 && appels[0].appel === 'AddMemberMessageAAQToPartner' && /<RecipientID>acheteur_essai<\/RecipientID>/.test(appels[0].inner) && /<ItemID>110000000001<\/ItemID>/.test(appels[0].inner) && /https:\/\/vrm\.center\/f\//.test(appels[0].inner),
      'I3 le message part à l’acheteur de CETTE commande (son identifiant eBay, son annonce), avec le lien', appels[0] && appels[0].inner.slice(0, 200));
    dit(p.ebayMsg && p.ebayMsg.etat === 'envoyee' && p.ebayMsg.ack === 'Success' && p.ebayMsg.correlation === 'corr-1' && p.ebayMsg.horodatage === '2026-11-29T10:00:00.000Z' && p.envoi.via === 'ebay',
      'I4 la preuve gardée : la réponse de l’API (Ack, Timestamp, CorrelationID)', JSON.stringify(p.ebayMsg));
    const r2 = await EM.envoyerFactureEbay({ id: idE, orderId: OID, confirme: true }, ctx, deps);
    dit(r2.status === 409 && r2.body.reason === 'deja' && appels.length === 1, 'I5 une fois par pièce : le second toucher n’appelle pas eBay');
    // Réponse perdue ⇒ incertain, JAMAIS renvoyé seul.
    const OID2 = '12-34567-89013'; const idE2 = `email_invoice_ebay${OID2}`;
    base.set(`${A}|${idE2}`, { type: 'facture_pro', plateforme: 'ebay', reference: OID2, number: 'FA-2026-0096', status: 'emise', contenu: { ...ce, numero: 'FA-2026-0096' }, emiseLe: '2026-11-26T10:00:00.000Z', rev: 'e2' });
    const deps2 = { ...deps, lireCommandes: async () => [{ orderId: OID2, _compte: 'principal', buyer: { username: 'acheteur_deux' }, lineItems: [{ legacyItemId: '110000000003' }] }] };
    reponse = { status: 0, ok: false, ack: '', xml: '' };
    const r3 = await EM.envoyerFactureEbay({ id: idE2, orderId: OID2, confirme: true }, ctx, deps2);
    const r4 = await EM.envoyerFactureEbay({ id: idE2, orderId: OID2, confirme: true }, ctx, deps2);
    dit(r3.status === 504 && base.get(`${A}|${idE2}`).ebayMsg.etat === 'incertaine' && r4.status === 409 && r4.body.reason === 'incertain' && appels.length === 2,
      'I6 réponse d’eBay perdue ⇒ « incertain », jamais renvoyé seul');
    const r5 = await EM.envoyerFactureEbay({ id: idE, orderId: '99-99999-99999', confirme: true }, ctx, deps);
    dit(r5.status === 400 && appels.length === 2, 'I7 la pièce d’une commande, l’acheteur d’une AUTRE commande : refusé avant eBay');
    const ebayJs = fs.readFileSync(path.join(racine, 'api/ebay.js'), 'utf8');
    dit(/facturemessage:\s*\(ctx\)\s*=>\s*envoyerFactureEbay/.test(ebayJs) && !/purchaseShippingLabel|shipping_label|livraisonGratuite/i.test(fs.readFileSync(path.join(racine, 'api/_lib/facture-ebay-message.js'), 'utf8')),
      'I8 servi par la route eBay EXISTANTE (aucune fonction api/ de plus) ; aucune étiquette, rien de payant');
  });

  // ══ J : Leboncoin / Vestiaire — l'acheteur recopié, mémorisé par SON identifiant seulement ═══
  await essaie('J', async () => {
    const S = await imp('src/facturePro/sources.js');
    dit(S.idAcheteurPlateforme('leboncoin', { txId: '323456789', title: 'Paire', account: 'compte-essai' }) === '' && S.idAcheteurPlateforme('vestiaire', { id: 'p1', titre: 'Paire' }) === '' && S.idAcheteurPlateforme('ebay', { buyer: { username: 'acheteur_essai' } }) === 'ebay:acheteur_essai',
      'J1 l’acheteur n’est mémorisé que par SON identifiant de plateforme (Leboncoin, Vestiaire : aucun aujourd’hui ⇒ rien) ; jamais par titre');
    const s = S.separerNomAdresse('  Lou Exemple \n2 rue des Essais\n\n69001 Lyon ');
    dit(s.nom === 'Lou Exemple' && s.adresse === '2 rue des Essais\n69001 Lyon' && S.joindreNomAdresse(s) === 'Lou Exemple\n2 rue des Essais\n69001 Lyon', 'J2 un seul champ : 1re ligne le nom, ensuite l’adresse');
    const m = S.avecMemoAcheteur(null, 'ebay:acheteur_essai', s);
    dit(S.memoAcheteur(m, 'ebay:acheteur_essai').nom === 'Lou Exemple' && S.memoAcheteur(m, 'ebay:autre') === null && S.memoAcheteur(S.avecMemoAcheteur(null, 'ebay:x', { nom: 'Sans adresse', adresse: '' }), 'ebay:x') === null,
      'J3 la mémoire rend l’acheteur de CET identifiant seulement ; un acheteur incomplet n’est pas mémorisé');
    dit(S.manquantsAcheteurSaisi({ nom: 'Client Leboncoin', adresse: '' }).some((x) => x.champ === 'acheteurAdresse') && S.manquantsAcheteurSaisi(S.separerNomAdresse('')).length === 2,
      'J4 jamais « Client Leboncoin » sans adresse : pas de facture, les manques dits');
    const fa = fs.readFileSync(path.join(racine, 'src/FactureAutres.jsx'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');   // commentaires retirés
    dit(!/Client Leboncoin|Client Vestiaire/.test(fa), 'J5 aucun nom d’acheteur par défaut dans l’écran');
  });

  console.log(ko ? `❌ ${ko} rouge(s), ${ok} vert(s)` : `✅ ${ok} contrôles verts`);
  if (!process.argv.includes('--prouve') || ko) process.exit(ko ? 1 : 0);

  const MUTATIONS = [
    ['src/facturePro/registre.js', 'trous jugés par préfixe (faux trous au 1er janvier)', "out[s] = { ...etatSerie(union),", "out[s] = { ...(prefixes.length ? toutes[prefixes[prefixes.length - 1]] : etatSerie(new Map())),"],
    ['src/facturePro/envoiAcheteur.js', 'régime de TVA deviné', 'export const regimeChoisi = (cfg) => !!(cfg && REGIMES_TVA.some((r) => r.v === cfg.tva_regime));', 'export const regimeChoisi = (cfg) => !!cfg;'],
    ['src/facturePro/regle.js', 'régime absent accepté par le serveur', "  if (!REGIMES_TVA.some((r) => r.v === c.tva_regime)) m.push({ champ: 'tva_regime', l: 'ton régime de TVA' });", ''],
    ['src/facturePro/envoiAcheteur.js', '« envoyée » sans preuve', "  if (e && e.etat === 'envoyee') return", "  if (e) return"],
    ['src/facturePro/envoiAcheteur.js', 'e-mail à une adresse non prouvée', "  out.push(emailValide(emailProuve) && site === 'vinted'", "  out.push(emailValide(emailProuve)"],
    ['api/_lib/facture-lien.js', 'lien coupé encore servi', "!memeJeton(jeton, ligne.jeton)) {", "false) {"],
    ['api/_lib/facture-lien.js', 'lien expiré encore servi', "if (!Number.isFinite(exp) || exp <= maintenant) return", "if (!Number.isFinite(exp)) return"],
    ['api/_lib/facture-lien.js', 'brouillon servi par un lien', "const estPiece = (d) => !!(d && d.contenu && d.emiseLe && (d.type === 'facture_pro' || d.type === 'avoir_pro'));", 'const estPiece = (d) => !!d;'],
    ['api/_lib/facture-autres.js', 'avoir en doublon (même clé pour deux pièces)', "cle: `av${cleNumeroAutre(plateforme, ref)}`", "cle: 'avlbc'"],
    ['api/_lib/facture-lien.js', 'lien de facture sans frein (S3-10)', "  { const d = prendreDebitPublic('facture', req, jeton); if (!d.ok) return refuserTropVite(res, d); }", ''],
    ['api/_lib/facture-lien.js', 'une vue écrite à chaque ouverture (S3-10)', "    if (x.derniere && maintenant - Date.parse(x.derniere) < VUE_ESPACE_MS) return true;", ''],
    ['api/_lib/facture-lien.js', 'ouverture pas notée', "  await noterVue(String(ix.o), String(ix.i), maintenant);\n", ''],
    // (29 nov., lot factures-acheteur-2)
    // (18 déc., factures-seulement-nouvelle — remplace « attente verrouillée à 48 h » et « ventes en attente jamais relues »)
    ['src/facturePro/registre.js', 'vente de plus de 48 h envoyée seule', '  if (maintenant - vente > AUTO_FENETRE_MS) return false;\n', ''],
    ['api/_lib/factures-auto.js', 'passage complet qui reprend les ventes', '  if (!Array.isArray(seulement)) {', '  if (false) {'],
    ['src/facturePro/messageConversation.js', 'variable inconnue acceptée', "  if (inconnues.length) return { ok: false, code: 'inconnue', inconnues };\n", ''],
    ['src/facturePro/messageConversation.js', 'texte refusé remplacé en silence par le défaut', '    if (!v.ok) return { refus: v };', '    if (!v.ok) return { modele: MESSAGES_CONV_DEFAUT[langue], langue, perso: false };'],
    ['src/facturePro/messageConversation.js', 'capacité inventée (clé absente = ok)', "!Object.prototype.hasOwnProperty.call(table, CAP_FACTURE_CONV)) return 'pas-encore';", "false) return 'pas-encore';"],
    ['api/_lib/facture-conversation.js', '« posté » sans preuve', "  if (!RE_PREUVE_MESSAGE.test(message)) return", '  if (false) return'],
    ['api/_lib/facture-conversation.js', 'posté deux fois', '    if (convPostee(d)) {', '    if (false) {'],
    ['api/_lib/facture-conversation.js', 'lecture KO ⇒ écrit quand même', "    if (d === undefined || cmd === undefined) return", '    if (false) return'],
    ['api/_lib/facture-conversation.js', 'conversation de la commande pas vérifiée', "      if (cmd.conversation && String(cmd.conversation) !== conversation) return", '      if (false) return'],
    ['api/_lib/facture-ebay-message.js', 'message eBay à l’acheteur d’une autre commande', 'const o = orders.find((x) => x && String(x.orderId) === orderId && ', 'const o = orders.slice().reverse().find((x) => x && '],
    ['api/_lib/facture-ebay-message.js', 'message eBay renvoyé', "  if (e && e.etat === 'envoyee') return echec(", "  if (false) return echec("],
    ['src/facturePro/sources.js', 'acheteur mémorisé par ressemblance (titre)', "else if (plateforme === 'leboncoin') id = txt(b.buyerId != null ? b.buyerId : b.buyer && typeof b.buyer === 'object' ? b.buyer.id : '');", "else if (plateforme === 'leboncoin') id = txt(b.title);"],
  ];
  let rates = 0;
  for (const [fichier, nom, avant, apres] of MUTATIONS) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-fa-'));
    for (const x of ['src', 'api']) fs.cpSync(path.join(RACINE_DEPOT, x), path.join(d, x), { recursive: true });
    fs.writeFileSync(path.join(d, 'package.json'), fs.readFileSync(path.join(RACINE_DEPOT, 'package.json')));
    fs.symlinkSync(path.join(RACINE_DEPOT, 'node_modules'), path.join(d, 'node_modules'));
    const p = path.join(d, fichier); const brut = fs.readFileSync(p, 'utf8');
    if (!brut.includes(avant)) { console.log(`KO  mutation introuvable : ${nom}`); rates++; fs.rmSync(d, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, brut.replace(avant, apres));
    const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: d }, encoding: 'utf8', timeout: 120000 });
    const rouge = r.status !== 0;
    const premier = ((r.stdout || '').split('\n').find((l) => l.startsWith('❌ ')) || '').slice(0, 110);
    console.log(`${rouge ? 'OK  rouge' : 'KO  VERT'} sous mutation : ${nom}${rouge ? ` (${premier})` : ''}`);
    if (!rouge) rates++;
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(rates ? `❌ ${rates} mutation(s) pas attrapée(s)` : `✅ ${MUTATIONS.length}/${MUTATIONS.length} mutations attrapées`);
  process.exit(rates ? 1 : 0);
})().catch((e) => { console.log('❌ audit planté : ' + ((e && e.stack) || e)); process.exit(1); });
