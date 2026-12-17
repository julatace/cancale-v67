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
//   --mutation : le plancher oublié, la confirmation sautée, un défaut allumé, l'import statique… ⇒ chaque contrôle ROUGE.
//  Aucune donnée réelle : prix, fiches, dates et comptes sont inventés (le dépôt est public).
// ═══════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const lire = (r) => fs.readFileSync(path.join(RACINE, r), 'utf8');
const MUTATION = process.argv.includes('--mutation');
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
  const allumesDefaut = Object.entries(etats).filter(([k, e]) => e.actif === true && !['masquer', 'retirerLbc'].includes(k)).map(([k]) => k);
  dit(!allumesDefaut.length && etats.retirerLbc.actif === true && etats.retirerVc.actif === false && etats.offres.actif === false && etats.baisse.actif === false,
    'C1 sans réglage, tout est éteint (sauf « retirée partout » sur Leboncoin, allumé par défaut depuis le 9 déc.)', { allumesDefaut, retirerLbc: etats.retirerLbc, retirerVc: etats.retirerVc });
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

(async () => {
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

  if (MUTATION) {
    const src = fs.readFileSync(fichier, 'utf8');
    const mutations = [
      { nom: 'la baisse prévue sans le plancher', de: 'out.push({ id, num, prixC, vouluC: due.vouluC,', vers: 'out.push({ id, num, prixC, vouluC: Math.floor(prixC * (100 - regle.pct) / 100 / 100) * 100,', attend: /^A[12]/ },
      { nom: 'le plancher pris sans le prix d’achat', de: 'const plancher = plancherBaisse(fiche, achatParNum);', vers: 'const plancher = plancherBaisse(fiche, null);', attend: /^A1/ },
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
  console.log(rouges ? `\n❌ audit-automatismes-clairs : ${rouges} rouge(s)` : '\n✅ audit-automatismes-clairs : tout est vert');
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error('❌ audit-automatismes-clairs :', e && e.stack || e); process.exit(1); });
