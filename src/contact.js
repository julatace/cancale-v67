// ── L'ADRESSE DE CONTACT DE VRM — UNE SEULE SOURCE POUR L'APP ───────────────
// Lue par la page d'accueil publique (src/Accueil.jsx) et par Réglages → Mon
// compte (src/App.jsx). Ouvrir VRM à d'autres revendeurs demande un moyen de
// joindre quelqu'un — et la politique de confidentialité y renvoie pour
// exercer ses droits.
//
// ⚠️ ELLE N'EXISTE PAS ENCORE, ET ON NE L'INVENTE PAS (§2.3, §5 : mieux vaut
//    un blanc qu'un faux). Tant qu'elle est vide, les deux écrans écrivent
//    « adresse de contact à venir » — jamais une adresse devinée qui ne
//    recevrait rien.
// ⚠️ GESTE DE JULIEN : la remplir ICI **et** dans `public/legal/editeur.js`
//    (champ `email`, lu par les cinq pages légales, qui ne peuvent pas importer
//    ce fichier). `scripts/audit-lancement.cjs` exige que les deux disent la
//    même chose : une adresse sur les pages légales et une autre dans l'app
//    serait deux réponses à « comment vous joindre ? ».
export const CONTACT_EMAIL = 'vrm.vinted35+contact@gmail.com';

export const CONTACT_A_VENIR = 'adresse de contact à venir';
const FORME = /^[^@\s<>"']+@[^@\s<>"']+\.[^@\s<>"']+$/;
// L'adresse, si elle est posée ET bien formée ; sinon '' (l'écran dit « à venir »).
export const contactEmail = () => (FORME.test(String(CONTACT_EMAIL).trim()) ? String(CONTACT_EMAIL).trim() : '');

// (23 déc., idée 8 de « Les 8 ») LE SALON DISCORD DE L'AIDE : vide tant que Julien ne l'a pas donné (on ne l'invente pas).
// L'aide de l'extension (src/aideExtension/) montre le lien SEULEMENT s'il est posé ET bien formé (https, discord.gg ou
// discord.com) ; sinon rien. ⚠️ Le poser ici ne suffit pas pour le panneau : relancer `node scripts/audit-ext-conseils.cjs --recopie`.
export const DISCORD_AIDE = '';
export const discordLien = () => (/^https:\/\/(?:discord\.gg|(?:www\.)?discord\.com)\/[A-Za-z0-9/_-]{2,80}$/.test(String(DISCORD_AIDE).trim()) ? String(DISCORD_AIDE).trim() : '');
