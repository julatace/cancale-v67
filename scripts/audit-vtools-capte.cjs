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
//   E  (5.700, 18 déc.) AUCUN onglet piloté : ni « Tout lire », ni relecture de fond, ni visite n'ouvrent un onglet ni ne
//      changent une adresse ; le tour PAR OUTIL (la petite tient Kops, la grande lit quand même VTools)
//   F  (5.700) là où il est : badge + carte « Lire V-Tools dans VRM ? » sur l'icône de l'onglet sans droit ; droit donné ⇒
//      le robot posé sans recharger, « Lu dans V-Tools : … » dit sur la page ; aucune navigation pendant la capture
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

  // ── E : (5.700, 18 déc.) AUCUN onglet piloté — et le tour PAR OUTIL ──────────────────────────────────────
  // Julien : « ça prend le contrôle de l'ordi […] faut que ça soit fait avec des requêtes ». Ni « Tout lire », ni la relecture
  // de fond, ni la visite n'ouvrent plus un onglet ni ne changent une adresse : VTools se lit par les réponses que SA page reçoit.
  // Deux tours restent : `kops_lecteur` (Kops : petite ou grande) et `vtools_lecteur` (VTools : la grande seule).
  const tickK = F.ctx.tiersRelectureTick, tickV = F.ctx.tiersRelectureVtTick;
  ok(typeof tickK === 'function' && typeof tickV === 'function', 'E · tiersRelectureTick ou tiersRelectureVtTick absente');
  if (typeof tickK === 'function' && typeof tickV === 'function') {
    F.ctx.chrome.alarms = { create() {}, get: async () => null, clear: async () => true, onAlarm: { addListener() {} } };
    F.ctx.chrome.tabs.query = async () => [];
    F.ctx.chrome.tabs.remove = async () => {};
    const lp = async () => (await F.ctx.chrome.storage.local.get('vrmTiersParcours')).vrmTiersParcours || null;
    const oublierTours = async () => F.ctx.chrome.storage.local.remove(['vrmTiersTour', 'vrmTiersTourVt']);
    const n0 = (F.j.ongletsCrees || []).length, nav0 = (F.j.navigations || []).length;
    const k0 = await tickK(Date.now() + 9 * 3600e3), v0 = await tickV(Date.now() + 9 * 3600e3);
    const l0 = await F.envoyer({ from: 'vrm-badge', action: 'tiersParcours', quoi: 'lancer', code: 't2' }, { id: 'x' });
    const l1 = await F.envoyer({ from: 'vrm-badge', action: 'tiersParcours', quoi: 'lancer' }, { id: 'x' });
    const vi = await F.envoyer({ from: 'vrm-tiers-parcours', action: 'tiersParcours', quoi: 'visite' }, SENDER);
    ok(k0 && k0.rien === 'requetes' && v0 && v0.rien === 'requetes' && l0 && l0.code === 'requetes' && l1 && l1.code === 'requetes' && !(vi && vi.go)
      && (F.j.ongletsCrees || []).length === n0 && (F.j.navigations || []).length === nav0 && !(await lp()),
      'E · un onglet ouvert ou une page pilotée (relecture Kops / VTools, « Tout lire », visite) : ' + JSON.stringify([k0, v0, l0, l1, vi, F.j.ongletsCrees, F.j.navigations]));
    // LA PETITE TIENT `kops_lecteur` (battement frais) : la grande ne lit pas Kops… mais lit VTools.
    F.lignes.kops_lecteur = { v: '5.578.0.1', petiteVue: Date.now(), tenant: { inst: 'feedfacefeedfacefeedface', qui: 'petite', bat: Date.now(), depuis: Date.now() }, point: null, rev: 7 };
    await oublierTours();
    const lisK = await F.ctx.tiersJeLis('t3'), lisV = await F.ctx.tiersJeLis('t2');
    ok(lisK === false && lisV === true && F.lignes.vtools_lecteur && F.lignes.vtools_lecteur.tenant && F.lignes.vtools_lecteur.tenant.qui === 'grande' && F.lignes.kops_lecteur.tenant.qui === 'petite',
      'E · la petite active, la grande ne prend pas le tour de VTools (ou prend celui de Kops) : ' + JSON.stringify([lisK, lisV, F.lignes.vtools_lecteur, F.lignes.kops_lecteur && F.lignes.kops_lecteur.tenant]));
    const avantL = JSON.stringify(F.lignes[LIGNE]);
    const ranV = await F.envoyer({ from: 'vrm-tiers', action: 'achats', achats: [{ cle: 'tx:9300000077', tx: '9300000077', items: ['8300000077'], devise: 'EUR', prixC: 1200, nb: 1 }] }, SENDER);
    ok(ranV && ranV.ok && !ranV.tais && JSON.stringify(F.lignes[LIGNE]) !== avantL && F.lignes[LIGNE].achats['tx:9300000077'], 'E · la petite active, un achat VTools lu n’est pas rangé : ' + JSON.stringify(ranV));
    const ranK = await F.envoyer({ from: 'vrm-tiers', action: 'achats', achats: [{ cle: 'tx:9100000077', tx: '9100000077', items: ['8100000077'], devise: 'EUR', nb: 1 }] }, { id: 'x', tab: { id: 77, url: 'https://kops.gg/purchases' }, frameId: 0, url: 'https://kops.gg/purchases' });
    ok(ranK && ranK.tais === true, 'E · la grande range Kops alors que la petite le lit : ' + JSON.stringify(ranK));
    delete F.lignes.vtools_lecteur; delete F.lignes.kops_lecteur;
    await oublierTours();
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

// ── F : (5.700, 18 déc.) LÀ OÙ IL EST, et le robot dit ce qui est lu — sans navigateur (vm), le VRAI fond ─────────────
// Sur v-tools.com sans le droit : badge « ! » et la carte « Lire V-Tools dans VRM ? » (tiers.html?outil=vtools) comme
// fenêtre de l'icône de CET onglet. Le droit donné : le robot posé sans recharger, puis « Lu dans V-Tools : … » dit sur la page.
async function jugerNavigateur(ext) {
  const ko = [];
  const ok = (c, m) => { if (!c) ko.push(m); };
  {
    const onglets = [{ id: 41, url: 'https://v-tools.com/mes-commandes', status: 'complete' }];
    const F = faireFond({ src: path.join(ext, 'background.js'), permis: () => false, store: { vrmSession: { access_token: 'j', refresh_token: 'r', user_id: OWNER, expires_at: Date.now() + 864e5 } }, onglets });
    const b = [], p = [];
    F.ctx.chrome.scripting.registerContentScripts = async () => {}; F.ctx.chrome.scripting.getRegisteredContentScripts = async () => []; F.ctx.chrome.scripting.unregisterContentScripts = async () => {};
    F.ctx.chrome.notifications = { create: (id, o, cb) => { if (cb) cb(id); }, clear() {}, onClicked: { addListener() {} } };
    F.ctx.chrome.action = Object.assign({}, F.ctx.chrome.action, { setBadgeText: (o) => b.push(o), setPopup: (o) => p.push(o), setTitle() {}, setBadgeBackgroundColor() {} });
    F.ongletMaj(41, { status: 'complete' }, { id: 41, url: 'https://v-tools.com/mes-commandes' }); await attendre(40);
    ok(b.some((x) => x.tabId === 41 && x.text === '!') && p.some((x) => x.tabId === 41 && x.popup === 'tiers.html?outil=vtools'), 'F · sur v-tools.com sans droit, ni badge ni carte « Lire V-Tools dans VRM ? » : ' + JSON.stringify([b, p]));
  }
  const F = await fondAllume(ext);
  const inj = (F.j.fichiers || []).filter((f) => f.tabId === 41);
  ok(inj.some((f) => f.files.join() === 'tiers-forme.js') && inj.some((f) => f.files.includes('vrm-capte.js')), 'F · le droit donné, l’onglet v-tools.com ouvert ne reçoit pas le robot sans recharger : ' + JSON.stringify(F.j.fichiers || []));
  const dits = [];
  const s0 = F.ctx.chrome.tabs.sendMessage;
  F.ctx.chrome.tabs.sendMessage = (id, m, cb) => { if (m && m.action === 'totaux') dits.push({ id, m: JSON.parse(JSON.stringify(m)) }); return s0(id, m, cb); };
  const P = pageOutil(ext);
  for (const u of ['https://api.v-tools.com/api/comptes', 'https://api.v-tools.com/api/commandes?page=1']) await P.win.fetch(u);
  await attendre(40);
  await transmettre(F, P);
  await attendre(40);
  const d = dits.filter((x) => x.id === 41).pop();
  ok(d && d.m.source === 't2' && d.m.totaux && d.m.totaux.achats >= 2 && d.m.totaux.comptes === 2, 'F · « Lu dans V-Tools : … » pas dit au robot de la page : ' + JSON.stringify(dits));
  ok(!(F.j.ongletsCrees || []).length && !(F.j.navigations || []).length, 'F · un onglet ouvert ou une page pilotée pendant la capture');
  ok(F.j.vinted.length === 0, 'F · une requête à Vinted pendant la capture');
  return ko;
}

const MUTATIONS = [
  ['page : « commandes » pas un achat', 'ext', 'tiers-forme.js', 'const RE_CTX_ACHAT = /purchas|achat|bought|commande/i;', 'const RE_CTX_ACHAT = /purchas|achat|bought/i;', false],
  ['fond : ligne de suivi commune à tous les appareils', 'ext', 'background.js', "id: `harvest_${owner}_tiers_suivi_${dev}`", "id: `harvest_${owner}_tiers_suivi`", false],
  ['fond : UN tour partagé par les deux outils', 'ext', 'background.js', "const tiersTourDe = (code) => TIERS_TOURS[code === 't2' ? 't2' : 't3'];", 'const tiersTourDe = (code) => TIERS_TOURS.t3;', false],
  ['requêtes : « Tout lire » VTools ouvre un onglet', 'ext', 'background.js', "  void o; await tiersPilotageArreter(); noterDiag('tiers_pilotage_refuse');\n  return { ok: false, code: 'requetes' };", '  return tiersLancerAvant(o);', false],
  ['requêtes : pas de carte V-Tools sur l’icône', 'ext', 'background.js', "popup: manque ? 'tiers.html?outil=' + (outil === 'vtools' ? 'vtools' : 'kops') : ''", "popup: manque ? 'tiers.html?outil=kops' : ''", true],
  ['requêtes : totaux pas dits sur la page', 'ext', 'background.js', "  try { chrome.tabs.sendMessage(tabId, { from: 'vrm-bilan-fond', action: 'totaux', source: code, totaux }", "  try { void 0; ({ from: 'vrm-bilan-fond', action: 'totaux', source: code, totaux }", true],
  ['app : e-mail relié malgré deux achats', 'src', 'achatsTiersEmails.js', "  const un = (m, v) => { const s = v ? m.get(v) : null; return !s ? '' : s.size === 1 ? [...s][0] : null; };", "  const un = (m, v) => { const s = v ? m.get(v) : null; return !s ? '' : [...s][0]; };", false],
  ['app : e-mail de vente relié', 'src', 'achatsTiersEmails.js', "    if (e.sortant) { ambigus.push({ id: e.id, raison: 'vente' }); continue; }", '', false],
  ['app : e-mail vieux remplace', 'src', 'achatsTiersEmails.js', '    const frais = e.at && e.at > ms(r.vuLe);', '    const frais = true;', false],
  ['app : statut qui recule', 'src', 'achatsTiersEmails.js', 'function avancer(r, rang, phrase) { if (rangStatut(statutTexte(r)) < rang) {', 'function avancer(r, rang, phrase) { if (true) {', false],
  ['app : e-mails pas lus = rien', 'src', 'achatsTiersEmails.js', "  if (!Array.isArray(achats) || !Array.isArray(rembs) || !Array.isArray(tracks)) return null;", '  achats = achats || []; rembs = rembs || []; tracks = tracks || [];', false],
  ['app : VTools pas « via VTools »', 'src', 'kopsCapte.js', "/_achats_tiers_t2$/.test(String(id || '')) ? 'vtools'", "/_achats_tiers_t2$/.test(String(id || '')) ? 'kops'", false],
];

(async () => {
  const ext = path.join(RACINE, 'vinted-sync-extension'), src = path.join(RACINE, 'src');
  const sansNav = process.argv.includes('--sans-navigateur');
  if (!fs.existsSync(path.join(src, 'achatsTiersEmails.js')) || !fs.existsSync(path.join(src, 'outilSuivi.js'))) { console.log('✗ audit-vtools-capte : src/achatsTiersEmails.js ou src/outilSuivi.js absent (ni e-mails reliés, ni suivi de connexion)'); process.exit(1); }
  let ko;
  try { ko = await juger(ext, src, { navigateur: !sansNav }); } catch (e) { ko = ['exception : ' + (e && e.stack || e)]; }
  if (ko.length) { console.log('✗ audit-vtools-capte'); for (const k of ko) console.log('  · ' + k); process.exit(1); }
  console.log('✓ audit-vtools-capte : VTools capté par identité (« commandes », comptes, aucun secret, forme inconnue notée), « via VTools », un achat / un compte entre Kops et VTools, e-mails reliés par identité exacte (deux achats ⇒ rien, vente jamais, plus frais seulement, statut jamais en arrière, pas lus ⇒ pas su), suivi par appareil, un tour PAR OUTIL (la petite tient Kops, la grande lit quand même VTools), AUCUN onglet piloté (lecture par requêtes), reçu « pas la facture de Vinted »' + (sansNav ? '' : ', carte « Lire V-Tools » sur l’icône, robot sans recharger, « Lu dans V-Tools » dit'));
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
