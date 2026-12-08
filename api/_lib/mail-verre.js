// api/_lib/mail-verre.js
// ════════════════════════════════════════════════════════════════════════════
// LA FORME COMMUNE DE TOUS LES E-MAILS DE VRM. UNE source pour :
//   · api/_lib/mail-gabarit.js — les e-mails que VRM envoie lui-même (essai, cycle d'abonnement, « Ta semaine »,
//     bilan, preuve d'adresse, facture Pro, suppression, e-mail d'essai, inscrits sans abonnement…) ;
//   · scripts/modeles-email.cjs — les modèles de compte Supabase et les notifications de sécurité
//     (supabase/templates/*.html, à coller dans Supabase).
// Historique : « Verre dépoli » bleu (15 nov.), « v4 sobre » (1er déc. matin) — refusés ensuite.
// ════════════════════════════════════════════════════════════════════════════
// ⚠️⚠️ (1er déc. soir, lot mails-neuf — Julien choisit la direction C « App » : « celui tout à droite, j'aime bien »)
// LA FORME « STORY PRODUIT », la même pour chaque e-mail :
//   1. le HAUT en graphite (#22262B, le sombre de l'app) : le logo blanc monochrome (ou le NOM de la boutique pour la
//      facture d'un vendeur : rien de VRM), le TITRE en blanc, UNE phrase grise claire, LE bouton vert de l'app
//      (#5BD68F sous un mot #13241A) ;
//   2. UN visuel : des écrans de l'app nets (image hébergée sur vrm.center/mails/, fond graphite cuit dedans, hauteur
//      réservée, fond graphite et texte alternatif si l'image est bloquée — aucun grand blanc), OU un écran en HTML
//      quand l'e-mail porte de VRAIS chiffres (« Ta semaine », bilan, essai) ou un CODE (connexion, confirmation) ;
//   3. le BAS en blanc : le reste du texte, puis au plus DEUX chapitres (un titre, une phrase, un écran net) — un
//      e-mail de code ou de sécurité n'en a AUCUN ;
//   4. un pied court : pourquoi ce message · ne plus recevoir · gérer mes e-mails, puis « Envoyé par VRM · vrm.center ».
// Tableaux, styles EN LIGNE (le bloc <style> ne sert qu'au sombre et au téléphone), largeur 600 (table fantôme
// d'Outlook), police du système, aucune feuille externe. Couleurs = jetons de l'app (src/natif/jetons.css, sombre).
// Contrastes (audit-emails-verre F8) : titre #F1F4F2 / #22262B 14,1:1 · phrase #A8B1AC / #22262B 7,2:1 · mot
// #13241A / plein #5BD68F 8,9:1 · encre #111 / blanc 18,9:1 · gris #555 / blanc 7,5:1 ; la nuit (bas en graphite) :
// #F1F4F2 14,1:1 · #A8B1AC 7,2:1.
const IMAGES = 'https://vrm.center/mails/';
export const VERRE = Object.freeze({
  largeur: 600,
  police: "-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue','Segoe UI',Roboto,Inter,Arial,sans-serif",
  policeAffiche: "-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue','Segoe UI',Roboto,Inter,Arial,sans-serif",
  policeCode: "-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue','Segoe UI',Roboto,Inter,Arial,sans-serif",
  // le haut (graphite)
  haut: '#22262B', hautCarte: '#2E3339', hautFilet: '#3B4148', titre: '#F1F4F2', phrase: '#A8B1AC',
  // le bas (blanc)
  fond: '#FFFFFF', carte: '#FFFFFF', encre: '#111111', gris: '#555555', filet: '#E2E2E2', puits: '#F3F3F3', lien: '#000000',
  // LE bouton (le plein de l'app en sombre)
  plein: '#5BD68F', pleinMot: '#13241A', hauteurBouton: 50, rayonBouton: 12,
  images: IMAGES,
  // (7 déc.) Le logo SUR SA PLAQUE graphite (scripts/mails-neuf/logo-plaque.cjs, coins arrondis, fond transparent) :
  // une boîte qui inverse les couleurs en sombre (Gmail sur téléphone) éclaircit le haut #22262B mais ne touche jamais
  // une image — le mot blanc seul y devenait presque invisible (photo de Julien, « Ta semaine » du 7 déc.). Sur le haut
  // normal la plaque se fond dans le graphite.
  logo: `${IMAGES}vrm-logo-plaque.png`, logoL: 88, logoH: 30,
  nuit: { fond: '#22262B', carte: '#22262B', encre: '#F1F4F2', gris: '#A8B1AC', filet: '#3B4148', puits: '#2E3339', lien: '#F1F4F2', toile: '#141719', piedGris: '#98A19C' },
  // (3 déc., lot emails-premium — Julien : « ça peut être 10 fois mieux ») L'e-mail devient un OBJET posé sur une toile :
  // une carte de 600 px aux coins de 24 (le haut graphite et le bas blanc DEDANS), sur une toile gris pierre ; le pied
  // vit SOUS la carte, sur la toile (comme un reçu). Au téléphone (≤ 520 px) : bord à bord, sans coins ni marge.
  // Contrastes : gris #555 / toile #ECEEEB 6,4:1 ; la nuit : #98A19C / #141719 7,0:1.
  toile: '#ECEEEB', rayonCarte: 24,
});

// Les visuels : des écrans de l'app, rendus par scripts/mails-neuf/rendre.cjs (aucun chiffre réel), 2x, < 150 Ko.
// `bandeau` : dans le haut graphite, bord à bord (600 × h) ; `chapitre` : dans le bas blanc (520 × h, coins 20).
export const VISUELS = Object.freeze({
  accueil: { f: 'v-accueil.jpg', l: 600, h: 300, alt: 'v.accueil' },
  abonnement: { f: 'v-abonnement.jpg', l: 600, h: 300, alt: 'v.abonnement' },
  paiement: { f: 'v-paiement.jpg', l: 600, h: 300, alt: 'v.paiement' },
  extension: { f: 'v-extension.jpg', l: 600, h: 300, alt: 'v.extension' },
  securite: { f: 'v-securite.jpg', l: 600, h: 300, alt: 'v.securite' },
});
export const CHAPITRES = Object.freeze({
  colis: { f: 'ch-colis.jpg', l: 520, h: 260, t: 'ch.colis.t', p: 'ch.colis.p', alt: 'ch.colis.alt' },
  numeros: { f: 'ch-numeros.jpg', l: 520, h: 260, t: 'ch.numeros.t', p: 'ch.numeros.p', alt: 'ch.numeros.alt' },
  ventes: { f: 'ch-ventes.jpg', l: 520, h: 260, t: 'ch.ventes.t', p: 'ch.ventes.p', alt: 'ch.ventes.alt' },
});

// La feuille : le sombre (deux syntaxes) et le téléphone. Les classes `vv-*` sont la signature commune.
export function styleVerre() {
  const N = VERRE.nuit;
  const regles = (pre) => {
    const s = (sel) => sel.split(',').map((x) => `${pre}${x.trim()}`).join(',');
    return `${s('.vv-fond,.vv-carte')}{background-color:${N.fond}!important}${s('.vv-toile')}{background-color:${N.toile}!important}${s('.vv-puce')}{background-color:${N.encre}!important}`
      + `${s('.vv-pied-toile,.vv-pied-toile a')}{color:${N.piedGris}!important}`
      + `${s('.vv-encre')}{color:${N.encre}!important}${s('.vv-gris,.vv-pied,.vv-pied a')}{color:${N.gris}!important}`
      + `${s('.vv-lien')}{color:${N.lien}!important}${s('.vv-filet')}{border-color:${N.filet}!important}`
      + `${s('.vv-puits')}{background-color:${N.puits}!important;color:${N.encre}!important}`;
  };
  return `<style>`
    + `:root{color-scheme:light dark;supported-color-schemes:light dark}`
    + `body{margin:0;padding:0;-webkit-text-size-adjust:100%}`
    + `@media (prefers-color-scheme:dark){${regles('')} }`
    + regles('[data-ogsc] ') + regles('[data-ogsb] ')
    + `@media (max-width:520px){.vv-px{padding-left:24px!important;padding-right:24px!important}.vv-titre{font-size:32px!important;line-height:36px!important}.vv-img{width:100%!important;height:auto!important}.vv-code{font-size:34px!important;letter-spacing:6px!important}.vv-cadre{padding:0!important}.vv-rond{border-radius:0!important}.vv-heros{font-size:40px!important;line-height:44px!important} }`
    + `</style>`;
}

const ligne = (html, pad, extra = '') => `<tr><td class="vv-px"${extra} style="padding:${pad}">${html}</td></tr>`;

// Le haut : le logo blanc (ou le NOM de la boutique), puis le titre en blanc.
export function teteVerre({ titreHtml, marqueHtml = '' }) {
  const P = VERRE.police;
  const marque = marqueHtml
    ? `<span style="font-family:${P};font-size:16px;line-height:20px;font-weight:600;color:${VERRE.titre};word-break:break-word">${marqueHtml}</span>`
    : `<img src="${VERRE.logo}" width="${VERRE.logoL}" height="${VERRE.logoH}" alt="VRM" style="display:block;border:0;width:${VERRE.logoL}px;height:${VERRE.logoH}px;outline:none;text-decoration:none;font-family:${P};font-size:16px;font-weight:800;color:${VERRE.titre}">`;
  return ligne(marque, '32px 40px 0', ' data-vv="tete"')
    + ligne(`<h1 class="vv-titre" style="margin:0;font-family:${VERRE.policeAffiche};font-size:40px;line-height:44px;font-weight:700;letter-spacing:-1.2px;text-wrap:balance;color:${VERRE.titre};word-break:break-word">${titreHtml}</h1>`, '44px 40px 0', ' data-vv="titre"');
}

// UNE phrase sous le titre, gris clair sur le graphite.
export const phraseVerre = (html) => ligne(`<p style="margin:0;font-family:${VERRE.police};font-size:17px;line-height:25px;color:${VERRE.phrase}">${html}</p>`, '14px 40px 0', ' data-vv="phrase"');

// Le bouton plein : une cellule colorée + le lien en bloc, 50 px ; Outlook Windows : le même en VML.
export const largeurBoutonVml = (mot) => Math.max(160, Math.min(440, Math.round(String(mot || '').replace(/&[a-z#0-9]+;/gi, 'x').length * 9 + 56)));
export function boutonVerre({ urlHtml, motHtml }) {
  const P = VERRE.police, H = VERRE.hauteurBouton, R = VERRE.rayonBouton;
  const vml = `<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${urlHtml}" style="height:${H}px;v-text-anchor:middle;width:${largeurBoutonVml(motHtml)}px" arcsize="24%" stroke="f" fillcolor="${VERRE.plein}"><w:anchorlock/><center style="color:${VERRE.pleinMot};font-family:Arial,sans-serif;font-size:16px;font-weight:bold">${motHtml}</center></v:roundrect><![endif]-->`;
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>`
    + `<td data-vv="plein" bgcolor="${VERRE.plein}" style="border-radius:${R}px;background-color:${VERRE.plein}">`
    + vml
    + `<!--[if !mso]><!-- --><a href="${urlHtml}" style="display:inline-block;padding:0 28px;height:${H}px;font-family:${P};font-size:16px;line-height:${H}px;font-weight:600;border-radius:${R}px;background-color:${VERRE.plein};color:${VERRE.pleinMot};text-decoration:none;white-space:nowrap">${motHtml}</a><!--<![endif]-->`
    + `</td></tr></table>`;
}

// Le code (connexion, confirmation) : EN GRAND sur une carte graphite, sélectionnable d'un geste (une copie rend
// « 123456 », sans espace) ; sa légende dessous. C'est le visuel d'un e-mail de code.
export function codeVerre({ codeHtml, legendeHtml = '' }) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td data-vv="code" bgcolor="${VERRE.hautCarte}" style="background-color:${VERRE.hautCarte};border-radius:16px;padding:22px 24px 20px">`
    + `<span class="vv-code" style="font-family:${VERRE.policeCode};font-size:40px;line-height:48px;font-weight:700;letter-spacing:4px;font-variant-numeric:tabular-nums;font-feature-settings:'tnum';color:${VERRE.titre};-webkit-user-select:all;user-select:all">${codeHtml}</span>`
    + (legendeHtml ? `<div style="font-family:${VERRE.police};font-size:14px;line-height:20px;color:${VERRE.phrase};padding:8px 0 0">${legendeHtml}</div>` : '') + `</td></tr></table>`;
}

// L'écran en HTML : de VRAIS chiffres (« Ta semaine », bilan, essai), en rangées comme dans l'app, sur une carte
// graphite. lignes = [[libelléHtml, valeurHtml, noteHtml?]] (déjà échappés).
// (3 déc., lot emails-premium) `heros` = [libelléHtml, valeurHtml, noteHtml?] : LE chiffre de l'e-mail, en affiche (52 px),
// en tête de la carte — retiré des rangées (le même nombre ne s'écrit jamais deux fois). Rien n'est calculé ici.
export function ecranVerre(lignes, heros = null) {
  const P = VERRE.police;
  const tete = heros ? `<tr><td data-vv="heros" style="padding:24px 22px ${lignes.length ? '20px' : '22px'}">`
    + `<div style="font-family:${P};font-size:14px;line-height:20px;font-weight:600;color:${VERRE.phrase}">${heros[0]}</div>`
    + `<div class="vv-heros" style="font-family:${VERRE.policeAffiche};font-size:52px;line-height:56px;font-weight:700;letter-spacing:-2px;color:${VERRE.titre};font-variant-numeric:tabular-nums;font-feature-settings:'tnum';padding:6px 0 0;white-space:nowrap">${heros[1]}</div>`
    + (heros[2] ? `<div style="font-family:${P};font-size:13px;line-height:18px;color:${VERRE.phrase};padding:6px 0 0">${heros[2]}</div>` : '')
    + `</td></tr>` + (lignes.length ? `<tr><td style="padding:0 22px;font-size:0;line-height:0"><div style="border-top:1px solid ${VERRE.hautFilet};font-size:0;line-height:0">&nbsp;</div></td></tr>` : '') : '';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" data-vv="ecran" bgcolor="${VERRE.hautCarte}" style="background-color:${VERRE.hautCarte};border-radius:20px">`
    + tete
    + lignes.map(([l, v, n], i) => `<tr><td style="padding:${i || heros ? '0' : '6px'} 22px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:${i ? `1px solid ${VERRE.hautFilet}` : '0'}"><tr>`
      + `<td valign="top" style="padding:14px 0 ${n ? '2px' : '14px'};font-family:${P};font-size:15px;line-height:20px;color:${VERRE.phrase}">${l}</td>`
      + `<td valign="top" align="right" style="padding:14px 0 ${n ? '2px' : '14px'};text-align:right;white-space:nowrap;font-family:${P};font-size:17px;line-height:20px;font-weight:700;color:${VERRE.titre};font-variant-numeric:tabular-nums;font-feature-settings:'tnum'">${v}</td></tr>`
      + (n ? `<tr><td colspan="2" style="padding:0 0 14px;font-family:${P};font-size:12px;line-height:16px;color:${VERRE.phrase}">${n}</td></tr>` : '')
      + `</table></td></tr>`).join('')
    + `<tr><td style="padding:0 0 6px;font-size:0;line-height:0">&nbsp;</td></tr></table>`;
}

// Une image hébergée, à la hauteur réservée ; bloquée : son fond et son texte alternatif (aucun grand blanc).
const imageVerre = ({ f, l, h }, altHtml, { fond, encre, rayon = 0 }) => `<img class="vv-img" src="${VERRE.images}${f}" width="${l}" height="${h}" alt="${altHtml}" style="display:block;width:${l}px;max-width:100%;height:auto;border:0;outline:none;text-decoration:none;background-color:${fond};${rayon ? `border-radius:${rayon}px;` : ''}font-family:${VERRE.police};font-size:14px;line-height:20px;color:${encre}">`;
// Le visuel du haut : bord à bord, posé sur la couture graphite → blanc.
export const visuelVerre = (cle, altHtml) => {
  const v = VISUELS[cle];
  return v ? `<tr><td data-vv="visuel" bgcolor="${VERRE.haut}" style="padding:40px 0 0;background-color:${VERRE.haut};line-height:0;font-size:0">${imageVerre(v, altHtml, { fond: VERRE.haut, encre: VERRE.phrase })}</td></tr>` : '';
};
// Un chapitre du bas : un titre, une phrase, un écran net.
export const chapitreVerre = (cle, { titreHtml, texteHtml, altHtml }) => {
  const c = CHAPITRES[cle];
  if (!c) return '';
  return ligne(`<h2 class="vv-encre" style="margin:0;font-family:${VERRE.policeAffiche};font-size:26px;line-height:30px;font-weight:700;letter-spacing:-0.6px;color:${VERRE.encre}">${titreHtml}</h2>`
    + `<p class="vv-gris" style="margin:8px 0 18px;font-family:${VERRE.police};font-size:16px;line-height:23px;color:${VERRE.gris}">${texteHtml}</p>`
    + imageVerre(c, altHtml, { fond: VERRE.puits, encre: VERRE.gris, rayon: 20 }), '0 40px 48px', ' data-vv="chapitre"');
};

// L'enveloppe : document, préentête caché, le HAUT graphite (pleine largeur), le BAS blanc, le pied.
//   hautHtml : les rangées du haut (teteVerre, phraseVerre, code/écran/bouton, visuelVerre) ;
//   corpsHtml : les rangées du bas (texte, chapitres) ; piedHtml : les paragraphes du pied.
export function enveloppeVerre({ lang = 'fr', titreDoc = 'VRM', apercuHtml = '', hautHtml, corpsHtml = '', piedHtml = '', avant = '', langAttr = '' }) {
  const P = VERRE.police, L = VERRE.largeur, R = VERRE.rayonCarte;
  const colonne = (rangees) => `<!--[if mso]><table role="presentation" width="${L}" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td><![endif]-->`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${L}px">${rangees}</table>`
    + `<!--[if mso]></td></tr></table><![endif]-->`;
  // (3 déc., lot emails-premium) La CARTE : le haut graphite (coins du haut) et le bas blanc (coins du bas), sur la toile ;
  // le pied SOUS la carte, sur la toile, petit et gris (comme un reçu).
  const carte = `<tr><td style="padding:0"><table role="presentation" class="vv-fond vv-rond" data-vv="fond" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${VERRE.fond}" style="width:100%;background-color:${VERRE.fond};border-radius:${R}px">`
    + `<tr><td class="vv-rond" data-vv="haut" bgcolor="${VERRE.haut}" style="border-radius:${R}px ${R}px 0 0;background-color:${VERRE.haut};padding:0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${hautHtml}</table></td></tr>`
    // Sans corps (un e-mail de code) : la carte reste graphite jusqu'en bas (aucune bande blanche vide).
    + (corpsHtml ? `<tr><td class="vv-carte vv-rond" data-vv="carte" bgcolor="${VERRE.carte}" style="background-color:${VERRE.carte};padding:44px 0 16px;text-align:left;font-family:${P};border-radius:0 0 ${R}px ${R}px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${corpsHtml}</table></td></tr>` : `<tr><td class="vv-rond" data-vv="carte" bgcolor="${VERRE.haut}" style="background-color:${VERRE.haut};padding:0;height:4px;font-size:0;line-height:0;border-radius:0 0 ${R}px ${R}px">&nbsp;</td></tr>`)
    + `</table></td></tr>`;
  const pied = piedHtml ? `<tr><td class="vv-px vv-pied-toile" data-vv="pied" style="padding:28px 40px 8px;font-family:${P};color:${VERRE.gris}">${piedHtml}</td></tr>` : '';
  return `${avant}<!doctype html><html lang="${langAttr || lang}" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">`
    + `<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">`
    + `<meta name="format-detection" content="telephone=no,date=no,address=no,email=no">`
    + `<title>${titreDoc}</title>${styleVerre()}</head>`
    + `<body class="vv-toile" style="margin:0;padding:0;background-color:${VERRE.toile};font-family:${P}">`
    + `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${VERRE.toile}">${apercuHtml}${'&#8199;&#65279;&#847; '.repeat(16)}</div>`
    + `<table role="presentation" class="vv-toile" data-vv="toile" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${VERRE.toile}" style="width:100%;background-color:${VERRE.toile}">`
    + `<tr><td class="vv-cadre" align="center" style="padding:40px 16px 48px">${colonne(carte + pied)}</td></tr>`
    + `</table></body></html>`;
}
