#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'ESSAI GRATUIT DURE 3 JOURS, PARTOUT (15 déc. 2026, décision de Julien :
//  « Je veux trois jours au final », remplace les 7 jours du 27 oct.)
//          node scripts/audit-essai-trois-jours.cjs [--racine=<arbre>] [--prouve]
// ════════════════════════════════════════════════════════════════════════════
//   R  UNE règle : api/_lib/essai-regle.js `ESSAI_JOURS = 3` ; Stripe (`trial_period_days`), la métadonnée,
//      `essaiJours` rendu à l'app, les relances et la page d'accueil (`ESSAI_JOURS` de src/accueil-reglages.js)
//      disent la même durée ; aucun « || 7 » de repli dans l'app.
//   T  AUCUN TEXTE D'ESSAI NE DIT ENCORE 7 JOURS : CGV, centre d'aide (source et pages), fiches d'aide, e-mails
//      (5 langues), textes de l'app (5 langues), écrans — en français, anglais, espagnol, italien, allemand.
//      Les commentaires du code ne comptent pas (ils racontent l'histoire) ; les autres « 7 jours » (ventes des
//      7 derniers jours, garde d'un point relais…) ne sont pas des textes d'essai et ne sont pas touchés.
//   E  UN ESSAI EN COURS N'EST JAMAIS RACCOURCI : aucune requête ne réécrit `trial_end` chez Stripe ; le début d'un
//      essai se lit chez Stripe (`trial_start`, rendu `debutEssai` par la route d'abonnement) ; un essai de 7 jours
//      souscrit avant garde sa fenêtre (bilan, jauge) et ses e-mails (relance « ce qui n'est pas relié » au jour 3).
//   M  Le calendrier des e-mails d'un essai de 3 jours (cron du matin, jours de Paris) : au plus UN e-mail par jour,
//      la veille de la fin toujours dite, le rappel de prélèvement une fois (essai qui sera prélevé).
//   C  Les CGV : « essai gratuit de 3 jours », datées du jour du changement = `CGV_VERSION`, et un essai déjà
//      commencé garde la durée annoncée.
// `--prouve` : chaque mutation (on remet un morceau d'avant) doit rendre l'audit ROUGE.
// Données inventées.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const ARGS = process.argv.slice(2);
const RACINE = path.resolve((ARGS.find((a) => a.startsWith('--racine=')) || '').slice(9) || path.join(__dirname, '..'));

// Les commentaires retirés (les règles se jugent sur ce qui s'exécute ou s'affiche, §6.4).
const sansCom = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, ' ').split('\n')
  .map((l) => (/^\s*\/\//.test(l) ? '' : l.replace(/(^|[^:'"`\\])\/\/\s.*$/, '$1'))).join('\n')
  .replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ');
const sansComHtml = (s) => String(s || '').replace(/<!--[\s\S]*?-->/g, ' ');

// Un texte d'ESSAI qui dit 7 jours, dans les cinq langues (une même phrase : ni « . » ni fin de ligne ni balise).
const SEPT = [
  /\b(7|sept)\s*(jours?|j)\b[^.\n<"]{0,40}(essai|gratuit|offert)/i, /(essai|gratuit|offert)[^.\n<"]{0,40}\b(7|sept)\s*(jours?|j)\b/i,
  /\b(7|seven)[- ]days?\b[^.\n<"]{0,40}(free|trial)/i, /(free|trial)[^.\n<"]{0,40}\b(7|seven)[- ]days?\b/i,
  /\b(7|siete)\s*d[ií]as\b[^.\n<"]{0,40}(gratis|prueba)/i, /(gratis|prueba)[^.\n<"]{0,40}\b(7|siete)\s*d[ií]as\b/i,
  /\b(7|sette)\s*giorni\b[^.\n<"]{0,40}(gratis|prova)/i, /(gratis|prova)[^.\n<"]{0,40}\b(7|sette)\s*giorni\b/i,
  /\b(7|sieben)[- ]?(Tage|tägig)\w*[^.\n<"]{0,40}(gratis|kostenlos|Test)/i, /(gratis|kostenlos|Testphase)[^.\n<"]{0,40}\b(7|sieben)[- ]?Tage\b/i,
  /essaiJours\s*\|\|\s*7\b/, /trial_period_days\D{0,6}7\b/,
];
function fichiers(dir, ext) {
  const out = [];
  const tour = (d) => { let l = []; try { l = fs.readdirSync(d, { withFileTypes: true }); } catch (_) { return; } for (const e of l) { const p = path.join(d, e.name); if (e.isDirectory()) { if (!/node_modules|^dist$|captures|videos/.test(e.name)) tour(p); } else if (ext.test(e.name)) out.push(p); } };
  tour(dir); return out;
}

async function verifier(racine, { muet = false, mutation = null } = {}) {
  let ko = 0;
  const dit = (bon, quoi, det) => { if (!bon) ko++; if (!muet || !bon) console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); };
  const lireBrut = (p) => { try { return fs.readFileSync(path.join(racine, p), 'utf8'); } catch (_) { return ''; } };
  const lire = (p) => { let t = lireBrut(p); if (mutation && mutation.fichier === p) t = t.split(mutation.de).join(mutation.vers); return t; };
  // Un miroir des modules serveur exécutés (une mutation y est appliquée) : on importe CE qui est écrit.
  const miroir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-essai-3j-'));
  const MODS = ['api/_lib/essai-regle.js', 'api/_lib/relances-essai.js', 'api/_lib/cycle-mails.js', 'api/_lib/rappel-prelevement.js', 'src/accueilReste/essaiBilan.js', 'src/accueil/tempsGagne.js'];
  for (const d of ['api/_lib', 'src']) for (const f of fichiers(path.join(racine, d), /\.js$/)) { const rel = path.relative(racine, f); fs.mkdirSync(path.dirname(path.join(miroir, rel)), { recursive: true }); fs.writeFileSync(path.join(miroir, rel), lire(rel)); }
  for (const m of MODS) { const t = lire(m); if (!t) continue; fs.mkdirSync(path.dirname(path.join(miroir, m)), { recursive: true }); fs.writeFileSync(path.join(miroir, m), t); }
  fs.writeFileSync(path.join(miroir, 'package.json'), '{"type":"module"}');
  const imp = async (m) => import(pathToFileURL(path.join(miroir, m)).href + '?v=' + Math.random());
  const J = 86400e3;

  // ── R : une règle ─────────────────────────────────────────────────────────
  let RG = null; try { RG = await imp('api/_lib/essai-regle.js'); } catch (e) { RG = null; }
  dit(!!RG && RG.ESSAI_JOURS === 3 && RG.ESSAI_METADONNEE === '3j', 'R1 api/_lib/essai-regle.js : ESSAI_JOURS = 3 (la règle unique)', RG && RG.ESSAI_JOURS);
  const cpt = sansCom(lire('api/compte.js'));
  dit(/trial_period_days:\s*ESSAI_JOURS\b/.test(cpt) && /essai:\s*ESSAI_METADONNEE\b/.test(cpt) && /essaiJours:\s*ESSAI_JOURS\b/.test(cpt) && !/trial_period_days:\s*\d/.test(cpt) && !/essaiJours:\s*\d/.test(cpt),
    'R2 api/compte.js : Stripe (trial_period_days), la métadonnée et `essaiJours` lisent la règle (aucun nombre écrit)');
  const rel = sansCom(lire('api/_lib/relances-essai.js'));
  dit(/DUREE_ESSAI_JOURS\s*=\s*ESSAI_JOURS\b/.test(rel), 'R3 les relances de l’essai lisent la règle');
  const regl = /export const ESSAI_JOURS\s*=\s*'(\d+)'/.exec(lire('src/accueil-reglages.js') || '');
  dit(regl && regl[1] === '3', 'R4 la page d’accueil et les tarifs promettent 3 jours (src/accueil-reglages.js)', regl && regl[1]);
  const bil = sansCom(lire('src/accueilReste/essaiBilan.js'));
  dit(/DUREE_ESSAI_JOURS\s*=\s*ESSAI_JOURS\b/.test(bil) && !/DUREE_ESSAI_JOURS\s*=\s*\d/.test(bil), 'R5 le bilan de l’essai lit la règle');
  const reg = sansCom(lire('src/ecrans/Reglages.jsx'));
  dit(!/aria-valuemax=\{7\}/.test(reg) && /aria-valuemax=\{sur\}/.test(reg), 'R6 la jauge de Paramètres → Abonnement suit la durée de CET essai (plus de 7 écrit en dur)');

  // ── T : aucun texte d'essai ne dit 7 jours ─────────────────────────────────
  const cibles = [
    ...fichiers(path.join(racine, 'src'), /\.(js|jsx)$/),
    ...fichiers(path.join(racine, 'api'), /\.js$/),
    ...fichiers(path.join(racine, 'public', 'legal'), /\.html$/),
    ...fichiers(path.join(racine, 'public', 'aide'), /\.(html|json)$/),
    ...['scripts/aide-contenu.cjs', 'index.html', 'public/sitemap.xml', 'public/og-vrm.json', 'public/nouveautes.html'].map((p) => path.join(racine, p)),
  ].filter((f) => fs.existsSync(f));
  const trouves = [];
  for (const f of cibles) {
    const relp = path.relative(racine, f);
    let t = lire(relp);
    t = /\.html$/.test(f) ? sansComHtml(t) : sansCom(t);
    for (const ligne of t.split('\n')) for (const re of SEPT) { const m = re.exec(ligne); if (m) { trouves.push(`${relp}: « ${m[0].slice(0, 70)} »`); break; } }
  }
  dit(cibles.length > 400 && trouves.length === 0, `T1 aucun texte d’essai ne dit encore 7 jours (${cibles.length} fichiers, 5 langues)`, trouves.slice(0, 8).join(' · '));
  const mails = lire('api/_lib/mail-textes-cycle.js');
  const n7 = [...mails.matchAll(/"n7\.(sujet|p1)":\s*"(\d+)/g)].map((m) => m[2]);
  dit(n7.length === 10 && n7.every((x) => x === '3'), 'T2 l’e-mail « jours offerts » (5 langues, sujet et phrase) dit 3 jours', n7.join(','));
  // (21 déc.) la fiche tient en 3 étapes : « … Trois jours offerts. » (audit-centre-aide : 1–3 étapes, ≤ 12 mots).
  const fiche = /(\S+) jours (?:gratuits au début, sans engagement|offerts dès l’ouverture)\.'/.exec(lire('src/aideFiches.js'));
  dit(fiche && fiche[1] === 'Trois', 'T3 la fiche « Combien coûte VRM ? » dit trois jours', fiche && fiche[1]);

  // ── C : les CGV ───────────────────────────────────────────────────────────
  const cgv = sansComHtml(lire('public/legal/cgv.html'));
  const durees = [...cgv.matchAll(/essai gratuit de (\d+) jours/gi)].map((m) => m[1]);
  const vers = (/CGV_VERSION\s*=\s*'(\d{4}-\d{2}-\d{2})(?:\.\d+)?'/.exec(cpt) || [])[1];
  dit(durees.length >= 3 && durees.every((d) => d === '3') && /À l’issue des 3 jours/.test(cgv), 'C1 les CGV : « essai gratuit de 3 jours » partout', durees.join(','));
  dit(vers >= '2026-12-15' && /Dernière mise à jour : (15|19|20|21|22|23|24|26|27) décembre 2026/.test(cgv) && /2026-(\d\d)-(\d\d)/.test(vers) && cgv.includes(`Dernière mise à jour : ${Number(vers.slice(8))} décembre 2026`), 'C2 CGV datées = CGV_VERSION, au plus tôt le 15 décembre (20 déc. : offres 10/15/20)', vers);
  dit(/essai déjà commencé(?: avant le \d+ décembre 2026)? garde la durée et la date de fin annoncées/.test(cgv), 'C3 les CGV disent qu’un essai déjà commencé garde sa fin');

  // ── E : un essai en cours n'est jamais raccourci ──────────────────────────
  const ecrit = [];
  for (const f of fichiers(path.join(racine, 'api'), /\.js$/)) { const t = sansCom(lire(path.relative(racine, f))); if (/[{,]\s*['"]?trial_end['"]?\s*:/.test(t) || /trial_end\]?=/.test(t) || /['"]trial_end['"]\s*\]/.test(t)) ecrit.push(path.relative(racine, f)); }
  dit(ecrit.length === 0, 'E1 aucune requête ne pose ni ne réécrit `trial_end` chez Stripe (la fin d’un essai reste celle de sa souscription)', ecrit.join(', '));
  dit(/debutEssai:\s*[^,\n]*debutEssaiStripe\(sub\)/.test(cpt), 'E2 la route d’abonnement rend le DÉBUT de l’essai lu chez Stripe (`trial_start`)');
  let E = null; try { E = await imp('src/accueilReste/essaiBilan.js'); } catch (e) { E = null; }
  const T0 = Date.parse('2026-12-16T11:00:00Z');
  if (E && E.periodeEssai) {
    const vieux = E.periodeEssai({ statut: 'trialing', finEssai: new Date(T0 + 2 * J).toISOString(), debutEssai: new Date(T0 - 5 * J).toISOString() }, T0);
    const neuf = E.periodeEssai({ statut: 'trialing', finEssai: new Date(T0 + 2 * J).toISOString(), debutEssai: new Date(T0 - J).toISOString() }, T0);
    const sans = E.periodeEssai({ statut: 'trialing', finEssai: new Date(T0 + 5 * J).toISOString() }, T0);
    dit(vieux && vieux.duree === 7 && vieux.debut === T0 - 5 * J && neuf && neuf.duree === 3 && sans && sans.duree === 7 && sans.debut === T0 - 2 * J,
      'E3 un essai de 7 jours d’avant garde ses 7 jours (fenêtre, jauge) ; un essai de 3 jours a 3 jours', [vieux, neuf, sans]);
  } else dit(false, 'E3 le bilan de l’essai se charge');
  let REL = null, errRel = ''; try { REL = await imp('api/_lib/relances-essai.js'); } catch (e) { REL = null; errRel = e.message; }
  if (REL && REL.etapeDuJour) {
    // Un essai de 7 jours souscrit le 12 déc. à 14 h (Paris) : le 15 déc. au matin = son jour 4 ⇒ « ce qui n'est pas relié ».
    const fin7 = Date.parse('2026-12-19T13:00:00Z');
    const e = REL.etapeDuJour({ fin: new Date(fin7).toISOString(), maintenant: Date.parse('2026-12-15T05:00:00Z'), envois: {} });
    dit(e === 'j3', 'E4 un essai de 7 jours souscrit avant reçoit encore sa relance du jour 3-5 (rien de raccourci)', e);
  } else dit(false, 'E4 les relances se chargent', errRel);

  // ── M : le calendrier d'un essai de 3 jours ───────────────────────────────
  let CY = null, RP = null, errCy = ''; try { CY = await imp('api/_lib/cycle-mails.js'); RP = await imp('api/_lib/rappel-prelevement.js'); } catch (e) { CY = null; errCy = e.message; }
  if (REL && CY && RP) {
    const debut = Date.parse('2026-12-16T13:00:00Z');        // 14 h à Paris, après le cron du matin
    const fin = debut + 3 * J;
    const journal = [];
    for (const annule of [false, true]) {
      const envois = {}; const rappels = new Set(); let parJour = [];
      for (let d = 0; d <= 4; d++) {
        const matin = Date.parse('2026-12-16T05:00:00Z') + d * J;
        if (matin < debut || matin >= fin) continue;
        const jour = [];
        const r = REL.etapeDuJour({ fin: new Date(fin).toISOString(), maintenant: matin, envois: {}, annule });
        if (r) jour.push('relance-' + r);
        const c = CY.etapeEssai({ subId: 'sub_x', fin, annule, maintenant: matin, envois });
        if (c) { jour.push(c.type); envois[c.cle] = { issue: 'envoye' }; }
        const i = CY.etapeInactif({ subId: 'sub_x', derniere: debut, fin, maintenant: matin, envois });
        if (i) jour.push(i.type);
        const n = annule ? null : RP.joursAvantPrelevement(new Date(fin).toISOString(), matin);
        if (n && !rappels.has(fin)) { jour.push('rappel-prelevement-j' + n); rappels.add(fin); }
        parJour.push(jour);
      }
      journal.push({ annule, parJour });
      const plat = parJour.flat();
      dit(parJour.every((j) => j.length <= 1) && plat.some((x) => /essai-j1/.test(x)) && (annule || plat.filter((x) => /rappel-prelevement/.test(x)).length === 1),
        `M${annule ? 2 : 1} essai de 3 jours${annule ? ' résilié' : ''} : au plus un e-mail par matin, la veille de la fin dite${annule ? '' : ', le rappel de prélèvement une fois'} (la bienvenue part du webhook)`, parJour);
    }
  } else dit(false, 'M le cycle des e-mails se charge', errCy);

  fs.rmSync(miroir, { recursive: true, force: true });
  return ko;
}

const MUTATIONS = [
  { nom: 'la règle revient à 7', fichier: 'api/_lib/essai-regle.js', de: 'export const ESSAI_JOURS = 3;', vers: 'export const ESSAI_JOURS = 7;' },
  { nom: 'Stripe demande 7 jours écrits en dur', fichier: 'api/compte.js', de: 'trial_period_days: ESSAI_JOURS', vers: 'trial_period_days: 7' },
  { nom: 'la page d’accueil promet 7 jours', fichier: 'src/accueil-reglages.js', de: "export const ESSAI_JOURS = '3';", vers: "export const ESSAI_JOURS = '7';" },
  { nom: 'les CGV disent encore 7 jours', fichier: 'public/legal/cgv.html', de: 'Essai gratuit de 3 jours.', vers: 'Essai gratuit de 7 jours.' },
  { nom: 'un e-mail espagnol dit 7 días', fichier: 'api/_lib/mail-textes-cycle.js', de: '"n7.sujet": "3 días gratis, sin compromiso"', vers: '"n7.sujet": "7 días gratis, sin compromiso"' },
  { nom: 'une page d’aide dit 7 jours d’essai', fichier: 'public/aide/abonnement.html', de: '3 jours d’essai gratuit', vers: '7 jours d’essai gratuit' },
  { nom: 'le repli « || 7 » de la porte', fichier: 'src/App.jsx', de: '{info.essaiJours || ESSAI_JOURS_PN} jours gratuits', vers: '{info.essaiJours || 7} jours gratuits' },
  { nom: 'la jauge écrite sur 7', fichier: 'src/ecrans/Reglages.jsx', de: 'aria-valuemax={sur}', vers: 'aria-valuemax={7}' },
  { nom: 'le début de l’essai déduit de la durée du moment', fichier: 'src/accueilReste/essaiBilan.js', de: "const lu = Date.parse(abo.debutEssai || '');", vers: 'const lu = NaN;' },
  { nom: 'les relances raccourcissent un essai d’avant', fichier: 'api/_lib/relances-essai.js', de: 'const debut = jourParis(d ? d.debut : tFin - DUREE_ESSAI_JOURS * 86400e3);', vers: 'const debut = jourParis(tFin - DUREE_ESSAI_JOURS * 86400e3);' },
  { nom: 'une requête réécrit trial_end', fichier: 'api/compte.js', de: '...(avecEssai ? { trial_period_days: ESSAI_JOURS } : {}),', vers: '...(avecEssai ? { trial_period_days: ESSAI_JOURS, trial_end: 1 } : {}),' },
];

(async () => {
  if (ARGS.includes('--prouve')) {
    let rouges = 0;
    for (const m of MUTATIONS) { const k = await verifier(RACINE, { muet: true, mutation: m }); console.log(`${k > 0 ? '✅ rouge' : '❌ RESTÉ VERT'} — mutation : ${m.nom}`); if (k > 0) rouges++; }
    console.log(`\n${rouges}/${MUTATIONS.length} mutations rendent l’audit rouge`);
    process.exit(rouges === MUTATIONS.length ? 0 : 1);
  }
  const ko = await verifier(RACINE);
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ l’essai dure 3 jours partout, et un essai en cours garde sa fin');
  process.exit(ko ? 1 : 0);
})();
