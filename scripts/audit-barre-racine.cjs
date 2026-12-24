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
// `--prouve` : chaque règle réaffaiblie (le texte modifié) doit faire rougir l'audit. ROUGE sur le code d'avant (Stock dans la barre,
// Messages ajouté à la colonne, aucun nombre de site).
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const F_ESP = path.join(R, 'src', 'navigation', 'espaces.js');
const F_NB = path.join(R, 'src', 'ecrans', 'espaceNombres.js');
const F_APP = path.join(R, 'src', 'App.jsx');
// La liste est tenue ICI (jamais importée du module jugé : une mutation de sa liste ne peut pas affaiblir le contrôle).
const MELANGES = ['annonces', 'paires', 'ventes', 'achats', 'messages', 'garage', 'stock', 'colis', 'cat_bord', 'cat_ventes', 'cat_achats', 'cat_msg', 'favoris', 'emails', 'republier'];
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
  const permis = (sites, proprio) => new Set(['journee', 'compta', ...(Array.isArray(sites) ? sites : []), ...(proprio ? ['administration'] : [])]);
  for (const proprio of [false, true]) {
    E.poserProprietaireBarre(proprio);
    for (const sites of CAS) {
      const T = `[${JSON.stringify(sites)}${proprio ? ', propriétaire' : ''}]`;
      const d = E.barreN1Defaut(sites);
      const cat = E.catalogueBarre('n1', sites);
      const ok = permis(sites, proprio);
      dit(d.every((id) => ok.has(id)) && cat.every((id) => ok.has(id)) && ![...d, ...cat].some((id) => MELANGES.includes(id)),
        `R1 ${T} la barre racine et « Modifier la barre » : Ma journée · sites · Argent seulement, rien de mélangé`, { d, cat });
      const prouves = Array.isArray(sites) ? SITES.filter((s) => sites.includes(s)) : [];
      const attendu = [...['journee', ...prouves].slice(0, 4), 'compta'];
      dit(JSON.stringify(d) === JSON.stringify(attendu), `R1 ${T} par défaut : ${attendu.join(' · ')} (Ma journée en tête, Argent en dernier, ≤ 5)`, d);
    }
  }
  E.poserProprietaireBarre(false);
  const rangee = { v: 1, tel: { n1: { ids: ['journee', 'garage', 'messages', 'ventes', 'annonces', 'vinted', 'compta'], connus: ['vinted'] } }, ordi: { n1: { ids: ['achats', 'garage', 'journee', 'compta'], connus: [] } } };
  for (const appareil of ['tel', 'ordi']) {
    const b = E.barreDe(rangee, { appareil, barre: 'n1', sites: ['vinted'] }).ids;
    dit(!b.some((id) => MELANGES.includes(id)) && b.includes('compta') && b.includes('journee'), `R2 ${appareil} : une barre rangée d'avant perd ses écrans mélangés`, b);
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
  dit(/onRetour=\{retourNiveau1\}/.test(app) && /setTab\(dernierN1Ref\.current \|\| 'journee'\)/.test(app), 'R4 « ‹ » ramène au niveau 1, à l’écran où il était');
  dit(!!lat && /const tete = idsNiv\.map\(entreeTete\)/.test(lat) && !/\.\.\.\(idsNiv\.includes\('messages'\) \? \[\] : \['messages'\]\)/.test(lat), 'R4 la tête de la colonne = SA barre, sans Messages ajouté d’office');
  dit(/const tete = ordi \? \[\{ titre: '', tuiles: idsN1\.filter\(\(id\) => id !== 'messages'\)\.map\(tuileOnglet\)\.filter\(Boolean\) \}\] : \[\];/.test(app)
    && /cle: 'gestion', tuiles: \[tuile\('messages'\),/.test(app), 'R4 ordinateur : Messages quitte la tête et reste joignable (1re entrée de « Gestion »)');
  dit(/nb\('site:'\+t\.site\)/.test(bb) && /badges\['site:' \+ t\.site\]/.test(lat) && /\.\.\.badgesSites \}/.test(app) && /aFaireSite\(s,pub\)/.test(app), 'R4 l’onglet d’un site (barre et colonne) porte ce qui est à faire sur CE site (`aFaireSite`)');
  return r;
}

async function jugerNombre(fNb) {
  const N = await charger(fNb);
  const r = []; const dit = (c, m, d) => r.push({ c: !!c, m, d });
  if (typeof N.aFaireSite !== 'function') { dit(false, 'R5 `aFaireSite` (le nombre de l’onglet d’un site) existe'); return r; }
  const T0 = Date.now();
  const pub = { total: 4, vinted: 2, ebay: 1, leboncoin: 1, vestiaire: null, at: T0 - 60e3 };
  const ret = { total: 3, at: T0 - 60e3 };
  dit(N.aFaireSite('vinted', { aposter: pub, retirer: ret }, T0) === 5, 'R5 Vinted : 2 à envoyer + 3 à retirer = 5', N.aFaireSite('vinted', { aposter: pub, retirer: ret }, T0));
  dit(N.aFaireSite('ebay', { aposter: pub, retirer: ret }, T0) === 1, 'R5 eBay : sa part à envoyer (1), les retraits Vinted n’y entrent pas', N.aFaireSite('ebay', { aposter: pub, retirer: ret }, T0));
  dit(N.aFaireSite('vinted', { aposter: pub, retirer: null }, T0) === null, 'R5 Vinted, retraits pas sus ⇒ rien (jamais un total partiel)', N.aFaireSite('vinted', { aposter: pub, retirer: null }, T0));
  dit(N.aFaireSite('vestiaire', { aposter: pub, retirer: ret }, T0) === null, 'R5 Vestiaire pas lu (null) ⇒ rien, jamais 0', N.aFaireSite('vestiaire', { aposter: pub, retirer: ret }, T0));
  dit(N.aFaireSite('vinted', { aposter: { ...pub, at: T0 - 13 * 3600e3 }, retirer: ret }, T0) === null, 'R5 publication de plus de 12 h ⇒ rien', null);
  dit(N.aFaireSite('vinted', { aposter: null, retirer: ret }, T0) === null && N.aFaireSite('inconnu', { aposter: pub, retirer: ret }, T0) === null, 'R5 rien publié, site inconnu ⇒ rien');
  return r;
}

const MUTATIONS = [
  ['R1 Stock remis dans la barre', F_ESP, "  let l = ['journee', ...s, 'compta'];", "  let l = ['journee', ...s, 'garage', 'compta'];"],
  ['R1 Messages proposable au niveau 1', F_ESP, "export const N1_AJOUTABLES = Object.freeze([]);", "export const N1_AJOUTABLES = Object.freeze(['messages']);"],
  ['R1 Ventes au catalogue', F_ESP, "  ? ['journee', ...sitesNiveau1(sites), 'compta',", "  ? ['journee', ...sitesNiveau1(sites), 'ventes', 'compta',"],
  ['R2 la barre rangée gardée telle quelle', F_ESP, "if (cat.includes(id) && !l.includes(id)) l.push(id);", "if (!l.includes(id)) l.push(id);"],
  ['R4 Messages ajouté à la colonne', F_APP, "    const tete = idsNiv.map(entreeTete).filter(Boolean);", "    const tete = [...idsNiv, ...(idsNiv.includes('messages') ? [] : ['messages'])].map(entreeTete).filter(Boolean);"],
  ['R4 l’onglet d’un site sans nombre', F_APP, "const n=t.site?nb('site:'+t.site):nb(t.id);", "const n=t.site?0:nb(t.id);"],
  ['R4 Messages perdu à l’ordinateur', F_APP, "cle: 'gestion', tuiles: [tuile('messages'), ", "cle: 'gestion', tuiles: ["],
  ['R4 Messages remis en tête de la colonne', F_APP, "tuiles: idsN1.filter((id) => id !== 'messages').map(tuileOnglet).filter(Boolean) }] : [];", "tuiles: [...idsN1.filter((id) => id !== 'messages').map(tuileOnglet), tuile('messages')].filter(Boolean) }] : [];"],
  ['R5 un total partiel accepté', F_NB, "if (!(typeof v === 'number' && Number.isFinite(v) && v >= 0)) return null; total += v;", "if (typeof v === 'number' && Number.isFinite(v) && v >= 0) total += v;"],
];

(async () => {
  const app = fs.readFileSync(F_APP, 'utf8');
  const r = [...(await jugerRegle(F_ESP)), ...jugerCoque(app), ...(await jugerNombre(F_NB))];
  for (const x of r) console.log((x.c ? '✅ ' : '❌ ') + x.m + (x.c || x.d === undefined ? '' : ' — ' + JSON.stringify(x.d)));
  let ko = r.filter((x) => !x.c).length;
  if (process.argv.includes('--prouve')) {
    for (const [nom, f, a, b] of MUTATIONS) {
      const t = fs.readFileSync(f, 'utf8');
      if (!t.includes(a)) { console.log('❌ mutation « ' + nom + ' » : texte introuvable'); ko++; continue; }
      let rm;
      if (f === F_APP) rm = jugerCoque(t.replace(a, b));
      else if (f === F_ESP) rm = await jugerRegle(copieMutee(f, a, b));
      else rm = await jugerNombre(copieMutee(f, a, b));
      const rouge = rm.some((x) => !x.c);
      console.log((rouge ? '✅' : '❌') + ' mutation « ' + nom + ' » ⇒ ' + (rouge ? 'rouge' : 'RESTÉE VERTE'));
      if (!rouge) ko++;
    }
  }
  console.log(ko ? `❌ audit-barre-racine : ${ko} rouge(s)` : '✅ audit-barre-racine : vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
