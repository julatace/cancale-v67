#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// audit-contresens-29dec — six contresens de l'extension (relecture du 29 déc., points #11 à #16)
// ═══════════════════════════════════════════════════════════════════════════
// Exécute le VRAI background.js (scripts/_fond-vm.cjs) ; les portes du monde extérieur (onglet, base, Vinted) sont
// remplacées par des fausses qui COMPTENT. Toutes les valeurs sont inventées (dépôt public).
//   #11  une série de FAVORIS en cours ⇒ la republication programmée ATTEND son tour (jamais « pas partie »), puis part seule
//        quand la série est finie ; un captcha / « Tout arrêter » reste un arrêt.
//   #12  le jour presque plein ⇒ ce qui tient part, le reste attend la fenêtre suivante (dit) ; l'heure pleine ⇒ tout attend ;
//        jamais plus d'envois que la place.
//   #13  une baisse de prix / modification / vacances SANS réponse de Vinted (statut 0) n'est pas « refusé » ; un vrai 4xx l'est.
//   #14  le frein après un 4xx NOMME le geste (baisse de prix, modification, suppression) ; le gel des offres automatiques est
//        DIT (journal, panneau : raison + heure de fin) et reste un gel (aucune offre lue pendant).
//   #15  la garde des offres incomplète nomme LA plateforme pas relue et son geste ; « ouvre VRM » reste pour une garde périmée.
//   #16  la baisse par règle range chaque passage sauté (dressing pas relu, prudence…) au bilan — plus de compte d'avant — et le
//        panneau reçoit la limite du jour (20, décision de Julien du 29 déc.) et le nombre fait.
// `--src chemin` : juge une autre copie de background.js (la preuve sur le code d'avant, CLAUDE.md §6.1).
'use strict';
const { faireFond } = require('./_fond-vm.cjs');

let ok = 0, ko = 0;
const dit = (c, m) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m); } };
const UID = '111';
const T = () => Date.now();

function fond(store = {}, lignes = {}) { return faireFond({ store, lignes, langue: 'fr' }); }

// ── #11 / #12 : la veille des republications programmées ────────────────────
function prog(ids, { action = 'recreer' } = {}) {
  const at = T() - 60000;
  const p = { id: 'pbanc1', uid: UID, compte: 'compte_banc', action, ids, at, creeAt: at - 3600000, majAt: at - 3600000, reglages: {}, etat: 'attente', partieAt: null, appareil: '', raisons: [], vu: false };
  return { v: 1, programmes: { [UID]: p }, attentes: [{ uid: UID, id: p.id, at: new Date(at).toISOString(), compte: 'compte_banc', n: ids.length }], prochaineFin: new Date(at + 600000).toISOString() };
}
function veille({ ids, favoris = false, jour = [], plafond = 30, essai = { ok: true, essai: true, n: 0 }, refusCmd = null }) {
  const F = fond({}, { vrm_repub_programme: prog(ids) });
  const c = F.ctx, cmds = [];
  let fav = favoris;
  c.avecVersionLigne = async (l, k, f) => f();
  c.compteConnecte = async () => UID;
  c.etatDepartRepub = async () => ({ onglet: true, frein: null });
  c.compterAction = async (u, p, n, e) => (e ? essai : { ok: true, n: 1, at: T() });
  c.republieesEnBase = async () => jour.slice();
  c.lireEtatFavorisCarte = async () => (fav ? { actif: true, uid: UID } : { actif: false });
  c.plafondRepubJour = async () => plafond;
  c.idNavigateur = async () => 'nav-banc';
  c.dressingLu = async () => ({ capturedAt: new Date().toISOString(), items: ids.map((id) => ({ id, title: 'Article banc ' + id, price: { amount: '40.00', currency_code: 'EUR' } })) });
  c.lireMain = async () => ({ vinted_annonce_numeros: {} });
  c.prixReference = async () => null;
  c.lireVerifAnnonce = async () => 'visible';
  c.modifierLigneCas = async (id, f) => { const r = f(F.lignes[id]); if (r === undefined) return false; F.lignes[id] = JSON.parse(JSON.stringify(r)); return true; };
  c.executerCommande = async (msg) => { cmds.push(msg.id); if (refusCmd) return refusCmd(msg, cmds.length); return { accepte: true, etape: 'fait' }; };
  return { F, c, cmds, etat: () => F.lignes.vrm_repub_programme.programmes[UID], reprise: () => ((F.store.vrmProgVerif || {}).pbanc1 || null), finirFavoris: () => { fav = false; } };
}

async function p11() {
  console.log('\n#11 — une série de favoris en cours : la programmation attend son tour');
  const V = veille({ ids: ['5001', '5002'], favoris: true });
  const r = await V.c.veilleRepubTick(T());
  dit(V.etat().etat !== 'pas-partie', `11a la programmation n'est PAS « pas partie » (état : ${V.etat().etat})`);
  dit(V.cmds.length === 0, '11b rien n’est envoyé pendant la série de favoris (une requête à la fois)');
  const rp = V.reprise();
  dit(!!(rp && rp.reprise && Array.isArray(rp.restants) && rp.restants.length === 2), '11c les 2 articles sont rangés pour la suite (reprise)');
  dit(V.F.j.journal.some((t) => /série de favoris/.test(t)), '11d c’est DIT au journal (« une série de favoris est en cours »)');
  // La reprise arrive à son heure, la série tourne encore : elle attend encore.
  if (rp && rp.reprise) { V.F.store.vrmProgVerif.pbanc1.reprise.at = T() - 1000; }
  await V.c.progVerifTick(T());
  dit(V.cmds.length === 0 && !!V.reprise(), '11e la série tourne encore à l’heure de la reprise : rien ne part, la suite attend toujours');
  V.finirFavoris();
  if (V.reprise()) V.F.store.vrmProgVerif.pbanc1.reprise.at = T() - 1000;
  await V.c.progVerifTick(T());
  dit(V.cmds.length === 2 && V.etat().etat === 'finie', `11f la série finie, les 2 articles partent seuls, dans SON ordre (${V.cmds.join(',')}, état ${V.etat().etat})`);
  // Un captcha (c3.code 'verification') reste un ARRÊT.
  const W = veille({ ids: ['5001'], essai: { ok: false, code: 'verification', n: 0 } });
  await W.c.veilleRepubTick(T());
  dit(W.etat().etat === 'pas-partie' && W.cmds.length === 0, '11g une vérification de Vinted reste un arrêt (« pas partie », rien d’envoyé)');
  void r;
}

async function p12() {
  console.log('\n#12 — le jour presque plein : ce qui tient part, le reste attend la fenêtre suivante');
  const t = T();
  const jour = Array.from({ length: 29 }, (_, k) => t - 23 * 3600000 + k * 60000);   // 29 sur 30, la plus ancienne libère dans ~1 h
  const V = veille({ ids: ['6001', '6002', '6003'], jour, plafond: 30 });
  await V.c.veilleRepubTick(t);
  dit(V.etat().etat !== 'pas-partie', `12a pas « tout ou rien » : la programmation n'est pas « pas partie » (état : ${V.etat().etat})`);
  dit(V.cmds.length === 1 && V.cmds[0] === '6001', `12b UNE seule part (la place qui reste), la première de SON ordre (${V.cmds.join(',')})`);
  const rp = V.reprise();
  dit(!!(rp && rp.reprise && rp.restants.join(',') === '6002,6003'), '12c les 2 autres attendent la fenêtre suivante (reprise)');
  const at = rp && rp.reprise ? Number(rp.reprise.at) : 0;
  dit(at >= jour[0] + 86400000 && at < jour[0] + 86400000 + 5 * 60000, '12d la reprise est à l’heure où une place se libère (24 h glissantes), jamais avant');
  dit(V.F.j.journal.some((t2) => /30 republications par jour au plus/.test(t2) && /1 parties|1 partie/.test(t2)), '12e c’est DIT (« 30 republications par jour au plus — 1 parties, les 2 autres… »)');
  // L'heure pleine : tout attend la fin de l'heure.
  const H = veille({ ids: ['7001', '7002'], essai: { ok: false, n: 48, max: 48, resteMs: 600000 } });
  await H.c.veilleRepubTick(T());
  const rh = H.reprise();
  dit(H.etat().etat !== 'pas-partie' && H.cmds.length === 0, '12f l’heure pleine : rien ne part, et ce n’est pas « pas partie »');
  dit(!!(rh && rh.reprise && Number(rh.reprise.at) >= T() + 600000), '12g la suite est à la fin de l’heure (jamais avant que la place revienne)');
  // En route, le jour se remplit (un autre Chrome) : la commande répond 'quota-jour' ⇒ la suite attend, rien n'est forcé.
  const Q = veille({ ids: ['8001', '8002'], refusCmd: (msg, n) => (n === 1 ? { accepte: true, etape: 'fait' } : { accepte: false, code: 'quota-jour', plafond: 30 }) });
  Q.c.republieesEnBase = async () => Array.from({ length: 30 }, (_, k) => T() - 20 * 3600000 + k * 1000);
  // Au départ la base en dit 0 (la veille) ; la lecture d'après en dit 30 : on sert 0 la première fois.
  let lu = 0; const vraie = Q.c.republieesEnBase; Q.c.republieesEnBase = async (u) => (lu++ === 0 ? [] : vraie(u));
  await Q.c.veilleRepubTick(T());
  const rq = Q.reprise();
  dit(Q.cmds.length === 2 && Q.etat().etat !== 'pas-partie' && !!(rq && rq.restants.join(',') === '8002'), '12h le jour rempli EN ROUTE : la suite attend la place suivante (ni perdue, ni forcée)');
}

// ── #13 / #14 : pas de réponse ≠ refus ; le frein nomme le geste ; le gel des offres est dit ─────
async function p13() {
  console.log('\n#13 — pas de réponse de Vinted n’est pas un refus');
  const F = fond();
  const rendre = async () => {};
  const a = await F.ctx.issueModifPage(UID, '9001', { refus: true, status: 0, avant: {}, apres: {} }, rendre);
  dit(a && !/refus/i.test(a.raison) && /pas répondu/.test(a.raison), `13a modification sans réponse : « ${a && a.raison} »`);
  const fr0 = (F.store.vrmFreinRepub || {})[UID];
  dit(!fr0, '13b sans réponse, aucun frein posé (rien n’a été refusé)');
  const b = await F.ctx.issueModifPage(UID, '9001', { refus: true, status: 422, reponse: { status: 422, json: {} }, avant: {}, apres: {} }, rendre);
  dit(b && /refusé/.test(b.raison) && /422/.test(b.raison), `13c un vrai refus (422) reste « refusé (422) » : « ${b && b.raison} »`);
}

async function p14() {
  console.log('\n#14 — le frein nomme le geste refusé ; le gel des offres est dit');
  const F = fond();
  await F.ctx.poserFreinRepub(UID, { status: 400, json: {} }, 'prix');
  const f = await F.ctx.lireFreinRepub(UID);
  const ph = f ? F.ctx.phraseFreinRepub(f) : '';
  dit(/baisse de prix/.test(ph) && !/mise en ligne/.test(ph), `14a un 400 sur une baisse de prix : « ${ph} »`);
  const G = fond();
  await G.ctx.poserFreinRepub(UID, { status: 403, json: {} }, 'suppression');
  const g = await G.ctx.lireFreinRepub(UID);
  dit(g && /retirer une annonce/.test(G.ctx.phraseFreinRepub(g)), '14b un 403 sur une suppression : « Vinted a refusé de retirer une annonce… »');
  dit(g && Number(g.jusqua) > T() + 25 * 60000, '14c le frein lui-même reste (30 min, garde-fou inchangé)');
  // Les offres : gelées, et DIT (une fois par frein).
  const c = F.ctx; let lues = 0;
  c.offreAutoReglages = async () => ({ actif: true, mins: {}, garde: null });
  c.precieuxBloque = async () => false;
  c.garde = async () => null;
  c.offresEnAttente = async () => { lues++; return []; };
  const n = await c.autoAccepterOffresUnPassage(UID, null);
  await c.autoAccepterOffresUnPassage(UID, null);
  dit(n === 0 && lues === 0, '14e les offres restent GELÉES pendant le frein (aucune offre lue)');
  const dits = F.j.journal.filter((t) => /Offres automatiques en pause jusqu/.test(t));
  dit(dits.length === 1 && /baisse de prix/.test(dits[0]), `14f le gel est DIT une fois, avec la raison et l’heure de fin : « ${dits[0] || '—'} »`);
  // Le panneau : la ligne des offres porte le gel (raison, fin).
  c.lireAffiche = async () => [];
  c.autoFavorisLu = async () => null;
  let carte = null; try { carte = await c.automatisationsCarte(UID, 'owner-banc'); } catch (e) { carte = { erreur: String(e && e.message || e) }; }
  const of = carte && carte.offres;
  dit(!!(of && of.frein && Number(of.frein.jusqua) > T() && /baisse de prix/.test(of.frein.texte)), '14g le panneau reçoit le gel des offres (raison + fin)' + (carte && carte.erreur ? ` — ${carte.erreur}` : ''));
}

async function p15() {
  console.log('\n#15 — garde des offres incomplète : la plateforme pas relue, et son geste');
  const F = fond();
  const ph = typeof F.ctx.phraseGardeOffre === 'function' ? F.ctx.phraseGardeOffre : null;
  const a = ph ? ph('garde-incomplete', { v: 1, at: T(), complet: false, manques: ['tes annonces Leboncoin'] }) : '';
  dit(/Leboncoin/.test(a) && /leboncoin\.fr/.test(a) && !/ouvre VRM/.test(a), `15a Leboncoin pas relu : « ${a} »`);
  const b = ph ? ph('garde-incomplete', { manques: ['tes ventes eBay', 'tes ventes Vestiaire', 'tes annonces eBay'] }) : '';
  dit(/eBay/.test(b) && /Vestiaire/.test(b) && (b.match(/eBay pas relu/g) || []).length === 1, `15b deux plateformes, chacune une fois : « ${b} »`);
  const c = ph ? ph('garde-perimee', { manques: [] }) : '';
  dit(/ouvre VRM/.test(c), '15c une garde périmée garde « ouvre VRM pour qu’il vérifie… » (c’est alors le bon geste)');
}

async function p16() {
  console.log('\n#16 — baisse par règle : un passage sauté est dit, la limite du jour est montrée');
  const t = T();
  const F = fond({ vrmRegleBaisseBilan: { [UID]: { at: t - 3 * 3600000, dues: 5, raisons: { 'sans-plancher': 3 } } } });
  const c = F.ctx;
  c.relaisSessionOwner = async () => 'owner-banc';
  c.compteOngletPourAuto = async () => UID;
  c.prochainPasse = async () => 0;
  c.lireMain = async () => ({ vinted_baisse_regle: { comptes: { [UID]: { actif: true, pct: 10, jours: 14 } } }, vinted_annonce_numeros: {} });
  c.prudenceDe = async () => null;
  c.porteDiscretion = async () => null;
  c.prixRefsOuvrir = async () => ({ de: () => null, fermer: async () => {} });
  c.dressingLu = async () => ({ capturedAt: new Date(t - 30 * 3600000).toISOString(), items: [] });   // relu il y a 30 h
  const r = await c.regleBaisseTickUn();
  const b = (F.store.vrmRegleBaisseBilan || {})[UID] || {};
  dit(r && r.saute === 'dressing', '16a (le passage saute : dressing relu il y a 30 h)');
  dit(b.saute === 'dressing' && b.dues === null && Number(b.at) >= t, `16b le bilan dit le saut (« dressing ») et ne garde pas le compte d'avant (dues ${JSON.stringify(b.dues)})`);
  // Le panneau reçoit : la raison, la limite (12, inchangée) et le nombre fait aujourd'hui.
  c.offreAutoReglages = async () => null; c.lireAffiche = async () => []; c.autoFavorisLu = async () => null;
  let carte = null; try { carte = await c.automatisationsCarte(UID, 'owner-banc'); } catch (e) { carte = { erreur: String(e && e.message || e) }; }
  const ba = carte && carte.baisse;
  dit(!!(ba && ba.bilan && ba.bilan.saute === 'dressing' && ba.bilan.dues === null), '16c le panneau reçoit le saut, pas « 5 à baisser » d’avant' + (carte && carte.erreur ? ` — ${carte.erreur}` : ''));
  dit(!!(ba && ba.parJour === 20), '16d le panneau reçoit la limite du jour : 20 (décision de Julien, 29 déc.)');
  // Limite du jour atteinte : saut « jour », avec le nombre fait.
  const G = fond();
  const g = G.ctx;
  Object.assign(g, { relaisSessionOwner: c.relaisSessionOwner, compteOngletPourAuto: c.compteOngletPourAuto, prochainPasse: c.prochainPasse, lireMain: c.lireMain, prudenceDe: c.prudenceDe, porteDiscretion: c.porteDiscretion, prixRefsOuvrir: c.prixRefsOuvrir });
  g.dressingLu = async () => ({ capturedAt: new Date().toISOString(), items: [] });
  g.cheminModif = async () => 'requetes';
  g.cmdsPrixRegle = async () => Array.from({ length: 20 }, (_, k) => ({ id: 'cmd_prix_b' + k, source: 'regle', uidRegle: UID, demandeLe: T() - k * 60000, etat: 'fait', cle: 'vinted:' + (9000 + k) }));
  await g.regleBaisseTickUn();
  const bg = (G.store.vrmRegleBaisseBilan || {})[UID] || {};
  dit(bg.saute === 'jour' && bg.jour === 20 && bg.max === 20, '16e 20 faites ces 24 h : le bilan dit « limite du jour » avec 20 sur 20');
}

// `--mutations` : chaque règle réaffaiblie dans une copie de background.js ⇒ cet audit doit devenir ROUGE (CLAUDE.md §6.1).
const MUTATIONS = {
  favoris_bloquent: ["const passagers = manques.filter((m) => (m.cle === 'occupe' && !arretGestes) ||", "const passagers = manques.filter((m) => (m.cle === 'occupe' && false) ||"],
  jour_tout_ou_rien: ["|| m.cle === 'plafond' || m.cle === 'jour');", "|| m.cle === 'plafond');"],
  reprise_ignore_favoris: ["if (occ) { e.reprise = Object.assign", "if (false) { e.reprise = Object.assign"],
  sans_reponse_refus: ["const sansReponseVinted = (r) => !r || !(", "const sansReponseVinted = (r) => false && !("],
  frein_sans_geste: ["cs29('frein_' + (FREIN_SORTES.includes(f.sorte) ? f.sorte : 'miseEnLigne'), { h })", "cs29('frein_miseEnLigne', { h })"],
  gel_muet: ["noterDiag('offre_auto_frein'); await direFreinOffres(uid, fr); return 0;", "noterDiag('offre_auto_frein'); return 0;"],
  garde_ouvre_vrm: ["if (raison !== 'garde-incomplete') return cs29('garde_perimee');", "return cs29('garde_perimee');"],
  prix_pas_range: ["function prixRepubPour(id, fait) { const k = String(id), x = _prixRepub[k]; delete _prixRepub[k]; return fait && x ? x : {}; }", "function prixRepubPour(id, fait) { return {}; }"],
  bilan_saut_muet: ["{ await bilanRegleSaute(uid, 'dressing', t); return { saute: 'dressing' }; }", "return { saute: 'dressing' };"],
};
if (process.argv.includes('--mutations')) {
  const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
  const src = fs.readFileSync(path.join(__dirname, '..', 'vinted-sync-extension', 'background.js'), 'utf8');
  let rouges = 0;
  for (const [nom, [de, vers]] of Object.entries(MUTATIONS)) {
    if (src.split(de).length !== 2) { console.log(`  ❌ mutation ${nom} : motif introuvable (ou en double)`); rouges = -999; continue; }
    const f = path.join(os.tmpdir(), `contresens-mut-${nom}-${process.pid}.js`);
    fs.writeFileSync(f, src.replace(de, vers));
    const r = spawnSync(process.execPath, [__filename, '--src', f], { encoding: 'utf8', timeout: 240000 });
    fs.unlinkSync(f);
    const rouge = r.status !== 0;
    if (rouge) rouges++;
    console.log(`  ${rouge ? '✅' : '❌'} mutation ${nom} ⇒ ${rouge ? 'ROUGE' : 'reste vert'}`);
  }
  const n = Object.keys(MUTATIONS).length;
  console.log(`\n${rouges === n ? '✅' : '❌'} mutations : ${Math.max(0, rouges)}/${n} rouges`);
  process.exit(rouges === n ? 0 : 1);
}
// ── En plus (demande du 29 déc.) : la carte de la série lit prixDe / prixA / plancher sur chaque article fait ──────────────
async function pPrix() {
  console.log('\nSérie — le prix de chaque article republié (−10 %) est rangé sur l’article');
  const ids = ['4101', '4102', '4103', '4104', '4105'];
  const prix = { 4101: 60, 4102: 45, 4103: 30, 4104: 50, 4105: 80 }, planchers = { 4104: 48 };
  const F = fond({ vrmAtelierRepub: { v: 1, uid: UID, ids, i: 0, espacement: { mode: 'fixe', min: 0, max: 0 }, photo: null, options: { photos: true, titre: null, prix: { pct: -10 }, cloud: false, publier: true, delai: 0 }, reponses: {}, etat: 'cours', prochain: 0, lanceLe: T(), paires: {} } });
  const c = F.ctx, vus = [];
  c.filePausee = async () => false;
  c.atelierVerifAvantSuite = async () => null;
  c.lireVerifAnnonce = async () => 'visible';
  // recreerVinted remplacé par SA règle de prix (la même que dans recreerVinted : prixAtelier, puis poserPrixRepub) ; rien d'autre.
  c.executerCommande = async (msg) => {
    vus.push(msg.id);
    const op = msg.prixOp || { pct: -10 }, p0 = prix[msg.id], pl = planchers[msg.id] || 0;
    const v = c.prixAtelier(p0, op, pl);
    c.poserPrixRepub(msg.id, p0, v, pl && c.prixAtelier(p0, op, 0) < v ? pl : null);
    return { accepte: true, etape: 'fait', nouvelId: '9' + msg.id };
  };
  for (let k = 0; k < 8; k++) { const a = F.store.vrmAtelierRepub; if (!a || a.etat !== 'cours') break; a.prochain = 0; await c.atelierRepubTick(T()); }
  const P = (F.store.vrmAtelierRepub || {}).paires || {};
  const tous = ids.every((id) => P[id] && P[id].etape === 'fait' && P[id].prixDe === prix[id] && P[id].prixA === (id === '4104' ? 48 : Math.round(prix[id] * 90) / 100));
  dit(vus.length === 5 && tous, `P1 les 5 articles portent prixDe / prixA (${ids.map((id) => P[id] ? `${P[id].prixDe}→${P[id].prixA}` : '—').join(', ')})`);
  dit(P['4104'] && P['4104'].plancher === 48 && ids.filter((id) => id !== '4104').every((id) => P[id] && P[id].plancher === undefined), 'P2 « plancher » seulement là où le plancher a tenu (4104 : 48 €)');
  // Un article qui n'est pas fait ne porte aucun prix (rien n'est parti).
  const G = fond({ vrmAtelierRepub: { v: 1, uid: UID, ids: ['4201'], i: 0, espacement: { mode: 'fixe', min: 0, max: 0 }, photo: null, options: { photos: true, titre: null, prix: { pct: -10 }, cloud: false, publier: true, delai: 0 }, reponses: {}, etat: 'cours', prochain: 0, lanceLe: T(), paires: {} } });
  const g = G.ctx; g.filePausee = c.filePausee; g.atelierVerifAvantSuite = c.atelierVerifAvantSuite;
  g.executerCommande = async (msg) => { g.poserPrixRepub(msg.id, 60, 54, null); return { accepte: true, etape: 'echec', code: 'refus', raison: 'refusé (banc)' }; };
  await g.atelierRepubTick(T());
  const q = ((G.store.vrmAtelierRepub || {}).paires || {})['4201'] || {};
  dit(q.etape === 'arret' && q.prixDe === undefined && q.prixA === undefined, 'P3 un article arrêté ne porte aucun prix (jamais un prix qui n’est pas parti)');
  // recreerVinted range bien le prix au moment de l'envoi (la règle que le faux ci-dessus rejoue).
  const src = require('fs').readFileSync(require('./_fond-vm.cjs').cheminSource(), 'utf8');
  const i = src.indexOf('async function recreerVinted('), j = src.indexOf('\nasync function ', i + 10);
  dit(/if \(msg\.prixOp\) poserPrixRepub\(id, prixBase, prix,/.test(src.slice(i, j)), 'P4 recreerVinted range l’ancien prix LU et le prix ENVOYÉ (poserPrixRepub)');
}
(async () => {
  for (const f of [p11, p12, p13, p14, p15, p16, pPrix]) { try { await f(); } catch (e) { ko++; console.log('  ❌ ' + f.name + ' a planté : ' + (e && e.stack || e).toString().split('\n').slice(0, 3).join(' | ')); } }
  console.log(`\n${ko ? '❌' : '✅'} audit-contresens-29dec : ${ok} ok, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
