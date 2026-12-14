#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « À ENVOYER » VESTIAIRE LU SUR « MES VENTES » (11 déc., ext. 5.600.0)
//  node scripts/audit-vestiaire-action-needed.cjs [--mutations] [--racine <arbre>]
//
//  Julien (11 déc.) : « l'extension capte pas bien le statut à expédier des ventes Vestiaire et les bordereaux ».
//  Mesuré (lecture seule, FORMES seulement — docs/passation/2026-12-11-vestiaire-a-expedier.md) : la page « Mes ventes »
//  ne demande plus `users/me/awaiting-shipping-items` (dernière lecture le 28 nov.) mais `/ots/sales` (sans onglet et
//  `status=ACTION_NEEDED`) ; la vente à envoyer y est `etat: 'ACTION_NEEDED'`, `sources: ['ventes']`, `aExpedier: false`, sa
//  frise `sellerShipment: 'pending'` / `statutVc: 'shipmentInProgress'`, et son bordereau RANGÉ. Seule la liste « à expédier »
//  posait `aExpedier` ⇒ la vente n'était ni à envoyer, ni dans Colis, ni dans « Imprimer N bordereaux ».
//  On EXÉCUTE (valeurs INVENTÉES, dépôt public) :
//   R. la règle (api/_lib/vestiaire-regle.js) : ACTION_NEEDED lu ⇒ à envoyer ; une preuve d'envoi l'emporte toujours ;
//      sans liste de Vestiaire (source) rien n'est conclu ; IN_PROGRESS / CANCELLED relus ⇒ plus à envoyer ; Colis porte le
//      bordereau rangé et le prix lu ; « pas su » reste `null`/`undefined`, jamais `[]` ; le geste (`gesteVc`) ;
//   S. le panneau de l'extension (api/_lib/statut-commande.js) dit « a_expedier » ; le bloc recopié dans background.js
//      est la copie EXACTE ;
//   G. le VRAI background.js (`_fond-vm.cjs`) : la lecture « Mes ventes » range l'état et l'action (`actionVc`) sans
//      inventer `aExpedier` ; une vente absente d'une liste relue n'est pas déduite « partie » ; la frise range le PDF du
//      bordereau (`vc_label_{id}`) et la vente porte `bordereau` ; une lecture ratée de la base n'écrit RIEN ; un état relu
//      sans action efface l'action.
//  `--racine <arbre>` : juge un autre arbre (le code d'AVANT, §6.1). `--mutations` : chaque mutation doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const { spawnSync } = require('child_process');
const args = process.argv.slice(2);
const iR = args.indexOf('--racine');
const RACINE = iR >= 0 ? path.resolve(args[iR + 1]) : path.join(__dirname, '..');
const MUTATION = (args.find((a) => a.startsWith('--mutation=')) || '').slice('--mutation='.length);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { return await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.message || e).slice(0, 300)); return undefined; } };
const remplace = (s, avant, apres, nom) => { if (!s.includes(avant)) throw new Error('mutation ' + nom + ' : ancre introuvable'); return s.split(avant).join(apres); };
const MUTATIONS = {
  // le code d'avant : seul `aExpedier` (la liste « à expédier ») compte — le statut à expédier lu est PERDU
  'statut-perdu': { regle: (s) => remplace(s, 'if (v.aExpedier !== true) return !p.prouvee && attendEnvoiLuVc(v);', 'if (v.aExpedier !== true) return false;', 'statut-perdu') },
  // ACTION_NEEDED passe avant une preuve d'envoi (une autre action après l'envoi ferait « à envoyer »)
  'preuve-ignoree': { regle: (s) => remplace(s, 'if (v.aExpedier !== true) return !p.prouvee && attendEnvoiLuVc(v);', 'if (v.aExpedier !== true) return attendEnvoiLuVc(v);', 'preuve-ignoree') },
  // vendue / à envoyer sans liste de Vestiaire (une frise seule, une absence)
  'sans-source': { regle: (s) => remplace(s, "if (!objet(v) || !Array.isArray(v.sources) || !v.sources.includes('ventes')) return false;", 'if (!objet(v)) return false;', 'sans-source') },
  // une lecture ratée rendue `[]` (« rien lu » vaut « rien »)
  'pas-su-vide': { regle: (s) => remplace(s, "export function colisVcAPoster(d, maintenant = Date.now()) {\n  if (d === undefined) return undefined;\n  if (!d) return null;", "export function colisVcAPoster(d, maintenant = Date.now()) {\n  if (d === undefined) return undefined;\n  if (!d) return [];", 'pas-su-vide') },
  // le bordereau rangé n'arrive pas dans Colis
  'bordereau-colis': { regle: (s) => remplace(s, "bordereau: v.bordereau && typeof v.bordereau === 'object' && typeof v.bordereau.id === 'string' ? v.bordereau : null,", 'bordereau: null,', 'bordereau-colis') },
  // l'extension : le PDF lu n'est pas rangé (`vc_label_`)
  'bordereau-ext': { ext: (s) => remplace(s, "if (ok === true) bord = { id: 'vc_label_' + pid, at: new Date().toISOString() };", 'bord = null;', 'bordereau-ext') },
  // l'extension : l'action lue n'est pas gardée
  'action-ext': { ext: (s) => remplace(s, "(motActionVc(x.actionVc) ? { actionVc: motActionVc(x.actionVc) } : {})", '{}', 'action-ext') },
  // l'extension : une lecture ratée de la base écrit quand même (elle effacerait les ventes non relues)
  'lecture-ko-ecrit': { ext: (s) => remplace(s, "  const rows = await sbGet('app_data?id=eq.vc_ventes&select=data');\n  if (rows === null) return false;\n  const cur = (rows && rows[0] && rows[0].data) || {};\n  const now = new Date().toISOString();", "  const rows = await sbGet('app_data?id=eq.vc_ventes&select=data');\n  const cur = (rows && rows[0] && rows[0].data) || {};\n  const now = new Date().toISOString();", 'lecture-ko-ecrit') },
  // l'extension : une vente absente de la liste ACTION_NEEDED relue est déduite « plus à envoyer »
  'absence-deduite': { ext: (s) => remplace(s, "  if (source === 'a-expedier' && entier) for (const [id, v] of Object.entries(ventes))", "  if (entier) for (const [id, v] of Object.entries(ventes)) if (source === 'ventes' && v.etat === 'ACTION_NEEDED' && !dansListe.has(id)) ventes[id] = { ...v, etat: 'IN_PROGRESS' };\n  if (source === 'a-expedier' && entier) for (const [id, v] of Object.entries(ventes))", 'absence-deduite') },
};
if (args.includes('--mutations')) {
  let t = 0;
  for (const nom of Object.keys(MUTATIONS)) { const r = spawnSync(process.execPath, [__filename, '--mutation=' + nom, ...(iR >= 0 ? ['--racine', RACINE] : [])], { encoding: 'utf8' }); if (r.status !== 0) t++; console.log((r.status !== 0 ? '✅ tuée    ' : '❌ SURVIT  ') + nom); }
  const n = Object.keys(MUTATIONS).length; console.log(`\n${t === n ? '✅' : '❌'} mutations : ${t}/${n} tuées`); process.exit(t === n ? 0 : 1);
}
const M = MUTATION ? MUTATIONS[MUTATION] : {};
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-vc-action-'));
const charger = async (rel, nom, tr, remplacer = {}) => {
  const src = path.join(RACINE, rel);
  let s = fs.readFileSync(src, 'utf8'); if (tr) s = tr(s);
  s = s.replace(/from ['"](\.\.?\/[^'"]+)['"]/g, (_, f) => { const abs = path.join(path.dirname(src), f); return `from '${remplacer[abs] || pathToFileURL(abs).href}'`; });
  const f = path.join(tmp, nom + '.mjs'); fs.writeFileSync(f, s); return import(pathToFileURL(f).href);
};

// ── LA FORME MESURÉE (valeurs inventées) ─────────────────────────────────────
const MAINTENANT = Date.parse('2026-12-11T13:00:00+01:00');
const LECTURES = { ventes: { at: '2026-12-11T12:16:25Z', total: 4, complet: true }, 'a-expedier': { at: '2026-11-28T17:34:02Z', total: null, complet: false } };
const A_ENVOYER = { productId: '80000001', ref: '', etat: 'ACTION_NEEDED', sources: ['ventes'], aExpedier: false, date: '2026-12-07T17:23:22+01:00', dateDe: 'ventes',
  statutVc: 'shipmentInProgress', etapesVc: { sellerSale: 'done', sellerShipment: 'pending', sellerDelivery: 'upcoming', sellerConformity: 'upcoming', sellerPayment: 'upcoming' },
  etapesAt: '2026-12-11T12:16:36Z', transporteur: 'Chronopost', suivi: 'XV000000001FR', limite: '', etiquette: null, compte: '7000001',
  bordereau: { id: 'vc_label_80000001', at: '2026-12-11T12:16:36Z' }, titre: 'Sac inventé', photo: 'https://images.vestiairecollective.com/produit/80000001-1_1.jpg',
  montant: { valeur: 90.5, devise: 'EUR', cle: 'sellerEarning' }, prixVente: { valeur: 110, devise: 'EUR', cle: 'sellerPrice' }, vuAt: '2026-12-11T12:16:30Z', premiereVue: '2026-12-11T12:16:13Z' };
const APRES_ENVOI = { ...A_ENVOYER, productId: '80000002', statutVc: 'conformityInProgress', bordereau: null, etapesVc: { sellerSale: 'done', sellerShipment: 'done', sellerDelivery: 'done', sellerConformity: 'ongoing', sellerPayment: 'upcoming' } };
const PDF = Buffer.from('%PDF-1.4\n' + 'x'.repeat(200) + '\n%%EOF\n');

(async () => {
  const regle = await essaie('api/_lib/vestiaire-regle.js chargé', () => charger('api/_lib/vestiaire-regle.js', 'regle', M.regle));
  if (!regle) { console.log(`\n❌ ${ko} rouge(s)`); process.exit(1); }
  const absRegle = path.join(RACINE, 'api/_lib/vestiaire-regle.js');
  const urlRegle = pathToFileURL(path.join(tmp, 'regle.mjs')).href;
  const sc = await essaie('api/_lib/statut-commande.js chargé', () => charger('api/_lib/statut-commande.js', 'statut', null, { [absRegle]: urlRegle }));
  const aExp = (v, l = LECTURES) => regle.aExpedierVc(v, l);

  await essaie('R', () => {
    dit(aExp(A_ENVOYER) === true, 'R1 la forme mesurée (ACTION_NEEDED lu sur « Mes ventes », envoi « pending ») : À ENVOYER');
    dit(aExp(A_ENVOYER, null) === true, 'R2 même sans les lectures (widget, rappels : `ventes` seules)');
    dit(aExp(APRES_ENVOI) === false, 'R3 ACTION_NEEDED mais la frise prouve l’envoi (une AUTRE action) : pas à envoyer');
    dit(aExp({ ...A_ENVOYER, sources: [] }) === false && aExp({ ...A_ENVOYER, sources: ['email'] }) === false, 'R4 le mot sans liste de Vestiaire (frise seule) ne conclut rien');
    dit(aExp({ ...A_ENVOYER, etat: 'IN_PROGRESS' }) === false && aExp({ ...A_ENVOYER, etat: 'CANCELLED' }) === false, 'R5 relue IN_PROGRESS ou CANCELLED : plus à envoyer');
    dit(regle.vcVenteAnnulee({ ...A_ENVOYER, etat: 'CANCELLED' }) === true && regle.vcVenteAnnulee(A_ENVOYER) === false, 'R6 annulée seulement quand Vestiaire le dit');
    const d = { ventes: { 80000001: A_ENVOYER, 80000002: APRES_ENVOI }, lectures: LECTURES, liens: {}, auto: { 80000001: { numero: '12' } } };
    const colis = regle.colisVcAPoster(d, MAINTENANT) || [];
    const c = colis.find((x) => x.id === '80000001');
    dit(!!c && colis.length === 1, 'R7 Colis / Ma journée / widget (`colisVcAPoster`) : la vente à envoyer, pas celle déjà partie', JSON.stringify(colis.map((x) => x.id)));
    dit(!!c && c.bordereau && c.bordereau.id === 'vc_label_80000001', 'R8 Colis porte le bordereau RANGÉ (imprimable, « Imprimer N bordereaux »)', JSON.stringify(c && c.bordereau));
    dit(!!c && c.num === '12' && c.photo && c.prixVente && c.prixVente.valeur === 110, 'R9 et son N° (identité : productId), sa photo, son prix de vente lu', JSON.stringify(c && { n: c.num, p: !!c.photo, pv: c.prixVente }));
    dit(regle.resumeColisVc(colis).total === 1, 'R10 le résumé du widget et des rappels : 1 colis');
    dit(regle.colisVcAPoster(null) === null && regle.colisVcAPoster(undefined) === undefined && regle.ventesVcDe(null) === null, 'R11 lecture ratée ⇒ `null` (pas su), en cours ⇒ `undefined` — jamais `[]`');
    const f = regle.venteVcFraiche(A_ENVOYER, LECTURES);
    dit(f.aExpedier === true && f.aExpedierLu === false, 'R12 `venteVcFraiche` : à envoyer par la règle, le drapeau rangé (faux) gardé à part');
    const email = { productId: '80000003', aExpedier: true, sources: ['email'], etat: '', limite: '2026-12-15T23:59:59+01:00' };
    dit(aExp(email) === true && (regle.colisVcAPoster({ ventes: { 80000003: email }, lectures: LECTURES }, MAINTENANT) || [])[0].parEmail === true, 'R13 connue par l’e-mail seulement : à envoyer · « reçue par e-mail » (inchangé)');
    dit(typeof regle.gesteVc === 'function' && regle.gesteVc({ actionVc: 'CONFIRM_SALE' }) === 'confirmer' && regle.gesteVc({ actionVc: 'PRINT_SHIPPING_LABEL' }) === 'envoyer' && regle.gesteVc({ actionVc: 'FOO' }) === '' && regle.gesteVc({}) === '',
      'R14 le geste dit par Vestiaire (`action.type`) : confirmer · envoyer · pas dit');
  });
  await essaie('S', () => {
    dit(!!sc && sc.statutVenteVc(A_ENVOYER, { lectures: LECTURES }, MAINTENANT) === 'a_expedier', 'S1 le statut d’une commande (app ET panneau de l’extension) : « a_expedier »');
    dit(!!sc && sc.statutVenteVc(APRES_ENVOI, { lectures: LECTURES }, MAINTENANT) !== 'a_expedier', 'S2 la vente déjà partie : pas « a_expedier »');
    const { bloc, RE_BLOC } = require(path.join(RACINE, 'scripts', '_statut-commande-bloc.cjs'));
    const bg = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension/background.js'), 'utf8');
    const m = bg.match(RE_BLOC);
    dit(!!m && m[0] === bloc(RACINE) && /attendEnvoiLuVc/.test(m[0]), 'S3 le bloc <statut-commande-regle> de background.js est la copie exacte (avec `attendEnvoiLuVc`)');
  });
  await essaie('G', async () => {
    let bg = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension/background.js'), 'utf8');
    if (M.ext) bg = M.ext(bg);
    const fBg = path.join(tmp, 'background.js'); fs.writeFileSync(fBg, bg);
    const { faireFond } = require(path.join(__dirname, '_fond-vm.cjs'));
    let ko522 = false;
    const f = faireFond({ src: fBg, lignes: {}, lectureKO: (u) => ko522 && /vc_ventes/.test(u) });
    if (typeof f.ctx.rangerVcVentes !== 'function') { dit(false, 'G0 `rangerVcVentes` exécutable'); return; }
    const vente = (id, o = {}) => ({ id, productId: id, etat: 'ACTION_NEEDED', actionVc: 'PRINT_SHIPPING_LABEL', date: '2026-12-07 17:23:22', dateCle: 'soldDate', titre: 'Sac banc', montant: { valeur: 90.5, devise: 'EUR', cle: 'sellerEarning' }, ...o });
    const lue = (id) => ((f.lignes.vc_ventes || {}).ventes || {})[id] || {};
    await f.ctx.rangerVcVentes({ source: 'ventes', ventes: [vente('80000011'), vente('80000012')], offset: 0, total: 2, lus: 2, compte: '7000001' });
    let v = lue('80000011');
    dit(v.etat === 'ACTION_NEEDED' && v.aExpedier !== true && (v.sources || []).includes('ventes'), 'G1 « Mes ventes » lue : l’état de Vestiaire rangé, `aExpedier` JAMAIS inventé par l’extension', JSON.stringify({ e: v.etat, a: v.aExpedier, s: v.sources }));
    dit(v.actionVc === 'PRINT_SHIPPING_LABEL', 'G2 l’action que Vestiaire attend (`action.type`) est rangée', String(v.actionVc));
    dit(aExp(v, f.lignes.vc_ventes.lectures) === true, 'G3 bout en bout : l’app la dit À ENVOYER');
    // La liste de l'onglet ACTION_NEEDED relue EN ENTIER sans 80000012 : rien n'est déduit de son absence.
    await f.ctx.rangerVcVentes({ source: 'ventes', ventes: [vente('80000011')], offset: 0, total: 1, lus: 1, compte: '7000001' });
    v = lue('80000012');
    dit(v.etat === 'ACTION_NEEDED' && aExp(v, f.lignes.vc_ventes.lectures) === true, 'G4 absente d’une liste relue : rien n’est déduit (toujours à envoyer, pas « partie »)', JSON.stringify({ e: v.etat }));
    // Relue IN_PROGRESS sans action : l'action de l'état d'avant est effacée.
    await f.ctx.rangerVcVentes({ source: 'ventes', ventes: [vente('80000012', { etat: 'IN_PROGRESS', actionVc: '' })], offset: 0, total: null, lus: 1, compte: '7000001' });
    v = lue('80000012');
    dit(v.etat === 'IN_PROGRESS' && !v.actionVc && aExp(v, f.lignes.vc_ventes.lectures) === false, 'G5 relue IN_PROGRESS : plus à envoyer, l’action d’avant effacée', JSON.stringify({ e: v.etat, a: v.actionVc }));
    // La frise rapporte le bordereau : le PDF est lu et rangé, la vente porte `bordereau`.
    const orig = f.ctx.fetch;
    f.ctx.fetch = async (u, o) => (/amazonaws\.com\/.*\.pdf/.test(String(u)) ? { ok: true, status: 200, arrayBuffer: async () => PDF.buffer.slice(PDF.byteOffset, PDF.byteOffset + PDF.length) } : orig(u, o));
    await f.ctx.rangerVcTimeline({ productId: '80000011', transporteur: 'Chronopost', suivi: 'XV000000011FR', statut: 'shipmentInProgress', bordereau: 'https://vc-labels.s3.eu-west-1.amazonaws.com/x/80000011.pdf',
      etapes: { sellerSale: 'done', sellerShipment: 'pending', sellerDelivery: 'upcoming', sellerConformity: 'upcoming', sellerPayment: 'upcoming' } }, '7000001');
    v = lue('80000011');
    const lab = f.lignes.vc_label_80000011;
    dit(!!lab && typeof lab.b64 === 'string' && Buffer.from(lab.b64, 'base64').slice(0, 4).toString() === '%PDF', 'G6 le PDF du bordereau est rangé (`vc_label_{id}`)', lab ? 'taille ' + lab.taille : 'absent');
    dit(v.bordereau && v.bordereau.id === 'vc_label_80000011' && aExp(v, f.lignes.vc_ventes.lectures) === true, 'G7 la vente porte son bordereau et reste à envoyer (envoi « pending »)', JSON.stringify(v.bordereau));
    const c = (regle.colisVcAPoster({ ...f.lignes.vc_ventes, liens: {} }, MAINTENANT) || []).find((x) => x.id === '80000011');
    dit(!!c && !!c.bordereau, 'G8 bout en bout : Colis la montre avec son bordereau imprimable');
    // Une lecture ratée de la base : rien n'est écrit.
    const avant = JSON.stringify(f.lignes.vc_ventes);
    ko522 = true;
    const r = await f.ctx.rangerVcVentes({ source: 'ventes', ventes: [vente('80000099')], offset: 0, total: 1, lus: 1, compte: '7000001' });
    ko522 = false;
    dit(r === false && JSON.stringify(f.lignes.vc_ventes) === avant, 'G9 lecture de la base ratée ⇒ rien n’est écrit (« rien lu » ne vaut pas « rien »)', String(r));
  });
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
