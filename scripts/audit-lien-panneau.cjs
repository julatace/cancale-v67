#!/usr/bin/env node
// audit-lien-panneau (5.410, 20 nov.) — décision de Julien : « toute action doit être faite dans l'extension ».
// L'app ouvre le panneau par un LIEN (src/ouvrirPanneau.js, lienPanneau) que l'extension LIT (vrm-badge.js,
// lireLienPanneau). Ce banc EXÉCUTE les deux et vérifie :
//  1. même contrat : chaque page / action de l'app est comprise par l'extension, et l'inverse ;
//  2. aller-retour : le lien de l'app, lu par l'extension, rend la page, les ids et l'action voulus ;
//  3. bornes : site étranger ⇒ pas de lien ; ids douteux écartés des DEUX côtés ; 50 ids au plus ; un hôte étranger
//     n'est jamais lu ; les paramètres sont retirés de l'adresse ;
//  4. RIEN ne part : le lecteur ne pose qu'une sélection, une action PRÉ-choisie ou la barre de CONFIRMATION
//     (annConfirme) — jamais un appel d'écriture (secuGeste, envoyer, fetch, sendMessage).
// --mutation : affaiblit chaque règle à son tour et exige le rouge.
const fs = require('fs'), path = require('path'), vm = require('vm');
const RACINE = path.join(__dirname, '..');
const SRC_APP = fs.readFileSync(path.join(RACINE, 'src/ouvrirPanneau.js'), 'utf8');
const SRC_EXT = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension/vrm-badge.js'), 'utf8');

function chargerApp(src) {
  // (25 nov.) src/ouvrirPanneau.js importe la porte (`agirMaintenant`, lot agir-si-connecte) pour `ouvrirPanneau` ; ce
  // banc n'exécute que `lienPanneau` (pure) : l'import est retiré et la porte, jamais appelée ici, est un bouchon qui lève.
  const code = src.replace(/^import [^\n]*$/gm, '').replace(/^export (const|function|let) /gm, '$1 ') + '\n;({ lienPanneau });';
  return vm.runInNewContext(code, { URLSearchParams, encodeURIComponent, agirMaintenant: () => { throw new Error('la porte n’est pas jouée par ce banc'); } });
}
// Le vocabulaire que l'APP envoie : src/actionsExtension.js (chantier actions-extension) s'il est là, sinon sa copie.
const F_ACTIONS = path.join(RACINE, 'src/actionsExtension.js');
const VOCAB_COPIE = [['prix', 'changer'], ['prix', 'baisser'], ['prix', 'remettre'], ['republier', 'republier'], ['republier', 'mettre-en-ligne'], ['republier', 'brouillon'], ['publier', 'creer'], ['publier', 'publier'], ['annonces', 'pause'], ['annonces', 'supprimer'], ['messages', 'repondre'], ['offres', 'repondre'], ['favoris', 'envoyer'], ['automatisations', 'regler'], ['vacances', 'vacances']];
function vocabulaire() {
  if (!fs.existsSync(F_ACTIONS)) return VOCAB_COPIE;
  const t = fs.readFileSync(F_ACTIONS, 'utf8');
  const l = [...t.matchAll(/page:\s*'([a-z-]+)',\s*action:\s*'([a-z-]+)'/g)].map((m) => [m[1], m[2]]);
  return l.length ? l : VOCAB_COPIE;
}
function bloc(src, debut, fin) { const i = src.indexOf(debut); if (i < 0) throw new Error('introuvable : ' + debut); const j = src.indexOf(fin, i); if (j < 0) throw new Error('fin introuvable : ' + fin); return src.slice(i, j); }
function chargerExt(src) {
  const lecteur = bloc(src, '  const PAGES_LIEN = ', '  const lienPanneau = lireLienPanneau();');
  const application = bloc(src, '  const lienPanneau = lireLienPanneau();', '  // 5.409 : Échap ferme');
  const lire = (href) => {
    const u = new URL(href); const remplace = [];
    const ctx = { URLSearchParams, CADRE: false, LISTES: false, location: { hostname: u.hostname, search: u.search, pathname: u.pathname, hash: u.hash }, history: { state: null, replaceState: (_s, _t, url) => remplace.push(url) } };
    const r = vm.runInNewContext(lecteur + '\n;({ r: lireLienPanneau(), PAGES_LIEN, ACTIONS_LIEN });', ctx);
    return Object.assign(r, { remplace });
  };
  return { lire, application };
}

function fichiersApp() {
  const out = []; const tour = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== '__sections__') tour(f); } else if (/\.(jsx?|mjs)$/.test(e.name)) out.push(f); } };
  tour(path.join(RACINE, 'src')); return out;
}
function verifier(srcApp, srcExt) {
  const fautes = [];
  const app = chargerApp(srcApp); const ext = chargerExt(srcExt);
  const { PAGES_LIEN, ACTIONS_LIEN } = ext.lire('https://www.vinted.fr/');
  // 5.473 (Julien, 1er déc. : « non enlève ») : la page « Notifications » est RETIRÉE du panneau. Les onglets sont lus dans
  //    l'extension (`ONGLETS5`) : une page que le panneau n'a plus ne peut être ni visée par l'app ni servie par le lecteur.
  const ONGLETS = ((/const ONGLETS5 = \[([^\]]*)\]/.exec(srcExt.replace(/\/\/[^\n]*/g, '')) || ['', ''])[1].match(/'([a-z]+)'/g) || []).map((x) => x.slice(1, -1));
  if (!ONGLETS.includes('accueil')) fautes.push('les onglets du panneau (ONGLETS5) ne sont pas lisibles');
  const RETIREES = ['notifications'];
  for (const p of RETIREES) if (ONGLETS.includes(p)) fautes.push(`la page retirée « ${p} » est encore un onglet du panneau`);
  const vocab = vocabulaire().concat([['articles', 'masquer'], ['commandes', ''], ['messagerie', ''], ['accueil', '']]);
  // Aucune page de l'app (son vocabulaire, ses appels `ouvrirPanneau` / `lienPanneau` écrits en dur) ne vise une page retirée.
  for (const [page] of vocab) if (RETIREES.includes(page)) fautes.push(`l'app vise encore la page retirée « ${page} »`);
  for (const f of fichiersApp()) { const t = fs.readFileSync(f, 'utf8'); if (/(?:ouvrirPanneau|lienPanneau)\(\{[^}]*page:\s*['"]notifications['"]/.test(t)) fautes.push(`${path.relative(RACINE, f)} ouvre encore le panneau sur « notifications »`); }
  // Un ANCIEN lien `page=notifications` (gardé, partagé) retombe sur l'Accueil, sur chaque site.
  for (const h of ['https://www.vinted.fr/', 'https://www.leboncoin.fr/', 'https://fr.vestiairecollective.com/']) { const x = ext.lire(h + '?vrm=panneau&page=notifications').r; if (!x || x.page !== 'accueil') fautes.push(`un ancien lien page=notifications (${new URL(h).hostname}) ⇒ ${x && x.page} au lieu de l’Accueil`); }
  for (const site of ['vinted', 'leboncoin', 'vestiaire']) for (const [page, action] of vocab) {
    const href = app.lienPanneau({ site, page, ids: ['123', 'ab-9'], action });
    const { r, remplace } = ext.lire(href);
    if (!r) { fautes.push(`l'extension ne lit pas ${href}`); continue; }
    const ATTENDU = { articles: 'annonces', annonces: 'annonces', commandes: 'ventes', messagerie: 'messages', messages: 'messages', offres: 'messages', automatisations: 'automatisations', favoris: 'favoris', republier: 'annonces', prix: 'annonces', publier: 'annonces', vacances: 'parametres', accueil: 'accueil' };
    if (!PAGES_LIEN[page] || r.page !== (ATTENDU[page] || PAGES_LIEN[page]) || !ONGLETS.includes(r.page)) fautes.push(`${site} page « ${page} » ⇒ onglet ${r.page} (inconnue du lecteur ?)`);
    if (action && r.action !== action) fautes.push(`${site} ${page} : l'action « ${action} » de l'app n'est pas comprise (rendu « ${r.action} »)`);
    if (r.ids.join(',') !== '123,ab-9') fautes.push(`${site} ${page} : ids ${r.ids.join(',')}`);
    if (!remplace.length || /vrm=|ids=|action=/.test(remplace[0])) fautes.push(`${site} ${page} : paramètres laissés dans l'adresse`);
  }
  if (!/^https:\/\/fr\.vestiairecollective\.com\//.test(app.lienPanneau({ site: 'vestiaire', page: 'prix' }))) fautes.push('lien Vestiaire inattendu');
  if (!/^https:\/\/www\.vinted\.fr\//.test(app.lienPanneau({ site: 'exemple.com', page: 'prix' }))) fautes.push('un site inconnu ne retombe pas sur vinted.fr');
  const lu = ext.lire('https://www.vinted.fr/?vrm=panneau&page=articles&ids=1,%3Cscript%3E,2&action=detruire').r;
  if (!lu || lu.ids.join(',') !== '1,2') fautes.push('l\'extension garde un id douteux');
  if (lu && lu.action !== '') fautes.push('l\'extension accepte une action hors contrat (« detruire »)');
  if (ext.lire('https://evil.example/?vrm=panneau&page=articles').r !== null) fautes.push('un hôte étranger est lu');
  if (ext.lire('https://www.vinted.fr/?page=articles').r !== null) fautes.push('lu sans vrm=panneau');
  if (ext.lire('https://www.vinted.fr/?vrm=panneau&page=inconnue').r.page !== 'accueil') fautes.push('une page inconnue n’ouvre pas l’Accueil');
  // (26 déc.) les montages des pages (vrac, e-mails, offres…) sont définis dans le même bloc : seul ce que le LIEN fait est jugé.
  // (28 déc., v18-rouges2) Depuis <panneau-a-la-demande> le bloc s'ouvre par « if (lienPanneau) quandPanneau9(() => { » :
  //   l'ancienne ancre « if (lienPanneau) { » n'existait plus, indexOf rendait -1 et l'audit jugeait le DERNIER caractère seul
  //   (les deux contrôles ci-dessous ne pouvaient plus voir le bloc). Le début est cherché par sa forme ; introuvable ⇒ rouge.
  const debutLien = ext.application.search(/if \(lienPanneau\) (?:\{|quandPanneau9\(\(\) => \{)/);
  if (debutLien < 0) fautes.push('le bloc du lien (« if (lienPanneau) … ») est introuvable dans vrm-badge.js');
  const appli = (debutLien < 0 ? '' : ext.application.slice(debutLien)).replace(/\/\/.*$/gm, '');
  if (/secuGeste|envoyer\(|fetch\(|sendMessage|executer|\blancer/i.test(appli)) fautes.push('le lien déclenche un geste au lieu de le préparer');
  if (!/annConfirme\s*=/.test(appli)) fautes.push('masquer/afficher n\'arrivent pas sur la barre de confirmation');
  if (/supprimer/.test(srcExt.slice(srcExt.indexOf('const ACTION_MENU'), srcExt.indexOf('\n', srcExt.indexOf('const ACTION_MENU'))))) fautes.push('« supprimer » est pré-choisi dans un menu (il doit rester SON geste confirmé ailleurs)');
  return fautes;
}
const fautes = verifier(SRC_APP, SRC_EXT);
if (fautes.length) { console.log('❌ audit-lien-panneau\n - ' + fautes.join('\n - ')); process.exit(1); }
console.log(`✅ audit-lien-panneau : chaque lien de l'app (${vocabulaire().length} gestes, 3 sites) est lu par l'extension ; bornes ; rien ne part sans confirmation`);
if (process.argv.includes('--mutation')) {
  const M = [
    ['ext : action hors contrat', 'ext', "if (!ACTIONS_LIEN.includes(action)) action =", "if (!action) action ="],
    ['ext : action de l’app oubliée', 'ext', "'mettre-en-ligne', 'brouillon', 'creer',", "'brouillon', 'creer',"],
    ['ext : page de l’app oubliée', 'ext', " offres: 'messages',", ''],
    ['ext : hôte libre', 'ext', "|| !/(^|\\.)(vinted\\.[a-z.]+|leboncoin\\.fr|vestiairecollective\\.com)$/i.test(String(location.hostname || ''))", ''],
    ['ext : ids non filtrés', 'ext', ".filter((x) => /^[\\w-]{1,40}$/.test(x)).slice(0, 200)", '.slice(0, 200)'],
    ['ext : adresse non nettoyée', 'ext', "history.replaceState(history.state, '', location.pathname + (q ? '?' + q : '') + location.hash);", ''],
    ['ext : geste direct', 'ext', "annConfirme = { k: lienPanneau.action, ids: lienPanneau.ids.slice() };", "secuGeste(lienPanneau.action, lienPanneau.ids);"],
    ['ext : supprimer pré-choisi', 'ext', "masquer: 'masquer', afficher: 'afficher',", "masquer: 'masquer', supprimer: 'supprimer', afficher: 'afficher',"],
    ['ext : commandes mal routées', 'ext', "commandes: 'ventes'", "commandes: 'annonces'"],
    ['ext : la page retirée resservie', 'ext', "notifications: 'accueil'", "notifications: 'notifications'"],
    ['ext : masquer/afficher sans barre de confirmation', 'ext', "annConfirme = { k: lienPanneau.action, ids: lienPanneau.ids.slice() };", "annSel.add(lienPanneau.ids[0]);"],
    ['ext : le bloc du lien changé de forme', 'ext', "if (lienPanneau) quandPanneau9(() => {", "if (lienPanneau) setTimeout(() => {"],
    ['ext : la page retirée remise dans les onglets', 'ext', "const ONGLETS5 = ['accueil', 'messages',", "const ONGLETS5 = ['accueil', 'notifications', 'messages',"],
  ];

  let ok = 0;
  for (const [nom, cote, de, vers] of M) {
    const src = cote === 'app' ? SRC_APP : SRC_EXT;
    if (src.split(de).length !== 2) { console.log(`❌ mutation « ${nom} » : motif absent ou multiple`); process.exit(1); }
    let f; try { f = cote === 'app' ? verifier(src.replace(de, vers), SRC_EXT) : verifier(SRC_APP, src.replace(de, vers)); } catch (e) { f = ['erreur ' + e.message]; }
    if (f.length) ok++; else { console.log(`❌ mutation « ${nom} » reste VERTE`); process.exit(1); }
  }
  console.log(`✅ mutations : ${ok}/${M.length} rouges`);
}
