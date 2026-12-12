// api/_lib/mail-gabarit.js
// ════════════════════════════════════════════════════════════════════════════
// LE GABARIT DE TOUS LES E-MAILS QUE VRM ENVOIE LUI-MÊME (8 nov., Julien :
// « fais des beaux mails à envoyer »). Il remplace api/_lib/gabarit-email.js
// (5 nov.) : même contrat d'appel, une forme plus soignée.
// ════════════════════════════════════════════════════════════════════════════
// UNE forme, la même pour chaque e-mail (essai j1/j3/j6, bilan du mois, lien de
// preuve d'adresse, e-mail d'essai de Réglages, facture Pro) :
//   0. un préentête caché (la ligne grise sous le sujet dans la boîte) ;
//   1. le logo VRM (ou le NOM du vendeur pour sa facture), jamais un lien ;
//   2. un TITRE qui dit ce que c'est ;
//   3. une ou deux phrases ; une liste ; un tableau de chiffres alignés ;
//   4. UN bouton bleu (44 px de haut) — un seul lien d'action dans le corps ;
//   5. sous un filet (`<hr`), en petit : le lien en clair si le bouton ne
//      marche pas, pourquoi on reçoit ce message, « ne plus recevoir », et
//      « Gérer mes e-mails » (Réglages → Notifications) pour un e-mail
//      FACULTATIF ; puis l'identité de l'éditeur SI elle est remplie dans
//      public/legal/editeur.js (sinon rien : jamais une mention inventée).
// Le texte brut est fabriqué du MÊME contenu, dans le même ordre (multipart).
//
// ⚠️ Compatible clients mail : tableaux, styles EN LIGNE, largeur 520, aucune
//    image obligatoire (le logo a un texte de remplacement « VRM »). Le mode
//    sombre est toléré : `color-scheme` + une feuille `prefers-color-scheme`
//    (Apple Mail, iOS, Outlook macOS) ; ailleurs, le clair en ligne s'applique.
// ⚠️ TOUT est échappé (titre, paragraphes, chiffres, liens) : un pseudo ou un
//    titre d'article ne peut jamais écrire du HTML. Une URL qui n'est pas
//    http(s) n'est jamais posée dans un lien (rendu : rien).
// ⚠️ Aucune donnée inventée : le gabarit ne porte que ce qu'on lui donne.
// ⚠️ (17 nov.) Cinq langues : celle du compte qui reçoit (api/_lib/mail-textes.js) ;
//    le français reste la référence (§3 « International », 11 nov.).
// (11 nov., lot emails-envoyes — « les e-mails que VRM envoie au nom du vendeur
// sont beaux et lisibles sur téléphone ») La forme est reprise ainsi :
//   · largeur 600 au plus (une table « fantôme » fixe la largeur sous Outlook,
//     qui ignore `max-width`) ; à 390 px la carte occupe tout l'écran ;
//   · AUCUNE image distante : l'en-tête est un MOT (« VRM » en petit pour ses
//     propres e-mails, le NOM DE LA BOUTIQUE pour une facture / un avoir) —
//     plus de logo chargé depuis vrm.center (bloqué par défaut chez la plupart
//     des boîtes, il laissait un carré vide) ; Julien (11 nov.) ne veut pas de
//     « envoyée par VRM » dans la facture : `marque` n'écrit RIEN de VRM ;
//   · texte ≥ 14 px partout (16 px le corps, 14 px les notes et le pied) ;
//   · contrastes AA en clair ET en sombre : le bouton reste #0071e3 sous un mot
//     blanc (4,7:1 — le #0a84ff du sombre ne donnait que 3,6:1) ; le gris doux
//     est #636366 en clair (5,6:1 sur blanc), #aeaeb2 en sombre ;
//   · sombre : `prefers-color-scheme` (Apple Mail, iOS, Outlook macOS) ET les
//     attributs que pose Outlook.com (`[data-ogsc]`/`[data-ogsb]`) ; Gmail
//     inverse lui-même — les couleurs choisies restent lisibles inversées ;
//   · `lang` du document (fr ; « fr » aussi pour une facture bilingue, dont le
//     français reste le texte de référence), `role="presentation"` sur chaque
//     table de mise en page, un `<h1>` unique ;
//   · seulement des liens https (une adresse http n'est jamais posée).
// (15 nov., « Verre dépoli », Julien : « J'aime la 9 ») LA FORME vient d'api/_lib/mail-verre.js,
// la même que les modèles de compte Supabase (scripts/modeles-email.cjs) : fond bleu profond
// (couleur unie + dégradé en image de fond), logo HÉBERGÉ sur vrm.center + le mot « VRM »
// (une image bloquée ne laisse que le mot), TITRE en blanc sur le bleu, carte blanche
// arrondie (le texte à l'encre), UN plein d'encre de 48 px, le pied en clair sur le bleu.
// Ce qui précède sur la largeur, l'échappement, le sombre et les liens reste vrai ; le
// bouton n'est plus bleu (#0071e3) mais d'encre (mot blanc 16,9:1), le gris est #3F5468.
// 

import { VERRE, teteVerre, phraseVerre, boutonVerre, ecranVerre, aFaireVerre, piedCarteVerre, enveloppeVerre } from './mail-verre.js';
import { tm, langueMail } from './mail-textes.js';

export const SITE = 'https://vrm.center';
// Réglages → Notifications (là où vivent le bilan du mois et les e-mails de l'essai).
export const LIEN_GERER = `${SITE}/?tab=settings&section=notifications`;

export const echapperHtml = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Une URL ne se pose dans un lien que si elle est http(s) (jamais `javascript:`).
// (11 nov.) https SEULEMENT : un lien http part en clair et se fait réécrire en route.
export const urlSure = (u) => (/^https:\/\/[^\s"'<>]+$/i.test(String(u || '').trim()) ? String(u).trim() : '');
// Un paragraphe : échappé, ses retours à la ligne gardés.
const majuscule = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
// (11 déc.) Typographie française dans le HTML seulement : « ? ! : ; » » jamais seuls en début de ligne, « « » jamais seul
// en fin de ligne (espace insécable). Le texte brut garde ses espaces.
export const insecables = (t) => String(t).replace(/ ([?!:;»])/g, '\u00A0$1').replace(/« /g, '«\u00A0');
const para = (t) => echapperHtml(insecables(t)).replace(/\r?\n/g, '<br>');

// La largeur de la carte (600 au plus) : la même pour la table fantôme d'Outlook.
export const LARGEUR = 600;

// L'identité de l'éditeur pour le pied : lue dans `globalThis.VRM_EDITEUR`
// (posé par public/legal/editeur.js, que `lireMentions()` charge côté serveur).
// Seulement des champs REMPLIS ; rien de rempli ⇒ aucune ligne.
export function lignesEditeur(E = globalThis.VRM_EDITEUR) {
  if (!E || typeof E !== 'object') return [];
  const v = (k) => (typeof E[k] === 'string' && E[k].trim() ? E[k].trim() : '');
  const nom = v('nom');
  if (!nom) return [];                                    // sans nom, une adresse seule ne dit rien
  return [[nom, v('forme')].filter(Boolean).join(' · '), v('adresse'), v('siret') ? `SIRET ${v('siret')}` : ''].filter(Boolean);
}

// titre     : la ligne qui dit ce que c'est
// preentete : (facultatif) la ligne d'aperçu de la boîte ; défaut = 1re phrase
// paras     : phrases courtes, dans l'ordre (un « \n » devient un retour à la ligne)
// liste     : (facultatif) une ligne par chose
// chiffres  : (facultatif) [[libellé, valeur, note?]] — valeurs alignées
//             (tabular-nums) ; « — » pour un chiffre pas su
// suite     : (facultatif) phrases après la liste et les chiffres
// bouton    : { mot, url } — LE lien d'action (un seul)
// apres     : (facultatif) une phrase en petit sous le bouton
// pied      : { texte, lien?, motLien? } — pourquoi ce message, « ne plus recevoir »
// facultatif: true ⇒ « Gérer mes e-mails » (Réglages → Notifications) au pied
// marque    : (facultatif) { nom } — l'e-mail est celui d'un VENDEUR (sa facture) :
//             le NOM DE SA BOUTIQUE en tête au lieu du mot « VRM », et rien de VRM
//             (ni mot, ni mentions de l'éditeur, ni « via VRM » : Julien, 11 nov.)
// langue    : (facultatif) la langue du destinataire (fr, en, es, it, de — défaut « fr ») :
//             l'attribut `lang` ET les mots du gabarit lui-même (secours du bouton,
//             « Gérer mes e-mails », signature) — api/_lib/mail-textes.js
// (17 nov., « Améliore les emails aussi ») Le pied dit QUI envoie : « Envoyé par VRM, ton
// outil de revente · vrm.center » (jamais sur la facture d'un vendeur : `marque`), puis
// pourquoi on le reçoit. Le bouton est « à toute épreuve » sous Outlook (VML, mail-verre.js).
// editeur   : (facultatif) l'objet VRM_EDITEUR (défaut : globalThis)
// visuel    : (facultatif) la clé d'un écran de l'app (VISUELS de mail-verre.js : accueil, abonnement, paiement,
//             extension, securite) — défaut « accueil » ; null ⇒ aucun ; jamais sur la facture d'un vendeur.
//             Des `chiffres` remplacent l'image par un écran en HTML (ses VRAIS chiffres).
// chapitres : (facultatif) au plus DEUX clés (CHAPITRES : colis, numeros, ventes) — un e-mail de sécurité n'en a aucun.
// (11 déc., lot emails-da-vrm — « Fais des mails dans la DA de VRM », puis « Mail que en blanc », puis « Fais un beau
// design, là c'est vide ») LA FORME v4 en blanc : la carte posée sur la page, la tête de marque (signe + VRM), un SUR-TITRE
// en capitales, le titre, UNE phrase, LE bouton plein noir, les vrais chiffres sur une plaque à filets, le geste « à
// faire » en ambre sobre, le reste ; le pied dans la carte (pourquoi, Ouvrir VRM · Gérer mes e-mails), la signature dessous.
// surtitre : (facultatif) le petit mot au-dessus du titre (« Ta semaine », « Paiement ») ; défaut : celui du `visuel`
//            (abonnement, paiement, securite, extension), aucun pour « accueil ».
// afaire   : (facultatif) LA phrase du geste à faire (une échéance, un paiement), rendue en bloc ambre sobre ; dans le
//            texte brut, à sa place (après les chiffres).
// Le sur-titre par défaut, d'après l'écran de l'app dont parle l'e-mail (« accueil » : aucun).
const SURTITRE_VISUEL = { abonnement: 'g.st.abonnement', paiement: 'g.st.paiement', securite: 'g.st.securite', extension: 'g.st.extension' };
export function gabaritMail({ titre, preentete = '', paras = [], liste = [], chiffres = [], suite = [], bouton = null, apres = '', pied = null, facultatif = false, marque = null, editeur, langue = 'fr', visuel = 'accueil', chapitres = [], titreEcran = '', surtitre = '', afaire = '' } = {}) {
  const urlBouton = bouton ? urlSure(bouton.url) : '';
  const lienPied = pied ? urlSure(pied.lien) : '';
  const mentions = marque ? [] : lignesEditeur(editeur === undefined ? globalThis.VRM_EDITEUR : editeur);
  const apercu = String(preentete || paras[0] || titre || '').replace(/\s+/g, ' ').trim().slice(0, 140);
  const lang = langueMail(langue);
  const signature = marque ? '' : tm(lang, 'g.signature');
  // (11 déc.) `visuel` et `chapitres` sont encore acceptés (les appelants les passent) mais ne rendent plus rien :
  // un e-mail v4 dit quoi faire, sans illustration (api/_lib/mail-verre.js).
  void visuel; void chapitres;

  // ── Le texte brut : le même contenu, dans le même ordre ───────────────────
  // (1er déc., lot mails-cycle — Julien : « il ne doit pas y avoir de frictions ») LE BOUTON D'ABORD : une seule
  // phrase (le 1er paragraphe) avant lui, puis le reste. Le même ordre dans le texte brut et dans le HTML.
  const [tete1, ...reste1] = paras;
  const deuxPoints = lang === 'fr' ? ' :' : ':';
  const lignes = [titre, '', ...(tete1 ? [tete1, ''] : [])];
  if (bouton && urlBouton) lignes.push(`${bouton.mot}${deuxPoints} ${urlBouton}`, '');
  if (chiffres.length && titreEcran) lignes.push(titreEcran, '');
  if (chiffres.length) lignes.push(...chiffres.map(([l, v, n]) => `${l}${deuxPoints} ${v}${n ? ` (${n})` : ''}`), '');
  if (afaire) lignes.push(afaire, '');
  lignes.push(...reste1.flatMap((p) => [p, '']));
  if (liste.length) lignes.push(...liste.map((x) => `· ${x}`), '');
  lignes.push(...suite.flatMap((x) => [x, '']));
  if (apres) lignes.push(apres, '');
  // Le pied : SA phrase · « Ne plus recevoir » (lien signé) · « Gérer mes e-mails » (facultatif), puis QUI envoie
  // (« Envoyé par VRM… · vrm.center »), puis les mentions de l'éditeur si elles sont remplies.
  const piedTxt = [];
  const morceaux = [];
  if (pied && pied.texte) morceaux.push(pied.texte);
  if (pied && lienPied) morceaux.push(`${majuscule(pied.motLien || tm(lang, 'g.lien'))}${deuxPoints} ${lienPied}`);
  if (facultatif) morceaux.push(`${tm(lang, 'g.gerer')}${deuxPoints} ${LIEN_GERER}`);
  if (morceaux.length) piedTxt.push(morceaux.join(' · '));
  if (signature) piedTxt.push(signature);
  if (mentions.length) piedTxt.push(mentions.join(' · '));
  if (piedTxt.length) lignes.push('—', ...piedTxt);
  const texte = lignes.join('\n').replace(/\n{3,}/g, '\n\n').trim();

  // ── Le HTML (api/_lib/mail-verre.js) ───────────────────────────────────────
  // (11 déc. nuit) La tête de marque, le sur-titre, le titre, UNE phrase, LE bouton, les chiffres, le geste à faire, le
  // reste ; chaque bloc pose son écart AU-DESSUS (rien ne flotte, rien ne colle).
  const V = VERRE, P = V.police;
  const rang = (html, pad) => `<tr><td class="vv-px" style="padding:${pad}">${html}</td></tr>`;
  const p = (t, style = '') => `<p class="vv-texte" style="margin:0;font-family:${P};font-size:15px;line-height:23px;color:${V.texte};${style}">${para(t)}</p>`;
  const st = marque ? '' : (surtitre || (SURTITRE_VISUEL[visuel] ? tm(lang, SURTITRE_VISUEL[visuel]) : ''));
  // (Le numéro d'une facture ne se coupe pas à son tiret : trait d'union insécable, dans le titre HTML seulement.)
  const haut = teteVerre({ titreHtml: marque ? echapperHtml(titre).replace(/(\w)-(?=\w)/g, '$1‑') : echapperHtml(titre), marqueHtml: marque ? echapperHtml(marque.nom || '') : '', surtitreHtml: echapperHtml(marque ? (surtitre || '') : st) })
    + (tete1 ? phraseVerre(para(tete1)) : '')
    + (bouton && urlBouton ? rang(boutonVerre({ urlHtml: echapperHtml(urlBouton), motHtml: echapperHtml(bouton.mot) }), '26px 32px 0') : '')
    + (chiffres.length && titreEcran ? rang(`<p class="vv-encre" style="margin:0;font-family:${P};font-size:15px;line-height:20px;font-weight:600;color:${V.encre}">${echapperHtml(titreEcran.replace(/\s*:\s*$/, ''))}</p>`, '30px 32px 0') : '')
    + (chiffres.length ? rang(ecranVerre(...ecranAvecHeros(chiffres.map(([l, v, n]) => [echapperHtml(l), echapperHtml(v), n ? echapperHtml(n) : '']))), `${titreEcran ? '12px' : '28px'} 32px 0`) : '')
    + (afaire ? rang(aFaireVerre(para(afaire)), `${chiffres.length ? '16px' : '26px'} 32px 0`) : '');
  const blocs = [
    ...reste1.map((t) => p(t)),
    ...(liste.length ? [`<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">${liste.map((x) => `<tr><td valign="top" style="width:18px;padding:9px 0 8px;font-size:0;line-height:0"><div class="vv-puce" style="width:5px;height:5px;border-radius:3px;background-color:${V.gris};font-size:0;line-height:0">&nbsp;</div></td><td class="vv-texte" style="padding:0 0 8px;font-family:${P};font-size:15px;line-height:23px;color:${V.texte}">${para(x)}</td></tr>`).join('')}</table>`] : []),
    ...suite.map((t) => p(t)),
    ...(apres ? [p(apres, `font-size:14px;line-height:20px;color:${V.gris}`)] : []),
  ];
  const corps = blocs.map((h, i) => rang(h, `${i ? '12px' : '26px'} 32px 0`)).join('');
  // Le pied DANS la carte : pourquoi ce message, puis les liens (Ouvrir VRM · Ne plus recevoir · Gérer mes e-mails).
  const liens = [];
  if (!marque) liens.push([echapperHtml(SITE), echapperHtml(tm(lang, 'g.ouvrir'))]);
  if (pied && lienPied) liens.push([echapperHtml(lienPied), echapperHtml(majuscule(pied.motLien || 'lien'))]);
  if (facultatif) liens.push([echapperHtml(LIEN_GERER), echapperHtml(tm(lang, 'g.gerer'))]);
  const piedCarteHtml = piedCarteVerre({ raisonHtml: pied && pied.texte ? echapperHtml(pied.texte) : '', liens });
  // Sous la carte, centrés : QUI envoie, puis les mentions de l'éditeur si elles sont remplies.
  const petit = (t) => `<p class="vv-pied" style="margin:0 0 4px;font-family:${P};font-size:13px;line-height:19px;color:${V.gris}">${t}</p>`;
  const blocsPied = [];
  if (signature) { const [avant] = signature.split(' · vrm.center'); blocsPied.push(petit(`${echapperHtml(avant)} · <a href="${SITE}" style="color:${V.gris};text-decoration:underline">vrm.center</a>`)); }
  if (mentions.length) blocsPied.push(petit(mentions.map(echapperHtml).join('<br>')));
  const html = enveloppeVerre({ lang, titreDoc: echapperHtml(titre), apercuHtml: echapperHtml(apercu), hautHtml: haut, corpsHtml: corps, piedCarteHtml, piedHtml: blocsPied.join('') });
  return { texte, html };
}

// (3 déc., lot emails-premium) LE chiffre en affiche : la première rangée dont la valeur est un MONTANT lu (un « € » et
// un chiffre), sinon aucune — une mise en page seulement, la valeur est celle donnée, telle quelle ; un « — » n'est
// jamais mis en avant. Elle quitte les rangées (jamais deux fois le même nombre).
export function ecranAvecHeros(lignes) {
  const i = lignes.length >= 2 ? lignes.findIndex(([, v]) => /\d/.test(v) && /€/.test(v)) : -1;
  return i < 0 ? [lignes, null] : [lignes.filter((_, k) => k !== i), lignes[i]];
}

// L'ancien nom (api/_lib/gabarit-email.js, 5 nov.) : le même gabarit.
export const gabaritEmail = gabaritMail;
