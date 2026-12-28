// ════════════════════════════════════════════════════════════════════════════
// AUDIT : LA CARTE « INVITE UN VENDEUR » (1er déc. 2026, lot parrainage-visible)
//         node scripts/audit-parrainage-carte.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// Julien : « il ne doit pas y avoir de frictions » — le parrainage mis en avant,
// la VRAIE règle, le lien en un toucher, le suivi « invités · payants · gagné ».
// EXÉCUTE `etatCarteParrainage` (src/parrainage/parrainage.js) et lit la carte :
//   P1 programme fermé, pas installé, pas de code, règle pas lue ⇒ aucune carte ;
//   P2 la règle vient du serveur (pourcent, remise rendus ⇒ ceux montrés) — aucun
//      chiffre de gain écrit dans la carte ni dans ses textes (clés {pct}/{remise}) ;
//   P3 un nombre pas su ⇒ null (« — »), jamais 0 ;
//   P4 « Partager mon lien » : partage natif avec LE lien, sinon le lien copié ;
//   P5 posée sur Aujourd'hui (masquable, sous les cartes) et dans Paramètres →
//      Abonnement (à la place de la rangée), textes en 5 langues.
// `--prouve` : chaque mutation doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (t) => t.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

async function charger(code) {
  const dos = path.join(R, 'src', 'parrainage');
  const f = path.join(dos, `.audit-pc-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(f, code);
  try { return await import('file://' + f); } finally { try { fs.unlinkSync(f); } catch (_) {} }
}

const BASE = { ok: true, installe: true, ouvert: true, code: 'K7MQ4RZP', regle: { pourcent: 20, remise: 10 }, suivi: { inscrits: 4, payes: 3 },
  gains: { installe: true, chiffres: { totalCentimes: 5145, filleulsPayants: 3 } } };

async function verifier(S) {
  let ko = 0;
  const dit = (c, m) => { if (!c) { ko++; if (!PROUVE) console.log('  ❌ ' + m); } else if (process.env.BAVARD) console.log('  ✅ ' + m); };
  let M; try { M = await charger(S.pur); } catch (e) { dit(false, 'parrainage.js illisible : ' + e.message); return ko; }
  const E = M.etatCarteParrainage;
  if (typeof E !== 'function') { dit(false, 'P0 etatCarteParrainage existe'); return ko; }
  const e = E(BASE);
  dit(e && e.lien === 'https://vrm.center/r/K7MQ4RZP' && e.invites === 4 && e.payants === 3 && e.gainsCentimes === 5145, 'P0 la carte lit le lien et les trois nombres');
  dit(E({ ...BASE, ouvert: false }) === null && E({ ...BASE, ouvert: null }) === null, 'P1 programme fermé ou pas su ⇒ aucune carte');
  dit(E({ ...BASE, installe: false }) === null && E(null) === null && E({ ...BASE, ok: false }) === null, 'P1b pas installé, pas lu ⇒ aucune carte');
  dit(E({ ...BASE, code: '' }) === null && E({ ...BASE, code: 'abc' }) === null, 'P1c sans code valable ⇒ aucune carte (jamais un lien mort)');
  dit(E({ ...BASE, regle: null }) === null && E({ ...BASE, regle: { pourcent: 20 } }) === null, 'P1d règle pas lue ⇒ aucune promesse');
  const e2 = E({ ...BASE, regle: { pourcent: 25, remise: 15 } });
  dit(e2 && e2.pct === 25 && e2.remise === 15, 'P2 la règle montrée est celle rendue par le serveur');
  const e3 = E({ ...BASE, suivi: {}, gains: { installe: false } });
  dit(e3 && e3.invites === null && e3.payants === null && e3.gainsCentimes === null, 'P3 pas su ⇒ null (« — »), jamais 0');
  const e4 = E({ ...BASE, gains: { installe: true, chiffres: { totalCentimes: 0, filleulsPayants: 0 } }, suivi: { inscrits: 0, payes: 0 } });
  dit(e4 && e4.invites === 0 && e4.payants === 0 && e4.gainsCentimes === 0, 'P3b zéro LU reste 0');
  const J = sansCommentaires(S.jsx);
  dit(/tr\('parrain\.carte\.titre', \{ pct: e\.pct \}\)/.test(J) && /tr\('parrain\.carte\.phrase', \{ remise: e\.remise \}\)/.test(J), 'P2b titre et phrase prennent les nombres du serveur');
  dit(!/\b(20|10)\s*%|\b(?:20|10)\b\s*\}/.test(J.replace(/size=\{\d+\}|taille=\{\d+\}|\d+px|60000|1800/g, '')), 'P2c aucun pourcentage écrit en dur dans la carte');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${l}/parrainage.js`);
    const cles = ['parrain.carte.titre', 'parrain.carte.phrase', 'parrain.carte.invites', 'parrain.carte.payants', 'parrain.carte.gagne', 'parrain.carte.partager', 'parrain.carte.masquer'];
    const manque = cles.filter((k) => !t.includes(`"${k}"`));
    const titre = (/"parrain\.carte\.titre": "([^"]*)"/.exec(t) || [])[1] || '';
    const phrase = (/"parrain\.carte\.phrase": "([^"]*)"/.exec(t) || [])[1] || '';
    dit(!manque.length && /\{pct\}/.test(titre) && /\{remise\}/.test(phrase) && !/\d/.test(titre.replace('{pct}', '')) && !/\d+\s*%/.test(phrase.replace('{remise}', '')), `P2d/P5 textes ${l} : clés, nombres jamais écrits en dur (${manque.join(', ')})`);
  }
  dit(/navigator\.share\(\{[^}]*url: e\.lien \}\)/.test(J) && /return copier\(\)/.test(J) && /clipboard\.writeText\(e\.lien\)/.test(J), 'P4 partage natif avec LE lien, sinon copié');
  dit(/onClick=\{partager\}/.test(J) && /data-pc-partager/.test(J), 'P4b « Partager mon lien » : un toucher');
  const App = S.app, A = sansCommentaires(S.auj), C = sansCommentaires(S.compta), Rg = sansCommentaires(S.reglages);
  dit(/bas=\{!baseKO \? (?:<>)?(?:<QuestionAvisApp\/>)?<CarteParrainageApp onNav=\{onNav\} masquable\/>(?:<\/>)? : null\}/.test(C) && /\{pret && bas \? <Colonne pleine/.test(A), 'P5 Aujourd’hui : la carte sous les cartes, posée avec elles (rien ne saute)');
  // (12 déc., parametres-propres) Le parrainage était deux fois dans Mon compte (sa rangée + la carte DANS Abonnement) : une entrée.
  dit(!/<CarteParrainageApp onNav=\{setTab\}\/>/.test(Rg) && !/<EntreeParrainage/.test(Rg) && /m\.set\('parrainage-v4'/.test(Rg), 'P5b Paramètres : le parrainage UNE fois (la rangée de Mon compte), plus dans Abonnement');
  dit(/'vrm_parrainage_carte',/.test(App) && /if \(masquable && reglage && reglage\.masque\) return null;/.test(App), 'P5c son « × » : rangé, synchronisé, respecté');
  dit(/proprio=\{masquable \? null : proprio\}/.test(App), 'P5d programme fermé : la rangée du propriétaire seulement dans Paramètres');
  return ko;
}

(async () => {
  const S = { pur: lire('src/parrainage/parrainage.js').replace("from '../abonnement/etatAbonnement.js'", `from '${path.join(R, 'src', 'abonnement', 'etatAbonnement.js').replace(/\\/g, '/')}'`),
    jsx: lire('src/parrainage/CarteParrainage.jsx'), app: require('./_source-app.cjs').sourceAppCode(R) /* (28 déc., decoupe) App.jsx découpé : son texte entier */, auj: lire('src/natif/ecrans/Aujourdhui.jsx'),
    compta: lire('src/ecrans/Comptabilite.jsx'), reglages: lire('src/ecrans/Reglages.jsx') };
  const ko = await verifier(S);
  if (!PROUVE) { console.log(ko ? `❌ audit-parrainage-carte : ${ko} contrôle(s) rouge(s)` : '✅ audit-parrainage-carte : vert'); process.exit(ko ? 1 : 0); }
  if (ko) { console.log(`❌ --prouve : le code actuel n'est pas vert (${ko})`); process.exit(1); }
  const MUT = [
    ['fermé montré', 'pur', "if (!j || j.ok !== true || j.installe !== true || j.ouvert !== true) return null;", "if (!j || j.ok !== true || j.installe !== true) return null;"],
    ['règle écrite en dur', 'jsx', "tr('parrain.carte.titre', { pct: e.pct })", "tr('parrain.carte.titre', { pct: 20 })"],
    ['pas su ⇒ 0', 'pur', 'const nb = (v) => (Number.isFinite(v) && v >= 0 ? v : null);', 'const nb = (v) => (Number.isFinite(v) && v >= 0 ? v : 0);'],
    ['sans partage natif, rien', 'jsx', "if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return copier();", "if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return;"],
    ['« × » ignoré', 'app', 'if (masquable && reglage && reglage.masque) return null;', ''],
    ['règle pas lue promise', 'pur', "if (!Number.isFinite(r.pourcent) || !Number.isFinite(r.remise)) return null;", ''],
  ];
  let rouges = 0;
  for (const [nom, ou, a, b] of MUT) {
    if (!S[ou].includes(a)) { console.log('❌ mutation impossible (motif absent) : ' + nom); process.exit(2); }
    const k = await verifier({ ...S, [ou]: S[ou].replace(a, b) });
    console.log((k ? '  ✅ rouge : ' : '  ❌ RESTE VERT : ') + nom); if (k) rouges++;
  }
  console.log(rouges === MUT.length ? `✅ --prouve : ${rouges}/${MUT.length} mutations rougissent` : `❌ --prouve : ${MUT.length - rouges} mutation(s) restent vertes`);
  process.exit(rouges === MUT.length ? 0 : 1);
})();
