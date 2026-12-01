import fs from 'node:fs';
const S = '/tmp/claude-0/-home-user-cancale-v67/01ffd5bd-b42b-5f82-ac63-09da1576e3a7/scratchpad';
const D = `${S}/mails-modeles/directions/v5-paiement`;
const SITE = 'https://vrm.center';
const F = "-apple-system,BlinkMacSystemFont,'SF Pro Text','SF Pro Display',Inter,'Segoe UI',Roboto,Arial,sans-serif";
// Les jetons de l'app (src/natif/jetons.css) : SOMBRE par défaut (l'app s'ouvre en sombre), clair par prefers-color-scheme.
const N = { fond: '#22262B', carte: '#2E3339', carte2: '#383E45', bord: '#474E56', trait: '#3B4148', encre: '#F1F4F2', texte: '#E9EDEA', gris: '#A8B1AC', gris3: '#8C958F', plein: '#5BD68F', surPlein: '#13241A', vert: '#7BE8BE' };
const J = { fond: '#FFFFFF', carte: '#F3F3F3', carte2: '#E9E9E9', bord: '#F3F3F3', trait: '#E2E2E2', encre: '#000000', texte: '#111111', gris: '#555555', gris3: '#8A8A8A', plein: '#000000', surPlein: '#FFFFFF', vert: '#17744A' };
const clair = `.f{background-color:${J.fond}!important}.c{background-color:${J.carte}!important;border-color:${J.bord}!important}.c2{background-color:${J.carte2}!important;background-image:linear-gradient(180deg,#FFFFFF,#E9E9E9)!important}.l{border-color:${J.trait}!important}.e{color:${J.encre}!important}.x{color:${J.texte}!important}.g{color:${J.gris}!important}.g3{color:${J.gris3}!important}.v{color:${J.vert}!important}.p,.p a{background-color:${J.plein}!important;color:${J.surPlein}!important}.in{display:none!important}.ij{display:inline-block!important}.bar{background-color:#BDBDBD!important}.barf{background-color:#555555!important}`;
const prefixer = (css, pre) => css.replace(/([^{}]+)\{/g, (_, sel) => sel.split(',').map((x) => pre + x.trim()).join(',') + '{');
const ico = (nom, taille = 20) => `<img class="in" src="${SITE}/mail-icone-${nom}-n.png" width="${taille}" height="${taille}" alt="" style="display:inline-block;border:0;width:${taille}px;height:${taille}px;vertical-align:middle"><!--[if !mso]><!--><img class="ij" src="${SITE}/mail-icone-${nom}-j.png" width="${taille}" height="${taille}" alt="" style="display:none;border:0;width:${taille}px;height:${taille}px;vertical-align:middle"><!--<![endif]-->`;

function doc({ titre, apercu, corps, pied }) {
  return `<!doctype html><html lang="fr" xmlns:v="urn:schemas-microsoft-com:vml"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"><meta name="supported-color-schemes" content="dark light"><title>${titre}</title>`
    + `<style>body{margin:0;padding:0;-webkit-text-size-adjust:100%}@media (prefers-color-scheme:light){${clair}}${prefixer(clair, '[data-ogsc-clair] ')}</style></head>`
    + `<body class="f" style="margin:0;padding:0;background-color:${N.fond}"><div style="display:none;max-height:0;overflow:hidden;opacity:0">${apercu}</div>`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="f" bgcolor="${N.fond}" style="background-color:${N.fond}"><tr><td align="center" style="padding:32px 16px 40px">`
    + `<!--[if mso]><table role="presentation" width="480"><tr><td><![endif]--><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:480px">`
    + corps
    + `<tr><td style="padding:28px 4px 0"><p class="g3" style="margin:0;font-family:${F};font-size:12px;line-height:16px;color:${N.gris3}">${pied}</p></td></tr>`
    + `</table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>`;
}
const tr = (html, pad) => `<tr><td style="padding:${pad}">${html}</td></tr>`;
// L'en-tête : l'icône de l'app (le vrai logo) ; pour une facture de vendeur, le nom de SA boutique.
const tete = (boutique) => tr(boutique
  ? `<span class="e" style="font-family:${F};font-size:15px;line-height:20px;font-weight:600;color:${N.encre}">${boutique}</span>`
  : `<img src="${SITE}/mail-icone-vrm.png" width="36" height="36" alt="VRM" style="display:block;border:0;width:36px;height:36px;border-radius:9px;box-shadow:0 0 0 1px rgba(255,255,255,.12)">`, '0 4px 20px');
// Le grand titre façon iOS de l'app, puis une phrase grise.
const titre = (t, phrase) => tr(`<h1 class="e" style="margin:0;font-family:${F};font-size:28px;line-height:34px;font-weight:700;letter-spacing:-0.6px;color:${N.encre}">${t}</h1>`
  + (phrase ? `<p class="g" style="margin:8px 0 0;font-family:${F};font-size:15px;line-height:21px;color:${N.gris}">${phrase}</p>` : ''), '0 4px 24px');
// Le petit en-tête de groupe gris (« Ce matin »).
const groupe = (t) => tr(`<p class="g" style="margin:0;font-family:${F};font-size:13px;line-height:18px;font-weight:600;color:${N.gris}">${t}</p>`, '0 8px 8px');
// Une liste groupée de l'app : icône à gauche, libellé, valeur à droite, chevron, séparateurs fins indentés.
function liste(rangees, { chevron = true } = {}) {
  return `<tr><td style="padding:0 0 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="c" bgcolor="${N.carte}" style="background-color:${N.carte};border:1px solid ${N.bord};border-radius:16px;border-collapse:separate">`
    + rangees.map(([icone, lib, val, fort], i) => {
      const filet = i ? `border-top:1px solid ${N.trait};` : '';
      return `<tr>`
        + (icone ? `<td width="52" align="center" style="width:52px;padding:14px 0 14px 4px;vertical-align:middle">${ico(icone)}</td>` : `<td width="16" style="width:16px"></td>`)
        + `<td class="l x" style="${filet}padding:14px 0;font-family:${F};font-size:17px;line-height:22px;${fort ? 'font-weight:700;' : ''}color:${N.texte};vertical-align:middle">${lib}</td>`
        + `<td class="l e" align="right" style="${filet}padding:14px ${chevron ? '6px' : '16px'} 14px 8px;font-family:${F};font-size:17px;line-height:22px;font-weight:${fort ? 700 : 600};font-variant-numeric:tabular-nums;color:${N.encre};white-space:nowrap;vertical-align:middle">${val}</td>`
        + (chevron ? `<td class="l g3" width="22" style="${filet}width:22px;padding:14px 14px 14px 0;font-family:${F};font-size:20px;line-height:22px;color:${N.gris3};vertical-align:middle">&#8250;</td>` : '')
        + `</tr>`;
    }).join('')
    + `</table></td></tr>`;
}
// Le bouton plein de l'app (forme « barre » de .sb-btn-plein : 52 px, rayon 18, 15 px / 600, icône à gauche).
const bouton = (mot, url) => tr(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="p" align="center" bgcolor="${N.plein}" style="border-radius:18px;background-color:${N.plein}">`
  + `<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" href="${url}" style="height:52px;v-text-anchor:middle;width:448px" arcsize="35%" stroke="f" fillcolor="${N.plein}"><center style="color:${N.surPlein};font-family:Arial,sans-serif;font-size:15px;font-weight:bold">${mot}</center></v:roundrect><![endif]-->`
  + `<!--[if !mso]><!-- --><a class="p" href="${url}" style="display:block;height:52px;line-height:52px;border-radius:18px;background-color:${N.plein};color:${N.surPlein};font-family:${F};font-size:15px;font-weight:600;letter-spacing:-0.1px;text-align:center;text-decoration:none">${mot}</a><!--<![endif]-->`
  + `</td></tr></table>`, '0');


const L = 'https://vrm.center/exemple';
const PIED = 'Paiement sécurisé par Stripe · vrm.center';
const wallet = tr(`<p class="g3" style="margin:0;font-family:${F};font-size:12px;line-height:16px;color:${N.gris3}">Apple&nbsp;Pay et Google&nbsp;Pay acceptés</p>`, '12px 4px 0');
// La carte bancaire : petite, coins arrondis, dégradé graphite de l'app (la même la nuit et le jour), marque et 4 chiffres.
function carte({ etat = '' } = {}) {
  // Une vraie carte (rapport 1,586), alignée à gauche comme le texte, dégradé graphite, filet clair d'un pixel (lisible la nuit).
  return tr(`<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:272px"><tr><td bgcolor="#2E3339" height="172" style="height:172px;background-color:#2E3339;background-image:linear-gradient(140deg,#4A515A 0%,#30363D 55%,#1F2328 100%);border:1px solid rgba(255,255,255,0.10);border-radius:16px;padding:0 20px;box-shadow:0 12px 28px -14px rgba(0,0,0,.6);vertical-align:top">`
    + `<table role="presentation" width="100%" height="172" cellpadding="0" cellspacing="0" border="0" style="height:172px"><tr>`
    + `<td valign="top" style="padding-top:18px">${etat ? `<span style="display:inline-block;font-family:${F};font-size:12px;line-height:24px;font-weight:600;color:#F1F4F2;background-color:rgba(255,255,255,0.12);border-radius:12px;padding:0 10px">${etat}</span>` : ''}</td>`
    + `<td valign="top" align="right" style="padding-top:18px;font-family:${F};font-size:17px;line-height:24px;font-weight:800;font-style:italic;letter-spacing:0.4px;color:#FFFFFF">VISA</td></tr>`
    + `<tr><td valign="bottom" colspan="2" style="padding-bottom:18px;font-family:${F};font-size:17px;line-height:24px;letter-spacing:1px;color:#E9EDEA;font-variant-numeric:tabular-nums">••••&nbsp;4242</td></tr></table>`
    + `</td></tr></table>`, '0 4px 24px');
}
const coche = tr(`<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td class="v" align="center" width="56" height="56" style="width:56px;height:56px;border-radius:28px;background-color:rgba(91,214,143,0.16);font-family:${F};font-size:28px;line-height:56px;font-weight:700;color:${N.vert}">&#10003;</td></tr></table>`, '0 4px 20px');
const mails = {};
// Le refus, trois variantes
mails['refus-a'] = doc({ titre: 'Ton paiement n’est pas passé', apercu: 'Pas de panique : VRM reste ouvert.',
  corps: tete() + titre('Ton paiement<br>n’est pas passé', 'Pas de panique : VRM reste ouvert.') + carte({ etat: 'Non passé' }) + bouton('Régler 16,99&nbsp;€', L) + wallet, pied: PIED });
mails['refus-b'] = doc({ titre: 'Ton paiement n’est pas passé', apercu: 'Pas de panique : VRM reste ouvert.',
  corps: tete() + titre('Ton paiement<br>n’est pas passé', 'Pas de panique : VRM reste ouvert.') + carte({ etat: 'Non passé' }) + bouton('Régler maintenant', L) + wallet, pied: PIED });
mails['refus-c'] = doc({ titre: 'Ton paiement n’est pas passé', apercu: 'Pas de panique : VRM reste ouvert.',
  corps: tete() + titre('Ton paiement<br>n’est pas passé', 'Pas de panique : VRM reste ouvert. Ta banque a refusé ce prélèvement, ça arrive.') + carte({}) + bouton('Régler 16,99&nbsp;€', L) + wallet, pied: PIED });
mails['attente-j3'] = doc({ titre: 'Toujours en attente', apercu: 'VRM reste ouvert jusqu’au 15 décembre.',
  corps: tete() + titre('Ton paiement<br>est en attente', 'VRM reste ouvert jusqu’au 15&nbsp;décembre.') + carte({ etat: 'En attente' }) + bouton('Régler 16,99&nbsp;€', L) + wallet, pied: PIED });
mails['attente-j7'] = doc({ titre: 'Encore 7 jours', apercu: 'Le 15 décembre, ton compte passe en aperçu.',
  corps: tete() + titre('Encore 7 jours<br>pour régler', 'Le 15&nbsp;décembre, ton compte passe en aperçu. Rien n’est supprimé.') + carte({ etat: 'En attente' }) + bouton('Régler 16,99&nbsp;€', L) + wallet, pied: PIED });
mails['carte-expire'] = doc({ titre: 'Ta carte expire bientôt', apercu: 'Mets-la à jour avant le 31 décembre.',
  corps: tete() + titre('Ta carte expire bientôt', 'Mets-la à jour avant le 31&nbsp;décembre.') + carte({ etat: 'Expire en décembre' }) + bouton('Mettre à jour ma carte', L), pied: PIED });
mails['regle'] = doc({ titre: 'C’est réglé', apercu: 'Merci ! Ton paiement est passé.',
  corps: tete() + coche + titre('C’est réglé', 'Merci, tes 16,99&nbsp;€ sont bien passés.') + bouton('Voir le reçu', L), pied: PIED });
// Le reçu, propre comme un reçu Apple : le montant en grand, centré, puis les lignes.
mails['recu'] = doc({ titre: 'Ton reçu VRM', apercu: 'Reçu de 16,99 € pour VRM Solo.',
  corps: tete()
    + tr(`<p class="g" style="margin:0;text-align:center;font-family:${F};font-size:15px;line-height:20px;font-weight:600;color:${N.gris}">Reçu</p><p class="e" style="margin:6px 0 0;text-align:center;font-family:${F};font-size:44px;line-height:48px;font-weight:700;letter-spacing:-1.4px;font-variant-numeric:tabular-nums;color:${N.encre}">16,99<span style="font-size:22px;letter-spacing:0">&nbsp;€</span></p><p class="g" style="margin:6px 0 0;text-align:center;font-family:${F};font-size:15px;line-height:20px;color:${N.gris}">Payé le 1&nbsp;décembre 2026</p>`, '0 4px 28px')
    + liste([['', 'Abonnement', 'VRM Solo'], ['', 'Carte', 'Visa •••• 4242'], ['', 'Facture', 'VRM-2026-0042']], { chevron: false })
    + bouton('Voir la facture', L), pied: PIED });
fs.mkdirSync(`${D}/mails`, { recursive: true });
for (const [k, h] of Object.entries(mails)) fs.writeFileSync(`${D}/mails/${k}.html`, h);
console.log('ok');
