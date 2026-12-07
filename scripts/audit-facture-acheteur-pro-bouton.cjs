#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT — « ENVOYER LA FACTURE » SUR CHAQUE VENTE PRO (30 nov. 2026, lot facture-acheteur-pro-bouton)
// ═════════════════════════════════════════════════════════════════════════════
// Julien (30 nov.) : « J'ai toujours pas le bouton pour les comptes pro pour envoyer la facture. Donc, fais ça bien. »
// Puis, sur sa capture d'Argent → Factures : « c'est atroce, on dirait une liste de courses ».
// Exécute le VRAI code (règles pures + la VRAIE lecture du serveur sur une fausse base de la forme réelle) :
//   P  la preuve de l'acheteur par la TRANSACTION ou la CONVERSATION Vinted quand la liste des ventes ne porte pas la vente
//      (elle n'est plus relue depuis le 23 nov.) : même compte, côté vendeur, transaction payée, MÊME pseudo d'acheteur ;
//      chaque refus dit précisément ce qui manque ; 50 ventes au même titre ⇒ chacune à SON acheteur, jamais une autre ;
//      la liste des ventes, quand elle porte la vente, garde SA règle (l'heure) — la transaction ne la contourne pas ;
//   B  le bouton (`boutonFactureVente`) : toujours là sur une vente Pro ; « Ma facture » incomplète ⇒ le manque NOMMÉ
//      (SIRET, forme, régime de TVA, e-mail), jamais un envoi ; déjà émise ⇒ son état et « Revoir » ;
//   R  « À envoyer » (`resumeAEnvoyer`) : le geste de série ne compte QUE ce qui peut partir ; les refus rangés par raison ;
//   S  le serveur (api/_lib/facture-pro.js `lirePreuveEtCommandes`) relit la transaction et la conversation de CE n°,
//      seulement quand la liste ne la porte pas ; une lecture ratée ⇒ « pas su » (rien d'émis) ; l'envoi automatique
//      (`etatVentePro`) la voit « à envoyer » ;
//   U  le bouton est POSÉ là où Julien le cherche : fiche d'une vente « À envoyer » / « En route », conversation de Messages.
// Aucune donnée réelle : vendeur, acheteurs, pseudos inventés. `--prouve` : chaque mutation doit rendre l'audit ROUGE.
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawnSync } = require('child_process');
const RACINE_DEPOT = path.resolve(__dirname, '..');
const racine = process.env.AUDIT_RACINE || RACINE_DEPOT;
const MUET = !!process.env.AUDIT_RACINE;
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; if (!MUET) console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + String(d).slice(0, 300) : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' (planté)', String((e && e.stack) || e).slice(0, 400)); } };
const sansCommentaires = (s) => s.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
const lire = (p) => sansCommentaires(fs.readFileSync(path.join(racine, p), 'utf8'));

// ── La fausse base (forme réelle : owner/id/data, `meta` remplie comme par la migration 004) ─────────────────────────
const A = '11111111-1111-4111-8111-111111111111';
let base = new Map(); const pannes = new Set(); let requetes = [];
const metaDe = (id, d) => (/^harvest_\d+_txn_/.test(id) && d && d.payload && d.payload.transaction ? { id: d.payload.transaction.id, item_id: d.payload.transaction.item_id, status: d.payload.transaction.status } : {});
const val = (r, chemin) => { let v = chemin.startsWith('meta') ? { meta: metaDe(r.id, r.data) } : { data: r.data }; for (const seg of chemin.split(/->>?/)) v = v == null ? undefined : v[seg]; return v; };
const contient = (a, b) => (Array.isArray(b) ? Array.isArray(a) && b.every((x) => a.some((y) => contient(y, x))) : b && typeof b === 'object' ? a && typeof a === 'object' && Object.entries(b).every(([k, v]) => contient(a[k], v)) : a === b);
const projeter = (r, sel) => Object.fromEntries((sel || 'data').split(',').map((x) => {
  const [al, src] = x.includes(':') ? x.split(':') : [x.split(/->>?/).pop(), x];
  if (src === 'id') return [al, r.id]; if (src === 'data') return [al, r.data];
  const v = val(r, src);
  return [al, v == null ? null : /->>[A-Za-z_0-9]+$/.test(src) && typeof v !== 'string' ? String(v) : v];
}));
global.fetch = async (u) => {
  const url = new URL(u);
  const rep = (code, corps) => ({ ok: code >= 200 && code < 300, status: code, json: async () => corps, text: async () => JSON.stringify(corps), headers: { get: () => null } });
  const q = url.searchParams; const brut = decodeURIComponent(url.search);
  requetes.push(brut);
  if ([...pannes].some((p) => brut.includes(p))) return rep(522, '<html>');
  const owner = (q.get('owner') || '').replace(/^eq\./, '');
  const idq = q.get('id') || '';
  let lignes = [...base.entries()].map(([k, d]) => { const i = k.indexOf('|'); return { owner: k.slice(0, i), id: k.slice(i + 1), data: d }; }).filter((r) => r.owner === owner);
  if (idq.startsWith('eq.')) lignes = lignes.filter((r) => r.id === idq.slice(3));
  else if (idq.startsWith('like.')) { const re = new RegExp('^' + idq.slice(5).replace(/[.]/g, '\\.').replace(/\*|%/g, '.*') + '$'); lignes = lignes.filter((r) => re.test(r.id)); }
  for (const [k, v] of q.entries()) {
    if (['id', 'owner', 'select'].includes(k)) continue;
    const m = /^(eq|cs|in)\.(.*)$/.exec(v); if (!m) throw new Error('filtre inconnu : ' + k + '=' + v);
    lignes = lignes.filter((r) => { const x = val(r, k); return m[1] === 'eq' ? String(x) === m[2] : m[1] === 'in' ? m[2].replace(/^\(|\)$/g, '').split(',').includes(String(x)) : contient(x, JSON.parse(m[2])); });
  }
  return rep(200, lignes.map((r) => projeter(r, q.get('select'))));
};

const MAIL = (tx, o = {}) => ({ transaction: String(tx), receivedAt: '2026-11-28T10:01:00.000Z', prix: '45.00', email: 'camille@exemple.test', nom: 'Camille Exemple', adresse: '12 rue Inventée\n75011 Paris', uid: '42', pseudo: 'camille_ex', designation: 'Nike Air Max 90 taille 42', pro: true, ...o });
const TXN = (tx, o = {}) => ({ transaction_id: String(tx), uid: '42', source: 'transaction', cote: 'seller', acheteur: 'Camille_Ex', statut: 230, prix: '46.25', devise: 'EUR', ...o });
const CFG = { nom: 'Atelier Exemple', forme: 'EI', siret: '', adresse: '1 rue des Essais', codePostal: '75011', ville: 'Paris', tva_regime: 'franchise', prefixe: 'FA', email: 'atelier@exemple.test', envoiPar: 'vrm' };

(async () => {
  process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
  const imp = (p) => import(path.join(racine, p));
  let RA, EA, REG, REGLE;
  await essaie('0', async () => { RA = await imp('src/facturePro/rattachement.js'); EA = await imp('src/facturePro/envoiAcheteur.js'); REG = await imp('src/facturePro/registre.js'); REGLE = await imp('src/facturePro/regle.js'); });
  if (!RA || !EA) { console.log(`❌ ${ko} rouge(s)`); process.exit(1); }
  const luhn = (s) => { let t = 0; for (let i = 0; i < s.length; i++) { let n = +s[s.length - 1 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } t += n; } return t % 10 === 0; };
  const SIREN = (() => { for (let k = 0; k < 10; k++) if (luhn('90012345' + k)) return '90012345' + k; })();
  const SIRET = (() => { for (let k = 0; k < 100000; k++) { const s = SIREN + String(k).padStart(5, '0'); if (luhn(s)) return s; } })();
  const CFG_OK = { ...CFG, siret: SIRET };
  const P = (o) => RA.preuveAcheteur({ adresseLisible: (a) => a, ...o });
  const TX = '7700000001';

  // ══ P : la preuve par la transaction / la conversation ════════════════════════════════════════════════════════
  await essaie('P', async () => {
    const p0 = P({ tx: TX, mails: [MAIL(TX)] });
    dit(!p0.prouve && p0.code === 'vinted' && /transaction/.test(p0.raison) && /conversation/.test(p0.raison) && !/ouvre Vinted/.test(p0.raison),
      'P1 rien de Vinted sur cette vente ⇒ pas prouvée, et la raison dit QUOI manque (liste, transaction, conversation), pas « ouvre Vinted »', p0.raison);
    const p1 = P({ tx: TX, mails: [MAIL(TX)], transactions: [TXN(TX)] });
    dit(p1.prouve && p1.par === 'transaction' && p1.centimes === 4500 && p1.venteLe === '2026-11-28T10:01:00.000Z' && p1.acheteur.email === 'camille@exemple.test' && p1.uid === '42',
      'P2 la TRANSACTION Vinted (même compte, vendeur, payée, même pseudo) prouve l’acheteur ; montant = l’e-mail Pro (pas le prix de l’article)', JSON.stringify(p1));
    const p2 = P({ tx: TX, mails: [MAIL(TX)], transactions: [TXN(TX, { source: 'conversation', prix: null, devise: '' })] });
    dit(p2.prouve && p2.par === 'conversation', 'P3 la CONVERSATION de la transaction suffit aussi', JSON.stringify(p2));
    const p3 = P({ tx: TX, mails: [MAIL(TX)], transactions: [TXN(TX, { acheteur: 'quelqu_un_autre' })] });
    dit(!p3.prouve && p3.code === 'pseudo', 'P4 un AUTRE pseudo d’acheteur chez Vinted ⇒ rien (jamais la facture à la mauvaise personne)', JSON.stringify(p3));
    const p4 = P({ tx: TX, mails: [MAIL(TX)], transactions: [TXN(TX, { cote: 'buyer' })] });
    const p4b = P({ tx: TX, mails: [MAIL(TX)], transactions: [TXN(TX), TXN(TX, { source: 'conversation', cote: 'buyer' })] });
    dit(!p4.prouve && p4.code === 'cote' && !p4b.prouve && p4b.code === 'cote', 'P5 côté ACHETEUR (un achat), ou une lecture qui le dit ⇒ rien', JSON.stringify([p4, p4b]));
    const p5 = P({ tx: TX, mails: [MAIL(TX)], transactions: [TXN(TX, { uid: '99' })] });
    dit(!p5.prouve && p5.code === 'compte', 'P6 la transaction d’un AUTRE compte que l’e-mail ⇒ rien', JSON.stringify(p5));
    const p6a = P({ tx: TX, mails: [MAIL(TX)], transactions: [TXN(TX, { statut: 1 })] });
    const p6b = P({ tx: TX, mails: [MAIL(TX)], transactions: [TXN(TX, { statut: 520 })] });
    dit(!p6a.prouve && p6a.code === 'statut' && !p6b.prouve && p6b.code === 'statut' && /annulée/.test(p6b.raison), 'P7 simple conversation (1) ou transaction annulée (≥ 500) ⇒ rien, dit', `${p6a.raison} | ${p6b.raison}`);
    const p7 = P({ tx: TX, mails: [MAIL(TX)], transactions: [TXN(TX), TXN(TX, { uid: '43' })] });
    dit(!p7.prouve, 'P8 deux comptes portent ce n° ⇒ rien');
    const p8 = P({ tx: TX, mails: [MAIL(TX, { pseudo: '' })], transactions: [TXN(TX)] });
    dit(!p8.prouve && p8.code === 'pseudo', 'P9 l’e-mail ne donne pas le pseudo ⇒ rien à comparer, rien', JSON.stringify(p8));
    // 50 ventes au même titre, au même prix, même compte : chacune à SON acheteur.
    const mails = [], trans = [];
    for (let i = 0; i < 50; i++) { const t = String(7800000000 + i); mails.push(MAIL(t, { email: `a${i}@exemple.test`, nom: `Acheteur ${i}`, pseudo: `ach_${i}` })); trans.push(TXN(t, { acheteur: `ach_${i}` })); }
    const res = mails.map((m) => P({ tx: m.transaction, mails, transactions: trans }));
    dit(res.every((r, i) => r.prouve && r.acheteur.email === `a${i}@exemple.test`), 'P10 50 ventes identiques : chacune prouvée à SON acheteur (identité : le n° de transaction)');
    const croise = P({ tx: '7800000003', mails: [MAIL('7800000003', { pseudo: 'ach_3' })], transactions: [TXN('7800000004', { acheteur: 'ach_3' })] });
    dit(!croise.prouve && croise.code === 'vinted', 'P11 la transaction d’un AUTRE n° (même pseudo) ne prouve jamais celle-ci');
    const cmd = [{ transaction_id: TX, uid: '42', date: '2026-11-28T08:00:00.000Z', price: { amount: '45.00', currency_code: 'EUR' } }];
    const p9 = P({ tx: TX, mails: [MAIL(TX)], commandes: cmd, transactions: [TXN(TX)] });
    dit(!p9.prouve && p9.code === 'heure', 'P12 la liste des ventes porte la vente ⇒ SA règle (l’heure) tient ; la transaction ne la contourne pas', JSON.stringify(p9));
    const L = RA.transactionsLues([{ id: 'harvest_42_txn_' + TX, item: '555', cote: 'seller', acheteur: 'camille_ex', statut: '230', prix: '46.25', devise: 'EUR' }], [{ id: 'harvest_42_conv_9001', tx: TX, item: '555', cote: 'seller', acheteur: 'camille_ex', statut: '230' }, { id: 'harvest_42_conv_9002', tx: 'abc' }]);
    dit(L.length === 2 && L[0].uid === '42' && L[0].transaction_id === TX && L[1].source === 'conversation' && L[1].conv === '9001' && L[0].statut === 230,
      'P13 les lectures rangées : le compte vient de l’IDENTIFIANT de la ligne, la conversation garde son n°, un n° illisible est écarté', JSON.stringify(L));
  });

  // ══ B : le bouton ═══════════════════════════════════════════════════════════════════════════════════════════════
  await essaie('B', async () => {
    const pr = { prouve: true }; const np = { prouve: false, code: 'vinted' };
    dit(EA.boutonFactureVente({ cfg: undefined, preuve: pr }).cle === 'lecture' && EA.boutonFactureVente({ cfg: { ...CFG }, emise: true, preuve: np }).cle === 'emise',
      'B1 fiche en lecture ⇒ rien encore ; facture déjà émise ⇒ son état (« Revoir »), jamais un second envoi proposé');
    const m = EA.boutonFactureVente({ cfg: { ...CFG, forme: '', tva_regime: '', email: '' }, preuve: pr });
    dit(m.cle === 'manque' && ['forme', 'siret', 'tva_regime', 'email'].every((c) => m.champs.includes(c)) && m.champ === m.champs[0],
      'B2 « Ma facture » incomplète ⇒ le bouton dit exactement le manque (forme, SIRET, régime de TVA, e-mail) et ouvre ce champ', JSON.stringify(m));
    dit(!EA.champsManquantsFacture({ ...CFG_OK, email: '', envoiPar: 'boite' }).includes('email') && EA.champsManquantsFacture({ ...CFG_OK, email: '' }).includes('email'),
      'B3 l’e-mail du vendeur n’est demandé que si VRM envoie (il est en copie)');
    dit(EA.boutonFactureVente({ cfg: CFG_OK, preuve: np }).cle === 'pas-prouvee' && EA.boutonFactureVente({ cfg: CFG_OK, preuve: np }).preuve === 'vinted' && EA.boutonFactureVente({ cfg: CFG_OK, preuve: pr }).cle === 'pret',
      'B4 fiche complète : pas prouvée ⇒ la raison (le toucher l’explique) ; prouvée ⇒ prête (la feuille, l’aperçu, SON « Envoyer »)');
    dit(EA.boutonFactureVente({ cfg: null, preuve: pr }).cle === 'pas-su', 'B5 fiche illisible ⇒ « pas su », jamais « prête »');
  });

  // ══ R : « À envoyer » ════════════════════════════════════════════════════════════════════════════════════════════
  await essaie('R', async () => {
    const vingt = Array.from({ length: 20 }, (_, i) => ({ tx: String(7900000000 + i), etat: 'pas-prouvee', code: i < 18 ? 'vinted' : 'pseudo' }));
    const r0 = EA.resumeAEnvoyer(vingt, { champs: [], bloque: null });
    dit(r0.envoyables.length === 0 && r0.groupes.length === 2 && r0.groupes[0].code === 'vinted' && r0.groupes[0].n === 18,
      'R1 20 ventes « pas prouvée » ⇒ AUCUN « Tout envoyer (20) » ; les raisons rangées (18 · Vinted n’a rien transmis, 2 · pseudo)', JSON.stringify(r0));
    const deux = [...vingt, { tx: '7900000100', etat: 'a-envoyer' }, { tx: '7900000101', etat: 'a-envoyer' }, { tx: '7900000102', etat: 'a-annuler' }];
    dit(EA.resumeAEnvoyer(deux, { champs: ['siret'] }).envoyables.length === 0 && EA.resumeAEnvoyer(deux, { champs: [], bloque: { geste: 'x' } }).envoyables.length === 0,
      'R2 fiche incomplète ou envoi impossible ⇒ le geste de série ne promet rien');
    const r2 = EA.resumeAEnvoyer(deux, { champs: [], bloque: null });
    dit(r2.envoyables.length === 2 && r2.envoyables.includes('7900000100') && r2.prets === 2, 'R3 tout est là ⇒ le geste compte les 2 prêtes, rien d’autre', JSON.stringify(r2));
  });

  // ══ S : le serveur ══════════════════════════════════════════════════════════════════════════════════════════════
  await essaie('S', async () => {
    const FP = await imp('api/_lib/facture-pro.js');
    const poser = () => {
      base = new Map();
      base.set(`${A}|email_sale_b${TX}`, { type: 'vente', pro: true, transaction: TX, receivedAt: '2026-11-28T10:01:00.000Z', prix: '45.00', email: 'camille@exemple.test', nomComplet: 'Camille Exemple', adresse: 'rue Inventée, 12, Paris, 75011, FR, France', uid: '42', pseudo: 'camille_ex', designation: 'Nike' });
      base.set(`${A}|harvest_42_txn_${TX}`, { capturedAt: '2026-11-28T10:05:00Z', payload: { transaction: { id: Number(TX), item_id: 555, status: 230, user_side: 'seller', buyer: { login: 'camille_ex' }, offer: { price: { amount: '46.25', currency_code: 'EUR' } } } } });
      base.set(`${A}|harvest_42_orders_sold`, { capturedAt: '2026-11-23T07:13:53Z', payload: { my_orders: [{ transaction_id: 1, date: '2026-11-20T10:00:00Z', price: { amount: '10.0', currency_code: 'EUR' } }] } });
    };
    poser(); requetes = [];
    const r1 = await FP.lirePreuveEtCommandes(A, TX, null);
    dit(r1 && r1.preuve && r1.preuve.prouve && r1.preuve.par === 'transaction' && r1.transactions.length === 1 && requetes.some((q) => /_txn_/.test(q)) && requetes.some((q) => /_conv_/.test(q)),
      'S1 le serveur relit la transaction et la conversation de CE n° quand la liste des ventes ne la porte pas ⇒ prouvé', JSON.stringify(r1 && r1.preuve));
    const it = REG.etatVentePro({ tx: TX, mails: r1.mails, facture: null, avoir: null, commandes: r1.commandes, transactions: r1.transactions, classer: () => 'pending', adresseLisible: REGLE.adresseVintedLisible });
    dit(it.etat === 'a-envoyer' && it.preuve && it.preuve.prouve, 'S2 l’envoi automatique la voit « à envoyer » (la même règle)', JSON.stringify({ etat: it.etat, code: it.code }));
    pannes.add('_txn_'); const r2 = await FP.lirePreuveEtCommandes(A, TX, null); pannes.clear();
    dit(r2 === undefined, 'S3 lecture de la transaction ratée ⇒ pas su (503, rien d’émis), jamais « pas prouvée »');
    poser(); base.get(`${A}|harvest_42_orders_sold`).payload.my_orders.push({ transaction_id: Number(TX), date: '2026-11-28T10:00:00.000Z', price: { amount: '45.00', currency_code: 'EUR' }, status: 'Le paiement a été validé' });
    requetes = [];
    const r3 = await FP.lirePreuveEtCommandes(A, TX, null);
    dit(r3 && r3.preuve.prouve && r3.preuve.ecartS === 60 && !requetes.some((q) => /_txn_|_conv_/.test(q)), 'S4 la liste porte la vente ⇒ règle d’avant, aucune lecture de plus', JSON.stringify(r3 && r3.preuve));
    poser(); base.get(`${A}|harvest_42_txn_${TX}`).payload.transaction.buyer.login = 'autre_personne';
    const r4 = await FP.lirePreuveEtCommandes(A, TX, null);
    dit(r4 && !r4.preuve.prouve && r4.preuve.code === 'pseudo', 'S5 le serveur refuse un autre acheteur chez Vinted (la règle est la même des deux côtés)', JSON.stringify(r4 && r4.preuve));
  });

  // ══ U : le bouton est POSÉ là où il le cherche ══════════════════════════════════════════════════════════════════
  await essaie('U', async () => {
    const V = lire('src/natif/ecrans/Ventes.jsx');
    const det = V.slice(V.indexOf('function DetailVente('), V.indexOf('function VentesBureau('));
    dit(/g && g\.facture \? <div className="vrm-vn-facture"[^>]*>\{g\.facture\(r\)\}<\/div> : null/.test(det), 'U1 la fiche d’une vente « À envoyer » / « En route » pose la facture (`g.facture`)');
    const C = lire('src/ecrans/Comptabilite.jsx');
    dit(/facture: factureDeRang/.test(C) && /const factureDeRang = /.test(C), 'U2 Ventes donne `g.facture` (la cellule de l’app, vente Vinted par SON n°)');
    const conv = C.slice(C.indexOf('const rendreConversation='), C.indexOf('const rendreConversation=') + 12000);
    dit(/data-fil-facture=\{txF\}/.test(conv) && /CelluleFactureVenteC/.test(conv) && /current_user_side!=='seller'/.test(conv), 'U3 la conversation de Messages pose la facture de SA transaction (jamais côté acheteur)');
    const F = lire('src/FacturePro.jsx');
    const cel = F.slice(F.indexOf('export function FactureCellule('), F.indexOf('// ── (17 nov., nouveau design'));
    dit(!/fa\.pasProuveeCourt/.test(cel) && /boutonFactureVente\(/.test(cel), 'U4 la cellule n’affiche plus un « Pas prouvé » muet : toujours le bouton, ce qui manque dessous');
    const fae = F.slice(F.indexOf('export function FacturesAEnvoyer('), F.indexOf('export function ListeFacturesPro('));
    dit(/resumeAEnvoyer\(/.test(fae) && /R\.envoyables\.includes/.test(fae) && !/Tout envoyer \(\$\{prets\.length\}\)/.test(fae), 'U5 « À envoyer » : le geste de série compte les envoyables seulement');
  });

  console.log(ko ? `❌ ${ko} rouge(s), ${ok} vert(s)` : `✅ ${ok} contrôles verts`);
  if (!process.argv.includes('--prouve') || ko) process.exit(ko ? 1 : 0);

  const MUTATIONS = [
    ['src/facturePro/rattachement.js', 'la transaction n’est pas consultée (règle d’avant)', '  if (!vues.size) return preuveParTransaction({ t, mails, transactions, brouillon, adresseLisible });', "  if (!vues.size) return non('vinted', 'la vente n’est pas (encore) lue dans tes ventes Vinted — ouvre Vinted sur ce compte');"],
    ['src/facturePro/rattachement.js', 'pseudo de l’acheteur pas comparé', '  if (vus.size > 1 || !vus.has(pseudo)) return', '  if (false) return'],
    ['src/facturePro/rattachement.js', 'côté acheteur accepté', "  if (lues.some((x) => txt(x.cote) && txt(x.cote) !== 'seller')) return", '  if (false) return'],
    ['src/facturePro/rattachement.js', 'compte pas comparé', "  if (txt(mail.uid) !== uid) return", '  if (false) return'],
    ['src/facturePro/rattachement.js', 'transaction annulée acceptée', 'const ETAT_VENTE = (s) => { const n = Number(s); return Number.isFinite(n) && n >= 200 && n < 500; };', 'const ETAT_VENTE = () => true;'],
    ['src/facturePro/rattachement.js', 'la transaction d’un autre n° acceptée', "  const lues = (Array.isArray(transactions) ? transactions : []).filter((x) => x && txt(x.transaction_id) === t);", '  const lues = (Array.isArray(transactions) ? transactions : []).filter(Boolean);'],
    ['api/_lib/facture-pro.js', 'le serveur ne relit pas la transaction', '  if (!commandes.length && mails.length) {', '  if (false) {'],
    ['api/_lib/facture-pro.js', 'lecture ratée ⇒ « pas prouvée » au lieu de « pas su »', '    if (lt === undefined || lc === undefined) return undefined;', '    if (lt === undefined || lc === undefined) return { preuve: preuveAcheteur({ tx, mails, commandes, brouillon, adresseLisible: adresseVintedLisible }), commandes, mails, transactions: [] };'],
    ['src/facturePro/envoiAcheteur.js', 'e-mail du vendeur pas demandé', "  if (cfg.envoiPar !== 'boite' && !emailValide(cfg.email)) out.push('email');", ''],
    ['src/facturePro/envoiAcheteur.js', '« prête » sans preuve', "  if (!preuve || !preuve.prouve) return { cle: 'pas-prouvee'", "  if (false) return { cle: 'pas-prouvee'"],
    ['src/facturePro/envoiAcheteur.js', '« Tout envoyer » compte les pas prouvées', "  const prets = L.filter((x) => x.etat === 'a-envoyer');", "  const prets = L.filter((x) => x.etat === 'a-envoyer' || x.etat === 'pas-prouvee');"],
    ['src/natif/ecrans/Ventes.jsx', 'pas de facture dans la fiche d’une vente à envoyer', '      {g && g.facture ? <div className="vrm-vn-facture" data-vn-facture={r.cle}>{g.facture(r)}</div> : null}\n', ''],
  ];
  let rates = 0;
  for (const [fichier, nom, avant, apres] of MUTATIONS) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-fapb-'));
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
