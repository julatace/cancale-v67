// api/_lib/mail-verre.js
// ════════════════════════════════════════════════════════════════════════════
// LA FORME COMMUNE DE TOUS LES E-MAILS DE VRM. UNE source pour :
//   · api/_lib/mail-gabarit.js — les e-mails que VRM envoie lui-même (essai, cycle d'abonnement, « Ta semaine »,
//     bilan, preuve d'adresse, facture Pro, suppression, e-mail d'essai, nouvel appareil, sonde des captures…) ;
//   · scripts/modeles-email.cjs — les modèles de compte Supabase et les notifications de sécurité
//     (supabase/templates/*.html et docs/emails/supabase/*.html, à coller dans Supabase).
// Historique : « Verre dépoli » bleu (15 nov.), « v4 sobre » (1er déc. matin), direction C « App » graphite + vert
// (1er déc. soir → 10 déc.) — remplacées le 11 déc.
// ════════════════════════════════════════════════════════════════════════════
// ⚠️⚠️ (11 déc., lot emails-da-vrm — Julien : « fais le mail qu'on va envoyer aux utilisateurs à chaque fois. Fais des
// mails dans la DA de VRM. ») LA FORME « v4 » DE L'APP (docs/passation/2026-12-09-design-v4.md, src/natif/v3.css) :
//   1. une CARTE unie (aucune bordure, aucune ombre) posée sur la page, coins de 20 ; au téléphone (≤ 520 px) bord à bord ;
//   2. dedans, à gauche : le mot « VRM » en texte (aucune image : rien ne reste vide quand la boîte bloque les images ;
//      le NOM de la boutique pour la facture d'un vendeur), le TITRE 30/700 serré, UNE phrase grise, LE bouton plein
//      noir mot blanc (le seul plein), puis le code ou les vrais chiffres sur une plaque gris très clair, le reste ;
//   3. sous la carte, sur la page, le pied court et gris.
// ⚠️⚠️ (11 déc. soir, Julien : « Mail que en blanc ») EN CLAIR SEULEMENT : jetons v4 du clair (page #F2F2F4, carte
// #FFFFFF, encre #16181D, gris #6B6B73, trait #E6E6EA, plaque #F2F2F4) ; aucune variante sombre — ne pas la remettre.
// L'accent bleu #0068D6 n'est PAS posé (rare : aucun e-mail n'en a besoin) ; jamais de violet, de rouge ni de vert.
// Tableaux, styles EN LIGNE (le bloc <style> ne sert qu'au téléphone), largeur 600 (table fantôme d'Outlook), police du
// système, aucune feuille ni police ni image distante.
// ⚠️⚠️ (11 déc. nuit, Julien : « Fais un beau design, là c'est vide. ») UNE VRAIE COMPOSITION, toujours en blanc :
//   · la page gris très clair, la CARTE blanche de 560 posée dessus (filet 1 px), jamais bord à bord — au téléphone aussi :
//     l'e-mail a un haut, un corps, un pied, et s'arrête ;
//   · (11 déc. nuit, Julien : « Inspire-toi des plus grands sites. Je veux des emails carrés, propres et classe. ») TOUT EST
//     CARRÉ : carte, plaque de chiffres, bloc à faire, bouton (rayon 0) ; le code entre deux filets d'encre ; grille
//     stricte à gauche, filets de 1 px, noir et blanc et gris neutres ; le bouton rectangulaire, à gauche (toute la
//     largeur au téléphone). Pas de pastille, pas de gros arrondi, rien de décoratif ;
//   · la TÊTE de marque : le signe de l'app (l'icône hébergée sur vrm.center, 28 px, `alt`, fond d'encre si l'image est
//     bloquée) + le mot « VRM », un filet dessous ; le NOM de la boutique seul pour la facture d'un vendeur (rien de VRM) ;
//   · la hiérarchie : un SUR-TITRE en petites capitales espacées (« Confirmation », « Ta semaine »…), le grand titre, UNE
//     phrase ; le code entre deux filets ; LE bouton plein noir mot blanc ; les chiffres sur une
//     plaque à filets (le gros chiffre d'abord) ; un bloc « à faire » ambre sobre quand l'e-mail demande un geste ;
//   · un PIED construit DANS la carte (filet, pourquoi tu le reçois, Ouvrir VRM · Gérer mes e-mails), puis sous la carte
//     la signature et les mentions, centrées.
// Contrastes (audit-emails-verre F8) : encre/carte 17,8:1 · texte/carte 10,4:1 · gris/carte 5,3:1 · gris/page 4,9:1 ·
// gris/plaque 5,0:1 · mot/plein 17,8:1 · ambre (texte d'encre sur #FFF7E8).
export const VERRE = Object.freeze({
  largeur: 600, carteLargeur: 560,
  police: "-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue','Segoe UI',Roboto,Inter,Arial,sans-serif",
  policeAffiche: "-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue','Segoe UI',Roboto,Inter,Arial,sans-serif",
  policeCode: "-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue','Segoe UI',Roboto,Inter,Arial,sans-serif",
  // le clair (en ligne) — en clair SEULEMENT (11 déc., « Mail que en blanc »)
  toile: '#F4F4F6', carte: '#FFFFFF', fond: '#FFFFFF', encre: '#16181D', titre: '#16181D', texte: '#3F3F46', gris: '#6B6B73', phrase: '#3F3F46',
  filet: '#E6E6EA', filetDoux: '#EEEEF1', puits: '#F7F7F9', lien: '#16181D',
  // le geste à faire : ambre sobre (un point et un fond très doux, le texte reste à l'encre)
  ambre: '#B45309', ambreFond: '#FFF7E8', ambreFilet: '#F6E3C1',
  // LE bouton : le plein de l'app, noir mot blanc
  plein: '#16181D', pleinMot: '#FFFFFF', hauteurBouton: 48, rayonBouton: 0,
  rayonCarte: 0, rayonPlaque: 0, espaceCode: 10,
});

// LE SIGNE de VRM : l'icône de l'app (public/vrm-icon-v5-96.png, servie par vrm.center), 28 px, coins de 7 ; la cellule a
// le fond d'encre de l'icône et l'`alt` s'écrit en blanc : une messagerie qui bloque les images montre un carré « VRM ».
// C'est la SEULE image d'un e-mail de VRM (les audits retirent exactement cette balise avant de chercher une image).
export const SIGNE = Object.freeze({ url: 'https://vrm.center/vrm-icon-v5-96.png', taille: 28 });
export const SIGNE_IMG = `<img data-vv="signe" src="${SIGNE.url}" width="${SIGNE.taille}" height="${SIGNE.taille}" alt="VRM" style="display:block;width:${SIGNE.taille}px;height:${SIGNE.taille}px;border:0;border-radius:4px;color:#FFFFFF;font-family:Arial,sans-serif;font-size:9px;font-weight:700;line-height:${SIGNE.taille}px;text-align:center">`;

// (11 déc.) Plus de visuels ni de chapitres en images : les clés restent connues (les appelants les passent), sans rendu.
export const VISUELS = Object.freeze({});
export const CHAPITRES = Object.freeze({});

// La feuille : le téléphone seulement. (11 déc. soir — Julien, après les captures : « Mail que en blanc ».) Les e-mails
// n'existent QU'EN CLAIR : aucune variante sombre (ni `prefers-color-scheme`, ni `[data-ogsc]`/`[data-ogsb]` d'Outlook) ;
// `color-scheme: light only` et `supported-color-schemes: light` demandent aux messageries de ne pas inverser (Apple Mail
// et iOS le respectent ; Gmail sur téléphone peut encore inverser de lui-même). NE PAS remettre le sombre.
// ⚠️ Jamais deux accolades fermantes collées (`}}`) : les modèles Supabase passent par le moteur de Go, qui y verrait
// une fin de variable — d'où l'espace avant la dernière accolade de la media query.
export function styleVerre() {
  return `<style>`
    + `:root{color-scheme:light only;supported-color-schemes:light}`
    + `body{margin:0;padding:0;-webkit-text-size-adjust:100%}`
    + `a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important}`
    + `@media (max-width:520px){.vv-px{padding-left:22px!important;padding-right:22px!important}.vv-cadre{padding:12px 10px 28px!important}.vv-titre{font-size:25px!important;line-height:31px!important}.vv-code{font-size:34px!important;letter-spacing:6px!important;padding-left:6px!important}.vv-heros{font-size:38px!important;line-height:42px!important}.vv-plaque-px{padding-left:16px!important;padding-right:16px!important}.vv-marge{padding:0!important}.vv-bouton{width:100%!important}.vv-bouton a{display:block!important} }`
    + `</style>`;
}

const ligne = (html, pad, extra = '') => `<tr><td class="vv-px"${extra} style="padding:${pad}">${html}</td></tr>`;
const capitales = (html, extra = '') => `<div class="vv-gris" style="font-family:${VERRE.police};font-size:12px;line-height:16px;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;color:${VERRE.gris};${extra}">${html}</div>`;

// Le haut : la TÊTE de marque (signe + « VRM », filet dessous ; le NOM de la boutique pour une facture), le sur-titre,
// le grand titre.
export function teteVerre({ titreHtml, marqueHtml = '', surtitreHtml = '' }) {
  const P = VERRE.police;
  // Un mot composé (« e-mail », « E-Mail ») ne se coupe jamais à son tiret : trait d'union insécable.
  const titreInsecable = String(titreHtml).replace(/([A-Za-zÀ-ÿ])-(?=[A-Za-zÀ-ÿ])/g, '$1‑');
  const marque = marqueHtml
    ? `<span class="vv-encre" style="font-family:${P};font-size:16px;line-height:28px;font-weight:700;color:${VERRE.encre};word-break:break-word">${marqueHtml}</span>`
    : `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>`
      + `<td width="${SIGNE.taille}" height="${SIGNE.taille}" bgcolor="${VERRE.encre}" style="width:${SIGNE.taille}px;height:${SIGNE.taille}px;border-radius:4px;background-color:${VERRE.encre}">${SIGNE_IMG}</td>`
      + `<td style="padding:0 0 0 10px"><span class="vv-encre" data-vv="logo" style="font-family:${VERRE.policeAffiche};font-size:17px;line-height:28px;font-weight:800;letter-spacing:-0.3px;color:${VERRE.encre}">VRM</span></td>`
      + `</tr></table>`;
  return `<tr><td class="vv-px" data-vv="tete" style="padding:20px 32px 18px;border-bottom:1px solid ${VERRE.filetDoux}">${marque}</td></tr>`
    + (surtitreHtml ? ligne(capitales(surtitreHtml), '30px 32px 0', ' data-vv="surtitre"') : '')
    + ligne(`<h1 class="vv-titre vv-encre" style="margin:0;font-family:${VERRE.policeAffiche};font-size:28px;line-height:34px;font-weight:700;letter-spacing:-0.5px;text-wrap:balance;color:${VERRE.encre};word-break:break-word">${titreInsecable}</h1>`, `${surtitreHtml ? '10px' : '30px'} 32px 0`, ' data-vv="titre"');
}

// UNE phrase sous le titre, au gris d'encre (lisible), un peu plus grande que le corps.
export const phraseVerre = (html) => ligne(`<p class="vv-texte" style="margin:0;font-family:${VERRE.police};font-size:17px;line-height:26px;color:${VERRE.texte}">${html}</p>`, '12px 32px 0', ' data-vv="phrase"');

// Le bouton plein : rectangulaire, noir mot blanc, 48 px, à gauche (toute la largeur au téléphone) ; Outlook : en VML.
export const largeurBoutonVml = (mot) => Math.max(180, Math.min(VERRE.carteLargeur - 80, Math.round(String(mot || '').replace(/&[a-z#0-9]+;/gi, 'x').length * 9 + 64)));
export function boutonVerre({ urlHtml, motHtml }) {
  const P = VERRE.police, H = VERRE.hauteurBouton, R = VERRE.rayonBouton;
  const vml = `<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${urlHtml}" style="height:${H}px;v-text-anchor:middle;width:${largeurBoutonVml(motHtml)}px" arcsize="0%" stroke="f" fillcolor="${VERRE.plein}"><w:anchorlock/><center style="color:${VERRE.pleinMot};font-family:Arial,sans-serif;font-size:16px;font-weight:bold">${motHtml}</center></v:roundrect><![endif]-->`;
  return `<table role="presentation" class="vv-bouton" cellpadding="0" cellspacing="0" border="0"><tr>`
    + `<td class="vv-plein" data-vv="plein" align="center" bgcolor="${VERRE.plein}" style="border-radius:${R}px;background-color:${VERRE.plein}">`
    + vml
    + `<!--[if !mso]><!-- --><a class="vv-plein-mot" href="${urlHtml}" style="display:inline-block;padding:0 32px;height:${H}px;font-family:${P};font-size:15px;line-height:${H}px;font-weight:600;letter-spacing:0.2px;text-align:center;border-radius:${R}px;background-color:${VERRE.plein};color:${VERRE.pleinMot};text-decoration:none;white-space:nowrap">${motHtml}</a><!--<![endif]-->`
    + `</td></tr></table>`;
}

// Le code (connexion, confirmation) — (11 déc., Julien : « améliore pour le code ») une plaque encadrée d'un filet, tout
// CENTRÉ : un petit libellé en capitales (« Ton code »), le code EN GRAND d'UN bloc (aucun espace dans le texte : un appui
// long copie « 123456 » ; l'écart des chiffres est dessiné par `letter-spacing`, compensé à gauche pour rester au centre),
// chiffres tabulaires de la pile système, jamais coupé (`nowrap`) ; dessous, en petit, la durée de validité.
export function codeVerre({ codeHtml, libelleHtml = '', validiteHtml = '', legendeHtml = '' }) {
  const P = VERRE.police, E = VERRE.espaceCode;
  const dessous = validiteHtml || legendeHtml;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="vv-puits" data-vv="code" align="center" style="border-top:1px solid ${VERRE.encre};border-bottom:1px solid ${VERRE.encre};padding:22px 0 20px;text-align:center">`
    + (libelleHtml ? capitales(libelleHtml, 'text-align:center;padding:0 0 8px') : '')
    + `<div class="vv-code vv-encre" data-vv="chiffres" style="font-family:${VERRE.policeCode};font-size:40px;line-height:46px;font-weight:600;letter-spacing:${E}px;padding-left:${E}px;text-align:center;white-space:nowrap;font-variant-numeric:tabular-nums;font-feature-settings:'tnum';color:${VERRE.encre};-webkit-user-select:all;user-select:all">${codeHtml}</div>`
    + (dessous ? `<div class="vv-gris" style="font-family:${P};font-size:14px;line-height:20px;color:${VERRE.gris};text-align:center;padding:8px 0 0">${dessous}</div>` : '') + `</td></tr></table>`;
}

// Les VRAIS chiffres (« Ta semaine », bilan, essai), sur une plaque à filets : LE chiffre en grand d'abord (son libellé en
// capitales), puis les rangées (libellé à gauche, valeur à droite, note dessous).
// lignes = [[libelléHtml, valeurHtml, noteHtml?]] (déjà échappés) ; `heros` = LE chiffre en grand, retiré des rangées
// (le même nombre ne s'écrit jamais deux fois). Rien n'est calculé ici.
export function ecranVerre(lignes, heros = null) {
  const P = VERRE.police;
  const tete = heros ? `<tr><td class="vv-plaque-px" data-vv="heros" bgcolor="${VERRE.puits}" style="padding:20px 20px 18px;background-color:${VERRE.puits}${lignes.length ? `;border-bottom:1px solid ${VERRE.filet}` : ''}">`
    + capitales(heros[0])
    + `<div class="vv-heros vv-encre" style="font-family:${VERRE.policeAffiche};font-size:44px;line-height:48px;font-weight:700;letter-spacing:-1.2px;color:${VERRE.encre};font-variant-numeric:tabular-nums;font-feature-settings:'tnum';padding:8px 0 0">${heros[1]}</div>`
    + (heros[2] ? `<div class="vv-gris" style="font-family:${P};font-size:14px;line-height:20px;color:${VERRE.gris};padding:6px 0 0">${heros[2]}</div>` : '')
    + `</td></tr>` : '';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" data-vv="ecran" bgcolor="${VERRE.carte}" style="background-color:${VERRE.carte};border:1px solid ${VERRE.filet};border-collapse:separate">`
    + tete
    + lignes.map(([l, v, n], i) => `<tr><td class="vv-plaque-px" style="padding:0 20px"><table role="presentation" class="vv-filet" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:${i ? `1px solid ${VERRE.filetDoux}` : '0'}"><tr>`
      + `<td class="vv-texte" valign="top" style="padding:14px 12px ${n ? '2px' : '14px'} 0;font-family:${P};font-size:15px;line-height:21px;color:${VERRE.texte}">${l}</td>`
      + `<td class="vv-encre" valign="top" align="right" style="padding:14px 0 ${n ? '2px' : '14px'};text-align:right;white-space:nowrap;font-family:${P};font-size:15px;line-height:21px;font-weight:600;color:${VERRE.encre};font-variant-numeric:tabular-nums;font-feature-settings:'tnum'">${v}</td></tr>`
      + (n ? `<tr><td class="vv-gris" colspan="2" style="padding:2px 0 14px;font-family:${P};font-size:14px;line-height:19px;color:${VERRE.gris}">${n}</td></tr>` : '')
      + `</table></td></tr>`).join('')
    + `</table>`;
}

// Le geste à faire : un bloc ambre sobre (fond très doux, un trait ambre à gauche ; le texte reste à l'encre).
export function aFaireVerre(html) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" data-vv="afaire" style="border-collapse:separate"><tr><td bgcolor="${VERRE.ambreFond}" style="background-color:${VERRE.ambreFond};border-left:3px solid ${VERRE.ambre};padding:14px 18px">`
    + `<p class="vv-encre" style="margin:0;font-family:${VERRE.police};font-size:15px;line-height:22px;font-weight:500;color:${VERRE.encre}">${html}</p>`
    + `</td></tr></table>`;
}

// (11 déc.) Aucun visuel, aucun chapitre en image : ils ne rendent rien (voir VISUELS).
export const visuelVerre = () => '';
export const chapitreVerre = () => '';

// Le pied DANS la carte : un filet, pourquoi tu le reçois, les liens (Ouvrir VRM · Gérer mes e-mails…).
export function piedCarteVerre({ raisonHtml = '', liens = [] }) {
  const P = VERRE.police;
  if (!raisonHtml && !liens.length) return '';
  const l = liens.map(([url, mot]) => `<a href="${url}" style="color:${VERRE.encre};font-weight:600;text-decoration:none">${mot}</a>`).join(`<span style="color:${VERRE.gris}">&nbsp;&nbsp;·&nbsp;&nbsp;</span>`);
  return `<tr><td class="vv-px" data-vv="raison" style="padding:22px 32px 24px;border-top:1px solid ${VERRE.filetDoux}">`
    + (raisonHtml ? `<p class="vv-gris" style="margin:0;font-family:${P};font-size:13px;line-height:19px;color:${VERRE.gris}">${raisonHtml}</p>` : '')
    + (l ? `<p style="margin:${raisonHtml ? '10px' : '0'} 0 0;font-family:${P};font-size:13px;line-height:19px;color:${VERRE.encre}">${l}</p>` : '')
    + `</td></tr>`;
}

// L'enveloppe : document, préentête caché, LA carte (tête, haut, corps, pied de carte), puis sous la carte la signature
// et les mentions, centrées.
//   hautHtml : les rangées du haut (teteVerre, phraseVerre, code, bouton, écran) ; corpsHtml : les rangées du reste ;
//   piedCarteHtml : piedCarteVerre(…) ; piedHtml : les paragraphes sous la carte (signature, mentions).
export function enveloppeVerre({ lang = 'fr', titreDoc = 'VRM', apercuHtml = '', hautHtml, corpsHtml = '', piedCarteHtml = '', piedHtml = '', avant = '', langAttr = '' }) {
  const P = VERRE.police, L = VERRE.largeur, C = VERRE.carteLargeur, R = VERRE.rayonCarte;
  const colonne = (rangees) => `<!--[if mso]><table role="presentation" width="${L}" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td><![endif]-->`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${L}px">${rangees}</table>`
    + `<!--[if mso]></td></tr></table><![endif]-->`;
  const carte = `<tr><td align="center" style="padding:0 ${(L - C) / 2}px" class="vv-marge"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:${C}px;border-collapse:separate"><tr>`
    + `<td class="vv-carte vv-rond" data-vv="carte" bgcolor="${VERRE.carte}" style="background-color:${VERRE.carte};border:1px solid ${VERRE.filet};text-align:left;font-family:${P}">`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${hautHtml}${corpsHtml}<tr><td style="height:32px;font-size:0;line-height:0">&nbsp;</td></tr>${piedCarteHtml}</table></td></tr></table></td></tr>`;
  const pied = piedHtml ? `<tr><td class="vv-px vv-pied" data-vv="pied" align="center" style="padding:22px 40px 4px;text-align:center;font-family:${P};color:${VERRE.gris}">${piedHtml}</td></tr>` : '';
  return `${avant}<!doctype html><html lang="${langAttr || lang}" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">`
    + `<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light">`
    + `<meta name="format-detection" content="telephone=no,date=no,address=no,email=no">`
    + `<title>${titreDoc}</title>${styleVerre()}</head>`
    + `<body class="vv-toile" style="margin:0;padding:0;background-color:${VERRE.toile};font-family:${P}">`
    + `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${VERRE.toile}">${apercuHtml}${'&#8199;&#65279;&#847; '.repeat(16)}</div>`
    + `<table role="presentation" class="vv-toile" data-vv="toile" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${VERRE.toile}" style="width:100%;background-color:${VERRE.toile}">`
    + `<tr><td class="vv-cadre" align="center" style="padding:40px 16px 48px">${colonne(carte + pied)}</td></tr>`
    + `</table></body></html>`;
}

// Pour les audits : le HTML sans LA seule image permise (le signe, balise exacte). Toute autre image reste et rougit.
export const sansSigne = (html) => String(html).split(SIGNE_IMG).join('');
