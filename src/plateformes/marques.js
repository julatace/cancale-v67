// ── LES MARQUES DES PLATEFORMES : UNE SEULE SOURCE (15 nov.) ─────────────────
// Julien (capture d'Annonces · Vestiaire) : « fais de meilleurs logos pour les
// plateformes ». Un « V » penché, un carré, le mot « ebay » gris et « VC » n'avaient
// ni la même hauteur ni le même poids. Ici, les marques ; un logo officiel garde SES couleurs (`couleur`), les autres sont MONOCHROMES (elles
// prennent la couleur du texte, `currentColor` : aucune couleur de marque, §7 — l'accent
// reste rare), dessinées pour se lire nettes de 14 à 24 px, chacune dans SON cadre
// (`vb`, serré autour du dessin) et avec sa hauteur optique (`echelle`, 1 = la hauteur
// pleine) pour qu'une rangée de quatre paraisse d'une même taille.
//
// Origine et licence de chaque tracé (rien n'est chargé au moment de l'exécution : la
// CSP n'autorise que 'self' ; les tracés sont ICI, recopiés tels quels) :
//  · eBay : le logo OFFICIEL, publié par eBay (paquet npm `@ebay/skin`), en couleurs (31 déc.).
//  · Vinted : Simple Icons 16.37.0 (paquet npm `simple-icons`, icons/vinted.svg), licence CC0-1.0,
//    https://github.com/simple-icons/simple-icons. À remplacer par le fichier de Vinted dès qu'il est fourni.
//  · Leboncoin : Simple Icons n'a pas de Leboncoin. Mot « lbc » DESSINÉ pour VRM (23 déc.),
//    au trait. Ce n'est pas le logo officiel.
//  · Vestiaire Collective : absent de Simple Icons. Monogramme « VC » DESSINÉ pour VRM
//    (un V et un C de même trait, même hauteur). Ce n'est pas le logo officiel.
// Les marques appartiennent à leurs propriétaires ; elles ne servent qu'à reconnaître
// le site dans VRM.
//
// Les fichiers `public/brands/*.svg` (les masques CSS de la navigation, l'image du rail)
// sont FABRIQUÉS depuis ce module (`node scripts/marques-svg.cjs --ecrire`) et vérifiés
// par `scripts/audit-plateformes-logo.cjs` : on ne les retouche jamais à la main.
//
// Module PUR (aucun React, aucune lecture) : l'app, le script et l'audit le lisent.

// Chaque élément : { d, plein } (plein = rempli de la couleur du texte), { d, plein, couleur } (la couleur du logo officiel) ou
// { d, trait } (dessiné au trait, épaisseur `trait` dans les unités du cadre).
export const MARQUES = Object.freeze({
  vinted: Object.freeze({
    nom: 'Vinted',
    // Le « V » de Vinted (Simple Icons, CC0). Cadre serré sur le dessin.
    vb: [4.25, 0, 15.51, 24],
    // (20 déc., logo-extension-sites — Julien : « même pas droits, même pas bien mis ») Les quatre marques à la MÊME hauteur optique
    // (0,84 de la boîte) : le V plein-hauteur dépassait les autres et la rangée paraissait de travers.
    echelle: 0.84,
    elements: Object.freeze([
      { plein: true, d: 'M19.316 0c-.258 0-.571.217-1.415.953-.3.108-.627.027-1.008.613-2.15 3.09-3.825 14.648-5.255 17.984-.286-1.444-.885-10.837-1.116-13.41-.028-.477.027-1.076.027-1.43 0-2.368-.516-3.567-2.886-3.567-1.198 0-2.382.436-3.008 1.226-.299.408-.409.708-.409 1.443 0 4.915 1.171 12.973 2.478 18.228C7.132 23.688 8.603 24 9.99 24c.654 0 1.307-.081 2.233-.544 3.212-1.567 4.07-5.84 4.9-9.993.15-.749.899-4.37 1.253-6.275.476-2.6 1.02-5.54 1.347-6.617C19.833.245 19.63 0 19.317 0z' },
    ]),
  }),
  leboncoin: Object.freeze({
    nom: 'Leboncoin',
    // (23 déc., offres-v3 — Julien : « tu peux pas mettre le logo de leboncoin », « propose mieux ») Le mot « lbc » en minuscules
    // grasses, au trait (un l, un b, un c ouvert à droite), dessiné pour VRM : lisible dès 14 px, monochrome comme les autres (aucune
    // couleur de marque, pas d'orange). Le carré au coin replié d'avant ne se reconnaissait pas. Ce n'est pas le logo officiel.
    vb: [0.9, 5.8, 20.4, 12.2],
    echelle: 0.8,
    elements: Object.freeze([
      { trait: 2.2, d: 'M2.1 7V16.7' },
      { trait: 2.2, d: 'M5.6 7V16.7M5.6 13.7a3 3 0 1 0 6 0a3 3 0 1 0 -6 0' },
      { trait: 2.2, d: 'M20.03 11.4A3 3 0 1 0 20.03 16' },
    ]),
  }),
  ebay: Object.freeze({
    nom: 'eBay',
    // (31 déc., Julien : « mets les vrais logos à chaque fois ») LE LOGO OFFICIEL D'EBAY, dans SES couleurs : le symbole
    // `icon-ebay-logo-16-colored` du système de design qu'eBay publie lui-même (paquet npm `@ebay/skin` 19.41.0, dépôt eBay/evo-web,
    // licence MIT), recopié tel quel — tracés, cadre et couleurs. Ne rien retoucher à la main : une nouvelle version se recopie.
    vb: [0, 0, 40, 16],
    echelle: 0.86,
    elements: Object.freeze([
      { plein: true, couleur: '#92C821', d: 'M39.925 3.85 33.74 16H31.5l1.779-3.374-4.656-8.775h2.34l3.427 6.856 3.416-6.856h2.12Z' },   // logo-marque
      { plein: true, couleur: '#FFBD14', d: 'M25.276 8.486c-1.814.06-2.941.387-2.941 1.582 0 .773.616 1.612 2.182 1.612 2.1 0 3.22-1.144 3.22-3.021v-.207c-.736 0-1.643.007-2.46.034Zm4.462 2.48c0 .581.017 1.156.067 1.674h-1.86a10.89 10.89 0 0 1-.068-1.26c-1.007 1.236-2.203 1.592-3.864 1.592-2.462 0-3.78-1.302-3.78-2.807 0-2.18 1.793-2.95 4.906-3.02.851-.02 1.807-.023 2.598-.023v-.213c0-1.46-.936-2.06-2.558-2.06-1.204 0-2.092.498-2.183 1.36h-2.102c.222-2.147 2.478-2.69 4.461-2.69 2.376 0 4.383.845 4.383 3.358v4.088Z' },   // logo-marque
      { plein: true, couleur: '#0968F6', d: 'M15.205 11.603c1.86 0 3.132-1.338 3.132-3.358s-1.272-3.358-3.132-3.358c-1.849 0-3.132 1.339-3.132 3.358 0 2.02 1.283 3.358 3.132 3.358ZM10.073 0h2v5.026c.98-1.169 2.331-1.508 3.66-1.508 2.23 0 4.706 1.505 4.706 4.753 0 2.72-1.97 4.7-4.742 4.7-1.452 0-2.818-.52-3.66-1.552 0 .412-.024.827-.069 1.22h-1.963a41.61 41.61 0 0 0 .068-2.066V0Z' },   // logo-marque
      { plein: true, couleur: '#F02D2D', d: 'M7.97 7.421c-.077-1.872-1.428-2.572-2.872-2.572-1.557 0-2.8.788-3.017 2.572h5.89Zm-5.932 1.33c.108 1.817 1.36 2.89 3.082 2.89 1.193 0 2.254-.486 2.61-1.543h2.063c-.402 2.145-2.681 2.874-4.644 2.874C1.581 12.972 0 11.007 0 8.357 0 5.44 1.636 3.519 5.182 3.519c2.822 0 4.89 1.477 4.89 4.701v.532H2.039Z' },   // logo-marque
    ]),
  }),
  vestiaire: Object.freeze({
    nom: 'Vestiaire Collective',
    // « VC » : un V et un C au même trait, sur la même hauteur (le C ouvert vers la droite).
    vb: [0.45, 4.45, 22.9, 15.1],
    echelle: 0.84,
    elements: Object.freeze([
      { trait: 2.3, d: 'M1.6 5.6 5.95 18.4 10.3 5.6' },
      { trait: 2.3, d: 'M22.2 7.75A6.4 6.4 0 1 0 22.2 16.25' },
    ]),
  }),
  // (20 déc., Julien : « essaye de mettre le logo Kops ») Kops : un outil de comptes d'achat, pas un site de vente. Simple Icons n'a
  // pas de Kops et rien n'est téléchargé : monogramme DESSINÉ pour VRM — un carré plein aux coins ronds, un « K » évidé dedans (le
  // tracé du K tourne à l'envers du carré : il le perce, sans `fill-rule`). Plein, il ne se confond ni avec le carré au trait de
  // Leboncoin ni avec le V de Vinted. Ce n'est pas le logo officiel.
  kops: Object.freeze({
    nom: 'Kops',
    vb: [2, 2, 20, 20],
    echelle: 0.86,
    elements: Object.freeze([
      { plein: true, d: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zM7.7 6.5v11h2.4v-4.7l3.4 4.7h2.9l-4.4-5.9 4.2-5.1h-2.9l-3.2 4.1V6.5z' },
    ]),
  }),
});

export const IDS_MARQUES = Object.freeze(Object.keys(MARQUES));
export const marque = (id) => MARQUES[String(id || '').toLowerCase()] || null;

// Le cadre CARRÉ (24 × 24 autour du centre du dessin) : pour un masque CSS ou une
// image posés dans une boîte carrée (la navigation, le rail, les e-mails).
export function cadreCarre(m) {
  const [x, y, w, h] = m.vb;
  const c = Math.max(w, h);
  const r = (v) => Math.round(v * 1000) / 1000;
  return [r(x - (c - w) / 2), r(y - (c - h) / 2), r(c), r(c)];
}

// Le SVG en texte (fichier `public/brands/<id>.svg`) : noir sur transparent, cadre carré.
// `couleurs` : dans les couleurs du logo officiel, cadre serré (une image, `public/marques/ebay.svg`) ; sinon noir (un masque).
export function svgTexte(id, { couleurs = false } = {}) {
  const m = marque(id); if (!m) return '';
  const vb = (couleurs ? m.vb : cadreCarre(m)).join(' ');
  const corps = m.elements.map((e) => e.trait
    ? `<path d="${e.d}" fill="${e.plein ? '#000' : 'none'}" stroke="#000" stroke-width="${e.trait}" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<path d="${e.d}" fill="${couleurs && e.couleur ? e.couleur : '#000'}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img"><title>${m.nom}</title>${corps}</svg>\n`;
}
