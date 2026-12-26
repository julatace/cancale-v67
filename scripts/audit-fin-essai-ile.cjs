#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'ÎLE DE FIN D'ESSAI : TES VENTES PENDANT L'ESSAI (24 déc. 2026, Julien : « l'argent gagné, c'est plus intéressant »)
//          node scripts/audit-fin-essai-ile.cjs [--racine=<arbre>] [--prouve]
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//   Q  QUAND : la veille ou le jour de la fin de l'essai (jours de Paris) ; ni avant (J-2), ni après la fin, ni hors essai.
//   V  LE CHIFFRE : la somme des lignes de `ventesFaites` (`venduLignes`, date de VENTE) comprises dans l'essai — une vente
//      d'avant l'essai ou d'après maintenant n'entre pas.
//   P  PAS SU ⇒ RIEN, JAMAIS 0 € : ventes pas lues, site en lecture ou pas lu, vente sans date, vente faite au montant illisible
//      datée dans l'essai OU sans date, début d'essai pas sûr, aucune vente ⇒ aucune île.
//   U  UNE FOIS : le marqueur de CET essai ⇒ plus rien ; mode exemple ⇒ rien.
//   A  L'APP : l'île est posée par la coque sur `liveStatsVus` (le propriétaire de `ventesFaites`), le marqueur écrit AVANT,
//      refermable (« Fermer »), un toucher ouvre le choix de l'offre (`LIEN_OFFRES`).
//   T  LES TEXTES : les clés en fr, en, es, it, de ; jamais « grâce à VRM », jamais « gagné » ni « encaissé », jamais « paire ».
// `--prouve` : chaque mutation (une règle affaiblie) doit rendre l'audit ROUGE. Données inventées.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const ARGS = process.argv.slice(2);
const RACINE = path.resolve((ARGS.find((a) => a.startsWith('--racine=')) || '').slice(9) || path.join(__dirname, '..'));
const sansCom = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, ' ').split('\n')
  .map((l) => (/^\s*\/\//.test(l) ? '' : l.replace(/(^|[^:'"`\\])\/\/\s.*$/, '$1'))).join('\n');
const MODS = ['src/abonnement/finEssaiIle.js', 'src/accueilReste/essaiBilan.js', 'src/accueil/tempsGagne.js', 'api/_lib/essai-regle.js'];
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const CLES = ['finessai.ile.veille', 'finessai.ile.jour', 'finessai.ile.ventes', 'finessai.ile.offres', 'finessai.ile.fermer'];
const INTERDITS = /grâce à vrm|thanks to vrm|gracias a vrm|grazie a vrm|dank vrm|dank an vrm|gagn[ée]|encaiss|\bearned\b|\bpaires?\b/i;

async function verifier(racine, { muet = false, mutation = null } = {}) {
  let ko = 0;
  const dit = (bon, quoi, det) => { if (!bon) ko++; if (!muet || !bon) console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && det !== undefined ? ' — ' + JSON.stringify(det).slice(0, 300) : ''}`); };
  const lire = (p) => { let t = ''; try { t = fs.readFileSync(path.join(racine, p), 'utf8'); } catch (_) {} if (mutation && mutation.fichier === p) t = t.split(mutation.de).join(mutation.vers); return t; };
  const miroir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-fin-essai-'));
  for (const m of [...MODS, ...LANGUES.map((l) => `src/i18n/langues/${l}/finEssai.js`)]) { fs.mkdirSync(path.dirname(path.join(miroir, m)), { recursive: true }); fs.writeFileSync(path.join(miroir, m), lire(m)); }
  fs.writeFileSync(path.join(miroir, 'package.json'), '{"type":"module"}');
  let F = null; try { F = await import(pathToFileURL(path.join(miroir, 'src/abonnement/finEssaiIle.js')).href + '?m=' + Math.random()); } catch (e) { dit(false, 'le module se charge', String(e.message)); }
  if (F) {
    const fin = '2026-12-27T10:00:00.000Z', debut = '2026-12-24T10:00:00.000Z';
    const abo = { statut: 'trialing', finEssai: fin, debutEssai: debut };
    const VEILLE = Date.parse('2026-12-26T12:00:00Z'), JOUR = Date.parse('2026-12-27T08:00:00Z'), J2 = Date.parse('2026-12-25T12:00:00Z'), APRES = Date.parse('2026-12-27T11:00:00Z');
    const lignes = [
      { plateforme: 'Vinted', ts: Date.parse('2026-12-23T12:00:00Z'), eur: 500 },   // avant l'essai
      { plateforme: 'Vinted', ts: Date.parse('2026-12-25T09:00:00Z'), eur: 120 },
      { plateforme: 'eBay', ts: Date.parse('2026-12-26T09:00:00Z'), eur: 120 },
      { plateforme: 'Vinted', ts: Date.parse('2026-12-26T13:00:00Z'), eur: 77 },    // après « maintenant » (la veille, midi)
    ];
    const vendu = (x = {}) => ({ venduLignes: lignes, venduNonComptees: [], venduManque: [], venduEnAttente: false, venduSansDate: 0, ...x });
    const dec = (x = {}, m = VEILLE, o = {}) => F.decisionFinEssai({ abo, vendu: vendu(x), marqueur: null, maintenant: m, ...o });
    const d1 = dec();
    dit(!!d1 && d1.moment === 'veille' && d1.eur === 240 && d1.n === 2, 'Q/V la veille : 240 € de ventes dans l’essai (avant l’essai et après maintenant écartées)', d1);
    const d2 = dec({}, JOUR);
    dit(!!d2 && d2.moment === 'jour' && d2.eur === 240 + 77, 'Q le jour de la fin : île, la vente de la veille au soir comptée', d2);
    dit(dec({}, J2) === null, 'Q J-2 : rien');
    dit(dec({}, APRES) === null, 'Q l’essai fini : rien');
    dit(F.decisionFinEssai({ abo: { ...abo, statut: 'active' }, vendu: vendu(), maintenant: VEILLE }) === null, 'Q pas en essai : rien');
    dit(F.decisionFinEssai({ abo: undefined, vendu: vendu(), maintenant: VEILLE }) === null, 'Q abonnement pas lu : rien');
    dit(dec({ venduPasSu: true }) === null, 'P ventes pas lues : rien');
    dit(dec({ venduEnAttente: true }) === null, 'P un site encore en lecture : rien');
    dit(dec({ venduManque: ['eBay'] }) === null, 'P un site pas lu : rien');
    dit(dec({ venduSansDate: 1 }) === null, 'P une vente sans date : rien');
    dit(dec({ venduLignes: undefined }) === null, 'P lignes absentes : rien');
    dit(dec({ venduNonComptees: [{ plateforme: 'Vinted', raison: 'prix pas lu', ts: Date.parse('2026-12-25T12:00:00Z') }] }) === null, 'P une vente au montant illisible dans l’essai : rien');
    dit(dec({ venduNonComptees: [{ plateforme: 'Vinted', raison: 'vente pas datée', ts: null }] }) === null, 'P une vente au montant illisible sans date : rien');
    const vieille = dec({ venduNonComptees: [{ plateforme: 'Vinted', raison: 'prix pas lu', ts: Date.parse('2026-11-01T12:00:00Z') }] });
    dit(!!vieille && vieille.eur === 240, 'P une vente illisible datée bien avant l’essai ne bloque pas', vieille);
    dit(F.decisionFinEssai({ abo: { statut: 'trialing', finEssai: fin }, vendu: vendu(), maintenant: VEILLE }) === null, 'P début de l’essai pas lu (déduit, pas sûr à J-1) : rien');
    dit(dec({ venduLignes: [lignes[0]] }) === null, 'P aucune vente pendant l’essai : rien (jamais « 0 € »)');
    dit(dec({ venduLignes: [{ ts: Date.parse('2026-12-25T09:00:00Z'), eur: 0 }] }) === null, 'P des ventes à 0 € : rien');
    const marq = F.marquerFinEssai(null, d1.fin, VEILLE);
    dit(F.decisionFinEssai({ abo, vendu: vendu(), marqueur: marq, maintenant: JOUR }) === null, 'U montrée la veille ⇒ plus rien le jour même', marq);
    dit(!!F.decisionFinEssai({ abo: { ...abo, finEssai: '2027-02-10T10:00:00.000Z', debutEssai: '2027-02-07T10:00:00.000Z' }, vendu: vendu({ venduLignes: [{ ts: Date.parse('2027-02-08T10:00:00Z'), eur: 40 }] }), marqueur: marq, maintenant: Date.parse('2027-02-09T12:00:00Z') }),
      'U un AUTRE essai (autre fin) : le marqueur d’avant ne l’éteint pas');
    dit(dec({}, VEILLE, { exemple: true }) === null, 'U mode exemple : rien');
    dit(F.montantFinEssai(240, 'fr-FR').replace(/\s/g, ' ') === '240 €' && /39,50/.test(F.montantFinEssai(39.5, 'fr-FR')), 'V le montant dit : « 240 € », « 39,50 € »', [F.montantFinEssai(240, 'fr-FR'), F.montantFinEssai(39.5, 'fr-FR')]);
  }
  // A — la coque
  const app = sansCom(lire('src/App.jsx'));
  const i = app.indexOf("cle: 'fin-essai'");
  const bloc = i > 0 ? app.slice(Math.max(0, i - 1400), i + 900) : '';
  dit(/decisionFinEssai\(\{ abo: aboFinEssai, vendu: liveStatsVus,/.test(bloc), 'A la décision lit `liveStatsVus` (les lignes de ventesFaites) et l’abonnement publié', bloc.slice(0, 120));
  dit(/const liveStatsVus = useMemo[\s\S]{0,3000}ventesFaites\(/.test(app) && /venduLignes: v\.lignes/.test(app), 'A `liveStatsVus.venduLignes` = les lignes de `ventesFaites`');
  const iSave = bloc.indexOf('save(CLE_ILE_FIN_ESSAI'), iIle = bloc.indexOf('montrerIle(');
  dit(iSave > 0 && iIle > iSave, 'A le marqueur est écrit AVANT de montrer l’île (une fois)', { iSave, iIle });
  dit(/ouvrir: versOffres/.test(bloc) && /detail: LIEN_OFFRES/.test(bloc), 'A un toucher ouvre le choix de l’offre');
  dit(/libelle: tr\('finessai\.ile\.fermer'\)/.test(bloc) && /garder: true/.test(bloc), 'A refermable : « Fermer » (et elle reste jusqu’au geste)');
  dit(/t1: tr\('finessai\.ile\.ventes'/.test(bloc) && !/droite:/.test(bloc), 'A la ligne dit les ventes par `tr()`');
  // T — les textes
  for (const l of LANGUES) {
    const t = lire(`src/i18n/langues/${l}/finEssai.js`);
    const manque = CLES.filter((k) => !new RegExp(`"${k.replace(/\./g, '\\.')}":\\s*"[^"]+"`).test(t));
    dit(!manque.length && /\{montant\}/.test(t), `T ${l} : les clés de l’île, « {montant} » posé`, manque);
    const vals = [...t.matchAll(/:\s*"([^"]*)"/g)].map((m) => m[1]);
    const mauvais = vals.filter((v) => INTERDITS.test(v));
    dit(!mauvais.length, `T ${l} : ni « grâce à VRM », ni « gagné / encaissé », ni « paire »`, mauvais);
    dit(new RegExp(`import ecran_fin_essai from '\\./${l}/finEssai\\.js'`).test(lire(`src/i18n/langues/${l}.js`)) && /\.\.\.ecran_fin_essai,/.test(lire(`src/i18n/langues/${l}.js`)), `T ${l} : la section est chargée`);
  }
  fs.rmSync(miroir, { recursive: true, force: true });
  return ko;
}

const MUTATIONS = [
  { nom: 'un début d’essai pas sûr accepté', fichier: 'src/abonnement/finEssaiIle.js', de: "periode.debutSur !== true || ", vers: '' },
  { nom: 'une vente illisible sans date ignorée', fichier: 'src/abonnement/finEssaiIle.js', de: 'if (t == null || !Number.isFinite(t) || t === 0 || dans(t)) return null;', vers: 'if (t != null && dans(t)) return null;' },
  { nom: 'un site encore en lecture ignoré', fichier: 'src/abonnement/finEssaiIle.js', de: 'if (vendu.venduPasSu || vendu.venduEnAttente) return null;', vers: 'if (vendu.venduPasSu) return null;' },
  { nom: '« 0 € » montré', fichier: 'src/abonnement/finEssaiIle.js', de: 'if (!v || !(v.eur > 0) || v.n < 1) return null;', vers: 'if (!v) return null;' },
  { nom: 'le marqueur ignoré', fichier: 'src/abonnement/finEssaiIle.js', de: 'marqueur[finIso]) return null;', vers: 'marqueur[finIso] && false) return null;' },
  { nom: 'l’île dès J-2', fichier: 'src/abonnement/finEssaiIle.js', de: "d === 1 ? 'veille'", vers: "d <= 2 ? 'veille'" },
  { nom: 'les ventes d’avant l’essai comptées', fichier: 'src/abonnement/finEssaiIle.js', de: 't >= debut && t <= fin', vers: 't <= fin' },
  { nom: 'le mode exemple montre l’île', fichier: 'src/abonnement/finEssaiIle.js', de: 'if (exemple) return null;', vers: '' },
  { nom: 'plus de « Fermer »', fichier: 'src/App.jsx', de: ", { libelle: tr('finessai.ile.fermer'), faire: () => {} }", vers: '' },
  { nom: 'le marqueur plus écrit', fichier: 'src/App.jsx', de: '    save(CLE_ILE_FIN_ESSAI, marquerFinEssai(load(CLE_ILE_FIN_ESSAI, null), d.fin));\n', vers: '' },
  { nom: 'un texte dit « grâce à VRM »', fichier: 'src/i18n/langues/fr/finEssai.js', de: '{montant} de ventes pendant ton essai', vers: '{montant} gagnés grâce à VRM' },
];

(async () => {
  if (ARGS.includes('--prouve')) {
    let rouges = 0;
    for (const m of MUTATIONS) { const k = await verifier(RACINE, { muet: true, mutation: m }); console.log(`${k > 0 ? '✅ rouge' : '❌ RESTÉ VERT'} — mutation : ${m.nom}`); if (k > 0) rouges++; }
    console.log(`\n${rouges}/${MUTATIONS.length} mutations rendent l’audit rouge`);
    process.exit(rouges === MUTATIONS.length ? 0 : 1);
  }
  const ko = await verifier(RACINE);
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ l’île de fin d’essai dit les ventes de l’essai, une fois, et rien quand ce n’est pas su');
  process.exit(ko ? 1 : 0);
})();
