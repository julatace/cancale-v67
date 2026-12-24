#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « PRIX GARANTI À VIE DES ABONNÉS DU LANCEMENT » (24 déc. 2026, proposition 98 — Julien : « Oui, fais-le »)
//  Règle : api/_lib/prix-garanti.js · récit : docs/passation/2026-12-24-prix-garanti.md
//  Prouve, en EXÉCUTANT la vraie règle (et un Stripe simulé, aucun appel réel) :
//    A  un abonnement marqué n'est JAMAIS migré vers un nouveau prix (porte `peutMigrerVersPrix` / `abonnementsAMigrer`),
//       même après la fin du lancement ; un changement d'offre ne réécrit jamais la marque ;
//    B  la marque vient du SERVEUR seulement (posée dans `checkout` d'api/compte.js, jamais lue du corps de la requête,
//       jamais écrite par src/) ; toute autre écriture de prix sur un abonnement passe par la porte ;
//    C  un nouvel abonnement après résiliation PERD la garantie (`reprise`), même pendant le lancement ; l'ancien, fini,
//       n'est plus garanti ;
//    D  les textes « Prix garanti à vie tant que tu restes abonné » (5 langues, tarifs, paiement, Paramètres).
//  node scripts/audit-prix-garanti.cjs              le contrôle
//  node scripts/audit-prix-garanti.cjs --mutations  chaque mutation (en mémoire, copie temporaire) doit le faire tomber
//  AUDIT_RACINE=<arbre>                              un autre arbre (l'avant : doit être rouge)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

const R = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
let MUT = {};
const lireBrut = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const lire = (f) => {
  let t = lireBrut(f);
  const m = MUT[f];
  if (m) { if (!t.includes(m[0])) throw new Error(`mutation introuvable dans ${f} : ${m[0].slice(0, 60)}`); t = t.replace(m[0], m[1]); }
  return t;
};
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

function fichiers(dir, ext) {
  const out = [];
  const abs = path.join(R, dir);
  if (!fs.existsSync(abs)) return out;
  for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules') out.push(...fichiers(rel, ext)); }
    else if (ext.some((x) => e.name.endsWith(x))) out.push(rel);
  }
  return out;
}

// Les deux modules exécutés, copiés (avec la mutation éventuelle) dans un dossier temporaire.
async function charger() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-prix-garanti-'));
  const pg = lire('api/_lib/prix-garanti.js');
  const co = lire('api/_lib/changement-offre.js');
  if (!pg) return { dir, pg: null, co: null };
  fs.writeFileSync(path.join(dir, 'prix-garanti.js'), pg);
  fs.writeFileSync(path.join(dir, 'changement-offre.js'), co);
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  const t = Date.now() + Math.random();
  const P = await import(pathToFileURL(path.join(dir, 'prix-garanti.js')).href + '?t=' + t);
  let C = null;
  try { C = await import(pathToFileURL(path.join(dir, 'changement-offre.js')).href + '?t=' + t); } catch (_) { C = null; }
  return { dir, P, C };
}

async function controle(dit) {
  const { dir, P, C } = await charger();
  try {
    const S = (n) => Math.floor(Date.parse(n) / 1000);
    const avant = S('2026-12-01T10:00:00Z'), apres = S('2027-02-01T10:00:00Z');
    const sub = (meta, created, prix = 'price_ancien', status = 'active') => ({ id: 'sub_x', status, created, metadata: meta, items: { data: [{ id: 'si_x', price: { id: prix } }] } });
    const ENV_VIDE = {}, ENV_FINI = { VRM_LANCEMENT_FIN: '2027-01-15T00:00:00Z' };
    const ok = !!(P && typeof P.peutMigrerVersPrix === 'function' && typeof P.prixGaranti === 'function' && typeof P.marqueALaSouscription === 'function' && typeof P.abonnementsAMigrer === 'function');
    dit(ok, 'A0 la règle existe (api/_lib/prix-garanti.js : prixGaranti, peutMigrerVersPrix, abonnementsAMigrer, marqueALaSouscription)');
    if (!ok) return;
    const K = P.META_PRIX_GARANTI;

    // ── A · un abonnement marqué n'est jamais migré ──
    const marque = sub({ [K]: '1' }, apres);
    const m1 = P.peutMigrerVersPrix(marque, 'price_nouveau', { env: ENV_VIDE });
    const m2 = P.peutMigrerVersPrix(marque, 'price_nouveau', { env: ENV_FINI });
    dit(m1.ok === false && m1.raison === 'prix-garanti' && m2.ok === false && m2.raison === 'prix-garanti', 'A1 marqué « garanti » ⇒ jamais migré vers un nouveau prix, même après la fin du lancement (à vie)', JSON.stringify([m1, m2]));
    const lot = P.abonnementsAMigrer([marque, sub({ [K]: '0', [P.META_PRIX_GARANTI_RAISON]: 'reprise' }, apres), sub({}, avant)], 'price_nouveau', { env: ENV_VIDE });
    dit(lot.aMigrer.length === 1 && lot.aMigrer[0].metadata[K] === '0' && lot.laisses.length === 2 && lot.laisses.every((x) => x.raison === 'prix-garanti'),
      'A2 une migration en lot ne touche QUE les abonnements non garantis (marqué « 1 » et abonné actuel sans marque laissés)', JSON.stringify({ a: lot.aMigrer.length, l: lot.laisses.map((x) => x.raison) }));
    const sansM = sub({}, avant);
    const g1 = P.prixGaranti(sansM, { env: ENV_VIDE }), g2 = P.prixGaranti(sansM, { env: ENV_FINI }), g3 = P.prixGaranti(sub({}, avant), { env: { VRM_LANCEMENT_FIN: '2026-11-01T00:00:00Z' } });
    dit(g1.garanti && g2.garanti && !g3.garanti, 'A3 réglage absent ⇒ tous les abonnés actuels garantis ; réglage posé ⇒ souscrits avant la fin seulement', JSON.stringify([g1, g2, g3]));
    const manuel = P.prixGaranti(sub({}, apres), { env: ENV_VIDE });
    dit(!manuel.garanti && manuel.raison === 'sans-marque', 'A4 un abonnement d’après la marque SANS marque (créé hors du paiement de VRM) n’est pas garanti', JSON.stringify(manuel));
    // Un changement d'offre (son geste) ne réécrit JAMAIS la marque : montée et descente, Stripe simulé.
    if (C && typeof C.appliquerChangement === 'function') {
      const appels = [];
      const stripeApi = async (m, url, corps) => { appels.push({ m, url, corps }); if (/^subscription_schedules$/.test(url)) return { ok: true, data: { id: 'sub_sched_1', phases: [{ start_date: 1 }] } }; return { ok: true, data: { id: 'sub_x', metadata: {} } }; };
      const metaMal = { cgv_version: 'x', [K]: '0', [P.META_PRIX_GARANTI_RAISON]: 'reprise', [P.META_PRIX_GARANTI_LE]: 'x' };
      const s = { ...marque, current_period_end: S('2027-03-01T00:00:00Z') };
      await C.appliquerChangement({ sub: s, actuel: { plan: 'extension', prixId: 'price_ancien', articleId: 'si_x', intervalle: 'month' }, cible: { plan: 'pro', prixId: 'price_pro' }, intervalleCible: 'month', meta: metaMal, stripeApi, cle: 'k' });
      await C.appliquerChangement({ sub: s, actuel: { plan: 'pro', prixId: 'price_pro', articleId: 'si_x', intervalle: 'month' }, cible: { plan: 'extension', prixId: 'price_ext' }, intervalleCible: 'month', meta: metaMal, stripeApi, cle: 'k2' });
      const touche = appels.filter((a) => /vrm_prix_garanti/.test(JSON.stringify(a.corps || {})));
      dit(appels.length >= 3 && touche.length === 0, 'A5 un changement d’offre (montée, descente) n’écrit jamais la marque chez Stripe', `${appels.length} appels, ${touche.length} avec la marque`);
    } else dit(false, 'A5 changement-offre.js exécutable');

    // ── C · résiliation puis nouvel abonnement ⇒ garantie perdue ──
    const fini = P.prixGaranti(sub({ [K]: '1' }, avant, 'price_ancien', 'canceled'), { env: ENV_VIDE });
    dit(!fini.garanti && fini.raison === 'fini', 'C1 un abonnement résilié (fini chez Stripe) n’est plus garanti', JSON.stringify(fini));
    const t0 = Date.parse('2026-12-24T12:00:00Z');
    const rep = P.marqueALaSouscription({ dejaAbonne: true, env: ENV_VIDE, maintenant: t0 });
    const neuf = P.marqueALaSouscription({ dejaAbonne: false, env: ENV_VIDE, maintenant: t0 });
    const tard = P.marqueALaSouscription({ dejaAbonne: false, env: ENV_FINI, maintenant: Date.parse('2027-02-01T00:00:00Z') });
    const pasSu = P.marqueALaSouscription({ dejaAbonne: null, env: ENV_VIDE, maintenant: t0 });
    dit(rep && rep[K] === '0' && rep[P.META_PRIX_GARANTI_RAISON] === 'reprise', 'C2 déjà abonné une fois (résilié puis réabonné) ⇒ marqué « 0 » raison « reprise », MÊME pendant le lancement', JSON.stringify(rep));
    dit(neuf && neuf[K] === '1' && tard && tard[K] === '0' && pasSu === null, 'C3 premier abonnement pendant le lancement ⇒ « 1 » ; après la fin ⇒ « 0 » ; pas su ⇒ rien (la route répond 503)', JSON.stringify([neuf, tard, pasSu]));
    const repSub = P.peutMigrerVersPrix(sub(rep, apres), 'price_nouveau', { env: ENV_VIDE });
    dit(repSub.ok === true, 'C4 le nouvel abonnement « reprise » suit la grille (une migration le peut)', JSON.stringify(repSub));
  } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }

  // ── B · la marque vient du serveur seulement ──
  const api = sansCommentaires(lire('api/compte.js'));
  const co = (/async function checkout\(req, res\) \{([\s\S]*?)\n\}\n/.exec(api) || [])[1] || '';
  dit(/let dejaAbonne = !!\(ligne && ligne\.client_stripe\);/.test(co) && /stripeApi\('GET', 'subscriptions', \{ customer: clientSession, status: 'all'/.test(co),
    'B1 « déjà abonné » lu par le serveur : sa ligne (client Stripe) ET les abonnements de ce client chez Stripe');
  dit(/const marque = marqueALaSouscription\(\{ dejaAbonne \}\);/.test(co) && /if \(!marque\) return repondre\(res, 503/.test(co) && /Object\.assign\(params\.subscription_data\.metadata, marque\)/.test(co),
    'B2 la marque posée dans checkout (subscription_data.metadata), pas su ⇒ 503');
  // Le corps de la requête ne porte jamais la marque : aucune ligne de checkout ne relie `corps` à la garantie.
  const lignesCorps = co.split('\n').filter((l) => /corps\b/.test(l) && /garanti|META_PRIX_GARANTI|dejaAbonne|marque/i.test(l));
  dit(co && lignesCorps.length === 0, 'B3 la garantie n’est jamais lue du corps de la requête (navigateur)', lignesCorps.join(' | ').slice(0, 200));
  // La marque n'est écrite qu'à un endroit du serveur, et jamais par src/.
  const ecrits = [];
  for (const f of [...fichiers('api', ['.js']), ...fichiers('src', ['.js', '.jsx'])]) {
    if (f === path.join('api', '_lib', 'prix-garanti.js')) continue;
    const t = sansCommentaires(lire(f));
    if (/vrm_prix_garanti/.test(t)) ecrits.push(f + ' (clé en dur)');
    if (f.startsWith('src') && /prix-garanti\.js|META_PRIX_GARANTI|marqueALaSouscription/.test(t)) ecrits.push(f + ' (navigateur)');
    if (f === path.join('api', 'compte.js')) {
      if ((t.match(/marqueALaSouscription\(/g) || []).length !== 1 || (t.match(/\[META_PRIX_GARANTI\] = /g) || []).length !== 1) ecrits.push('api/compte.js (écrit ailleurs que dans checkout)');
    }
  }
  dit(ecrits.length === 0, 'B4 la clé n’apparaît que dans la règle ; src/ ne la pose jamais ; une seule pose dans api/compte.js', ecrits.join(', '));
  // Toute écriture de PRIX sur un abonnement existant (hors changement d'offre fait par l'abonné) passe par la porte.
  const sansPorte = [];
  for (const f of [...fichiers('api', ['.js']), ...fichiers('scripts', ['.js', '.cjs', '.mjs'])]) {
    // Les audits et les bancs (contrôles, Stripe simulé) ne migrent rien : seuls les vrais scripts et le serveur comptent.
    if (f === path.join('api', '_lib', 'changement-offre.js') || /^scripts[\\/](audit-|_|bancs[\\/]|tests[\\/])/.test(f)) continue;
    const t = sansCommentaires(lire(f));
    const ecritPrix = /['"`]POST['"`],\s*`subscriptions\/\$\{[^}]*\}`[^\n]*\bitems\b/.test(t) || /subscriptions\/[^\n]*\bitems\[0\]\[price\]/.test(t) || /stripe\.subscriptions\.update\([^\n]*price/.test(t);
    if (ecritPrix && !/peutMigrerVersPrix|abonnementsAMigrer/.test(t)) sansPorte.push(f);
  }
  dit(sansPorte.length === 0, 'B5 aucune écriture de prix sur un abonnement ne contourne la porte (peutMigrerVersPrix / abonnementsAMigrer)', sansPorte.join(', '));
  dit(/const meta = sansMarque\(metaBrute\) \|\| \{\};/.test(sansCommentaires(lire('api/_lib/changement-offre.js'))), 'B6 changement-offre.js retire la marque de toute métadonnée envoyée');

  // ── D · les textes ──
  const PHRASE = 'Prix garanti à vie tant que tu restes abonné.';
  const mots = { fr: PHRASE, en: /for life/, es: /de por vida/, it: /a vita/, de: /lebenslang/ };
  const manque = [];
  for (const l of Object.keys(mots)) {
    for (const [fich, cle] of [[`src/i18n/langues/${l}/abonnementPause.js`, 'prixGaranti.phrase'], [`src/i18n/langues/${l}/tarifs.js`, 'tarifs.prixGaranti']]) {
      const v = (new RegExp(`"${cle.replace('.', '\\.')}": "([^"]+)"`).exec(lire(fich)) || [])[1] || '';
      if (!(typeof mots[l] === 'string' ? v === mots[l] : mots[l].test(v)) || /paire/i.test(v)) manque.push(`${l}:${cle}`);
    }
  }
  dit(manque.length === 0, 'D1 « Prix garanti à vie tant que tu restes abonné » en fr, en, es, it, de', manque.join(', '));
  const tar = sansCommentaires(lire('src/tarifs/Tarifs.jsx')), reg = sansCommentaires(lire('src/ecrans/Reglages.jsx')), rec = sansCommentaires(lire('src/abonnement/RecapPaiement.jsx'));
  dit(/tr\('tarifs\.prixGaranti'\)/.test(tar) && /j\.prixGaranti === true/.test(tar), 'D2 page des tarifs : dite quand le serveur dit le lancement en cours');
  dit(/x\.prixGarantiNouveau === true \? <> <span data-paiement-prix-garanti="">\{tr\('prixGaranti\.phrase'\)\}/.test(rec), 'D3 au paiement (RecapPaiement) : dite quand CET abonnement serait garanti');
  dit((reg.match(/e\.prixGaranti === true \?[^\n]*tr\('prixGaranti\.phrase'\)/g) || []).length === 2, 'D4 Paramètres → Abonnement (actif et en pause) : dite quand SON abonnement est garanti');
  const ph = (/export const PHRASE_PRIX_GARANTI_STRIPE = \{([\s\S]*?)\n\};/.exec(lire('api/compte.js')) || [])[1] || '';
  dit(ph.includes(`fr: '${PHRASE}'`) && ['en', 'es', 'it', 'de'].every((l) => new RegExp(`\\n  ${l}: '`).test(ph)) && /if \(marque\[META_PRIX_GARANTI\] === '1'\) params\.custom_text\.submit\.message \+= /.test(co),
    'D5 chez Stripe, sous « S’abonner » : la phrase, seulement pour un abonnement garanti (5 langues)');
}

async function lancer() {
  const res = [];
  await controle((v, t, d) => res.push({ v: !!v, t, d }));
  return res;
}

const MUTATIONS = {
  'marque-ignoree': ['api/_lib/prix-garanti.js', "if (v === '1') return { garanti: true, raison: 'marque' };", "if (v === '1') return { garanti: false, raison: 'marque' };"],
  'porte-ouverte': ['api/_lib/prix-garanti.js', "if (g.garanti) return { ok: false, raison: 'prix-garanti' };", ''],
  'reprise-garantie': ['api/_lib/prix-garanti.js', "if (dejaAbonne) return { [META_PRIX_GARANTI]: '0', [META_PRIX_GARANTI_RAISON]: 'reprise', [META_PRIX_GARANTI_LE]: le };", ''],
  'fini-garanti': ['api/_lib/prix-garanti.js', "if (FINIS.includes(String(sub.status || ''))) return { garanti: false, raison: 'fini' };", ''],
  'pas-su-promet': ['api/_lib/prix-garanti.js', 'if (dejaAbonne !== true && dejaAbonne !== false) return null;', 'if (dejaAbonne !== true && dejaAbonne !== false) dejaAbonne = false;'],
  'fin-ignoree': ['api/_lib/prix-garanti.js', "return fin == null || creeMs < fin ? { garanti: true, raison: 'avant-marque' }", "return true ? { garanti: true, raison: 'avant-marque' }"],
  'changement-ecrit-marque': ['api/_lib/changement-offre.js', 'const meta = sansMarque(metaBrute) || {};', 'const meta = metaBrute;'],
  'marque-du-navigateur': ['api/compte.js', 'const marque = marqueALaSouscription({ dejaAbonne });', 'const marque = marqueALaSouscription({ dejaAbonne: corps.dejaAbonne });'],
  'jamais-deja-abonne': ['api/compte.js', 'let dejaAbonne = !!(ligne && ligne.client_stripe);', 'let dejaAbonne = false;'],
  'marque-du-corps': ['api/compte.js', '    Object.assign(params.subscription_data.metadata, marque);', "    Object.assign(params.subscription_data.metadata, marque, corps.prixGaranti ? { vrm_prix_garanti: '1' } : {});"],
  'texte-absent': ['src/i18n/langues/fr/abonnementPause.js', '"prixGaranti.phrase": "Prix garanti à vie tant que tu restes abonné."', '"prixGaranti.phrase": "Ton prix est gelé."'],
  'recap-muet': ['src/abonnement/RecapPaiement.jsx', "x.prixGarantiNouveau === true ?", 'false ?'],
};

(async () => {
  if (process.argv.includes('--mutations')) {
    const base = await lancer();
    if (base.some((x) => !x.v)) { console.log('ROUGE avant les mutations :', base.filter((x) => !x.v).map((x) => x.t).join(' ; ')); process.exit(1); }
    let mal = 0;
    for (const [nom, [f, a, b]] of Object.entries(MUTATIONS)) {
      MUT = { [f]: [a, b] };
      let r;
      try { r = await lancer(); } catch (e) { r = [{ v: false, t: String(e.message) }]; }
      const rouges = r.filter((x) => !x.v);
      if (rouges.length && !/mutation introuvable/.test(rouges[0].t)) console.log(`ROUGE (attendu)  ${nom} — ${rouges[0].t}`);
      else { mal++; console.log(`VERT (MAUVAIS)   ${nom}${rouges.length ? ' — ' + rouges[0].t : ''}`); }
    }
    MUT = {};
    console.log(mal ? `\n${mal} mutation(s) ne font pas tomber l’audit.` : `\nToutes les mutations (${Object.keys(MUTATIONS).length}) font tomber l’audit.`);
    process.exit(mal ? 1 : 0);
  }
  const r = await lancer();
  for (const x of r) console.log(`${x.v ? 'OK  ' : 'KO  '}${x.t}${!x.v && x.d ? `\n      ${x.d}` : ''}`);
  const ko = r.filter((x) => !x.v).length;
  console.log(ko ? `\n${ko} contrôle(s) en échec.` : `\nPrix garanti : ${r.length} contrôles verts.`);
  process.exit(ko ? 1 : 0);
})();
