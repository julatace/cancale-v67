// src/facturePro/emailCarte.js — L'E-MAIL DE LA FACTURE, « carte noire » (30 déc., Julien : « Ça j'aime bien »,
// puis « Trop de texte moche » ⇒ la version B2, « Bien, applique ce que tu me montres »).
// ════════════════════════════════════════════════════════════════════════════
// Une carte de reçu : en haut, sur le NOIR, le logo VRM, le nom de la boutique (petit), le MONTANT en très grand et la
// pilule « Payée le 27 déc. » ; puis la carte blanche : la photo de l'article (SA photo, lue par identité, jamais une
// ressemblante), son titre sur UNE ligne, sa taille ; une perforation ; « FA-… · date » en petit gris et la mention
// légale minuscule. Dessous : « Voir ma facture » (seulement si le lien signé existe), SON message en petit gris, et
// « VRM · vrm.center ».
// ⚠️ L'e-mail n'est PAS la facture : la facture est le PDF joint (toutes les mentions, ./pdf.js, `mentionsManquantes`).
// ⚠️ Deux images seulement, et seulement celles-ci : le logo hébergé (https://vrm.center/logo-vrm-mail.png) et la photo
//    de l'article sur les serveurs d'images de Vinted (`PHOTO_MAIL_OK`). Une image bloquée laisse le mot « VRM » (alt) ;
//    sans photo, la tuile montre la taille (ou le nombre d'articles d'un lot). `audit-emails-verre` tient cette liste.
// ⚠️ Tout est échappé ; aucun lien qui ne soit https ; la langue est celle de l'acheteur (./langues.js), rien d'autre.
import { mot, langueDe } from './langues.js';

export const LOGO_MAIL = 'https://vrm.center/logo-vrm-mail.png';
export const PHOTO_MAIL_OK = /^https:\/\/images\d{0,2}\.vinted\.net\/[A-Za-z0-9._~\/%:=&?+-]{1,600}$/;
export const LIEN_FACTURE_OK = /^https:\/\/vrm\.center\/f\/[A-Za-z0-9_.-]{40,80}$/;

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const F = "-apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";
const FD = "-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";
const TN = 'font-variant-numeric:tabular-nums;';
export const C = { fond: '#E9E9EC', noir: '#000000', carte: '#FFFFFF', encre: '#141416', gris: '#6B6B72', grisH: '#9A9AA2', tirets: '#C9C9CF', teal: '#0D6A6B', tealH: '#7CC9CE', tuile: '#F1F1F3', photo: '#EEF0F2' };
const T = (a = '') => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" ${a}>`;
const s = (sz, lh, w = 400, col = C.encre, x = '') => `font-family:${F};font-size:${sz}px;line-height:${lh}px;font-weight:${w};color:${col};${x}`;
const sd = (sz, lh, w, col = C.encre, x = '') => `font-family:${FD};font-size:${sz}px;line-height:${lh}px;font-weight:${w};color:${col};${x}`;
const LOCALES = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' };

// « 27/12/2026 » (jourParis) ⇒ « 27 déc. » dans la langue de l'acheteur ; une forme inconnue est rendue telle quelle.
export function jourCourt(j, langue = 'fr') {
  const m = String(j || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return String(j || '');
  try { return new Intl.DateTimeFormat(LOCALES[langue] || 'fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(Date.UTC(+m[3], +m[2] - 1, +m[1], 12)); } catch (_) { return String(j); }
}

const CSS = `
:root{color-scheme:light dark;supported-color-schemes:light dark}
body{margin:0!important;padding:0!important;width:100%!important;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}
table{border-collapse:collapse;mso-table-lspace:0;mso-table-rspace:0}img{border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic}
a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important}
@media (max-width:620px){ .b-out{padding:12px 10px 28px!important} .b-pad{padding-left:22px!important;padding-right:22px!important} .b-montant{font-size:64px!important;line-height:66px!important} }
@media (prefers-color-scheme:dark){
 .b-fond{background:#000000!important} .b-recu{background:#1C1C1F!important} .b-hero{border-bottom:1px solid #2A2A2F!important}
 .b-encre{color:#F4F4F5!important} .b-gris{color:#A1A1AA!important} .b-tirets{border-color:#3F3F46!important}
 .b-cran{background:#000000!important} .b-teal{color:#7CC9CE!important} .b-btn{background:#FFFFFF!important} .b-btn a{color:#000000!important}
 .b-vign{background:#2A2A2F!important}
}
[data-ogsb] .b-fond{background:#000000!important} [data-ogsb] .b-recu{background:#1C1C1F!important} [data-ogsc] .b-encre{color:#F4F4F5!important} [data-ogsc] .b-gris{color:#A1A1AA!important}`;

// cfg ignoré ici (la boutique est dans le contenu) ; `message` = SON texte déjà rempli (messageEmail).
export function htmlCarte(contenu, { message = '', lien = '', photo = '', preentete = '' } = {}) {
  const lg = langueDe(contenu);
  const m = (fr) => mot(fr, lg);
  const avoir = contenu.type === 'avoir';
  const Tt = contenu.totaux;
  const montant = Tt && Number.isInteger(Tt.ttc) ? (Math.abs(Tt.ttc) / 100).toFixed(2).replace('.', ',') : '';
  const lignes = Array.isArray(contenu.lignes) ? contenu.lignes : [];
  const une = lignes.length === 1 ? lignes[0] : null;
  const titre = String((une ? une.designation : (lignes[0] || {}).designation) || '').split('\n')[0].trim();
  const taille = une && une.details && une.details.taille ? String(une.details.taille) : '';
  const ph = une && PHOTO_MAIL_OK.test(String(photo || '')) ? String(photo) : '';
  const lot = lignes.length > 1;
  const pilule = avoir ? `${m('Remboursé le')} ${jourCourt(contenu.emiseJour, lg)}` : contenu.venteJour ? `${m('Payée le')} ${jourCourt(contenu.venteJour, lg)}` : '';
  const ligneDoc = [contenu.numero, contenu.emiseJour].filter(Boolean).join(' · ');
  // La mention légale dans la langue de l'acheteur : la traduction FIGÉE dans l'instantané (même indice), sinon le français.
  const trMentions = lg !== 'fr' ? ((contenu.anglais || contenu.traduction || {}).mentions || []) : [];
  const mentions = (Array.isArray(contenu.mentions) ? contenu.mentions : []).map((x, i) => (typeof trMentions[i] === 'string' && trMentions[i]) || x);
  const tuile = ph
    // La photo de Vinted est un portrait (150×210) : LARGEUR seule (jamais largeur ET hauteur — Outlook et Gmail l'étireraient),
    // la hauteur suit, dans une case de 48 px au fond neutre.
    ? `<td class="b-photo" width="48" valign="middle" bgcolor="${C.photo}" style="width:48px;background:${C.photo};border-radius:10px;overflow:hidden"><img data-carte="photo" src="${esc(ph)}" width="48" alt="" style="display:block;width:48px;max-width:48px;height:auto;border-radius:10px"></td>`
    : `<td class="b-vign" width="64" height="64" valign="middle" align="center" bgcolor="${C.tuile}" style="width:64px;height:64px;background:${C.tuile};border-radius:12px;text-align:center"><div class="b-encre" data-carte="tuile" style="${sd(lot ? 24 : (taille.length > 3 ? 18 : 26), 28, 700, C.encre, 'letter-spacing:-0.6px;' + TN)}">${esc(lot ? String(lignes.length) : (taille || (titre[0] || '·').toUpperCase()))}</div></td>`;
  const sous = lot ? `${lignes.length} ${m('articles')}` : taille ? (ph ? `${m('Taille')} ${taille}` : m('Taille')) : '';
  const perfo = `<tr><td style="padding:0;font-size:0;line-height:0">${T('width="100%"')}<tr>
  <td class="b-cran" width="14" height="28" bgcolor="${C.fond}" style="width:14px;height:28px;background:${C.fond};border-radius:0 14px 14px 0;font-size:0;line-height:0">&nbsp;</td>
  <td style="padding:0 10px"><div class="b-tirets" style="border-top:2px dashed ${C.tirets};height:0;font-size:0;line-height:0">&nbsp;</div></td>
  <td class="b-cran" width="14" height="28" bgcolor="${C.fond}" style="width:14px;height:28px;background:${C.fond};border-radius:14px 0 0 14px;font-size:0;line-height:0">&nbsp;</td>
</tr></table></td></tr>`;
  const bouton = LIEN_FACTURE_OK.test(String(lien || ''))
    ? `${T('width="100%"')}<tr><td class="b-btn" data-carte="bouton" align="center" bgcolor="${C.noir}" style="background:${C.noir};border-radius:16px;mso-padding-alt:17px 0">
    <a href="${esc(lien)}" style="display:block;padding:17px 0;text-align:center;${s(16, 20, 600, '#FFFFFF', 'text-decoration:none')}">${esc(m(avoir ? 'Voir mon avoir' : 'Voir ma facture'))}</a></td></tr></table>` : '';
  const msg = String(message || '').trim();
  const pre = preentete || [montant ? `${montant} €` : '', pilule, m('PDF joint')].filter(Boolean).join(' · ');
  const inner = `${T('width="100%"')}<tr><td class="b-out" style="padding:28px 20px 40px">
${T('width="100%"')}
<tr><td class="b-hero b-pad" data-carte="heros" bgcolor="${C.noir}" style="background:${C.noir};border-radius:26px 26px 0 0;padding:30px 36px 34px">
  ${T('width="100%"')}<tr>
    <td valign="middle" style="padding:0"><img data-carte="logo" src="${LOGO_MAIL}" width="92" height="32" alt="VRM" style="display:block;width:92px;height:32px;border-radius:8px;background:#000000;${s(16, 32, 800, '#FFFFFF', 'text-align:center')}"></td>
    <td valign="middle" align="right" data-carte="boutique" style="text-align:right;${s(14, 18, 500, C.grisH)}">${esc(contenu.vendeur && contenu.vendeur.nom)}</td>
  </tr></table>
  <div style="height:40px;line-height:40px;font-size:0">&nbsp;</div>
  ${montant ? `<div class="b-montant" data-carte="montant" style="${sd(80, 80, 700, '#FFFFFF', 'letter-spacing:-3px;' + TN)}">${esc(montant)}<span style="font-size:0.5em;letter-spacing:0;padding-left:6px;color:${C.grisH};font-weight:600">€</span></div>` : ''}
  ${pilule ? `<div style="height:22px;line-height:22px;font-size:0">&nbsp;</div>
  ${T('style="border-collapse:separate"')}<tr><td style="border:1px solid #1E4E50;border-radius:999px;padding:7px 14px 7px 12px;background:#0B2223" bgcolor="#0B2223">
    ${T()}<tr><td valign="middle" style="padding:0 8px 0 0"><div style="width:8px;height:8px;border-radius:8px;background:${C.tealH};font-size:0;line-height:0">&nbsp;</div></td>
    <td valign="middle" data-carte="pilule" style="${s(14, 18, 600, C.tealH)}">${esc(pilule)}</td></tr></table>
  </td></tr></table>` : ''}
</td></tr>
<tr><td class="b-recu" bgcolor="${C.carte}" style="background:${C.carte};border-radius:0 0 26px 26px;padding:0">
  ${T('width="100%"')}
  ${titre ? `<tr><td class="b-pad" style="padding:24px 36px 20px">${T('width="100%" style="table-layout:fixed"')}<tr>
    ${tuile}
    <td valign="middle" style="padding:0 0 0 16px"><div class="b-encre" data-carte="titre" style="${s(17, 22, 600, C.encre, 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}">${esc(titre)}</div>
      ${sous ? `<div class="b-gris" style="padding-top:4px;${s(14, 20, 400, C.gris)}">${esc(sous)}</div>` : ''}</td>
  </tr></table></td></tr>
  ${perfo}` : ''}
  <tr><td class="b-pad" style="padding:${titre ? 16 : 24}px 36px 24px">
    <div class="b-gris" data-carte="piece" style="${s(13, 18, 500, C.gris, TN + 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis')}">${esc(avoir && contenu.origine ? `${contenu.numero} · ${m('Avoir de')} ${contenu.origine}` : ligneDoc)}</div>
    ${mentions.map((x) => `<div class="b-gris" data-carte="mention" style="padding-top:6px;${s(11, 15, 400, C.gris)}">${esc(x)}</div>`).join('')}
  </td></tr>
  </table>
</td></tr>
</table>
${T('width="100%"')}<tr><td class="b-pad" style="padding:24px 0 0">
  ${bouton}
  ${msg ? `<p class="b-gris" data-carte="message" style="margin:${bouton ? 22 : 0}px 0 0;${s(13, 19, 400, C.gris)}">${esc(msg).replace(/\n/g, '<br>')}</p>` : ''}
  <p class="b-gris" data-carte="pied" style="margin:26px 0 0;text-align:center;${s(12, 16, 400, C.gris)}">VRM · <a href="https://vrm.center" class="b-teal" style="color:${C.teal};text-decoration:none;font-weight:600">vrm.center</a></p>
</td></tr></table>
</td></tr></table>`;
  return `<!doctype html>
<html lang="${lg}" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no"><meta name="x-apple-disable-message-reformatting">
<title>${esc(`${m(avoir ? 'Avoir' : 'Facture')} ${contenu.numero || ''}`.trim())}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><style>table,td,div,p,a,span{font-family:Arial,sans-serif !important}</style><![endif]-->
<style>${CSS}
</style></head>
<body id="body" class="b-fond" style="margin:0;padding:0;background:${C.fond}" bgcolor="${C.fond}">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${C.fond};opacity:0">${esc(pre)}&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="b-fond" bgcolor="${C.fond}" style="background:${C.fond}"><tr><td align="center" style="padding:0">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:0"><![endif]-->
<div style="max-width:600px;margin:0 auto">
${inner}
</div>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
}
