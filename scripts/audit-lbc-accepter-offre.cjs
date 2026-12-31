// ════════════════════════════════════════════════════════════════════════════
//  LEBONCOIN : ACCEPTER / REFUSER UNE OFFRE DEPUIS LES MESSAGES (30 nov. 2026, ext. 5.466.0 `lbcaccepteroffre`)
//        node scripts/audit-lbc-accepter-offre.cjs [--prouve] [--recopie]
//
//  Julien : « fait pareil pour leboncoin » (Vinted 5.463.0 : « c'est à l'extension d'aller appuyer sur accepter, elle doit
//  tout faire »). On EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs) ; l'onglet de travail leboncoin.fr est une FAUSSE
//  PAGE qui répond à `lbcGesteUI` comme lbc-ecrire.js (sa règle — CETTE offre, ce montant, encore en attente, le bouton
//  appris, la page qui envoie, l'écran qui le montre — est exécutée sur le VRAI lbc-ecrire.js dans Chromium par
//  scripts/bancs/lbc-interface.cjs, O1–O7). Chaîne entière, d'UN toucher à « fait » :
//    · l'app : la commande « accepter » / « refuser » de la file (`distanceExecuter`, ce que la porte dépose) ;
//    · le panneau (sur leboncoin.fr) : `lbcOffreCarte` (son « Oui »).
//
//   L1 accepté et VU accepté ⇒ « fait » (app, panneau) ; UN geste, dans l'onglet de travail ouvert sur CETTE conversation
//      (son identifiant dans l'adresse), CETTE offre et son montant ; l'onglet refermé ; l'offre notée acceptée dans le fil
//   L2 la page a envoyé mais l'écran ne MONTRE pas l'offre acceptée ⇒ jamais « fait » (« Pas sûr ») ; rien n'est renvoyé ;
//      la page n'a rien envoyé ⇒ jamais « fait »
//   L3 l'onglet Leboncoin est sur un AUTRE compte ⇒ rien ne part (attend le bon compte) ; l'onglet de travail sur un autre
//      compte ⇒ rien, place rendue
//   L4 sous SON plancher ⇒ rien ne part sans SA confirmation du chiffre exact ; avec ⇒ part, une fois ; un autre chiffre ⇒ non
//   L5 l'offre n'attend plus (acceptée, refusée, expirée, statut inconnu, contre-offre plus récente) ⇒ aucun bouton (la règle
//      `offreLbcEnAttente`), et rien ne part sur un vieux toucher
//   L6 double toucher ⇒ une action (deux « Oui » simultanés ; la même clé de file ; après « fait », « déjà »)
//   L7 l'offre a changé depuis son toucher (en base, puis dans la page) ⇒ rien ne part
//   L8 l'article est vendu ailleurs (liste « à retirer » de l'app) ⇒ refusé ; liste pas sue ⇒ refusé
//   L9 une vérification (captcha / DataDome) ⇒ arrêt, pause, la suivante n'ouvre rien
//   L10 bouton jamais appris de SON geste ⇒ rien (aucun onglet), le geste à faire une fois dit
//   L11 refuser : sans garde du prix, par le bouton appris « refuser »
//   L12 le bloc <offre-lbc-regle> est le MÊME dans l'app, le fond et lbc-ecrire.js
//
//  `BG_SRC=<fichier>` : la même preuve sur une autre copie (le code d'avant, une mutation). `--prouve` : chaque mutation de
//  la règle ⇒ au moins un rouge. Tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const RACINE = path.join(__dirname, '..');
const F_APP = path.join(RACINE, 'src', 'offreLbc.js');
const F_BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const F_ECR = path.join(RACINE, 'vinted-sync-extension', 'lbc-ecrire.js');
const BLOC_RE = /\/\/ <offre-lbc-regle>[^\n]*\n([\s\S]*?)[ \t]*\/\/ <\/offre-lbc-regle>/;

if (process.argv.includes('--recopie')) {
  const app = fs.readFileSync(F_APP, 'utf8');
  const m = BLOC_RE.exec(app);
  if (!m) { console.error('bloc <offre-lbc-regle> introuvable dans src/offreLbc.js'); process.exit(1); }
  for (const [f, ind] of [[F_BG, ''], [F_ECR, '  ']]) {
    const t = fs.readFileSync(f, 'utf8');
    if (!BLOC_RE.test(t)) { console.error('bloc introuvable dans ' + f); process.exit(1); }
    fs.writeFileSync(f, t.replace(BLOC_RE, () => `${ind}// <offre-lbc-regle> — COPIE de src/offreLbc.js (scripts/audit-lbc-accepter-offre.cjs --recopie). Ne pas modifier ici.\n${m[1]}${ind}// </offre-lbc-regle>`));
  }
  console.log('bloc <offre-lbc-regle> recopié dans background.js et lbc-ecrire.js');
  process.exit(0);
}
const { faireFond } = require('./_fond-vm.cjs');
// (31 déc., lancement) Leboncoin / Vestiaire cachés (PLATEFORMES_BIENTOT) : le mécanisme qui reviendra se joue INTERRUPTEUR COUPÉ
// (scripts/_sans-interrupteur.cjs, comme audit-lbcvc-optionnel) ; ce qui est caché aujourd'hui : audit-plateformes-bientot V.
const SRC = require('./_sans-interrupteur.cjs').copieSansInterrupteur(process.env.BG_SRC || F_BG);

let ok = 0, ko = 0;
const dit = (c, l, d) => { if (c) { ok++; if (!process.env.SILENCE) console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? '\n     ' + String(d).slice(0, 700) : '')); } };

const MON = '8442aaaa-0000-4000-8000-000000000001', AUTRE = 'faf3bbbb-0000-4000-8000-000000000002';
const AD = '3290000104', CONV = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d', OID = 'msg-offre-77';
const ONGLET = { tab: { id: 1, url: 'https://www.leboncoin.fr/messages' }, frameId: 0 };
const UI = {
  'offre-accepter': { etapes: [{ sig: { tag: 'button', ce: false, attrs: {}, mot: 'Accepter' }, portee: 'page' }], page: { modele: '/messages/id/{conv}', recherche: '', porte: true } },
  'offre-refuser': { etapes: [{ sig: { tag: 'button', ce: false, attrs: {}, mot: 'Refuser' }, portee: 'page' }], page: { modele: '/messages/id/{conv}', recherche: '', porte: true } },
};
const OFFRE = (o = {}) => Object.assign({ id: OID, at: '2026-11-30T09:00:00Z', deMoi: false, c: 4000, s: 'PENDING' }, o);

function monde({ offres = [OFFRE()], pageOffres = null, compteOnglet = MON, compteTravail = MON, mini = null, aRetirer = [], aRetirerAt = new Date().toISOString(),
  ui = UI, page = {} } = {}) {
  const lignes = {
    main: { vrm_lbc_liens: { [AD]: '12' }, vinted_annonce_numeros: { 5001: Object.assign({ numero: '12' }, mini != null ? { min: mini } : {}) }, vrm_retirer_partout: { v: 1, at: Date.now(), items: [], complet: true } },   // 5.529 : la liste multi-sites, fraîche et complète
    lbc_listings: { items: { [AD]: { id: AD, subject: 'Paire synthétique', account: MON, status: 'active', price: [50] } } },
    lbc_accounts: { accounts: { ['lbc-account:' + MON]: { id: MON, name: 'CompteA' } } },
    ['lbc_fil_' + CONV]: { v: 1, conv: CONV, compte: MON, annonce: AD, messages: [{ id: 'm1', t: 'Bonjour', deMoi: false, at: '2026-11-30T08:59:00Z' }], n: 1, offres },
  };
  if (aRetirer !== null) lignes.lbc_a_retirer = { v: 1, at: aRetirerAt, liste: aRetirer.map((id) => ({ numero: '12', lbcId: id, lu: Date.now() })) };
  const st = { vrmLbcUi: ui, vrmLbcTransport: { 1: { source: 'prive', compte: 'lbc-account:' + compteOnglet, at: Date.now() } } };
  const f = faireFond({ src: SRC, lignes, store: st, onglets: [{ id: 1, url: 'https://www.leboncoin.fr/messages', status: 'complete' }] });
  const T = f.ctx.chrome.tabs, journal = { crees: [], fermes: [], ordres: [], clics: [] };
  let prochain = 100;
  // La fausse page : ce que lbc-ecrire.js ferait (sa règle exécutée en vrai par le banc lbc-interface).
  const P = Object.assign({ envoie: true, statut: 200, ecran: true, bouton: true, captcha: false }, page);
  const offresPage = () => pageOffres || offres;
  T.create = async (o = {}) => { const id = prochain++; journal.crees.push({ id, url: o.url, active: o.active }); f.store.vrmLbcTransport = Object.assign({}, f.store.vrmLbcTransport, { [id]: { source: 'prive', compte: 'lbc-account:' + compteTravail, at: Date.now() } }); return { id, url: o.url }; };
  T.get = async (id) => { if (id === 1) return { id: 1, url: 'https://www.leboncoin.fr/messages' }; const c = journal.crees.find((x) => x.id === id); if (!c || journal.fermes.includes(id)) throw new Error('No tab'); return { id, url: c.url }; };
  T.remove = async (id) => { journal.fermes.push(id); };
  T.sendMessage = async (id, msg) => {
    journal.ordres.push({ id, msg: JSON.parse(JSON.stringify(msg)) });
    if (msg.action === 'lbcEcrirePret') return { ok: true, canal: true };
    if (msg.action !== 'lbcGesteUI') return undefined;
    const url = (journal.crees.find((x) => x.id === id) || {}).url || '';
    if (P.captcha) return { ok: true, statut: 0, erreur: 'verification', defi: true };
    if (msg.compte !== compteTravail) return { ok: true, statut: 0, erreur: 'autre-compte' };
    if (!url.split(/[/?=&]/).includes(msg.conv)) return { ok: true, statut: 0, erreur: 'pas-ouverte' };
    const l = offresPage();
    if (!l.some((o) => o.id === msg.offre)) return { ok: true, statut: 0, erreur: 'offre-absente' };
    const a = f.ctx.offreLbcEnAttente(l);
    if (!a || a.id !== msg.offre) return { ok: true, statut: 0, erreur: 'offre-tranchee' };
    if (a.c !== msg.c) return { ok: true, statut: 0, erreur: 'offre-changee' };
    if (!P.bouton) return { ok: true, statut: 0, erreur: 'etape-introuvable', element: msg.verbe === 'refuser' ? 'Refuser' : 'Accepter', derniere: true };
    journal.clics.push({ conv: msg.conv, offre: msg.offre, verbe: msg.verbe, url });
    if (!P.envoie) return { ok: true, statut: 0, erreur: 'pas-vu', envoye: true, geste: true };
    return { ok: true, statut: P.statut, confirme: P.statut >= 200 && P.statut < 300, geste: true, vu: P.ecran };
  };
  f.ctx.attendreSessionOnglet = async (tabId) => { const c = (f.store.vrmLbcTransport || {})[tabId]; return c && c.source === 'prive' ? c : null; };
  f.ctx.avecDelai = (p, ms, d) => Promise.race([p, new Promise((r) => setTimeout(() => r(d), Math.min(ms, 3000)))]);
  // L'app : la commande de la file (après SA confirmation dans la feuille).
  f.app = (verbe = 'accepter', args = {}) => f.ctx.distanceExecuter({ site: 'leboncoin', geste: verbe, compte: MON, args: Object.assign({ conv: CONV, offre: OID, prix: 40 }, args) }, { confirme: verbe === 'accepter' });
  // Le panneau sur leboncoin.fr : son « Oui ».
  f.panneau = (extra = {}) => f.envoyer(Object.assign({ from: 'vrm-badge', action: 'lbcOffreCarte', conv: CONV, offre: OID, verbe: 'accepter', prix: 40, confirme: true }, extra), ONGLET);
  return Object.assign(f, { journal, gestes: () => journal.ordres.filter((o) => o.msg.action === 'lbcGesteUI') });
}
const fil = (f) => f.lignes['lbc_fil_' + CONV] || {};
async function essai(nom, fn) { try { await fn(); } catch (e) { dit(false, nom + ' — exception', e && e.stack); } }

(async () => {
  await essai('L12', async () => {
    const app = fs.readFileSync(F_APP, 'utf8'), bg = fs.readFileSync(SRC, 'utf8'), ecr = fs.readFileSync(F_ECR, 'utf8');
    const norm = (t) => { const m = BLOC_RE.exec(t); return m ? m[1].split('\n').map((x) => x.trim()).join('\n') : null; };
    dit(norm(app) && norm(app) === norm(bg) && norm(app) === norm(ecr), 'L12 le bloc <offre-lbc-regle> est le MÊME dans src/offreLbc.js, background.js et lbc-ecrire.js');
  });
  await essai('L1', async () => {
    const f = monde();
    const i = await f.app();
    const g = f.gestes();
    dit(i && i.etat === 'fait', 'L1 app : un toucher ⇒ « fait » (la page a envoyé, l’écran le montre)', JSON.stringify(i));
    dit(f.journal.crees.length === 1 && f.journal.crees[0].url === 'https://www.leboncoin.fr/messages/id/' + CONV && f.journal.crees[0].active === false && f.journal.fermes.includes(100),
      'L1 l’onglet de TRAVAIL ouvert sur CETTE conversation (son identifiant dans l’adresse), en arrière-plan, puis refermé', JSON.stringify(f.journal));
    dit(g.length === 1 && g[0].msg.quoi === 'offre' && g[0].msg.conv === CONV && g[0].msg.offre === OID && g[0].msg.verbe === 'accepter' && g[0].msg.c === 4000 && g[0].msg.compte === MON && !('garde' in g[0].msg),
      'L1 UN ordre d’interface : CETTE offre (n° du message), CE montant (centimes), le compte attendu — le billet de la garde ne quitte pas le fond', JSON.stringify(g.map((x) => x.msg)));
    const o = (fil(f).offres || []).find((x) => x.id === OID);
    dit(o && /accept/i.test(o.s) && f.ctx.offreLbcEnAttente(fil(f).offres) === null, 'L1 l’offre est notée acceptée dans le fil : plus aucun bouton', JSON.stringify(fil(f).offres));
    const p = monde();
    const r = await p.panneau();
    dit(r && r.accepte === true && r.etape === 'fait' && r.vu === true && p.journal.clics.length === 1, 'L1b panneau : son « Oui » ⇒ la même chaîne, vue acceptée', JSON.stringify(r));
  });
  await essai('L2', async () => {
    const f = monde({ page: { ecran: false } });
    const i = await f.app();
    dit(i && i.etat === 'incertain' && f.journal.clics.length === 1, 'L2 la page a envoyé mais l’écran ne MONTRE pas l’offre acceptée ⇒ « Pas sûr », jamais « fait »', JSON.stringify(i));
    const i2 = await f.app();
    dit(i2 && i2.etat !== 'fait' && f.gestes().length === 1, 'L2 un second toucher ne renvoie rien (peut-être faite)', JSON.stringify(i2));
    const g = monde({ page: { envoie: false } });
    const r = await g.panneau();
    dit(r && r.etape !== 'fait' && r.pasVu === true, 'L2b la page n’a rien envoyé ⇒ jamais « fait »', JSON.stringify(r));
    const h = monde({ page: { statut: 500 } });
    const r2 = await h.app();
    dit(r2 && r2.etat === 'refuse', 'L2c Leboncoin a répondu 500 ⇒ « pas fait », dit', JSON.stringify(r2));
  });
  await essai('L3', async () => {
    const f = monde({ compteOnglet: AUTRE });
    const i = await f.app();
    dit(i && i.etat === 'attendre' && i.code === 'autre-compte' && !f.journal.crees.length, 'L3 l’onglet Leboncoin est sur un AUTRE compte ⇒ rien ne part, la commande attend le bon compte', JSON.stringify(i));
    const g = monde({ compteTravail: AUTRE });
    const i2 = await g.app();
    dit(i2 && i2.etat !== 'fait' && !g.journal.clics.length && g.journal.fermes.includes(100) && !((g.store.vrmActions || {})['lbc:' + MON] || []).length,
      'L3b l’onglet de travail est connecté sur un autre compte ⇒ aucun geste, place rendue, onglet refermé', JSON.stringify(i2));
    const h = monde({ compteOnglet: AUTRE });
    const r = await h.panneau();
    dit(r && r.accepte === false && r.code === 'autre-compte' && !h.journal.crees.length, 'L3c panneau sur un autre compte que celui de la conversation ⇒ rien', JSON.stringify(r));
  });
  await essai('L4', async () => {
    const f = monde({ mini: 50 });
    const i = await f.app();
    dit(i && i.etat === 'refuse' && i.code === 'garde-confirmer' && !f.journal.crees.length, 'L4 40 € sous SON plancher (50 €) sans SA confirmation du chiffre ⇒ rien ne part (aucun onglet), la garde le dit', JSON.stringify(i));
    const i2 = await f.app('accepter', { confirmeC: 4000 });
    dit(i2 && i2.etat === 'fait' && f.journal.clics.length === 1, 'L4b SA confirmation de 40,00 € ⇒ l’acceptation part, une fois', JSON.stringify(i2));
    const g = monde({ mini: 50 });
    const i3 = await g.app('accepter', { confirmeC: 3900 });
    dit(i3 && i3.etat !== 'fait' && !g.journal.crees.length, 'L4c une confirmation d’un AUTRE chiffre ne vaut pas oui', JSON.stringify(i3));
    const h = monde({ mini: 50 });
    const r = await h.panneau();
    dit(r && r.code === 'garde-confirmer' && r.garde && r.garde.prixC === 4000 && r.garde.plancherC === 5000 && !h.journal.crees.length, 'L4d panneau : le chiffre et le plancher rendus pour SA confirmation', JSON.stringify(r));
    const r2 = await h.panneau({ gardeConfirmeC: 4000 });
    dit(r2 && r2.etape === 'fait', 'L4e panneau : son « Oui, accepter à 40 € » ⇒ part', JSON.stringify(r2));
  });
  await essai('L5', async () => {
    const R = monde().ctx;
    for (const s of ['ACCEPTED', 'DECLINED', 'EXPIRED', 'refusée', 'CANCELLED', 'QUELQUECHOSE']) {
      const f = monde({ offres: [OFFRE({ s })] });
      const i = await f.app();
      dit(R.offreLbcEnAttente(f.lignes['lbc_fil_' + CONV].offres) === null && i && i.etat !== 'fait' && !f.journal.crees.length,
        `L5 offre au statut « ${s} » ⇒ aucun bouton, rien ne part sur un vieux toucher`, JSON.stringify(i));
    }
    const plusTard = monde({ offres: [OFFRE(), { id: 'msg-contre', at: '2026-11-30T09:05:00Z', deMoi: true, c: 4500, s: 'PENDING' }] });
    const i = await plusTard.app();
    dit(i && i.etat !== 'fait' && !plusTard.journal.crees.length, 'L5b une contre-offre plus récente remplace l’offre ⇒ rien ne part', JSON.stringify(i));
    dit(R.offreLbcEnAttente([OFFRE({ deMoi: null })]) === null && R.offreLbcEnAttente([OFFRE({ c: null })]) === null, 'L5c « de qui » pas su, ou montant pas lu ⇒ aucun bouton');
    const p = monde({ offres: [OFFRE({ s: 'EXPIRED' })] });
    const l = await p.envoyer({ from: 'vrm-badge', action: 'offresLbc' }, ONGLET);
    const q = monde();
    const l2 = await q.envoyer({ from: 'vrm-badge', action: 'offresLbc' }, ONGLET);
    dit(l && l.ok && Array.isArray(l.liste) && l.liste.length === 0 && l2 && l2.ok && l2.liste.length === 1 && l2.liste[0].prix === 40 && l2.liste[0].affiche === 50 && l2.liste[0].conv === CONV,
      'L5d panneau : une offre expirée n’est pas listée ; une offre en attente l’est, avec le prix de l’annonce', JSON.stringify({ l, l2 }));
  });
  await essai('L6', async () => {
    const g = monde();
    const [x, y] = await Promise.all([g.panneau(), g.panneau()]);
    dit(g.journal.clics.length === 1 && [x, y].filter((z) => z && z.etape === 'fait').length === 1, 'L6 deux « Oui » dans le même instant ⇒ une seule acceptation', JSON.stringify([x, y]));
    const z = await g.panneau();
    dit(z && z.accepte === false && z.code === 'deja' && g.journal.clics.length === 1, 'L6b après « fait », un nouveau toucher ⇒ « déjà », rien ne repart', JSON.stringify(z));
    const C = g.ctx.adistCommande, E = g.ctx.adistEmpreinte;
    const cmd = (at, extra = {}) => { const d = Object.assign({ v: 1, geste: 'accepter', site: 'leboncoin', compte: MON, args: { conv: CONV, offre: OID, prix: 40 }, pour: '0f0e0d0c-0000-4000-8000-000000000001', demandeLe: at, confirme: true }, extra); d.empreinte = E(d); return C(d); };
    const a = cmd('2026-11-30T10:00:00Z'), b = cmd('2026-11-30T10:00:01Z');
    dit(a && b && !a.refus && a.cle === b.cle && a.cle === `leboncoin:${MON}:accepter:${CONV}:${OID}`, 'L6c app : deux touchers = la MÊME clé de file (CETTE offre) ⇒ une commande', JSON.stringify({ a, b }));
    const sans = cmd('x', { confirme: false });
    dit(sans && sans.refus === 'confirmation', 'L6d sans SA confirmation, la commande « accepter » Leboncoin est refusée', JSON.stringify(sans));
  });
  await essai('L7', async () => {
    const f = monde({ offres: [OFFRE({ c: 4500 })] });
    const i = await f.app('accepter', { prix: 40 });
    dit(i && i.etat !== 'fait' && i.code === 'offre-changee' && !f.journal.crees.length, 'L7 l’offre a changé (40 € vus, 45 € dans le fil) ⇒ rien ne part, aucun onglet', JSON.stringify(i));
    const g = monde({ pageOffres: [OFFRE({ c: 4500 })] });
    const i2 = await g.app();
    dit(i2 && i2.etat !== 'fait' && !g.journal.clics.length && !((g.store.vrmActions || {})['lbc:' + MON] || []).length, 'L7b la page montre une offre changée ⇒ aucun clic, place rendue', JSON.stringify(i2));
  });
  await essai('L8', async () => {
    const f = monde({ aRetirer: [AD] });
    const i = await f.app();
    dit(i && i.etat === 'refuse' && i.code === 'vendue-ailleurs' && !f.journal.crees.length, 'L8 l’article est vendu sur un autre site ⇒ refusé, rien ne part', JSON.stringify(i));
    const g = monde({ aRetirer: null });
    const i2 = await g.app();
    dit(i2 && i2.etat === 'refuse' && !g.journal.crees.length, 'L8b « vendu ailleurs ? » pas su (liste absente) ⇒ refusé, rien ne part', JSON.stringify(i2));
    const h = monde({ aRetirerAt: new Date(Date.now() - 30 * 3600e3).toISOString() });
    const i3 = await h.app();
    dit(i3 && i3.etat === 'refuse' && !h.journal.crees.length, 'L8c liste « à retirer » de plus de 24 h ⇒ pas su ⇒ refusé', JSON.stringify(i3));
  });
  await essai('L9', async () => {
    const f = monde({ page: { captcha: true } });
    const i = await f.app();
    const n = f.journal.crees.length;
    const i2 = await f.app();
    dit(i && i.etat !== 'fait' && !f.journal.clics.length && f.journal.crees.length === n, 'L9 une vérification visible ⇒ arrêt, et la suivante n’ouvre rien', JSON.stringify({ i, i2 }));
  });
  await essai('L10', async () => {
    const f = monde({ ui: {} });
    const i = await f.app();
    dit(i && i.etat === 'refuse' && i.code === 'pas-appris' && /à la main|toi-même/.test(i.raison) && !f.journal.crees.length, 'L10 bouton jamais appris de SON geste ⇒ rien (aucun onglet), le geste à faire une fois est dit', JSON.stringify(i));
  });
  await essai('L11', async () => {
    const f = monde({ mini: 50 });
    const i = await f.app('refuser');
    const g = f.gestes();
    dit(i && i.etat === 'fait' && g.length === 1 && g[0].msg.verbe === 'refuser', 'L11 refuser : par le bouton appris « refuser », sans garde du prix (rien n’est vendu)', JSON.stringify(i));
  });
  console.log(`\n${ko ? '❌' : '✅'} audit-lbc-accepter-offre : ${ok} verts, ${ko} rouge(s)`);
  if (process.argv.includes('--prouve')) await prouver();
  process.exit(ko ? 1 : 0);
})();

async function prouver() {
  const bg = fs.readFileSync(F_BG, 'utf8');
  const M = [
    ['fait-sans-ecran', "statut >= 200 && statut < 300 && g.rep && g.rep.vu === true) {", "statut >= 200 && statut < 300 && g.rep) {"],
    ['offre-changee-ignoree', "    if (att.c !== prixC) return { accepte: false, code: 'offre-changee'", "    if (false) return { accepte: false, code: 'offre-changee'"],
    ['sans-vendue-ailleurs', "      if (va === true) return { accepte: false, code: 'vendue-ailleurs',", "      if (false) return { accepte: false, code: 'vendue-ailleurs',"],
    ['sans-garde-prix', "      if (!gp.ok) return { accepte: false, code: gp.code,", "      if (false) return { accepte: false, code: gp.code,"],
    ['sans-memo', "    if (f0 && f0.etat === 'fait') return", "    if (false) return"],
    ['sans-verrou', "  if (LBC_OFFRE_EN_VOL) return { accepte: false, code: 'en-cours'", "  if (false) return { accepte: false, code: 'en-cours'"],
    ['statut-inconnu-attend', "  return 'inconnu';\n}\n// L'offre du fil", "  return 'attente';\n}\n// L'offre du fil"],
    ['sans-compte', "    if (!o.ok && o.autres && o.autres.length) return { accepte: false, code: 'autre-compte', raison: \"Leboncoin est connecté sur un autre compte que celui de cette conversation dans ce Chrome — connecte-toi sur le bon compte (rien n'est parti)\" };", ''],
  ];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lbc-offre-'));
  let bien = true;
  for (const [nom, de, vers] of M) {
    if (!bg.includes(de)) { console.log('❌ mutation ' + nom + ' : motif introuvable'); bien = false; continue; }
    const p = path.join(tmp, nom + '.js'); fs.writeFileSync(p, bg.replace(de, vers));
    const r = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { BG_SRC: p, SILENCE: '1' }), encoding: 'utf8', timeout: 300000 });
    console.log(`${r.status !== 0 ? '✅' : '❌'} mutation ${nom} ⇒ ${r.status !== 0 ? 'rouge' : 'VERT'}`);
    if (r.status === 0) bien = false;
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  if (!bien) process.exit(1);
}
