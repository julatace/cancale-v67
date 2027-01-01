#!/usr/bin/env node
// ── scripts/audit-barre-racine.cjs — LA BARRE RACINE : UN ONGLET PAR SITE, RIEN DE MÉLANGÉ (24 déc. 2026, décision de Julien) ──────────
// Julien (24 déc.) : « quand je clique sur Vinted, ça m'ouvre une page avec des onglets qui changent, avec annonces, ventes, achats,
// tout sur Vinted. Et pareil pour eBay, avec une flèche en haut pour pouvoir revenir en arrière. […] Tout ce qui est mélangé, à part
// Argent, tu ne le mets pas dans la barre en bas. » ; « tu fais un onglet Vinted en bas. Quand on clique dessus, ça réouvre d'autres
// onglets, ça remplace ceux actuels. Et en haut à gauche, on peut revenir en arrière. »
//   R1 la règle (src/navigation/espaces.js, EXÉCUTÉE) : la barre racine par défaut ET tout ce que « Modifier la barre » propose au niveau
//      1 = Ma journée · les sites PROUVÉS · Argent (· Admin du propriétaire) — aucun écran mélangé (Annonces, Ventes, Achats, Messages,
//      Stock, Colis, Favoris…) ; Ma journée en tête, Argent en dernier ; un seul site garde la même structure ; 5 places au plus ;
//   R2 une barre RANGÉE d'avant qui portait des écrans mélangés les perd (rien de mélangé ne revient par un réglage) ;
//   R3 un onglet de site REMPLACE la barre par celle du site : chaque onglet de l'espace vise l'écran de CE site (`plat_<site>`) ;
//   R4 la coque (src/App.jsx) : la barre du bas dessine `idsBarre` ; toucher un site ouvre SON espace ; dans l'espace, la barre ne porte
//      QUE ses onglets ; « ‹ » ramène au niveau 1 (à l'écran où il était) ; la tête de la colonne (ordinateur) = SA barre, sans
//      Messages ajouté d'office ; l'onglet d'un site porte le nombre de ce qui est à faire sur CE site ;
//   R5 ce nombre (src/ecrans/espaceNombres.js `aFaireSite`, EXÉCUTÉ) : la somme des publications de Ventes (sa part du site) et
//      d'Achats (Vinted) ; une part pas sue ⇒ rien (jamais un total partiel présenté complet, jamais un 0 pour « pas su »).
//   R5 (24 déc., pastilles rouges des nouveautés) LA VISITE D'UN ONGLET (src/vu/nouveaute.js, EXÉCUTÉE) : entrée ⇒ pastille 0 ; la
//      surbrillance reste toute la visite ; une capture pour un autre onglet ⇒ +1 là-bas ; sortie ⇒ TOUT est vu (arrivées comprises) ;
//   R6 (24 déc. : « pour les personnes qui n'ont que Vinted, il y aura que Vinted en bas ; tu mettras eBay pour ceux qui ont eBay ; dans
//      le Plus, tous les autres floutés ; eBay ⇒ passer à l'offre supérieure ; les autres, ça arrive bientôt ») la barre = les sites de
//      SON offre lue (et ouverts) ; les autres : 'offre' (ouvert, hors offre) ou 'bientot' (fermé) ; offre pas sue ⇒ la règle d'avant ;
//   R7 la coque : le Menu dessine les autres sites floutés, 'offre' ⇒ la feuille de montée (LA proposition, l'écran des offres sur
//      24,99 €, jamais un paiement ; « Changer plutôt de site » en second), 'bientot' ⇒ l'écran Bientôt.
// `--prouve` : chaque règle réaffaiblie (le texte modifié) doit faire rougir l'audit. ROUGE sur le code d'avant (Stock dans la barre,
// Messages ajouté à la colonne, aucun nombre de site).
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const F_ESP = path.join(R, 'src', 'navigation', 'espaces.js');
const F_NV = path.join(R, 'src', 'vu', 'nouveaute.js');
const F_OFFRE = path.join(R, 'src', 'abonnement', 'plateformeOffre.js');
const F_MONTEE = path.join(R, 'src', 'navigation', 'MonteeSite.jsx');
const F_OUVRIR = path.join(R, 'src', 'abonnement', 'ouvrirOffres.js');
const lire = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch (_) { return ''; } };
const F_APP = path.join(R, 'src', 'App.jsx');
// La liste est tenue ICI (jamais importée du module jugé : une mutation de sa liste ne peut pas affaiblir le contrôle).
// Stock (`garage`) n'y est PAS : l'exception voulue (24 déc., Julien : « on peut mettre Stock, et là on met le filtre eBay, Leboncoin »).
const MELANGES = ['annonces', 'paires', 'ventes', 'achats', 'messages', 'colis', 'cat_bord', 'cat_ventes', 'cat_achats', 'cat_msg', 'favoris', 'emails', 'republier'];
const SITES = ['vinted', 'ebay', 'leboncoin', 'vestiaire'];
const CAS = [null, [], ['vinted'], ['ebay'], ['leboncoin'], ['vinted', 'ebay'], ['ebay', 'vinted', 'leboncoin'], ['vestiaire', 'leboncoin', 'ebay', 'vinted']];
const charger = async (f) => import('file://' + f + '?t=' + Date.now() + Math.random());
// Le module muté s'écrit À CÔTÉ de l'original (ses imports relatifs restent justes), sous un nom à part, effacé après le jugement.
const mutants = [];
function copieMutee(f, a, b) {
  const dst = path.join(path.dirname(f), '.audit-barre-racine-' + process.pid + '-' + mutants.length + '.js');
  fs.writeFileSync(dst, fs.readFileSync(f, 'utf8').replace(a, b)); mutants.push(dst);
  return dst;
}
process.on('exit', () => { for (const m of mutants) { try { fs.unlinkSync(m); } catch (_) {} } });

async function jugerRegle(fEsp) {
  const E = await charger(fEsp);
  const r = []; const dit = (c, m, d) => r.push({ c: !!c, m, d });
  const permis = (sites, proprio) => new Set(['journee', 'garage', 'compta', ...(Array.isArray(sites) ? sites : []), ...(proprio ? ['administration'] : [])]);
  for (const proprio of [false, true]) {
    E.poserProprietaireBarre(proprio);
    for (const sites of CAS) {
      const T = `[${JSON.stringify(sites)}${proprio ? ', propriétaire' : ''}]`;
      const d = E.barreN1Defaut(sites);
      const cat = E.catalogueBarre('n1', sites);
      const ok = permis(sites, proprio);
      dit(d.every((id) => ok.has(id)) && cat.every((id) => ok.has(id)) && ![...d, ...cat].some((id) => MELANGES.includes(id)),
        `R1 ${T} la barre racine et « Modifier la barre » : Ma journée · sites · Stock · Argent seulement, rien d'autre de mélangé`, { d, cat });
      const prouves = Array.isArray(sites) ? SITES.filter((s) => sites.includes(s)) : [];
      const attendu = ['journee', ...prouves.slice(0, 2), 'garage', 'compta'];
      dit(JSON.stringify(d) === JSON.stringify(attendu) && d.length <= 5, `R1 ${T} par défaut : ${attendu.join(' · ')} (Ma journée en tête, Stock puis Argent en dernier, ≤ 5)`, d);
    }
  }
  E.poserProprietaireBarre(false);
  const rangee = { v: 1, tel: { n1: { ids: ['journee', 'garage', 'messages', 'ventes', 'annonces', 'vinted', 'compta'], connus: ['vinted'] } }, ordi: { n1: { ids: ['achats', 'garage', 'journee', 'compta'], connus: [] } } };
  for (const appareil of ['tel', 'ordi']) {
    const b = E.barreDe(rangee, { appareil, barre: 'n1', sites: ['vinted'] }).ids;
    dit(!b.some((id) => MELANGES.includes(id)) && b.includes('compta') && b.includes('journee') && b.length <= 5, `R2 ${appareil} : une barre rangée d'avant perd ses écrans mélangés (Stock gardé)`, b);
  }
  const col = E.barreColonne(rangee, ['vinted']);
  dit(!col.some((id) => MELANGES.includes(id)), 'R2 la tête de la colonne (ordinateur) : rien de mélangé, même rangé', col);
  for (const site of SITES) {
    const ids = E.barreEspaceDefaut(site);
    const cibles = ids.map((id) => { const o = E.ongletEspace(site, id); return o && o.cible ? o.cible.tab : null; });
    dit(ids.length >= 3 && cibles.every((t, i) => t === 'plat_' + site || (site === 'vinted' && ids[i] === 'favoris' && t === 'favoris')),
      `R3 ${site} : sa barre remplace la racine, chaque onglet vise l'écran de CE site`, { ids, cibles });
  }
  dit(E.espaceCourant({ tab: 'ventes', sub: 'vinted', sites: ['vinted', 'ebay'] }) && E.espaceCourant({ tab: 'ventes', sub: 'vinted', sites: ['vinted', 'ebay'] }).site === 'vinted',
    'R3 Ventes · Vinted (lien, notification) ⇒ l’espace Vinted', E.espaceCourant({ tab: 'ventes', sub: 'vinted', sites: ['vinted', 'ebay'] }));
  return r;
}

function jugerCoque(app) {
  const r = []; const dit = (c, m, d) => r.push({ c: !!c, m, d });
  const fn = (nom) => { const k = app.indexOf('function ' + nom + '('); if (k < 0) return ''; const k2 = app.indexOf('\nfunction ', k + 10); return app.slice(k, k2 < 0 ? k + 40000 : k2); };
  const bb = fn('BottomBar'), lat = fn('LateraleNative');
  dit(/const idsNiv=String\(idsBarre\|\|''\)/.test(bb) && /<Natif\.BarreOnglets onglets=\{ongletsNiveaux\}/.test(bb), 'R4 la barre du bas dessine `idsBarre` (la règle), aucune autre liste');
  dit(/if\(SITES_ESPACE\.includes\(id\)\)\{ setVise\(id\); revenirSurOnglet\(\); allerEspace\(id,''\); return; \}/.test(bb), 'R4 toucher un site ouvre SON espace');
  dit(/\? idsNiv\.map\(\(id\)=>\{ const o=ongletEspace\(espSite,id\); if\(!o\) return null;/.test(bb), 'R4 dans un espace, la barre ne porte que les onglets de ce site');
  dit(/<BandeauEspace key=\{espace\.site\} site=\{espace\.site\} onRetour=\{(?:tab === 'annonces' && annoncesAncien && !vueSite \? \(\) => \{ setAnnoncesAncien\(null\); setPlatSub\(null\); \} : )?retourNiveau1\}/.test(app) && /const versN1 = \(\) => \{[^\n]*setTab\(dernierN1Ref\.current \|\| 'journee'\); \};/.test(app) && /if \(espaceRef\.current\) versN1\(\); \}\); return; \}\s*versN1\(\);/.test(app), 'R4 « ‹ » ramène au niveau 1, à l’écran où il était');
  dit(!!lat && /const tete = idsNiv\.map\(entreeTete\)/.test(lat) && !/\.\.\.\(idsNiv\.includes\('messages'\) \? \[\] : \['messages'\]\)/.test(lat), 'R4 la tête de la colonne = SA barre, sans Messages ajouté d’office');
  dit(/const tete = ordi \? \[\{ titre: '', tuiles: idsN1\.filter\(\(id\) => id !== 'messages'\)\.map\(tuileOnglet\)\.filter\(Boolean\) \}\] : \[\];/.test(app)
    && /cle: 'gestion', tuiles: \[tuile\('messages'\),/.test(app), 'R4 ordinateur : Messages quitte la tête et reste joignable (1re entrée de « Gestion »)');
  // (24 déc., Julien : « comme sur iPhone, des pastilles rouges avec un 1 pour savoir le nombre de nouveautés ») UNE pastille par onglet = les nouveautés.
  // (27 déc.) l'onglet passe par `NouveauEcranOuDiode` : le point d'un écran jamais ouvert (sans nombre), sinon la MÊME pastille des nouveautés.
  dit(/const n=0;/.test(bb) && /const nM=0;/.test(bb) && /<DiodeEspace site=\{t\.site\} place="barre"\/>/.test(bb) && (/<DiodeNouveaux ecran=\{t\.id\} place="barre"\/>/.test(bb) || (/<NouveauEcranOuDiode ecran=\{t\.id\} cle=\{t\.id\} place="barre"\/>/.test(bb)
    && /function NouveauEcranOuDiode\(\{[^)]*\}\) \{\s*useEcransVusTick\(\);\s*if \([^\n]*ecranNouveau\(ecran\)\) return place === 'barre'\s*\? <><span className="vrm-nav-nouveau-point" data-nav-nouveau=\{cle\} aria-hidden="true"\/><span className="vrm-sr-seul"> · \{tr\('nouveaux\.badge'\)\}<\/span><\/>\s*:[^\n]*\s*return <DiodeNouveaux ecran=\{ecran\} dejaN=\{dejaN\} place=\{place\}\/>;\s*\}/.test(app))) && /<DiodeEspace site=\{espSite\} onglet=\{id\} place="barre"\/>/.test(bb),
    'R4 barre du bas : la pastille de chaque onglet (racine et espace) = les nouveautés (le registre unique), aucun nombre « à faire »');
  dit(/<DiodeEspace site=\{t\.site\} place="lat"\/>/.test(lat) && /place="lat"\/>, pastille: undefined,/.test(lat) && /<DiodeEspace site=\{espSite\} onglet=\{o\.id\} place="lat"\/>/.test(lat), 'R4 colonne de l’ordinateur : la même pastille de nouveautés au bout de chaque entrée');
  dit(/poserVisiteOnglet\(cleVisite, genresOnglet\(/.test(app), 'R4 la coque pose la visite de l’onglet montré à chaque changement d’onglet');
  // (24 déc., Julien après essai : « quand je clique sur l'onglet Vinted, ça me met les 11 articles, Vinted, compte, extension… Ça, tu dégages »)
  dit(!/<EspaceSite\b/.test(app) && !/<EspaceEbayChoix\b/.test(app) && /\{\/\^espace_\(vinted\|ebay\|leboncoin\|vestiaire\)\$\/\.test\(tab\)&&<Squelette ecran="annonces"\/>\}/.test(app)
    && /if \(m && !estBientotIci\(m\[1\]\)\) NAV_ESPACE\.aller\(m\[1\], ''\);/.test(app), 'R4 aucune page intermédiaire d’un site : `espace_<site>` part sur l’onglet d’entrée de l’espace (prouvé ou non), seul un site fermé garde « Bientôt »');
  return r;
}

async function jugerOffre(fEsp, fOffre) {
  const E = await charger(fEsp), O = await charger(fOffre);
  const r = []; const dit = (c, m, d) => r.push({ c: !!c, m, d });
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const tous = ['vinted', 'ebay', 'leboncoin', 'vestiaire'];
  const f = typeof O.sitesDeLOffreIci === 'function' ? O.sitesDeLOffreIci : null;
  dit(!!f && typeof E.sitesBarreOffre === 'function' && typeof E.sitesAutres === 'function', 'R6 `sitesDeLOffreIci`, `sitesBarreOffre`, `sitesAutres` existent');
  if (!f || typeof E.sitesBarreOffre !== 'function' || typeof E.sitesAutres !== 'function') return r;
  dit(eq(f({ plan: 'extension', plateformeSolo: 'vinted' }), ['vinted']) && eq(f({ plan: 'pro', plateformeSolo: { id: 'ebay' } }), ['ebay']) && eq(f({ plan: 'extension' }), ['vinted']), 'R6 9,99 / 19,99 € : SA plateforme lue (absente ⇒ Vinted)');
  dit(eq(f({ plan: 'illimite' }).slice(0, 2), ['vinted', 'ebay']), 'R6 24,99 € : Vinted et eBay');
  dit(f({ plan: 'pro', proprietaire: true }) === null && f({ plan: null }) === null && f(null) === null && f({ ok: false, plan: 'pro' }) === null, 'R6 propriétaire, plan null, pas su ⇒ l’offre ne borne rien (null)');
  const B = (prouves, offre, ouverts) => E.sitesBarreOffre({ prouves, offre, ouverts });
  dit(eq(B(['vinted', 'ebay'], ['vinted'], tous), ['vinted']), 'R6 offre Vinted, eBay prouvé : la barre = Vinted seul', B(['vinted', 'ebay'], ['vinted'], tous));
  dit(eq(B([], ['vinted'], ['vinted']), ['vinted']), 'R6 offre Vinted, aucun compte relié encore : Vinted (l’offre est SON choix, lu)');
  dit(eq(B(['vinted'], ['ebay'], tous), ['ebay']), 'R6 offre eBay seul : la barre = eBay');
  dit(eq(B(null, tous, ['vinted', 'ebay']), ['vinted', 'ebay']), 'R6 24,99 € : Vinted et eBay (les sites fermés n’y entrent pas)');
  dit(eq(B(['vinted', 'ebay'], null, tous), ['vinted', 'ebay']) && B(null, null, tous) === null, 'R6 offre pas sue / propriétaire : la règle d’avant (les sites prouvés)');
  // (30 déc., lancement) l'interrupteur `PLATEFORMES_BIENTOT` (src/plateformesVisibles.js, à côté de espaces.js) cache Leboncoin
  // et Vestiaire à tous : leur tuile « bientôt » ne s'attend que s'ils ne sont pas cachés (la règle reste juste dans les deux sens).
  let cache = () => false;
  try { const PV = await charger(path.join(path.dirname(path.dirname(fEsp)), 'plateformesVisibles.js')); cache = PV.plateformeCachee; } catch (_) { /* avant le 30 déc. : rien de caché */ }
  const vu = (t) => t.split(',').filter((x) => x && !cache(x.split(':')[0])).join(',');
  const A = (offre, ouverts) => E.sitesAutres({ offre, ouverts }).map((x) => x.site + ':' + x.etat).join(',');
  dit(A(['vinted'], ['vinted', 'ebay']) === vu('ebay:offre,leboncoin:bientot,vestiaire:bientot'), 'R6 offre Vinted, eBay ouvert : eBay ⇒ offre supérieure ; Leboncoin, Vestiaire ⇒ bientôt', A(['vinted'], ['vinted', 'ebay']));
  dit(A(['ebay'], ['vinted', 'ebay']) === vu('vinted:offre,leboncoin:bientot,vestiaire:bientot'), 'R6 offre eBay seul : Vinted ⇒ offre supérieure (même feuille)', A(['ebay'], ['vinted', 'ebay']));
  dit(A(['vinted'], ['vinted']) === vu('ebay:bientot,leboncoin:bientot,vestiaire:bientot'), 'R6 eBay encore fermé aux clients : eBay ⇒ bientôt (aucune montée vers une offre fermée)', A(['vinted'], ['vinted']));
  dit(A(null, tous) === '' && A(tous, tous) === '', 'R6 propriétaire / 24,99 € tout ouvert : aucun site flouté', A(null, tous));
  return r;
}
function jugerMenu(app, montee, offres) {
  const r = []; const dit = (c, m, d) => r.push({ c: !!c, m, d });
  dit(/const sitesN1 = sitesBarreOffre\(\{ prouves: sitesN1Prouves, offre: sitesDeLOffreIci\(aboBarre\), ouverts: plateformesOuvertesIci\(\), proprietaire: proprioBarre === true \}\);/.test(app), 'R7 la coque : la barre = les sites de SON offre (`sitesBarreOffre`)');
  dit(/const autresSites = sitesAutres\(\{ offre: sitesDeLOffreIci\(\), ouverts: plateformesOuvertesIci\(\) \}\);/.test(app) && /className="vrm-site-floute"/.test(app), 'R7 le Menu : les autres sites en tuiles au logo flouté');
  dit(/onChoisir: bientot \? \(\) => \{ revenirSurOnglet\(\); ouvrirEcranMenu\(cible, setTab\); \} : \(\) => ouvrirMonteeSite\(id\),/.test(app), 'R7 hors offre ⇒ la feuille de montée ; fermé ⇒ l’écran Bientôt');
  dit(/!horsOffre\.has\(id\)\)\.map\(/.test(app) && /horsBarreNiveau1\(idsN1, contexteOnglets\(\)\.sites\)\.filter\(\(id\) => !horsOffre\.has\(id\)\)/.test(app), 'R7 un site hors offre n’est jamais une tuile normale (groupe « Sites », « Autres écrans »)');
  dit(/<HoteMonteeSite\/>/.test(app), 'R7 la feuille de montée est montée par la coque');
  dit(/<ProposerOffre raison="sites"/.test(montee) && /ouvrirOffres\('illimite'\)/.test(montee) && !/checkout|stripe|payer\(/i.test(montee) && /data-montee-changer/.test(montee), 'R7 la feuille : LA proposition (24,99 €), l’écran des offres (jamais un paiement), « Changer plutôt de site » en second');
  dit(/OFFRES_DEMANDABLES = Object\.freeze\(\[[^\]]*'illimite'/.test(offres), 'R7 l’écran des offres accepte 24,99 € demandé (sinon il retombait sur 19,99 €)');
  return r;
}
async function jugerVisite(fNv) {
  const N = await charger(fNv);
  const r = []; const dit = (c, m, d) => r.push({ c: !!c, m, d });
  if (typeof N.marquesFinVisite !== 'function' || typeof N.comptesEnVisite !== 'function' || typeof N.genresOnglet !== 'function') { dit(false, 'R5 la règle de la visite d’un onglet existe (src/vu/nouveaute.js)'); return r; }
  const T0 = Date.UTC(2026, 11, 24, 10);
  const brut = { v: 1, depuis: { annonces: T0 - 86400e3, messages: T0 - 86400e3 }, vus: {} };
  const listes = { annonces: { at: T0, items: [['a1', T0 - 3600e3], ['a2', T0 - 1800e3]] }, messages: { at: T0, items: [['m1', T0 - 600e3]] } };
  const journal = [{ genre: 'messages', id: 'j1', ident: 'conv77777', c: '1', t: T0 + 30e3 }];
  const avant = N.comptesGenres(brut, listes, journal);
  dit(avant.annonces === 2 && avant.messages === 2, 'R5 avant la visite : 2 annonces nouvelles, 2 messages', avant);
  const visite = { cle: 'esp:vinted:annonces', genres: N.genresOnglet({ tab: 'annonces', site: 'vinted', onglet: 'annonces' }), debut: T0 };
  const pendant = N.comptesEnVisite(avant, visite);
  dit(pendant.annonces === 0 && pendant.messages === 2, 'R5 entrée sur Annonces : sa pastille s’efface (0), Messages garde la sienne', pendant);
  dit(N.genreEnVisite(visite, 'annonces') && !N.genreEnVisite(visite, 'messages'), 'R5 pendant la visite : la surbrillance d’Annonces reste (aucune note « vu » avant la sortie)');
  // une annonce arrive PENDANT la visite (15 min sur l'onglet)
  const listes2 = { ...listes, annonces: { at: T0 + 900e3, items: [['a3', T0 + 600e3], ...listes.annonces.items] } };
  dit(N.estNouveau(brut, 'annonces', 'a3', T0 + 600e3) && N.comptesEnVisite(N.comptesGenres(brut, listes2, journal), visite).annonces === 0, 'R5 arrivée pendant la visite : elle brille, la pastille de l’onglet montré reste 0');
  dit(N.comptesGenres(brut, listes2, journal).annonces === 3, 'R5 arrivée pendant qu’il est sur un AUTRE onglet : +1 sur Annonces', N.comptesGenres(brut, listes2, journal));
  const apres = N.marquesFinVisite(brut, listes2, visite, T0 + 1200e3);
  dit(!!apres && ['a1', 'a2', 'a3'].every((id) => !N.estNouveau(apres, 'annonces', id, listes2.annonces.items.find((x) => x[0] === id)[1])), 'R5 sortie de l’onglet : TOUT est vu, arrivée pendant la visite comprise (au retour, rien ne brille)');
  dit(!!apres && N.estNouveau(apres, 'messages', 'm1', T0 - 600e3), 'R5 sortie d’Annonces : Messages n’est pas touché');
  const jA = [{ genre: 'annonces', id: 'ja', ident: 'ann99999', c: '1', t: T0 + 1000e3 }];
  dit(!!apres && N.comptesGenres(apres, listes2, jA).annonces === 0, 'R5 une capture du journal arrivée pendant la visite s’éteint aussi à la sortie', apres && N.comptesGenres(apres, listes2, jA));
  dit(N.genresOnglet({ tab: 'garage' }).length === 0 && N.genresOnglet({ tab: 'compta' }).length === 0, 'R5 un onglet sans source de nouveautés : aucune visite, aucune pastille');
  return r;
}

const MUTATIONS = [
  ['R1 Stock retiré de la barre', F_ESP, "  return ['journee', ...s, 'garage', 'compta'];", "  return ['journee', ...s, 'compta'];"],
  ['R1 six places (trois sites + Stock)', F_ESP, "  const s = sitesNiveau1(sites).slice(0, PLACES_MAX - 3);", "  const s = sitesNiveau1(sites);"],
  ['R1 Messages proposable au niveau 1', F_ESP, "export const N1_AJOUTABLES = Object.freeze([]);", "export const N1_AJOUTABLES = Object.freeze(['messages']);"],
  ['R1 Ventes au catalogue', F_ESP, "  ? ['journee', ...sitesNiveau1(sites), 'garage', 'compta',", "  ? ['journee', ...sitesNiveau1(sites), 'garage', 'ventes', 'compta',"],
  ['R2 la barre rangée gardée telle quelle', F_ESP, "if (cat.includes(id) && !l.includes(id)) l.push(id);", "if (!l.includes(id)) l.push(id);"],
  ['R4 Messages ajouté à la colonne', F_APP, "    const tete = idsNiv.map(entreeTete).filter(Boolean);", "    const tete = [...idsNiv, ...(idsNiv.includes('messages') ? [] : ['messages'])].map(entreeTete).filter(Boolean);"],
  ['R4 l’onglet porte le « à faire » au lieu des nouveautés', F_APP, "const n=0;   /*", "const n=nb(t.id);   /*"],
  ['R4 la page intermédiaire revient pour un site non prouvé', F_APP, "if (m && !estBientotIci(m[1])) NAV_ESPACE.aller(m[1], '');", "if (m && sitesNiveau1(sitesN1).includes(m[1])) NAV_ESPACE.aller(m[1], '');"],
  ['R4 la visite n’est plus posée', F_APP, "poserVisiteOnglet(cleVisite, genresOnglet(", "void(cleVisite, genresOnglet("],
  ['R4 Messages perdu à l’ordinateur', F_APP, "cle: 'gestion', tuiles: [tuile('messages'), ", "cle: 'gestion', tuiles: ["],
  ['R4 Messages remis en tête de la colonne', F_APP, "tuiles: idsN1.filter((id) => id !== 'messages').map(tuileOnglet).filter(Boolean) }] : [];", "tuiles: [...idsN1.filter((id) => id !== 'messages').map(tuileOnglet), tuile('messages')].filter(Boolean) }] : [];"],
  ['R6 la barre ignore l’offre', F_ESP, "  if (!Array.isArray(offre)) return prouves;", "  return prouves;"],
  ['R6 un site fermé proposé à la montée', F_ESP, "    if (!o.includes(s)) l.push(Object.freeze({ site: s, etat: 'bientot' }));", "    if (false) l.push(null);"],
  ['R6 le propriétaire bridé', F_OFFRE, "  if (!a || typeof a !== 'object' || a.ok === false || a.proprietaire === true) return null;\n  const plan = typeof a.plan === 'string' && a.plan ? a.plan : null;\n  if (plan == null) return null;\n  const ps = a.plateformeSolo;\n  const pf = ps && typeof ps === 'object' ? ps.id : (typeof ps === 'string' ? ps : null);\n  return SITES_OFFRE_ORDRE", "  if (!a || typeof a !== 'object' || a.ok === false) return null;\n  const plan = typeof a.plan === 'string' && a.plan ? a.plan : null;\n  if (plan == null) return null;\n  const ps = a.plateformeSolo;\n  const pf = ps && typeof ps === 'object' ? ps.id : (typeof ps === 'string' ? ps : null);\n  return SITES_OFFRE_ORDRE"],
  ['R7 eBay hors offre en tuile normale dans « Autres écrans »', F_APP, "horsBarreNiveau1(idsN1, contexteOnglets().sites).filter((id) => !horsOffre.has(id))", "horsBarreNiveau1(idsN1, contexteOnglets().sites)"],
  ['R7 eBay hors offre ouvre son espace', F_APP, "onChoisir: bientot ? () => { revenirSurOnglet(); ouvrirEcranMenu(cible, setTab); } : () => ouvrirMonteeSite(id),", "onChoisir: () => { revenirSurOnglet(); ouvrirEcranMenu(cible, setTab); },"],
  ['R7 la feuille paie directement', F_MONTEE, "onClick: () => { fermer(); ouvrirOffres('illimite'); }", "onClick: () => { fermer(); payer('illimite'); }"],
  ['R7 24,99 € refusé par l’écran des offres', F_OUVRIR, "Object.freeze(['gratuit', 'extension', 'pro', 'illimite'])", "Object.freeze(['gratuit', 'extension', 'pro'])"],
  ['R5 la pastille ne s’efface pas en entrant', F_NV, "  for (const g of visite.genres) if (Number.isFinite(out[g])) out[g] = 0;", ""],
  ['R5 l’arrivée pendant la visite reste nouvelle', F_NV, "    const n = marquerVus(r, g, items, fin);", "    const n = marquerVus(r, g, items.filter((x) => x.t <= visite.debut || x.id === SENTINELLE_VISITE), visite.debut);"],
];

(async () => {
  const app = fs.readFileSync(F_APP, 'utf8');
  const r = [...(await jugerRegle(F_ESP)), ...jugerCoque(app), ...(await jugerVisite(F_NV)), ...(await jugerOffre(F_ESP, F_OFFRE)), ...jugerMenu(app, lire(F_MONTEE), lire(F_OUVRIR))];
  for (const x of r) console.log((x.c ? '✅ ' : '❌ ') + x.m + (x.c || x.d === undefined ? '' : ' — ' + JSON.stringify(x.d)));
  let ko = r.filter((x) => !x.c).length;
  if (process.argv.includes('--prouve')) {
    for (const [nom, f, a, b] of MUTATIONS) {
      const t = fs.readFileSync(f, 'utf8');
      if (!t.includes(a)) { console.log('❌ mutation « ' + nom + ' » : texte introuvable'); ko++; continue; }
      let rm;
      if (f === F_APP) rm = [...jugerCoque(t.replace(a, b)), ...jugerMenu(t.replace(a, b), lire(F_MONTEE), lire(F_OUVRIR))];
      else if (f === F_MONTEE) rm = jugerMenu(app, t.replace(a, b), lire(F_OUVRIR));
      else if (f === F_OUVRIR) rm = jugerMenu(app, lire(F_MONTEE), t.replace(a, b));
      else if (f === F_OFFRE) rm = await jugerOffre(F_ESP, copieMutee(f, a, b));
      else if (f === F_ESP) { const m = copieMutee(f, a, b); rm = [...(await jugerRegle(m)), ...(await jugerOffre(m, F_OFFRE))]; }
      else rm = await jugerVisite(copieMutee(f, a, b));
      const rouge = rm.some((x) => !x.c);
      console.log((rouge ? '✅' : '❌') + ' mutation « ' + nom + ' » ⇒ ' + (rouge ? 'rouge' : 'RESTÉE VERTE'));
      if (!rouge) ko++;
    }
  }
  console.log(ko ? `❌ audit-barre-racine : ${ko} rouge(s)` : '✅ audit-barre-racine : vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
