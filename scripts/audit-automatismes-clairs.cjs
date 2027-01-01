#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
//  AUDIT — L'ÉCRAN « AUTOMATISMES », CLAIR ET ACCOMPAGNÉ (17 déc., automatismes-clairs-17dec)
//  Julien : « Les automatisations doivent être beaucoup plus claires, mieux, beaucoup plus accompagnées. »
//  L'écran DIT ce que chaque automatisme ferait maintenant : ce qu'il dit doit être EXACTEMENT ce que fera le moteur de
//  l'extension. On EXÉCUTE donc le vrai `background.js` (scripts/_fond-vm.cjs) :
//   A. l'aperçu de la baisse par règle (`baissesPrevues`, src/automatisations/regle.js) = la décision du vrai moteur
//      (`baisseDue`, `plancherBaisse`, `miseEnLigneMs` du background, annonce par annonce) sur des milliers d'annonces
//      inventées ; et le PLANCHER (prix mini, sinon achat + 10 %) n'est JAMAIS franchi : aucune baisse prévue sous lui,
//      aucune sans lui, aucune au-dessus du prix ; « sous le plancher » vaut toujours 0.
//   B. allumer passe par la règle d'écriture (`reglageAutoNormalise`) : sans SA confirmation, rien n'est écrit ; avec, l'état
//      relu est « allumé » ; éteindre est immédiat ; une demande refusée n'écrit RIEN.
//   C. les défauts ne bougent pas : tout est éteint sans réglage (sauf « retirée partout » sur Leboncoin, allumé par défaut
//      depuis le 9 déc. — la règle de l'extension) ; « masquer ailleurs » reste fixe (aucun interrupteur).
//   D. chaque automatisme a son nom, sa phrase courte, ce qu'il fait, son « Pourquoi ? » et ses gardes, dans les 5 langues.
//   E. l'écran se charge à la demande ; ses interrupteurs sont ceux du composant partagé (aucun `role="switch"` écrit ici).
//   --mutation : le plancher oublié, la confirmation sautée, un défaut allumé, l'import statique… ⇒ chaque contrôle ROUGE ; puis
//      chaque mutation de la partie TRACE (ci-dessous) relancée dans son arbre copié ⇒ ROUGE.
//  ── (17 déc., fusion avec #2066 « automatismes-clairs-13dec », son audit gardé EN ENTIER, chaque contrôle) LA TRACE ──
//   L. la liste fermée (src/automatisations/cles.js) : clés uniques et bien formées, groupes connus, chaque clé a SON nom et SA
//      phrase (≤ 8 mots) dans les 5 langues, chaque raison a son texte ; aucun défaut n'y est posé (rien n'est « allumé » ici) ;
//   T. le tableau tracé (src/automatisations/tableau.js, #2066 « A ») : trois états partout ; un geste n'est rattaché à un
//      automatisme QUE par SA clé (jamais par ressemblance) ; « rien fait encore » seulement quand sa source est lue et ne porte
//      rien ; une extension d'avant (auto sans clé) ⇒ « — » ; un arrêt plus récent que le dernier geste est dit ; un « sauté »
//      n'est pas un geste ; le résumé du jour ;
//   S. le serveur (api/_lib/securite-compte.js, EXÉCUTÉ) : `auto: '<clé>'` + `raison` ⇒ `cleAuto` et un code de la liste ;
//      Vestiaire, Leboncoin lus ; favoris du MODE AUTO seulement ; offres Leboncoin / Vestiaire JAMAIS avec leur titre ;
//   J. l'écran (#2066 « E ») : aucune animation, aucun texte en dur, le journal filtré est LE `JournalVrm` ;
//   X. la fusion : chaque automatisme de l'écran désigne au plus UNE clé de la liste fermée (`TRACE`), jamais une clé prêtée.
//  --mutation=<nom> (cle, ancien, jour, raison, titre, trace) : la partie TRACE seule, sur un arbre copié et muté ⇒ ROUGE.

//  Aucune donnée réelle : prix, fiches, dates et comptes sont inventés (le dépôt est public).
// ═══════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const lire = (r) => fs.readFileSync(path.join(RACINE, r), 'utf8');
const MUTATION = process.argv.includes('--mutation');
const MUT_TRACE = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

function alea(graine) { let s = graine >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const charger = (f) => import(pathToFileURL(f).href + '?v=' + Math.random());
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

async function verifier({ R: REG, sources, fond, textes }) {
  const res = [];
  const dit = (ok, quoi, detail) => { res.push({ ok: !!ok, quoi, detail }); };
  const { ctx } = fond;
  const X = alea(17122026);
  const T0 = Date.UTC(2026, 11, 17, 12, 0, 0);

  // ── A. L'aperçu de la baisse = le moteur ; le plancher jamais franchi ───────────────────────────────────────
  const ecarts = [], sous = [], sansPl = [], hausse = [];
  let prevues = 0, total = 0;
  for (let tour = 0; tour < 40; tour++) {
    const uid = String(100000 + tour);
    const regle = { pct: [5, 10, 15][Math.floor(X() * 3)], jours: [7, 14, 30][Math.floor(X() * 3)] };
    const items = [], fiches = {}, achats = {};
    for (let i = 0; i < 100; i++) {
      const id = String(4000000 + tour * 1000 + i);
      const prix = Math.round((2 + X() * 300) * 100) / 100;
      const age = X() * 60 * 864e5;
      items.push({ id, price: { amount: X() < 0.5 ? prix : prix.toFixed(2), currency_code: X() < 0.95 ? 'EUR' : 'GBP' }, created_at_ts: X() < 0.9 ? Math.floor((T0 - age) / 1000) : null });
      const t = X();
      if (t < 0.1) continue;   // sans fiche
      const num = 'K' + tour + '-' + i;
      if (t < 0.45) fiches[id] = { numero: num, min: (prix * (0.3 + X() * 1.0)).toFixed(2) };
      else if (t < 0.8) { fiches[id] = { numero: num }; achats[num] = Math.round(prix * (0.2 + X() * 1.0) * 100) / 100; }
      else fiches[id] = { numero: num };
      if (X() < 0.05) fiches[id].accountId = '999';
    }
    const lignes = REG.baissesPrevues({ items, fiches, achatParNum: achats, cmds: [], regle, uid, maintenant: T0 });
    for (const it of items) {
      const l = lignes.find((y) => y.id === it.id);
      const fiche = fiches[it.id];
      if (!fiche || (fiche.accountId != null && fiche.accountId !== uid) || it.price.currency_code !== 'EUR') continue;
      total++;
      const prixC = ctx.centimesPoses(it.price.amount);
      const pl = ctx.plancherBaisse(fiche, achats);
      const vrai = ctx.baisseDue({ prixC, depuis: Math.max(ctx.miseEnLigneMs(it), 0), regle, plancher: pl, maintenant: T0 });
      // La ligne de l'app pour MAINTENANT : `due` vrai ⇒ la même baisse ; sinon le même refus (ou « plus tard », trop tôt).
      const date = ctx.miseEnLigneMs(it) > 0;
      // Trop tôt pour le moteur : l'app montre la baisse À VENIR (ou ce qu'elle sera alors) — « pas maintenant » pour les deux.
      const app = !l ? { absente: true } : l.due ? { vouluC: l.vouluC } : (vrai.non === 'trop-tot' && date && l.non !== 'sans-date') ? { non: 'trop-tot' } : l.non ? { non: l.non } : { non: 'trop-tot' };
      const attendu = vrai.vouluC != null ? { vouluC: vrai.vouluC } : { non: vrai.non === 'trop-tot' && !date ? 'sans-date' : vrai.non };
      if (JSON.stringify(app) !== JSON.stringify(attendu)) ecarts.push({ id: it.id, app, attendu, l });
    }
    for (const l of lignes) {
      if (!Number.isInteger(l.vouluC)) continue;
      prevues++;
      if (!Number.isInteger(l.plancherC)) sansPl.push(l);
      else if (l.vouluC < l.plancherC) sous.push(l);
      if (!(l.vouluC < l.prixC)) hausse.push(l);
    }
    const r = REG.resumeBaisse(lignes);
    if (r.sousPlancher !== 0) sous.push({ resume: r });
  }
  dit(!ecarts.length && total > 2000, `A1 l'aperçu de la baisse = la décision du vrai background.js (baisseDue, plancherBaisse, miseEnLigneMs), ${total} annonces`, ecarts.slice(0, 3));
  dit(!sous.length && prevues > 300, `A2 aucune baisse prévue SOUS le plancher (prix mini, sinon achat + 10 %) — ${prevues} baisses prévues, « sous le plancher » = 0`, sous.slice(0, 3));
  dit(!sansPl.length, 'A3 aucune baisse prévue sans plancher (ni prix mini, ni prix d’achat ⇒ rien ne bouge)', sansPl.slice(0, 3));
  dit(!hausse.length, 'A4 une baisse prévue est toujours sous le prix actuel (jamais une hausse)', hausse.slice(0, 3));
  const plEcarts = [];
  for (let i = 0; i < 2000; i++) {
    const num = 'P' + i, f = X() < 0.4 ? { numero: num, min: X() < 0.1 ? 'abc' : (X() * 200).toFixed(2) } : X() < 0.5 ? { numero: num, buyPrice: X() < 0.5 ? (X() * 100).toFixed(1) : '' } : { numero: num };
    const ach = X() < 0.5 ? { [num]: Math.round(X() * 15000) / 100 } : {};
    const a = JSON.stringify(REG.plancherDe ? REG.plancherDe(f, ach) : null), b = JSON.stringify(ctx.plancherBaisse(f, ach));
    if (a !== b) plEcarts.push({ f, ach, a, b });
  }
  dit(!plEcarts.length, 'A5 le plancher dit par l’écran = `plancherBaisse` du vrai background.js (2 000 fiches)', plEcarts.slice(0, 3));

  // ── A6–A9 (29 déc., revue automatisations n° 0, 3, 5, 7, 8, 28) LES ENTRÉES DU MOTEUR : SA règle générale sur le prix de référence
  //    (`sansDe(m, refs.de(cle, prixC))` de regleBaisseTick), les annonces sans fiche, les baisses rangées, « vendue ailleurs ».
  {
    const ecartsR = []; let prevR = 0, sansFicheBaisse = 0;
    for (let tour = 0; tour < 30; tour++) {
      const uid = String(200000 + tour);
      const regle = { pct: [5, 10, 15][tour % 3], jours: [7, 14, 30][tour % 3] };
      const regleG = X() < 0.8 ? { v: 1, pct: 50 + Math.floor(X() * 50) } : null;
      const items = [], fiches = {}, refs = {};
      for (let i = 0; i < 80; i++) {
        const id = String(5000000 + tour * 1000 + i);
        const prix = Math.round((2 + X() * 300) * 100) / 100;
        items.push({ id, price: { amount: prix, currency_code: 'EUR' }, created_at_ts: Math.floor((T0 - X() * 60 * 864e5) / 1000) });
        if (X() < 0.3) refs['vinted:' + id] = Math.round(prix * 100 * (1 + X()));
        const t = X();
        if (t < 0.25) continue;   // sans fiche : SA règle générale vaut (27 déc.)
        fiches[id] = t < 0.45 ? { numero: 'R' + i, min: (prix * (0.3 + X())).toFixed(2) } : { numero: 'R' + i };
      }
      const lignes = REG.baissesPrevues({ items, fiches, cmds: [], regle, uid, maintenant: T0, regleGenerale: regleG, prixRefs: refs });
      for (const it of items) {
        const l = lignes.find((y) => y.id === it.id); const fiche = fiches[it.id] || {};
        const prixC = ctx.centimesPoses(it.price.amount);
        const pl = ctx.plancherBaisse(fiche, ctx.sansDe({ vrm_regle_prix: regleG }, ctx.prixReferenceDe(refs, 'vinted:' + it.id, prixC)));
        const vrai = ctx.baisseDue({ prixC, depuis: ctx.miseEnLigneMs(it), regle, plancher: pl, maintenant: T0 });
        // Trop tôt pour le moteur : l'app montre ce qu'il fera PLUS TARD (baisse à venir, ou au plancher alors) — « pas maintenant » pour les deux.
        const app = !l ? { absente: true } : l.due ? { vouluC: l.vouluC } : vrai.non === 'trop-tot' ? { non: 'trop-tot' } : l.non ? { non: l.non } : { non: 'trop-tot' };
        const attendu = vrai.vouluC != null ? { vouluC: vrai.vouluC } : { non: vrai.non };
        if (JSON.stringify(app) !== JSON.stringify(attendu)) ecartsR.push({ id: it.id, app, attendu });
        if (l && Number.isInteger(l.vouluC)) { prevR++; if (!fiches[it.id]) sansFicheBaisse++; }
      }
    }
    dit(!ecartsR.length && prevR > 200 && sansFicheBaisse > 10, `A6 SA règle générale posée, sans prix mini (et sans fiche) : l’aperçu = le vrai moteur (plancher sur le prix de référence) — ${prevR} baisses prévues dont ${sansFicheBaisse} sans fiche`, ecartsR.slice(0, 3));
    // Une règle générale, aucun prix mini : « des baisses prévues », jamais « aucune » (le scénario de la revue).
    const items1 = Array.from({ length: 40 }, (_, i) => ({ id: String(6000000 + i), price: { amount: 100, currency_code: 'EUR' }, created_at_ts: Math.floor((T0 - 20 * 864e5) / 1000) }));
    const r1 = REG.resumeBaisse(REG.baissesPrevues({ items: items1, fiches: {}, cmds: [], regle: { pct: 10, jours: 14 }, uid: '1', maintenant: T0, regleGenerale: { v: 1, pct: 80 }, prixRefs: null }));
    dit(r1.prevues === 40 && r1.maintenant === 40 && r1.sansPlancher === 0 && r1.sousPlancher === 0, 'A7 règle générale 80 %, aucun prix mini, 40 annonces de 20 j : 40 baisses dès aujourd’hui (pas « aucune », pas « sans plancher »)', r1);
    const rien = REG.resumeBaisse(REG.baissesPrevues({ items: items1, fiches: {}, cmds: [], regle: { pct: 10, jours: 14 }, uid: '1', maintenant: T0, regleGenerale: null, prixRefs: null }));
    dit(rien.prevues === 0 && rien.sansPlancher === 40, 'A7 ni règle générale ni prix mini : aucune baisse, 40 « sans plancher »', rien);
    // Les baisses rangées et « vendue ailleurs » (le moteur : `cmdPrixBloque`, `derniereBaissePrix`, `idsVenduesAilleurs`).
    const it8 = [{ id: '7000001', price: { amount: 100, currency_code: 'EUR' }, created_at_ts: Math.floor((T0 - 40 * 864e5) / 1000) }, { id: '7000002', price: { amount: 100, currency_code: 'EUR' }, created_at_ts: Math.floor((T0 - 40 * 864e5) / 1000) }, { id: '7000003', price: { amount: 100, currency_code: 'EUR' }, created_at_ts: Math.floor((T0 - 40 * 864e5) / 1000) }];
    const cm8 = [{ cle: 'vinted:7000001', etat: 'attente', demandeLe: String(T0 - 3600000) }, { cle: 'vinted:7000002', etat: 'fait', demandeLe: String(T0 - 2 * 864e5) }];
    const l8 = REG.baissesPrevues({ items: it8, fiches: {}, cmds: cm8, regle: { pct: 10, jours: 14 }, uid: '1', maintenant: T0, regleGenerale: { v: 1, pct: 50 }, venduesAilleurs: new Set(['7000003']) });
    const by = (id) => l8.find((x) => x.id === id) || {};
    dit(by('7000001').non === 'attente' && by('7000002').due === false && Number.isInteger(by('7000002').vouluC) && by('7000003').non === 'vendue-ailleurs',
      'A8 une baisse en attente bloque, une baisse faite il y a 2 j relance le délai, une annonce vendue ailleurs n’est jamais prévue', l8);
    // L'effet en chiffres et l'aperçu des offres : le plancher du moteur (règle générale), « Vendu ailleurs » sans liste complète ⇒ pas su.
    const st = { vinted_annonce_numeros: { 8000001: { numero: '1', price: 50 }, 8000002: { numero: '2', price: 40 } }, vrm_regle_prix: { v: 1, pct: 70 }, vinted_masquer_ailleurs: { v: 1, at: T0, items: [{ id: '1', uid: '1' }] } };
    const ld = (k, d) => (k in st ? st[k] : d);
    const efB = REG.effetAutomatisme(REG.automatisme('baisse'), { load: ld });
    const ofA = REG.apercuOffres(st.vinted_annonce_numeros, { regle: st.vrm_regle_prix, refs: null });
    const efM = REG.effetAutomatisme(REG.automatisme('masquer'), { load: ld });
    dit(efB && efB.n === 2 && ofA.acceptent === 2 && ofA.sans === 0 && efM && efM.pasSu === true, 'A9 règle générale posée : 2 articles avec plancher, 2 accepteraient une offre ; une liste « vendu ailleurs » pas complète ⇒ « pas su »', { efB, ofA, efM });
  }

  // ── B. Allumer = SA confirmation, par la règle d'écriture ──────────────────────────────────────────────────
  const uids = ['111', '222'];
  const comptes = uids.map((u) => ({ vinted_user_id: u }));
  const fautesB = [];
  for (const a of REG.AUTOMATISMES.filter((x) => x.reglage)) {
    const store = {}; let ecrit = 0;
    const load = (k, d) => (k in store ? store[k] : d);
    const save = (k, v) => { ecrit++; store[k] = v; };
    if (a.sorte === 'site') store[a.reglage] = { v: 1, leboncoin: false, vestiaire: false, at: 1 };
    const r1 = REG.ecrireBascule({ a, actif: true, uids, confirme: false, load, save, maintenant: T0 });
    if (r1 !== 'confirmation' || ecrit) fautesB.push({ a: a.cle, etape: 'sans confirmation', r1, ecrit });
    const r2 = REG.ecrireBascule({ a, actif: true, uids, regle: { pct: 10, jours: 30 }, confirme: true, load, save, maintenant: T0 });
    const e2 = REG.etatAutomatisme(a, { load, comptes });
    if (r2 !== '' || e2.actif !== true || (a.sorte === 'compte' && e2.on !== 2)) fautesB.push({ a: a.cle, etape: 'confirmé', r2, e2 });
    if (a.reglage === 'vinted_baisse_regle') { const c = store[a.reglage].comptes['111']; if (!c || c.pct !== 10 || c.jours !== 30) fautesB.push({ a: a.cle, etape: 'pct/jours', c }); }
    const r3 = REG.ecrireBascule({ a, actif: false, uids, confirme: false, load, save, maintenant: T0 });
    const e3 = REG.etatAutomatisme(a, { load, comptes });
    if (r3 !== '' || e3.actif !== false) fautesB.push({ a: a.cle, etape: 'éteint', r3, e3 });
  }
  dit(!fautesB.length, `B1 chaque interrupteur : allumer sans SA confirmation n’écrit RIEN ; confirmé ⇒ allumé relu ; éteindre ⇒ éteint, tout de suite (${REG.AUTOMATISMES.filter((x) => x.reglage).length} automatismes)`, fautesB.slice(0, 3));
  {
    const a = REG.automatisme('baisse'); const store = {}; let ecrit = 0;
    const r = REG.ecrireBascule({ a, actif: true, uids: ['111', 'pas-un-compte'], regle: { pct: 12, jours: 30 }, confirme: true, load: (k, d) => (k in store ? store[k] : d), save: () => { ecrit++; }, maintenant: T0 });
    dit(r && r !== '' && !ecrit, 'B2 une demande refusée (12 %, hors des bornes) n’écrit RIEN, sur aucun compte', { r, ecrit });
  }

  // ── C. Les défauts ne bougent pas ──────────────────────────────────────────────────────────────────────────
  const vide = (k, d) => d;
  const etats = Object.fromEntries(REG.AUTOMATISMES.map((a) => [a.cle, REG.etatAutomatisme(a, { load: vide, comptes })]));
  // (28 déc.) « Retrait sur eBay » est montré à côté des autres sites : SON défaut est celui du 9 déc. (`vrm_ebay_retrait_auto` absent =
  // allumé, src/ecrans/Ebay.jsx) — aucun défaut ne change, il est seulement DIT ici.
  const allumesDefaut = Object.entries(etats).filter(([k, e]) => e.actif === true && !['masquer', 'retirerLbc', 'retirerEbay'].includes(k)).map(([k]) => k);
  dit(!allumesDefaut.length && etats.retirerLbc.actif === true && etats.retirerVc.actif === false && etats.retirerEbay.actif === true && etats.offres.actif === false && etats.baisse.actif === false
    && REG.etatAutomatisme(REG.automatisme('retirerEbay'), { load: (k, d) => (k === 'vrm_ebay_retrait_auto' ? false : d), comptes }).actif === false,
    'C1 sans réglage, tout est éteint (sauf « retirée partout » sur Leboncoin et le retrait eBay, allumés par défaut depuis le 9 déc. ; SON « false » éteint eBay)', { allumesDefaut, retirerLbc: etats.retirerLbc, retirerVc: etats.retirerVc, retirerEbay: etats.retirerEbay });
  dit(REG.automatisme('masquer').sorte === 'fixe' && !REG.automatisme('masquer').reglage, 'C2 « masquer ailleurs » reste fixe (aucun réglage, aucun interrupteur : décision du 19 nov.)');
  const sv = REG.etatAutomatisme(REG.automatisme('favorisAuto'), { load: vide, comptes, serveur: {} });
  dit(sv.actif === null, 'C3 le mode automatique des favoris pas lu ⇒ « pas su », jamais « éteint »', sv);

  // ── D. Les mots, dans les cinq langues ────────────────────────────────────────────────────────────────────
  const gardes = {}; const mG = /const GARDES = \{([^}]*)\}/.exec(sources.feuille);
  if (mG) for (const p of mG[1].split(',')) { const [k, v] = p.split(':').map((x) => x.trim()); if (k) gardes[k] = Number(v); }
  const manque = [];
  for (const l of LANGUES) {
    for (const a of REG.AUTOMATISMES) {
      const cles = ['t', 'court', 'fait', 'pq'].map((x) => `ac.a.${a.cle}.${x}`);
      for (let i = 1; i <= (gardes[a.cle] || 0); i++) cles.push(`ac.a.${a.cle}.g${i}`);
      for (const c of cles) if (!textes[l][c]) manque.push(l + ':' + c);
    }
    for (const g of ['auto.g.favoris', 'auto.g.offres', 'auto.g.baisse', 'auto.g.apresvente', 'ac.g.ailleurs']) if (!textes[l][g]) manque.push(l + ':' + g);
  }
  dit(!manque.length && Object.keys(gardes).length >= 13, `D1 chaque automatisme : nom, phrase, ce qu’il fait, « Pourquoi ? » et ses gardes, en ${LANGUES.length} langues`, manque.slice(0, 6));
  const paire = [];
  for (const [c, v] of Object.entries(textes.fr)) if (/^ac\.(a|e|f|g|v|journal|refus|pq|chapeau)\b/.test(c) && /\bpaires?\b/i.test(v)) paire.push(c);
  dit(!paire.length, 'D2 on dit « article », jamais « paire »', paire);

  // ── E. Chargé à la demande ; le composant partagé ─────────────────────────────────────────────────────────
  const App = sansCom(sources.app);
  dit(!/^import\s+\{?\s*EcranAutomatismes/m.test(App) && /aLaDemande\(\(\) => import\('\.\/automatisations\/EcranAutomatismes\.jsx'\)\)/.test(App),
    'E1 l’écran « Automatismes » est chargé à la demande (rien dans le premier chargement)');
  const ecr = sansCom(sources.ecran + sources.feuille);
  dit(!/role=["']switch["']/.test(ecr) && /interrupteur=\{/.test(ecr), 'E2 ses interrupteurs sont ceux du composant partagé (`Rangee interrupteur`), aucun `role="switch"` écrit ici');
  return res;
}


// ═══ LA TRACE (#2066) — exécutée sur `racine` (le dépôt, ou l'arbre copié et muté de --mutation=<nom>) ═══
const MUTS_TRACE = ['cle', 'ancien', 'jour', 'raison', 'titre', 'trace'];
function arbreMute(MUT) {
  const os = require('os');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'autoclair-mut-'));
  for (const d of ['api', 'src']) fs.cpSync(path.join(RACINE, d), path.join(tmp, d), { recursive: true });
  fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules'));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const remplace = (f, a, b) => { const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + a); process.exit(2); } fs.writeFileSync(p, s.replace(a, b)); };
  if (MUT === 'cle') remplace('src/automatisations/tableau.js', "e.cleAuto === a.cle && e.type !== 'auto_arret' && e.resultat !== 'saute'", "(e.cleAuto === a.cle || (e.auto && a.sortes.includes(e.type))) && e.type !== 'auto_arret' && e.resultat !== 'saute'");
  if (MUT === 'ancien') remplace('src/automatisations/tableau.js', "e.source === 'extension' && e.auto === true && !e.cleAuto", 'false');
  if (MUT === 'jour') remplace('src/automatisations/tableau.js', "if (!e || e.resultat !== 'ok' || e.type === 'auto_arret' ||", "if (!e || e.type === 'auto_arret' ||");
  if (MUT === 'raison') remplace('api/_lib/securite-compte.js', "return m && raisonAutoValide(m) ? m : 'autre';", 'return m || s;');
  if (MUT === 'titre') remplace('api/_lib/securite-compte.js', "const ev = { at, type, site: e.site, compte, cle: {}, resultat, source: 'oas', auto: true, cleAuto: 'offres_sites' };", "const ev = { at, type, site: e.site, compte, cle: {}, resultat, source: 'oas', auto: true, cleAuto: 'offres_sites', titre: e.titre };");
  if (MUT === 'trace') remplace('src/automatisations/regle.js', "refus: null,", "refus: 'offres_accepter',");
  return tmp;
}
async function partieTrace(racine) {
  let ok = 0, ko = 0;
  const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };
  const imp = (f) => import('file://' + path.join(racine, f) + '?v=' + Math.random());
  const RACINE_T = racine;
  const NAV = 'abcdef0123456789';
  const K = await imp('src/automatisations/cles.js');
  const TB = await imp('src/automatisations/tableau.js');
  const S = await imp('api/_lib/securite-compte.js');
  const langues = {};
  for (const l of ['fr', 'en', 'es', 'it', 'de']) langues[l] = (await imp(`src/i18n/langues/${l}/automatismesClairs.js`)).default;

  // ── L. la liste fermée ──
  const cles = K.CLES_AUTO.map((a) => a.cle);
  dit(cles.length >= 20 && new Set(cles).size === cles.length && cles.every((k) => /^[a-z0-9_]{2,24}$/.test(k)), 'L1 clés uniques et bien formées', cles);
  dit(K.CLES_AUTO.every((a) => K.GROUPES_AUTO.includes(a.groupe) && Array.isArray(a.sites) && a.sites.length && a.sites.every((s) => ['vinted', 'leboncoin', 'vestiaire', 'ebay'].includes(s))), 'L2 chaque automatisme a un groupe connu et ses sites');
  const manque = [];
  for (const [l, T] of Object.entries(langues)) {
    for (const a of K.CLES_AUTO) for (const k of ['autoCle.' + a.cle, 'autoCle.' + a.cle + '.p']) if (!T[k]) manque.push(l + ':' + k);
    for (const r of K.RAISONS_AUTO) if (!T['autoRaison.' + r]) manque.push(l + ':autoRaison.' + r);
    for (const g of K.GROUPES_AUTO) if (!T['autoGrp.' + g]) manque.push(l + ':autoGrp.' + g);
  }
  dit(!manque.length, 'L3 chaque clé, groupe et raison a son texte dans les 5 langues', manque.slice(0, 8));
  const longues = K.CLES_AUTO.filter((a) => String(langues.fr['autoCle.' + a.cle + '.p'] || '').trim().split(/\s+/).length > 8).map((a) => a.cle);
  dit(!longues.length, 'L4 une phrase de 8 mots au plus par automatisme', longues);
  dit(!/actif\s*:\s*true|defaut/i.test(fs.readFileSync(path.join(RACINE_T, 'src/automatisations/cles.js'), 'utf8').replace(/\/\/.*$/gm, '')), 'L5 la liste ne pose AUCUN défaut (rien n’y est allumé)');
  const moteurs = Object.values(K.CLE_MOTEUR_EBAY);
  dit(moteurs.every((k) => cles.includes(k)), 'L6 chaque moteur eBay a sa clé dans la liste', moteurs);

  // ── T. le tableau tracé (#2066 « A ») ──
  const rang = (g, k) => g.flatMap((x) => x.rangees).find((r) => r.a.cle === k);
  const t0 = Date.parse('2026-12-13T10:00:00Z');
  const g0 = TB.tableauAutomatismes({ journal: undefined, etatsAuto: undefined, load: () => null, bleam: null });
  dit(rang(g0, 'ebay_baisse').dernier === undefined && rang(g0, 'ebay_baisse').etat === undefined, 'T1 en cours de lecture ⇒ `undefined` (« lecture… »), jamais « rien »');
  const gN = TB.tableauAutomatismes({ journal: null, etatsAuto: null, load: () => null, bleam: null });
  dit(rang(gN, 'offres_accepter').dernier === null && rang(gN, 'favoris_messages').etat === null, 'T2 journal pas lu ⇒ « — » (null)');
  // Un geste de l'extension SANS clé (une sorte qui pourrait être la sienne) : jamais rattaché.
  const jSans = { evenements: [{ at: t0, type: 'offre_acceptee', site: 'vinted', source: 'extension', auto: true, resultat: 'ok' }], pasLu: [] };
  const gS = TB.tableauAutomatismes({ journal: jSans, load: () => null, bleam: null });
  dit(rang(gS, 'offres_accepter').dernier === null, 'T3 un geste auto SANS clé (extension d’avant) n’est rattaché à rien ⇒ « — », pas « rien fait encore »', rang(gS, 'offres_accepter').dernier);
  dit(rang(gS, 'ebay_baisse').dernier === false, 'T4 une source lue sans geste de CET automatisme ⇒ « rien fait encore » (false, jamais 0)', rang(gS, 'ebay_baisse').dernier);
  const jAvec = { evenements: [
    { at: t0 + 3000, type: 'auto_arret', cleAuto: 'offres_accepter', raison: 'captcha', source: 'extension', site: 'vinted', auto: true, resultat: 'pause' },
    { at: t0 + 2000, type: 'offre_acceptee', cleAuto: 'offres_accepter', source: 'extension', site: 'vinted', auto: true, resultat: 'ok', prix: { p: 52 } },
    { at: t0 + 1000, type: 'baisse_prix', cleAuto: 'prix_baisse', source: 'extension', site: 'vinted', auto: true, resultat: 'ok' },
    { at: t0 + 4000, type: 'ebay_auto', cleAuto: 'ebay_offres', source: 'ebay_automatismes', site: 'ebay', auto: true, resultat: 'saute', raison: 'sans_plancher' },
  ], pasLu: [] };
  const gA = TB.tableauAutomatismes({ journal: jAvec, load: () => null, bleam: null });
  const ra = rang(gA, 'offres_accepter');
  dit(ra.dernier && ra.dernier.at === t0 + 2000 && ra.arret && ra.arret.raison === 'captcha', 'T5 le dernier geste PAR SA CLÉ, et l’arrêt plus récent (vérification de Vinted) est dit', { d: ra.dernier, a: ra.arret });
  dit(rang(gA, 'offres_paliers').dernier === false, 'T6 un geste d’un AUTRE automatisme (même famille) n’est jamais prêté', rang(gA, 'offres_paliers').dernier);
  dit(rang(gA, 'ebay_offres').dernier === false, 'T7 un « sauté » n’est pas un geste', rang(gA, 'ebay_offres').dernier);
  const jRepris = { evenements: [{ ...jAvec.evenements[1], at: t0 + 5000 }, jAvec.evenements[0]], pasLu: [] };
  dit(rang(TB.tableauAutomatismes({ journal: jRepris, load: () => null }), 'offres_accepter').arret === null, 'T8 un geste plus récent que l’arrêt ⇒ plus d’arrêt affiché');
  const gPL = TB.tableauAutomatismes({ journal: { evenements: [], pasLu: ['extension'] }, load: () => null });
  dit(rang(gPL, 'offres_accepter').dernier === null && rang(gPL, 'ebay_baisse').dernier === false, 'T9 la source de CET automatisme pas lue ⇒ « — » ; une autre lue ⇒ « rien fait encore »');
  const reg = { vinted_offres_auto: true, vrm_retirer_partout_reglage: { leboncoin: false }, vrm_ebay_retrait_auto: undefined };
  const load = (k, d) => (Object.prototype.hasOwnProperty.call(reg, k) && reg[k] !== undefined ? reg[k] : d);
  const gR = TB.tableauAutomatismes({ journal: jAvec, load, bleam: (s) => s === 'msgVente' });
  dit(rang(gR, 'offres_accepter').etat === true && rang(gR, 'retirer_partout').etat === false && rang(gR, 'ebay_retrait').etat === true && rang(gR, 'av_msg_vente').etat === true && rang(gR, 'av_eval5').etat === false && rang(gR, 'masquer_ailleurs').etat === 'toujours' && rang(gR, 'offres_sites').etat === null,
    'T10 l’état LU : clé posée, défaut allumé (retrait eBay) vs SON « false », section bleam, « toujours », pas lisible ⇒ « — »',
    ['offres_accepter', 'retirer_partout', 'ebay_retrait', 'av_msg_vente', 'av_eval5', 'masquer_ailleurs', 'offres_sites'].map((k) => k + ':' + rang(gR, k).etat));
  dit(TB.depuis(t0 - 12 * 60000, t0).u === 'min' && TB.depuis(t0 - 12 * 60000, t0).n === 12 && TB.depuis(null, t0) === null, 'T11 « il y a 12 min » en nombres ; heure pas lue ⇒ null');

  // Le résumé du jour (jour de Paris) et l'arrêt de TOUT le compte.
  const midi = Date.parse('2026-12-13T11:00:00Z');
  const jJ = { evenements: [
    { at: midi - 60000, cleAuto: 'favoris_messages', resultat: 'ok', type: 'favori' },
    { at: midi - 120000, cleAuto: 'favoris_messages', resultat: 'ok', type: 'favori' },
    { at: midi - 180000, cleAuto: 'offres_accepter', resultat: 'ok', type: 'offre_acceptee' },
    { at: midi - 240000, cleAuto: 'ebay_offres', resultat: 'saute', type: 'ebay_auto' },
    { at: midi - 300000, cleAuto: 'offres_accepter', resultat: 'refuse', type: 'auto_refus' },
    { at: Date.parse('2026-12-12T22:30:00Z'), cleAuto: 'prix_baisse', resultat: 'ok', type: 'baisse_prix' },   // 23 h 30 à Paris, la veille
    { at: midi - 360000, auto: true, resultat: 'ok', type: 'offre_acceptee' },
  ], pasLu: [] };
  const rj = TB.resumeDuJour(jJ, midi);
  dit(JSON.stringify(rj) === JSON.stringify([{ cle: 'favoris_messages', n: 2 }, { cle: 'offres_accepter', n: 1 }]), 'T12 résumé du jour : gestes FAITS aujourd’hui (Paris) par SA clé — ni sauté, ni refus, ni la veille, ni sans clé', rj);
  dit(TB.resumeDuJour(undefined) === undefined && TB.resumeDuJour(null) === null && JSON.stringify(TB.resumeDuJour({ evenements: [], pasLu: [] }, midi)) === '[]', 'T13 résumé : en cours / pas lu / rien fait — trois états, jamais « 0 »');
  const jT = { evenements: [{ at: t0 + 9000, type: 'auto_arret', cleAuto: '*', site: 'vinted', raison: 'tout_arrete', source: 'extension', resultat: 'pause' }], pasLu: [] };
  const gT = TB.tableauAutomatismes({ journal: jT, load: () => null });
  dit(rang(gT, 'offres_accepter').arret && rang(gT, 'offres_accepter').arret.raison === 'tout_arrete' && !rang(gT, 'ebay_baisse').arret, 'T14 « tout arrêté » sur le compte vaut pour les automatismes de l’extension, pas pour eBay (serveur)');

  // ── S. le serveur ──
  const ext = S.evenementsExtension([
    { id: 'journal_vrm_123_' + NAV, e: [
      { t: t0, s: 'offre_acceptee', a: '5', p: 52, auto: 'offres_accepter' },
      { t: t0 + 1, s: 'contre_offre', a: '6', auto: 'pas_une_cle' },
      { t: t0 + 2, s: 'auto_arret', auto: 'offres_paliers', raison: 'captcha' },
      { t: t0 + 3, s: 'auto_arret', raison: 'captcha' },
      { t: t0 + 4, s: 'baisse_prix', a: '7', de: 60, vers: 54, auto: true },
    ] },
    { id: 'journal_vc_moncompte_' + NAV, e: [{ t: t0 + 5, s: 'offre_refusee', auto: 'offres_accepter', raison: 'mot-inconnu' }] },
  ]);
  const e1 = ext.find((e) => e.cle.item === '5'), e2 = ext.find((e) => e.cle.item === '6'), e5 = ext.find((e) => e.cle.item === '7');
  dit(e1 && e1.cleAuto === 'offres_accepter' && e1.auto === true && e1.prix.p === 52, 'S1 `auto: \'<clé>\'` ⇒ cleAuto + auto, le prix gardé', e1);
  dit(e2 && e2.auto === true && !e2.cleAuto, 'S2 une clé inconnue ⇒ auto sans clé (jamais inventée)', e2);
  const arrets = ext.filter((e) => e.type === 'auto_arret');
  dit(arrets.length === 1 && arrets[0].cleAuto === 'offres_paliers' && arrets[0].raison === 'captcha' && arrets[0].resultat === 'pause', 'S3 un arrêt nommé est noté (pause, captcha) ; un arrêt sans automatisme ne dit rien', arrets);
  dit(e5 && e5.auto === true && !e5.cleAuto, 'S4 l’ancien `auto: true` reste lu (extension d’avant)', e5);
  const vc = ext.find((e) => e.site === 'vestiaire');
  dit(vc && vc.compte === 'vc:moncompte' && vc.raison === 'autre', 'S5 Vestiaire lu (`journal_vc_*`, compte vc:) ; un mot inconnu ⇒ « autre raison »', vc);
  dit(S.raisonAuto('sans-plancher') === 'sans_plancher' && S.raisonAuto('vinted_robot') === 'captcha' && S.raisonAuto('nimporte') === 'autre' && S.raisonAuto('') === null, 'S6 les mots des sources ramenés à UN code de la liste');
  const fav = S.evenementsJournal({ favoris: [{ compte: '123', jobs: [
    { etat: 'envoye', envoyeLe: t0, itemId: '8', auto: true },
    { etat: 'envoye', envoyeLe: t0, itemId: '9' },
    { etat: 'refuse', traiteLe: t0, itemId: '10', auto: true, raison: 'vinted_robot' },
  ] }] });
  const f8 = fav.find((e) => e.cle.item === '8'), f9 = fav.find((e) => e.cle.item === '9'), f10 = fav.find((e) => e.cle.item === '10');
  dit(f8 && f8.cleAuto === 'favoris_messages' && f9 && !f9.cleAuto && !f9.auto && f10 && f10.raison === 'captcha', 'S7 favoris : le MODE AUTO porte sa clé (et la raison d’un refus) ; SON clic n’est pas un automatisme', [f8, f9, f10]);
  const oas = S.evenementsOffresSites([{ id: 'oas_journal_' + NAV, e: [
    { t: t0, site: 'leboncoin', compte: 'lbc1', quoi: 'accepter', etat: 'fait', p: 4500, titre: 'Paire inventée' },
    { t: t0 + 1, site: 'vestiaire', compte: 'vc1', quoi: 'contrer', etat: 'ecarte', p: 3000, vers: 4000, raison: 'plafond', titre: 'Autre paire' },
    { t: t0 + 2, site: 'leboncoin', compte: 'lbc1', quoi: 'accepter', etat: 'note', p: 4500 },
  ] }]);
  dit(oas.length === 2 && oas[0].cleAuto === 'offres_sites' && oas[0].prix.p === 45 && oas[1].resultat === 'saute' && !/inventée|Autre paire/.test(JSON.stringify(oas)), 'S8 offres Leboncoin / Vestiaire : clé, prix, sauté dit ; « noté » n’est pas un geste ; JAMAIS le titre', oas);
  const ret = S.evenementsJournal({ ebayRetraits: [{ compte: 'principal', items: [{ at: t0, sku: 'VRM-12' }] }] });
  dit(ret[0] && ret[0].cleAuto === 'ebay_retrait', 'S9 le retrait eBay automatique porte `ebay_retrait`', ret[0]);

  const lbc = S.evenementsExtension([{ id: 'journal_lbc_moncompte_' + NAV, e: [
    { t: t0, s: 'retiree', auto: 'retirer_partout' }, { t: t0 + 1, s: 'auto_refus', auto: 'prix_baisse', raison: 'sous_plancher' }, { t: t0 + 2, s: 'auto_arret', auto: '*', raison: 'tout_arrete' }] }]);
  dit(lbc.length === 3 && lbc.every((e) => e.site === 'leboncoin' && e.compte === 'lbc:moncompte') && lbc.find((e) => e.type === 'auto_refus').resultat === 'refuse' && lbc.find((e) => e.type === 'auto_arret').cleAuto === '*',
    'S10 Leboncoin (`journal_lbc_*`) lu ; un refus de garde dit « refusé » avec sa raison ; un arrêt de tout le compte (`*`) gardé', lbc);

  // ── J. l'écran : la trace et LE journal filtré (#2066 « E ») ──
  const ecran = fs.readFileSync(path.join(RACINE_T, 'src/automatisations/EcranAutomatismes.jsx'), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  dit(!/transition|animation|@keyframes|animate\(|requestAnimationFrame/i.test(ecran), 'J1 aucune animation sur l’écran');
  const enDur = (ecran.replace(/=>|>=|\s>\s/g, ' ').match(/>\s*[A-Za-zÀ-ÿ][^<>{}]{2,}</g) || []).filter((x) => !/^>\s*$/.test(x));
  dit(!enDur.length, 'J2 aucun texte visible en dur (tout passe par tr())', enDur);
  dit(/import\('\.\.\/ecrans\/Reglages\.jsx'\)[\s\S]*JournalVrm/.test(ecran) && /<JournalVrm auto=\{ouvert\.cle\}/.test(ecran), 'J3 le journal filtré est LE journal (`JournalVrm` de Réglages), pas un second');
  const reglages = fs.readFileSync(path.join(RACINE_T, 'src/ecrans/Reglages.jsx'), 'utf8');
  dit(/export function JournalVrm\(\{ auto = null[,}]/.test(reglages) && /filtrerJournal\(tousEv, \{ compte, type, auto \}\)/.test(reglages), 'J4 `JournalVrm` filtre sur la clé de l’automatisme');
  // (29 déc., revue n° 10) Ouvert depuis « Aujourd'hui : N » : la période du jour et les gestes FAITS seulement (la règle de resumeDuJour).
  dit(/<ResumeJour jour=\{jour\} ouvrir=\{\(k\) => setOuvert\(\{ cle: k, jour: true \}\)\}/.test(ecran) && /periode=\{ouvert\.jour \? 'jour' : 'semaine'\} faitSeul=\{ouvert\.jour === true\}/.test(ecran)
    && /\.filter\(\(e\) => !faitSeul \|\| \(e && e\.resultat === 'ok' && e\.type !== 'auto_arret'\)\)/.test(reglages), 'J5 « Aujourd’hui : N » ouvre le journal DU JOUR, gestes faits seulement (la liste = le chiffre)');


  // ── X. la fusion (17 déc.) : la trace de chaque automatisme de l'écran, par UNE clé de la liste fermée ──
  const RG = await imp('src/automatisations/regle.js');
  const vals = Object.values(RG.TRACE).filter(Boolean);
  dit(RG.AUTOMATISMES.every((a) => Object.prototype.hasOwnProperty.call(RG.TRACE, a.cle)) && vals.every((k) => cles.includes(k)) && new Set(vals).size === vals.length,
    'X1 chaque automatisme de l’écran désigne au plus UNE clé de la liste fermée, jamais une clé prêtée à deux', RG.TRACE);
  const ecranX = fs.readFileSync(path.join(RACINE_T, 'src/automatisations/EcranAutomatismes.jsx'), 'utf8');
  dit(/trace=\{traceDe\(aGuide\)\}/.test(ecranX) && /<ResumeJour jour=\{jour\}/.test(ecranX), 'X2 l’écran gardé (#2157) porte la trace de #2066 : « Aujourd’hui » en tête, le dernier geste dans la feuille');
  return { ok, ko };
}

(async () => {
  if (MUT_TRACE) {   // la partie TRACE seule, sur l'arbre muté (#2066)
    if (!MUTS_TRACE.includes(MUT_TRACE)) { console.log('mutation inconnue : ' + MUT_TRACE); process.exit(2); }
    const arbre = arbreMute(MUT_TRACE);
    const r = await partieTrace(arbre);
    try { fs.rmSync(arbre, { recursive: true, force: true }); } catch (_) {}
    console.log(`\n${r.ok} ✅ · ${r.ko} ❌ (mutation ${MUT_TRACE})`);
    process.exit(r.ko ? 1 : 0);
  }
  const fond = faireFond({});
  const sources = { app: lire('src/App.jsx'), ecran: lire('src/automatisations/EcranAutomatismes.jsx'), feuille: lire('src/automatisations/FeuilleGuide.jsx') };
  const textes = {};
  for (const l of LANGUES) textes[l] = Object.assign({}, (await charger(path.join(RACINE, 'src/i18n/langues', l, 'automatismesClairs.js'))).default, (await charger(path.join(RACINE, 'src/i18n/langues', l, 'uneVerite.js'))).default);
  const fichier = path.join(RACINE, 'src/automatisations/regle.js');
  const R = await charger(fichier);
  const RA = await charger(path.join(RACINE, 'src/reglesAuto.js'));
  const avecPl = (m) => Object.assign({}, m, { plancherDe: RA.plancherBaisse });
  const res = await verifier({ R: avecPl(R), sources, fond, textes });
  let rouges = 0;
  for (const r of res) { console.log((r.ok ? '✅ ' : '❌ ') + r.quoi); if (!r.ok) { rouges++; if (r.detail) console.log('   ', JSON.stringify(r.detail).slice(0, 600)); } }
  console.log('── la trace (#2066) ──');
  const tr0 = await partieTrace(RACINE);
  rouges += tr0.ko;

  if (MUTATION) {
    const src = fs.readFileSync(fichier, 'utf8');
    const mutations = [
      { nom: 'la baisse prévue sans le plancher', de: 'out.push({ id, num, prixC, vouluC: due.vouluC,', vers: 'out.push({ id, num, prixC, vouluC: Math.floor(prixC * (100 - regle.pct) / 100 / 100) * 100,', attend: /^A[12]/ },
      { nom: 'le plancher pris sans le prix d’achat', de: 'const plancher = plancherBaisse(fiche, avecRegle ?', vers: 'const plancher = plancherBaisse(fiche, false ?', attend: /^A[67]/ },
      { nom: '(29 déc.) le plancher pris sur la table des achats (avant la revue)', de: '{ prixC: prixReferenceDe(refs, cle, prixC), regle: regleGenerale || null } : achatParNum', vers: 'achatParNum : achatParNum', attend: /^A[67]/ },
      { nom: '(29 déc.) une annonce sans fiche jamais baissée (avant la revue)', de: "if ((!fiche0 || typeof fiche0 !== 'object') && !avecRegle)", vers: "if ((!fiche0 || typeof fiche0 !== 'object'))", attend: /^A[67]/ },
      { nom: '(29 déc.) vendue ailleurs oubliée', de: "if (vendues && vendues.has(id))", vers: "if (false)", attend: /^A8/ },
      { nom: '(29 déc.) baisses rangées ignorées', de: "const lies = cs.filter((c) => c && c.cle === cle);", vers: "const lies = [];", attend: /^A8/ },
      { nom: '(29 déc.) effet sans la règle générale', de: "return plancherBaisse(f, { prixC: prixReferenceDe(", vers: "return plancherBaisse(f, null) && ({ prixC: prixReferenceDe(", attend: /^A9/ },
      { nom: '(29 déc.) « vendu ailleurs » sans couverture', de: "const manque = (l) => (couverte(l) ?", vers: "const manque = (l) => (true ?", attend: /^A9/ },
      { nom: 'la confirmation sautée', de: 'const r = reglageAutoNormalise(d.cle, dem, actuelle, confirme === true, maintenant);', vers: 'const r = reglageAutoNormalise(d.cle, dem, actuelle, true, maintenant);', attend: /^B1/ },
      { nom: 'une écriture partielle sur refus', de: "    if (!r.ok) return r.code || 'refus';", vers: "    if (!r.ok) { save(d.cle, actuelle); return r.code || 'refus'; }", attend: /^B2/ },
      { nom: 'les offres allumées par défaut', de: "const v = lireSur(load, a.reglage, a.reglage === 'vinted_offres_auto' ? false : null);", vers: "const v = lireSur(load, a.reglage, a.reglage === 'vinted_offres_auto' ? true : null);", attend: /^C1/ },
      { nom: 'favoris pas lus dits « éteints »', de: "return { actif: uids.length && lus.every((v) => v === false) ? false : null, on: 0, sur: uids.length };", vers: 'return { actif: false, on: 0, sur: uids.length };', attend: /^C3/ },
      { nom: 'l’écran importé au démarrage', app: true, attend: /^E1/ },
      { nom: 'un interrupteur écrit à la main', ecran: true, attend: /^E2/ },
      { nom: 'une garde manquante (allemand)', textes: true, attend: /^D1/ },
    ];
    for (const mu of mutations) {
      let Rm = R; const sm = Object.assign({}, sources); let tm = textes;
      if (mu.de) {
        if (!src.includes(mu.de)) { console.log(`❌ mutation « ${mu.nom} » : le texte à muter est introuvable`); rouges++; continue; }
        const tmp = path.join(path.dirname(fichier), `.regle-mutant-${process.pid}.js`);
        fs.writeFileSync(tmp, src.replace(mu.de, mu.vers));
        try { Rm = await charger(tmp); } finally { fs.unlinkSync(tmp); }
      } else if (mu.app) sm.app = "import { EcranAutomatismes } from './automatisations/EcranAutomatismes.jsx';\n" + sources.app.replace("aLaDemande(() => import('./automatisations/EcranAutomatismes.jsx'))", 'null');
      else if (mu.ecran) sm.ecran = sources.ecran + '\n<button role="switch" aria-checked="true"/>\n';
      else if (mu.textes) { tm = Object.assign({}, textes, { de: Object.assign({}, textes.de) }); delete tm.de['ac.a.baisse.g1']; }
      const r = await verifier({ R: avecPl(Rm), sources: sm, fond, textes: tm });
      const rouge = r.filter((x) => !x.ok && mu.attend.test(x.quoi));
      if (rouge.length) console.log(`✅ mutation « ${mu.nom} » ⇒ rouge (${rouge.map((x) => x.quoi.slice(0, 2)).join(', ')})`);
      else { console.log(`❌ mutation « ${mu.nom} » : aucun contrôle ne rougit`); rouges++; }
    }
  }
  if (MUTATION) {   // chaque mutation de la TRACE (#2066), dans son arbre copié, doit rougir
    const { spawnSync } = require('child_process');
    for (const m of MUTS_TRACE) {
      const p = spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
      const rouge = p.status === 1 && /❌/.test(p.stdout || '');
      if (rouge) console.log(`✅ mutation trace « ${m} » ⇒ rouge (${((p.stdout || '').match(/❌ (\w+)/g) || []).slice(0, 3).map((x) => x.slice(2)).join(', ')})`);
      else { console.log(`❌ mutation trace « ${m} » : aucun contrôle ne rougit (statut ${p.status})`); rouges++; }
    }
  }
  console.log(rouges ? `\n❌ audit-automatismes-clairs : ${rouges} rouge(s)` : '\n✅ audit-automatismes-clairs : tout est vert');
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error('❌ audit-automatismes-clairs :', e && e.stack || e); process.exit(1); });
