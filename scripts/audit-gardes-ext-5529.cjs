#!/usr/bin/env node
// audit-gardes-ext-5529 (4 déc., ext. 5.529.0) — CINQ GARDES DE L'EXTENSION, EXÉCUTÉES dans le VRAI background.js
// (`_fond-vm.cjs` : fausse base à état, faux stockage). Une garde anti double-vente ou un plancher ne se contourne
// jamais ; « pas su » ⇒ rien ne part (CLAUDE.md §5). Les places du plafond : une par geste parti, aucune sinon.
//  G1. Leboncoin « Accepter » : `lbcVendueAilleurs` lit la liste MULTI-SITES (`vrm_retirer_partout`) — une paire vendue
//      sur eBay / Vestiaire, ou au-delà de la 30e ligne de `lbc_a_retirer`, est « vendue ailleurs » ; liste absente,
//      périmée, incomplète, base muette ⇒ null (refus) ; et `repondreOffreLbc` refuse de bout en bout.
//  G2. Vestiaire : le plancher d'une annonce dont le N° vient de sa référence « VRM-n° » ou de son lien de publication
//      (`vc_listings`) est trouvé par `plancherPourGarde` ; lecture ratée ⇒ « pas su » ; la garde du prix bloque.
//  G3. Agent VRM : au geste, une acceptation (ou contre-offre) RELIT la garde « vendue ailleurs » et l'annonce ;
//      vendue ailleurs, garde illisible, annonce réservée ⇒ rien ne part, « à toi » ; le refus reste permis.
//  G4. Relance automatique : UNE place par relance partie (pas deux) ; garde du prix qui bloque ⇒ aucune place, aucune
//      « offre » comptée.
//  G5. Moteur d'offres : `repondreOffre` / `contreOffreAuto` sans page (rien parti) ⇒ la place et la sorte sont RENDUES.
// `--src chemin` : exécute une autre copie (preuve sur le code d'avant, §6.1). `--prouve` : chaque correctif défait dans
// une copie ⇒ au moins un rouge dans SA section.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
const F_BG = path.join(R, 'vinted-sync-extension', 'background.js');
const argSrc = (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : F_BG; })();
const seule = (() => { const i = process.argv.indexOf('--seule'); return i > 0 ? process.argv[i + 1] : ''; })();

let ok = 0, ko = 0;
const rouges = new Set();
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; rouges.add(m.split(' ')[0]); console.log('❌ ' + m + (d !== undefined ? '  → ' + JSON.stringify(d).slice(0, 300) : '')); } };
const UID = '111', AD = '3290000104', CONV = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
const H = 3600000;

// Le registre des places (compterAction / rendreActions remplacés : une place = un horodatage unique).
function registre(ctx) {
  const places = [];
  let n = 0;
  ctx.compterAction = async (uid) => { const at = Date.now() * 1000 + (++n); places.push({ uid: String(uid), at }); return { ok: true, at, n: places.length }; };
  ctx.rendreActions = async (uid, at) => { const i = places.findIndex((p) => p.at === at && p.uid === String(uid)); if (i >= 0) places.splice(i, 1); };
  return places;
}
// La porte `garde` réelle, ses voisins neutres (compte de l'onglet = UID, aucune pause, aucune vérification).
function porteOuverte(ctx) {
  ctx.secuRobotDit = async () => null; ctx.pauseCompteBloqueDit = async () => null; ctx.pauseVinted = async () => null;
  ctx.compteConnecte = async () => UID; ctx.porteDiscretion = async () => null; ctx.noterPartage = async () => null;
  ctx.secuGeste = async () => null; ctx.facteurPrudence = async () => 1;
  ctx.prendreVerrouStock = async () => 'v'; ctx.prolongerVerrouStock = async () => true; ctx.lacherVerrouStock = async () => true;
}
const sortesOffre = (store) => { const s = store.vrmSortes && store.vrmSortes[UID]; return s && Array.isArray(s.offre) ? s.offre.length : 0; };

// ── G1 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function g1() {
  const rp = (items, o = {}) => Object.assign({ v: 1, at: Date.now(), items, complet: true }, o);
  const item = (id, venduSur) => ({ site: 'leboncoin', id, compte: 'abc', num: '45', venduSur, enLigne: true, titre: 'Paire synthétique' });
  const lbc = (ids, at = new Date().toISOString()) => ({ v: 1, at, liste: ids.map((id, i) => ({ numero: String(100 + i), lbcId: id, lu: Date.now() })) });
  const autres30 = Array.from({ length: 30 }, (_, i) => String(3290000200 + i));
  const cas = async ({ main, lbcRow, mainKO = false }) => {
    const lignes = { main: Object.assign({}, main) };
    if (lbcRow) lignes.lbc_a_retirer = lbcRow;
    const F = faireFond({ src: argSrc, lignes, connecte: UID, lectureKO: (u) => mainKO && /id=eq\.main\b/.test(u) });
    return F.ctx.lbcVendueAilleurs(AD);
  };
  dit(await cas({ main: { vrm_retirer_partout: rp([item(AD, 'eBay')]) }, lbcRow: lbc([]) }) === true, 'G1a vendue sur eBay (liste multi-sites), `lbc_a_retirer` frais sans elle ⇒ vendue ailleurs');
  dit(await cas({ main: { vrm_retirer_partout: rp([item(AD, 'Vestiaire')]) }, lbcRow: lbc([]) }) === true, 'G1b vendue sur Vestiaire ⇒ vendue ailleurs');
  dit(await cas({ main: { vrm_retirer_partout: rp([item(AD, 'Vinted')]) }, lbcRow: lbc(autres30) }) === true, 'G1c la 31e paire (hors des 30 lignes de `lbc_a_retirer`) ⇒ vendue ailleurs');
  dit(await cas({ main: { vrm_retirer_partout: rp([], { complet: false }) }, lbcRow: lbc([]) }) === null, 'G1d liste multi-sites INCOMPLÈTE (un site pas relu, une annonce « à confirmer ») ⇒ pas su (null)');
  dit(await cas({ main: {}, lbcRow: lbc([]) }) === null, 'G1e liste multi-sites absente ⇒ pas su (null)');
  dit(await cas({ main: { vrm_retirer_partout: rp([], { at: Date.now() - 72 * H }) }, lbcRow: lbc([]) }) === null, 'G1f liste multi-sites périmée (72 h) ⇒ pas su (null)');
  dit(await cas({ main: { vrm_retirer_partout: rp([]) }, lbcRow: lbc([]), mainKO: true }) === null, 'G1g base muette sur la ligne main ⇒ pas su (null)');
  dit(await cas({ main: { vrm_retirer_partout: rp([]) }, lbcRow: lbc([]) }) === false, 'G1h témoin : les deux listes fraîches et complètes, sans elle ⇒ pas vendue ailleurs');
  dit(await cas({ main: {}, lbcRow: lbc([AD]) }) === true, 'G1i `lbc_a_retirer` la nomme ⇒ vendue ailleurs (l\'ancienne liste compte toujours)');
  // De bout en bout : « Accepter » (confirmé) d'une offre Leboncoin sur la paire vendue sur eBay ⇒ refusé, rien d'ouvert.
  const lignes = {
    main: { vrm_lbc_liens: { [AD]: '45' }, vrm_retirer_partout: rp([item(AD, 'eBay')]) },
    lbc_a_retirer: lbc([]),
    lbc_listings: { items: { [AD]: { id: AD, subject: 'Paire synthétique', account: 'abc', status: 'active', price: [50] } } },
    ['lbc_fil_' + CONV]: { v: 1, conv: CONV, compte: 'abc', annonce: AD, messages: [], n: 0, offres: [{ id: 'o1', at: '2026-12-03T09:00:00Z', deMoi: false, c: 4000, s: 'PENDING' }] },
  };
  const F = faireFond({ src: argSrc, lignes, connecte: UID });
  let ouvert = 0; F.ctx.ongletLbcDuCompte = async () => { ouvert++; return { ok: false }; };
  const r = await F.ctx.repondreOffreLbc({ conv: CONV, offre: 'o1', verbe: 'accepter', prix: 40, confirme: true, confirmeC: 4000 });
  dit(r && r.accepte === false && r.code === 'vendue-ailleurs' && ouvert === 0, 'G1j de bout en bout : « Accepter » sur Leboncoin d\'une paire vendue sur eBay ⇒ refusé « vendue ailleurs », aucun onglet cherché', r);
  const F2 = faireFond({ src: argSrc, lignes: Object.assign({}, lignes, { main: { vrm_lbc_liens: { [AD]: '45' }, vrm_retirer_partout: rp([], { complet: false }) } }), connecte: UID });
  let ouvert2 = 0; F2.ctx.ongletLbcDuCompte = async () => { ouvert2++; return { ok: false }; };
  const r2 = await F2.ctx.repondreOffreLbc({ conv: CONV, offre: 'o1', verbe: 'accepter', prix: 40, confirme: true, confirmeC: 4000 });
  dit(r2 && r2.accepte === false && r2.code === 'garde-pas-su' && ouvert2 === 0, 'G1k de bout en bout : liste incomplète ⇒ refusé « pas su », rien n\'est parti', r2);
}

// ── G2 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function g2() {
  const P_REF = '7654321', P_LIEN = '7654322', P_RIEN = '7654323';
  const base = (o = {}) => Object.assign({
    main: { vinted_annonce_numeros: { 5001: { numero: '123', min: '80' }, 5002: { numero: '124', min: '90' } } },
    vc_listings: { items: { [P_REF]: { id: P_REF, ref: 'VRM-123', prix: 100, statut: 'published' }, [P_LIEN]: { id: P_LIEN, prix: 100, statut: 'published' }, [P_RIEN]: { id: P_RIEN, prix: 100 } }, liens: { [P_LIEN]: '124' } },
  }, o);
  const F = faireFond({ src: argSrc, lignes: base(), connecte: UID });
  const pRef = await F.ctx.plancherPourGarde('vestiaire', P_REF);
  dit(pRef && pRef.c === 8000, 'G2a N° par la référence « VRM-123 » ⇒ le plancher de la fiche N°123 (80 €)', pRef);
  const pLien = await F.ctx.plancherPourGarde('vestiaire', P_LIEN);
  dit(pLien && pLien.c === 9000, 'G2b N° par le lien de publication (`vc_listings.liens`) ⇒ le plancher de la fiche N°124 (90 €)', pLien);
  const pRien = await F.ctx.plancherPourGarde('vestiaire', P_RIEN);
  dit(pRien === null, 'G2c témoin : annonce sans aucune identité ⇒ aucun plancher (null), rien d\'inventé', pRien);
  const pNum = await F.ctx.plancherPourGarde('vestiaire', P_RIEN, '124');
  dit(pNum && pNum.c === 9000, 'G2d témoin : un N° donné par l\'appelant sert toujours', pNum);
  const FK = faireFond({ src: argSrc, lignes: base(), connecte: UID, lectureKO: (u) => /id=eq\.vc_listings/.test(u) });
  const pKO = await FK.ctx.plancherPourGarde('vestiaire', P_REF);
  dit(pKO === undefined, 'G2e `vc_listings` illisible ⇒ « pas su » (undefined), jamais « aucun plancher »', pKO);
  const FD = faireFond({ src: argSrc, lignes: base({ main: { vinted_annonce_numeros: { 5001: { numero: '123', min: '80' }, 5003: { numero: '123', min: '20' } } } }), connecte: UID });
  const pD = await FD.ctx.plancherPourGarde('vestiaire', P_REF);
  dit(pD === undefined, 'G2f deux fiches sous le N° de la référence ⇒ « pas su », rien deviné', pD);
  // La garde du prix : une offre automatique à 70 € sous le plancher de 80 € ne part pas ; à la main elle demande confirmation.
  const ga = await F.ctx.gardePrixEcriture({ sorte: 'offre', site: 'vestiaire', id: P_REF, prixC: 7000, actuelC: 10000, mode: 'auto' });
  dit(ga && ga.ok === false, 'G2g garde du prix (automatique) : 70 € sous le plancher de la référence ⇒ rien ne part', ga && { ok: ga.ok, code: ga.code });
  const gm = await F.ctx.gardePrixEcriture({ sorte: 'offre', site: 'vestiaire', id: P_LIEN, prixC: 6000, actuelC: 10000, mode: 'main' });
  dit(gm && gm.ok === false && gm.garde && gm.garde.plancherC === 9000, 'G2h garde du prix (à la main) : 60 € sous le plancher du lien ⇒ SA confirmation du chiffre', gm && { ok: gm.ok, code: gm.code, pl: gm.garde && gm.garde.plancherC });
  const gok = await F.ctx.gardePrixEcriture({ sorte: 'offre', site: 'vestiaire', id: P_REF, prixC: 9500, actuelC: 10000, mode: 'auto' });
  dit(gok && gok.ok === true, 'G2i témoin : 95 € au-dessus du plancher ⇒ passe', gok && { ok: gok.ok, code: gok.code });
}

// ── G3 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function g3() {
  const ITEM = '5555';
  const entree = (geste) => ({ id: 'o:77', at: Date.now() - 20 * 60000, sorte: 'offre', conv: '4242', tx: '8888', oid: '77', ach: '9001', item: ITEM, offre: 80, geste, raison: 'test', prix: geste === 'contre' ? 95 : null, palier: geste === 'contre' ? 0 : null, essai: false, etat: 'prevu', du: Date.now() - 1000 });
  const gardeOk = () => ({ v: 1, at: Date.now(), complet: true, items: [] });
  const cas = async ({ geste = 'accepter', reg = { garde: gardeOk() }, ind = '' }) => {
    const F = faireFond({ src: argSrc, lignes: {}, connecte: UID, store: { vrmAgentJournal: { [UID]: [entree(geste)] } } });
    const c = F.ctx, appels = [];
    porteOuverte(c);
    c.bleamCompte = async () => ({ agent: { actif: true, negocier: false, repondre: false, allumeAt: 0 } });
    c.precieuxBloque = async () => false; c.agentArrete = async () => null; c.agentArreter = async () => true;
    c.garde = async () => null; c.lireFreinRepub = async () => false; c.donneesInfosPage = async () => null;
    c.relireOffre = async () => ({ etat: 'attend' });
    c.offreAutoReglages = async () => { if (reg instanceof Error) throw reg; return reg ? Object.assign({ refusVersions: [], msgRefus: '' }, reg) : reg; };
    c.annonceIndisponibleLue = async () => ind;
    c.repondreOffre = async (o) => { appels.push({ quoi: o.quoi }); return { ok: true, status: 200 }; };
    c.contreOffreAuto = async (o) => { appels.push({ quoi: 'contre', prix: o.prix }); return { ok: true, status: 200 }; };
    const n = await c.agentTick(UID);
    const j = (F.store.vrmAgentJournal[UID] || []).find((e) => e.id === 'o:77') || {};
    return { n, appels, etat: j.etat, fin: j.fin };
  };
  const a = await cas({ reg: { garde: { v: 1, at: Date.now(), complet: true, items: ['5555'] } } });
  dit(a.appels.length === 0 && a.etat === 'a_toi', 'G3a acceptation due, la paire est vendue ailleurs DEPUIS la décision ⇒ rien ne part, « à toi »', a);
  const b = await cas({ ind: 'reservee' });
  dit(b.appels.length === 0 && b.etat === 'a_toi', 'G3b acceptation due, l\'annonce est réservée à la dernière lecture ⇒ rien ne part', b);
  const c0 = await cas({ reg: null });
  dit(c0.appels.length === 0 && c0.etat === 'a_toi', 'G3c réglages / garde illisibles ⇒ pas su ⇒ rien ne part', c0);
  const p = await cas({ reg: { garde: { v: 1, at: Date.now() - 72 * H, complet: true, items: [] } } });
  dit(p.appels.length === 0, 'G3d garde périmée au moment du geste ⇒ rien ne part', p);
  const ct = await cas({ geste: 'contre', reg: { garde: { v: 1, at: Date.now(), complet: true, items: ['5555'] } } });
  dit(ct.appels.length === 0, 'G3e contre-offre due sur une paire vendue ailleurs ⇒ rien ne part', ct);
  const ok0 = await cas({});
  dit(ok0.appels.length === 1 && ok0.appels[0].quoi === 'accept', 'G3f témoin : garde fraîche sans elle, annonce en vente ⇒ l\'acceptation part (une fois)', ok0);
  const rf = await cas({ geste: 'refuser', reg: { garde: { v: 1, at: Date.now(), complet: true, items: ['5555'] } } });
  dit(rf.appels.length === 1 && rf.appels[0].quoi === 'reject', 'G3g témoin : un REFUS reste permis sur une paire vendue ailleurs', rf);
}

// ── G4 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function g4() {
  const L = { etat: 'pret', acheteur: '9', item: '5', conv: '4242', tx: '8888', prix: 4000, noteBrute: null };
  const cas = async ({ prixOk = true, vinted = { ok: true, status: 200, data: {} } }) => {
    const F = faireFond({ src: argSrc, lignes: { main: { vinted_offres_garde: { v: 1, at: Date.now(), complet: true, items: [] } } }, connecte: UID, store: { vrmRelancesPrevues: { [UID + '|9|5']: { at: Date.now() - 1000 } } } });
    const c = F.ctx; porteOuverte(c);
    const places = registre(c);
    c.bleamCompte = async () => ({ relanceOffres: { actif: true } });
    c.precieuxBloque = async () => false; c.lireFreinRepub = async () => false;
    c.relancesDe = async () => ({ ok: true, liste: [Object.assign({}, L)] });
    c.noteDecisionAuto = async () => ({ note: 4.9, decision: 'ok' });
    c.prixAnnonceVintedC = async () => 5000;
    c.gardePrixEcriture = async () => (prixOk ? { ok: true, ticket: { site: 'vinted' } } : { ok: false, code: 'garde-prix', raison: 'sous le plancher' });
    c.noterRelance = async () => true; c.noterBilanAuto = async () => {}; c.messageApresRelance = async () => {};
    let envois = 0;
    // `executerPourAppCoeur` : SA place prise par sa garde stricte (le vrai chemin le fait), gardée si la requête part.
    c.executerPourAppCoeur = async () => { envois++; await c.compterAction(UID, 50); return vinted; };
    const n = await c.relanceOffresAuto(UID);
    return { n, envois, places: places.length, sortes: sortesOffre(F.store) };
  };
  const a = await cas({});
  dit(a.envois === 1 && a.places === 1, 'G4a une relance partie prend UNE place au plafond (pas deux)', a);
  dit(a.sortes === 1, 'G4b … et compte UNE réponse aux offres de l\'heure', a);
  const b = await cas({ prixOk: false });
  dit(b.envois === 0 && b.places === 0, 'G4c garde du prix qui bloque ⇒ aucune place prise', b);
  dit(b.sortes === 0, 'G4d … et aucune réponse aux offres comptée (la limite de 15 / h n\'est pas brûlée)', b);
}

// ── G5 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function g5() {
  const monde = () => { const F = faireFond({ src: argSrc, lignes: {}, connecte: UID }); const c = F.ctx; porteOuverte(c); const places = registre(c);
    c.gardePrixEcriture = async () => ({ ok: true, ticket: { site: 'vinted' } }); c.prixAnnonceVintedC = async () => 5000; return { F, c, places }; };
  const sansPage = { ok: false, rienParti: true, sansPage: 'onglet', raison: 'ouvre vinted.fr' };
  {
    const { F, c, places } = monde();
    c.repondreOffreInterface = async () => Object.assign({}, sansPage);
    const r = await c.repondreOffre({ uid: UID, tx: '8888', oid: '77', quoi: 'accept', prix: 80, conv: '4242', item: '5', relue: true });
    dit(r && r.ok === false && places.length === 0, 'G5a accepter sans page vinted.fr (rien parti) ⇒ la place est rendue', { r: r && r.code, places: places.length });
    dit(sortesOffre(F.store) === 0, 'G5b … et la réponse aux offres de l\'heure aussi', sortesOffre(F.store));
  }
  {
    const { F, c, places } = monde();
    c.repondreOffreInterface = async () => Object.assign({}, sansPage);
    await c.repondreOffre({ uid: UID, tx: '8888', oid: '77', quoi: 'reject', prix: 80, conv: '4242', item: '5', relue: true });
    dit(places.length === 0 && sortesOffre(F.store) === 0, 'G5c refuser sans page ⇒ place et sorte rendues', { places: places.length, s: sortesOffre(F.store) });
  }
  {
    const { F, c, places } = monde();
    c.interfaceVinted = async () => Object.assign({}, sansPage);
    const r = await c.contreOffreAuto({ uid: UID, acc: { vinted_user_id: UID, domain: 'www.vinted.fr' }, o: { conv: '4242', tx: '8888', item: '5', acheteur: '9001' }, prix: 95, messages: [] });
    dit(r && r.ok === false && places.length === 0 && sortesOffre(F.store) === 0, 'G5d contre-offre automatique sans page ⇒ place et sorte rendues', { r: r && r.code, places: places.length, s: sortesOffre(F.store) });
  }
  {
    const { F, c, places } = monde();
    let appels = 0; c.interfaceVinted = async () => { appels++; return { ok: true }; };
    const r = await c.contreOffreAuto({ uid: UID, acc: { vinted_user_id: UID, domain: 'www.vinted.fr' }, o: { conv: '', tx: '8888', item: '5', acheteur: '9001' }, prix: 95, messages: [] });
    dit(r && r.code === 'conversation' && appels === 0 && places.length === 0 && sortesOffre(F.store) === 0, 'G5e contre-offre sans conversation connue ⇒ rien parti, place et sorte rendues', { r: r && r.code, places: places.length });
  }
  {
    const { F, c, places } = monde();
    c.repondreOffreInterface = async () => ({ ok: true, status: 200 });
    const r = await c.repondreOffre({ uid: UID, tx: '8888', oid: '77', quoi: 'accept', prix: 80, conv: '4242', item: '5', relue: true });
    dit(r && r.ok === true && places.length === 1 && sortesOffre(F.store) === 1, 'G5f témoin : l\'acceptation PART ⇒ sa place et sa sorte restent prises', { ok: r && r.ok, places: places.length, s: sortesOffre(F.store) });
  }
}

// ── --prouve : chaque correctif défait dans une copie ⇒ rouge dans SA section ─────────────────────────────────────
function prouve() {
  const src = fs.readFileSync(F_BG, 'utf8');
  const M = {
    G1: [["  if (rp && Array.isArray(rp.items) && rp.items.some((e) => e && e.site === 'leboncoin' && String(e.id) === String(annonce))) return true;\n", ''],
         ["  const rpSur = !rpListeDit(rp, Date.now()) && rp.complet === true;", '  const rpSur = true;']],
    G2: [['    if (num) liens[sid] = String(num);\n    const p = plancherAnnonceVc(sid, it, m, liens, parNum);', '    const p = plancherAnnonceVc(sid, {}, m, num ? { [sid]: String(num) } : null, parNum);']],
    G3: [["      if (du.geste === 'accepter' || du.geste === 'contre') {\n        const regG", "      if (false) {\n        const regG"]],
    G4: [["    const stop = await garde(uid, acc, { compter: false, sorte: 'offre', rythme: true });\n    if (stop) return 0;\n    if (await secuGeste('vinted', uid, 'offre', 'auto')) return 0;", "    const stop = await garde(uid, acc, { sorte: 'offre', rythme: true });\n    if (stop) return 0;\n    if (await secuGeste('vinted', uid, 'offre', 'auto')) return 0;"]],
    G5: [["async function rendreGarde(uid, recu) {\n", "async function rendreGarde(uid, recu) {\n  return;\n"]],
  };
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'gardes5529-'));
  let tous = true;
  for (const [g, rems] of Object.entries(M)) {
    let t = src;
    for (const [a, b] of rems) { if (!t.includes(a)) { console.log(`❌ --prouve ${g} : extrait introuvable (le correctif a changé ?)`); tous = false; continue; } t = t.replace(a, () => b); }
    const f = path.join(dossier, g + '.js'); fs.writeFileSync(f, t);
    let sortie = '', code = 0;
    try { sortie = cp.execFileSync(process.execPath, [__filename, '--src', f, '--seule', g], { encoding: 'utf8', stdio: 'pipe' }); } catch (e) { code = e.status || 1; sortie = String(e.stdout || ''); }
    const r = (sortie.match(/^❌ (G\d)/gm) || []).filter((x) => x.slice(2) === g).length;
    console.log(r > 0 && code !== 0 ? `✅ --prouve ${g} défait ⇒ ${r} rouge(s) dans ${g}` : `❌ --prouve ${g} défait ⇒ AUCUN rouge (le contrôle ne peut pas échouer)`);
    if (!(r > 0 && code !== 0)) tous = false;
  }
  fs.rmSync(dossier, { recursive: true, force: true });
  process.exitCode = tous ? 0 : 1;
}

if (process.argv.includes('--prouve')) prouve();
else (async () => {
  const S = { G1: g1, G2: g2, G3: g3, G4: g4, G5: g5 };
  for (const [k, f] of Object.entries(S)) {
    if (seule && seule !== k) continue;
    try { await f(); } catch (e) { dit(false, `${k} a planté : ${e && e.message}`); }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-gardes-ext-5529 : ${ok} verts, ${ko} rouge(s)`);
  process.exitCode = ko ? 1 : 0;
})();
