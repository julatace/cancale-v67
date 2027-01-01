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
//      « Gérer mes e-mails » (Paramètres → Notifications) pour un e-mail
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

// (18 déc., lot kit-mails — Julien : « Voici les nouveaux mails… pour ceux que je ne t'ai pas envoyés, tu refais
// exactement le même design ») LA FORME DU KIT (api/_lib/mail-verre.js), dans l'ORDRE du kit : « VRM.center » (ou le
// nom de la boutique), le titre, UNE phrase, le code s'il y en a, les rangées (libellé · valeur), le total sur sa plaque,
// le geste à faire, le reste du texte, la ligne « PDF joint » (seulement si `pdf` est donné : l'appelant joint VRAIMENT
// la pièce), LE bouton, les notes en petit gris, puis le pied sous un filet (« VRM.center », gérer / ne plus recevoir,
// mentions). Le texte brut suit le même ordre. Le PRÉENTÊTE est celui du kit, par famille (`famille` : compte, securite,
// achat, facture) — jamais un code, jamais un chiffre de l'e-mail.
// `surtitre`, `visuel`, `chapitres`, `titreEcran` sont encore acceptés (les appelants les passent) ; le kit n'a ni
// sur-titre ni badge : ils ne rendent rien, sauf `titreEcran` (une phrase avant les rangées, dans le texte brut et le HTML).
// marque : { nom, via? } — la facture d'un VENDEUR : son nom en tête ; le pied dit « Nom · Envoyé via VRM.center »
//          seulement si `via` (l'envoi part par VRM) — le kit, 18 déc. (remplace « rien de VRM » du 11 nov.).
// pdf     : (facultatif) le texte de la ligne « PDF joint · Facture F-… » — jamais sans la vraie pièce jointe.
// code    : (facultatif) un code à saisir (sur sa plaque) ; jamais dans le préentête.
import { VERRE, teteVerre, phraseVerre, paraVerre, noteVerre, boutonVerre, ecranVerre, aFaireVerre, codeVerre, pdfVerre, listeVerre, piedVerre, enveloppeVerre } from './mail-verre.js';
import { tg as tm, langueMail } from './mail-textes-gabarit.js';   // (24 déc.) ses neuf phrases seules : plus tous les e-mails dans l'app (écran Argent)

export const SITE = 'https://vrm.center';
// Paramètres → Notifications (là où vivent le bilan du mois et les e-mails de l'essai).
export const LIEN_GERER = `${SITE}/?tab=settings&section=notifications`;

export const echapperHtml = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Une URL ne se pose dans un lien que si elle est https (jamais `javascript:`, jamais http).
export const urlSure = (u) => (/^https:\/\/[^\s"'<>]+$/i.test(String(u || '').trim()) ? String(u).trim() : '');
const majuscule = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
// (11 déc.) Typographie française dans le HTML seulement : « ? ! : ; » » jamais seuls en début de ligne.
export const insecables = (t) => String(t).replace(/ ([?!:;»])/g, '\u00A0$1').replace(/« /g, '«\u00A0');
const para = (t) => echapperHtml(insecables(t)).replace(/\r?\n/g, '<br>');

// La largeur de la colonne (le kit : 500 au plus) : la même pour la table fantôme d'Outlook.
export const LARGEUR = VERRE.largeur;
// Les familles du préentête (index.json du kit).
export const FAMILLES = ['compte', 'securite', 'achat', 'facture'];

// L'identité de l'éditeur pour le pied : lue dans `globalThis.VRM_EDITEUR` (public/legal/editeur.js).
// Seulement des champs REMPLIS ; rien de rempli ⇒ aucune ligne.
export function lignesEditeur(E = globalThis.VRM_EDITEUR) {
  if (!E || typeof E !== 'object') return [];
  const v = (k) => (typeof E[k] === 'string' && E[k].trim() ? E[k].trim() : '');
  const nom = v('nom');
  if (!nom) return [];
  return [[nom, v('forme')].filter(Boolean).join(' · '), v('adresse'), v('siret') ? `SIRET ${v('siret')}` : ''].filter(Boolean);
}

// titre, paras, liste, chiffres [[libellé, valeur, note?]], suite, bouton {mot,url}, apres, pied {texte, lien?, motLien?},
// facultatif (« Gérer mes e-mails »), marque {nom, via?}, langue, afaire, famille, pdf, code — voir plus haut.
export function gabaritMail({ titre, preentete = '', paras = [], liste = [], chiffres = [], suite = [], bouton = null, apres = '', pied = null, facultatif = false, marque = null, editeur, langue = 'fr', visuel = 'accueil', chapitres = [], titreEcran = '', surtitre = '', afaire = '', famille = '', pdf = '', code = '' } = {}) {
  void visuel; void chapitres; void surtitre; void preentete;
  const urlBouton = bouton ? urlSure(bouton.url) : '';
  const lienPied = pied ? urlSure(pied.lien) : '';
  const mentions = marque ? [] : lignesEditeur(editeur === undefined ? globalThis.VRM_EDITEUR : editeur);
  const lang = langueMail(langue);
  const fam = FAMILLES.includes(famille) ? famille : (marque ? 'facture' : 'compte');
  // Le préentête du kit (sa famille), jamais un code ni un montant.
  const apercu = tm(lang, `g.pre.${fam === 'facture' && !pdf ? 'achat' : fam}`);
  const signature = marque ? (marque.via ? `${marque.nom || ''} · ${tm(lang, 'g.via')}` : String(marque.nom || '')) : tm(lang, 'g.signature');
  const deuxPoints = lang === 'fr' ? ' :' : ':';
  const [tete1, ...reste1] = paras;
  const [lignesR, heros] = ecranAvecHeros(chiffres);

  // ── Le texte brut : le même contenu, dans le même ordre que le HTML ───────
  const lignes = [titre, '', ...(tete1 ? [tete1, ''] : [])];
  if (code) lignes.push(String(code), '');
  if (chiffres.length && titreEcran) lignes.push(titreEcran, '');
  if (lignesR.length) lignes.push(...lignesR.map(([l, v, n]) => `${l}${deuxPoints} ${v}${n ? ` (${n})` : ''}`));
  if (heros) lignes.push(`${heros[0]}${deuxPoints} ${heros[1]}${heros[2] ? ` (${heros[2]})` : ''}`);
  if (chiffres.length) lignes.push('');
  if (afaire) lignes.push(afaire, '');
  lignes.push(...reste1.flatMap((p) => [p, '']));
  if (liste.length) lignes.push(...liste.map((x) => `· ${x}`), '');
  lignes.push(...suite.flatMap((x) => [x, '']));
  if (pdf) lignes.push(pdf, '');
  if (bouton && urlBouton) lignes.push(`${bouton.mot}${deuxPoints} ${urlBouton}`, '');
  if (apres) lignes.push(apres, '');
  if (pied && pied.texte) lignes.push(pied.texte, '');
  const piedTxt = [];
  if (signature) piedTxt.push(signature);
  const morceaux = [];
  if (pied && lienPied) morceaux.push(`${majuscule(pied.motLien || tm(lang, 'g.lien'))}${deuxPoints} ${lienPied}`);
  if (facultatif) morceaux.push(`${tm(lang, 'g.gerer')}${deuxPoints} ${LIEN_GERER}`);
  if (morceaux.length) piedTxt.push(morceaux.join(' · '));
  if (mentions.length) piedTxt.push(mentions.join(' · '));
  if (piedTxt.length) lignes.push('—', ...piedTxt);
  const texte = lignes.join('\n').replace(/\n{3,}/g, '\n\n').trim();

  // ── Le HTML (api/_lib/mail-verre.js) ───────────────────────────────────────
  const E = (x) => echapperHtml(x);
  const titreHtml = marque ? E(titre).replace(/(\w)-(?=\w)/g, '$1‑') : E(titre);
  const corps = teteVerre({ titreHtml, marqueHtml: marque ? E(marque.nom || '') : '' })
    + (tete1 ? phraseVerre(para(tete1)) : '')
    + (code ? codeVerre({ codeHtml: E(code) }) : '')
    + (chiffres.length && titreEcran ? phraseVerre(E(titreEcran.replace(/\s*:\s*$/, '')), '22px 0 0') : '')
    + (chiffres.length ? ecranVerre(lignesR.map(([l, v, n]) => [E(l), E(v), n ? E(n) : '']), heros ? heros.map((x) => (x ? E(x) : '')) : null) : '')
    + (afaire ? aFaireVerre(para(afaire)) : '')
    + reste1.map((t) => paraVerre(para(t))).join('')
    + (liste.length ? listeVerre(liste.map(para)) : '')
    + suite.map((t) => paraVerre(para(t))).join('')
    + (pdf ? pdfVerre(E(pdf)) : '')
    + (bouton && urlBouton ? boutonVerre({ urlHtml: E(urlBouton), motHtml: E(bouton.mot) }) : '')
    + (apres ? noteVerre(para(apres)) : '')
    + (pied && pied.texte ? noteVerre(para(pied.texte), apres ? '9px 0 0' : '18px 0 0') : '');
  const liens = [];
  if (pied && lienPied) liens.push([E(lienPied), E(majuscule(pied.motLien || tm(lang, 'g.lien')))]);
  if (facultatif) liens.push([E(LIEN_GERER), E(tm(lang, 'g.gerer'))]);
  const piedHtml = piedVerre({ signatureHtml: E(signature), liens, mentionsHtml: mentions.map(E).join('<br>') });
  const html = enveloppeVerre({ lang, titreDoc: E(titre), apercuHtml: E(apercu), corpsHtml: corps, piedHtml });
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
