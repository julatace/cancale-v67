// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT « ONGLETS D'ACHATS » (19 déc. 2026 au soir) — src/achats/ongletsAchats.js, exécuté. Chaque état d'achat INVENTÉ tombe dans
//  UN onglet, le bon ; la somme des onglets = le total ; « À confirmer » exige « Arrivé » SANS finalisation lue ; « À retirer »
//  s'ouvre d'abord dès que quelque chose attend. `--racine <arbre>` : l'arbre d'avant (rouge : le module n'existe pas).
//  Mutations : `--mutation valide` (la finalisation ignorée) ⇒ rouge ; `--mutation auPoint` (l'achat « au point » sans colis en route) ⇒ rouge.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine');
const RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
const iM = process.argv.indexOf('--mutation');
const MUT = iM > 0 ? process.argv[iM + 1] : '';
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + d : '')); } };

(async () => {
  const src = path.join(RACINE, 'src/achats/ongletsAchats.js');
  let M = {};
  if (!fs.existsSync(src)) dit(false, 'O0 le module des onglets existe');
  else {
    let code = fs.readFileSync(src, 'utf8');
    if (MUT === 'valide') code = code.replace('&& !t.ligne.etape.valide', '');
    if (MUT === 'auPoint') code = code.replace("t.cat === 'confirmer' ||", 'false ||');
    const f = path.join(os.tmpdir(), `onglets-achats-${process.pid}.mjs`); fs.writeFileSync(f, code);
    try { M = await import(pathToFileURL(f).href); } catch (e) { dit(false, 'O0 le module se charge', e.message); }
    fs.rmSync(f, { force: true });
  }
  const part = typeof M.partagerOnglets === 'function' ? M.partagerOnglets : null;
  // Des achats INVENTÉS, un par état (la forme des cases de troisCases : tuiles { cle, cat, ligne: { statut, etape } }).
  const T = (cle, cat, statut, etape) => ({ cle, cat, ligne: { statut, etape } });
  const P = {
    retirer: [{ cle: 'c1', tx: '1', compte: true }, { cle: 'c2', tx: '3', compte: false }], verif: [{ cle: 'v1', tx: '2', compte: false }],
    cours: [T('paye', 'autre', 'paye', { step: 1 }), T('route', 'route', 'route', { step: 2 }), T('aupoint', 'confirmer', 'retirer', { step: 3 }),
      T('relier-point', 'relier', 'retirer', { step: 3 }), T('relier-route', 'relier', 'route', { step: 2 })],
    finalises: [T('livre', 'autre', 'arrive', { step: 4 }), T('remis-transp', 'autre', 'arrive', { step: 4, parTransporteur: true }),
      T('finalise', 'autre', 'arrive', { step: 4, valide: true }), { cle: 'vc:1', site: 'vestiaire', etat3: 'finalises', ligne: null }],
    annules: [T('annule', 'autre', 'annule', { step: 0 })], retours: [T('retour', 'autre', 'renvoyer', { step: 1, retour: true })],
  };
  const totalP = P.retirer.length + P.verif.length + P.cours.length + P.finalises.length + P.annules.length + P.retours.length;
  const o = part ? part(P) : null;
  const ou = (cle) => { if (!o) return []; return ['auPoint', 'route', 'confirmer', 'termines', 'annules', 'retours', 'colis', 'verif'].filter((k) => (o[k] || []).some((t) => t.cle === cle)); };
  if (o) {
    dit(o.total === totalP, 'O1 la somme des onglets = le total (aucun achat perdu, aucun compté deux fois)', `${o.total} / ${totalP}`);
    const tous = ['c1', 'c2', 'v1', 'paye', 'route', 'aupoint', 'relier-point', 'relier-route', 'livre', 'remis-transp', 'finalise', 'vc:1', 'annule', 'retour'];
    const doubles = tous.filter((k) => ou(k).length !== 1);
    dit(!doubles.length, 'O2 chaque achat est dans UN onglet', JSON.stringify(doubles.map((k) => [k, ou(k)])));
    dit(ou('livre')[0] === 'confirmer' && ou('remis-transp')[0] === 'confirmer', 'O3 « livré » ou remis par le transporteur, pas finalisé ⇒ À confirmer', JSON.stringify([ou('livre'), ou('remis-transp')]));
    dit(ou('finalise')[0] === 'termines' && ou('vc:1')[0] === 'termines', 'O4 finalisé (ou finalisé lu par un autre site) ⇒ Terminés', JSON.stringify([ou('finalise'), ou('vc:1')]));
    dit(ou('aupoint')[0] === 'auPoint' && ou('relier-point')[0] === 'auPoint' && ou('relier-route')[0] === 'route', 'O5 « au point » selon Vinted sans colis relié ⇒ À retirer (code pas lu), jamais En route', JSON.stringify([ou('aupoint'), ou('relier-point'), ou('relier-route')]));
    // (19 déc. nuit) la puce = les VRAIS colis à retirer (la règle du héros : `compte`), les « à vérifier » ont leur nombre.
    const heros = P.retirer.filter((c) => c && c.compte).length;
    dit(o.n.retirer === heros && heros === 1, 'O6 la puce « À retirer » = les colis comptés, le même nombre que le héros « Colis à retirer »', `${o.n.retirer} / héros ${heros}`);
    dit(o.n.aVerifier === 4, 'O6b les « à vérifier » (colis non compté, règle des points, au point sans colis) ont LEUR nombre, hors de la puce', String(o.n.aVerifier));
    dit(M.ongletOuvert('', { retirer: 0, aVerifier: 2 }) === 'retirer', 'O6c rien à retirer mais des « à vérifier » ⇒ « À retirer » s’ouvre quand même (ils y sont)');
    dit(M.ongletOuvert('', o.n) === 'retirer' && M.ongletOuvert('', { retirer: 0 }) === 'route' && M.ongletOuvert('termines', o.n) === 'termines', 'O7 « À retirer » s’ouvre d’abord dès que quelque chose attend ; le choix de la visite gagne');
    dit(['{}', '{"retours":2}'].every((x) => JSON.stringify(M.ongletsMontres(JSON.parse(x))) === JSON.stringify(['tous', 'route', 'retirer', 'confirmer', 'retires', 'retours', 'annules', 'termines'])), 'O8 (27 déc. nuit : « les litiges et à retourner, c’est la même chose ») les huit onglets, toujours là et dans le même ordre (rien ne bouge)');
    { const q = part({ ...P, retours: [...P.retours, T('litige', 'autre', 'renvoyer', { step: 1, litige: true })], finalises: [...P.finalises, { ...T('retire', 'autre', 'arrive', { step: 4, valide: true }), ligne: { statut: 'arrive', etape: { step: 4, valide: true }, retrait: { ms: 5 } } }] });
      dit(q.total === totalP + 2 && q.n.litiges === undefined && q.n.retours === 2 && q.n.retires === 1 && !q.termines.some((t) => t.cle === 'retire') && q.retours.some((t) => t.cle === 'litige'), 'O10 un litige ⇒ Retours et litiges, un fini retiré ⇒ Retirés : chacun une fois, la somme reste le total', JSON.stringify(q.n)); }
  }
  // La preuve de « Terminé » : etapeAchat pose `valide` sur la commande finalisée, et seulement là.
  const app = fs.readFileSync(path.join(RACINE, 'src/App.jsx'), 'utf8');
  dit(/if \(\/finalis\/i\.test\(s\) \|\| tusDe\(o\) === 'completed'\) return \{ label: 'Arrivé', step: 4, color: C\.muted, valide: true \}/.test(app)
    && (app.match(/valide: true/g) || []).length === 1, 'O9 etapeAchat : `valide` sur la finalisation lue, nulle part ailleurs');
  console.log(ko ? `\n❌ ${ko} rouge(s).` : `\n✅ audit-onglets-achats : ${ok} verts.`);
  process.exit(ko ? 1 : 0);
})();
