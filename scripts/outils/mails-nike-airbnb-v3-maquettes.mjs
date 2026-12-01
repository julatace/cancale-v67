import fs from 'node:fs';
const S = '/tmp/claude-0/-home-user-cancale-v67/01ffd5bd-b42b-5f82-ac63-09da1576e3a7/scratchpad';
const N = `${S}/mails-modeles/directions/nike-airbnb-v3`;
const SITE = 'https://vrm.center', IMG = `${SITE}/mails/v3`, L = 'https://vrm.center/exemple';
const F = "-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text',Inter,'Helvetica Neue',Arial,sans-serif";
// Clair par défaut (blanc), sombre graphite par prefers-color-scheme — les jetons de l'app.
const nuit = `.f{background-color:#22262B!important}.t{color:#FFFFFF!important}.x{color:#E9EDEA!important}.g{color:#A8B1AC!important}.b,.b a{background-color:#5BD68F!important;color:#13241A!important}.l{border-color:#3B4148!important}.tu{background-color:#2E3339!important;box-shadow:none!important}.ij{display:none!important}.in{display:block!important}.rd{background-color:#383E45!important}`;
const pre = (css, p) => css.replace(/([^{}]+)\{/g, (_, s) => s.split(',').map((x) => p + x.trim()).join(',') + '{');
const P = (t, st, cls) => `<p class="${cls || ''}" style="margin:0;font-family:${F};${st}">${t}</p>`;
// Une tuile Airbnb : l'image en haut (claire / sombre), le chiffre et le libellé dessous, coin 16, ombre douce.
const tuile = (ico, chiffre, lib) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="tu" bgcolor="#FFFFFF" style="background-color:#FFFFFF;border-radius:16px;box-shadow:0 1px 2px rgba(0,0,0,.06),0 6px 18px rgba(0,0,0,.08);border-collapse:separate">`
  + `<tr><td style="padding:16px 16px 18px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td class="rd" align="center" width="40" height="40" bgcolor="#F3F3F3" style="width:40px;height:40px;border-radius:20px;background-color:#F3F3F3"><img class="ij" src="${SITE}/mail-icone-${ico}-j.png" width="20" height="20" alt="" style="display:inline-block;border:0;width:20px;height:20px;vertical-align:middle"><!--[if !mso]><!--><img class="in" src="${SITE}/mail-icone-${ico}-n.png" width="20" height="20" alt="" style="display:none;border:0;width:20px;height:20px;margin:10px auto 0"><!--<![endif]--></td></tr></table>`
  + `${P(chiffre, 'margin-top:14px;font-size:34px;line-height:36px;font-weight:800;letter-spacing:-1.2px;color:#000000;font-variant-numeric:tabular-nums', 't')}${P(lib, 'margin-top:4px;font-size:14px;line-height:19px;color:#555555', 'g')}</td></tr></table>`;
const deux = (a, b) => `<tr><td style="padding:32px 24px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td width="50%" style="width:50%;padding-right:6px;vertical-align:top">${a}</td><td width="50%" style="width:50%;padding-left:6px;vertical-align:top">${b}</td></tr></table></td></tr>`;
function mail({ visuel, titre, phrase, bouton, bloc2 = '', pied, apercu }) {
  return `<!doctype html><html lang="fr" xmlns:v="urn:schemas-microsoft-com:vml"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${titre.replace(/<br>/g, " ")}</title><style>body{margin:0;padding:0;-webkit-text-size-adjust:100%}a.pl{text-decoration:none}a.pl:hover{text-decoration:underline}@media (prefers-color-scheme:dark){${nuit}}${pre(nuit, '[data-ogsc] ')}</style></head>`
    + `<body class="f" style="margin:0;padding:0;background-color:#FFFFFF"><div style="display:none;max-height:0;overflow:hidden">${apercu}</div>`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="f" bgcolor="#FFFFFF" style="background-color:#FFFFFF"><tr><td align="center" style="padding:0">`
    + `<!--[if mso]><table role="presentation" width="600"><tr><td><![endif]--><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px">`
    + `<tr><td bgcolor="#5BD68F" height="4" style="height:4px;line-height:4px;font-size:1px;background-color:#5BD68F">&nbsp;</td></tr>`   // le liseré vert
    + visuel
    + `<tr><td style="padding:28px 24px 0"><h1 class="t" style="margin:0;font-family:${F};font-size:34px;line-height:38px;font-weight:800;letter-spacing:-1.1px;color:#000000">${titre}</h1></td></tr>`
    + `<tr><td style="padding:10px 24px 0">${P(phrase, 'font-size:17px;line-height:24px;color:#555555', 'g')}</td></tr>`
    + `<tr><td style="padding:24px 24px 0"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td class="b" bgcolor="#000000" style="border-radius:26px;background-color:#000000"><!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" href="${L}" style="height:52px;v-text-anchor:middle;width:240px" arcsize="50%" stroke="f" fillcolor="#000000"><center style="color:#FFFFFF;font-family:Arial,sans-serif;font-size:16px;font-weight:bold">${bouton}</center></v:roundrect><![endif]--><!--[if !mso]><!-- --><a class="b" href="${L}" style="display:inline-block;padding:0 28px;height:52px;line-height:52px;border-radius:26px;background-color:#000000;color:#FFFFFF;font-family:${F};font-size:16px;font-weight:700;text-decoration:none;white-space:nowrap">${bouton}</a><!--<![endif]--></td></tr></table></td></tr>`
    + bloc2
    // Le pied, fusionné : petite icône, « L'équipe VRM · vrm.center », puis la phrase utile.
    + `<tr><td style="padding:40px 24px 44px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="vertical-align:middle;padding-right:8px"><img class="ij" src="${IMG}/icone-noir.png" width="16" height="16" alt="" style="display:block;border:0;width:16px;height:16px;border-radius:4px"><!--[if !mso]><!--><img class="in" src="${IMG}/icone-clair.png" width="16" height="16" alt="" style="display:none;border:0;width:16px;height:16px;border-radius:4px"><!--<![endif]--></td><td class="x" style="vertical-align:middle;font-family:${F};font-size:13px;line-height:18px;font-weight:600;color:#111111">L’équipe VRM · ${lien('vrm.center')}</td></tr></table>${P(pied, 'margin-top:6px;font-size:13px;line-height:19px;color:#555555', 'g')}</td></tr>`
    + `</table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>`;
}
const image = (f, alt) => `<tr><td bgcolor="#1C1C20" style="background-color:#1C1C20;padding:0"><img src="${IMG}/${f}" width="600" alt="${alt}" style="display:block;width:100%;max-width:600px;height:auto;border:0;color:#F1F4F2;font-family:${F};font-size:17px;line-height:24px;text-align:center"></td></tr>`;
const lien = (t) => `<a class="pl g" href="${L}" style="color:#555555;text-decoration:none">${t}</a>`;
// Un visuel PERSONNALISÉ en HTML (aucune image : rien à fabriquer côté serveur, lisible images bloquées) — fond graphite, logo.
const bandeau = (contenu) => `<tr><td bgcolor="#1C1C20" style="background-color:#1C1C20;background-image:radial-gradient(120% 90% at 70% 110%,#2F3A33 0%,#1C1C20 60%);padding:26px 24px 40px"><img src="${SITE}/vrm-mot-blanc-146.png" width="88" height="22" alt="VRM" style="display:block;border:0;width:88px;height:22px;margin-bottom:28px">${contenu}</td></tr>`;
const plaque = (code) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="padding:36px 0 44px"><table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto"><tr><td bgcolor="#2E3339" style="background-color:#2E3339;background-image:linear-gradient(180deg,#30363D,#272B30);border:1px solid #3B4148;border-radius:16px;padding:20px 34px;box-shadow:inset 0 2px 6px rgba(0,0,0,.55),inset 0 -1px 0 rgba(255,255,255,.06),0 20px 36px -20px rgba(0,0,0,.9);text-align:center"><span style="font-family:${F};font-size:52px;line-height:60px;font-weight:800;letter-spacing:7px;color:#FFFFFF;font-variant-numeric:tabular-nums;font-feature-settings:'tnum';text-shadow:0 -1px 0 rgba(0,0,0,.6);-webkit-user-select:all;user-select:all">${code.slice(0, 3)}&nbsp;${code.slice(3)}</span></td></tr></table></td></tr></table>`;
function carteVendu({ total, ventes, jours }) {
  const max = Math.max(...jours.map((j) => j[1]), 1), meilleur = jours.reduce((a, b) => (b[1] > a[1] ? b : a));
  const barres = jours.map(([j, v]) => { const h = v ? Math.max(6, Math.round((v / max) * 64)) : 4; return `<td align="center" valign="bottom" style="padding:0 4px;height:68px;vertical-align:bottom"><div style="height:${h}px;line-height:${h}px;font-size:1px;border-radius:5px;background-color:${v === meilleur[1] && v ? '#5BD68F' : '#4A5058'}">&nbsp;</div></td>`; }).join('');
  const lettres = jours.map(([j]) => `<td align="center" style="padding-top:8px;font-family:${F};font-size:12px;line-height:14px;font-weight:600;color:#8C958F">${j}</td>`).join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#2E3339" style="background-color:#2E3339;background-image:linear-gradient(160deg,#363C43,#2A2F35);border:1px solid rgba(255,255,255,.08);border-radius:22px;padding:22px 22px 20px;box-shadow:0 30px 40px -24px rgba(0,0,0,.95)">`
    + P('Vendu cette semaine', 'font-size:15px;line-height:20px;font-weight:600;color:#A8B1AC')
    + P(`${total}<span style="font-size:28px;letter-spacing:0">&nbsp;€</span>`, 'margin-top:4px;font-size:60px;line-height:62px;font-weight:800;letter-spacing:-2.4px;color:#FFFFFF;font-variant-numeric:tabular-nums')
    + P(`${ventes} ventes · bénéfice 214&nbsp;€ sur 7`, 'margin-top:4px;font-size:15px;line-height:20px;color:#A8B1AC')
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:18px"><tr>${barres}</tr><tr>${lettres}</tr></table></td></tr></table>`;
}
const M = {
  'fin-essai': mail({ visuel: image('fin-essai.jpg', 'J-3 avant la fin de ton essai VRM'), titre: 'On continue ensemble ?', phrase: 'Ton essai se termine le 10 décembre. Ensuite 16,99 € par mois.', bouton: 'Gérer mon abonnement',
    bloc2: deux(tuile('ventes', '7', 'ventes rangées'), tuile('euro', '412 €', 'vendus')), pied: 'Résilier prend un toucher, rien n’est supprimé.', apercu: 'Ton essai se termine le 10 décembre.' }),
  'paiement': mail({ visuel: image('paiement.jpg', 'Ta carte Visa •••• 4242 : paiement à régler'), titre: 'Ton paiement<br>n’est pas passé.', phrase: 'Pas de panique, VRM reste ouvert.', bouton: 'Régler 16,99 €',
    pied: 'Paiement sécurisé par Stripe.', apercu: 'Pas de panique : VRM reste ouvert.' }),
  'code': mail({ visuel: bandeau(plaque('482913')), titre: 'Connexion à VRM', phrase: 'Tape ce code dans VRM, ou touche le bouton. Il est valable 1 heure.', bouton: 'Me connecter',
    pied: 'Pas toi ? Ignore ce message.', apercu: 'Ton code VRM : 482 913' }),
  'semaine': mail({ visuel: bandeau(carteVendu({ total: '612', ventes: 9, jours: [['L', 120], ['M', 0], ['M', 89], ['J', 215], ['V', 0], ['S', 128], ['D', 60]] })), titre: 'Belle semaine.', phrase: 'Ta meilleure journée : jeudi.', bouton: 'Voir ma semaine',
    bloc2: deux(tuile('colis', '3', 'colis à envoyer'), tuile('retirer', '2', 'colis à retirer')), pied: `Chaque lundi. ${lien('Ne plus recevoir')}`, apercu: 'Ta meilleure journée : jeudi.' }),
};
for (const [k, h] of Object.entries(M)) fs.writeFileSync(`${N}/mails/${k}.html`, h);
fs.writeFileSync(`${N}/mails600/semaine.html`, M.semaine);
console.log('ok');
