// ════════════════════════════════════════════════════════════════════════════
// AUDIT · LA RECHERCHE UNIQUE TROUVE LES ÉCRANS ET LES RÉGLAGES (22 déc., recherche-unique)
// ════════════════════════════════════════════════════════════════════════════
// Julien (22 déc.) : « une seule recherche pour tout VRM ». La loupe trouvait articles, ventes,
// achats, colis, acheteurs, messages… mais pas un RÉGLAGE. Ici :
//   1. la règle (src/rechercheEcransReglages.js) EXÉCUTÉE : « imprimante » ⇒ le réglage de
//      l'imprimante ; « notifications » ⇒ push ; « colis » ⇒ l'écran Colis ; un N°, un montant,
//      un n° de suivi ne trouvent RIEN ici (ils appartiennent à « Tout sur le N° » et à l'index) ;
//   2. chaque nom est une clé traduite dans les cinq langues ; chaque icône est dans ICON_PATHS ;
//   3. chaque réglage est une RANGÉE rangée dans Paramètres (categories.js ET categoriesV4.js) —
//      sinon « vrm:reglage-sous » ouvrirait Paramètres à la racine sans rien dire ;
//   4. la loupe (src/ecrans/PanneauRecherche.jsx) rend le groupe, ouvre le réglage par
//      DEMANDE_REGLAGE_SOUS + « vrm:reglage-sous », l'écran par setTab — et n'écrit RIEN.
// `--prouve` : chaque mutation doit rendre l'audit ROUGE.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RAC = path.join(__dirname, '..');
const lire = (p) => fs.readFileSync(path.join(RAC, p), 'utf8');

async function juger(src) {
  const rouges = [];
  const dit = (ok, m) => { console.log((ok ? 'OK  ' : 'KO  ') + m); if (!ok) rouges.push(m); };
  // 1. La règle, exécutée sur une copie (les mutations la changent).
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rech-ecr-'));
  fs.writeFileSync(path.join(dir, 'rechercheReglages.js'), lire('src/rechercheReglages.js'));
  fs.writeFileSync(path.join(dir, 'rechercheEcransReglages.js'), src.regle);
  const m = await import(pathToFileURL(path.join(dir, 'rechercheEcransReglages.js')).href);
  const fr = (await import(pathToFileURL(path.join(RAC, 'src/i18n/langues/fr.js')).href)).default;
  const t = (k) => (fr[k] != null ? fr[k] : k);
  const ids = (q) => m.chercherEcrans(q, { trad: t }).map((r) => r.type + ':' + r.id);
  dit(ids('imprimante')[0] === 'reglage:imprimante', '« imprimante » ⇒ le réglage de l’imprimante en tête — ' + JSON.stringify(ids('imprimante')));
  dit(ids('notifications')[0] === 'reglage:push', '« notifications » ⇒ le réglage des notifications — ' + JSON.stringify(ids('notifications')));
  dit(ids('papier').includes('reglage:imprimante'), '« papier » (mot courant de Paramètres) ⇒ l’imprimante');
  dit(ids('colis')[0] === 'ecran:cat_bord', '« colis » ⇒ l’écran Colis en tête — ' + JSON.stringify(ids('colis')));
  dit(ids('mot de passe')[0] === 'reglage:motdepasse', '« mot de passe » ⇒ le mot de passe (mots vides ôtés)');
  dit(ids('NOTIF')[0] === 'reglage:push', 'un début de mot suffit, sans accents ni majuscules');
  for (const q of ['128', 'B125', '52,00 €', 'XW300000007FR', '482913', 'julien_75', 'nike air max 42']) dit(ids(q).length === 0, `« ${q} » (N°, montant, suivi, code, pseudo, titre) ne trouve AUCUN écran ni réglage`);
  const sc = (q) => (m.chercherEcrans(q, { trad: t })[0] || { score: 0 }).score;
  dit(sc('appar') > sc('sombre'), 'le NOM compte plus que les mots courants (« appar » > « sombre »)');
  dit(ids('de la').length === 0 && ids('mes').length === 0, 'des mots vides seuls (« de la », « mes ») ne trouvent rien');
  // (22 déc., train app 5) les mots courants viennent de SA langue (`rechu.mots.<id>`) : « bordereau » en français,
  // « parcels » en anglais ⇒ l'écran Colis.
  dit(ids('expedier')[0] === 'ecran:cat_bord', '« expedier » (mot courant, français) ⇒ l’écran Colis — ' + JSON.stringify(ids('expedier')));
  dit(ids('e').length === 0 && ids('m').length === 0, 'une lettre seule ne cherche rien (2 lettres au moins)');
  dit(ids('resoudre')[0] === 'reglage:depannage', '« resoudre » (dans le NOM seulement, « Résoudre un problème ») ⇒ le dépannage — ' + JSON.stringify(ids('resoudre')));
  m.indexEcrans(null);
  { const enD = (await import(pathToFileURL(path.join(RAC, 'src/i18n/langues/en.js')).href)).default; const tEn = (k) => (enD[k] != null ? enD[k] : k);
    const r = m.chercherEcrans('parcels', { trad: tEn }).map((x) => x.type + ':' + x.id);
    dit(r[0] === 'ecran:cat_bord', '« parcels » (mot courant, anglais) ⇒ l’écran Colis — ' + JSON.stringify(r)); }
  dit(m.chercherEcrans('stock', { trad: t, max: 2 }).length <= 2, 'le nombre de lignes est borné (`max`)');
  // 2. Les noms traduits, les icônes.
  const ent = [...m.ECRANS_RECHERCHE, ...m.REGLAGES_RECHERCHE];
  const dicos = {};
  for (const l of ['fr', 'en', 'es', 'it', 'de']) dicos[l] = (await import(pathToFileURL(path.join(RAC, `src/i18n/langues/${l}.js`)).href)).default;
  const manque = [];
  for (const e of ent) for (const l of Object.keys(dicos)) if (typeof dicos[l][e.cle] !== 'string' || !dicos[l][e.cle].trim()) manque.push(l + ':' + e.cle);
  dit(!manque.length, 'chaque écran et réglage a son nom dans les cinq langues — ' + JSON.stringify(manque.slice(0, 6)));
  for (const k of ['rechu.groupe', 'rechu.sous.reglage', 'rechu.sous.ecran', ...m.ECRANS_RECHERCHE.map((e) => e.motsCle)]) dit(Object.keys(dicos).every((l) => typeof dicos[l][k] === 'string' && dicos[l][k].trim()), `« ${k} » traduit dans les cinq langues`);
  const icones = /const ICON_PATHS = \{([\s\S]*?)\n\};/.exec(src.app);
  const nomsIcones = new Set(icones ? [...icones[1].matchAll(/^\s*['"]?([a-zA-Z0-9_-]+)['"]?\s*:/gm)].map((x) => x[1]) : []);
  const sansIcone = ent.filter((e) => !nomsIcones.has(e.icone)).map((e) => e.icone);
  dit(!!icones && !sansIcone.length, 'chaque icône est dans ICON_PATHS (sinon elle ne dessine rien) — ' + JSON.stringify(sansIcone));
  // 3. Chaque réglage est une rangée rangée dans Paramètres (les deux dispositions).
  const cats = lire('src/parametres/categories.js'), cats4 = lire('src/parametres/categoriesV4.js');
  const perdus = m.REGLAGES_RECHERCHE.filter((r) => !cats.includes(`'${r.id}'`) || !cats4.includes(`'${r.id}'`)).map((r) => r.id);
  dit(!perdus.length, 'chaque réglage est une rangée de Paramètres (classique et v4) — ' + JSON.stringify(perdus));
  dit(!m.REGLAGES_RECHERCHE.some((r) => r.id === 'langue' || r.id === 'fermer'), 'ni la langue (choix caché, 18 déc.) ni « Supprimer mon compte »');
  const ecr = new Set(m.ECRANS_RECHERCHE.map((e) => e.id));
  dit(!ecr.has('settings') && !ecr.has('achats') && !ecr.has('journee'), 'Réglages, Achats, Aujourd’hui restent des ACTIONS de la loupe (pas deux lignes pour un geste)');
  // 4. La loupe.
  const p = src.panneau.replace(/\/\/[^\n]*/g, '');
  dit(/import \{ chercherEcrans \} from '\.\.\/rechercheEcransReglages\.js'/.test(p), 'la loupe importe la règle');
  dit(/chercherEcrans\(qBrut, \{ trad: tr/.test(p) && /q && !estNumQ \? chercherEcrans/.test(p), 'la loupe cherche les écrans avec tr(), jamais pour un N°');
  dit(/\{q && blocEcrans\}/.test(p) && /data-recherche-groupe="ecran"/.test(p), 'le groupe « Écrans et réglages » est rendu');
  dit(/className="vrm-recherche-ligne" onClick=\{\(\)=>ouvrirEcranGs\(r\)\}/.test(p), 'chaque ligne est une ligne de la loupe (flèches, Entrée)');
  const ouvrir = /const ouvrirEcranGs = \(r\) => \{([\s\S]*?)\n\s*setTab\(r\.id\); \};/.exec(p);
  dit(!!ouvrir && /DEMANDE_REGLAGE_SOUS\.id = r\.id/.test(ouvrir[1]) && /vrm:reglage-sous/.test(ouvrir[1]) && /setTab\('settings'\)/.test(ouvrir[1]), 'un réglage ouvre SON panneau (DEMANDE_REGLAGE_SOUS + vrm:reglage-sous)');
  dit(!!ouvrir && !/\b(save|cloudPush|fetch|withOwner|localStorage\.setItem)\s*\(/.test(ouvrir[1]), 'ouvrir n’écrit rien');
  dit(!/\b(fetch|localStorage|save)\s*\(/.test(src.regle.replace(/\/\/[^\n]*/g, '')), 'la règle est pure : ni lecture de base ni stockage');
  dit(/!ecransGs\.length &&/.test(p), '« Aucun résultat » ne s’affiche pas quand un réglage est trouvé');
  // 5. Au téléphone, la loupe est atteignable de chaque onglet : « Chercher dans VRM » en tête du Menu (Aujourd'hui : 3 ronds au plus).
  const menu = /function EcranMenu\([\s\S]*?\n\}\n/.exec(src.app);
  dit(!!menu && /data-n-menu-recherche[^\n]*\n(?:(?!<\/Natif\.Groupe>)[\s\S]){0,1200}vrm:recherche-ouvrir/.test(menu[0])   /* (29 déc., revue Menu n° 8) la loupe DANS le groupe des notifications (une liste) */ && /tr\('rechu\.menu'\)/.test(menu[0]), 'le Menu porte « Chercher dans VRM » (la même loupe que ⌘K)');
  fs.rmSync(dir, { recursive: true, force: true });
  return rouges;
}

(async () => {
  const src = { regle: lire('src/rechercheEcransReglages.js'), panneau: lire('src/ecrans/PanneauRecherche.jsx'), app: require('./_source-app.cjs').sourceAppCode(RAC) }; // (28 déc., decoupe) App.jsx découpé : son texte entier
  if (process.argv.includes('--prouve')) {
    const muts = [
      ['le nom ne compte plus', (s) => ({ ...s, regle: s.regle.replace('if (debut(e.n, w)) score += 3;', 'if (false) score += 3;') })],
      ['les mots vides cherchent aussi', (s) => ({ ...s, regle: s.regle.replace("&& !VIDES.has(w)", '') })],
      ['un chiffre cherche aussi', (s) => ({ ...s, regle: s.regle.replace("if (!/[a-z]/.test(brut)) return [];", '') .replace("w.length >= 2 && ", '') })],
      ['une icône inconnue', (s) => ({ ...s, regle: s.regle.replace("icone: 'box', motsCle: 'rechu.mots.cat_bord'", "icone: 'colisxyz', motsCle: 'rechu.mots.cat_bord'") })],
      ['un réglage qui n’est pas une rangée', (s) => ({ ...s, regle: s.regle.replace("['zoom', 'reglages.zoom.lib'", "['zoomx', 'reglages.zoom.lib'") })],
      ['la langue revient', (s) => ({ ...s, regle: s.regle.replace("['push', 'reglages.push.lib', 'bell2'],", "['push', 'reglages.push.lib', 'bell2'],\n  ['langue', 'reglages.langue.lib', 'gear'],") })],
      ['les mots courants ne sont plus lus', (s) => ({ ...s, regle: s.regle.replace("m: normaliserEcran(t(e.motsCle) === e.motsCle ? '' : t(e.motsCle))", "m: ''") })],
      ['le groupe n’est plus rendu', (s) => ({ ...s, panneau: s.panneau.replace('{q && blocEcrans}', '') })],
      ['le réglage ouvre Paramètres à la racine', (s) => ({ ...s, panneau: s.panneau.replace('DEMANDE_REGLAGE_SOUS.id = r.id; ', '') })],
      ['ouvrir écrit', (s) => ({ ...s, panneau: s.panneau.replace("if (r.type === 'reglage') {", "if (r.type === 'reglage') { save('x', 1);") })],
      ['le Menu sans recherche', (s) => ({ ...s, app: s.app.replace("'data-n-menu-recherche': ''", "'data-n-menu-x': ''") })],
      ['cherché pour un N°', (s) => ({ ...s, panneau: s.panneau.replace('q && !estNumQ ? chercherEcrans', 'q ? chercherEcrans') })],
    ];
    let ok = true;
    for (const [nom, f] of muts) { const r = await juger(f(src)); console.log((r.length ? 'ROUGE ✓ ' : 'VERT ✗ ') + 'mutation : ' + nom); if (!r.length) ok = false; }
    console.log(ok ? '✅ chaque mutation rougit' : '❌ une mutation reste verte'); process.exit(ok ? 0 : 1);
  }
  const r = await juger(src);
  console.log(r.length ? `❌ audit-recherche-ecrans : ${r.length} rouge(s)` : '✅ audit-recherche-ecrans : vert');
  process.exit(r.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
