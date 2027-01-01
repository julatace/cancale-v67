// ════════════════════════════════════════════════════════════════════════════
//  « +18 % vs nov. au 9 » sous le grand chiffre d'Argent (9 déc., ajout validé par Julien) — la règle
//  src/comparaisonMemePoint.js EXÉCUTÉE sur des cas inventés : hausse, baisse, mois d'avant vide (0 et pas su),
//  couverture partielle (reçu partiel, ventes à dater, historique qui ne couvre pas), fin de mois (31 vs 30),
//  janvier (décembre de l'année d'avant), année (au 9 déc. ; 29 février). Et le câblage : Compta passe `vsMois`
//  (la même source que le grand chiffre, `qR`, et `recuPublieEntre`), ArgentMois le pose dans la ligne du chiffre
//  (hauteur fixe), le texte passe par tr() dans les 5 langues.
//  --mutation : chaque garde affaiblie à tour de rôle sur une COPIE doit rendre ce contrôle rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src', 'comparaisonMemePoint.js');

const jour = (y, m, d, h = 12) => new Date(y, m, d, h).getTime();
// Une « ligne publiée » inventée : reçu par jour local (clé AAAA-MM-JJ).
const cle = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const recuDe = (jours, partiel = false) => (de, a) => {
  const k0 = cle(de), k1 = cle(a);
  return { valeur: Object.entries(jours).reduce((t, [k, v]) => (k >= k0 && k <= k1 ? t + v : t), 0), partiel };
};

async function juger(mod) {
  const { comparaisonMemePoint: C } = mod;
  const pb = [];
  const ok = (c, m) => { if (!c) pb.push(m); };
  const tout = () => true;
  // 1. HAUSSE : 9 déc. 2026, reçu 1 180 ; novembre du 1er au 9 = 1 000 (le 10 nov. ne compte pas) ⇒ +18 %.
  let r = C({ maintenant: jour(2026, 11, 9), cur: { valeur: 1180, partiel: false }, recuEntre: recuDe({ '2026-11-03': 600, '2026-11-09': 400, '2026-11-10': 999 }), couvert: tout });
  ok(r.pct === 18, `hausse : ${r.pct} au lieu de 18`);
  ok(r.jour === 9 && r.moisPrev === 10, 'hausse : la borne n’est pas « nov. au 9 »');
  // 2. BAISSE : 500 contre 1 000 ⇒ −50 %.
  r = C({ maintenant: jour(2026, 11, 9), cur: { valeur: 500 }, recuEntre: recuDe({ '2026-11-02': 1000 }), couvert: tout });
  ok(r.pct === -50, `baisse : ${r.pct} au lieu de −50`);
  // 3. MOIS D'AVANT VIDE : 0 € ⇒ se tait ; pas su ⇒ se tait.
  r = C({ maintenant: jour(2026, 11, 9), cur: { valeur: 300 }, recuEntre: recuDe({}), couvert: tout });
  ok(r.pct == null, 'mois d’avant à 0 : un pourcentage est dit');
  r = C({ maintenant: jour(2026, 11, 9), cur: { valeur: 300 }, recuEntre: () => ({ valeur: null }), couvert: tout });
  ok(r.pct == null, 'mois d’avant pas su : un pourcentage est dit');
  // 4. COUVERTURE PARTIELLE : reçu en cours partiel ; reçu d'avant partiel ; ventes à dater (en cours, d'avant, pas su) ;
  //    historique qui commence après le 1er du mois d'avant.
  const base = { maintenant: jour(2026, 11, 9), recuEntre: recuDe({ '2026-11-02': 1000 }), couvert: tout };
  ok(C({ ...base, cur: { valeur: 1180, partiel: true } }).pct == null, 'reçu en cours partiel : un pourcentage est dit');
  ok(C({ ...base, cur: { valeur: null } }).pct == null, 'reçu en cours pas su : un pourcentage est dit');
  ok(C({ ...base, cur: { valeur: 1180 }, recuEntre: recuDe({ '2026-11-02': 1000 }, true) }).pct == null, 'reçu d’avant partiel : un pourcentage est dit');
  ok(C({ ...base, cur: { valeur: 0 } }).pct == null && C({ ...base, cur: { valeur: 0 } }).raison === 'rien', 'rien encore dans la période en cours : « ▼ 100 % » est dit');
  ok(C({ ...base, cur: { valeur: 1180 }, aDaterEntre: (de) => (de >= jour(2026, 11, 1, 0) ? 2 : 0) }).pct == null, 'ventes à dater ce mois : un pourcentage est dit');
  ok(C({ ...base, cur: { valeur: 1180 }, aDaterEntre: (de) => (de < jour(2026, 11, 1, 0) ? 3 : 0) }).pct == null, 'ventes à dater le mois d’avant : un pourcentage est dit');
  ok(C({ ...base, cur: { valeur: 1180 }, aDaterEntre: () => null }).pct == null, 'ventes à dater pas sues : un pourcentage est dit');
  ok(C({ ...base, cur: { valeur: 1180 }, couvert: () => false }).pct == null, 'historique qui ne couvre pas le mois d’avant : un pourcentage est dit');
  // 5. FIN DE MOIS : le 31 décembre se compare au 30 novembre (borné), tout novembre compte.
  r = C({ maintenant: jour(2026, 11, 31), cur: { valeur: 900 }, recuEntre: recuDe({ '2026-11-30': 600 }), couvert: tout });
  ok(r.pct === 50 && r.jour === 30, `fin de mois : ${r.pct} / jour ${r.jour} au lieu de +50 / 30`);
  //    le 31 mars se compare au 28 février (2027 n'est pas bissextile).
  r = C({ maintenant: jour(2027, 2, 31), cur: { valeur: 200 }, recuEntre: recuDe({ '2027-02-28': 100, '2027-03-01': 999 }), couvert: tout });
  ok(r.pct === 100 && r.jour === 28, `31 mars : ${r.pct} / jour ${r.jour} au lieu de +100 / 28`);
  //    janvier : décembre de l'année d'avant.
  r = C({ maintenant: jour(2027, 0, 9), cur: { valeur: 110 }, recuEntre: recuDe({ '2026-12-09': 100 }), couvert: tout });
  ok(r.pct === 10 && r.anneePrev === 2026 && r.moisPrev === 11, `janvier : ${r.pct} au lieu de +10 vs déc. 2026`);
  // 6. ANNÉE : « vs 2025 au 9 déc. » ; le 29 février se compare au 28 février de l'année d'avant.
  r = C({ maintenant: jour(2026, 11, 9), mode: 'annee', cur: { valeur: 12000 }, recuEntre: recuDe({ '2025-03-01': 8000, '2025-12-09': 2000, '2025-12-10': 5000 }), couvert: tout });
  ok(r.pct === 20 && r.anneePrev === 2025 && r.jour === 9, `année : ${r.pct} au lieu de +20 vs 2025 au 9 déc.`);
  r = C({ maintenant: jour(2028, 1, 29), mode: 'annee', cur: { valeur: 90 }, recuEntre: recuDe({ '2027-02-28': 100 }), couvert: tout });
  ok(r.pct === -10 && r.jour === 28, `29 février : ${r.pct} / jour ${r.jour} au lieu de −10 / 28`);
  // 7. Jamais « −0 % » : une baisse de 0,3 % s'arrondit à 0 sans signe.
  r = C({ maintenant: jour(2026, 11, 9), cur: { valeur: 997 }, recuEntre: recuDe({ '2026-11-02': 1000 }), couvert: tout });
  ok(r.pct === 0 && !Object.is(r.pct, -0), 'un −0 % est rendu');
  return pb;
}

function cablage() {
  const pb = [];
  const compta = fs.readFileSync(path.join(RACINE, 'src', 'ecrans', 'Compta.jsx'), 'utf8');
  const vue = fs.readFileSync(path.join(RACINE, 'src', 'natif', 'ecrans', 'ArgentMois.jsx'), 'utf8');
  if (!/comparaisonMemePoint\(\{[^]*?cur: \{ valeur: qR\.valeur, partiel: qR\.partiel \}/.test(compta)) pb.push('Compta : la comparaison ne part pas du grand chiffre (qR)');
  if (!/recuEntre: \(de, a\) => \(S\.ligneUrssaf \? recuPublieEntre\(S\.ligneUrssaf/.test(compta)) pb.push('Compta : le mois d’avant ne vient pas de recuPublieEntre (la même ligne)');
  if (!/<ArgentMoisV2Vue vsMois=\{vsMois\}/.test(compta)) pb.push('Compta : vsMois n’est pas passé à la vue');
  if (!/ecart=\{vsMois && vsMois\.texte/.test(vue)) pb.push('ArgentMois : la ligne n’est pas posée dans la ligne du grand chiffre');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = fs.readFileSync(path.join(RACINE, 'src', 'i18n', 'langues', l, 'ongletsV3.js'), 'utf8');
    for (const k of ['v4.ar.vsMois', 'v4.ar.vsAnnee']) if (!t.includes(`"${k}"`)) pb.push(`${l} : ${k} manque`);
  }
  return pb;
}

const MUTATIONS = [
  ['partiel ignoré', [/&& !x\.partiel/, '']],
  ['ventes à dater ignorées', [/if \(adC == null \|\| adC > 0\) return tait\('aDater'\);/, '']],
  ['couverture ignorée', [/if \(typeof couvert === 'function' && !couvert\(B\.prev\.de\)\) return tait\('couverture'\);/, '']],
  ['zéro accepté', [/if \(!\(p > 0\)\) return tait\('vide'\);/, 'if (p < 0) return tait(\'vide\');']],
  ['jour non borné', [/const jP = Math\.min\(J, joursDuMois\(yP, mP\)\);/, 'const jP = J;']],
];

(async () => {
  if (!fs.existsSync(SRC)) { console.log('❌ src/comparaisonMemePoint.js absent'); process.exit(1); }
  const pb = [...(await juger(await import(pathToFileURL(SRC).href))), ...cablage()];
  for (const p of pb) console.log('❌ ' + p);
  if (process.argv.includes('--mutation')) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mp-'));
    const texte = fs.readFileSync(SRC, 'utf8');
    for (const [nom, [re, rep]] of MUTATIONS) {
      if (!re.test(texte)) { pb.push(`mutation « ${nom} » : motif introuvable`); console.log(`❌ mutation « ${nom} » : motif introuvable`); continue; }
      const f = path.join(dir, `m${Math.random().toString(36).slice(2)}.mjs`);
      fs.writeFileSync(f, texte.replace(re, rep));
      const r = await juger(await import(pathToFileURL(f).href));
      if (r.length) console.log(`✅ mutation « ${nom} » ⇒ rouge (${r[0]})`);
      else { pb.push(`mutation « ${nom} » reste verte`); console.log(`❌ mutation « ${nom} » reste verte`); }
    }
  }
  console.log(pb.length ? `❌ comparaison au même point : ${pb.length} défaut(s)` : '✅ comparaison au même point : hausse, baisse, vide, partiel, à dater, couverture, fin de mois, année');
  process.exit(pb.length ? 1 : 0);
})();
