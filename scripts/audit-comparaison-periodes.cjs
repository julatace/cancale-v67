// ════════════════════════════════════════════════════════════════════════════
//  COMPARAISON AVEC LA PÉRIODE D'AVANT — Statistiques et Argent (22 déc., concurrents-vinted)
//  1. La règle src/comparaisonVendu.js EXÉCUTÉE : le vendu de la période en cours comparé au même point de la période d'avant,
//     par la MÊME lecture (`lire` = `valeurChiffre('vendu')` sur une plage) ; se tait si pas su, partiel, historique trop court,
//     période d'avant à 0 ; la plage passée à `lire` est [de, a) (fin incluse + 1).
//  2. Le câblage : Argent pose `vs` sur « Vendu en … » (mois ET année) par cette règle ; ArgentV4 l'écrit (data-arg-vendu-vs) ;
//     Statistiques compare le NOMBRE de ventes (`ecartN`) et le bénéfice (`ecart`) au téléphone, le nombre de ventes à l'ordinateur ;
//     les textes passent par tr() dans les 5 langues.
//  --mutation : chaque garde affaiblie sur une COPIE doit rendre ce contrôle rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const lire = (r) => fs.readFileSync(path.join(RACINE, r), 'utf8');

const jour = (y, m, d, h = 12) => new Date(y, m, d, h).getTime();
async function juger(dir) {
  const { comparaisonVendu: C } = await import(pathToFileURL(path.join(dir, 'comparaisonVendu.js')).href + '?t=' + Math.random());
  const pb = []; const ok = (c, m) => { if (!c) pb.push(m); };
  const ventes = [{ ts: jour(2026, 10, 3), eur: 600 }, { ts: jour(2026, 10, 9), eur: 400 }, { ts: jour(2026, 10, 10), eur: 999 }, { ts: jour(2026, 9, 2), eur: 50 }];
  const plages = [];
  const lireV = (L, partiel = false) => (de, a) => { plages.push([de, a]); return { valeur: L.filter((v) => v.ts >= de && v.ts < a).reduce((t, v) => t + v.eur, 0), partiel }; };
  // Hausse : 22 déc… non : 9 déc. 2026, vendu 1 200, novembre du 1er au 9 = 1 000 ⇒ +20 %.
  let r = C({ maintenant: jour(2026, 11, 9), cur: { valeur: 1200 }, lire: lireV(ventes), lignes: ventes });
  ok(r.pct === 20, `hausse : ${r.pct} au lieu de 20`);
  const [de, a] = plages[plages.length - 1] || [];
  ok(de === new Date(2026, 10, 1).getTime() && a === new Date(2026, 10, 10).getTime(), 'la plage lue n’est pas [1er nov., 10 nov.)');
  // Baisse.
  r = C({ maintenant: jour(2026, 11, 9), cur: { valeur: 500 }, lire: lireV(ventes), lignes: ventes });
  ok(r.pct === -50, `baisse : ${r.pct} au lieu de −50`);
  // Pas su / partiel d'un côté ⇒ se tait.
  r = C({ maintenant: jour(2026, 11, 9), cur: { valeur: null }, lire: lireV(ventes), lignes: ventes });
  ok(r.pct == null, 'vendu en cours pas su : un pourcentage est dit');
  r = C({ maintenant: jour(2026, 11, 9), cur: { valeur: 900, partiel: true }, lire: lireV(ventes), lignes: ventes });
  ok(r.pct == null && r.raison === 'partiel', 'vendu en cours partiel : un pourcentage est dit');
  r = C({ maintenant: jour(2026, 11, 9), cur: { valeur: 900 }, lire: lireV(ventes, true), lignes: ventes });
  ok(r.pct == null, 'mois d’avant partiel : un pourcentage est dit');
  // Historique qui commence au milieu du mois d'avant (aucune vente lue AVANT le 1er nov.) ⇒ se tait.
  const courtes = ventes.filter((v) => v.ts >= jour(2026, 10, 1, 0));
  r = C({ maintenant: jour(2026, 11, 9), cur: { valeur: 900 }, lire: lireV(courtes), lignes: courtes });
  ok(r.pct == null && r.raison === 'couverture', 'historique trop court : un pourcentage est dit');
  // Lignes pas lues (null) ⇒ se tait (« rien lu » ne vaut pas « rien »).
  r = C({ maintenant: jour(2026, 11, 9), cur: { valeur: 900 }, lire: lireV(ventes), lignes: null });
  ok(r.pct == null, 'lignes pas lues : un pourcentage est dit');
  // Mois d'avant à 0 ⇒ se tait.
  r = C({ maintenant: jour(2026, 11, 9), cur: { valeur: 900 }, lire: () => ({ valeur: 0 }), lignes: ventes });
  ok(r.pct == null, 'mois d’avant à 0 : un pourcentage est dit');
  // Une lecture qui lève ⇒ se tait.
  r = C({ maintenant: jour(2026, 11, 9), cur: { valeur: 900 }, lire: () => { throw new Error('x'); }, lignes: ventes });
  ok(r.pct == null, 'lecture en erreur : un pourcentage est dit');
  return pb;
}

function cablage() {
  const pb = []; const ok = (c, m) => { if (!c) pb.push(m); };
  const sansCom = (t) => t.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const compta = sansCom(lire('src/ecrans/Compta.jsx'));
  ok(/comparaisonVendu\(\{[\s\S]{0,200}lire:\s*venduEntre/.test(compta), 'Argent : la comparaison du vendu ne lit pas `venduEntre`');
  ok(/valeurChiffre\('vendu',\s*\{\s*id:\s*'vendu',\s*p:\s*\{\s*de,\s*a/.test(compta), 'Argent : `venduEntre` n’est pas `valeurChiffre(\'vendu\')` sur une plage');
  ok((compta.match(/vs:\s*vsVendu\('(mois|annee)'/g) || []).length === 2, 'Argent : « Vendu en … » n’a pas sa comparaison au mois ET à l’année');
  const v4 = sansCom(lire('src/natif/ecrans/ArgentV4.jsx'));
  ok(/data-arg-vendu-vs=/.test(v4) && /data-arg-vendu-vs-fondu=/.test(v4), 'ArgentV4 : la comparaison du vendu n’est pas écrite');
  const st = sansCom(lire('src/ecrans/Stats.jsx'));
  ok(/ecartN:\s*V\.ecart == null \|\| partielVendu/.test(st), 'Statistiques : le nombre de ventes n’est pas comparé avec la même comparabilité');
  ok(/ecart:\s*CB\.valeur != null \? ecartBenef/.test(st) && /ecart:\s*R\.valeur != null \? ecartBenef/.test(st), 'Statistiques : le bénéfice du téléphone n’a pas son écart');
  ok(/data-sv-ecart-n=/.test(st), 'Statistiques (ordinateur) : le nombre de ventes n’a pas son écart');
  const sq = sansCom(lire('src/natif/ecrans/StatsQuestions.jsx'));
  ok(/V\.ecartN && !V\.partiel/.test(sq) && /B\.ecart \?/.test(sq), 'StatsQuestions : les écarts ne sont pas écrits');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${l}/concurrents.js`);
    for (const k of ['cmp.vs', 'cmp.ventesVs']) ok(t.includes(`"${k}"`), `${l} : clé ${k} absente`);
  }
  return pb;
}

const MUTATIONS = [
  ['plage fin incluse', (t) => t.replace('lire(de, a + 1)', 'lire(de, a)')],
  ['couverture toujours vraie', (t) => t.replace("couvert: (de) => !!L && L.some((l) => l && Number(l.ts) < de)", 'couvert: () => true')],
  ['lignes absentes = couvert', (t) => t.replace('!!L && L.some', '(!L || L.some')
    .replace('Number(l.ts) < de) });', 'Number(l.ts) < de)) });')],
  ['lecture en erreur = 0', (t) => t.replace("catch (_) { return { valeur: null }; }", 'catch (_) { return { valeur: 0.0001 }; }')],
];

(async () => {
  const src = path.join(RACINE, 'src');
  let pb = [...await juger(src), ...cablage()];
  if (process.argv.includes('--mutation')) {
    for (const [nom, f] of MUTATIONS) {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cmp-per-'));
      fs.copyFileSync(path.join(src, 'comparaisonMemePoint.js'), path.join(d, 'comparaisonMemePoint.js'));
      const t0 = fs.readFileSync(path.join(src, 'comparaisonVendu.js'), 'utf8'), t1 = f(t0);
      if (t1 === t0) { pb.push(`mutation « ${nom} » : rien n’a changé (le contrôle ne la voit pas)`); continue; }
      fs.writeFileSync(path.join(d, 'comparaisonVendu.js'), t1);
      const r = await juger(d).catch((e) => [String(e)]);
      fs.rmSync(d, { recursive: true, force: true });
      if (!r.length) pb.push(`mutation « ${nom} » : le contrôle reste vert`);
      else console.log(`  mutation « ${nom} » : rouge (${r[0]})`);
    }
  }
  if (pb.length) { console.error('✗ audit-comparaison-periodes\n  - ' + pb.join('\n  - ')); process.exit(1); }
  console.log('✓ audit-comparaison-periodes : vendu comparé au même point, nombre de ventes et bénéfice comparés, silences tenus');
})();
