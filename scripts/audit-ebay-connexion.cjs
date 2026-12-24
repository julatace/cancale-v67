// ════════════════════════════════════════════════════════════════════════════
// AUDIT : LA CONNEXION eBAY, BELLE (9 déc., lot `ebay-connexion-belle`)
//   node scripts/audit-ebay-connexion.cjs              (contrôles)
//   node scripts/audit-ebay-connexion.cjs --mutation   (contrôles, puis chaque mutation DOIT rougir)
// ════════════════════════════════════════════════════════════════════════════
// Julien (9 déc.) : « faisait vraiment très très brouillon » ; « un bel onglet de connexion quand on connecte le eBay »,
// « plusieurs comptes bien clair », « particulier / professionnel clair », « un vrai accompagnement ».
// Les VRAIS modules sont EXÉCUTÉS (esbuild → CommonJS) : src/ebay/connexionBelle.js (les règles) et
// src/ebay/ConnexionEbayBelle.jsx rendu par react-dom/server (la feuille native remplacée par un cadre simple : elle
// passe par un portail, absent hors navigateur). Tout est INVENTÉ (pseudos, comptes) ; aucun réseau.
//   A. Particulier / professionnel LU chez eBay, sinon « — » (jamais deviné) ; le site seulement s'il est LU ;
//      le compte par défaut = un compte RELIÉ ; le retour d'eBay désigne un compte par son pseudo, sinon personne ;
//      l'accompagnement s'ouvre SEUL une fois (succès, jamais ouvert), se reprend, se termine ; SKU « VRM-{n°} » seul.
//   B. Le rendu : l'accueil (4 « pourra », 3 « jamais » : étiquette, livraison gratuite, accepter sans toi ; UN bouton
//      blanc) ; la liste des comptes (initiales, site · statut, « Par défaut », « — ») ; le retour (lu / en lecture /
//      erreur + « Réessayer ») ; l'accompagnement (reprend à la 1re étape pas réglée, chiffres lus).
//   C. Les textes : chaque clé `ecx.*` dans les 5 langues ; une phrase ≤ 8 mots ; ni « paire » ni « pointure ».
//   D. Le dessin : mouvement réduit respecté ; aucune couleur en dur, ni ambre ni orange ; quatre formes de bouton.
//   E. Le câblage : Ebay.jsx monte les quatre pièces, plus l'ancienne connexion ; déconnecter reste CONFIRMÉ ;
//      `vrm_ebay_depart` synchronisé ; le serveur lit toujours le type (GetUser) et rend `type`, `siteLu`, `marche`,
//      jamais un jeton dans le registre ; l'app ne lit jamais `ebay_tokens`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const R = process.env.RACINE || path.join(__dirname, '..');
const NM = [path.join(R, 'node_modules'), path.join(R, '..', '..', '..', 'node_modules'), path.join(__dirname, '..', 'node_modules'), path.join(__dirname, '..', '..', '..', '..', 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable (node_modules absent)'); process.exit(1); }
const esbuild = require(path.join(NM, 'esbuild'));
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

const B = 'src/ebay/connexionBelle.js', J = 'src/ebay/ConnexionEbayBelle.jsx', CSS = 'src/ebay/connexion-ebay.css', E = 'src/ecrans/Ebay.jsx';
const MUTATIONS = {
  type_devine:      [B, "return t === 'pro' || t === 'particulier' ? t : null;", "return t === 'pro' ? t : 'particulier';"],
  site_suppose:     [B, 'if (!c || c.siteLu !== true) return null;', 'if (!c) return null;'],
  defaut_non_relie: [B, '.filter((c) => c && c.relie === true);', '.filter((c) => c);'],
  retour_au_hasard: [B, 'return l.length === 1 ? l[0] : null;', "return l[0] || (Array.isArray(comptes) && comptes.length ? comptes[comptes.length - 1] : null);"],
  guide_revient:    [B, "return codeRetour === 'connecte' && !x.fini && x.ouvertLe == null;", "return codeRetour === 'connecte' && !x.fini;"],
  sku_titre:        [B, "const relies = listings.filter((x) => x && SKU_VRM.test(String(x.sku || '').trim())).length;", "const relies = listings.filter((x) => x && /VRM-[A-Z]?\\d+/i.test(String(x.sku || '') + ' ' + String(x.title || ''))).length;"],
  deux_pleins:      [J, '      {passu ? <p className="ecx-note"', '      <BoutonBlanc onClick={() => onConnecter(true)}>{tr(\'ecx.ajouter\')}</BoutonBlanc>\n      {passu ? <p className="ecx-note"'],
  jamais_retire:    [J, "['main', 'ecx.jamais.accepter']];", '];'],
  mouvement:        [CSS, '  @media (prefers-reduced-motion: reduce) {\n    :root:root body :is(.ecx,', '  @media (min-width: 99999px) {\n    :root:root body :is(.ecx,'],
  ambre:            [CSS, '  :root:root body .ecx-compte-alerte { font: 600 13px/19px var(--n-police) !important; color: var(--n-v3-encre) !important; }', '  :root:root body .ecx-compte-alerte { font: 600 13px/19px var(--n-police) !important; color: var(--n-ambre) !important; }'],
  sans_confirmer:   [E, '    if (!ok) return false;\n    setDeconnexion((m) => ({ ...m, [ref]: \'…\' }));', '    setDeconnexion((m) => ({ ...m, [ref]: \'…\' }));'],
  phrase_longue:    ['src/i18n/langues/fr/ebayConnexion.js', '"ecx.phrase": "Tes annonces et ventes eBay, dans VRM.",', '"ecx.phrase": "Toutes tes annonces et toutes tes ventes eBay rangées ici dans VRM.",'],
  mot_paire:        ['src/i18n/langues/fr/ebayConnexion.js', '"ecx.pourra.publier": "Publier tes articles en un toucher",', '"ecx.pourra.publier": "Publier tes paires en un toucher",'],
};

let ok = 0, ko = 0, SILENCE = false;
const echecs = [];
const dit = (bon, quoi, det) => { if (bon) ok++; else { ko++; echecs.push(quoi); } if (!SILENCE) console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && det ? ' — ' + String(det).slice(0, 300) : ''}`); };
const texte = (f, m) => { const t = lire(f); if (!m || m[0] !== f) return t; if (!t.includes(m[1])) throw new Error(`motif de mutation absent dans ${f} : ${m[1].slice(0, 60)}`); return t.replace(m[1], m[2]); };

const FEUILLE = `import React from 'react';
export function Feuille({ ouverte = true, attrs = null, children }) { return ouverte ? React.createElement('div', { 'data-feuille-banc': '', ...(attrs || {}) }, children) : null; }
export default Feuille;`;

async function charger(mutation) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-ecx-'));
  const src = (f) => JSON.stringify(path.join(R, f));
  fs.writeFileSync(path.join(dir, 'entree.jsx'), `
export * as RB from ${src(B)};
export * as CB from ${src(J)};
export { renderToStaticMarkup } from 'react-dom/server';
export { createElement } from 'react';
export { default as FR } from ${src('src/i18n/langues/fr/ebayConnexion.js')};
export { default as FRTOUT } from ${src('src/i18n/langues/fr.js')};
export { ajouterSourceApp } from ${src('src/i18n/index.js')};
`);
  const plugins = [{ name: 'banc', setup(b) {
    b.onResolve({ filter: /Feuille\.jsx$/ }, (a) => (/natif$/.test(path.dirname(path.resolve(a.resolveDir, a.path))) ? { path: 'feuille-banc', namespace: 'banc' } : undefined));
    b.onLoad({ filter: /.*/, namespace: 'banc' }, () => ({ contents: FEUILLE, loader: 'jsx', resolveDir: NM }));
    if (mutation) {
      const cible = path.join(R, mutation[0]);
      b.onLoad({ filter: /\.(jsx?)$/ }, (a) => (path.resolve(a.path) !== cible ? undefined : { contents: texte(mutation[0], mutation), loader: 'jsx' }));
    }
  } }];
  await esbuild.build({ entryPoints: [path.join(dir, 'entree.jsx')], bundle: true, outfile: path.join(dir, 'sortie.cjs'), format: 'cjs', platform: 'node', jsx: 'automatic',
    loader: { '.js': 'jsx', '.css': 'empty' }, nodePaths: [NM], logLevel: 'silent', plugins, define: { 'process.env.NODE_ENV': '"production"' } });
  const M = require(path.join(dir, 'sortie.cjs'));
  return { M, dir };
}

const compte = (s, re) => (s.match(re) || []).length;
// Le fragment d'une rangée de compte (du `data-ebay-compte-ligne="X"` à la rangée suivante).
const rangee = (html, ref) => { const i = html.indexOf(`data-ebay-compte-ligne="${ref}"`); if (i < 0) return ''; const j = html.indexOf('role="listitem"', i + 10); return html.slice(i, j < 0 ? undefined : j); };
const visible = (html) => html.replace(/<details[\s\S]*?<\/details>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

async function verifier(mutation) {
  let M;
  try { ({ M } = await charger(mutation)); } catch (e) { dit(false, 'les modules de la connexion se chargent (src/ebay/connexionBelle.js, ConnexionEbayBelle.jsx)', String(e && e.message || e).split('\n')[0]); return; }
  const { RB, CB, renderToStaticMarkup: rendre, createElement: h, FR, FRTOUT, ajouterSourceApp } = M;
  ajouterSourceApp(FRTOUT);
  const rend = (C, p) => rendre(h(C, p));

  // ═══ A. LES RÈGLES ═══
  dit(RB.typeLu({ type: 'pro' }) === 'pro' && RB.typeLu({ type: 'particulier' }) === 'particulier', 'A1 professionnel / particulier : la valeur LUE chez eBay (GetUser, SellerBusinessType)');
  dit([{ type: '' }, { type: 'Undefined' }, {}, null].every((c) => RB.typeLu(c) === null && RB.cleType(c) === null), 'A1 pas lu (absent, vide, « Undefined ») ⇒ null ⇒ « — », jamais « particulier » par défaut',
    JSON.stringify([{ type: '' }, {}].map((c) => RB.typeLu(c))));
  const mFR = { nom: 'eBay.fr', devise: 'EUR' };
  dit(RB.marcheLu({ siteLu: true, marche: mFR }) === 'eBay.fr' && RB.marcheLu({ siteLu: false, marche: mFR }) === null && RB.marcheLu({ marche: mFR }) === null, 'A2 le site seulement s’il est LU (`siteLu`) ; supposé eBay.fr ⇒ « — »',
    JSON.stringify([RB.marcheLu({ siteLu: false, marche: mFR })]));
  dit(RB.initiales('vendeur_pro') === 'VP' && RB.initiales('julien') === 'J' && RB.initiales('') === 'e', 'A3 les initiales : « vendeur_pro » ⇒ VP, « julien » ⇒ J, sans pseudo ⇒ e');
  const C3 = [{ principal: true, cle: '', pseudo: 'a', relie: true }, { cle: 'b'.repeat(16), pseudo: 'b', relie: true }, { cle: 'c'.repeat(16), pseudo: 'c', relie: false }];
  dit(RB.compteDefaut(C3, 'b'.repeat(16)) === 'b'.repeat(16) && RB.compteDefaut(C3, 'c'.repeat(16)) === 'principal' && RB.compteDefaut(C3, '') === 'principal' && RB.compteDefaut([], 'x') === null,
    'A4 le compte par défaut : le réglage s’il désigne un compte RELIÉ, sinon le premier relié, sinon personne', JSON.stringify([RB.compteDefaut(C3, 'c'.repeat(16))]));
  dit(RB.compteDuRetour(C3, 'B') === C3[1] && RB.compteDuRetour(C3, '') === null && RB.compteDuRetour(C3, 'zz') === null && RB.compteDuRetour([...C3, { cle: 'd'.repeat(16), pseudo: 'b' }], 'b') === null,
    'A5 le retour d’eBay désigne un compte par SON pseudo (unique) ; sinon personne (jamais « le dernier »)', JSON.stringify([RB.compteDuRetour(C3, 'zz')]));
  const d0 = RB.departDepuis(null);
  dit(RB.ouvrirSeul(d0, 'connecte') === true && RB.ouvrirSeul(d0, 'navigateur') === false && RB.ouvrirSeul(RB.ouvert(d0, 1000), 'connecte') === false && RB.ouvrirSeul(RB.avecEtape(d0, 'fini'), 'connecte') === false,
    'A6 l’accompagnement s’ouvre SEUL une fois : au retour réussi, s’il n’a jamais été ouvert ; jamais après (aucune carte qui revient)', JSON.stringify([RB.ouvrirSeul(RB.ouvert(d0, 1000), 'connecte')]));
  const d1 = RB.avecEtape(RB.avecEtape(d0, 'annonces', 'fait'), 'numeros', 'passe');
  dit(RB.etapeSuivante(d0) === 'annonces' && RB.etapeSuivante(d1) === 'politiques' && RB.etapesReglees(d1) === 2 && RB.reprendreVisible(d1) && !RB.reprendreVisible(RB.avecEtape(d1, 'fini')) && RB.ETAPES.length <= 5,
    'A7 chaque étape se passe et se reprend : la 1re pas réglée revient ; « Reprendre » jusqu’à « Terminer » ; 5 étapes au plus', JSON.stringify(d1));
  dit(RB.departDepuis({ etapes: { annonces: 'oui', politiques: 'fait' }, fini: 'true', ouvertLe: 'x' }).fini === false && RB.departDepuis({ etapes: { annonces: 'oui' } }).etapes.annonces === undefined,
    'A7 l’état relu est nettoyé (une valeur inconnue ne compte pas comme réglée)');
  const L = [{ sku: 'VRM-12' }, { sku: 'vrm-b230' }, { sku: 'VRM12' }, { sku: '', title: 'Article VRM-3' }, { sku: 'VRM-x' }];
  const ar = RB.annoncesReliees(L);
  dit(ar && ar.relies === 2 && ar.total === 5 && RB.annoncesReliees(null) === null, 'A8 une annonce reliée = SKU « VRM-{n°} » exact (identité) ; un titre n’en relie aucune ; pas lues ⇒ « — »', JSON.stringify(ar));
  const p = RB.politiquesLues({ politiquesActivees: true, paiement: [{ nom: 'Paiement immédiat' }], retour: [{ nom: 'Retours 30 jours' }, { nom: 'Sans retour' }], expedition: [] });
  dit(p && RB.resumePolitiques(p.paiement) === 'Paiement immédiat' && RB.resumePolitiques(p.retour) === 'Retours 30 jours +1' && RB.resumePolitiques(p.expedition) === '' && RB.resumePolitiques(RB.politiquesLues({}).paiement) === null && RB.politiquesLues(null) === null,
    'A9 les politiques LUES : leur nom (+N) ; aucune ⇒ « Aucune » ; pas lues ⇒ « — »');

  // ═══ B. LE RENDU ═══
  let html = '';
  try { html = rend(CB.AccueilEbay, { busy: false, onConnecter: () => {} }); } catch (e) { dit(false, 'B1 l’accueil se rend', String(e.message).slice(0, 200)); }
  const vu = visible(html);
  dit(compte(html, /data-ecx-pourra-ligne=/g) === 4, 'B1 accueil : ce que VRM pourra, en 4 rangées à icône', String(compte(html, /data-ecx-pourra-ligne=/g)));
  const jam = (html.match(/data-ecx-jamais-ligne="([a-z]+)"/g) || []).map((x) => x.split('"')[1]);
  // (10 déc. soir, Julien : « minimaliste ») les promesses vivent sous le « ? » (`<details>`), après le bouton : on les lit dans le HTML
  // de ce « ? », pas à l'écran d'arrivée.
  const sousQ = ((/<details[\s\S]*<\/details>/.exec(html) || [''])[0]).replace(/<[^>]+>/g, ' ');
  dit(jam.join(',') === 'etiquette,gratuite,accepter' && /étiquette/i.test(sousQ) && /livraison gratuite/i.test(sousQ) && /offre sans toi/i.test(sousQ) && /data-ecx-jamais-ligne/.test((/<details[\s\S]*<\/details>/.exec(html) || [''])[0]), 'B1 accueil : ce qu’il ne fera JAMAIS — acheter une étiquette, poser la livraison gratuite, accepter sans toi (sous « ? »)', jam.join(','));
  dit(compte(html, /class="n-v4-plein[ "]/g) === 1 && /data-ebay-connecter=""/.test(html) && /Relier mon compte eBay/.test(vu), 'B1 accueil : UN seul bouton plein (le blanc de la v4), « Connecter eBay »', String(compte(html, /class="n-v4-plein[ "]/g)));
  dit(/ecx-titre/.test(html) && /<details/.test(html), 'B1 accueil : un titre, une phrase, le reste sous « Pourquoi ? »');
  const CPT = [
    { principal: true, cle: 'a'.repeat(16), pseudo: 'vendeur_pro', relie: true, type: 'pro', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr' }, jeton: { etat: 'ok', expireLe: Date.parse('2028-01-01'), joursRestants: 700 } },
    { cle: 'b'.repeat(16), pseudo: 'atelier berlin', relie: true, type: 'particulier', site: 'DE', siteLu: true, marche: { nom: 'eBay.de' }, jeton: { etat: 'bientot', expireLe: Date.parse('2026-12-27'), joursRestants: 18 } },
    { cle: 'c'.repeat(16), pseudo: 'troisieme', relie: true, type: '', site: 'FR', siteLu: false, marche: { nom: 'eBay.fr' }, jeton: null },
  ];
  let hc = '';
  try { hc = rend(CB.ComptesEbay, { comptes: CPT, defaut: 'b'.repeat(16), depart: RB.avecEtape(d0, 'annonces', 'fait'), onAjouter() {}, onReconnecter() {}, onDeconnecter() {}, onDefaut() {}, onGuide() {} }); } catch (e) { dit(false, 'B2 la liste des comptes se rend', String(e.message).slice(0, 200)); }
  const ra = visible(rangee(hc, 'principal')), rb = visible(rangee(hc, 'b'.repeat(16))), rc = visible(rangee(hc, 'c'.repeat(16)));
  dit(/VP/.test(ra) && /vendeur_pro/.test(ra) && /eBay\.fr/.test(ra) && /Professionnel/.test(ra), 'B2 compte pro : initiales, pseudo, « eBay.fr · Professionnel » (lus)', ra);
  dit(/eBay\.de/.test(rb) && /Particulier/.test(rb) && /Par défaut/.test(rb) && /[Ee]xpire dans 18 jours/.test(rb) && /data-ebay-reconnecter/.test(rangee(hc, 'b'.repeat(16))), 'B2 compte particulier sur eBay.de, « Par défaut », l’autorisation qui expire dite avec « Reconnecter »', rb);
  dit(compte(rc, /—/g) === 0 && !/·\s*·/.test(rc) && !/Particulier|Professionnel|eBay\.fr/.test(rc), 'B2 compte pas lu : seulement ce qui est connu — ni « — · — », ni statut ou site supposés', rc);
  dit(compte(hc, /Par défaut/g) === 1 && /data-ebay-comptes="3"/.test(hc) && /data-ebay-connecter-autre/.test(hc) && /data-ecx-guide-reprendre="1"/.test(hc), 'B2 un seul « Par défaut » ; « Ajouter un compte eBay » ; « Bien démarrer · 1 sur 4 » à reprendre');
  const hcF = rend(CB.ComptesEbay, { comptes: CPT.slice(0, 1), defaut: 'principal', depart: RB.avecEtape(d0, 'fini'), onAjouter() {}, onReconnecter() {}, onDeconnecter() {}, onDefaut() {}, onGuide() {} });
  dit(!/data-ecx-guide-reprendre/.test(hcF) && !/Par défaut/.test(hcF), 'B2 un seul compte : pas de « Par défaut » ; accompagnement fini ⇒ plus aucune rangée');
  const r1 = rend(CB.RetourEbay, { retour: { statut: 'connecte', compte: 'atelier berlin', nouveau: true }, comptes: CPT, guideAOuvrir: true, onFermer() {}, onCommencer() {} });
  const v1 = visible(r1);
  dit(/data-ebay-retour="connecte"/.test(r1) && /Compte eBay « atelier berlin » ajouté/.test(v1) && /Vérifié chez eBay/.test(v1) && /eBay\.de/.test(v1) && /Particulier/.test(v1) && /ecx-sceau-coche/.test(r1), 'B3 retour réussi : la coche, le compte NOMMÉ, son site et son statut lus chez eBay', v1);
  dit(/data-ecx-retour-suite="guide"/.test(r1) && /Plus tard/.test(v1), 'B3 1re connexion : « Bien démarrer » ou « Plus tard »');
  const r2 = rend(CB.RetourEbay, { retour: { statut: 'connecte', compte: 'atelier berlin', nouveau: true }, comptes: undefined, onFermer() {} });
  dit(/n-v4-os ecx-os/.test(r2) && !/Particulier|—/.test(visible(r2)), 'B3 comptes en lecture : la place gardée (squelette), jamais « — » ni un statut', visible(r2));
  const r3 = rend(CB.RetourEbay, { retour: { statut: 'erreur', raison: 'demande expirée ou faite dans un autre navigateur' }, comptes: CPT, onFermer() {}, onReessayer() {} });
  dit(/data-ebay-retour="navigateur"/.test(r3) && /dans ce navigateur, (en moins de|sous) 30 min/.test(visible(r3)) && /data-ebay-retour-reessayer/.test(r3) && !/autre navigateur/.test(visible(r3).replace(/un autre navigateur\./, '')), 'B3 retour raté : la phrase traduite, son geste, « Réessayer »', visible(r3));
  const r4 = rend(CB.RetourEbay, { retour: { statut: 'erreur', raison: 'clés absentes' }, comptes: CPT, onFermer() {}, onReessayer() {} });
  dit(/data-ebay-retour="cles"/.test(r4) && !/data-ebay-retour-reessayer/.test(r4), 'B3 eBay pas activé : pas de « Réessayer » inutile');
  const g = rend(CB.GuideEbay, { depart: d1, onDepart() {}, onFermer() {}, comptes: CPT, listings: L, onImporter() {}, lirePolitiques: () => null, lireAutomatismes: () => null, onAnnonces() {}, onAutomatismes() {} });
  dit(/data-ecx-etape="politiques"/.test(g) && compte(g, /data-ecx-passer=/g) === 1 && /aria-valuenow="3"/.test(g), 'B4 l’accompagnement reprend à la 1re étape pas réglée (politiques, 3 sur 5), « Passer » présent');
  const g2 = rend(CB.GuideEbay, { depart: RB.avecEtape(d0, 'annonces', 'fait'), onDepart() {}, onFermer() {}, comptes: CPT, listings: L, onImporter() {} });
  // (11 déc., ebay-incroyable : « plus de SKU ni de « politique » à l'écran ») le compte des N° reliés reste, le jargon part.
  dit(/data-ecx-numeros="2\/5"/.test(g2) && !/SKU/.test(visible(g2)), 'B4 étape N° : 2 annonces reliées sur 5 (lues par leur N°), sans le mot « SKU » à l’écran', (g2.match(/data-ecx-numeros="[^"]*"/) || [''])[0]);
  const g3 = rend(CB.GuideEbay, { depart: d0, onDepart() {}, onFermer() {}, comptes: CPT, listings: null, onImporter() {} });
  dit(/data-ecx-annonces=",,"/.test(g3) && /data-ecx-importer/.test(g3), 'B4 étape annonces : pas lues ⇒ « — » par compte, et le geste « Lire mes annonces »', (g3.match(/data-ecx-annonces="[^"]*"/) || [''])[0]);

  // ═══ C. LES TEXTES ═══
  const fr = FR || {};
  const cles = Object.keys(fr);
  const langues = ['en', 'es', 'it', 'de'];
  const manque = [];
  for (const lg of langues) {
    let t = ''; try { t = lire(`src/i18n/langues/${lg}/ebayConnexion.js`); } catch (_) { manque.push(lg + ':fichier'); continue; }
    for (const k of cles) if (!t.includes(JSON.stringify(k) + ':')) manque.push(lg + ':' + k);
    if (!new RegExp(`ebayConnexion\\.js`).test(lire(`src/i18n/langues/${lg}.js`))) manque.push(lg + ':branchée');
  }
  if (!/ebayConnexion\.js/.test(lire('src/i18n/langues/fr.js'))) manque.push('fr:branchée');
  const jsx = sansCommentaires(texte(J, mutation));
  const utilisees = [...new Set((jsx.match(/'ecx\.[a-zA-Z.]+'/g) || []).map((x) => x.slice(1, -1)).filter((k) => !k.endsWith('.')))];
  const absentes = utilisees.filter((k) => !cles.includes(k));
  dit(cles.length >= 60 && !manque.length && !absentes.length, 'C1 chaque clé `ecx.*` existe en français et dans les 4 autres langues, chaque fichier est branché', [...manque, ...absentes].slice(0, 6).join(', '));
  const COURTES = cles.filter((k) => /^ecx\.(titre|phrase|pourra\.|jamais\.|etape\.[a-z]+\.(titre|phrase)|ok\.verifie|fiche\.phrase)/.test(k));
  const longues = COURTES.filter((k) => String(fr[k]).split(/\s+/).filter((m) => /[\p{L}\d]/u.test(m)).length > 8);
  dit(COURTES.length >= 20 && !longues.length, `C2 une phrase visible par bloc, ≤ 8 mots (${COURTES.length} textes) ; le reste sous « Pourquoi ? »`, longues.map((k) => k + ' : ' + fr[k]).join(' | '));
  const tous = langues.map((lg) => { try { return lire(`src/i18n/langues/${lg}/ebayConnexion.js`); } catch (_) { return ''; } }).join('\n') + JSON.stringify(fr);
  const interdits = (tous.match(/\b(paires?|pointures?|sneakers?|baskets?)\b/gi) || []);
  dit(!interdits.length, 'C3 VRM sert tous les vendeurs : ni « paire », ni « pointure », ni basket dans les textes', interdits.slice(0, 4).join(', '));
  const enDur = (jsx.match(/>\s*[A-ZÀ-Ý][a-zà-ÿ]{2,}[^<{]*</g) || []).filter((x) => !/^>\s*(VP|eBay)\s*</.test(x));
  dit(!enDur.length, 'C4 aucun texte visible écrit en dur dans le composant (tout par tr())', enDur.slice(0, 3).join(' | '));

  // ═══ D. LE DESSIN ═══
  const css = texte(CSS, mutation);
  const i0 = css.indexOf('lot ebay-connexion-belle'); const bloc = i0 >= 0 ? css.slice(css.lastIndexOf('/*', i0)) : '';
  const rm = /@media \(prefers-reduced-motion: reduce\) \{\s*:root:root body :is\(\.ecx, \.ecx-retour, \.ecx-fiche, \.ecx-guide\), :root:root body :is\(\.ecx, \.ecx-retour, \.ecx-fiche, \.ecx-guide\) \* \{ animation: none !important; transition: none !important; \}/.test(bloc);
  dit(bloc && /@keyframes ecx-glisse/.test(bloc) && /@keyframes ecx-trace-coche/.test(bloc) && rm, 'D1 les animations (glissement des étapes, coche qui se dessine) ; mouvement réduit ⇒ aucune');
  const sansKeyframes = bloc.replace(/@keyframes[^{]*\{[^}]*\{[^}]*\}[^}]*\}/g, '');
  const enDurC = sansKeyframes.match(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/gi) || [];
  dit(bloc && !enDurC.length && !/ambre|orange|--n-accent|--n-doublon/i.test(sansKeyframes.replace(/\/\*[\s\S]*?\*\//g, '')), 'D2 couleurs par jetons v3 seulement : ni couleur en dur, ni ambre, ni orange, ni rouge', enDurC.slice(0, 3).join(','));
  const delais = [...bloc.matchAll(/var\(--ecx-i, 0\) \* (\d+)ms/g)].map((m) => Number(m[1]));
  dit(delais.length >= 2 && delais.every((d) => d <= 15), 'D3 décalage des rangées ≤ 15 ms (le contenu connu n’attend pas)', delais.join(','));
  const boutons = [...jsx.matchAll(/<button\b[^>]*className="([^"]*)"/g)].map((m) => m[1]);
  const horsForme = boutons.filter((c) => !/\b(sb-touche|sb-lien|ecx-compte-corps)\b/.test(c));
  dit(boutons.length >= 6 && !horsForme.length && /BoutonBlanc/.test(jsx), 'D4 quatre formes de bouton : le blanc (plein), sb-touche, sb-lien, ou la rangée entière', horsForme.join(' | '));
  const cibles = /\.ecx-lien \{[^}]*min-height: 44px/.test(bloc) && /\.ecx-touche \{[^}]*min-height: 44px/.test(bloc) && /\.ecx-compte-corps \{[^}]*min-height: 72px/.test(bloc);
  dit(cibles, 'D5 cibles au doigt ≥ 44 px (liens, touches, rangées de compte)');

  // ═══ E. LE CÂBLAGE ═══
  const eb = sansCommentaires(texte(E, mutation));
  dit(['<AccueilEbay', '<RetourEbay', '<ComptesEbay', '<GuideEbay'].every((x) => eb.includes(x)) && !/ConnexionEbayGuidee|RetourConnexionEbay|EtatJetonEbay/.test(eb), 'E1 l’écran eBay monte l’accueil, le retour, les comptes et l’accompagnement ; l’ancienne connexion est retirée');
  const dec = (eb.match(/const deconnecter = async \(c\) => \{[\s\S]*?\n  \};/) || [''])[0];
  dit(/askConfirm\(/.test(dec) && /if \(!ok\) return false;/.test(dec) && /confirme: true/.test(dec) && /onDeconnecter=\{deconnecter\}/.test(eb), 'E2 déconnecter reste CONFIRMÉ (la feuille du compte passe par la même confirmation, `confirme:true` exigé par la route)');
  dit(/save\(CLE_COMPTE_DEFAUT, ref\)/.test(eb) && /'vrm_ebay_compte_pub'/.test(lire('src/App.jsx')) && /'vrm_ebay_depart'/.test(lire('src/App.jsx')) && /CLE_COMPTE_DEFAUT = 'vrm_ebay_compte_pub'/.test(lire(B)),
    'E3 le compte par défaut = le réglage de publication (`vrm_ebay_compte_pub`) ; l’accompagnement synchronisé (`vrm_ebay_depart`)');
  const lib = lire('api/_lib/ebay.js'), route = lire('api/ebay.js');
  dit(/SellerBusinessType/.test(lib) && /bt === 'commercial' \? 'pro' : bt === 'private' \? 'particulier' : ''/.test(lib) && /siteLu:/.test(route) && /type: c\.type \|\| ''/.test(route) && /marche: m \?/.test(route),
    'E4 le serveur lit le statut chez eBay (GetUser) et rend `type`, `siteLu`, `marche` par compte');
  const reg = (lib.match(/function normaliserRegistre[\s\S]*?\n\}/) || [''])[0];
  dit(reg && !/token|jeton|refresh/i.test(reg.replace(/\/\/.*$/gm, '')) && !/ebay_tokens/.test(sansCommentaires(lire(B)) + jsx), 'E5 jetons : jamais dans le registre lu par l’app, jamais lus par la connexion (une ligne `ebay_tokens{_cle}` par compte, côté serveur)');
}

(async () => {
  const mut = process.argv.includes('--mutation');
  console.log('── audit-ebay-connexion : la connexion eBay, belle');
  await verifier(null);
  const base = { ok, ko };
  console.log(`\n${ok} vert(s), ${ko} rouge(s).`);
  if (!mut) process.exit(ko ? 1 : 0);
  if (ko) { console.log('❌ Les contrôles sont rouges : les mutations ne prouvent rien.'); process.exit(1); }
  let tuees = 0;
  for (const [nom, m] of Object.entries(MUTATIONS)) {
    ok = 0; ko = 0; echecs.length = 0; SILENCE = true;
    try { await verifier(m); } catch (e) { ko++; echecs.push('a levé : ' + e.message); }
    SILENCE = false;
    const rouge = ko > 0;
    if (rouge) tuees++;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ${rouge ? 'rougit' : 'RESTE VERTE'}${rouge ? ' — ' + echecs[0] : ''}`);
  }
  const n = Object.keys(MUTATIONS).length;
  console.log(`\nContrôles : ${base.ok} vert(s). Mutations : ${tuees}/${n} rougissent.`);
  process.exit(tuees === n ? 0 : 1);
})();
