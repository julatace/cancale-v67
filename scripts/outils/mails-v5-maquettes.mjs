import fs from 'node:fs';
const S = '/tmp/claude-0/-home-user-cancale-v67/01ffd5bd-b42b-5f82-ac63-09da1576e3a7/scratchpad';
const D = `${S}/mails-modeles/directions/v5-app`;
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
  + (phrase ? `<p class="g" style="margin:6px 0 0;font-family:${F};font-size:15px;line-height:21px;color:${N.gris}">${phrase}</p>` : ''), '0 4px 24px');
// Le petit en-tête de groupe gris (« Ce matin »).
const groupe = (t) => tr(`<p class="g" style="margin:0;font-family:${F};font-size:13px;line-height:18px;font-weight:600;color:${N.gris}">${t}</p>`, '0 8px 8px');
// Une liste groupée de l'app : icône à gauche, libellé, valeur à droite, chevron, séparateurs fins indentés.
function liste(rangees, { chevron = true } = {}) {
  return `<tr><td style="padding:0 0 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="c" bgcolor="${N.carte}" style="background-color:${N.carte};border:1px solid ${N.bord};border-radius:16px;border-collapse:separate">`
    + rangees.map(([icone, lib, val, fort], i) => {
      const filet = i ? `border-top:1px solid ${N.trait};` : '';
      return `<tr>`
        + `<td width="52" align="center" style="width:52px;padding:14px 0 14px 4px;vertical-align:middle">${icone ? ico(icone) : ''}</td>`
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
const mails = {};
// 1. Code de connexion : la plaque gravée des N°.
mails['code-connexion'] = doc({ titre: 'Ton code VRM', apercu: 'Ton code VRM : 482 913',
  corps: tete() + titre('Ton code', 'Valable 1 heure, une seule fois.')
    + tr(`<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td class="c2" bgcolor="${N.carte2}" style="background-color:${N.carte2};border-radius:8px;padding:10px 18px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.06)"><span class="e" style="font-family:${F};font-size:34px;line-height:40px;font-weight:700;letter-spacing:5px;font-variant-numeric:tabular-nums;font-feature-settings:'tnum';color:${N.encre};-webkit-user-select:all;user-select:all">482&nbsp;913</span></td></tr></table>`, '0 4px 28px')
    + bouton('Me connecter', L),
  pied: 'Pas toi ? Ignore ce message. · vrm.center' });
// 2. Fin d'essai J-3.
mails['fin-essai-j3'] = doc({ titre: 'Fin de ton essai', apercu: 'Ton essai se termine le 10 décembre.',
  corps: tete() + titre('Fin de ton essai', 'Le 10&nbsp;décembre. Ensuite 16,99&nbsp;€ par mois.')
    + groupe('Pendant ton essai') + liste([['ventes', 'Ventes', '7'], ['euro', 'Vendu', '412&nbsp;€'], ['colis', 'Colis envoyés', '5']])
    + bouton('Gérer mon abonnement', L),
  pied: 'Essai gratuit VRM · résilier prend un toucher · vrm.center' });
// 3. Paiement refusé.
mails['paiement-refuse'] = doc({ titre: 'Paiement refusé', apercu: 'Ta carte •••• 4242 a été refusée.',
  corps: tete() + titre('Paiement refusé', 'VRM reste ouvert. Règle-le en un toucher.')
    + groupe('Abonnement VRM Solo') + liste([['carte', 'Visa •••• 4242', 'Refusée'], ['euro', 'À régler', '16,99&nbsp;€']], { chevron: false })
    + bouton('Régler 16,99&nbsp;€', L),
  pied: 'Paiement par Stripe, VRM ne voit jamais ta carte · vrm.center' });
// 4. Ta semaine : la carte « Ma semaine » de l'app, barres des jours en tableau (chiffres d'exemple).
const jours = [['L', 120], ['M', 0], ['M', 89], ['J', 215], ['V', 0], ['S', 128], ['D', 60]];
const max = Math.max(...jours.map((x) => x[1]));
const barres = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>` + jours.map(([j, v], i) => {
  const h = v ? Math.max(6, Math.round((v / max) * 56)) : 3;
  const fort = i === 3;
  return `<td align="center" valign="bottom" style="padding:0 4px;height:60px;vertical-align:bottom"><div class="${fort ? 'barf' : 'bar'}" style="height:${h}px;line-height:${h}px;font-size:1px;border-radius:4px;background-color:${fort ? N.plein : '#4A5058'}">&nbsp;</div></td>`;
}).join('') + `</tr><tr>` + jours.map(([j]) => `<td align="center" class="g3" style="padding:6px 0 0;font-family:${F};font-size:11px;line-height:14px;color:${N.gris3}">${j}</td>`).join('') + `</tr></table>`;
const pied3 = [['Bénéfice', '214&nbsp;€', 'sur 7 ventes de 9'], ['À envoyer', '3', ''], ['À retirer', '2', '']];
mails['ta-semaine'] = doc({ titre: 'Ta semaine', apercu: '612 € vendus cette semaine.',
  corps: tete() + titre('Ta semaine', 'Du 23 au 29 novembre.')
    + `<tr><td style="padding:0 0 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="c" bgcolor="${N.carte}" style="background-color:${N.carte};border:1px solid ${N.bord};border-radius:16px;border-collapse:separate">`
    + `<tr><td style="padding:18px 18px 0"><p class="g" style="margin:0;font-family:${F};font-size:15px;line-height:20px;font-weight:600;color:${N.gris}">Vendu</p>`
    + `<p class="e" style="margin:4px 0 0;font-family:${F};font-size:40px;line-height:44px;font-weight:700;letter-spacing:-1.2px;font-variant-numeric:tabular-nums;color:${N.encre}">612<span style="font-size:20px;letter-spacing:0">&nbsp;€</span></p>`
    + `<p class="g" style="margin:4px 0 14px;font-family:${F};font-size:15px;line-height:20px;color:${N.gris}">9 ventes</p>${barres}</td></tr>`
    + `<tr><td style="padding:16px 18px 18px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="l" style="border-top:1px solid ${N.trait}"><tr>`
    + pied3.map(([l, v, n], i) => `<td width="33%" class="l" style="padding:12px 0 0 ${i ? '12px' : '0'};${i ? `border-left:1px solid ${N.trait};` : ''}vertical-align:top"><p class="g" style="margin:0;font-family:${F};font-size:13px;line-height:18px;color:${N.gris}">${l}</p><p class="e" style="margin:2px 0 0;font-family:${F};font-size:17px;line-height:22px;font-weight:700;font-variant-numeric:tabular-nums;color:${N.encre}">${v}</p>${n ? `<p class="g3" style="margin:2px 0 0;font-family:${F};font-size:11px;line-height:14px;color:${N.gris3}">${n}</p>` : ''}</td>`).join('')
    + `</tr></table></td></tr></table></td></tr>`
    + bouton('Voir ma semaine', L),
  pied: 'Chaque lundi · Ne plus recevoir · vrm.center' });
// 5. Facture acheteur Pro : au nom de SA boutique.
mails['facture-acheteur'] = doc({ titre: 'Merci pour votre achat', apercu: 'Votre facture FA-2026-0007 (89,90 €) est jointe.',
  corps: tete('Sneakers de Léa') + titre('Merci pour votre achat', 'Facture FA-2026-0007, jointe en PDF.')
    + groupe('Reçu') + liste([['recu', 'Paire de baskets, taille 42', '89,90&nbsp;€'], ['calendrier', '1 décembre 2026', ''], ['', 'Total', '89,90&nbsp;€', true]], { chevron: false })
    + bouton('Voir la facture', L),
  pied: 'Sneakers de Léa · EI · SIRET 000 000 000 00000 · 1 rue de l’Exemple, 00000 Ville · TVA non applicable, art. 293 B du CGI' });
fs.mkdirSync(`${D}/mails`, { recursive: true });
for (const [k, h] of Object.entries(mails)) fs.writeFileSync(`${D}/mails/${k}.html`, h);
console.log('ok');
