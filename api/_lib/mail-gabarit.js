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

import { VERRE, VISUELS, CHAPITRES, teteVerre, phraseVerre, boutonVerre, ecranVerre, visuelVerre, chapitreVerre, enveloppeVerre } from './mail-verre.js';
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
const para = (t) => echapperHtml(t).replace(/\r?\n/g, '<br>');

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
// (1er déc. soir, lot mails-neuf — Julien choisit la direction C « App ») LA FORME : le haut graphite (logo blanc,
// titre, UNE phrase, le bouton vert), un visuel, le bas blanc (le reste, puis les chapitres), un pied court.
export function gabaritMail({ titre, preentete = '', paras = [], liste = [], chiffres = [], suite = [], bouton = null, apres = '', pied = null, facultatif = false, marque = null, editeur, langue = 'fr', visuel = 'accueil', chapitres = [], titreEcran = '' } = {}) {
  const urlBouton = bouton ? urlSure(bouton.url) : '';
  const lienPied = pied ? urlSure(pied.lien) : '';
  const mentions = marque ? [] : lignesEditeur(editeur === undefined ? globalThis.VRM_EDITEUR : editeur);
  const apercu = String(preentete || paras[0] || titre || '').replace(/\s+/g, ' ').trim().slice(0, 140);
  const lang = langueMail(langue);
  const signature = marque ? '' : tm(lang, 'g.signature');
  const chaps = marque ? [] : [...new Set(chapitres)].filter((c) => CHAPITRES[c]).slice(0, 2);
  const vis = marque || chiffres.length || !VISUELS[visuel] ? null : visuel;

  // ── Le texte brut : le même contenu, dans le même ordre ───────────────────
  // (1er déc., lot mails-cycle — Julien : « il ne doit pas y avoir de frictions ») LE BOUTON D'ABORD : une seule
  // phrase (le 1er paragraphe) avant lui, puis le reste. Le même ordre dans le texte brut et dans le HTML.
  const [tete1, ...reste1] = paras;
  const deuxPoints = lang === 'fr' ? ' :' : ':';
  const lignes = [titre, '', ...(tete1 ? [tete1, ''] : [])];
  if (bouton && urlBouton) lignes.push(`${bouton.mot}${deuxPoints} ${urlBouton}`, '');
  if (chiffres.length && titreEcran) lignes.push(titreEcran, '');
  if (chiffres.length) lignes.push(...chiffres.map(([l, v, n]) => `${l}${deuxPoints} ${v}${n ? ` (${n})` : ''}`), '');
  lignes.push(...reste1.flatMap((p) => [p, '']));
  if (liste.length) lignes.push(...liste.map((x) => `· ${x}`), '');
  lignes.push(...suite.flatMap((x) => [x, '']));
  if (apres) lignes.push(apres, '');
  for (const c of chaps) lignes.push(`${tm(lang, CHAPITRES[c].t)} ${tm(lang, CHAPITRES[c].p)}`, '');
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
  const V = VERRE, P = V.police;
  const rang = (html, pad) => `<tr><td class="vv-px" style="padding:${pad}">${html}</td></tr>`;
  const p = (t, style = '') => `<p class="vv-gris" style="margin:0;font-family:${P};font-size:16px;line-height:24px;color:${V.gris};${style}">${para(t)}</p>`;
  // (Le numéro d'une facture ne se coupe pas à son tiret : trait d'union insécable, dans le titre HTML seulement.)
  const haut = teteVerre({ titreHtml: marque ? echapperHtml(titre).replace(/(\w)-(?=\w)/g, '$1\u2011') : echapperHtml(titre), marqueHtml: marque ? echapperHtml(marque.nom || '') : '' })
    + (tete1 ? phraseVerre(para(tete1)) : '')
    + (bouton && urlBouton ? rang(boutonVerre({ urlHtml: echapperHtml(urlBouton), motHtml: echapperHtml(bouton.mot) }), '28px 40px 0') : '')
    + (chiffres.length && titreEcran ? rang(`<p style="margin:0;font-family:${P};font-size:15px;line-height:20px;font-weight:600;color:${V.titre}">${echapperHtml(titreEcran.replace(/\s*:\s*$/, ''))}</p>`, '36px 40px 0') : '')
    + (chiffres.length ? rang(ecranVerre(...ecranAvecHeros(chiffres.map(([l, v, n]) => [echapperHtml(l), echapperHtml(v), n ? echapperHtml(n) : '']))), `${titreEcran ? '12px' : '36px'} 40px 44px`)
      : vis ? visuelVerre(vis, echapperHtml(tm(lang, VISUELS[vis].alt)))
        : rang('', '0 40px 44px'));
  const corps = reste1.map((t) => rang(p(t), '0 40px 16px')).join('')
    + (liste.length ? rang(`<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">${liste.map((x) => `<tr><td valign="top" style="width:20px;padding:9px 0 10px;font-size:0;line-height:0"><div class="vv-puce" style="width:6px;height:6px;border-radius:3px;background-color:${V.encre};font-size:0;line-height:0">&nbsp;</div></td><td class="vv-encre" style="padding:0 0 10px;font-family:${P};font-size:16px;line-height:24px;color:${V.encre}">${para(x)}</td></tr>`).join('')}</table>`, '0 40px 8px') : '')
    + suite.map((t) => rang(p(t), '0 40px 16px')).join('')
    + (apres ? rang(p(apres, 'font-size:14px;line-height:20px'), '0 40px 16px') : '')
    + (chaps.length && (reste1.length || liste.length || suite.length || apres) ? rang('', '0 0 24px') : '')
    + chaps.map((c) => chapitreVerre(c, { titreHtml: echapperHtml(tm(lang, CHAPITRES[c].t)), texteHtml: echapperHtml(tm(lang, CHAPITRES[c].p)), altHtml: echapperHtml(tm(lang, CHAPITRES[c].alt)) })).join('');
  // Le pied, petit et gris ; ses liens soulignés.
  const petit = (t) => `<p class="vv-pied" style="margin:0 0 4px;font-family:${P};font-size:13px;line-height:19px;color:${V.gris}">${t}</p>`;
  const lienDoux = (url, mot) => `<a href="${echapperHtml(url)}" style="color:${V.gris};text-decoration:underline">${echapperHtml(mot)}</a>`;
  const blocsPied = [];
  const bouts = [];
  if (pied && pied.texte) bouts.push(echapperHtml(pied.texte));
  if (pied && lienPied) bouts.push(lienDoux(lienPied, majuscule(pied.motLien || 'lien')));
  if (facultatif) bouts.push(lienDoux(LIEN_GERER, tm(lang, 'g.gerer')));
  if (bouts.length) blocsPied.push(petit(bouts.join(' · ')));
  if (signature) { const [avant] = signature.split(' · vrm.center'); blocsPied.push(petit(`${echapperHtml(avant)} · ${lienDoux(SITE, 'vrm.center')}`)); }
  if (mentions.length) blocsPied.push(petit(mentions.map(echapperHtml).join('<br>')));
  const html = enveloppeVerre({ lang, titreDoc: echapperHtml(titre), apercuHtml: echapperHtml(apercu), hautHtml: haut, corpsHtml: corps, piedHtml: blocsPied.join('') });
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
