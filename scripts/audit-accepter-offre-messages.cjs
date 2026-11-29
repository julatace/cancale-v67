// ════════════════════════════════════════════════════════════════════════════
//  ACCEPTER UNE OFFRE DEPUIS LES MESSAGES (29 nov. 2026, ext. 5.463.0 `accepteroffre`)
//
//  Julien : « je veux dans les messages pouvoir accepter les offres des acheteurs et pas seulement envoyer un
//  message » ; « c'est à l'extension d'aller appuyer sur accepter, elle doit tout faire ».
//
//  On EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs) et sa fausse page vinted.fr (scripts/_fausse-page-vinted.cjs) :
//  la chaîne entière, d'UN toucher à « fait » —
//    · l'app : la commande « accepter » de la file (`distanceExecuter`, ce que la porte dépose après SA confirmation) ;
//    · le panneau : `offreCarte` (son « Oui ») ;
//  ⇒ le fil RELU (CETTE offre attend), l'onglet de travail ouvert sur /inbox/{conv} (la conversation de l'offre, par son
//  identifiant), le clic sur « Accepter » de la page, la réponse de Vinted, la preuve À L'ÉCRAN (« Offre acceptée »), « fait ».
//
//   A1 accepté et VU accepté ⇒ « fait » (app) / ok (panneau) ; une seule écriture, sur /inbox/{conv}
//   A2 Vinted dit oui mais la conversation ne MONTRE pas l'offre acceptée ⇒ jamais « fait » (incertain), jamais renvoyé
//   A3 l'onglet est sur un AUTRE compte ⇒ rien ne part, dit (attend le bon compte)
//   A4 sous SON plancher ⇒ rien ne part sans SA confirmation du chiffre (le plancher rendu) ; avec ⇒ part, une fois
//   A5 l'offre n'attend plus (acceptée, refusée, expirée) ⇒ aucun bouton côté panneau, et rien ne part sur un vieux toucher
//   A6 double toucher ⇒ une seule action (panneau : deux « Oui » simultanés ; app : la même clé de file)
//   A7 l'acheteur a changé son offre entre son toucher et le geste ⇒ rien ne part
//
//  `BG_SRC=<arbre>/vinted-sync-extension/background.js` : la même preuve sur une autre copie (le code d'avant, une mutation).
//  `--prouve` : chaque mutation de la règle ⇒ au moins un rouge. Tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const SRC = process.env.BG_SRC || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');

let ok = 0, ko = 0;
const dit = (c, l, d) => { if (c) { ok++; if (!process.env.SILENCE) console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? '\n     ' + String(d).slice(0, 600) : '')); } };

const ONGLET = { tab: { id: 7, url: 'https://www.vinted.fr/inbox' } };
const OFFRE = { conv: '301', prix: 40, tx: '900', oid: '901', item: '5001', titre: 'Paire synthétique', pseudo: 'acheteur_banc' };

function monde({ statut = 10, prixFil = OFFRE.prix, mini = null, compte = '111', acceptVue = true, vendueAilleurs = false, repondre = () => ({ status: 200, body: { code: 0 } }) } = {}) {
  let c = compte;
  const fil = (e) => (new RegExp(`^/api/v2/conversations/${OFFRE.conv}$`).test(e.chemin)
    ? { status: 200, body: { conversation: { id: Number(OFFRE.conv), opposite_user: { id: 77 }, transaction: { id: Number(OFFRE.tx), item_id: Number(OFFRE.item) },
      messages: [{ entity_type: 'offer_request_message', entity: { status: statut, offer_request_id: Number(OFFRE.oid), transaction_id: Number(OFFRE.tx), user_id: 77, price: { amount: String(prixFil) } } }] } } }
    : { status: 200, body: {} });
  const f = faireFond({ src: SRC, connecte: '111', lignes: { main: { vinted_annonce_numeros: mini ? { [OFFRE.item]: { numero: '12', min: mini } } : {},
    // la garde anti double-vente publiée par l'app (fraîche, complète) : rien de vendu ailleurs, sauf `vendueAilleurs`
    vinted_offres_garde: { v: 1, at: Date.now(), complet: true, items: vendueAilleurs ? [OFFRE.item] : [] } } },
    vinted: (e) => (e.methode === 'GET' ? fil(e) : repondre(e)) });
  f.ctx.compteConnecte = async () => c;
  f.ctx.offresEnAttente = async () => (statut === 10 ? [Object.assign({}, OFFRE)] : []);
  if (!acceptVue) f.ctx.__vrmPage = { acceptVue: false };
  f.ecritures = () => f.j.vinted.filter((x) => x.methode !== 'GET');
  // L'app : la commande « accepter » telle que la file la joue (après SA confirmation dans la feuille).
  f.app = (args = {}) => f.ctx.distanceExecuter({ site: 'vinted', geste: 'accepter', compte: '111', args: Object.assign({ tx: OFFRE.tx, oid: OFFRE.oid, conv: OFFRE.conv, prix: OFFRE.prix, item: OFFRE.item }, args) }, {});
  // Le panneau : son « Oui » (avis anti double-vente et note déjà vus — jugés ailleurs).
  f.panneau = (extra = {}) => f.envoyer(Object.assign({ from: 'vrm-badge', action: 'offreCarte', quoi: 'accept', tx: OFFRE.tx, oid: OFFRE.oid, confirme: true, avisVu: true, noteVue: true }, extra), ONGLET);
  return f;
}
const accepts = (f) => f.ecritures().filter((x) => /\/offer_requests\/901\/accept$/.test(x.chemin));
const surConv = (f) => (f.j.offresTouchees || []).length > 0 && (f.j.offresTouchees || []).every((x) => x.chemin === '/inbox/' + OFFRE.conv && x.accepter && x.oid === OFFRE.oid);

async function essai(nom, fn) { try { await fn(); } catch (e) { dit(false, nom + ' — exception', e && e.stack); } }

(async () => {
  await essai('A1', async () => {
    const f = monde();
    const i = await f.app();
    dit(i && i.etat === 'fait' && accepts(f).length === 1 && f.ecritures().length === 1 && surConv(f),
      'A1 app : un toucher ⇒ conversation /inbox/301 ouverte dans l’onglet de travail, « Accepter » touché, vu accepté ⇒ « fait », une écriture', JSON.stringify({ i, e: f.ecritures().map((x) => x.chemin), t: f.j.offresTouchees }));
    const g = monde();
    const r = await g.panneau();
    dit(r && r.ok === true && r.vu === true && accepts(g).length === 1 && surConv(g), 'A1b panneau : son « Oui » ⇒ même chaîne, vu accepté', JSON.stringify(r));
  });
  await essai('A2', async () => {
    const f = monde({ acceptVue: false });
    const i = await f.app();
    dit(i && i.etat === 'incertain' && accepts(f).length === 1, 'A2 app : Vinted dit oui mais la conversation ne montre pas l’offre acceptée ⇒ « pas sûr », jamais « fait »', JSON.stringify(i));
    const g = monde({ acceptVue: false });
    const r = await g.panneau();
    const r2 = await g.panneau();
    dit(r && r.ok === false && r.code === 'incertaine' && r2.code === 'incertaine' && accepts(g).length === 1,
      'A2b panneau : pas vu ⇒ « peut-être faite », un second toucher ne renvoie rien', JSON.stringify({ r, r2 }));
  });
  await essai('A3', async () => {
    const f = monde({ compte: '222' });
    const i = await f.app();
    dit(i && i.etat !== 'fait' && f.ecritures().length === 0 && !(f.j.offresTouchees || []).length, 'A3 l’onglet sur un AUTRE compte ⇒ rien ne part (la commande attend ou est refusée, jamais « fait »)', JSON.stringify(i));
    dit(i && i.etat === 'attendre' && /autre|compte|vinted/.test(String(i.code)), 'A3b … et c’est dit : elle attend le bon compte', JSON.stringify(i));
  });
  await essai('A4', async () => {
    const f = monde({ mini: 50 });
    const i = await f.app();
    dit(i && i.etat === 'refuse' && i.code === 'garde-confirmer' && f.ecritures().length === 0 && !(f.j.offresTouchees || []).length,
      'A4 app : 40 € sous SON plancher (50 €) sans sa confirmation du chiffre ⇒ rien ne part, la garde le dit', JSON.stringify(i));
    const i2 = await f.app({ confirmeC: 4000 });
    dit(i2 && i2.etat === 'fait' && accepts(f).length === 1, 'A4b app : SA confirmation de 40,00 € ⇒ l’acceptation part, une fois', JSON.stringify(i2));
    const i3 = await monde({ mini: 50 }).app({ confirmeC: 3900 });
    dit(i3 && i3.etat !== 'fait', 'A4c une confirmation d’un AUTRE chiffre ne vaut pas oui', JSON.stringify(i3));
    const g = monde({ mini: 50 });
    const r = await g.panneau();
    dit(r && r.code === 'garde-confirmer' && r.garde && r.garde.prixC === 4000 && r.garde.plancherC === 5000 && g.ecritures().length === 0,
      'A4d panneau : sous le plancher ⇒ rien ne part, le chiffre et le plancher rendus pour SA confirmation', JSON.stringify(r));
    const r2 = await g.panneau({ gardeConfirmeC: 4000 });
    dit(r2 && r2.ok === true && accepts(g).length === 1, 'A4e panneau : son second « Oui, accepter à 40 € » ⇒ part', JSON.stringify(r2));
  });
  await essai('A5', async () => {
    for (const st of [20, 30, 40]) {
      const f = monde({ statut: st });
      const l = await f.envoyer({ from: 'vrm-badge', action: 'carteListes' }, ONGLET);
      const i = await f.app();
      const r = await f.panneau();
      dit(!((l && l.offres) || []).some((x) => x.oid === OFFRE.oid) && f.ecritures().length === 0 && i && i.etat !== 'fait' && r && r.ok === false,
        `A5 offre au statut ${st} (plus en attente) ⇒ aucun bouton au panneau, rien ne part sur un vieux toucher`, JSON.stringify({ i, r }));
    }
    const d = monde().ctx.derniereOffreEnAttente;
    dit(typeof d === 'function' && d([{ entity_type: 'offer_request_message', entity: { status: 10, status_title: 'Offre expirée', offer_request_id: 1, transaction_id: 2, user_id: 77, price: { amount: '40' } } }], 77) === null,
      'A5b une offre dite « expirée » n’est jamais « en attente »');
  });
  await essai('A6', async () => {
    const g = monde();
    const [x, y] = await Promise.all([g.panneau(), g.panneau()]);
    dit(accepts(g).length === 1 && [x, y].filter((z) => z && z.ok).length === 1, 'A6 panneau : deux « Oui » dans le même instant ⇒ une seule acceptation', JSON.stringify([x, y]));
    const C = monde().ctx.adistCommande, E = monde().ctx.adistEmpreinte;
    const cmd = (at) => { const d = { v: 1, geste: 'accepter', site: 'vinted', compte: '111', args: { tx: OFFRE.tx, oid: OFFRE.oid, conv: OFFRE.conv, prix: 40 }, pour: '0f0e0d0c-0000-4000-8000-000000000001', demandeLe: at, confirme: true }; d.empreinte = E(d); return C(d); };
    const a = cmd('2026-11-29T10:00:00Z'), b = cmd('2026-11-29T10:00:01Z');
    dit(a && b && !a.refus && a.cle === b.cle && /^vinted:111:accepter:900:901$/.test(a.cle), 'A6b app : deux touchers = la MÊME clé de file (CETTE offre) ⇒ une commande', JSON.stringify({ a, b }));
    const sans = (() => { const d = { v: 1, geste: 'accepter', site: 'vinted', compte: '111', args: { tx: OFFRE.tx, oid: OFFRE.oid }, pour: '0f0e0d0c-0000-4000-8000-000000000001', demandeLe: 'x' }; d.empreinte = E(d); return C(d); })();
    dit(sans && sans.refus === 'confirmation', 'A6c sans SA confirmation, la commande « accepter » est refusée', JSON.stringify(sans));
  });
  await essai('A7', async () => {
    const f = monde({ prixFil: 45 });
    const i = await f.app({ prix: 40 });
    dit(i && i.etat !== 'fait' && f.ecritures().length === 0, 'A7 l’offre a changé (40 € vu, 45 € dans le fil) ⇒ rien ne part', JSON.stringify(i));
  });
  await essai('A8', async () => {
    const f = monde({ vendueAilleurs: true });
    const i = await f.app();
    dit(i && i.etat === 'refuse' && f.ecritures().length === 0, 'A8 la paire est vendue sur un autre site ⇒ refusé, rien ne part (garde anti double-vente)', JSON.stringify(i));
  });
  console.log(`\n${ko ? '❌' : '✅'} audit-accepter-offre-messages : ${ok} verts, ${ko} rouge(s)`);
  if (process.argv.includes('--prouve')) await prouver();
  process.exit(ko ? 1 : 0);
})();

// Chaque mutation réaffaiblit la règle dans une copie : l'audit DOIT devenir rouge.
async function prouver() {
  const bg = fs.readFileSync(path.join(__dirname, '..', 'vinted-sync-extension', 'background.js'), 'utf8');
  const M = [
    ['sans-garde-main', "  if (accepter && main) { const gm = await gardeAcceptationMain(acc, c, d, main); if (gm) return gm; }\n", ''],
    ['panneau-croit-oui', "const etat = r && r.ok === true && (r.pasVu || r.incertain) ? 'incertain' : etatGesteVinted(r);", 'const etat = etatGesteVinted(r);'],
    ['prix-change-ignore', 'if (vuC != null && vuC !== prixC) {', 'if (false) {'],
  ];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'accepter-offre-'));
  let bien = true;
  for (const [nom, de, vers] of M) {
    if (!bg.includes(de)) { console.log('❌ mutation ' + nom + ' : motif introuvable'); bien = false; continue; }
    const p = path.join(tmp, nom + '.js'); fs.writeFileSync(p, bg.replace(de, vers));
    const r = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { BG_SRC: p, SILENCE: '1' }), encoding: 'utf8', timeout: 300000 });
    console.log(`${r.status !== 0 ? '✅' : '❌'} mutation ${nom} ⇒ ${r.status !== 0 ? 'rouge' : 'VERT'}`);
    if (r.status === 0) bien = false;
  }
  if (!bien) process.exit(1);
}
