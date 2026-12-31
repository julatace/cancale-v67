// Audit : les photos du CDN de Vinted passent TOUTES par la règle
// (src/photosVinted.js + `PhotoVinted`), et la règle fait ce qu'elle dit.
// node scripts/audit-photos-vinted.cjs   [--mutation <nom>]   [--src <chemin d'un arbre>]
//
// Julien, 11 octobre : « je n'ai plus les photos de mes annonces, ni dans les
// bordereaux, ni dans les ventes ». Le CDN de Vinted (ou une protection locale)
// refuse l'affichage hors de son site ; la règle coupe le référent, demande les
// octets à l'extension, mesure la cause et la dit une fois.
//
// 1. LE GARDE-FOU DANS LE TEMPS (revue du 11 octobre, D7). Aucun audit ne
//    regardait les <img> : un `<img src={orderPhoto(o)}>` remis sur Achats ou Ma
//    journée n'aurait été vu par personne, et la photo serait repartie avec le
//    référent, sans secours, en image cassée. Ici : tout <img> JSX de src/ doit
//    être dans `PhotoVinted` (la règle) ou avoir une source qui ne PEUT PAS être
//    une photo Vinted — une liste FERMÉE, chaque entrée avec sa raison. Une
//    source inconnue est ROUGE par défaut.
// 2. LA RÈGLE EXÉCUTÉE (src/photosVinted.js chargé dans un `vm`, horloge,
//    réseau et extension simulés). Elle juge ce que la règle REND, jamais son
//    orthographe :
//    · un nom qui imite vinted.net ne passe pas, un SVG n'entre jamais en URL
//      objet (il s'exécuterait dans l'origine de l'app) ;
//    · UNE erreur réseau ne vaut pas « bloquée » : il en faut deux, espacées, sur
//      deux photos — une coupure passagère donne la même erreur que CORP ;
//    · un échec n'est pas figé : un témoin réessaie (20 s, puis ×2), l'événement
//      `online` relance tout, une photo remontée après une minute réessaie ;
//    · un DÉLAI de l'extension n'est pas un REFUS : la photo retourne en attente,
//      jamais « définitive », et la place reste prise jusqu'à la vraie réponse ;
//    · la phrase se juge sur ce qui est MONTÉ : une photo vue ailleurs dans la
//      session ne la fait pas taire ; une photo récupérée par l'extension à
//      l'écran, si (les autres sont des liens morts) ; « refusées dans VRM »
//      seulement si l'extension a récupéré des photos.
//    ── SECONDE REVUE DU 11 OCTOBRE (sept constats confirmés, cinq défauts distincts) ──
//    · une réponse SANS octets de l'extension n'est PAS définitive (le pont ne
//      dit pas pourquoi : lien mort, 503, coupure) : le témoin la redemande à
//      l'extension (une photo à l'écran), le remontage après son recul aussi,
//      et dès qu'une photo refusée revient, toutes les autres sont redemandées ;
//      la charge reste bornée (des liens vraiment morts ne sont pas redemandés
//      en boucle) ;
//    · plus aucun état n'est « définitif » (une photo n'est plus retirée d'une
//      liste sur un état que `online` ou le témoin défont) ;
//    · le bilan dit le RETOUR (réécrit peu après), et une session sans échec
//      propose UN bilan « sans échec » ;
//    · une erreur réseau puis une réponse sur la MÊME photo = le réseau est
//      revenu : tout réessaie, aucune cause « le serveur répond » ;
//    · hors ligne mesuré ⇒ cause « horsligne », jamais « pas su ».
// Un audit ne meurt pas, il rapporte (`essaie`) : sur le code d'avant
// (c02ffcf), les fonctions absentes sont des contrôles ROUGES, pas une pile.
require('./_source-app.cjs').brancher(); // (8 nov.) App.jsx découpé : sa lecture texte rend aussi src/ecrans/*.jsx
const fs = require('fs'), path = require('path'), vm = require('vm');
const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const R = opt('--src') ? path.resolve(opt('--src')) : path.join(__dirname, '..');
const MUTATION = opt('--mutation') || '';
let ko = 0;
const ok = (m) => console.log('✅ ' + m);
const nok = (m, d) => { ko++; console.log('❌ ' + m + (d ? '\n   ' + d : '')); };
const dit = (c, m, d) => (c ? ok(m) : nok(m, d));
const essaie = async (nom, f) => { try { await f(); } catch (e) { nok(nom + ' — le contrôle a pu s’exécuter', String(e && e.stack || e).split('\n').slice(0, 2).join(' | ').slice(0, 220)); } };

// ── Mutations : la règle RÉAFFAIBLIE doit faire passer des contrôles au rouge ──
// (« la fonction n'existait pas avant » n'est pas une preuve — §6.1).
const MUTER_MODULE = {
  // une seule erreur réseau suffit à dire « bloquée »
  'sonde-une': (s) => s.replace("if (r === 'erreur') {", "if (r === 'erreur') { r = 'bloquee'; } if (false) {"),
  // plus de témoin : un échec reste figé
  'sans-temoin': (s) => s.replace('function planifierTemoin() {', 'function planifierTemoin() { return;'),
  // un délai traité comme un refus
  'delai-refus': (s) => s.replace("if (r.issue === 'delai' || r.issue === 'absente') return { dataUrl: null, issue: 'delai' };", ''),
  // la phrase jugée sur la SESSION (une photo vue ailleurs la fait taire)
  'session': (s) => s.replace("if (!hl && okNatif > 0 && sonde !== 'bloquee')", "if (vus.okNatif.size > 0)"),
  // une photo récupérée par l'extension ne fait plus taire la phrase
  'secours-ignore': (s) => s.replace("if (okSecours > 0) return { parle: false, pourquoi: 'extension', ...compte };", ''),
  // « refusées dans VRM » sans que l'extension n'ait rien récupéré
  'cause-navigateur': (s) => s.replace("(vus.secoursOk.size > 0 ? 'navigateur' : 'injoignable')", "'navigateur'"),
  // l'ancienne règle d'adresse (un nom qui imite vinted.net passe)
  'regex': (s) => s.replace('/^https:\\/\\/(?:[a-z0-9-]+\\.)*vinted\\.net\\//i', '/^https:\\/\\/[\\w.-]*vinted\\.net\\//i'),
  // un SVG accepté en URL objet
  'svg': (s) => s.replace("if (/^image\\//.test(type) && !TYPES_IMAGE.test(type)) return null;", ''),
  // `online` ne relance rien
  'sans-online': (s) => s.replace("window.addEventListener('online',", "window.addEventListener('__jamais__',"),
  // une photo remontée après une minute ne réessaie pas
  'sans-remontage': (s) => s.replace("relancer(e, 'montage');", ''),
  // la cause n'est jamais remesurée sur l'écran qui échoue
  'sonde-figee': (s) => s.replace("  else if (sondeUrls.length && sondeUrls.every(", "  else if (false && sondeUrls.every("),
  // la remesure en changeant d'écran efface la phrase pendant 8 s (même cause)
  'scintille': (s) => s.replace("    if (r === 'erreur' && avant === 'bloquee') r = 'bloquee';\n    else if (r === 'erreur') {", "    if (r === 'erreur') {")
    .replace("  if (!avant) sonde = 'encours';", "  sonde = 'encours';"),
  // pendant la remesure, la cause d'avant reste même quand le premier essai la contredit
  'cause-perimee': (s) => s.replace("    else if (r === 'erreur') {\n      sonde = 'encours';", "    else if (r === 'erreur') {"),
  // le bilan part pendant la mesure
  'bilan-tot': (s) => s.replace("if (sondeEnCours || sonde === 'encours') { bilanTimerAt = maintenant() + 2000; bilanTimer = setTimeout(envoyerBilan, 2000); return; }", ''),
  // (22 oct.) le retour de l'extension n'est plus un signal quand le secours ne change pas (session)
  'ext-revenue': (s) => s.replace("  } else if (extRevenue && s === 'oui') rouvrirTout(true);\n", '  }\n'),
  // (22 oct., revue) le retour de l'extension rouvre tout SANS le recul
  'ext-revenue-sans-recul': (s) => s.replace("  } else if (extRevenue && s === 'oui') rouvrirTout(true);\n", "  } else if (extRevenue && s === 'oui') rouvrirTout();\n"),
  // ── seconde revue du 11 octobre ──
  // un refus de l'extension redevient DÉFINITIF (les listes retirent la photo)
  'refus-definitif': (s) => s.replace('export function estDefinitive(url) { void url; return false; }', "export function estDefinitive(url) { const e = entrees.get(url); return !!(e && e.etat === 'ko'); }"),
  // le témoin ne repasse que par le navigateur (que CORP refuse toujours)
  'temoin-navigateur': (s) => s.replace("for (const x of l2) { if (n >= MAX_EN_VOL) break; if (rouvrir(x)) n++; }", ''),
  // une photo refusée qui revient ne fait pas redemander les autres
  'retour-seul': (s) => s.replace('if (revenue) { vus.retours.add(k); rouvrirTout(true); planifierBilan(true); }', 'if (revenue) { vus.retours.add(k); planifierBilan(true); }'),
  // chaque retour redemande TOUS les refus, même ceux déjà redemandés dans la vague (charge)
  'retour-sans-borne': (s) => s.replace("    if (parRetour && e.etat === 'ko' && e.rouvertAt && t - e.rouvertAt < reculRefus(e.refusN)) continue;\n", ''),
  // le refus ne tombe qu'au retour du réseau (le remontage ne redemande jamais)
  // le statut du pont est ignoré (le lien mort redemandé comme les autres)
  'statut-ignore': (s) => s.replace("return { dataUrl: null, issue: 'refus', genre: genreRefus(r.statut) };", "return { dataUrl: null, issue: 'refus' };"),
  // les passagers ne passent plus devant au témoin
  'temoin-sans-genre': (s) => s.replace("((a.genre === 'passager' ? 0 : 1) - (b2.genre === 'passager' ? 0 : 1)) || ", ''),
  // le retour du réseau relève quand même un lien mort
  'mort-online': (s) => s.replace("  if (mortRecent(e)) return;   // le CDN", "  if (false) return;   // le CDN"),
  'refus-colle': (s) => s.replace("if (raison === 'online' || raison === 'reseau' || maintenant() - e.refusAt >= reculRefus(e.refusN)) e.refus = false;", "if (raison === 'online') e.refus = false;"),
  // le témoin redemande TOUTES les photos refusées à chaque passage (charge)
  'temoin-tout': (s) => s.replace("for (const x of l2) { if (n >= MAX_EN_VOL) break; if (rouvrir(x)) n++; }", 'for (const x of entrees.values()) if (x.refs > 0 && rouvrir(x)) n++;'),
  // le témoin ne redemande qu'UNE photo, dans l'ordre de la page (des liens morts en tête retardent tout)
  'temoin-une': (s) => s.replace("for (const x of l2) { if (n >= MAX_EN_VOL) break; if (rouvrir(x)) n++; }", "for (const x of [...entrees.values()].filter((y) => l2.includes(y))) { if (n >= 1) break; if (rouvrir(x)) n++; }"),
  // un retour ne fait pas réécrire le bilan
  'bilan-retour': (s) => s.replace("    reprise('retour');\n    // Le bilan rangé disait l'échec", "    reprise('retour'); if (false)\n    // Le bilan rangé disait l'échec"),
  // une session sans échec n'écrit jamais rien
  'bilan-sans-echec': (s) => s.replace("    if (bilanSansEchecFait || !vus.okNatif.size) return;", "    return;"),
  // une erreur puis une réponse : « le serveur répond » (le réseau revenu n'est pas reconnu)
  'reveil': (s) => s.replace("        if (r3 === 'reponse') {", "        if (false) {"),
  // hors ligne mesuré redevient « pas su »
  'horsligne-passu': (s) => s.replace("if (horsLigne()) return 'horsligne';", "if (horsLigne()) return 'passu';").replace("const hl = horsLigne() || sonde === 'horsligne';", 'const hl = false;'),
};
const MUTER_APP = {
  // un <img> brut remis sur une photo de vente
  'img-brut': (s) => s.replace('function PhotosBloquees() {', 'function __Regression({ o }) { return <img src={orderPhoto(o)} alt=""/>; }\nfunction PhotosBloquees() {'),
};
if (MUTATION && !MUTER_MODULE[MUTATION] && !MUTER_APP[MUTATION]) { console.log('mutation inconnue : ' + MUTATION + ' — ' + [...Object.keys(MUTER_MODULE), ...Object.keys(MUTER_APP)].join(', ')); process.exit(2); }

(async () => {
  // ══ 1. Tout <img> de src/ passe par la règle ══════════════════════════════
  await essaie('<img> de src/', async () => {
    let parser, traverse;
    try {
      parser = require(path.join(__dirname, '..', 'node_modules', '@babel', 'parser'));
      traverse = require(path.join(__dirname, '..', 'node_modules', '@babel', 'traverse')).default;
    } catch (e) { nok('l’analyseur Babel est disponible', e.message); return; }
    // La liste FERMÉE des <img> qui ne peuvent PAS montrer une photo Vinted.
    // Clé : « fonction englobante :: source » ; une source inconnue est rouge.
    const PERMIS = {
      // (31 déc., lancement) le tutoriel « Relier ma boîte » : capture d'écran d'une étape, servie par VRM lui-même.
      'Repere :: cap.src': 'capture du tutoriel « Relier ma boîte » : chemin local /tuto/captures/<fichier> fabriqué par captureEtape (src/tutoCaptures.js, liste fermée de fichiers du dépôt) ; jamais une photo Vinted ni une URL distante',
      // (15 déc., repub-main-photos) le choix de la retouche : ses rendus sont DESSINÉS dans la page (toile, cv.toDataURL).
      'ChoixRetouche :: aa.apres': 'avant/après de la retouche : data:image/jpeg dessinée par la toile de la page (cv.toDataURL) depuis la photo lue par lirePhotoGuide (octets, pas l’URL) ; aucune URL distante dans l’<img>',
      'ChoixRetouche :: aa.avant': 'avant/après de la retouche : data:image/jpeg dessinée par la toile de la page (cv.toDataURL) ; aucune URL distante dans l’<img>',
      'ChoixRetouche :: src': 'vignette d’une retouche : data:image/jpeg dessinée par la toile de la page (rendus[t.cle] = cv.toDataURL) ; aucune URL distante dans l’<img>',
      // (23 nov., intégration de partage-aidant) la page publique de l'aidant (sans compte, sans la coque ni l'extension) :
      'VueAidant :: it.photo': 'page de l’aidant (/a/…), hors de l’app : aucune coque PhotoVinted ni extension ; la photo vient de la projection serveur (api/_lib/aidant-lien.js) et part sans référent (referrerPolicy="no-referrer" posé) ; cassée ⇒ la case reste vide, le N° et l’emplacement restent écrits',
      // (intégration g1) sources nées des lots alertes-ebay, gros-lot, pas-en-ligne :
      // (intégration 11nov-g2) lot annonce-vinted :
      'CreerSurVinted :: u': 'photos de « Créer sur Vinted » : choisies par le vendeur et réduites dans la page en data:image/jpeg (photoReduite), ou les photos de SA fiche ; aucune photo Vinted lue par l’<img>',
      'LigneAlerte :: x.photo': 'photo d’une annonce eBay renvoyée par l’API Browse d’eBay (alertes d’achat, api/_lib/ebay-alertes.js) : image eBay, jamais Vinted, referrerPolicy posé',
      'BlocGrosLot :: a.photo': 'photo choisie par le vendeur, compressée en data:image/jpeg dans le navigateur (compresser) ; aucune URL distante',
      'Vignette :: src': 'Achetés pas en ligne : une photo VINTED passe par <Photo> (PhotoVinted) ; l’<img> ne reçoit que la photo d’un achat HORS plateforme, data:image lue dans sa ligne (lirePhotosHorsPasEnLigne)',
      'AchatsParEmail :: a.photo': 'photo LUE dans l’e-mail d’achat par photoProduit (api/_lib/achats-email.js) : CDN fermé par site (Leboncoin, i.ebayimg.com, images.vestiairecollective.com), une seule image sinon rien ; jamais une photo Vinted, no-referrer',
      'FeuilleVenteArrivee :: photo': 'URL filtrée par urlPhotoVc (feuille « Nouvelle vente », 9 déc.) : HTTPS vestiairecollective.com seulement, aucun identifiant dans l’URL, no-referrer ; ce n’est pas une photo Vinted',
      'PhotoOffreVc :: url': 'URL filtrée par urlPhotoVc : HTTPS images.vestiairecollective.com seulement, aucun identifiant dans l’URL ; ce n’est pas une photo Vinted',
      'ComptaPro :: ticketVu.src': 'ticket photographié puis compressé en data:image/jpeg dans choisirTicket, ou lu comme octets du ticket ; aucune URL d’annonce',
      'ComptaPro :: dPhoto': 'aperçu du fichier choisi, compressé en data:image/jpeg par le navigateur ; aucune URL distante',
      'PlaceurTamponFeuille :: img.url': 'page PDF rendue dans un canvas local puis toDataURL : aperçu du bordereau, aucune URL Vinted',
      'LogoTransporteur :: url': 'logosDuTransporteur : dictionnaire fermé des logos officiels des transporteurs, sans CDN Vinted, no-referrer et repli en cas d’erreur',
      'StudioPhoto :: ph.img': 'photo prise par le vendeur dans le studio, data:image/jpeg fabriquée par le canvas (jamais une adresse Vinted)',
      'StudioPhoto :: ph.detoure': 'la même photo détourée dans le navigateur, data:image/jpeg (18 déc. : posée sur SON fond ; avant : webp|png) — jamais une adresse Vinted',
      'Apercu :: src': 'aperçu du tuto du studio (src/StudioTuto.jsx) : un article DESSINÉ par le canvas, rendu sur SON fond (rendreSurFond → data:image/jpeg) — jamais une adresse Vinted (18 déc.)',
      'BrandIcon :: source': 'logos locaux : dictionnaire fermé /brands/{vinted,leboncoin,ebay}.svg',
      'PhotoVente :: secours': 'octets raster du secours serveur, convertis en data:image (type et taille vérifiés)',
      // (10 déc., train-10dec-b, lot nouveau-vendeur-parfait) la vitrine (src/Accueil.jsx) : deux fichiers du site lui-même.
      "Capture :: `/accueil/${nom}-${sombre ? 'sombre' : 'clair'}.webp`": 'captures de la vitrine servies par le site (public/accueil/*.webp, nom fermé) ; aucune photo Vinted',
      'Accueil :: "/vrm-icon-v7-96.png"': 'icône de VRM servie par le site (public/vrm-icon-v7-96.png) ; aucune photo Vinted',
      'PhotoVinted :: *': 'la règle elle-même (no-referrer, secours, pictogramme)',
      'PhotoVintedBase :: *': 'la règle elle-même : PhotoVinted (23 nov., photos-nettes) choisit la taille connue puis passe ici (no-referrer, secours, pictogramme)',
      'PhotoVc :: url': 'photo d’une annonce VESTIAIRE (1er nov., 5.296) : `url` n’est posée que pour https://*.vestiairecollective.com, sans identifiants — jamais une adresse Vinted ; repli « — » si elle ne charge pas',
      'Photo :: url': 'AnnoncesLeboncoin (catalogue, 22 oct., main) : `ad.images[0]` d’une annonce LEBONCOIN lue par l’extension (CDN de Leboncoin) — jamais une adresse Vinted ; https seulement, repli « — » si elle ne charge pas',
      'AbonnementRequis :: "/vrm-logo-96.png"': 'logo de l’app (fichier du site, logo officiel)',
      'PhotosPreuve :: p.src': '« Photo du colis » (9 déc.) : data:image JPEG prise par le vendeur, compressée par compresserPhotoCarton et relue de SA ligne colis_photo* (photoCartonDe ne rend qu’un data:image) ; aucune URL distante',
      'BoutonPhotoCarton :: apercu': 'photo du carton prise par le vendeur, compressée en data:image par compresserPhotoCarton (src/photoCarton.js) ; aucune URL distante',
      'AideInstallation :: "/vrm-icon-v7-192.png"': 'icône officielle de l’app (fichier du site) dans l’aide « Installer VRM », aucune URL distante',
      'SideBar :: "/vrm-logo-v7-96.png"': 'logo de l’app dans la barre latérale (fichier du site public/vrm-logo-v7-96.png), aucune URL distante',
      'DemarrageVRM :: "/vrm-icon-v7-192.png"': 'icône officielle locale au démarrage, aucune URL distante',
      // (5 nov.) deux <img> arrivés après la liste (24d409ad, 0d961728) :
      'PhotosEbayEditeur :: e.apercu': 'photo prise ou choisie sur l’appareil pour eBay (5 nov.) : `apercu` = URL.createObjectURL(fichier) posée au choix du fichier (blob: local), jamais une adresse Vinted',
      'LigneFamilleNotif :: "/vrm-icon-v7-192.png"': 'icône de l’app (fichier du site) dans l’aperçu d’une notification, Paramètres → Notifications',
      'PorteConfidentialite :: "/vrm-icon-v7-192.png"': 'icône de l’app v4 (fichier du site)',
      'AbonnementRequis :: "/vrm-logo-v4-192.png"': 'logo de l’app v4 (fichier du site, logo officiel)',
      'Accueil :: "/vrm-logo-v4-192.png"': 'logo de l’app v4 (fichier du site, logo officiel)',
      'Accueil :: "/vrm-logo-v4-96.png"': 'logo de l’app v4 (fichier du site, logo officiel), page d’accueil du 8 nov.',
      'Capture :: `/accueil/${nom}-clair.webp`': 'capture de l’app en MODE EXEMPLE (public/accueil/, scripts/accueil-captures.cjs), fichier du site — jamais une photo Vinted',
      'CarteJourEcran :: "/vrm-logo-v4-96.png"': 'logo de l’app v4 (fichier du site, logo officiel)',
      'Plateau :: "/vrm-logo-v4-192.png"': 'logo de l’app v4 (fichier du site, logo officiel)',
      'TeteEquipe :: "/vrm-logo-v4-192.png"': 'logo de l’app v4 (fichier du site, logo officiel)',
      'VrmLogo :: "/vrm-logo-v4-192.png"': 'logo de l’app v4 (fichier du site, logo officiel)',
      'AuthScreen :: "/vrm-logo-v4-192.png"': 'logo de l’app v4 sur l’écran de connexion (fichier du site)',
      'LigneFamilleNotif :: "/vrm-icon-v7-192.png"': 'icône de l’app (fichier du site) dans l’aperçu d’une notification, Paramètres → Notifications',
      'PorteConfidentialite :: "/vrm-icon-v7-192.png"': 'icône de l’app v4 (fichier du site)',
      'AbonnementRequis :: "/vrm-logo-v7-192.png"': 'logo de l’app v4 (fichier du site, logo officiel)',
      'Accueil :: "/vrm-logo-v7-96.png"': 'logo de l’app v5 (fichier du site, logo officiel), page d’accueil',
      'Accueil :: "/vrm-logo-v7-192.png"': 'logo de l’app v4 (fichier du site, logo officiel)',
      'CarteJourEcran :: "/vrm-logo-v7-96.png"': 'logo de l’app v4 (fichier du site, logo officiel)',
      'Plateau :: "/vrm-logo-v7-192.png"': 'logo de l’app v4 (fichier du site, logo officiel)',
      'TeteEquipe :: "/vrm-logo-v7-192.png"': 'logo de l’app v4 (fichier du site, logo officiel)',
      'VrmLogo :: "/vrm-logo-v7-192.png"': 'logo de l’app v4 (fichier du site, logo officiel)',
      'AuthScreen :: "/vrm-logo-v7-192.png"': 'logo de l’app v4 sur l’écran de connexion (fichier du site)',
      'Accueil :: "/vrm-logo-96.png"': 'logo de l’app (fichier du site, logo officiel)',
      'CarteJourEcran :: "/vrm-logo-96.png"': 'logo de l’app (fichier du site, logo officiel)',
      'Plateau :: "/vrm-logo-192.png"': 'logo de l’app (fichier du site, logo officiel)',
      'TeteEquipe :: "/vrm-logo-96.png"': 'logo de l’app (fichier du site, logo officiel)',
      'VrmLogo :: "/vrm-logo-192.png"': 'logo de l’app (fichier du site, logo officiel)',
      'VrmLogo :: "/vrm-logo-v7-192.png"': 'logo de l’app (fichier du site)',
      'EbayFavoris :: a.photo': 'photo d’un article qu’il suit sur eBay (Mes favoris eBay, lot ebay-complet-lecture) : https://i.ebayimg.com seulement (filtrée par le serveur, photoAchat dans favorisEbay), referrerPolicy posé',
      'EbayAchats :: a.photo': 'photo de l’annonce eBay achetée : https://i.ebayimg.com seulement (filtrée par le serveur, photoAchat)',
      'EbayOffres :: photo': 'photo de l’annonce eBay d’une offre reçue (repère lu par n° d’annonce, ebay-finitions2) : rendue seulement si elle vient de https://i.ebayimg.com (testé juste avant), referrerPolicy posé — jamais une photo Vinted',
      'Resultat :: x.photo': 'photo d’une annonce eBay trouvée par la recherche : https://i.ebayimg.com seulement (filtrée par le serveur, photoSure dans api/_lib/ebay-recherche.js)',
      'QrColis :: url': 'QR de retrait (adresse du transporteur, extraite de l’email)',
      'QrGarde :: src': 'QR de retrait gardé hors ligne (1er déc., lot retraits-hors-ligne) : image data: de la photo chiffrée de Ma journée, ou /hl-qr (réserve du service worker, même origine) — jamais une photo Vinted',
      'QrHorsLigne :: src': 'QR de retrait de Ma journée hors ligne : data:image gardé sur l’appareil, ou /hl-qr?u=… servi par la réserve du service worker (src/journeeHorsLigne.js)',
      'LocalPhoto :: cur.img': 'photo de SA pièce, prise sur l’appareil (data:)',
      'AchatsHorsPlateforme :: photoForm': 'photo d’un achat hors plateforme, prise sur l’appareil (data:image, filtrée à la lecture)',
      'AchatsHorsPlateforme :: src': 'photo d’un achat hors plateforme relue de SA ligne (data:image seulement, filtrée à la lecture)',
      'Comptabilite :: qrVivant(t)': 'QR de retrait (transporteur)',
      'Comptabilite :: c.qr': 'QR de retrait de la feuille « Codes » de la sélection d’Achats (1er déc.) : `qrVivant(tk)` du colis coché — data:image du QR lu ou l’adresse de QR du transporteur, jamais une photo d’annonce',
      'ModeRelais :: c.qr': 'QR de retrait au comptoir (11 nov.) : `qrImage` (data:image du QR lu, ou l’adresse de QR du transporteur), en hors ligne data:image seulement — jamais une photo d’annonce',
      // (8 nov.) trois <img> arrivés après la liste, lus un à un (aucun n'affiche une photo Vinted) :
      'EnGrandHorsLigne :: src': 'QR de retrait « En grand » hors ligne (6 nov.) : `r.qr` en data:image gardé sur l’appareil, sinon adresseQrLocale → /hl-qr?u=… servi par la réserve du service worker (src/journeeHorsLigne.js) — la même source que QrHorsLigne',
      'ReglagesStream :: STREAM_PHOTO_EXEMPLE': 'dessin d’exemple du mode stream : constante data:image/svg+xml écrite dans Reglages.jsx, aucune URL distante',
      'PreparationPhotos :: ap': 'l’image PRODUITE par la préparation de « Republier à la main » (1er déc.) : URL.createObjectURL(blob) du JPEG réglé, marqué et relu dans la page (blob: local), jamais une adresse Vinted',
      'RecherchePhoto :: apercu': 'aperçu de SA photo choisie sur l’appareil : URL.createObjectURL(fichier) (blob: local, jamais envoyée), jamais une adresse Vinted',
      'Comptabilite :: qi': 'QR de retrait (transporteur)',
      'QrRetraitImage :: local || src': 'QR de retrait (12 nov.) : la copie locale (data:image gardée après une lecture) ou `qrImage` (data:image du QR lu, ou l’adresse de QR du transporteur) — jamais une photo d’annonce',
      'Comptabilite :: qrView.img': 'QR de retrait (transporteur)',
      // (14 nov., lots 119 et 128) deux <img> lus un à un (aucun n'affiche une photo Vinted lue par l'<img>) :
      'QrOrdinateur :: qrDe(lien)': 'QR de connexion par l’iPhone : data:image dessinée dans la page par qrcode-generator (src/ConnexionQr.jsx), aucune adresse distante',
      'ApercuAnnonce :: u': 'aperçu avant « Créer sur Vinted » : les MÊMES photos que la feuille (CreerSurVinted :: u) — data:image réduites dans la page ou celles de SA fiche, filtrées par apercuAnnonce (data:, blob:, https:)',
      'SettingsScreen :: customLogo': 'logo choisi sur l’appareil (data:)',
      'DoubleVerification :: cours.qr': 'QR de la double vérification : data:image/svg+xml rendu par GoTrue (qrEnSrc refuse toute autre forme)',
      'AbonnementRequis :: "/vrm-logo-v7-96.png"': 'logo de l’app',
      'TeteEquipe :: "/vrm-logo-v7-96.png"': 'logo de l’app (écran des colis de l’équipe, mode équipe)',
      'FicheFacturation :: cfg.logo': 'logo de la facture Pro, choisi sur l’appareil et réduit (data:image png/jpeg, src/FacturePro.jsx)',
      'ApercuFacture :: c.logo': 'logo de la facture Pro dans l’aperçu (data:image png/jpeg de l’instantané, filtré par contenuFacture)',
      'AppCoeur :: logoSrc': 'logo de l’app ou logo choisi (data:)',
      'Fenetre :: "/vrm-logo-v7-96.png"': 'logo de l’app (page d’accueil)',
      'Film :: "/vrm-logo-v7-192.png"': 'logo de l’app (film de la page d’accueil)',
      'Accueil :: "/vrm-logo-v7-96.png"': 'logo de l’app (page d’accueil)',
      'Plateau :: "/vrm-logo-v7-192.png"': 'logo de l’app (scène du film d’accueil, src/AccueilFilm.jsx)',
      'CarteJourEcran :: "/vrm-logo-v7-96.png"': 'logo de l’app (carte « Ma journée » de l’accueil, src/accueil-carte.jsx)',
      // (16 nov., parcours-vert) cinq <img> arrivés après la liste (14–15 nov.), lus un à un ; deux autres (FilsTous,
      // RangeeJ) affichaient une photo d'annonce Vinted en <img> nu : passés par PhotoVinted, pas ajoutés ici.
      'AuthScreen :: "/accueil/journee-clair.webp"': 'capture de l’app en MODE EXEMPLE (public/accueil/, scripts/accueil-captures.cjs) sur l’écran de connexion, fichier du site — jamais une photo Vinted',
      'PhotoStockHl :: a': 'adressePhotoHl (src/stockHorsLigne.js) : /hl-photo?u=… de l’origine de l’app seulement, servi par le service worker (public/sw.js, fetch no-referrer, credentials omit) ; adresse hors liste ⇒ null, repli pictogramme',
      'PhotosPaire :: p.detoure || p.img': 'photos du STUDIO de la paire (studio_photos_{N°}, src/studioPhoto.js) : la même source que StudioPhoto :: ph.img / ph.detoure — data:image fabriquée par le canvas, jamais une adresse Vinted',
      'EtapePhotos :: p.detoure || p.img': 'photos du STUDIO sous CE N° (coque.lireStudio → studio_photos_{N°}) : la même source que StudioPhoto — data:image du canvas, jamais une adresse Vinted',
      'StudioPhoto :: ph.ameliore': 'photo AMÉLIORÉE du studio (src/ameliorerPhoto.js : canvas.toDataURL) rangée à côté de l’original — data:image, jamais une adresse Vinted (26 nov., photos en un geste)',
      // (2 déc., main-vert) deux <img> de src/LienAide.jsx (#1624) lus un à un ; le troisième (la photo de l'article) passe
      // désormais par PhotoVinted (prop `Photo`) :
      'ReglageLienAide :: qrSrc': 'QR du lien de l’aide : data:image dessinée dans la page par qrcode-generator (qrDuLien, chargé à la demande), aucune adresse distante — jamais une photo Vinted',
      'ContenuAide :: r.qr': 'QR de retrait de la page de l’aide : le QR https du transporteur gardé par Ma journée hors ligne, filtré par projectionLienAide (`qr`) — la même source que QrColis :: url, jamais une photo d’annonce',
      'RechercheCouleur :: e.src': '<img> rendu SEULEMENT si e.src est une data:image (test /^data:image\// juste avant) ; toute autre adresse passe par Photo (PhotoVinted)',
    };
    const fichiers = fs.readdirSync(path.join(R, 'src')).filter((f) => /\.jsx?$/.test(f));
    const trouves = [], inconnus = [];
    let nPhotoVinted = 0;
    for (const f of fichiers) {
      let src = fs.readFileSync(path.join(R, 'src', f), 'utf8');
      if (f === 'App.jsx' && MUTER_APP[MUTATION]) src = MUTER_APP[MUTATION](src);
      let ast;
      try { ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx'] }); }
      catch (e) { nok(`src/${f} se lit`, e.message); continue; }
      traverse(ast, {
        JSXOpeningElement(p) {
          const n = p.node.name;
          if (n.type !== 'JSXIdentifier') return;
          if (n.name === 'PhotoVinted') { nPhotoVinted++; return; }
          if (n.name !== 'img') return;
          // La fonction de PLUS HAUT niveau qui l'englobe (le composant).
          let fn = null;
          for (let q = p; q; q = q.parentPath) {
            if (q.isFunctionDeclaration() && q.node.id) fn = q.node.id.name;
            else if ((q.isArrowFunctionExpression() || q.isFunctionExpression()) && q.parentPath && q.parentPath.isVariableDeclarator() && q.parentPath.node.id.type === 'Identifier') fn = q.parentPath.node.id.name;
          }
          const attr = p.node.attributes.find((a) => a.type === 'JSXAttribute' && a.name && a.name.name === 'src');
          let source = '(sans src)';
          if (attr && attr.value) {
            if (attr.value.type === 'StringLiteral') source = JSON.stringify(attr.value.value);
            else if (attr.value.type === 'JSXExpressionContainer') source = src.slice(attr.value.expression.start, attr.value.expression.end);
          }
          const ligne = p.node.loc.start.line;
          const cle = `${fn || '?'} :: ${source}`;
          trouves.push(cle);
          if (PERMIS[`${fn} :: *`] || PERMIS[cle]) return;
          inconnus.push(`src/${f}:${ligne} <img src={${source}}> dans ${fn || '?'}`);
        },
      });
    }
    if (process.env.VOIR) console.log('   ' + [...new Set(trouves)].join('\n   '));
    dit(nPhotoVinted >= 40, `la règle est utilisée : ${nPhotoVinted} <PhotoVinted> dans src/`, `${nPhotoVinted} seulement`);
    dit(inconnus.length === 0,
      `tout <img> de src/ passe par PhotoVinted, ou a une source qui ne peut pas être une photo Vinted (${trouves.length} vus, liste fermée)`,
      `${inconnus.length} <img> à une source inconnue — une photo Vinted y partirait avec le référent, sans secours, en image cassée. Passe-la par <PhotoVinted>, ou ajoute la source à PERMIS AVEC SA RAISON :\n   ` + inconnus.join('\n   '));
  });

  // ══ 2. La règle exécutée ════════════════════════════════════════════════
  const cheminModule = path.join(R, 'src', 'photosVinted.js');
  let sourceModule = '';
  try { sourceModule = fs.readFileSync(cheminModule, 'utf8'); } catch (e) { nok('src/photosVinted.js existe', e.message); }
  if (MUTER_MODULE[MUTATION]) {
    const avant = sourceModule; sourceModule = MUTER_MODULE[MUTATION](sourceModule);
    if (avant === sourceModule) { console.log('⚠️ la mutation « ' + MUTATION + ' » ne s’applique pas (le code a changé ?) — rien n’est prouvé'); process.exit(2); }
  }
  // Un monde neuf par cas : horloge pilotée, fetch / extension / image simulés.
  const monde = (cfg = {}) => {
    let t = 1_000_000_000_000;
    const minuteries = [];
    let idSuivant = 1;
    const setTimeout_ = (f, ms) => { const id = idSuivant++; minuteries.push({ id, at: t + Math.max(0, ms | 0), f }); return id; };
    const clearTimeout_ = (id) => { const i = minuteries.findIndex((m) => m.id === id); if (i >= 0) minuteries.splice(i, 1); };
    const ecouteursFenetre = {}, ecouteursDoc = {};
    const sondes = [];
    const ctx = {
      console, Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(t); } static now() { return t; } },
      Math, JSON, Promise, Map, Set, WeakMap, Uint8Array, Object, Array, String, Number, Boolean, RegExp, Error, TypeError,
      setTimeout: setTimeout_, clearTimeout: clearTimeout_,
      atob: (b) => Buffer.from(b, 'base64').toString('binary'),
      Blob: class { constructor(parts, o) { this.size = parts.reduce((n, p) => n + (p.length || 0), 0); this.type = (o && o.type) || ''; } },
      URL: Object.assign(function (u) { return new URL(u); }, { createObjectURL: () => 'blob:x' + (idSuivant++), revokeObjectURL: () => {} }),
      AbortController: class { constructor() { this.signal = {}; } abort() {} },
      navigator: { onLine: cfg.horsLigne ? false : true },
      fetch: async (u, o) => { sondes.push(u); const r = cfg.sonde ? cfg.sonde(u, sondes.length) : 'erreur'; if (r === 'reponse') return { ok: false, status: 0, type: 'opaque' }; const e = new TypeError('Failed to fetch'); throw e; },
      window: { addEventListener: (n, f) => { (ecouteursFenetre[n] = ecouteursFenetre[n] || []).push(f); } },
      document: { hidden: false, addEventListener: (n, f) => { (ecouteursDoc[n] = ecouteursDoc[n] || []).push(f); } },
    };
    ctx.globalThis = ctx;
    // Le module en script : `export` retiré, ses noms exposés.
    const noms = [];
    const code = sourceModule
      .replace(/^export (const|function|async function|let) ([A-Za-z_$][\w$]*)/gm, (m, k, n) => { noms.push(n); return `${k} ${n}`; })
      + `\n;globalThis.__m = { ${noms.join(', ')} };`;
    vm.createContext(ctx);
    vm.runInContext(code, ctx, { filename: 'photosVinted.js' });
    const m = ctx.__m;
    const vider = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); };
    // Avance l'horloge en déclenchant les minuteries échues, dans l'ordre.
    const avancer = async (ms) => {
      const fin = t + ms;
      for (;;) {
        await vider();
        minuteries.sort((a, b) => a.at - b.at);
        const p = minuteries[0];
        if (!p || p.at > fin) break;
        minuteries.shift(); t = p.at; p.f();
      }
      t = fin; await vider();
    };
    const emettre = (n) => (ecouteursFenetre[n] || []).forEach((f) => f());
    return { m, ctx, avancer, vider, sondes, emettre };
  };
  const U = (k) => `https://images1.vinted.net/t/${String(k).padStart(8, '0')}abc/f800/176000${k}.jpeg?s=sig${k}`;
  // Monte n photos (à l'écran, visibles), et les fait échouer dans le navigateur.
  const monterEchouer = (m, urls) => urls.forEach((u) => { m.monter(u, () => {}); m.voir(u, {}, true); m.echecNatif(u); });

  await essaie('règle d’adresse', async () => {
    const { m } = monde();
    const oui = ['https://images1.vinted.net/t/a/f800/1.jpeg?s=1', 'https://vinted.net/x.jpg', 'https://a-b.c.vinted.net/x'];
    const non = ['https://evilvinted.net/x.svg', 'https://images1.vinted.net.evil.com/x', 'http://images1.vinted.net/x', 'https://images1.vinted.net@evil.com/x', 'javascript:alert(1)'];
    const malPasses = non.filter((u) => m.estPhotoVinted(u)), malRefuses = oui.filter((u) => !m.estPhotoVinted(u));
    dit(!malPasses.length && !malRefuses.length, 'seul le CDN de Vinted passe la règle (un nom qui IMITE vinted.net, non)', `passent à tort : ${malPasses.join(' ')} · refusées à tort : ${malRefuses.join(' ')}`);
  });

  await essaie('octets de l’extension', async () => {
    const { m } = monde();
    const b64 = Buffer.from('\x89PNG....').toString('base64');
    const typeDe = (d) => { const b = m.blobDeDataUrl(d); return b ? b.type : null; };
    const attendus = [
      ['data:image/jpeg;base64,' + b64, 'image/jpeg'], ['data:image/png;base64,' + b64, 'image/png'], ['data:image/webp;base64,' + b64, 'image/webp'],
      ['data:image/gif;base64,' + b64, 'image/gif'], ['data:image/avif;base64,' + b64, 'image/avif'],
      ['data:application/octet-stream;base64,' + b64, 'image/jpeg'], ['data:;base64,' + b64, 'image/jpeg'],
      ['data:image/svg+xml;base64,' + Buffer.from('<svg onload="alert(1)"/>').toString('base64'), null],
      ['data:image/svg+xml,%3Csvg%2F%3E', null], ['data:text/html;base64,', null], ['pas une data url', null],
    ];
    const faux = attendus.filter(([d, t]) => typeDe(d) !== t).map(([d, t]) => `${d.slice(0, 32)}… → ${typeDe(d)} (attendu ${t})`);
    dit(!faux.length, 'les octets rendus par l’extension : une image connue, jamais un SVG (il s’exécuterait dans l’origine de l’app)', faux.join(' · '));
  });

  await essaie('sonde', async () => {
    // Deux erreurs réseau espacées sur deux photos ⇒ « bloquee ».
    let w = monde({ sonde: () => 'erreur' });
    w.m.configurer({ secours: () => 'non' });
    monterEchouer(w.m, [U(1), U(2), U(3)]);
    await w.avancer(10);
    const apres1 = w.m._etatInterne().sonde, n1 = w.sondes.length;
    await w.avancer(w.m.SONDE_ECART_MS + 50);
    const fin = w.m._etatInterne().sonde;
    dit(apres1 === 'encours' && n1 === 1, 'UNE erreur réseau ne conclut rien (la sonde attend la seconde)', `après la 1re : ${apres1} (${n1} sonde)`);
    dit(fin === 'bloquee' && w.sondes.length === 2 && w.sondes[0] !== w.sondes[1], 'deux erreurs réseau, espacées, sur DEUX photos ⇒ « bloquee »', `${fin} · ${w.sondes.length} sonde(s) · ${w.sondes[0] === w.sondes[1] ? 'même photo' : 'deux photos'}`);
    // Une erreur, puis une photo qui avait échoué PASSE avant la seconde ⇒ jamais « bloquee ».
    w = monde({ sonde: () => 'erreur' });
    w.m.configurer({ secours: () => 'non' });
    monterEchouer(w.m, [U(1), U(2), U(3)]);
    await w.avancer(10);
    w.m.chargeNatif(U(2));
    await w.avancer(w.m.SONDE_ECART_MS + 50);
    dit(w.m._etatInterne().sonde !== 'bloquee', 'une erreur réseau puis une photo qui passe : un hoquet, jamais « bloquee »', String(w.m._etatInterne().sonde));
    // S5 : la cause mesurée sur des photos qui ne sont PLUS à l'écran est remesurée.
    w = monde({ sonde: (u) => (/0000001|0000002|0000003/.test(u) ? 'reponse' : 'erreur') });
    w.m.configurer({ secours: () => 'non' });
    const offs = [U(1), U(2), U(3)].map((u) => { const off = w.m.monter(u, () => {}); w.m.echecNatif(u); return off; });
    await w.avancer(10);
    const avantChangement = w.m._etatInterne().sonde;
    offs.forEach((f) => f());                       // on quitte l'écran (Ventes)
    monterEchouer(w.m, [U(4), U(5), U(6)]);          // l'écran suivant (Annonces) échoue autrement
    await w.avancer(w.m.SONDE_ECART_MS + 100);
    dit(avantChangement === 'reponse' && w.m._etatInterne().sonde === 'bloquee', 'la cause mesurée sur un écran quitté est remesurée sur celui qui échoue (un lien mort sur Ventes ne dit pas la cause d’Annonces)', `${avantChangement} → ${w.m._etatInterne().sonde}`);
    // (30 nov., photos-phrase) À l'arrivée sur Aujourd'hui, plus aucune photo de l'écran quitté n'est montée (ou trop
    // peu) : la décision de la SESSION parle (3 mortes vues), celle des photos montées non — la phrase d'Aujourd'hui se
    // décide sur la première. Et une photo montée qui s'AFFICHE ici fait taire les deux (« liens »).
    w = monde({ sonde: () => 'erreur' });
    w.m.configurer({ secours: () => 'non' });
    const offS = [U(1), U(2), U(3)].map((u) => { const off = w.m.monter(u, () => {}); w.m.voir(u, {}, true); w.m.echecNatif(u); return off; });
    await w.avancer(w.m.SONDE_ECART_MS + 100);
    offS.forEach((f) => f());
    const dIciVide = w.m.decision(), dSession = w.m.decision({ session: true });
    dit(!dIciVide.parle && dIciVide.pourquoi === 'isolees' && dSession.parle && dSession.cause === 'injoignable',
      'arrivée sans photo montée : la SESSION a mesuré 3 mortes ⇒ elle parle (la décision sur les seules photos montées se taisait)',
      `ici ${dIciVide.parle ? dIciVide.cause : dIciVide.pourquoi} · session ${dSession.parle ? dSession.cause : dSession.pourquoi}`);
    // Changer d'écran : la cause se REMESURE, mais la phrase ne scintille pas.
    // Vu au banc (scénario U) : avec « en cours » posé d'office, elle disparaissait
    // 8 s à chaque écran, puis revenait identique.
    w = monde({ sonde: () => 'erreur' });
    w.m.configurer({ secours: () => 'non' });
    const offV = [U(1), U(2), U(3)].map((u) => { const off = w.m.monter(u, () => {}); w.m.voir(u, {}, true); w.m.echecNatif(u); return off; });
    await w.avancer(w.m.SONDE_ECART_MS + 100);
    const dVentes = w.m.decision();
    offV.forEach((f) => f());
    monterEchouer(w.m, [U(4), U(5), U(6)]);
    await w.avancer(10);
    const dJuste = w.m.decision();
    await w.avancer(w.m.SONDE_ECART_MS + 100);
    const dApres = w.m.decision();
    dit(dVentes.parle && dJuste.parle && dApres.parle && dJuste.cause === dVentes.cause && w.sondes.length === 3,
      'changer d’écran : la cause est remesurée (une 3e sonde), et une erreur de plus après « deux échecs réseau » la confirme sans faire disparaître la phrase',
      `Ventes ${dVentes.parle ? dVentes.cause : dVentes.pourquoi} · juste après ${dJuste.parle ? dJuste.cause : dJuste.pourquoi} · 8 s après ${dApres.parle ? dApres.cause : dApres.pourquoi} · ${w.sondes.length} sonde(s)`);
    // L'autre sens : la cause d'avant CONTREDITE (le serveur répondait, il ne
    // répond plus) n'est pas affichée pendant qu'on remesure.
    w = monde({ sonde: (u) => (/0000001|0000002|0000003/.test(u) ? 'reponse' : 'erreur') });
    w.m.configurer({ secours: () => 'non' });
    const offR = [U(1), U(2), U(3)].map((u) => { const off = w.m.monter(u, () => {}); w.m.voir(u, {}, true); w.m.echecNatif(u); return off; });
    await w.avancer(10);
    const dR = w.m.decision();
    offR.forEach((f) => f());
    monterEchouer(w.m, [U(4), U(5), U(6)]);
    await w.avancer(10);
    const dPendant = w.m.decision();
    dit(dR.parle && dR.cause === 'reponse' && !dPendant.parle && dPendant.pourquoi === 'mesure',
      'la cause d’avant CONTREDITE par la nouvelle mesure (« le serveur répond » → erreur réseau) ne reste pas affichée pendant qu’on remesure',
      `avant ${dR.parle ? dR.cause : dR.pourquoi} · pendant ${dPendant.parle ? dPendant.cause : dPendant.pourquoi}`);
    // ⚠️ Seconde revue : une erreur, puis une réponse SUR LA MÊME PHOTO ⇒ le
    // réseau est revenu (PWA qui se réveille). On ne conclut PAS « le serveur
    // répond » (la phrase l'affirmait 12 s) : tout réessaie tout de suite.
    w = monde({ sonde: (u, n) => (n === 1 ? 'erreur' : 'reponse') });
    w.m.configurer({ secours: () => 'non' });
    monterEchouer(w.m, [U(1), U(2), U(3)]);
    await w.avancer(10);
    const dPendantReveil = w.m.decision();
    await w.avancer(w.m.SONDE_ECART_MS + 50);
    const etatsReveil = [U(1), U(2), U(3)].map((u) => w.m.etat(u));
    const dReveil = w.m.decision();
    dit(w.m._etatInterne().sonde !== 'reponse' && etatsReveil.every((e) => e === 'natif') && !dReveil.parle && !dPendantReveil.parle,
      'une erreur réseau, puis une réponse sur la même photo : le réseau est revenu ⇒ tout réessaie tout de suite, et aucune phrase « le serveur répond »',
      `sonde ${w.m._etatInterne().sonde} · états ${etatsReveil.join(',')} · phrase ${dReveil.parle ? dReveil.cause : dReveil.pourquoi} · ${w.sondes.length} sonde(s)`);
    // … et si elles échouent ENCORE, le serveur répondant : c'est mesuré APRÈS ⇒ « reponse ».
    [U(1), U(2), U(3)].forEach((u) => w.m.echecNatif(u));
    await w.avancer(w.m.SONDE_ECART_MS + 50);
    const dApresReveil = w.m.decision();
    dit(w.m._etatInterne().sonde === 'reponse' && dApresReveil.parle && dApresReveil.cause === 'reponse',
      '… et un échec constaté APRÈS que le serveur répond ⇒ « le serveur répond » (mesuré, cette fois)', `sonde ${w.m._etatInterne().sonde} · ${dApresReveil.parle ? dApresReveil.cause : dApresReveil.pourquoi}`);
    // Un MÉLANGE (cette photo échoue deux fois, une autre répond) ⇒ « reponse », comme avant.
    w = monde({ sonde: (u) => (/0000001abc/.test(u) ? 'erreur' : 'reponse') });
    w.m.configurer({ secours: () => 'non' });
    monterEchouer(w.m, [U(1), U(2), U(3)]);
    await w.avancer(w.m.SONDE_ECART_MS + 50);
    dit(w.m._etatInterne().sonde === 'reponse' && [U(1), U(2), U(3)].every((u) => w.m.etat(u) === 'attente'),
      'un mélange (cette photo échoue deux fois, une autre répond) ⇒ « le serveur répond », sans reprise', `${w.m._etatInterne().sonde} · ${[U(1), U(2), U(3)].map((u) => w.m.etat(u)).join(',')}`);
    // Un réseau qui BAT ne fait pas tourner la sonde en boucle : une reprise par minute au plus.
    w = monde({ sonde: (u, n) => (n % 3 === 1 ? 'erreur' : 'reponse') });
    w.m.configurer({ secours: () => 'non' });
    monterEchouer(w.m, [U(1), U(2), U(3)]);
    let reprises = 0;
    for (let k = 0; k < 6; k++) {
      await w.avancer(w.m.SONDE_ECART_MS + 50);
      if ([U(1), U(2), U(3)].every((u) => w.m.etat(u) === 'natif')) { reprises++; [U(1), U(2), U(3)].forEach((u) => w.m.echecNatif(u)); }
    }
    dit(reprises === 1 && w.sondes.length <= 18, 'un réseau qui bat : au plus UNE reprise par minute (la sonde ne tourne pas en boucle)', `${reprises} reprise(s) en ~1 min · ${w.sondes.length} sonde(s)`);
    // Hors ligne MESURÉ : une cause, pas « pas su ».
    w = monde({ horsLigne: true });
    w.m.configurer({ secours: () => 'non' });
    monterEchouer(w.m, [U(1), U(2), U(3), U(4)]);
    await w.avancer(w.m.SONDE_ECART_MS + 50);
    const dHl = w.m.decision();
    dit(w.m._etatInterne().sonde === 'horsligne' && dHl.parle && dHl.cause === 'horsligne',
      'hors ligne (navigator.onLine === false) ⇒ la cause « horsligne », jamais « je n’ai pas pu mesurer »', `sonde ${w.m._etatInterne().sonde} · ${JSON.stringify(dHl)}`);
  });

  await essaie('bilan', async () => {
    // Le premier bilan attend que la cause soit mesurée (sinon « pas su » pour dix minutes).
    const w = monde({ sonde: () => 'erreur' });
    const ecrits = [];
    w.m.configurer({ secours: () => 'non', ecrire: async (b) => { ecrits.push(b); return true; } });
    monterEchouer(w.m, [U(1), U(2), U(3)]);
    await w.avancer(w.m.SONDE_ECART_MS + w.m.BILAN_PREMIER_MS + 3000);
    const b = ecrits[0];
    dit(ecrits.length === 1 && b && b.sonde === 'bloquee', 'le premier bilan part une fois la cause mesurée (deux sondes), pas avant', JSON.stringify(ecrits.map((x) => x.sonde)));
    const fuites = ecrits.map((x) => JSON.stringify(x)).filter((j) => /vinted\.net\/t\/|\?s=|f800|\.jpeg/.test(j));
    dit(!fuites.length, 'le bilan ne porte ni adresse, ni signature', fuites.join(' ').slice(0, 160));
  });

  await essaie('pas figé', async () => {
    // Le témoin : une seule photo réessayée à 20 s ; si elle passe, toutes réessaient.
    let w = monde({ sonde: () => 'erreur' });
    const essais = [];
    w.m.configurer({ secours: () => 'non', chargerImage: async (u) => { essais.push(u); return essais.length >= 2; } });
    monterEchouer(w.m, [U(1), U(2), U(3), U(4)]);
    await w.avancer(w.m.TEMOIN_PREMIER_MS - 100);
    const avant20 = essais.length;
    await w.avancer(200);
    const a20 = essais.length, etat20 = U(4) && w.m.etat(U(4));
    await w.avancer(2 * w.m.TEMOIN_PREMIER_MS + 100);
    const toutes = [U(1), U(2), U(3), U(4)].map((u) => w.m.etat(u));
    dit(avant20 === 0 && a20 === 1, 'le témoin : UNE photo réessayée au bout de 20 s (pas avant, pas toutes)', `${avant20} avant 20 s, ${a20} à 20 s`);
    dit(etat20 !== 'natif' && toutes.every((e) => e === 'natif'), 'le témoin échoue, puis passe (40 s plus tard) ⇒ TOUTES les photos réessaient dans le navigateur', `à 20 s : ${etat20} · ensuite : ${toutes.join(',')}`);
    dit(w.m._etatInterne().sonde === null, 'une photo revenue ⇒ la cause sera REMESURÉE au prochain échec (la sonde d’avant ne vaut plus)', String(w.m._etatInterne().sonde));
    // `online` : tout réessaie, refus de l'extension compris.
    w = monde({ sonde: () => 'erreur' });
    let reponses = 0;
    w.m.configurer({ secours: () => 'oui', demander: async () => { reponses++; return { dataUrl: null, issue: 'refus' }; } });
    monterEchouer(w.m, [U(1), U(2)]);
    await w.avancer(100);
    const refusees = [U(1), U(2)].map((u) => w.m.etat(u));
    w.emettre('online');
    await w.avancer(10);
    const apresOnline = [U(1), U(2)].map((u) => w.m.etat(u));
    dit(refusees.every((e) => e === 'ko') && apresOnline.every((e) => e === 'natif'), 'le réseau revient (`online`) ⇒ tout réessaie, même ce que l’extension avait refusé', `${refusees.join(',')} → ${apresOnline.join(',')}`);
    // Une photo perdue remontée après une minute réessaie ; avant, non.
    w = monde({ sonde: () => 'erreur' });
    w.m.configurer({ secours: () => 'non', chargerImage: async () => false });
    const off = []; [U(1), U(2), U(3)].forEach((u) => { off.push(w.m.monter(u, () => {})); w.m.echecNatif(u); });
    off.forEach((f) => f());
    await w.avancer(30_000);
    w.m.monter(U(1), () => {});
    const a30 = w.m.etat(U(1));
    off.length = 0;
    await w.avancer(31_000);
    w.m.monter(U(2), () => {});
    const a61 = w.m.etat(U(2));
    dit(a30 === 'attente' && a61 === 'natif', 'une photo perdue remontée : rien avant une minute, un nouvel essai après', `à 30 s : ${a30} · à 61 s : ${a61}`);
  });

  await essaie('délai ≠ refus', async () => {
    const w = monde({ sonde: () => 'erreur' });
    let n = 0, enVol = 0, max = 0;
    const attente = [];
    w.m.configurer({ secours: () => 'oui', demander: (u) => { n++; enVol++; max = Math.max(max, enVol); return new Promise((ok) => attente.push(() => { enVol--; ok({ dataUrl: null, issue: 'delai' }); })); } });
    monterEchouer(w.m, [U(1), U(2), U(3), U(4), U(5), U(6)]);
    await w.avancer(10);
    const nAvant = n;
    await w.avancer(60_000);
    dit(nAvant === 3 && n === 3 && max === 3, 'au plus 3 demandes, et la place reste prise jusqu’à la réponse (aucune nouvelle demande en attendant)', `${nAvant} au départ, ${n} après 60 s sans réponse, max ${max}`);
    attente.splice(0).forEach((f) => f());
    await w.avancer(10);
    const e1 = w.m.etat(U(1));
    dit(e1 !== 'ko' && !w.m.estDefinitive(U(1)) && !w.m.estMorte(U(1)), 'un DÉLAI de l’extension : la photo retourne en attente, jamais définitive ni perdue', `${e1} · définitive ${w.m.estDefinitive(U(1))} · perdue ${w.m.estMorte(U(1))}`);
    dit(n > 3, 'après un délai, un nouvel essai est demandé', `${n} demande(s)`);
    attente.splice(0).forEach((f) => f());
    await w.avancer(10);
    attente.splice(0).forEach((f) => f());
    await w.avancer(10);
    const lente = w.m.estLente(U(1));
    dit(lente && !w.m.estDefinitive(U(1)), 'deux délais : « pas su » (lente), on n’insiste plus sans signal — et toujours pas définitive', `lente ${lente} · définitive ${w.m.estDefinitive(U(1))}`);
  });

  // ══ Seconde revue : un REFUS de l'extension n'est pas un verdict ══════════
  // Le pont (bridge.js) ne relaie que `dataUrl` : un 503, un 429, une coupure de
  // son service worker arrivent comme un lien mort. Scénario des relecteurs :
  // la 1re demande de chaque photo est refusée, les suivantes rendues ; le
  // navigateur, lui, est toujours refusé (CORP).
  const PNG = 'data:image/png;base64,iVBORw0KGgo=';
  const transitoire = () => {
    const parUrl = {};
    return { parUrl, demander: async (u) => { parUrl[u] = (parUrl[u] || 0) + 1; return parUrl[u] === 1 ? { dataUrl: null, issue: 'refus' } : { dataUrl: PNG, issue: 'ok' }; } };
  };
  await essaie('refus passager', async () => {
    let w = monde({ sonde: () => 'erreur' });
    let x = transitoire();
    let secours = 'oui';
    w.m.configurer({ secours: () => secours, ext: () => 'presente', demander: x.demander, chargerImage: async () => false });
    const urls = [1, 2, 3, 4].map(U);
    monterEchouer(w.m, urls);
    await w.avancer(10);
    const apres = urls.map((u) => w.m.etat(u));
    dit(apres.every((e) => e === 'ko') && urls.every((u) => !w.m.estDefinitive(u)),
      'un refus de l’extension : « perdue » pour l’instant, JAMAIS définitive (rien ne la retire d’une liste)', `${apres.join(',')} · définitives ${urls.filter((u) => w.m.estDefinitive(u)).length}`);
    await w.avancer(w.m.TEMOIN_PREMIER_MS + 200);
    const fin = urls.map((u) => w.m.etat(u));
    dit(fin.every((e) => e === 'ok'), 'sans rien toucher : le témoin (20 s) redemande UNE photo à l’extension ; elle revient ⇒ toutes les autres lui sont redemandées, et s’affichent', `${fin.join(',')} · demandes ${JSON.stringify(Object.values(x.parUrl))}`);
    dit(Object.values(x.parUrl).every((n) => n === 2), '… chacune demandée deux fois exactement (aucune redemande de trop)', JSON.stringify(Object.values(x.parUrl)));
    const dFin = w.m.decision();
    dit(!dFin.parle, '… et plus de phrase', JSON.stringify(dFin));
    // Le remontage après son recul (une minute) : redemandée.
    w = monde({ sonde: () => 'erreur' });
    x = transitoire();
    w.m.configurer({ secours: () => 'oui', ext: () => 'presente', demander: x.demander, chargerImage: async () => false });
    const offs = [U(5)].map((u) => { const off = w.m.monter(u, () => {}); w.m.voir(u, {}, true); w.m.echecNatif(u); return off; });
    await w.avancer(10);
    offs.forEach((f) => f());               // on quitte l'écran avant le témoin (il ne la voit plus)
    await w.avancer(30_000);
    const off30 = w.m.monter(U(5), () => {});  // remontée 30 s après : avant son recul
    if (w.m.etat(U(5)) === 'natif') w.m.echecNatif(U(5));
    await w.avancer(10);
    const a30 = w.m.etat(U(5)), n30 = x.parUrl[U(5)];
    off30();
    await w.avancer(40_000);
    w.m.monter(U(5), () => {});            // remontée 70 s après : son recul (1 min) est passé
    if (w.m.etat(U(5)) === 'natif') w.m.echecNatif(U(5));
    w.m.voir(U(5), {}, true);
    await w.avancer(10);
    dit(a30 === 'ko' && n30 === 1 && w.m.etat(U(5)) === 'ok' && x.parUrl[U(5)] === 2,
      'une photo refusée, remontée : rien avant son recul (1 min), puis l’extension la lui redemande', `à 30 s : ${a30} (${n30} demande) · à 70 s : ${w.m.etat(U(5))} (${x.parUrl[U(5)]} demandes)`);
    // L'extension qui revient (battement) : un signal neuf.
    w = monde({ sonde: () => 'erreur' });
    x = transitoire();
    secours = 'oui';
    w.m.configurer({ secours: () => secours, ext: () => 'presente', demander: x.demander, chargerImage: async () => false });
    monterEchouer(w.m, [U(6), U(7)]);
    await w.avancer(10);
    secours = 'non'; w.m.secoursChange(); secours = 'oui'; w.m.secoursChange();
    await w.avancer(10);
    dit([U(6), U(7)].every((u) => w.m.etat(u) === 'ok'), 'l’extension revient (battement) : les photos qu’elle avait refusées lui sont redemandées', [U(6), U(7)].map((u) => w.m.etat(u)).join(','));
    // (22 oct.) AVEC UNE SESSION, le secours vaut « oui » en permanence (la route
    // serveur de l'app) : le retour de l'extension ne change plus `secours`. Une
    // extension MUETTE puis de nouveau présente reste un signal neuf — les photos
    // refusées pendant qu'elle se taisait lui sont redemandées sans attendre leur
    // recul (banc photos-vinted, U).
    w = monde({ sonde: () => 'erreur' });
    x = transitoire();
    let extEtat = 'muette';
    w.m.configurer({ secours: () => 'oui', ext: () => extEtat, demander: x.demander, chargerImage: async () => false });
    monterEchouer(w.m, [U(16), U(17)]);
    await w.avancer(10);
    const avantRetour = [U(16), U(17)].map((u) => w.m.etat(u)).join(',');
    w.m.secoursChange();                   // battement : toujours muette
    extEtat = 'presente'; w.m.secoursChange();
    await w.avancer(10);
    dit(avantRetour === 'ko,ko' && [U(16), U(17)].every((u) => w.m.etat(u) === 'ok'), 'avec une session (secours toujours « oui ») : l’extension muette qui revient se voit redemander les photos refusées, sans attendre leur recul', `avant ${avantRetour} · après ${[U(16), U(17)].map((u) => w.m.etat(u)).join(',')}`);
    // (22 oct., revue) … mais AVEC LE RECUL : une extension qui alterne
    // muette/présente (réseau qui change, service worker qui s'endort) ne doit
    // pas faire redemander chaque lien MORT à chaque retour — c'est la borne
    // « quinze retours, quinze demandes » du 11 octobre, que le retour de
    // l'extension contournait (16 demandes par lien en 10 min, contre 3 sur
    // main). Six liens morts, l'extension muette puis présente toutes les 22,5 s.
    w = monde({ sonde: () => 'erreur' });
    const parMortFlap = {};
    let extFlap = 'presente';
    const mortsFlap = Array.from({ length: 6 }, (_, i) => U(140 + i));
    w.m.configurer({ secours: () => 'oui', ext: () => extFlap, chargerImage: async () => false,
      demander: async (u) => { parMortFlap[u] = (parMortFlap[u] || 0) + 1; return { dataUrl: null, issue: 'refus' }; } });
    monterEchouer(w.m, mortsFlap);
    w.m.secoursChange();
    await w.avancer(10);
    for (let i = 0; i < 13; i++) { extFlap = 'muette'; w.m.secoursChange(); await w.avancer(22_500); extFlap = 'presente'; w.m.secoursChange(); await w.avancer(22_500); }
    const nFlap = mortsFlap.map((u) => parMortFlap[u] || 0);
    dit(nFlap.every((n) => n >= 1 && n <= 6),
      'extension qui alterne muette/présente (13 retours en 10 min) : un lien mort n’est redemandé qu’après son recul — au plus 6 fois, jamais une fois par retour',
      `demandes par lien mort ${JSON.stringify(nFlap)}`);
    // `online` : tout réessaie, et le refus tombe.
    w = monde({ sonde: () => 'erreur' });
    x = transitoire();
    w.m.configurer({ secours: () => 'oui', ext: () => 'presente', demander: x.demander, chargerImage: async () => false });
    monterEchouer(w.m, [U(8), U(9)]);
    await w.avancer(10);
    w.emettre('online');
    await w.avancer(10);
    [U(8), U(9)].forEach((u) => { if (w.m.etat(u) === 'natif') w.m.echecNatif(u); });
    await w.avancer(10);
    dit([U(8), U(9)].every((u) => w.m.etat(u) === 'ok'), '`online` : le refus tombe, le navigateur échoue encore ⇒ l’extension est redemandée, et les rend', [U(8), U(9)].map((u) => w.m.etat(u)).join(','));
  });

  await essaie('refus : charge bornée', async () => {
    // Des liens VRAIMENT morts (l'extension refuse toujours), 12 à l'écran, 30 min.
    const w = monde({ sonde: () => 'reponse' });
    let n = 0;
    w.m.configurer({ secours: () => 'oui', ext: () => 'presente', demander: async () => { n++; return { dataUrl: null, issue: 'refus' }; }, chargerImage: async () => false });
    const urls = Array.from({ length: 12 }, (_, i) => U(30 + i));
    monterEchouer(w.m, urls);
    await w.avancer(10);
    const n0 = n;
    await w.avancer(30 * 60e3);
    const t = w.m.bilan().temoins;
    dit(n0 === 12 && n - n0 <= 3 * t && t <= 10, 'des liens vraiment morts (12 à l’écran, 30 min) : au plus TROIS redemandes par passage du témoin (20 s, puis ×2 jusqu’à 5 min) — jamais toutes à chaque fois', `${n0} au départ, puis ${n - n0} en 30 min · ${t} témoin(s)`);
    const d = w.m.decision();
    dit(d.parle && urls.every((u) => !w.m.estDefinitive(u)), '… elles restent « perdues » (la phrase parle), jamais définitives', JSON.stringify(d).slice(0, 160));
    // Des liens morts MÊLÉS à des refus passagers : chaque photo qui revient
    // relance la vague — un lien mort déjà redemandé dans la vague attend son
    // recul (sinon quinze retours = quinze demandes du même lien mort).
    const w2 = monde({ sonde: () => 'erreur' });
    const parUrl = {};
    const morts = Array.from({ length: 5 }, (_, i) => U(100 + i));
    const passagers = Array.from({ length: 15 }, (_, i) => U(110 + i));
    w2.m.configurer({ secours: () => 'oui', ext: () => 'presente', chargerImage: async () => false,
      demander: async (u) => { parUrl[u] = (parUrl[u] || 0) + 1; return (morts.includes(u) || parUrl[u] === 1) ? { dataUrl: null, issue: 'refus' } : { dataUrl: PNG, issue: 'ok' }; } });
    monterEchouer(w2.m, [...morts, ...passagers]);
    await w2.avancer(10);
    // Deux passages du témoin (20 s, puis 40 s) : au plus six redemandes.
    await w2.avancer(3 * w2.m.TEMOIN_PREMIER_MS + 2000);
    const revenues = passagers.filter((u) => w2.m.etat(u) === 'ok').length;
    const parMort = morts.map((u) => parUrl[u] || 0);
    dit(revenues === 15 && parMort.every((n) => n <= 2),
      'des liens morts mêlés à des refus passagers : les 15 passagers reviennent, et chaque lien mort n’est redemandé qu’UNE fois dans la vague (pas une fois par retour)',
      `${revenues}/15 revenues · demandes par lien mort ${JSON.stringify(parMort)}`);
  });

  await essaie('refus : la raison du pont (5.292)', async () => {
    // 31 oct. — l'extension relaie le STATUT du CDN. Six liens MORTS (404) en tête
    // de page, trois refus PASSAGERS (503 la première fois, puis les octets).
    const w = monde({ sonde: () => 'erreur' });
    const parUrl = {};
    const morts = Array.from({ length: 6 }, (_, i) => U(200 + i));
    const passagers = Array.from({ length: 3 }, (_, i) => U(210 + i));
    w.m.configurer({ secours: () => 'oui', ext: () => 'presente', chargerImage: async () => false,
      demander: async (u) => { parUrl[u] = (parUrl[u] || 0) + 1;
        if (morts.includes(u)) return { dataUrl: null, issue: 'refus', statut: 404 };
        return parUrl[u] === 1 ? { dataUrl: null, issue: 'refus', statut: 503 } : { dataUrl: PNG, issue: 'ok' }; } });
    monterEchouer(w.m, [...morts, ...passagers]);
    await w.avancer(10);
    // Le premier passage du témoin (20 s) : ses trois places vont aux PASSAGERS.
    await w.avancer(w.m.TEMOIN_PREMIER_MS + 500);
    const revenues = passagers.filter((u) => w.m.etat(u) === 'ok').length;
    dit(revenues === 3, 'page mêlée (6 liens morts en tête, 3 refus passagers) : au premier passage du témoin, les 3 passagers reviennent (les liens morts ne prennent pas ses places)',
      `${revenues}/3 revenues · demandes ${JSON.stringify(Object.values(parUrl))}`);
    // 29 min, le retour du réseau : un lien mort n'est jamais redemandé.
    await w.avancer(29 * 60e3 - w.m.TEMOIN_PREMIER_MS - 1000);
    w.emettre('online'); await w.avancer(10);
    morts.forEach((u) => { if (w.m.etat(u) === 'natif') w.m.echecNatif(u); });
    await w.avancer(10);
    const parMort = morts.map((u) => parUrl[u] || 0);
    dit(parMort.every((n) => n === 1), 'un lien MORT (404) n’est plus redemandé avant 30 min — ni par le témoin, ni par le retour du réseau', `demandes par lien mort ${JSON.stringify(parMort)}`);
    dit(morts.every((u) => !w.m.estDefinitive(u)), '… jamais définitif pour autant (rien ne le retire d’une liste)');
    // Passé 30 min : il retrouve sa chance (un lien a pu être recapturé entre-temps).
    await w.avancer(2 * 60e3 + w.m.TEMOIN_MAX_MS);
    const apres = morts.map((u) => parUrl[u] || 0);
    dit(apres.some((n) => n >= 2), '… et passé 30 min, il est de nouveau redemandé', JSON.stringify(apres));
    // L'autre sens : un refus SANS statut (extension d'avant, route serveur) garde la règle d'avant.
    const w2 = monde({ sonde: () => 'erreur' });
    const n2 = {};
    w2.m.configurer({ secours: () => 'oui', ext: () => 'presente', chargerImage: async () => false,
      demander: async (u) => { n2[u] = (n2[u] || 0) + 1; return { dataUrl: null, issue: 'refus' }; } });
    monterEchouer(w2.m, [U(220), U(221)]);
    await w2.avancer(10);
    await w2.avancer(3 * w2.m.TEMOIN_PREMIER_MS + 2000);
    dit(Object.values(n2).every((n) => n >= 2), 'l’autre sens : un refus SANS statut (extension d’avant) est encore redemandé par le témoin, comme avant', JSON.stringify(Object.values(n2)));
    // Les passagers passent AVANT les refus sans raison (extension d'avant mêlée, route serveur).
    const w3 = monde({ sonde: () => 'erreur' });
    const n3 = {};
    const sansRaison = Array.from({ length: 4 }, (_, i) => U(230 + i));
    const pass3 = Array.from({ length: 3 }, (_, i) => U(240 + i));
    w3.m.configurer({ secours: () => 'oui', ext: () => 'presente', chargerImage: async () => false,
      demander: async (u) => { n3[u] = (n3[u] || 0) + 1;
        if (sansRaison.includes(u)) return { dataUrl: null, issue: 'refus' };
        return n3[u] === 1 ? { dataUrl: null, issue: 'refus', statut: 429 } : { dataUrl: PNG, issue: 'ok' }; } });
    monterEchouer(w3.m, [...sansRaison, ...pass3]);
    await w3.avancer(10);
    await w3.avancer(w3.m.TEMOIN_PREMIER_MS + 500);
    const rev3 = pass3.filter((u) => w3.m.etat(u) === 'ok').length;
    dit(rev3 === 3, 'les refus PASSAGERS (429) passent avant les refus sans raison au témoin : ils reviennent au premier passage', `${rev3}/3 revenues`);
    const g = w.m.genreRefus;
    dit(typeof g === 'function' && g(404) === 'mort' && g(410) === 'mort' && g(429) === 'passager' && g(503) === 'passager' && g(0) === 'passager' && g(undefined) === '' && g(403) === '',
      'genreRefus : 404/410 mort · 429/5xx/0 passager · sans statut ni 403 : pas su');
  });

  await essaie('bilan : le retour', async () => {
    // Réseau coupé à l'ouverture, sans extension ; puis il revient.
    let cdnOk = false;
    const w = monde({ sonde: () => (cdnOk ? 'reponse' : 'erreur') });
    const ecrits = [];
    w.m.configurer({ secours: () => 'non', ext: () => 'absente', ecrire: async (b) => { ecrits.push(JSON.parse(JSON.stringify(b))); return true; }, chargerImage: async () => cdnOk });
    const urls = Array.from({ length: 12 }, (_, i) => U(50 + i));
    urls.forEach((u) => { w.m.monter(u, () => {}); w.m.voir(u, {}, true); w.m.echecNatif(u); });
    await w.avancer(15000);
    const n1 = ecrits.length;
    cdnOk = true;
    await w.avancer(10000);
    urls.forEach((u) => { if (w.m.etat(u) === 'natif') w.m.chargeNatif(u); });
    await w.avancer(30000);
    const d = ecrits[ecrits.length - 1] || {};
    dit(n1 === 1 && ecrits.length === 2 && d.retours > 0 && d.ok > 0 && d.enEchec === 0 && d.sondeVue === 'bloquee',
      'le bilan dit le RETOUR : réécrit peu après (sans attendre 10 min), avec les photos revenues, 0 en échec, et la cause mesurée plus tôt', `${n1} écrit(s) pendant la coupure, ${ecrits.length} au total · dernier ${JSON.stringify(d).slice(0, 220)}`);
    await w.avancer(60 * 60e3);
    dit(ecrits.length === 2, '… et rien de plus en une heure (rien de neuf)', `${ecrits.length} écrit(s)`);
  });

  await essaie('bilan : session sans échec', async () => {
    const w = monde({ sonde: () => 'reponse' });
    const ecrits = [];
    w.m.configurer({ secours: () => 'non', ext: () => 'absente', ecrire: async (b) => { ecrits.push(JSON.parse(JSON.stringify(b))); return true; } });
    const urls = Array.from({ length: 8 }, (_, i) => U(70 + i));
    urls.forEach((u) => { w.m.monter(u, () => {}); w.m.chargeNatif(u); });
    await w.avancer(60 * 60e3);
    const b = ecrits[0] || {};
    dit(ecrits.length === 1 && b.sansEchec === true && b.ko === 0 && b.ok > 0, 'une session où tout s’affiche propose UN bilan « sans échec » (l’écriture ne le range que pour remplacer un échec rangé)', `${ecrits.length} · ${JSON.stringify(b).slice(0, 160)}`);
    const w2 = monde({ sonde: () => 'reponse' });
    const e2 = [];
    w2.m.configurer({ secours: () => 'non', ecrire: async (b2) => { e2.push(b2); return true; } });
    await w2.avancer(60 * 60e3);
    dit(e2.length === 0, '… et une session sans aucune photo n’écrit rien', String(e2.length));
    // Le bilan « sans échec » ne retarde pas celui d'un échec qui arrive ensuite.
    const w3 = monde({ sonde: () => 'erreur' });
    const e3 = [];
    w3.m.configurer({ secours: () => 'non', ecrire: async (b3) => { e3.push(JSON.parse(JSON.stringify(b3))); return true; } });
    [U(80), U(81)].forEach((u) => { w3.m.monter(u, () => {}); w3.m.chargeNatif(u); });
    await w3.avancer(60_000);
    monterEchouer(w3.m, [U(82), U(83), U(84)]);
    await w3.avancer(w3.m.SONDE_ECART_MS + w3.m.BILAN_PREMIER_MS + 3000);
    dit(e3.length === 2 && e3[0].sansEchec === true && e3[1].sansEchec === false && e3[1].ko === 3,
      '… et il ne retarde pas le bilan d’un échec qui arrive ensuite (écrit en secondes, pas 10 min plus tard)', JSON.stringify(e3.map((x) => ({ sansEchec: x.sansEchec, ko: x.ko }))));
  });

  await essaie('quand parler', async () => {
    const parle = async (cfg) => {
      const w = monde({ sonde: cfg.sonde || (() => 'erreur') });
      w.m.configurer({ secours: () => cfg.secours || 'non', ext: () => cfg.ext || 'absente',
        demander: cfg.demander || (async () => ({ dataUrl: null, issue: 'refus' })) });
      // Une photo vue AILLEURS dans la session, plus montée.
      if (cfg.vueAilleurs) { const off = w.m.monter(U(90), () => {}); w.m.chargeNatif(U(90)); off(); }
      monterEchouer(w.m, Array.from({ length: cfg.morts }, (_, i) => U(10 + i)));
      for (let i = 0; i < (cfg.okNatif || 0); i++) { w.m.monter(U(60 + i), () => {}); w.m.chargeNatif(U(60 + i)); }
      if (cfg.okSecours) {
        // Une photo récupérée par l'extension, à l'écran.
        const w2 = w; const u = U(70);
        w2.m.configurer({ secours: () => 'oui', demander: async () => ({ dataUrl: 'data:image/png;base64,iVBORw0KGgo=', issue: 'ok' }) });
        w2.m.monter(u, () => {}); w2.m.voir(u, {}, true); w2.m.echecNatif(u);
        await w2.avancer(10);
        w2.m.configurer({ secours: () => cfg.secours || 'non', demander: cfg.demander || (async () => ({ dataUrl: null, issue: 'refus' })) });
      }
      await w.avancer(w.m.SONDE_ECART_MS + 100);
      return w.m.decision();
    };
    let d = await parle({ morts: 5 });
    dit(d && d.parle && d.cause === 'injoignable', 'sans extension, 5 photos perdues, deux échecs réseau ⇒ la phrase, cause « injoignable » (rien ne dit que c’est la page)', JSON.stringify(d));
    d = await parle({ morts: 5, vueAilleurs: true });
    dit(d && d.parle, 'une photo affichée AILLEURS dans la session ne fait pas taire la phrase (jugée sur ce qui est monté)', JSON.stringify(d));
    d = await parle({ morts: 5, vueAilleurs: true, sonde: () => 'reponse' });
    dit(d && d.parle && d.cause === 'reponse', '… quelle que soit la cause mesurée (ici : le serveur répond)', JSON.stringify(d));
    d = await parle({ morts: 2 });
    dit(d && !d.parle, 'deux photos perdues : des liens morts isolés, pas de phrase', JSON.stringify(d));
    d = await parle({ morts: 4, secours: 'oui', ext: 'presente', okSecours: true });
    dit(d && !d.parle, 'l’extension a récupéré une photo à l’écran ⇒ les autres sont des liens morts, pas de phrase', JSON.stringify(d));
    d = await parle({ morts: 4, okNatif: 1, sonde: () => 'reponse' });
    dit(d && !d.parle, 'une photo affichée par le navigateur et le serveur répond ⇒ liens morts, pas de phrase', JSON.stringify(d));
    d = await parle({ morts: 4, okNatif: 1 });
    dit(d && d.parle, 'une photo affichée (du cache) mais deux échecs réseau ⇒ la phrase reste', JSON.stringify(d));
    d = await parle({ morts: 4, secours: 'oui', ext: 'presente' });
    dit(d && d.parle && d.ext === 'presente' && d.cause !== 'navigateur', 'l’extension refuse tout : la phrase, sans prétendre que « l’extension les récupère »', JSON.stringify(d));
    // Pendant la mesure, pas de phrase.
    const w = monde({ sonde: () => 'erreur' });
    w.m.configurer({ secours: () => 'non' });
    monterEchouer(w.m, [U(1), U(2), U(3), U(4)]);
    await w.avancer(10);
    const pendant = w.m.decision();
    dit(pendant && !pendant.parle, 'pendant qu’on mesure encore la cause : pas de phrase', JSON.stringify(pendant));
  });

  console.log(ko ? `\n❌ audit-photos-vinted : ${ko} contrôle(s) en échec${MUTATION ? ' (mutation « ' + MUTATION + ' »)' : ''}.` : `\n✅ audit-photos-vinted : tout est vert${MUTATION ? ' — la mutation « ' + MUTATION + ' » n’est PAS attrapée' : ''}.`);
  process.exit(ko ? 1 : 0);
})();
