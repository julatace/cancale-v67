#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LE PRIX PAYÉ, DIT AVANT DE PAYER » (23 déc. 2026, piège légal n° 5)
//  « Aucun écran ne montre un prix différent de celui qui sera payé. »
//  Cherche TOUS les écrans qui ouvrent le paiement (un `data-sabonner`, un appel `ouvrirStripe(… 'checkout' …)`)
//  dans src/ et vérifie, pour chacun, dans la fonction qui le porte :
//    A1 un `<RecapPaiement x={…} offre=…>` est rendu AVANT le bouton (le composant partagé, rien de recalculé) ;
//    A2 aucun prix fait à la main à côté (`prixLisible(`, « N jours gratuits », `PRIX_OFFRES_CENTIMES`, `info.prix`) ;
//    A3 l'offre payée est celle dont le prix est dit (porte : `plan: 'pro'` ⇔ `offre="pro"`) ;
//  puis :
//    A4 UN seul `RecapPaiement` (src/abonnement/RecapPaiement.jsx), qui lit `remisesDe(x, …)` et `recapPaiement(` ;
//    A5 le serveur : `mode=checkout` pose le coupon de `remisePremierPaiement`, `mode=abonnement` rend la même
//       (`remisePremierMois`) — une règle, deux lecteurs ;
//    A6 un code partenaire tapé au moment de payer : rattaché, l'écran relit le prix et le paiement ne part PAS sur
//       l'ancien prix (`vrm-abonnement-relire`, `paiement.codeApplique`) ;
//    A7 aucune page publique n'ouvre le paiement (elles mènent à l'app).
//  node scripts/audit-prix-avant-paiement.cjs              le contrôle
//  node scripts/audit-prix-avant-paiement.cjs --mutations  chaque mutation (en mémoire) doit le faire tomber
//  AUDIT_RACINE=<arbre>                                     un autre arbre (l'avant : doit être rouge)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');

const R = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
let MUT = {};
const lire = (f) => {
  let t = '';
  // (28 déc., decoupe) App.jsx découpé (src/ecrans/*.jsx) : « src/App.jsx » se lit en entier (tel qu'écrit), la mutation s'y applique.
  try { t = f === 'src/App.jsx' ? require('./_source-app.cjs').sourceAppCode(R) : fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; }
  const m = MUT[f];
  if (m) { if (t.split(m[0]).length !== 2) throw new Error(`ancre de mutation introuvable ou pas unique dans ${f}`); t = t.replace(m[0], m[1]); }
  return t;
};
const sansCommentaires = (t) => t.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const lister = (d) => { const out = []; const p = path.join(R, d); if (!fs.existsSync(p)) return out; for (const e of fs.readdirSync(p, { withFileTypes: true })) { const rel = path.join(d, e.name); if (e.isDirectory()) out.push(...lister(rel)); else out.push(rel); } return out; };

// La fonction de premier niveau qui contient la position `i` (déclarations en colonne 0).
function fonctionDe(t, i) {
  const re = /^(?:export\s+)?(?:async\s+)?function\s+([A-Za-z0-9_$]+)|^(?:export\s+)?const\s+([A-Za-z0-9_$]+)\s*=/gm;
  let debut = 0, nom = '?', m;
  const bornes = [];
  while ((m = re.exec(t))) bornes.push({ i: m.index, nom: m[1] || m[2] });
  let fin = t.length;
  for (let k = 0; k < bornes.length; k++) {
    if (bornes[k].i <= i) { debut = bornes[k].i; nom = bornes[k].nom; fin = k + 1 < bornes.length ? bornes[k + 1].i : t.length; }
  }
  return { nom, debut, corps: t.slice(debut, fin) };
}

function controles() {
  const res = [];
  const dit = (ok, m, d) => res.push({ ok: !!ok, m, d });
  const fichiers = lister('src').filter((f) => /\.(jsx?|mjs)$/.test(f));
  const ecrans = [];
  for (const f of fichiers) {
    const t = sansCommentaires(lire(f));
    const re = /data-sabonner|ouvrirStripe\([^)]*'checkout'/g;
    let m;
    while ((m = re.exec(t))) {
      const fn = fonctionDe(t, m.index);
      if (fn.nom === 'ouvrirStripe') continue;   // la fonction qui appelle la route, pas un écran
      const cle = f + ':' + fn.nom;
      if (!ecrans.some((e) => e.cle === cle)) ecrans.push({ cle, f, fn });
    }
  }
  dit(ecrans.length >= 2 && ecrans.some((e) => /AbonnementRequis$/.test(e.cle)) && ecrans.some((e) => /Reglages\.jsx:/.test(e.cle)), `les écrans qui ouvrent le paiement sont trouvés (${ecrans.map((e) => e.cle).join(', ')})`);
  for (const { cle, fn } of ecrans) {
    const c = fn.corps;
    const recaps = [...c.matchAll(/<RecapPaiement x=\{[A-Za-z_$][\w$.]*\} offre=/g)].map((x) => x.index);
    const boutons = [...c.matchAll(/data-sabonner/g)].map((x) => x.index);
    // A1 : chaque bouton qui paie a un récapitulatif juste avant lui (le plus proche, dans la même fonction).
    const avant = boutons.length ? boutons.every((b) => recaps.some((r) => r < b && b - r < 1500)) : recaps.length > 0;
    dit(recaps.length > 0 && avant, `A1 ${cle} : <RecapPaiement x=… offre=…> (le prix payé, remises comprises) AVANT « S’abonner »`, `recaps=${recaps.length} boutons=${boutons.length}`);
    // A2 : aucun prix fait à la main dans un écran qui paie.
    const mains = [/prixLisible\(/, /jours gratuits/, /PRIX_OFFRES_CENTIMES\[/, /\b(?:info|e|x)\.prix(?![\w])/, /\brecapPaiement\(/].filter((x) => x.test(c)).map(String);
    dit(mains.length === 0, `A2 ${cle} : aucun prix calculé à côté du récapitulatif`, mains.join(', '));
  }
  // A3 : la porte paie l'offre dont elle dit le prix.
  // (28 déc., decoupe) lire('src/App.jsx') rend le texte entier de l'app (morceaux de src/ecrans/*.jsx recollés).
  const app = sansCommentaires(lire('src/App.jsx'));
  const ip = app.search(/^function AbonnementRequis\(/m);
  const porte = ip >= 0 ? fonctionDe(app, ip + 5).corps : '';
  dit(/<RecapPaiement x=\{info\} offre="pro"/.test(porte) && /'checkout', impaye \? null : \{ cgv: true, accesImmediat: true, risques: true, plan: 'pro' \}/.test(porte),
    'A3 la porte (AbonnementRequis) : le prix dit est celui de Tout VRM, et le paiement demande Tout VRM');
  // A4 : un seul composant, qui lit la règle.
  const defs = fichiers.filter((f) => /function RecapPaiement\(/.test(sansCommentaires(lire(f))));
  const rc = sansCommentaires(lire('src/abonnement/RecapPaiement.jsx'));
  dit(defs.length === 1 && defs[0] === path.join('src', 'abonnement', 'RecapPaiement.jsx') && /recapPaiement\(offre, annuel, remisesDe\(x, annuel\)\)/.test(rc),
    'A4 UN RecapPaiement (src/abonnement/RecapPaiement.jsx), qui lit la remise du serveur (remisesDe)', defs.join(', '));
  const rp = sansCommentaires(lire('src/abonnement/recapPaiement.js'));
  dit(/const p = remises\.premier;/.test(rp) && /const v = remises\.vie;/.test(rp) && /x && x\.remisePremierMois/.test(rp) && /x && x\.lancement/.test(rp),
    'A4b la règle d’écran lit le 1er mois (`remisePremierMois`) ET l’offre à vie (`lancement`)');
  // A5 : le serveur, une règle pour deux lecteurs.
  const compte = sansCommentaires(lire('api/compte.js'));
  dit((compte.match(/await remisePremierPaiement\(\{/g) || []).length === 2 && /params\.discounts = \[\{ coupon: remise1\.coupon \}\]/.test(compte) && /remisePremierMois: remise1 && !remise1\.pasSu \?/.test(compte),
    'A5 api/compte.js : checkout pose le coupon de remisePremierPaiement, mode=abonnement rend la même remise');
  // A6 : un code tapé au paiement ne part pas sur l'ancien prix.
  const io = app.search(/^async function ouvrirStripe\(/m);
  const os_ = io >= 0 ? fonctionDe(app, io + 5).corps : '';
  const reglages = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
  dit(/if \(rr\.ok\) \{ try \{ window\.dispatchEvent\(new Event\('vrm-abonnement-relire'\)\); \} catch \(_\) \{\} return tr\('paiement\.codeApplique'\); \}/.test(os_)
      && /addEventListener\('vrm-abonnement-relire'/.test(reglages) && /addEventListener\('vrm-abonnement-relire'/.test(app.replace(os_, '')),
    'A6 un code partenaire rattaché au toucher : le prix est relu (Réglages et porte), le paiement attend le toucher suivant');
  // A7 : aucune page publique n'ouvre le paiement.
  const pub = lister('public').filter((f) => /\.(html|js)$/.test(f) && !/\.min\.js$/.test(f) && !/VRM-|assets/.test(f));
  const ouvrent = pub.filter((f) => /mode=checkout|checkout\.stripe\.com/.test(lire(f)));
  dit(ouvrent.length === 0, 'A7 aucune page publique n’ouvre le paiement (elles mènent à l’app)', ouvrent.join(', '));
  return res;
}

const MUTATIONS = [
  ['porte sans récapitulatif', 'src/App.jsx', '        {!impaye && !paiementFerme && <RecapPaiement x={info} offre="pro" style={{ marginTop: 12 }}/>}\n', ''],
  ['porte : prix fait à la main', 'src/App.jsx', ": tr('porte.offre', { nom: tr('offres.nom.pro') })}", ': `${prixLisible(info && info.prix)}, sans engagement.`}'],
  ['abonnement terminé : l’ancien prix dans la phrase', 'src/ecrans/Reglages.jsx', "`reprends l’abonnement${portePaiementFerme ? '' : ', sans engagement'}`", "`reprends l’abonnement${portePaiementFerme ? '' : ` : ${prixLisible(e.prix)}, sans engagement`}`"],
  ['porte : paie une autre offre', 'src/App.jsx', "{ cgv: true, accesImmediat: true, risques: true, plan: 'pro' }", '{ cgv: true, accesImmediat: true, risques: true }'],
  ['vitrine : récapitulatif retiré', 'src/ecrans/Reglages.jsx', "      <RecapPaiement x={e} offre={cle} annuel={formule === 'annuel' && !!annuelDe(e, cle)}/>\n", ''],
  ['composant : remise du serveur pas lue', 'src/abonnement/RecapPaiement.jsx', 'recapPaiement(offre, annuel, remisesDe(x, annuel))', 'recapPaiement(offre, annuel)'],
  ['règle : à vie oublié', 'src/abonnement/recapPaiement.js', '  const v = remises.vie;', '  const v = null;'],
  ['code tapé : paiement sur l’ancien prix', 'src/App.jsx', "      if (rr.ok) { try { window.dispatchEvent(new Event('vrm-abonnement-relire')); } catch (_) {} return tr('paiement.codeApplique'); }\n", ''],
  ['checkout sans la règle', 'api/compte.js', '    params.discounts = [{ coupon: remise1.coupon }];', '    params.discounts = [];'],
];

function rapport(res) {
  let ko = 0;
  for (const r of res) { if (!r.ok) ko++; console.log(`${r.ok ? '✅' : '❌'} ${r.m}${!r.ok && r.d ? ' — ' + r.d : ''}`); }
  return ko;
}

if (process.argv.includes('--mutations')) {
  let attrapees = 0;
  MUT = {};
  const t = controles().filter((r) => !r.ok).length;
  console.log(`${t === 0 ? '✅' : '❌'} témoin : l’arbre non muté est vert`);
  for (const [nom, f, de, vers] of MUTATIONS) {
    MUT = { [f]: [de, vers] };
    let rouges;
    try { rouges = controles().filter((r) => !r.ok); } catch (e) { console.log(`❌ mutation « ${nom} » : ${e.message}`); continue; }
    if (rouges.length) { attrapees++; console.log(`✅ mutation « ${nom} » → ${rouges.length} rouge(s) : ${rouges[0].m}`); }
    else console.log(`❌ mutation « ${nom} » : l’audit reste VERT`);
  }
  MUT = {};
  console.log(`\n${attrapees}/${MUTATIONS.length} mutations attrapées.`);
  process.exit(t === 0 && attrapees === MUTATIONS.length ? 0 : 1);
}
const ko = rapport(controles());
console.log(`\n${ko ? '❌' : '✅'} audit-prix-avant-paiement : ${ko ? ko + ' rouge(s)' : 'tout est vert'}`);
process.exit(ko ? 1 : 0);
