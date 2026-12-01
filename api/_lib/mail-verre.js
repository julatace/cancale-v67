// api/_lib/mail-verre.js
// ════════════════════════════════════════════════════════════════════════════
// LA FORME COMMUNE DE TOUS LES E-MAILS — « Verre dépoli » au départ (15 nov.,
// ⚠️ 1er déc. : gris clair et encre, comme l'app — voir VERRE ci-dessous) (15 nov., Julien : « J'aime la 9 »,
// puis « intègre les e-mails à l'agent design »). UNE source pour :
//   · api/_lib/mail-gabarit.js — les e-mails que VRM envoie lui-même (essai, bilan,
//     preuve d'adresse, facture Pro, suppression, e-mail d'essai…) ;
//   · scripts/modeles-email.cjs — les six modèles de compte Supabase
//     (supabase/templates/*.html, à coller dans Supabase).
// Un e-mail n'a pas de `backdrop-filter` : le « verre » se rend par
//   1. un FOND bleu profond (couleur unie #174C88 — ce que montre un client qui
//      retire les images de fond — et le dégradé de la page en image de fond) ;
//   2. en tête, sur le bleu : le logo (image hébergée sur vrm.center, jamais en
//      base64) + le mot « VRM », puis le TITRE en blanc ;
//   3. une CARTE blanche aux coins arrondis, ombre douce : le texte à l'encre ;
//   4. un seul bouton PLEIN d'encre (cellule colorée + lien en bloc, 48 px) ;
//   5. le pied en clair sur le bleu.
// Tableaux, styles EN LIGNE (le bloc <style> ne sert qu'au sombre et au téléphone),
// largeur 600, Inter puis la police du système, aucune feuille externe.
// Sombre : `prefers-color-scheme` (Apple Mail, iOS, Outlook macOS) ET `[data-ogsc]`
// / `[data-ogsb]` (Outlook.com) : bleu-nuit, carte bleu-nuit, texte clair.
// Contrastes (calculés sur ces jetons par scripts/audit-emails-verre.cjs, F8) : encre sur
// blanc 17,0:1 ; gris #3F5468 7,8:1 ; lien #0055B8 7,0:1 ; titre blanc sur #174C88 8,7:1
// (sur le haut du dégradé #1E5DA4 6,7:1) ; pied #D6E4F3 sur #174C88 6,7:1 (haut 5,1:1) ;
// mot blanc sur le plein 17,0:1 ; la nuit : 14,4 · 8,3 · 7,4 · 11,5:1.
// ════════════════════════════════════════════════════════════════════════════

// ⚠️⚠️ (1er déc., lot mails-cycle — Julien : « atroces », « plus simple », « plus de bleu », « là c'est trop gros ») LA
// FORME « v4 sobre et fine », dans l'esprit d'un e-mail Apple / Linear / Stripe : fond UNI (blanc ; la nuit, le fond de
// l'app #22262B), contenu ALIGNÉ À GAUCHE sur 480 px, logo VRM 18 px en haut à gauche (mot à l'encre, blanc la nuit :
// public/vrm-mot-encre-146.png / vrm-mot-blanc-146.png — plus le logo sur ardoise bleutée), titre 22/600, une phrase
// 15 px grise, au plus un détail, UN bouton 44 px à la largeur de son texte (coins 10, 15 px, encre ; clair la nuit),
// pied d'une ligne 12 px gris. Grille de 8. Aucune carte, aucune bande, aucune URL brute.
// COULEURS = jetons de l'app (src/natif/jetons.css) : clair #FFF / #000 / #111 / #555 / filet #E2E2E2 / creux #F3F3F3 ;
// nuit #22262B / #F1F4F2 / #E9EDEA / #A8B1AC / filet #3B4148 / creux #2E3339 / plein clair #F1F4F2 (mot #16181D).
// Les NOMS d'avant (`bleu`, `surBleu`, `surBleu2`, `degrade`, `carte`…) restent des alias : chaque appelant suit.
// Contrastes (audit-emails-verre F8) : #000/blanc 21:1 · #555/blanc 7,5:1 · #555/#F3F3F3 6,7:1 · blanc/#000 21:1 ;
// la nuit : #F1F4F2/#22262B 14,1:1 · #A8B1AC/#22262B 7,2:1 · #16181D/#F1F4F2 16,5:1.
const FOND = '#FFFFFF', SUR = '#000000', SUR2 = '#555555';
export const VERRE = Object.freeze({
  largeur: 480,
  police: "-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue','Segoe UI',Roboto,Inter,Arial,sans-serif",
  policeCode: "-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue','Segoe UI',Roboto,Inter,Arial,sans-serif",
  fond: FOND, bleu: FOND, degrade: 'none',
  carte: FOND, bordCarte: FOND, encre: '#111111', gris: '#555555', filet: '#E2E2E2', puits: '#F3F3F3', lien: '#000000',
  plein: '#000000', pleinMot: '#FFFFFF', hauteurBouton: 44, rayonBouton: 10,
  surFond: SUR, surFond2: SUR2, surBleu: SUR, surBleu2: SUR2,
  ombre: 'none',
  logo: 'https://vrm.center/vrm-mot-encre-146.png', logoNuit: 'https://vrm.center/vrm-mot-blanc-146.png',
  nuit: { fond: '#22262B', bleu: '#22262B', carte: '#22262B', bordCarte: '#22262B', encre: '#E9EDEA', gris: '#A8B1AC', filet: '#3B4148', puits: '#2E3339', lien: '#F1F4F2', plein: '#F1F4F2', pleinMot: '#16181D', surFond: '#F1F4F2', surFond2: '#A8B1AC' },
});

// La feuille : le sombre (deux syntaxes) et le téléphone. Les classes `vv-*` sont la
// signature commune (l'audit les cherche dans CHAQUE e-mail).
export function styleVerre() {
  const N = VERRE.nuit;
  const regles = (pre) => {
    const s = (sel) => sel.split(',').map((x) => `${pre}${x.trim()}`).join(',');
    return `${s('.vv-fond')}{background-color:${N.bleu}!important;background-image:none!important}`
      + `${s('.vv-carte')}{background-color:${N.carte}!important;border-color:${N.bordCarte}!important}`
      + `${s('.vv-encre')}{color:${N.encre}!important}${s('.vv-gris')}{color:${N.gris}!important}`
      + `${s('.vv-lien')}{color:${N.lien}!important}${s('.vv-filet')}{border-color:${N.filet}!important}`
      + `${s('.vv-puits')}{background-color:${N.puits}!important;color:${N.encre}!important}`
      + `${s('.vv-plein')}{background-color:${N.plein}!important;color:${N.pleinMot}!important}${s('.vv-logo-j')}{display:none!important}${s('.vv-logo-n')}{display:block!important}`
      + `${s('.vv-sur')}{color:${N.surFond}!important}${s('.vv-sur2,.vv-sur2 p,.vv-pied')}{color:${N.surFond2}!important}${s('.vv-sur2 a,.vv-sur2 span')}{color:${N.surFond}!important}`;
  };
  return `<style>`
    + `:root{color-scheme:light dark;supported-color-schemes:light dark}`
    + `body{margin:0;padding:0;-webkit-text-size-adjust:100%}`
    + `@media (prefers-color-scheme:dark){${regles('')} }`
    + regles('[data-ogsc] ') + regles('[data-ogsb] ')
    + `@media (max-width:480px){.vv-ext{padding:40px 24px!important} }`
    + `</style>`;
}

// Le haut : le logo et le mot « VRM » (ou le NOM d'un vendeur : sa facture ne dit rien
// de VRM), puis le titre en blanc sur le bleu.
export function teteVerre({ titreHtml, marqueHtml = '' }) {
  const P = VERRE.police;
  // Le logo (mot VRM 18 px, encre ; blanc la nuit) en haut à gauche ; pour la facture d'un vendeur, le NOM de sa boutique.
  const marque = marqueHtml
    ? `<span class="vv-sur" style="font-family:${P};font-size:15px;line-height:20px;font-weight:600;letter-spacing:-0.1px;color:${VERRE.surBleu};word-break:break-word">${marqueHtml}</span>`
    : `<img class="vv-logo-j" src="${VERRE.logo}" width="73" height="18" alt="VRM" style="display:block;border:0;width:73px;height:18px;outline:none;text-decoration:none">`
      + `<!--[if !mso]><!--><img class="vv-logo-n" src="${VERRE.logoNuit}" width="73" height="18" alt="VRM" style="display:none;border:0;width:73px;height:18px;outline:none;text-decoration:none"><!--<![endif]-->`;
  return `<tr><td data-vv="tete" style="padding:0 0 40px">${marque}</td></tr>`
    + `<tr><td data-vv="titre" style="padding:0 0 8px"><h1 class="vv-titre vv-sur" style="margin:0;font-family:${P};font-size:22px;line-height:28px;font-weight:600;letter-spacing:-0.22px;text-wrap:balance;color:${VERRE.surBleu};word-break:break-word">${titreHtml}</h1></td></tr>`;
}

// Le bouton plein : une cellule colorée + le lien en bloc. 48 px.
// (17 nov., « Améliore les emails aussi ») « À TOUTE ÉPREUVE » sous Outlook Windows, qui
// ignore `border-radius`, `padding` d'un lien et `line-height` : un `v:roundrect` VML (le
// même bouton, la même adresse, le même mot) dans un commentaire conditionnel `[if mso]`,
// et la forme HTML cachée à Outlook par `[if !mso]`. Partout ailleurs, rien ne change.
// La largeur VML : estimée sur le nombre de lettres du mot (Outlook ne sait pas « auto »).
export const largeurBoutonVml = (mot) => Math.max(140, Math.min(440, Math.round(String(mot || '').replace(/&[a-z#0-9]+;/gi, 'x').length * 8.6 + 40)));
export function boutonVerre({ urlHtml, motHtml }) {
  const P = VERRE.police, H = VERRE.hauteurBouton, R = VERRE.rayonBouton;
  // UN bouton 44 px à la largeur de son texte, coins 10, 15 px semi-gras ; Outlook : le même en VML.
  const vml = `<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${urlHtml}" style="height:${H}px;v-text-anchor:middle;width:${largeurBoutonVml(motHtml)}px" arcsize="23%" stroke="f" fillcolor="${VERRE.plein}"><w:anchorlock/><center style="color:${VERRE.pleinMot};font-family:Arial,sans-serif;font-size:15px;font-weight:bold">${motHtml}</center></v:roundrect><![endif]-->`;
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px"><tr>`
    + `<td class="vv-plein" data-vv="plein" bgcolor="${VERRE.plein}" style="border-radius:${R}px;background-color:${VERRE.plein}">`
    + vml
    + `<!--[if !mso]><!-- --><a class="vv-plein" href="${urlHtml}" style="display:inline-block;padding:0 20px;height:${H}px;line-height:${H}px;border-radius:${R}px;background-color:${VERRE.plein};color:${VERRE.pleinMot};font-family:${P};font-size:15px;font-weight:600;text-decoration:none;white-space:nowrap">${motHtml}</a><!--<![endif]-->`
    + `</td></tr></table>`;
}

// Le code (connexion, confirmation) : EN GRAND, chiffres espacés par l'interlettrage
// (une copie rend « 123456 », sans espace), sélectionnable d'un geste.
export function codeVerre({ codeHtml, legendeHtml }) {
  // Le code : 32 px, chiffres tabulaires, graisse 600, sur un creux gris très léger (coins 10) ; sa légende dessous.
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td class="vv-puits" data-vv="code" bgcolor="${VERRE.puits}" style="background-color:${VERRE.puits};border-radius:10px;padding:12px 16px">`
    + `<span class="vv-code vv-sur" style="font-family:${VERRE.policeCode};font-size:32px;line-height:40px;font-weight:600;letter-spacing:4px;font-variant-numeric:tabular-nums;font-feature-settings:'tnum';color:${VERRE.surBleu};-webkit-user-select:all;user-select:all">${codeHtml}</span></td></tr></table>`
    + `<div class="vv-gris" style="font-family:${VERRE.police};font-size:13px;line-height:20px;color:${VERRE.gris};padding:8px 0 0">${legendeHtml}</div>`;
}

// L'enveloppe : document, préentête caché, fond bleu, colonne de 600, carte, pied.
//   lang, titreHtml (déjà échappé), apercuHtml, teteHtml (teteVerre), corpsHtml (le contenu de
//   la carte), piedHtml (paragraphes en clair sur le bleu), avantHtml (Go : `{{ … }}` en tête).
export function enveloppeVerre({ lang = 'fr', titreDoc = 'VRM', apercuHtml = '', teteHtml, corpsHtml, piedHtml = '', avant = '', langAttr = '' }) {
  const P = VERRE.police, L = VERRE.largeur;
  return `${avant}<!doctype html><html lang="${langAttr || lang}" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">`
    + `<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">`
    + `<meta name="format-detection" content="telephone=no,date=no,address=no,email=no">`
    + `<title>${titreDoc}</title>${styleVerre()}</head>`
    + `<body class="vv-fond" style="margin:0;padding:0;background-color:${VERRE.bleu};font-family:${P}">`
    + `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${VERRE.bleu}">${apercuHtml}${'&#8199;&#65279;&#847; '.repeat(16)}</div>`
    + `<table role="presentation" class="vv-fond" data-vv="fond" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${VERRE.bleu}" style="width:100%;background-color:${VERRE.bleu};background-image:none"><tr><td class="vv-ext" align="center" style="padding:48px 24px">`
    + `<!--[if mso]><table role="presentation" width="${L}" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td><![endif]-->`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${L}px">`
    + teteHtml
    + `<tr><td class="vv-carte vv-carte-td" data-vv="carte" bgcolor="${VERRE.carte}" style="background-color:${VERRE.carte};padding:0;text-align:left;font-family:${P}">${corpsHtml}</td></tr>`
    + (piedHtml ? `<tr><td data-vv="pied" class="vv-sur2" style="padding:24px 0 0;font-family:${P};font-size:12px;line-height:16px;color:${VERRE.surBleu2}">${piedHtml}</td></tr>` : '')
    + `</table>`
    + `<!--[if mso]></td></tr></table><![endif]-->`
    + `</td></tr></table></body></html>`;
}
