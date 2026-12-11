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
//      d'encre (le seul plein ; blanc la nuit, comme l'app), puis le code ou les vrais chiffres sur une plaque, le reste ;
//   3. sous la carte, sur la page, le pied court et gris.
// Couleurs = jetons v4 (clair : page #F2F2F4, carte #FFFFFF, encre #16181D, gris #6B6B73, trait #E6E6EA, plaque #F2F2F4 (la page de l'app, posée dans la carte blanche) ;
// sombre : page #0B0B0D, carte #17171A, encre #F5F5F7, gris #8E8E95, trait #26262B, plaque #202024). L'accent bleu
// #0068D6 n'est PAS posé (rare : aucun e-mail n'en a besoin) ; jamais de violet, jamais de rouge, aucun vert.
// Le clair est écrit EN LIGNE (Outlook, Gmail web le gardent ; Gmail sur téléphone l'inverse proprement) ; le sombre
// vient de `prefers-color-scheme` (Apple Mail, iOS, Outlook macOS) et des attributs d'Outlook.com (`[data-ogsc]`).
// Tableaux, styles EN LIGNE (le bloc <style> ne sert qu'au sombre et au téléphone), largeur 600 (table fantôme
// d'Outlook), police du système, aucune feuille ni police ni image distante.
// Contrastes (audit-emails-verre F8) : encre/carte 17,6:1 · gris/carte 5,3:1 · gris/page et gris/plaque 4,7:1 ·
// mot/plein 17,8:1 ; nuit : encre/carte 16,6:1 · gris/carte 5,6:1 · gris/page 6,2:1 · mot/plein 19,6:1.
export const VERRE = Object.freeze({
  largeur: 600,
  police: "-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue','Segoe UI',Roboto,Inter,Arial,sans-serif",
  policeAffiche: "-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue','Segoe UI',Roboto,Inter,Arial,sans-serif",
  policeCode: "-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue','Segoe UI',Roboto,Inter,Arial,sans-serif",
  // le clair (en ligne)
  toile: '#F2F2F4', carte: '#FFFFFF', fond: '#FFFFFF', encre: '#16181D', titre: '#16181D', gris: '#6B6B73', phrase: '#6B6B73',
  filet: '#E6E6EA', puits: '#F2F2F4', lien: '#16181D',
  // LE bouton : le plein de l'app (encre en clair, blanc la nuit)
  plein: '#16181D', pleinMot: '#FFFFFF', hauteurBouton: 50, rayonBouton: 14,
  rayonCarte: 20, rayonPlaque: 14,
  // le sombre (feuille)
  nuit: Object.freeze({ toile: '#0B0B0D', carte: '#17171A', encre: '#F5F5F7', gris: '#8E8E95', filet: '#26262B', puits: '#202024', lien: '#F5F5F7', plein: '#F5F5F7', pleinMot: '#000000', piedGris: '#8E8E95' }),
});

// (11 déc.) Plus de visuels ni de chapitres en images (des écrans de l'ancienne direction, hébergés) : un e-mail v4 dit
// QUOI faire, sans illustration. Les clés restent connues (les appelants les passent encore) ; elles ne rendent rien.
export const VISUELS = Object.freeze({});
export const CHAPITRES = Object.freeze({});

// La feuille : le sombre (deux syntaxes) et le téléphone. Les classes `vv-*` sont la signature commune.
export function styleVerre() {
  const N = VERRE.nuit;
  const regles = (pre) => {
    const s = (sel) => sel.split(',').map((x) => `${pre}${x.trim()}`).join(',');
    return `${s('.vv-toile')}{background-color:${N.toile}!important}`
      + `${s('.vv-carte')}{background-color:${N.carte}!important}`
      + `${s('.vv-encre')}{color:${N.encre}!important}`
      + `${s('.vv-gris,.vv-pied,.vv-pied a')}{color:${N.gris}!important}`
      + `${s('.vv-filet')}{border-color:${N.filet}!important}`
      + `${s('.vv-puce')}{background-color:${N.gris}!important}`
      + `${s('.vv-puits')}{background-color:${N.puits}!important}`
      + `${s('.vv-plein')}{background-color:${N.plein}!important}`
      + `${s('.vv-plein-mot')}{background-color:${N.plein}!important;color:${N.pleinMot}!important}`;
  };
  return `<style>`
    + `:root{color-scheme:light dark;supported-color-schemes:light dark}`
    + `body{margin:0;padding:0;-webkit-text-size-adjust:100%}`
    + `a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important}`
    + `@media (prefers-color-scheme:dark){${regles('')} }`
    + regles('[data-ogsc] ') + regles('[data-ogsb] ')
    + `@media (max-width:520px){.vv-px{padding-left:24px!important;padding-right:24px!important}.vv-titre{font-size:26px!important;line-height:31px!important}.vv-code{font-size:32px!important;letter-spacing:3px!important}.vv-cadre{padding:0!important}.vv-rond{border-radius:0!important}.vv-heros{font-size:40px!important;line-height:44px!important}.vv-bouton{width:100%!important}.vv-bouton a{display:block!important;text-align:center!important} }`
    + `</style>`;
}

const ligne = (html, pad, extra = '') => `<tr><td class="vv-px"${extra} style="padding:${pad}">${html}</td></tr>`;

// Le haut : le mot « VRM » (ou le NOM de la boutique), puis le titre.
export function teteVerre({ titreHtml, marqueHtml = '' }) {
  const P = VERRE.police;
  // Un mot composé (« e-mail », « E-Mail ») ne se coupe jamais à son tiret : trait d'union insécable.
  const titreInsecable = String(titreHtml).replace(/([A-Za-zÀ-ÿ])-(?=[A-Za-zÀ-ÿ])/g, '$1\u2011');
  const marque = marqueHtml
    ? `<span class="vv-encre" style="font-family:${P};font-size:16px;line-height:20px;font-weight:600;color:${VERRE.encre};word-break:break-word">${marqueHtml}</span>`
    : `<span class="vv-encre" data-vv="logo" style="font-family:${VERRE.policeAffiche};font-size:19px;line-height:20px;font-weight:800;letter-spacing:-0.4px;color:${VERRE.encre}">VRM</span>`;
  return ligne(marque, '32px 40px 0', ' data-vv="tete"')
    + ligne(`<h1 class="vv-titre vv-encre" style="margin:0;font-family:${VERRE.policeAffiche};font-size:30px;line-height:35px;font-weight:700;letter-spacing:-0.6px;text-wrap:balance;color:${VERRE.encre};word-break:break-word">${titreInsecable}</h1>`, '36px 40px 0', ' data-vv="titre"');
}

// UNE phrase sous le titre, grise.
export const phraseVerre = (html) => ligne(`<p class="vv-gris" style="margin:0;font-family:${VERRE.police};font-size:17px;line-height:25px;color:${VERRE.gris}">${html}</p>`, '12px 40px 0', ' data-vv="phrase"');

// Le bouton plein : une cellule pleine + le lien en bloc, 50 px ; Outlook Windows : le même en VML.
export const largeurBoutonVml = (mot) => Math.max(160, Math.min(440, Math.round(String(mot || '').replace(/&[a-z#0-9]+;/gi, 'x').length * 9 + 56)));
export function boutonVerre({ urlHtml, motHtml }) {
  const P = VERRE.police, H = VERRE.hauteurBouton, R = VERRE.rayonBouton;
  const vml = `<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${urlHtml}" style="height:${H}px;v-text-anchor:middle;width:${largeurBoutonVml(motHtml)}px" arcsize="28%" stroke="f" fillcolor="${VERRE.plein}"><w:anchorlock/><center style="color:${VERRE.pleinMot};font-family:Arial,sans-serif;font-size:16px;font-weight:bold">${motHtml}</center></v:roundrect><![endif]-->`;
  return `<table role="presentation" class="vv-bouton" cellpadding="0" cellspacing="0" border="0"><tr>`
    + `<td class="vv-plein" data-vv="plein" bgcolor="${VERRE.plein}" style="border-radius:${R}px;background-color:${VERRE.plein}">`
    + vml
    + `<!--[if !mso]><!-- --><a class="vv-plein-mot" href="${urlHtml}" style="display:inline-block;padding:0 26px;height:${H}px;font-family:${P};font-size:16px;line-height:${H}px;font-weight:600;border-radius:${R}px;background-color:${VERRE.plein};color:${VERRE.pleinMot};text-decoration:none;white-space:nowrap">${motHtml}</a><!--<![endif]-->`
    + `</td></tr></table>`;
}

// Le code (connexion, confirmation) : EN GRAND sur sa plaque, sélectionnable d'un geste ; sa légende dessous.
export function codeVerre({ codeHtml, legendeHtml = '' }) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="vv-puits" data-vv="code" bgcolor="${VERRE.puits}" style="background-color:${VERRE.puits};border-radius:${VERRE.rayonPlaque}px;padding:22px 24px 20px">`
    + `<span class="vv-code vv-encre" style="font-family:${VERRE.policeCode};font-size:38px;line-height:46px;font-weight:700;letter-spacing:4px;font-variant-numeric:tabular-nums;font-feature-settings:'tnum';color:${VERRE.encre};-webkit-user-select:all;user-select:all">${codeHtml}</span>`
    + (legendeHtml ? `<div class="vv-gris" style="font-family:${VERRE.police};font-size:14px;line-height:20px;color:${VERRE.gris};padding:8px 0 0">${legendeHtml}</div>` : '') + `</td></tr></table>`;
}

// Les VRAIS chiffres (« Ta semaine », bilan, essai), en rangées comme dans l'app, sur une plaque.
// lignes = [[libelléHtml, valeurHtml, noteHtml?]] (déjà échappés) ; `heros` = LE chiffre en grand, en tête, retiré des
// rangées (le même nombre ne s'écrit jamais deux fois). Rien n'est calculé ici.
export function ecranVerre(lignes, heros = null) {
  const P = VERRE.police;
  const tete = heros ? `<tr><td data-vv="heros" style="padding:22px 22px ${lignes.length ? '18px' : '22px'}">`
    + `<div class="vv-gris" style="font-family:${P};font-size:14px;line-height:18px;font-weight:600;color:${VERRE.gris}">${heros[0]}</div>`
    + `<div class="vv-heros vv-encre" style="font-family:${VERRE.policeAffiche};font-size:48px;line-height:52px;font-weight:700;letter-spacing:-1.6px;color:${VERRE.encre};font-variant-numeric:tabular-nums;font-feature-settings:'tnum';padding:6px 0 0">${heros[1]}</div>`
    + (heros[2] ? `<div class="vv-gris" style="font-family:${P};font-size:14px;line-height:20px;color:${VERRE.gris};padding:6px 0 0">${heros[2]}</div>` : '')
    + `</td></tr>` : '';
  return `<table role="presentation" class="vv-puits" width="100%" cellpadding="0" cellspacing="0" border="0" data-vv="ecran" bgcolor="${VERRE.puits}" style="background-color:${VERRE.puits};border-radius:${VERRE.rayonPlaque}px">`
    + tete
    + lignes.map(([l, v, n], i) => `<tr><td style="padding:0 22px"><table role="presentation" class="vv-filet" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:${i || heros ? `1px solid ${VERRE.filet}` : '0'}"><tr>`
      + `<td class="vv-gris" valign="top" style="padding:14px 0 ${n ? '2px' : '14px'};font-family:${P};font-size:15px;line-height:20px;color:${VERRE.gris}">${l}</td>`
      + `<td class="vv-encre" valign="top" align="right" style="padding:14px 0 ${n ? '2px' : '14px'};text-align:right;white-space:nowrap;font-family:${P};font-size:16px;line-height:20px;font-weight:600;color:${VERRE.encre};font-variant-numeric:tabular-nums;font-feature-settings:'tnum'">${v}</td></tr>`
      + (n ? `<tr><td class="vv-gris" colspan="2" style="padding:2px 0 14px;font-family:${P};font-size:14px;line-height:19px;color:${VERRE.gris}">${n}</td></tr>` : '')
      + `</table></td></tr>`).join('')
    + `</table>`;
}

// (11 déc.) Aucun visuel, aucun chapitre en image : ils ne rendent rien (voir VISUELS).
export const visuelVerre = () => '';
export const chapitreVerre = () => '';

// L'enveloppe : document, préentête caché, LA carte (haut puis corps), le pied sous la carte.
//   hautHtml : les rangées du haut (teteVerre, phraseVerre, bouton, code/écran) ;
//   corpsHtml : les rangées du reste (texte, liste) ; piedHtml : les paragraphes du pied.
export function enveloppeVerre({ lang = 'fr', titreDoc = 'VRM', apercuHtml = '', hautHtml, corpsHtml = '', piedHtml = '', avant = '', langAttr = '' }) {
  const P = VERRE.police, L = VERRE.largeur, R = VERRE.rayonCarte;
  const colonne = (rangees) => `<!--[if mso]><table role="presentation" width="${L}" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td><![endif]-->`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${L}px">${rangees}</table>`
    + `<!--[if mso]></td></tr></table><![endif]-->`;
  const carte = `<tr><td class="vv-carte vv-rond" data-vv="carte" bgcolor="${VERRE.carte}" style="background-color:${VERRE.carte};border-radius:${R}px;padding:0 0 40px;text-align:left;font-family:${P}">`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${hautHtml}${corpsHtml}</table></td></tr>`;
  const pied = piedHtml ? `<tr><td class="vv-px vv-pied" data-vv="pied" style="padding:24px 40px 8px;font-family:${P};color:${VERRE.gris}">${piedHtml}</td></tr>` : '';
  return `${avant}<!doctype html><html lang="${langAttr || lang}" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">`
    + `<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">`
    + `<meta name="format-detection" content="telephone=no,date=no,address=no,email=no">`
    + `<title>${titreDoc}</title>${styleVerre()}</head>`
    + `<body class="vv-toile" style="margin:0;padding:0;background-color:${VERRE.toile};font-family:${P}">`
    + `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${VERRE.toile}">${apercuHtml}${'&#8199;&#65279;&#847; '.repeat(16)}</div>`
    + `<table role="presentation" class="vv-toile" data-vv="toile" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${VERRE.toile}" style="width:100%;background-color:${VERRE.toile}">`
    + `<tr><td class="vv-cadre" align="center" style="padding:32px 16px 40px">${colonne(carte + pied)}</td></tr>`
    + `</table></body></html>`;
}
