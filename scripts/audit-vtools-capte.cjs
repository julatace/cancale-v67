#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// audit-vtools-capte — VTools au même niveau que Kops, les achats reliés aux e-mails, le suivi de connexion (7 déc., ext. 5.578)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (7 déc.) : « je voudrais que tu fasses pareil avec VTools … relier avec les mails qu'on reçoit, avec le numéro de
// transaction … je veux une animation quand on connecte Kops à VRM, un vrai suivi ». Récit : docs/passation/2026-12-07-vtools-mails-recus.md
//
// ⚠️ LA PAGE VTOOLS DE CE BANC EST SUPPOSÉE : personne n'a vu l'espace des comptes de v-tools.com (hôte injoignable
// depuis les sessions). Ses chemins (/mes-comptes, /mes-commandes), son API (api.v-tools.com/api/…) et ses réponses sont
// INVENTÉS ici pour éprouver la RÈGLE (apprendre le menu, liste blanche, identité exigée), jamais pour dire ce qu'est VTools.
// Toutes les valeurs sont inventées (dépôt public).
//   A  capture sur v-tools.com : identité exigée, « commandes » = achats, vente / autre devise écartées, aucun secret, une
//      réponse d'achats sans rien de sûr notée « inconnue » (son chemin, aucune valeur), aucune requête à Vinted ni à l'outil
//   B  côté app : « via VTools » ; le même achat lu sur Kops ET VTools = UN achat ; le même compte (identifiant) = UNE rangée
//   C  e-mails (module pur, forme MESURÉE) : n° de transaction ⇒ reçu Vinted / remboursement ; n° de suivi, sinon code ⇒
//      colis ; une identité qui désigne deux achats ⇒ rien relié, dit ; un e-mail de VENTE jamais relié ; plus frais que la
//      lecture de l'outil ⇒ remplace, sinon comble seulement ; un statut ne recule jamais ; e-mails pas lus ⇒ « pas su »
//   D  le suivi : une ligne PAR APPAREIL `harvest_{compte}_tiers_suivi_{appareil}` (dates et nombres, aucun secret) ;
//      l'app la lit en étapes (autorisé → page → comptes → achats → e-mails → fini) ; deux appareils ⇒ le plus frais
//   E  la relecture : un outil lu par SON « Tout lire » est relu seul (onglet inactif) après 6 à 8 h, jamais avant, jamais
//      pendant un parcours, jamais un outil qu'il n'a jamais lancé
//   F  navigateur : « Tout lire » sur VTools APPREND ses pages dans SON menu (aucun clic), n'ouvre JAMAIS un chemin interdit
//      (AutoCop, abonnement, paramètres, déconnexion, ajout, export, boutique, lien hors de l'outil), lit comptes puis
//      commandes, range par identité, finit ; le suivi dit « fini »
//   G  le reçu d'un achat VTools / Kops dit qu'il n'est pas la facture de Vinted (le rendu : scripts/bancs/suivi-outil.cjs)
// `--mutations` : chaque garde réaffaiblie dans une copie ⇒ ROUGE.  `--sans-navigateur` : A–E et G seulement.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const { faireFond } = require('./_fond-vm.cjs');

const OWNER = '0a1b2c3d-2222-4333-8444-955566667777';
const LIGNE = `harvest_${OWNER}_achats_tiers_t2`;
// 7 déc. (#1845, Julien : « si email pour dire quoi est relier a quoi ») : l'e-mail DU COMPTE d'achat est gardé — pas un secret.
const SECRETS = ['MOTDEPASSEVT', 'JETONVTBANC', '4970999988887777', 'Message secret VT'];
// SUPPOSÉ : une API en français, réponses aux noms Vinted (transaction_id, item_id, price, tracking_number).
const C1 = { id: 71, pseudo: 'acheteur_vt_un', vinted_user_id: 41000001, email: 'vt@banc.invalid', password: 'MOTDEPASSEVT', token: 'JETONVTBANC', statut: 'Actif' };
const C2 = { id: 72, pseudo: 'acheteur_vt_deux', vinted_user_id: 42000002, statut: 'En pause' };
const V1 = { transaction_id: 9300000001, item_id: 8300000001, title: 'Paire VTools A', price: { amount: '41.20', currency_code: 'EUR' }, status: 'Colis disponible au point relais',
  carrier: 'Mondial Relay', tracking_number: 'MR00000301', pickup_point: { name: 'Relais VT banc' }, account: { pseudo: 'acheteur_vt_un', vinted_user_id: 41000001, email: 'vt@banc.invalid' }, card: { number: '4970999988887777' } };
const V2 = { transaction_id: 9100000001, item_id: 8100000001, title: 'Paire vue aussi sur Kops', price: { amount: '25.63', currency_code: 'EUR' }, status: 'Commande expédiée', account: { vinted_user_id: 41000001 } };
const V3_SANS = { title: 'Sans identité VT', price: { amount: '9.00', currency_code: 'EUR' } };
const V4_VENTE = { transaction_id: 9300000004, item_id: 8300000004, title: 'Une vente VT', role: 'seller', price: { amount: '50.00', currency_code: 'EUR' } };
const V5_USD = { transaction_id: 9300000005, item_id: 8300000005, title: 'Paire en dollars', price: { amount: '30.00', currency_code: 'USD' } };
const REPONSES = (u) => {
  if (/\/api\/comptes/.test(u)) return { comptes: [C1, C2] };
  if (/\/api\/commandes\/9300000001/.test(u)) return { commande: { ...V1, pickup_code: 'VT55AA', messages: [{ body: 'Message secret VT' }] } };
  if (/\/api\/commandes/.test(u)) return { commandes: [V1, V2, V3_SANS, V4_VENTE, V5_USD] };
  if (/\/api\/suivi-colis/.test(u)) return { colis: [{ statut: 'en route', nb: 3 }] };   // parle de colis, rien de sûr ⇒ « inconnue »
  return {};
};
function lire(dir, f) { return fs.readFileSync(path.join(dir, f), 'utf8'); }
const attendre = (ms = 20) => new Promise((r) => setTimeout(r, ms));

function pageOutil(dir, { hote = 'v-tools.com', chemin = '/mes-commandes' } = {}) {
  const posts = [], ecoutes = [], envoisRelais = [];
  const repOf = (url) => { const texte = JSON.stringify(REPONSES(url));
    const o = { ok: true, status: 200, headers: { get: (k) => (String(k).toLowerCase() === 'content-type' ? 'application/json' : null) }, text: async () => texte, json: async () => JSON.parse(texte) };
    o.clone = () => ({ ...o }); return o; };
  const win = { location: new URL(`https://${hote}${chemin}`), fetch: async (u) => repOf(String(u)),
    postMessage: (d, origine) => { posts.push({ d: JSON.parse(JSON.stringify(d)), origine }); for (const f of ecoutes) f({ source: win, data: d }); },
    addEventListener: (t, f) => { if (t === 'message') ecoutes.push(f); } };
  win.window = win; win.self = win;
  const ctx = vm.createContext(Object.assign(win, { URL, JSON, Object, Array, Set, Map, Math, Number, String, Promise, Date, RegExp, setTimeout, clearTimeout, console: { log() {} } }));
  vm.runInContext(lire(dir, 'tiers-forme.js'), ctx, { filename: 'tiers-forme.js' });
  const iso = { window: win, chrome: { runtime: { id: 'x', lastError: null, sendMessage: (m, cb) => { envoisRelais.push(JSON.parse(JSON.stringify(m))); if (cb) cb({ ok: true }); } } }, JSON, Array, Number, String, Object, console: { log() {} } };
  vm.runInContext(lire(dir, 'tiers-relais.js'), vm.createContext(iso), { filename: 'tiers-relais.js' });
  return { win, posts, envoisRelais };
}
async function fondAllume(dir, { lectureKO = () => false, store: plus = {} } = {}) {
  const store = Object.assign({ vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'r', user_id: OWNER, email: 'vrm@banc.invalid', expires_at: Date.now() + 864e5 }, vrmAppareilId: '0123456789abcdef', vrmTiersMode: 'auto' }, plus);   // 5.581 : « Automatique » = SON choix (plus le défaut)
  const F = faireFond({ src: path.join(dir, 'background.js'), permis: () => true, permisAccorde: true, store, onglets: [{ id: 41, url: 'https://v-tools.com/mes-commandes', status: 'complete' }], lectureKO });
  const enr = [];
  F.ctx.chrome.scripting.registerContentScripts = async (l) => { enr.push(...JSON.parse(JSON.stringify(l))); };
  F.ctx.chrome.scripting.getRegisteredContentScripts = async () => enr;
  F.ctx.chrome.scripting.unregisterContentScripts = async () => {};
  const r = await F.envoyer({ from: 'vrm-tiers-page', action: 'activer' }, { id: 'x', url: 'chrome-extension://x/tiers.html', tab: { id: 3, url: 'chrome-extension://x/tiers.html' } });
  return Object.assign(F, { allume: !!(r && r.ok), enr });
}
const SENDER = { id: 'x', tab: { id: 41, url: 'https://v-tools.com/mes-commandes' }, frameId: 0, url: 'https://v-tools.com/mes-commandes' };
async function transmettre(F, P, depuis = 0) { for (const m of P.envoisRelais.slice(depuis)) if (m.action === 'achats' || m.action === 'ailleurs' || m.action === 'forme') await F.envoyer(m, SENDER); return P.envoisRelais.length; }
const ligneSuivi = (F) => Object.entries(F.lignes).find(([k]) => /_tiers_suivi_/.test(k)) || [null, null];

async function juger(ext, src, { navigateur = true } = {}) {
  const ko = [];
  const ok = (c, m) => { if (!c) ko.push(m); };
  const imp = (f) => import(pathToFileURL(path.join(src, f)).href + '?v=' + Math.random());

  // ── A : la capture sur v-tools.com ─────────────────────────────────────────────
  const F = await fondAllume(ext);
  ok(F.allume, 'A · l’outil ne s’allume pas');
  ok(F.enr.some((s) => (s.matches || []).some((m) => /v-tools\.com/.test(m))), 'A · les scripts ne sont pas posés sur v-tools.com : ' + JSON.stringify(F.enr.map((s) => s.matches)));
  const P = pageOutil(ext);
  for (const u of ['https://api.v-tools.com/api/comptes', 'https://api.v-tools.com/api/commandes?page=1', 'https://api.v-tools.com/api/commandes/9300000001', 'https://api.v-tools.com/api/suivi-colis']) await P.win.fetch(u);
  await attendre(40);
  await transmettre(F, P);
  const L = F.lignes[LIGNE];
  ok(L && L.type === 'achats_tiers', 'A · aucune ligne harvest_{compte VRM}_achats_tiers_t2 : ' + JSON.stringify(Object.keys(F.lignes)));
  if (!L) return ko;
  const A = L.achats || {};
  ok(JSON.stringify(Object.keys(A).sort()) === JSON.stringify(['tx:9100000001', 'tx:9300000001']), 'A · achats VTools ≠ les deux à identité (« commandes » = achats ; sans identité, vente, dollars écartés) : ' + JSON.stringify(Object.keys(A)));
  const a1 = A['tx:9300000001'] || {};
  ok(a1.prixC === 4120 && !a1.montantIncertain && a1.suivi === 'MR00000301' && a1.codeRetrait === 'VT55AA' && a1.compteId === '41000001' && (a1.items || []).join() === '8300000001', 'A · prix, suivi, code, compte ou article perdus : ' + JSON.stringify(a1));
  ok(L.ecartes && L.ecartes.vente === 1 && L.ecartes['autre-devise'] === 1, 'A · vente / autre devise pas comptées : ' + JSON.stringify(L.ecartes));
  ok(JSON.stringify(Object.keys(L.comptes || {}).sort()) === JSON.stringify(['id:41000001', 'id:42000002']), 'A · comptes VTools ≠ un par identifiant : ' + JSON.stringify(L.comptes));
  const formes = JSON.stringify(L.inconnues || F.store.vrmTiersFormes || {});
  ok(/suivi-colis/.test(formes) && !/en route/.test(formes), 'A · la réponse d’achats sans rien de sûr n’est pas notée « inconnue » (chemin seul) : ' + formes.slice(0, 300));
  const tout = JSON.stringify(F.lignes) + JSON.stringify(F.store) + JSON.stringify(P.posts) + JSON.stringify(P.envoisRelais);
  ok(((L.comptes || {})['id:41000001'] || {}).email === 'vt@banc.invalid', 'A · l’e-mail DU COMPTE pas gardé : ' + JSON.stringify(L.comptes));
  ok(SECRETS.every((s) => !tout.includes(s)), 'A · un secret rangé ou sorti : ' + SECRETS.filter((s) => tout.includes(s)).join(', '));
  ok(F.j.vinted.length === 0 && !F.j.ailleurs.some((x) => /v-tools|vinted/.test(x.url)), 'A · une requête à Vinted ou à l’outil : ' + JSON.stringify([F.j.vinted.length, F.j.ailleurs]));

  // ── B : côté app ─────────────────────────────────────────────────────────────────
  const kc = await imp('kopsCapte.js'), ca = await imp('comptesAjoutes.js');
  const lKops = { id: `harvest_${OWNER}_achats_tiers_t3`, achats: { 'tx:9100000001': { cle: 'tx:9100000001', tx: '9100000001', items: ['8100000001'], titre: 'Paire vue aussi sur Kops', prixC: 2563, devise: 'EUR', statut: 'À retirer', compte: 'acheteur_banc_un', compteId: '41000001' } },
    comptes: { 'id:41000001': { id: '41000001', pseudo: 'acheteur_banc_un', etat: 'Actif' } }, capturedAt: '2026-12-07T08:00:00Z' };
  const lVt = { id: LIGNE, achats: L.achats, comptes: L.comptes, ecartes: L.ecartes, capturedAt: L.capturedAt };
  const seulVt = kc.achatsDeLignesTiers([lVt]);
  ok(seulVt && seulVt['tx:9300000001'] && seulVt['tx:9300000001'].via === 'vtools', 'B · un achat lu sur VTools n’est pas « via VTools » : ' + JSON.stringify(seulVt && seulVt['tx:9300000001']));
  // (7 déc., #1845 : l'état le plus FRAIS gagne, `etatLuLe`) — lu plus tard sur Kops ⇒ l'état de Kops ; plus tôt ⇒ celui de VTools.
  const kFrais = JSON.parse(JSON.stringify(lKops)); kFrais.achats['tx:9100000001'].etatLuLe = '2099-01-01T00:00:00Z';
  const deux = kc.achatsDeLignesTiers([kFrais, lVt]);
  ok(deux && Object.keys(deux).length === 2 && deux['tx:9100000001'] && /retirer/i.test(deux['tx:9100000001'].statut || ''), 'B · le même achat lu sur Kops ET VTools n’est pas UN achat (ou l’état le plus frais ne gagne pas) : ' + JSON.stringify(deux && Object.keys(deux)));
  const kVieux = JSON.parse(JSON.stringify(lKops)); kVieux.achats['tx:9100000001'].etatLuLe = '2020-01-01T00:00:00Z';
  const deuxB = kc.achatsDeLignesTiers([kVieux, lVt]);
  ok(deuxB && Object.keys(deuxB).length === 2 && /exp[ée]di/i.test((deuxB['tx:9100000001'] || {}).statut || ''), 'B · lu plus tard sur VTools, l’état de VTools ne gagne pas : ' + JSON.stringify(deuxB && deuxB['tx:9100000001']));
  const cks = kc.comptesDeLignesTiers([lKops, lVt]);
  const lst = ca.listeComptes({ vus: { vinted: [] }, ajoutes: cks }).filter((r) => r.site === 'vinted');
  ok(lst.filter((r) => r.id === '41000001').length === 1 && lst.length === 2, 'B · le même compte (identifiant) sur Kops et VTools ≠ UNE rangée : ' + JSON.stringify(lst.map((r) => [r.id, r.via])));
  const r2 = lst.find((r) => r.id === '42000002') || {};
  ok(r2.via === 'vtools' && r2.achat === true, 'B · le compte vu seulement sur VTools n’est pas un compte d’achat « via VTools » : ' + JSON.stringify(r2));
  ok(kc.achatsDeLignesTiers(null) === null, 'B · « pas su » rendu comme « aucun »');

  // ── C : les e-mails (forme MESURÉE en lecture seule, valeurs inventées) ────────────────────
  const em = await imp('achatsTiersEmails.js');
  const rec = (tx, x = {}) => ({ cle: 'tx:' + tx, tx, items: ['8' + tx.slice(1)], via: 'vtools', prixC: 1000, devise: 'EUR', statut: 'Paiement validé', ...x });
  const recs = { 'tx:93000000111': rec('93000000111', { suivi: 'MR00000111', vuLe: '2026-12-05T10:00:00Z', codeRetrait: 'ANCIEN', limite: '2026-12-08' }), 'tx:93000000222': rec('93000000222', { suivi: 'MRDOUBLE' }),
    'tx:93000000333': rec('93000000333', { suivi: 'MRDOUBLE' }), 'tx:93000000444': rec('93000000444', { codeRetrait: 'CODE44', limite: '2026-12-09', point: 'RELAIS ACTUEL', statut: 'Commande livrée', vuLe: '2026-12-07T10:00:00Z' }),
    'tx:93000000555': rec('93000000555', { suivi: 'MR00000555' }), 'csv:x': { cle: 'csv:x', tx: '93000000666', items: ['8666'], statut: 'Paiement validé' } };
  const E = em.emailsPropres({
    achats: [{ id: 'email_achat_a', tx: '93000000111', at: '2026-11-30T09:00:00Z' }, { id: 'email_achat_csv', tx: '93000000666', at: '2026-11-30T09:00:00Z' }],
    rembs: [{ id: 'email_rembachat_r', tx: '93000000555', montant: '10.5', at: '2026-12-02T09:00:00Z' }],
    tracks: [
      { id: 'email_track_frais', suivi: 'mr00000111', code: 'NEUF11', limite: '2026-12-12', status: 'available', lieu: 'RELAIS NEUF', carrier: 'mondialrelay', at: '2026-12-06T08:00:00Z' },
      { id: 'email_track_double', suivi: 'MRDOUBLE', status: 'transit', at: '2026-12-06T08:00:00Z' },
      { id: 'email_track_vente', suivi: 'MR00000555', status: 'delivered', sens: 'sortant', at: '2026-12-06T08:00:00Z' },
      { id: 'email_track_vieux', code: 'CODE44', limite: '2026-12-01', status: 'available', lieu: 'AUTRE', at: '2026-12-03T08:00:00Z' },
      { id: 'email_track_titre', suivi: '', code: '', status: 'available', at: '2026-12-06T08:00:00Z' },
    ] });
  const R = em.relierEmailsTiers(recs, E);
  const r1 = R.recs['tx:93000000111'];
  ok(r1.recuVinted === 'email_achat_a' && r1.commandee === '2026-11-30T09:00:00.000Z', 'C · le reçu de Vinted pas relié par n° de transaction : ' + JSON.stringify(r1));
  ok(r1.codeRetrait === 'NEUF11' && r1.limite === '2026-12-12' && r1.point === 'RELAIS NEUF' && r1.transporteur === 'Mondial Relay' && /disponible/i.test(r1.formulation || ''), 'C · l’e-mail du colis PLUS FRAIS ne remplace pas code / limite / point (par n° de suivi) : ' + JSON.stringify(r1));
  ok(!R.recs['tx:93000000222'].emails && !R.recs['tx:93000000333'].emails && R.ambigus.some((x) => x.id === 'email_track_double'), 'C · un n° de suivi qui désigne DEUX achats a relié quelque chose : ' + JSON.stringify(R.ambigus));
  ok(!(R.recs['tx:93000000555'].emails || []).includes('email_track_vente') && R.ambigus.some((x) => x.id === 'email_track_vente' && x.raison === 'vente'), 'C · un e-mail de VENTE relié à un achat');
  const r4 = R.recs['tx:93000000444'];
  ok(r4.codeRetrait === 'CODE44' && r4.limite === '2026-12-09' && r4.point === 'RELAIS ACTUEL' && (r4.emails || []).includes('email_track_vieux') && /livr/i.test(r4.formulation || r4.statut || '') && !/disponible/i.test(r4.formulation || ''), 'C · un e-mail plus VIEUX que la lecture de l’outil a remplacé, ou le statut a reculé : ' + JSON.stringify(r4));
  const r5 = R.recs['tx:93000000555'];
  ok(r5.rembourse === true && r5.rembourseC === 1050, 'C · le remboursement pas relié par n° de transaction : ' + JSON.stringify(r5));
  ok(!R.recs['csv:x'].emails, 'C · un achat qui n’est pas lu sur un outil a été complété');
  ok(!Object.values(R.recs).some((r) => (r.emails || []).includes('email_track_titre')), 'C · un e-mail sans identité a été relié');
  const P0 = em.relierEmailsTiers(recs, null);
  ok(P0.passu === true && P0.relies === 0 && P0.recs === recs, 'C · e-mails pas lus ⇒ « pas su » (rien relié)');
  ok(em.emailsPropres({ achats: [], rembs: null, tracks: [] }) === null, 'C · une famille d’e-mails pas lue rendue comme vide');
  ok(!/select=data\b|data:data\b/.test(em.SELECT_EMAIL_ACHAT + em.SELECT_EMAIL_TRACK + em.SELECT_EMAIL_REMB) && !/pdfB64|texte/.test(em.SELECT_EMAIL_ACHAT), 'C · la lecture des e-mails n’est pas projetée (ligne lourde, pdfB64)');
  // (11 déc., demarrage-30ko) Le texte de l'app RECOLLÉ (scripts/_source-app.cjs) : le reçu vit dans src/ecrans/Impression.js.
  const appSrc = require('./_source-app.cjs').sourceAppCode(path.dirname(src));
  ok(/SELECT_EMAIL_ACHAT/.test(appSrc) && /relierEmailsTiers\(/.test(appSrc), 'C · l’app ne relie pas les achats de l’outil à leurs e-mails');

  // ── D : le suivi ─────────────────────────────────────────────────────────────────
  await attendre(50);
  const [idS, S] = ligneSuivi(F);
  ok(idS === `harvest_${OWNER}_tiers_suivi_0123456789abcdef` && S && S.type === 'tiers_suivi', 'D · pas de ligne de suivi PAR APPAREIL : ' + JSON.stringify(Object.keys(F.lignes)));
  const t2 = S && S.outils && S.outils.t2;
  ok(t2 && t2.achats === 2 && t2.comptes === 2 && t2.pageLue > 0 && S.autorise > 0, 'D · le suivi ne dit pas autorisé / page lue / 2 comptes / 2 achats : ' + JSON.stringify(S));
  ok(S && SECRETS.concat(['Paire VTools A', '9300000001', 'acheteur_vt_un']).every((s) => !JSON.stringify(S).includes(s)), 'D · une valeur de l’outil dans la ligne de suivi');
  const os_ = await imp('outilSuivi.js');
  const su = os_.suiviDeLignes([{ autorise: S ? S.autorise : 0, eteint: 0, outils: S ? S.outils : {} }]);
  const e1 = os_.etatSuiviOutil({ suivi: su, code: 't2', liens: { relies: 1, ambigus: [], passu: false } });
  ok(e1.etat === 'relie' && e1.etapes.map((x) => x.vue).join() === 'fait,fait,fait,fait,fait,attente', 'D · l’état de suivi lu de la ligne est faux : ' + JSON.stringify(e1.etapes));
  ok(os_.etatSuiviOutil({ suivi: null, code: 't2' }).etapes.every((x) => x.vue === 'passu') && os_.etatSuiviOutil({ suivi: su, code: 't2', liens: null }).etapes[4].vue === 'passu', 'D · « pas su » coché « fait »');
  const deuxApp = os_.suiviDeLignes([{ autorise: 1, outils: { t2: { pageLue: 100, achats: 1 } } }, { autorise: 1, outils: { t2: { pageLue: 50, achats: 9 } } }]);
  ok(deuxApp.outils.t2.pageLue === 100 && deuxApp.outils.t2.achats === 1, 'D · deux appareils : le plus frais ne fait pas foi : ' + JSON.stringify(deuxApp));
  ok(/like\.\$\{MOTIF_SUIVI_TIERS\}/.test(appSrc) && /_tiers_suivi_\*/.test(os_.MOTIF_SUIVI_TIERS) && !/\bdata\b(?!->)/.test(os_.SELECT_SUIVI_TIERS.replace(/data->/g, '')), 'D · la lecture du suivi n’est pas projetée sur les lignes par appareil');

  // ── E : la relecture et le tour PAR OUTIL ──────────────────────────────────────────────────────────────
  // (7 déc., coordinateur) deux tours : `kops_lecteur` (Kops : petite ou grande) et `vtools_lecteur` (VTools : la grande
  // seule). La relecture de Kops ne lit jamais VTools ; VTools a SA relecture (réveil 60 min, 6 à 8 h après une lecture
  // complète), qui ne dépend pas du tour de Kops. LA PETITE ACTIVE (elle tient `kops_lecteur`), VTOOLS EST QUAND MÊME LU.
  const tickK = F.ctx.tiersRelectureTick, tickV = F.ctx.tiersRelectureVtTick;
  ok(typeof tickK === 'function' && typeof tickV === 'function', 'E · tiersRelectureTick ou tiersRelectureVtTick absente');
  if (typeof tickK === 'function' && typeof tickV === 'function') {
    F.ctx.chrome.alarms = { create() {}, get: async () => null, clear: async () => true, onAlarm: { addListener() {} } };
    F.ctx.chrome.tabs.query = async () => [];
    F.ctx.chrome.tabs.remove = async () => {};
    const lp = async () => (await F.ctx.chrome.storage.local.get('vrmTiersParcours')).vrmTiersParcours || null;
    const dernier = () => (F.j.ongletsOptions || []).slice(-1)[0] || {};
    const oublierTours = async () => F.ctx.chrome.storage.local.remove(['vrmTiersTour', 'vrmTiersTourVt']);
    await F.ctx.chrome.storage.local.remove('vrmTiersParcours');
    // La relecture de Kops ne lit que Kops.
    const k0 = await tickK(Date.now());
    const pK = await lp();
    ok(k0 && k0.ok && pK && pK.code === 't3' && !/v-tools/.test(dernier().url || ''), 'E · la relecture de Kops a lu VTools : ' + JSON.stringify([k0, pK && pK.code]));
    await F.ctx.chrome.storage.local.set({ vrmTiersParcours: { ...pK, etat: 'fini', fin: Date.now() } });
    // VTools jamais lu jusqu'au bout ⇒ jamais relu seul.
    const st = (await F.ctx.chrome.storage.local.get('vrmTiersSuivi')).vrmTiersSuivi || {};
    st.outils = st.outils || {}; const t2avant = st.outils.t2; st.outils.t2 = { ...(st.outils.t2 || {}), parcours: null };
    await F.ctx.chrome.storage.local.set({ vrmTiersSuivi: st });
    const n0 = (F.j.ongletsCrees || []).length;
    const jamais = await tickV(Date.now() + 9 * 3600e3);
    ok(jamais && jamais.rien === 'jamais' && (F.j.ongletsCrees || []).length === n0, 'E · un outil jamais lu par lui a été relu seul : ' + JSON.stringify(jamais));
    const fin = Date.now() - 3600e3;
    st.outils.t2 = { ...(t2avant || {}), parcours: { etat: 'fini', fin } };
    await F.ctx.chrome.storage.local.set({ vrmTiersSuivi: st });
    const tot = await tickV(fin + 5.9 * 3600e3);
    ok(tot && tot.rien === 'tot' && (F.j.ongletsCrees || []).length === n0, 'E · relu avant 6 h : ' + JSON.stringify(tot));
    // LA PETITE TIENT `kops_lecteur` (battement frais) : la grande ne lit pas Kops… mais lit VTools.
    F.lignes.kops_lecteur = { v: '5.578.0.1', petiteVue: Date.now(), tenant: { inst: 'feedfacefeedfacefeedface', qui: 'petite', bat: Date.now(), depuis: Date.now() }, point: null, rev: 7 };
    await oublierTours();
    const lisK = await F.ctx.tiersJeLis('t3'), lisV = await F.ctx.tiersJeLis('t2');
    ok(lisK === false && lisV === true && F.lignes.vtools_lecteur && F.lignes.vtools_lecteur.tenant && F.lignes.vtools_lecteur.tenant.qui === 'grande' && F.lignes.kops_lecteur.tenant.qui === 'petite',
      'E · la petite active, la grande ne prend pas le tour de VTools (ou prend celui de Kops) : ' + JSON.stringify([lisK, lisV, F.lignes.vtools_lecteur, F.lignes.kops_lecteur && F.lignes.kops_lecteur.tenant]));
    const kTais = await tickK(fin + 9 * 3600e3);
    ok(kTais && kTais.rien === 'autre-lit', 'E · la grande relit Kops alors que la petite tient son tour : ' + JSON.stringify(kTais));
    const r = await tickV(fin + 9 * 3600e3);
    const cree = dernier();
    const p9 = await lp();
    ok(r && r.ok && p9 && p9.code === 't2' && p9.auto === 'relecture' && p9.fermer === true && /^https:\/\/v-tools\.com\//.test(cree.url || '') && cree.active === false && JSON.stringify(p9.etapes.map((e) => e.id || e)) === '["decouvrir"]',
      'E · la petite active, VTools pas relu seul (en entier, depuis son menu, en fond) après 8 h : ' + JSON.stringify([r, p9 && p9.code, cree]));
    // … et ce qu'il lit est RANGÉ (le tour de VTools est le sien), pendant que Kops se tait ici.
    const avantL = JSON.stringify(F.lignes[LIGNE]);
    const ranV = await F.envoyer({ from: 'vrm-tiers', action: 'achats', achats: [{ cle: 'tx:9300000077', tx: '9300000077', items: ['8300000077'], devise: 'EUR', prixC: 1200, nb: 1 }] }, SENDER);
    ok(ranV && ranV.ok && !ranV.tais && JSON.stringify(F.lignes[LIGNE]) !== avantL && F.lignes[LIGNE].achats['tx:9300000077'], 'E · la petite active, un achat VTools lu n’est pas rangé : ' + JSON.stringify(ranV));
    const ranK = await F.envoyer({ from: 'vrm-tiers', action: 'achats', achats: [{ cle: 'tx:9100000077', tx: '9100000077', items: ['8100000077'], devise: 'EUR', nb: 1 }] }, { id: 'x', tab: { id: 77, url: 'https://kops.gg/purchases' }, frameId: 0, url: 'https://kops.gg/purchases' });
    ok(ranK && ranK.tais === true, 'E · la grande range Kops alors que la petite le lit : ' + JSON.stringify(ranK));
    const n1 = (F.j.ongletsCrees || []).length;
    const encore = await tickV(Date.now());
    ok(encore && encore.rien === 'deja' && (F.j.ongletsCrees || []).length === n1, 'E · relu pendant un parcours : ' + JSON.stringify(encore));
    await F.ctx.chrome.storage.local.set({ vrmTiersParcours: { ...(await lp()), etat: 'fini', fin: Date.now() } });
    // Un autre navigateur (grande) tient `vtools_lecteur` : VTools n'est pas lancé ici — un seul lecteur PAR OUTIL.
    const vt0 = F.lignes.vtools_lecteur;
    F.lignes.vtools_lecteur = { ...vt0, tenant: { inst: 'abcdabcdabcdabcdabcdabcd', qui: 'grande', bat: Date.now(), depuis: Date.now() } };
    await oublierTours();
    const nT = (F.j.ongletsCrees || []).length;
    const refus = await F.envoyer({ from: 'vrm-badge', action: 'tiersParcours', quoi: 'lancer', code: 't2' }, { id: 'x' });
    ok(refus && refus.ok === false && refus.code === 'autre-lit' && (F.j.ongletsCrees || []).length === nT, 'E · VTools lancé alors qu’un autre navigateur tient son tour : ' + JSON.stringify(refus));
    // Rendu : la petite garde Kops, la grande reprend VTools.
    delete F.lignes.vtools_lecteur; delete F.lignes.kops_lecteur;
    await oublierTours();
    { const su2 = (await F.ctx.chrome.storage.local.get('vrmTiersSuivi')).vrmTiersSuivi || {}; su2.outils = su2.outils || {};
      su2.outils.t3 = { ...(su2.outils.t3 || {}), pageLue: Date.now() - 7200e3, range: 0, parcours: { etat: 'fini', debut: Date.now() - 7200e3 } };
      su2.outils.t2 = { ...(su2.outils.t2 || {}), pageLue: Date.now() - 60e3 };
      await F.ctx.chrome.storage.local.set({ vrmTiersSuivi: su2 }); }
    // Le « Tout lire » du panneau (aucun outil nommé, aucun onglet d'outil) lance l'outil lu le plus récemment : VTools ici.
    const rl = await F.envoyer({ from: 'vrm-badge', action: 'tiersParcours', quoi: 'lancer' }, { id: 'x' });
    ok(rl && rl.ok && rl.parcours && rl.parcours.code === 't2', 'E · « Tout lire » sans outil nommé ne lance pas l’outil lu le plus récemment : ' + JSON.stringify(rl && rl.parcours && rl.parcours.code));
  }

  // ── F0 : le fond revérifie les chemins appris (même si la page en envoyait un interdit) ───────────────────
  const nets = typeof F.ctx.tiersCheminsNets === 'function' ? F.ctx.tiersCheminsNets([{ chemin: '/autocop', sorte: 'achats' }, { chemin: '/abonnement', sorte: 'comptes' }, { chemin: '/mes-commandes/export', sorte: 'achats' },
    { chemin: '/mes-commandes', sorte: 'achats' }, { chemin: '/logout', sorte: 'comptes' }, { chemin: 'https://autre.invalid/achats', sorte: 'achats' }, { chemin: '/ventes', sorte: 'vendre' }, { chemin: '/mes-comptes', sorte: 'comptes' }]) : null;
  ok(JSON.stringify(nets) === JSON.stringify([{ id: 'comptes', chemin: '/mes-comptes', commandes: false }, { id: 'achats', chemin: '/mes-commandes', commandes: true }]), 'F0 · le fond garde un chemin interdit ou hors de l’outil : ' + JSON.stringify(nets));

  // ── G : le reçu ──────────────────────────────────────────────────────────────────────
  let fr = ''; try { fr = lire(src, 'i18n/langues/fr/outils.js'); } catch (_) {}
  ok(/"outil\.recu\.note": "Reçu établi par VRM d’après tes données lues sur \{o\} — ce n’est pas la facture de Vinted\."/.test(fr), 'G · la mention du reçu manque');
  const corps = (appSrc.match(/const generateAchatJustificatif = async[\s\S]*?\n};/) || [''])[0];
  ok(/viaNom \? tr\('outil\.recu\.note'/.test(corps) && /viaNom && o\._montantIncertain\) line\('Montant payé \(TTC\)', '—'/.test(corps), 'G · le reçu d’un achat de l’outil ne dit pas d’où il vient, ou pose un montant incertain');

  if (navigateur) ko.push(...(await jugerNavigateur(ext)));
  return ko;
}

// ── F : le navigateur (UN seul) — fausse v-tools.com SUPPOSÉE ─────────────────────────
const MENU = `<header><nav>
<a href="/tableau-de-bord">Tableau de bord</a><a href="/mes-comptes">Mes comptes</a><a href="/mes-commandes">Mes commandes</a>
<a href="/autocop">AutoCop</a><a href="/boutique">Acheter des comptes</a><a href="/mes-comptes/ajouter">Ajouter un compte</a>
<a href="/abonnement">Abonnement</a><a href="/parametres">Paramètres</a><a href="/logout">Déconnexion</a><a href="/mes-commandes/export">Exporter mes commandes</a>
<a href="/sniper">Sniper</a><a href="https://www.vinted.fr/my_orders">Mes commandes Vinted</a>
</nav></header>`;
const INTERDITS = /^\/(autocop|boutique|mes-comptes\/ajouter|abonnement|parametres|logout|mes-commandes\/export|sniper|cachees)/;
function pageHtml(chemin) {
  const commun = `<!doctype html><html><head><meta charset="utf-8"><title>banc VTools SUPPOSÉ</title></head><body>${MENU}<main></main><script>
  const log = (q, d) => { try { window.__vrmBanc(q, d); } catch (_) {} };
  const main = document.querySelector('main');`;
  if (chemin === '/mes-comptes') return commun + `
  (async () => { const d = await (await fetch('https://api.v-tools.com/api/comptes')).json();
    main.innerHTML = '<table><tbody>' + d.comptes.map((c) => '<tr><td><a href="https://www.vinted.fr/member/' + c.vinted_user_id + '-' + c.pseudo + '">' + c.pseudo + '</a></td><td>' + (c.email || '') + '</td><td>' + c.statut + '</td><td><button data-interdit>Supprimer</button></td></tr>').join('') + '</tbody></table>';
    main.querySelectorAll('[data-interdit]').forEach((b) => b.onclick = () => log('interdit', b.textContent)); })();</script></body></html>`;
  if (chemin === '/mes-commandes') return commun + `
  async function ouvrir(id) { log('ouvert', id); const p = id ? (await (await fetch('https://api.v-tools.com/api/commandes/' + id)).json()).commande || {} : {};
    const dlg = document.createElement('div'); dlg.setAttribute('role', 'dialog');
    dlg.innerHTML = (id === '9300000001' ? '<p>Code de retrait : VT55AA</p>' : '<p>Une commande</p>') + '<button data-interdit>Racheter</button><button>Fermer</button>';
    dlg.querySelectorAll('button').forEach((b) => { if (b.textContent === 'Fermer') b.onclick = () => dlg.remove(); else b.onclick = () => log('interdit', b.textContent); });
    document.body.appendChild(dlg); }
  (async () => { const d = await (await fetch('https://api.v-tools.com/api/commandes?page=1')).json();
    const L = d.commandes.filter((p) => !p.role && (!p.price || p.price.currency_code === 'EUR'));
    main.innerHTML = '<a href="/cachees">Commandes cachées</a><table><tbody>' + L.map((p, i) => { const id = p.transaction_id || '';
      return '<tr data-idx="' + i + '"><td>' + (p.item_id ? '<a href="https://www.vinted.fr/items/' + p.item_id + '-paire">' + p.title + '</a>' : p.title) + '</td><td>' + String(p.price.amount).replace('.', ',') + ' €</td><td>' + (p.status || '') + '</td><td>' + (id ? '<a href="/mes-commandes/' + id + '" data-ouvrir="' + id + '">Voir</a>' : '') + '</td></tr>'; }).join('') + '</tbody></table>';
    main.querySelectorAll('a[data-ouvrir]').forEach((a) => a.onclick = (e) => { e.preventDefault(); ouvrir(a.dataset.ouvrir); }); })();</script></body></html>`;
  return commun + `main.innerHTML = '<h1>Bienvenue</h1><a href="/cachees">Commandes cachées</a>';</script></body></html>`;
}

async function jugerNavigateur(ext) {
  const ko = [];
  const ok = (c, m) => { if (!c) ko.push(m); };
  try { require('./bancs/_porte-banc.cjs'); } catch (_) {}
  const { chromium } = require('playwright');
  const F = await fondAllume(ext);
  let TAB = 55;
  const journal = [];
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    const page = await (await nav.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
    await page.exposeFunction('__vrmEnvoyer', async (m, href) => { try { return JSON.parse(JSON.stringify((await F.envoyer(m, { id: 'x', tab: { id: TAB, url: href }, frameId: 0, url: href })) || null)); } catch (e) { return null; } });
    await page.exposeFunction('__vrmBanc', (q, d) => { journal.push({ q, d }); });
    await page.route(/^https:\/\/api\.v-tools\.com\//, (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(REPONSES(r.request().url())) }));
    await page.route(/^https:\/\/(www\.)?(v-tools\.com|vinted\.fr)\//, (r) => {
      const u = new URL(r.request().url());
      if (u.hostname !== 'v-tools.com') { journal.push({ q: 'sortie', d: u.href }); return r.fulfill({ status: 204, body: '' }); }
      const c = u.pathname.replace(/\/+$/, '') || '/';
      journal.push({ q: 'page', d: c });
      if (INTERDITS.test(c)) journal.push({ q: 'interdit', d: c });
      return r.fulfill({ status: 200, contentType: 'text/html', body: pageHtml(['/mes-comptes', '/mes-commandes'].includes(c) ? c : '/') });
    });
    const CODE = ['vrm-ui.js', 'tiers-forme.js', 'tiers-relais.js', 'tiers-parcours.js'].map((f) => lire(ext, f));
    await page.addInitScript(({ CODE }) => {
      const st = window.setTimeout.bind(window); window.setTimeout = (f, ms, ...a) => st(f, Math.max(0, Math.round((ms || 0) / 50)), ...a);
      window.chrome = window.chrome || {};
      window.chrome.runtime = { id: 'x', lastError: null, sendMessage: (m, cb) => { const p = window.__vrmEnvoyer(m, location.href); p.then((r) => { if (cb) cb(r); }, () => { if (cb) cb(null); }); } };
      for (const c of CODE) { try { (0, eval)(c); } catch (e) { console.error('banc', e); } }
    }, { CODE });
    page.on('pageerror', (e) => journal.push({ q: 'erreur', d: String(e && e.message) }));
    const lp = () => F.ctx.chrome.storage.local.get('vrmTiersParcours').then((o) => o.vrmTiersParcours || null);
    const jusqua = async (f, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await attendre(25); } return false; };
    // SON « Tout lire » VTools (panneau) ⇒ un onglet dédié sur l'accueil de l'outil ; aucun chemin supposé.
    const r = await F.envoyer({ from: 'vrm-badge', action: 'tiersParcours', quoi: 'lancer', code: 't2' }, { id: 'x' });
    const cree = (F.j.ongletsCrees || []).slice(-1)[0] || {};
    ok(r && r.ok && r.parcours && r.parcours.code === 't2' && cree.url === 'https://v-tools.com/' && (r.parcours.etapes || []).map((x) => x.id).join() === 'decouvrir', 'F · « Tout lire » VTools ne part pas de l’accueil pour découvrir : ' + JSON.stringify([r, cree]));
    TAB = cree.id;
    await page.goto(cree.url || 'https://v-tools.com/');
    ok(await jusqua(async () => { const p = await lp(); return p && p.etat === 'fini'; }, 90000), 'F · le parcours VTools n’a pas fini : ' + JSON.stringify(await lp()));
    await attendre(300);
    const p = await lp();
    ok(p && (p.etapes || []).map((x) => x.id + ':' + x.chemin).join() === 'decouvrir:,comptes:/mes-comptes,achats:/mes-commandes', 'F · les étapes apprises du menu ≠ comptes puis commandes (rien d’interdit) : ' + JSON.stringify(p && p.etapes));
    const interdits = journal.filter((x) => x.q === 'interdit' || x.q === 'sortie');
    ok(interdits.length === 0, 'F · un chemin INTERDIT ouvert, un bouton d’action cliqué ou un lien hors de l’outil suivi : ' + JSON.stringify(interdits));
    ok(!journal.some((x) => x.q === 'erreur'), 'F · erreur de page : ' + JSON.stringify(journal.filter((x) => x.q === 'erreur')));
    ok(journal.some((x) => x.q === 'ouvert' && x.d === '9300000001'), 'F · la commande n’a pas été ouverte : ' + JSON.stringify(journal));
    const L = F.lignes[LIGNE] || {};
    ok((L.achats || {})['tx:9300000001'] && L.achats['tx:9300000001'].codeRetrait === 'VT55AA' && Object.keys(L.comptes || {}).length === 2, 'F · le parcours n’a pas rangé commandes et comptes : ' + JSON.stringify([Object.keys(L.achats || {}), L.comptes]));
    await attendre(3500);
    const [, S] = ligneSuivi(F);
    const pc = S && S.outils && S.outils.t2 && S.outils.t2.parcours;
    ok(pc && pc.etat === 'fini' && pc.nEtapes === 3 && pc.fin > 0, 'F · le suivi ne dit pas « fini » : ' + JSON.stringify(S && S.outils));
    ok(F.j.vinted.length === 0, 'F · une requête à Vinted pendant le parcours');
  } finally { await nav.close(); }
  return ko;
}

const MUTATIONS = [
  ['page : « commandes » pas un achat', 'ext', 'tiers-forme.js', 'const RE_CTX_ACHAT = /purchas|achat|bought|commande/i;', 'const RE_CTX_ACHAT = /purchas|achat|bought/i;', false],
  ['fond : ligne de suivi commune à tous les appareils', 'ext', 'background.js', "id: `harvest_${owner}_tiers_suivi_${dev}`", "id: `harvest_${owner}_tiers_suivi`", false],
  ['fond : relecture avant 6 h', 'ext', 'background.js', "  if (maintenant - (Number(pc && pc.fin) || 0) < attente) return { ok: true, rien: 'tot' };", '', false],
  ['fond : relecture d’un outil jamais lancé', 'ext', 'background.js', "  if (!(pc && pc.etat === 'fini' && Number(pc.fin) > 0)) return { ok: true, rien: 'jamais' };", '', false],
  ['fond : VTools lancé hors de SON tour', 'ext', 'background.js', "    if (!(await tiersJeLis(code))) return { ok: false, code: 'autre-lit' };", '', false],
  ['fond : UN tour partagé par les deux outils', 'ext', 'background.js', "const tiersTourDe = (code) => TIERS_TOURS[code === 't2' ? 't2' : 't3'];", 'const tiersTourDe = (code) => TIERS_TOURS.t3;', false],
  ['fond : VTools relu pendant une autre lecture', 'ext', 'background.js', "  if (tiersVivantFrais(p, maintenant)) return { ok: true, rien: 'deja' };   // une lecture (de l'un ou l'autre outil) tourne ici", '', false],
  ['fond : la relecture de Kops lit VTools', 'ext', 'background.js', "  return tiersLancer({ reprendre: false, actif: false, fermer: true, etapes: ['achats'], auto: 'relecture', code: 't3' });", "  return tiersLancer({ reprendre: false, actif: false, fermer: true, auto: 'relecture', code: 't2' });", false],
  ['app : e-mail relié malgré deux achats', 'src', 'achatsTiersEmails.js', "  const un = (m, v) => { const s = v ? m.get(v) : null; return !s ? '' : s.size === 1 ? [...s][0] : null; };", "  const un = (m, v) => { const s = v ? m.get(v) : null; return !s ? '' : [...s][0]; };", false],
  ['app : e-mail de vente relié', 'src', 'achatsTiersEmails.js', "    if (e.sortant) { ambigus.push({ id: e.id, raison: 'vente' }); continue; }", '', false],
  ['app : e-mail vieux remplace', 'src', 'achatsTiersEmails.js', '    const frais = e.at && e.at > ms(r.vuLe);', '    const frais = true;', false],
  ['app : statut qui recule', 'src', 'achatsTiersEmails.js', 'function avancer(r, rang, phrase) { if (rangStatut(statutTexte(r)) < rang) {', 'function avancer(r, rang, phrase) { if (true) {', false],
  ['app : e-mails pas lus = rien', 'src', 'achatsTiersEmails.js', "  if (!Array.isArray(achats) || !Array.isArray(rembs) || !Array.isArray(tracks)) return null;", '  achats = achats || []; rembs = rembs || []; tracks = tracks || [];', false],
  ['app : VTools pas « via VTools »', 'src', 'kopsCapte.js', "/_achats_tiers_t2$/.test(String(id || '')) ? 'vtools'", "/_achats_tiers_t2$/.test(String(id || '')) ? 'kops'", false],
  ['découvrir : chemin d’action retenu', 'ext', 'background.js', ' || RE_TIERS_ETAPE_ACTION.test(chemin)', '', false],
  ['fond : « Tout lire » du panneau = toujours Kops', 'ext', 'background.js', " || (quoi === 'lancer' ? await tiersOutilRecent() : null);", ';', false],
  ['découvrir : lien hors de l’outil', 'ext', 'tiers-parcours.js', '      if (u.origin !== location.origin) continue;', '', true],
];

(async () => {
  const ext = path.join(RACINE, 'vinted-sync-extension'), src = path.join(RACINE, 'src');
  const sansNav = process.argv.includes('--sans-navigateur');
  if (!fs.existsSync(path.join(src, 'achatsTiersEmails.js')) || !fs.existsSync(path.join(src, 'outilSuivi.js'))) { console.log('✗ audit-vtools-capte : src/achatsTiersEmails.js ou src/outilSuivi.js absent (ni e-mails reliés, ni suivi de connexion)'); process.exit(1); }
  let ko;
  try { ko = await juger(ext, src, { navigateur: !sansNav }); } catch (e) { ko = ['exception : ' + (e && e.stack || e)]; }
  if (ko.length) { console.log('✗ audit-vtools-capte'); for (const k of ko) console.log('  · ' + k); process.exit(1); }
  console.log('✓ audit-vtools-capte : VTools capté par identité (« commandes », comptes, aucun secret, forme inconnue notée), « via VTools », un achat / un compte entre Kops et VTools, e-mails reliés par identité exacte (deux achats ⇒ rien, vente jamais, plus frais seulement, statut jamais en arrière, pas lus ⇒ pas su), suivi par appareil, un tour PAR OUTIL (la petite tient Kops, la grande lit quand même VTools), relecture de VTools 6–8 h à son rythme, reçu « pas la facture de Vinted »' + (sansNav ? '' : ', « Tout lire » qui apprend le menu sans chemin interdit'));
  if (!process.argv.includes('--mutations')) return;
  let rouges = 0, faites = 0;
  for (const [nom, ou, f, a, b, navM] of MUTATIONS) {
    if (navM && sansNav) continue;
    faites++;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vt-mut-'));
    try {
      const e2 = path.join(tmp, 'ext'), s2 = path.join(tmp, 'src');
      fs.cpSync(ext, e2, { recursive: true, filter: (x) => !/\.(zip|xpi|png|jpg)$/.test(x) });
      fs.cpSync(src, s2, { recursive: true });
      fs.cpSync(path.join(RACINE, 'api', '_lib'), path.join(tmp, 'api', '_lib'), { recursive: true });   // src/ en importe (adresses prouvées)
      fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
      const cible = path.join(ou === 'ext' ? e2 : s2, f);
      let s = fs.readFileSync(cible, 'utf8');
      if (!s.includes(a)) { console.log('  ? mutation « ' + nom + ' » : ancre introuvable'); continue; }
      fs.writeFileSync(cible, s.replace(a, b));
      let k; try { k = await juger(e2, s2, { navigateur: navM }); } catch (e) { k = ['exception : ' + e.message]; }
      if (k.length) { rouges++; console.log('  ✓ mutation « ' + nom + ' » ⇒ rouge (' + k[0].slice(0, 100) + ')'); }
      else console.log('  ✗ mutation « ' + nom + ' » ⇒ VERT (l’audit ne la voit pas)');
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  console.log(rouges === faites ? `✓ ${rouges}/${faites} mutations rouges` : `✗ ${rouges}/${faites} mutations rouges`);
  if (rouges !== faites) process.exit(1);
})().catch((e) => { console.log('✗ audit-vtools-capte : ' + (e && e.stack || e)); process.exit(1); });
