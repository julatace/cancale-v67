// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// AUDIT : CHAQUE ÉCRAN DE L'APP À LA BONNE OFFRE (1er janv. 2027, Julien : « tout doit être bien classé dans les abonnements »)
//   node scripts/audit-offres-app.cjs            les contrôles
//   node scripts/audit-offres-app.cjs --prouve   chaque règle réaffaiblie dans une COPIE ⇒ rouge
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// L'inventaire : docs/passation/2027-01-01-offres-app.md. Les règles sont EXÉCUTÉES (api/_lib/plan-regle.js n'est jamais recopié) :
//   P. les noms de passage d'eBay (`ebay_ventes`, `ebay_messages`, `ebay_litige`) s'ouvrent à Starter eBay, comme l'écran où ils mènent ;
//   L. la recherche et le Scanner, ouverts hors des onglets, ne montrent que les objets dont l'écran est ouvert ;
//   C. le cadenas d'un automatisme ouvre la PREMIÈRE offre qui l'a (deux sites ⇒ Elite, jamais Pro) ;
//   K. « Connexions » : un site est verrouillé si, et seulement si, `plateformeDansOffre` le ferme ; Kops, selon `droitsDuPlan().kops` ;
//   E. la carte d'un écran en aperçu propose la moins chère des offres qui l'ouvrent ; toute raison de cadenas vise une offre qui a le droit ;
//   N. un filleul Starter, Pro, Elite porte le nom de SON offre ;
//   S. les SOMMES posées hors des écrans de calcul lisent toutes l'offre (le rendu : scripts/bancs/offres-app-ecrans.cjs).
// `AUDIT_RACINE=<arbre>` : juger un autre arbre. Aucune donnée réelle, aucun réseau.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { spawnSync } = require('child_process');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c ? '' : ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400))); };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const code = (f) => lire(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String((e && e.stack) || e).split('\n').slice(0, 2).join(' ')); } };
const imp = (f) => import('file://' + path.join(RACINE, f));

async function controles() {
  const R = await imp('api/_lib/plan-regle.js');
  const PAYANTES = ['extension', 'pro', 'illimite'];
  const abo = (plan, site) => ({ ok: true, plan, droits: R.droitsDuPlan(plan, site), plateformeSolo: site ? { id: site } : null });

  await essaie('P', async () => {
    const P = await imp('src/abonnement/porteApp.js');
    const ouvert = (portee, t) => P.porteEcranApp(portee, t) === 'ouvert';
    for (const [passage, ecran] of [['ebay_ventes', 'ventes'], ['ebay_messages', 'messages'], ['ebay_litige', 'ventes']]) {
      dit(ouvert(R.PORTEE_EBAY, passage), `P Starter eBay : « ${passage} » s'ouvre (il mène à « ${ecran} », dans son offre)`);
      dit(R.PORTEES_APP.every((p) => ouvert(p, passage) === R.ecranAppOuvert(p, ecran)), `P « ${passage} » est jugé comme « ${ecran} », à chaque portée`);
    }
    dit(!ouvert(R.PORTEE_EBAY, 'garage') && !ouvert(R.PORTEE_EBAY, 'compta') && !ouvert(R.PORTEE_EXTENSION, 'ebay_ventes'), 'P rien d\'autre ne s\'ouvre (Stock, Argent ; ventes eBay à Starter Vinted)');
    // Tout nom que la coque traite comme un passage vers eBay est connu de la porte.
    const app = code('src/App.jsx');
    const passages = [...new Set([...app.matchAll(/if\(tab!==(?:'([a-z_]+)'|(ONGLET_LITIGE_EBAY))\)\s*return;[\s\S]{0,420}?setTab\('plat_ebay'\)/g)].map((m) => m[1] || 'ebay_litige'))];
    dit(passages.length >= 3 && passages.every((p) => ouvert(R.PORTEE_EBAY, p)), 'P tous les passages vers eBay écrits dans la coque s\'ouvrent à Starter eBay', passages);
  });

  await essaie('L', async () => {
    const P = await imp('src/abonnement/porteApp.js');
    const idx = { entrees: ['paire', 'vente', 'achat', 'colis', 'retrait', 'message', 'annonce', 'facture', 'stock', 'retour', 'acheteur', 'type-inconnu'].map((type) => ({ type })), n: 12, nonLues: ['achats'] };
    const types = (p) => (P.indexMontre ? P.indexMontre(idx, p).entrees.map((e) => e.type) : ['pas de porte']);
    dit(types(R.PORTEE_EXTENSION).length === 0, 'L la recherche, à 9,99 € Vinted : aucun article, vente ni prix d\'achat', types(R.PORTEE_EXTENSION));
    dit(types(R.PORTEE_EBAY).includes('vente') && types(R.PORTEE_EBAY).includes('annonce') && !types(R.PORTEE_EBAY).includes('achat') && !types(R.PORTEE_EBAY).includes('stock'), 'L la recherche, à 9,99 € eBay : ses annonces et ses ventes, ni Achats ni Stock', types(R.PORTEE_EBAY));
    dit([R.PORTEE_COMPLETE, R.PORTEE_APERCU].every((p) => P.indexMontre && P.indexMontre(idx, p) === idx), 'L Pro, Elite, Gratuit : la recherche ne change pas');
    dit(P.feuillesFermees && P.feuillesFermees(R.PORTEE_EXTENSION).includes('vrm:retrouver') && P.feuillesFermees(R.PORTEE_COMPLETE).length === 0 && !P.feuillesFermees(R.PORTEE_EBAY).includes('vrm:retrouver'), 'L le Scanner montre ses données : fermé à 9,99 € Vinted, ouvert à 9,99 € eBay et au-dessus');
    dit(/indexMontre\(idxTout, porteeGs\)/.test(lire('src/ecrans/PanneauRecherche.jsx')) && /^garderFeuilles\(/m.test(lire('src/App.jsx')), 'L la loupe et la coque appliquent la porte');
  });

  await essaie('C', async () => {
    const A = await imp('src/automatisations/offreAuto.js'), { LIGNES_OFFRES, DROITS } = await imp('src/abonnement/catalogueOffres.js');
    const faux = [];
    for (const plan of ['gratuit', ...PAYANTES]) for (const [cle, id] of Object.entries(A.LIGNE_DE_AUTO)) {
      const f = A.fermeParOffre(cle, 'site', abo(plan, 'vinted')), l = LIGNES_OFFRES.find((x) => x.id === id);
      if (!f.ferme) continue;
      const attendu = PAYANTES.find((p) => p !== plan && DROITS[l.droit](p) !== false);
      if (f.cible !== attendu) faux.push(`${plan}/${cle} ⇒ ${f.cible}, attendu ${attendu}`);
    }
    dit(faux.length === 0, 'C chaque automatisme fermé propose la première offre qui l\'ouvre', faux.slice(0, 5));
    dit(A.fermeParOffre('retirerEbay', 'site', abo('pro', 'vinted')).cible === 'illimite', 'C un Pro : « Retirer partout » propose Elite, jamais Pro');
    dit(!A.fermeParOffre('retirerEbay', 'site', abo('illimite')).ferme && !A.fermeParOffre('paliers', 'simple', abo('pro', 'ebay')).ferme, 'C Elite et Pro ne sont pas gênés sur ce qu\'ils paient');
    dit(!A.fermeParOffre('paliers', 'simple', null).ferme && !A.fermeParOffre('paliers', 'simple', { ok: true, plan: null }).ferme && !A.fermeParOffre('paliers', 'simple', { ok: true, proprietaire: true, plan: 'gratuit' }).ferme, 'C pas su, plan null, propriétaire : rien de fermé');
  });

  await essaie('K', async () => {
    const K = await imp('src/connexions/toutesConnexions.js');
    const faux = [];
    for (const [plan, site] of [['gratuit', null], ['extension', 'vinted'], ['extension', 'ebay'], ['pro', 'vinted'], ['pro', 'ebay'], ['illimite', null], ['solo', 'leboncoin'], [null, null]]) for (const id of ['leboncoin', 'vestiaire', 'ebay', 'kops', 'souk']) {
      const ferme = plan == null ? false : /kops|souk/.test(id) ? R.droitsDuPlan(plan).kops !== true : R.plateformeDansOffre({ plan, plateforme: site, bride: !!site }, id) !== true;
      if (!!K.verrouDe(id, { plan, plateforme: site }) !== ferme) faux.push(`${plan}/${site} · ${id}`);
    }
    dit(faux.length === 0, 'K « Connexions » suit la règle du serveur, offre par offre et site par site', faux);
    dit(K.verrouDe('ebay', { plan: 'gratuit', proprietaire: true }) === null, 'K jamais de verrou au propriétaire');
  });

  await essaie('E', async () => {
    const O = await imp('src/abonnement/offresApp.js');
    dit(typeof O.offreDeLEcran === 'function' && O.offreDeLEcran('emails') === 'extension', 'E la carte de « E-mails » au Gratuit propose Starter, qui l\'ouvre', O.offreDeLEcran && O.offreDeLEcran('emails'));
    dit(typeof O.offreDeLEcran === 'function' && ['garage', 'communaute', 'ia', 'messites', 'masques', ''].every((t) => O.offreDeLEcran(t) === 'pro'), 'E les écrans que Starter Vinted n\'a pas proposent Pro');
    dit(/cible=\{e\.nouveau \? offreDeLEcran\(tab\)/.test(lire('src/App.jsx')) && /poserOffreDemandee\(e\.nouveau \? offreDeLEcran\(tab\)/.test(lire('src/App.jsx')), 'E la carte ET son bouton visent la même offre');
    const src = code('src/abonnement/ProposerOffre.jsx'), bloc = (src.match(/RAISONS_OFFRE = Object\.freeze\(\{([\s\S]*?)\n\}\);/) || [])[1] || '';
    for (const [raison, droit] of [['filigrane', 'filigrane'], ['numeros', 'numerosVrm'], ['sites', 'plusieursPlateformes'], ['crm', 'crm']]) dit(new RegExp(raison + ': \\{ cible: OFFRE_MINIMALE\\.' + droit + '\\b').test(bloc), `E le cadenas « ${raison} » lit son offre dans la règle`, bloc.slice(0, 200));
  });

  await essaie('N', async () => {
    const { OFFRES_VENDUES } = await imp('api/_lib/plan-offres.js');
    const m = /const OFFRES_NOMMEES = (\[[^\]]*\]);\nexport const nomPlan = (.*);\n/.exec(lire('src/parrainage/StatsParrain.jsx'));
    const nom = m ? new Function('tr', `const OFFRES_NOMMEES = ${m[1]}; return ${m[2]};`)((k) => k) : () => '';
    dit(OFFRES_VENDUES.every((p) => nom(p) === 'offres.nomCourt.' + p) && nom('solo') === 'parrain.offre.solo' && nom('inconnu') === '—' && nom(undefined) === '—', 'N Parrainage : chaque offre porte SON nom (Elite compris), un plan inconnu « — »', OFFRES_VENDUES.concat('inconnu').map(nom));
    dit(/: nomPlan\(f\.plan\);/.test(code('src/parrainage/EcranParrainage.jsx')) && !/parrain\.offre\.(pro|solo)'/.test(code('src/parrainage/EcranParrainage.jsx')), 'N une seule règle de nom pour les deux écrans du parrainage');
    const app = code('src/App.jsx');
    dit((app.match(/\['extension', 'pro'\]\.includes\((?:planLu|avecPlanPaye)/g) || []).length === 0, 'N la barre et le menu du compte nomment aussi Elite');
  });

  await essaie('S', async () => {
    const AE = code('src/ecrans/AnnoncesEgalite.jsx');
    dit(/const sommes = useSommes\(/.test(AE) && /valeur: sommes === 'oui' \? valeur\.centimes : null/.test(AE) && /sansSomme: true/.test(AE), 'S Annonces : la valeur en vente et celle de chaque groupe suivent l\'offre');
    dit(/<EntreePairesDorment plan=\{plan\} sommes=\{sommes\}/.test(AE) && /<FeuillePairesDorment sommes=\{sommes\}/.test(AE), 'S « Articles qui dorment » : l\'argent qui dort suit l\'offre');
    const nus = code('src/ecrans/Comptabilite.jsx').match(/[^&]annStats\.sleepingVal>0\?/g) || [];
    dit(nus.length === 0, 'S l\'ancien écran gardé monté ne dit plus « 410 € » non plus', nus);
    const eb = code('src/ebay/EspaceEbay.jsx'), ec = code('src/ecrans/Ebay.jsx'), app = code('src/App.jsx');
    dit(/sommes === true && vmSur/.test(eb) && /'data-ebe-recu-total': ferme \? 'ferme'/.test(eb) && /owner && !ferme \? lireSources/.test(eb), 'S eBay · accueil et Argent : versé du mois, total reçu et bénéfice suivent l\'offre');
    dit(/sommes === true \? <VentesParPaysEbay/.test(ec) && /sommes === false \? <RangeeVerrou raison="calculs"/.test(ec), 'S Paramètres → eBay : « Argent reçu » et « par pays » suivent l\'offre');
    dit(/sommes === false\) return <Groupe/.test(code('src/ebay/EbayComplet.jsx')) && /if \(sommes !== true\) return undefined; \(async/.test(code('src/ebay/EbayComplet.jsx')), 'S eBay · Outils : les frais du mois, additionnés, suivent l\'offre (rien demandé hors offre)');
    dit(/ca != null && calculsCoque === true \? fmt\(ca\)/.test(app), 'S eBay : « Ventes payées » suit l\'offre');
    dit(/calculs !== true\) return calculs === false/.test(code('src/LitigesEnCours.jsx')), 'S Litiges : les taux par modèle (une analyse) suivent l\'offre');
    dit(/fonctionFermeeIci\('crm'\) \? <ProposerOffre/.test(app) && /fonctionFermeeIci\('crm'\)\) return <FeuilleOffre raison="crm"/.test(code('src/crm/HoteFicheAcheteur.jsx')), 'S eBay · Clients : hors offre, la carte de l\'offre, plus un écran « pas su »');
    // (1er janv. 2027) « Pas su » n'est pas « non » : un Pro, ou le propriétaire, serveur muet, ne lit jamais « fermé » ni « dans l'offre Pro ».
    const parcours = (d) => fs.readdirSync(path.join(RACINE, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? parcours(d + '/' + e.name) : /\.jsx?$/.test(e.name) ? [d + '/' + e.name] : []));
    dit(!parcours('src').some((f) => /useCalculsOuverts/.test(lire(f))), 'S plus aucun écran ne juge l\'offre en deux états (ouvert / fermé)');
    dit(/calculsFermes=\{sommesCarte === false\} calculsPasSus=\{sommesCarte === undefined\}/.test(lire('src/App.jsx')) && !/\.ferme \? (?:\{\}|null : sous)/.test(lire('src/design/CarteStats.jsx')), 'S la carte des chiffres : cadenas sur un « non » lu ; pas su ⇒ ni chiffre, ni cadenas');
    for (const f of ['src/mesSites/MesSites.jsx', 'src/ecrans/Reglages.jsx', 'src/ecrans/Ebay.jsx']) { const t = code(f); const n = (t.match(/action: 'authurl'/g) || []).length, g = (t.match(/if \(!passerPorteSite\('ebay'\)\) return/g) || []).length; dit(n > 0 && g === n, `S ${f} : aucun départ vers eBay sans la porte de l'offre`, { n, g }); }
  });
}

// ── La preuve par mutation ──
const MUTATIONS = [
  ['src/abonnement/porteApp.js', "ebay_ventes: 'ventes', ", ''],
  ['src/abonnement/porteApp.js', "ECRAN_DU_RESULTAT[type] || 'annonces'", "'settings'"],
  ['src/automatisations/offreAuto.js', "['extension', 'pro', 'illimite']", "['extension', 'pro']"],
  ['src/connexions/toutesConnexions.js', "return plateformeDansOffre({ plan, plateforme, bride: !!plateforme }, id) ? null : v;", "return ['gratuit', 'extension'].includes(plan) ? v : null;"],
  ['src/abonnement/offresApp.js', "|| 'pro';", "&& 'pro' || 'pro';"],
  ['src/parrainage/StatsParrain.jsx', "'pro', 'illimite'];", "'pro'];"],
  ['src/App.jsx', 'calculsFermes={sommesCarte === false}', 'calculsFermes={sommesCarte !== true}'],
  ['src/ebay/EbayComplet.jsx', 'if (sommes === false) return <Groupe', 'if (false) return <Groupe'],
  ['src/ecrans/AnnoncesEgalite.jsx', "valeur: sommes === 'oui' ? valeur.centimes : null", 'valeur: valeur.centimes'],
  ['src/ebay/EspaceEbay.jsx', 'sommes === true && vmSur', 'vmSur'],
  ['src/mesSites/MesSites.jsx', "if (!passerPorteSite('ebay')) return Promise.resolve(false);", ''],
  ['src/LitigesEnCours.jsx', 'if (calculs !== true) return calculs === false', 'if (false) return calculs === false'],
];
function prouver() {
  for (const [f, avant, apres] of MUTATIONS) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'oapp-'));
    try {
      for (const x of ['api', 'src']) fs.cpSync(path.join(RACINE, x), path.join(d, x), { recursive: true, dereference: true, filter: (s) => !/\.(png|jpe?g|webp|svg|woff2?|onnx)$/i.test(s) });
      fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(d, 'package.json'));
      const p = path.join(d, f), t = fs.readFileSync(p, 'utf8');
      if (!t.includes(avant)) { dit(false, `mutation ${f} : le texte à changer n'existe plus`); continue; }
      fs.writeFileSync(p, t.replace(avant, apres));
      const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: d }, encoding: 'utf8' });
      dit(r.status !== 0 && /❌/.test(r.stdout), `mutation ${f} ⇒ rouge`, r.stdout.slice(-200));
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  }
}
(async () => {
  if (process.argv.includes('--prouve')) prouver(); else await controles();
  console.log(`\n${ko ? '❌' : '✅'} audit-offres-app : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
