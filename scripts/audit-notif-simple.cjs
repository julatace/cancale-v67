// ════════════════════════════════════════════════════════════════════════════
//  LES NOTIFICATIONS SIMPLES « COMME VINTED » (3 déc. 2026) — api/_lib/notif-simple.js
//  Julien : « je veux que tu envoies juste « tu as reçu une offre, machin, ou te propose un nouveau prix de… ». »
//  Juge la RÈGLE (pure) dans les cinq langues, et ses deux voies (push-capte, push-serveur) :
//    N1 offre : « Nouvelle offre : 45 € » · « De @pseudo pour <article> » — rien d'autre (ni « Répondre », ni identifiant)
//    N2 le compte n'est dit que si le vendeur en a plusieurs ; montant pas lu ⇒ aucun montant ; pseudo absent ⇒ pas de « De »
//    N3 message : « Nouveau message de @pseudo » ; vente : « Vendu : <article> » · « 60 € »
//    N4 les cinq langues ont chacune leurs mots (aucun reste de français en anglais, espagnol, italien, allemand)
//    N5 titre ≤ 40 caractères pour un article ordinaire (la règle de rédaction coupe au-delà)
//    N6 les deux voies emploient la règle (texteCapte, texteServeur)
//  `--prouve` : chaque mutation rougit au moins un contrôle. Exemples inventés (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const { spawnSync } = require('child_process');
const R = path.join(__dirname, '..');
const MUTATIONS = {
  'compte-toujours': ["const compte = nomDit && s(d.nom)", "const compte = s(d.nom)"],
  'repondre-colle': ["body: nette(phrase + compte + site) };", "body: nette(phrase + compte + site) + ' · Répondre' };"],
  'montant-suppose': ["const prix = d.prix != null ? montantClair(d.prix, L) : '';\n  const { site, compte } = suffixe(t, d, nomDit);\n  const qui", "const prix = montantClair(d.prix != null ? d.prix : 1, L);\n  const { site, compte } = suffixe(t, d, nomDit);\n  const qui"],
  'anglais-francais': ["en: { offre: 'New offer'", "en: { offre: 'Nouvelle offre'"],
};
if (process.argv.includes('--prouve')) {
  let tous = true;
  for (const nom of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { MUTATION: nom }), encoding: 'utf8' });
    const rouge = /❌/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ${rouge ? 'rougit au moins un contrôle' : 'NE ROUGIT RIEN'}`);
    if (!rouge) tous = false;
  }
  process.exit(tous ? 0 : 1);
}
let ok = 0, ko = 0;
const dit = (b, m, d) => { if (b) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + JSON.stringify(d).slice(0, 300) : '')); } };
(async () => {
  // Une copie de api/_lib (la mutation s'applique à la copie, jamais au dépôt).
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'notif-simple-'));
  try {
    fs.mkdirSync(path.join(dir, 'api', '_lib'), { recursive: true });
    // La copie importe la VRAIE règle de rédaction (montants) du dépôt, par son adresse.
    fs.writeFileSync(path.join(dir, 'api', '_lib', 'notif-simple.js'), fs.readFileSync(path.join(R, 'api', '_lib', 'notif-simple.js'), 'utf8')
      .replace("from './notif-redaction.js'", `from '${pathToFileURL(path.join(R, 'api', '_lib', 'notif-redaction.js')).href}'`));
    fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
    const f = path.join(dir, 'api', '_lib', 'notif-simple.js');
    const mut = process.env.MUTATION;
    if (mut) { const m = MUTATIONS[mut]; let s = fs.readFileSync(f, 'utf8'); if (!s.includes(m[0])) throw new Error('mutation introuvable ' + mut); fs.writeFileSync(f, s.split(m[0]).join(m[1])); }
    const S = await import(pathToFileURL(f).href);
    const nbsp = (x) => String(x).replace(/[  ]/g, ' ');
    const o = S.texteOffreSimple({ prix: 45, pseudo: 'julie_92', titre: 'Nike Dunk Low', nom: 'boutique_a' }, 'fr', false);
    dit(nbsp(o.title) === 'Nouvelle offre : 45 €' && o.body === 'De @julie_92 pour Nike Dunk Low', 'N1 offre : « Nouvelle offre : 45 € » · « De @julie_92 pour Nike Dunk Low »', o);
    dit(!/répondre|reply|\d{6,}/i.test(o.title + o.body), 'N1b ni « Répondre », ni identifiant', o);
    const o2 = S.texteOffreSimple({ prix: 45, pseudo: 'julie_92', titre: 'Nike Dunk Low', nom: 'boutique_a' }, 'fr', true);
    dit(o2.body === 'De @julie_92 pour Nike Dunk Low (compte boutique_a)', 'N2 plusieurs comptes ⇒ « (compte boutique_a) »', o2);
    const o3 = S.texteOffreSimple({ titre: 'Nike Dunk Low' }, 'fr', false);
    dit(o3.title === 'Nouvelle offre' && !/€|0/.test(o3.title) && o3.body === 'Pour Nike Dunk Low', 'N2b montant pas lu ⇒ aucun montant ; pas de pseudo ⇒ « Pour … »', o3);
    const m = S.texteMessageSimple({ pseudo: 'leo_x', titre: 'Nike Dunk', nom: 'b' }, 'fr', false);
    const v = S.texteVenteSimple({ prix: 60, titre: 'Nike Dunk Low', taille: '42' }, 'fr', false);
    dit(m.title === 'Nouveau message de @leo_x' && v.title === 'Vendu : Nike Dunk Low taille 42' && nbsp(v.body) === '60 €', 'N3 « Nouveau message de @leo_x » ; « Vendu : Nike Dunk Low taille 42 » · « 60 € »', [m, v]);
    const mots = { en: ['New offer', 'From', 'account'], es: ['Nueva oferta', 'De', 'cuenta'], it: ['Nuova offerta', 'Da', 'account'], de: ['Neues Angebot', 'Von', 'Konto'] };
    for (const [l, [t1, de, cpt]] of Object.entries(mots)) {
      const x = S.texteOffreSimple({ prix: 45, pseudo: 'julie_92', titre: 'Nike Dunk Low', nom: 'boutique_a' }, l, true);
      dit(x.title.startsWith(t1 + ':') && x.body.startsWith(de + ' @julie_92') && x.body.includes(`(${cpt} boutique_a)`) && !/Nouvelle|compte|pour/.test(x.title + x.body), `N4 ${l} : ses mots (« ${t1} »)`, x);
    }
    const long = S.texteVenteSimple({ prix: 60, titre: 'Nike Dunk Low Panda', taille: '42' }, 'fr', false);
    dit(Array.from(o.title).length <= 40 && Array.from(long.title).length <= 40 && Array.from(m.title).length <= 40, 'N5 titres ≤ 40 caractères', [o.title, long.title, m.title]);
    const C = await import(pathToFileURL(path.join(R, 'api', '_lib', 'push-capte.js')).href);
    const Sv = await import(pathToFileURL(path.join(R, 'api', '_lib', 'push-serveur.js')).href);
    const c1 = C.texteCapte({ s: 'offre', p: 'vinted', c: '111' }, { prix: 45, pseudo: 'julie_92', titre: 'Nike Dunk Low', nom: 'boutique_a', plusieurs: true });
    const s1 = Sv.texteServeur({ s: 'offre' }, { prix: 45, pseudo: 'julie_92', titre: 'Nike Dunk Low', nom: 'boutique_a' }, 'fr', true);
    dit(JSON.stringify(c1) === JSON.stringify(s1) && c1.body === 'De @julie_92 pour Nike Dunk Low (compte boutique_a)', 'N6 les deux voies (capte, ordinateur allumé) disent la MÊME phrase', [c1, s1]);
  } catch (e) { dit(false, 'a levé', String(e && e.stack || e).slice(0, 300)); }
  finally { fs.rmSync(dir, { recursive: true, force: true }); }
  console.log(`\n${ko ? '❌' : '✅'} audit-notif-simple : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
