// ════════════════════════════════════════════════════════════════════════════
//  VENTES — LE FOND DE L'ÉCRAN « VRM NATIF » (19 nov. 2026, docs/design/NATIF.md §4)
//  Julien : « la mise en page est catastrophique, revois absolument tout » — mais le CONTENU de Ventes qu'il aimait
//  reste : À envoyer · En route · Toutes avec leurs nombres, les cases cochées d'office, la plaque N°, la date limite,
//  la place dans le stock, le prix, le transporteur, « Imprimer N bordereaux », En route avec ses étapes prouvées.
//
//  Ce module PUR range ce que l'écran d'avant savait déjà en RANGÉES (des objets, aucun JSX, aucun texte traduit) :
//  l'écran natif (src/natif/ecrans/Ventes.jsx) les dessine, src/App.jsx (Comptabilite) les remplit avec SES règles
//  (`aExpedier`, `echeanceCourteColis`, `avantDemainColis`, `lignesLotTous`, `preuvesFriseDe`, `ouDansMeubles`…).
//  AUCUNE règle neuve ici — seulement des gardes qui tiennent les règles de CLAUDE.md §5 au moment de ranger :
//   · une date limite ESTIMÉE n'est jamais « en retard », ne dit jamais « avant le » ni « dans N j » ;
//   · « pas su » ne vaut pas « oui » : un bordereau absent n'est jamais coché, une place absente n'est jamais devinée ;
//   · la sélection du lot est celle de src/ventesVerre.js (`cochesEffectives`), le compte du plein celui de `resumeLot`.
//  Exécuté par scripts/audit-ventes-modele.cjs (mutations comprises).
// ════════════════════════════════════════════════════════════════════════════
import { etapesRoute, contientRecherche, cleRecherche } from '../ventesVerre.js';

const str = (v) => String(v == null ? '' : v).trim();

// L'ÉTAT DU BORDEREAU d'un colis à envoyer : 'imprime' (déjà imprimé, à déposer) · 'pret' (le PDF est là) ·
// 'attente' (pas encore reçu) ; `null` pour un site dont VRM n'imprime pas le bordereau ici (eBay, Leboncoin, Vestiaire).
export function etatBordereau({ pdf = false, imprime = false, autreSite = false } = {}) {
  if (autreSite) return null;
  return imprime ? 'imprime' : pdf ? 'pret' : 'attente';
}

// L'ÉCHÉANCE D'UNE RANGÉE. `ec` = le résultat de `echeanceCourteColis` ({ code, texte, ecart }) ou null ;
// `estimee` : la limite n'est PAS lue (vente + 7 j, un plancher) ; `presse` : la règle `avantDemainColis`.
// Rend null (pas de limite : rien n'est écrit) ou { sorte: 'lue' | 'estimee', code, texte, dans, ambre } :
//   · lue + code 'date'      ⇒ « avant le {texte} », `dans` = le nombre de jours quand il dépasse 1 ;
//   · estimée + code 'date'  ⇒ « vers le {texte} », jamais de `dans` ;
//   · estimée ⇒ jamais 'retard' (§5 : une estimation dépassée est « à vérifier », code 'estimee-depassee') ;
//   · l'ambre est celui de la règle (`presse`), jamais posé sur une estimée dépassée.
export function echeanceRangee(ec, { estimee = false, presse = false } = {}) {
  if (!ec || !ec.code) return null;
  let code = ec.code;
  if (estimee && code === 'retard') code = 'estimee-depassee';
  const date = code === 'date';
  return {
    sorte: estimee ? 'estimee' : 'lue',
    code,
    texte: str(ec.texte),
    dans: date && !estimee && Number.isFinite(ec.ecart) && ec.ecart > 1 ? ec.ecart : null,
    // (17 déc., anneau-delai) Les jours restants, TELS QUE LA RÈGLE LES COMPTE (`ec.ecart`), pour l'anneau de la rangée
    // (src/natif/AnneauDelai.jsx) — lue ou estimée (l'anneau dit « ≈ » pour une estimée) ; rien de su ou dépassé ⇒ null.
    jours: date && Number.isFinite(ec.ecart) && ec.ecart >= 0 ? Math.round(ec.ecart) : null,
    ambre: !!presse && code !== 'estimee-depassee',
  };
}

// LA CASE d'un colis (l'impression en lot). `ligne` = SA ligne du lot (`lignesLotTous`) ou rien ; `coches` = le jeu
// effectif (`cochesEffectives`). Sans bordereau, ou ligne non cochable (eBay) : la case est grisée, JAMAIS cochée.
// `enLecture` : les bordereaux se lisent encore et cette vente n'a pas (encore) de ligne — « pas su », pas « sans bordereau » :
// la case reste non cochable, mais `attente` (dessinée pleine, jamais en pointillés : src/natif/natif.css).
export function caseDeRangee(ligne, coches, enLecture = false) {
  const possible = !!(ligne && ligne.cochable !== false && ligne.pdf !== false);
  return { possible, on: possible && !!(coches && coches.has(ligne.cle)), cle: ligne ? ligne.cle : null, ...(!ligne && enLecture ? { attente: true } : {}) };
}

// LA PLACE dans le Stock : `e` = `emplacementDe(ouDansMeubles(num))` ({ nom, rangee, colonne }) ou null. Jamais devinée.
export function placeDeRangee(e) {
  if (!e || !Number.isFinite(e.rangee) || !Number.isFinite(e.colonne)) return null;
  return { nom: str(e.nom) || null, rangee: e.rangee, colonne: e.colonne };
}

// LA DATE DE VENTE d'une rangée (ms) : la première valeur LUE qui se date ; rien ⇒ null (« — », jamais devinée).
export function tempsVente(...cands) {
  for (const c of cands.flat()) {
    if (c == null || c === '') continue;
    const n = typeof c === 'number' ? c : Date.parse(String(c));
    if (Number.isFinite(n) && n > 0) return n;
  }
  return null;
}

// (20 nov., Ventes en tableau) L'ÉTIQUETTE D'ÉTAT d'une rangée — lue sur ce que la rangée porte déjà, aucune règle neuve :
// une rangée « À envoyer » ⇒ 'envoyer' ; « En route » ⇒ la dernière étape PROUVÉE (`etapesRoute`) : validée ⇒ 'terminee',
// livrée ⇒ 'livree', sinon 'route'. Jamais « à déposer » (décision « 4 oui » : le départ est constaté par le suivi).
export function statutRangee(r) {
  if (!r) return null;
  if (!Array.isArray(r.etapes)) return r.aVerifier === true ? 'verifier' : 'envoyer';   // (4 déc.) date limite passée sans preuve (règle de statut-commande.js)
  const ici = r.etapes.find((e) => e && e.ici);
  return ici && ici.cle === 'valide' ? 'terminee' : ici && ici.cle === 'livre' ? 'livree' : 'route';
}

// (2 déc., lot ventes-relier-achat) L'ÉTAT DE L'ANNONCE d'une vente, posé par l'écran (`identiteAnnonce`) : rien d'autre n'est admis.
const annonceDe = (v) => (v === 'reliee' || v === 'attente' ? v : '');

// (9 déc., lot photo-preuve) L'IDENTITÉ où ranger la « Photo du colis » (src/preuveColis.js) : le site et SA vente
// (n° de transaction Vinted / Leboncoin, id Vestiaire, n° de commande eBay). Fournie par l'écran, jamais déduite d'un titre.
const SITES_PREUVE = new Set(['vinted', 'vestiaire', 'leboncoin', 'ebay']);
function preuveDe(p, site) {
  if (!p || typeof p !== 'object') return null;
  const s = str(p.site) || site; const tx = str(p.tx);
  return SITES_PREUVE.has(s) && tx ? { site: s, tx } : null;
}

// (11 déc., vestiaire-egalite) Une photo de profil : une adresse https seulement, jamais une image « pas de photo ».
const photoAcheteur = (u) => { const t = str(u); return /^https:\/\/[^\s"'<>]{8,600}$/.test(t) && !/missing_avatar|no[-_]?photo/i.test(t) ? t : null; };

// UNE RANGÉE « À ENVOYER ». `f` = les faits lus par l'écran (aucun n'est calculé ici).
// (17 déc.) Un n° de conversation Vinted (chiffres seulement) ; sinon ''.
const convDe = (v) => { const c = str(v); return /^[1-9]\d{0,19}$/.test(c) ? c : ''; };
export function rangeeEnvoyer(f = {}) {
  const autreSite = !!f.autreSite;
  return {
    // (4 déc.) Vestiaire : date limite PASSÉE sans preuve d'envoi ⇒ « À vérifier · date limite passée » (fait lu par l'écran,
    //    `limiteDepasseeSc`, la règle du panneau) ; jamais déduit ici.
    aVerifier: f.aVerifier === true,
    // (10 déc., ventes-email-plateformes) une vente connue PAR E-MAIL seulement (aucune lecture du site) : « Reçue par e-mail »
    //    sur la rangée ; fait lu par l'écran (les sources de la vente), jamais déduit ici.
    parEmail: f.parEmail === true,
    cle: str(f.cle), site: str(f.site) || 'vinted', tx: str(f.tx), compte: str(f.compte), acheteur: str(f.acheteur),
    // (17 déc., capte-tout) Vinted : la conversation de la vente — l'identité qui mène à l'acheteur (sa note vue, src/noteMembreVu.js).
    conv: convDe(f.conv),
    // (11 déc., vestiaire-egalite) la photo de profil de l'acheteur, trouvée par SON identifiant (Vestiaire) ; null = initiales.
    acheteurPhoto: photoAcheteur(f.acheteurPhoto),
    // (11 déc., revue de la fiche Vestiaire) le n° de suivi DÉJÀ lu pour CETTE vente (et son lien) : la fiche le montre.
    suivi: str(f.suivi), lienSuivi: str(f.lienSuivi),
    compteCle: str(f.compteCle),   // (5 déc.) l'IDENTITÉ du compte (« vinted:{uid} »…, src/filtrePlateforme.js `cleCompteLigne`) : le filtre Comptes
    // (1er déc., fiabilité — « des paires vendues n'ont pas de numéro ») « N° en attente » sur TOUS les sites : une vente
    // Leboncoin, Vestiaire ou eBay sans N° le dit aussi (avant, elle se taisait). Jamais un N° deviné.
    // (22 déc. soir, regard revendeur — friction 3 : une vendeuse eBay seule voyait « N° à poser » sur chaque commande) Le N° n'est
    // ATTENDU que si VRM en donne un à ce vendeur (offre avec les numéros de VRM, ou « je numérote moi-même ») : l'écran le dit par
    // `numAttendu: false` ; sinon aucune invitation à écrire un N° (décision du 11 déc.). Absent = comme avant.
    num: str(f.num), numDouble: !!f.numDouble, numAttendu: !str(f.num) && f.numAttendu !== false,
    numPasSur: !str(f.num) && f.numPasSur === true,   // (1er janv.) N° donné d'office, article pas prouvé : « N° à vérifier »
    // (8 déc., cases-fixes-2) N° PAS SU (les N° du nuage pas encore lus) : la deuxième ligne attend, non peinte (src/natif/ecrans/
    // rangeeVente.jsx `enAttente`) — le N° qui arrivait poussait la taille et la date limite sous le doigt.
    numPasSu: !str(f.num) && f.numPasSu === true,
    // (29 déc., vente-lot) une vente en LOT lue (src/venteLot.js `resumeVenteLot`, ≥ 2 articles) : la rangée empile ses photos et se
    //    déplie en ses articles (src/natif/ArticlesLot.jsx) ; `relierLot(item, N°)` = SON clic « Relier ». null sinon.
    lot: f.lot && f.lot.lu && Array.isArray(f.lot.articles) && f.lot.articles.length > 1 ? f.lot : null, relierLot: typeof f.relierLot === 'function' ? f.relierLot : null,
    titre: str(f.titre), taille: str(f.taille), marque: str(f.marque), photo: typeof f.photo === 'string' && f.photo ? f.photo : null,
    // (17 déc., places-fixes) LE MONTANT de la rangée en euros (le même que `prix`, lu par l'écran avec src/ventes/montantAExpedier.js),
    //    null = inconnu ; `horsTotaux` : la vente d'un compte écarté ou personnel (hors de « À envoyer · N · 612 € »).
    eur: Number.isFinite(f.eur) && f.eur > 0 ? f.eur : null, horsTotaux: f.horsTotaux === true,
    autreDevise: f.autreDevise && f.autreDevise.devise && Number(f.autreDevise.v) > 0 ? f.autreDevise : null,   // (27 déc.) un compte eBay en £ ou $ : SA devise
    prix: str(f.prix), transporteur: str(f.transporteur), transporteurCle: str(f.transporteurCle), t: tempsVente(f.t),
    // (19 déc., transporteur-juste — Julien : « on ne peut pas avoir transporteur inconnu […] on a les bordereaux ») un bordereau
    // EXISTE pour cette vente (e-mail reçu, étiquette captée, PDF purgé compris) : sans transporteur lu, la ligne dit « à identifier »,
    // jamais « pas encore généré ».
    bordExiste: !!f.bordExiste || !!f.pdf || !!f.imprime,
    // (21 déc., moment 8 « bordereau capté par e-mail ») l'instant où SON bordereau est arrivé (e-mail reçu ou étiquette captée),
    //    lu par l'écran ; null = pas su ⇒ jamais « Nouveau » (src/vu/nouveaute.js, genre « expedier »).
    bordLe: f.pdf ? tempsVente(f.bordLe) : null, bordSuivi: str(f.bordSuivi),
    vendueLe: tempsVente(f.vendueLe),   // (9 déc., v4 07) « Vendue le … » : la date de la VENTE seule, jamais celle du bordereau
    annonce: annonceDe(f.annonce),   // (2 déc.) 'reliee' (identité automatique) · 'attente' (Vinted pas encore lu) · '' (pas dit)
    achat: f.achat || null,   // (20 nov.) { relie, prix, ouvrir } : la colonne « Achat » (Relier), lue par l'écran ; null hors Vinted
    bordereau: etatBordereau({ pdf: !!f.pdf, imprime: !!f.imprime, autreSite }),
    coche: caseDeRangee(f.ligneLot || null, f.coches || null, !!f.lotEnLecture),
    echeance: (() => { const e = echeanceRangee(f.echeance || null, { estimee: !!f.limiteEstimee, presse: !!f.presse });
      // (21 déc., Julien : « pour les ventes, pour les délais d'expédition ») l'anneau se remplit de la VENTE à la limite : l'instant
      // de la limite (`limiteAt`, la règle api/_lib/limite-envoi.js, heure de Paris) et la date de vente LUE ; rien de lu ⇒ null.
      if (!e) return e;
      const fin = Number(f.limiteAt); const debut = tempsVente(f.vendueLe) ?? tempsVente(f.t);
      return { ...e, finMs: Number.isFinite(fin) && fin > 0 ? fin : null, debutMs: debut != null ? debut : null }; })(),
    // (9 déc., lot ebay-heure-delai) eBay : le compte à rebours jusqu'à la date LUE chez eBay (`delaiEnvoiEbay`, posé par
    // l'écran) — `{ texte, ms, passe, lu }` ; une date pas lue garde `lu:false` et le texte « — ». Les autres sites : null.
    delai: f.delai && typeof f.delai.texte === 'string' ? { texte: f.delai.texte, ms: Number.isFinite(f.delai.ms) ? f.delai.ms : null, passe: !!f.delai.passe, lu: !!f.delai.lu } : null,
    place: placeDeRangee(f.place || null),
    vendueIlYa: Number.isFinite(f.attente) ? f.attente : null,
    depose: !!f.depose,
    // (28 nov., « expédié sans l'extension ») la liste des ventes de SON compte a plus de 24 h : « à envoyer » n'est pas sûr.
    // (28 nov., boutons-donnees) + LE COMPTE et l'ÂGE de la lecture : l'écran le dit UNE fois en tête (par compte), jamais sur chaque rangée (§7).
    aConfirmer: (() => { const n = (f.notes || []).find((x) => x && x.cle === 'a-confirmer'); return n ? { compte: str(n.compte), heures: Number.isFinite(n.heures) ? n.heures : null } : null; })(),
    notes: (f.notes || []).filter((n) => n && n.cle && str(n.texte)),   // ambre : N° de l'e-mail ≠ N° de la vente, imprimé sans N°…
    fiche: f.fiche || null,     // les `data-fl-*` de la rangée (src/ficheLigne.js) : l'identité qui ouvre SA fiche
    detail: f.detail || null,   // ce que le détail montre (vendu, pour toi, étapes…) — rempli par l'écran
    gestes: f.gestes || {},
    // (17 déc., lot-annule) un e-mail d'annulation NON RELIÉ qui pourrait être celui de cette vente (suggestion, rien retiré)
    annulEmail: Array.isArray(f.annulEmail) && f.annulEmail.length ? f.annulEmail : null,
    preuve: preuveDe(f.preuve, str(f.site) || 'vinted'),   // (9 déc.) la « Photo du colis » de CETTE vente
    // (11 déc., lot ebay-tout-dans-vrm) eBay : SA commande (n° lu, compte) — « Annuler la commande » dans la fiche. Rien d'autre.
    ebayCommande: f.ebayCommande && str(f.ebayCommande.orderId) ? { orderId: str(f.ebayCommande.orderId), compte: str(f.ebayCommande.compte) || 'principal',
      // (1er janv. 2027) où part ce colis, LU dans la commande : hors UE (douane), point relais, authentificateur d'eBay (src/ebay/EnvoiHorsUE.jsx `AvantDePosterEbay`)
      colis: f.ebayCommande.colis || null } : null,
  };
}

// UNE RANGÉE « EN ROUTE » : le colis parti et ses QUATRE étapes, cochées sur preuve (`lues`, src/ventesVerre.js).
export function rangeeRoute(f = {}) {
  return {
    cle: str(f.cle), site: str(f.site) || 'vinted', tx: str(f.tx), compte: str(f.compte), acheteur: str(f.acheteur), acheteurPhoto: photoAcheteur(f.acheteurPhoto), compteCle: str(f.compteCle),   // (5 déc.) ; (11 déc.) la photo de l'acheteur
    conv: convDe(f.conv),   // (17 déc.) la conversation de la vente (identité de l'acheteur)
    num: str(f.num), titre: str(f.titre), taille: str(f.taille), marque: str(f.marque), photo: typeof f.photo === 'string' && f.photo ? f.photo : null,
    // (30 déc., v18-lotapp) une vente en LOT lue partie : la rangée « En route » et sa fiche montrent SES articles (comme « À envoyer »).
    lot: f.lot && f.lot.lu && Array.isArray(f.lot.articles) && f.lot.articles.length > 1 ? f.lot : null, relierLot: typeof f.relierLot === 'function' ? f.relierLot : null,
    prix: str(f.prix), pourToi: !!f.pourToi && !!str(f.prix),
    // (31 déc., v19-ventes) le montant de la rangée en nombre, comme `rangeeEnvoyer` : « En route · 30 · 1 770 € en attente ».
    eur: Number.isFinite(f.eur) && f.eur > 0 ? f.eur : null, horsTotaux: f.horsTotaux === true, autreDevise: f.autreDevise && f.autreDevise.devise && Number(f.autreDevise.v) > 0 ? f.autreDevise : null,
    vendueLe: tempsVente(f.vendueLe),
    etapes: etapesRoute(f.lues || {}),
    etat: { texte: str(f.etat), ambre: !!f.etatAmbre },
    annonce: annonceDe(f.annonce),   // (2 déc.)
    transporteur: str(f.transporteur), transporteurCle: str(f.transporteurCle), t: tempsVente(f.t), achat: f.achat || null, suivi: str(f.suivi), lienSuivi: str(f.lienSuivi),
    bordExiste: true,   // (19 déc.) une vente en route a eu son bordereau
    fiche: f.fiche || null, detail: f.detail || null, gestes: f.gestes || {},
    preuve: preuveDe(f.preuve, str(f.site) || 'vinted'),   // (9 déc.) la « Photo du colis » se revoit une fois parti
    // (24 nov., lot suivi-ventes) la piste de l'envoi (api/_lib/suivi-envoi.js), dessinée par le détail ; null sinon.
    envoi: f.envoi && f.envoi.parcours ? f.envoi : null,
  };
}

// L'ÉCART NOMMÉ sous le grand chiffre (« 6 cochés pour l'impression · 15 sans bordereau · 3 imprimés, à déposer ») :
// compté sur les RANGÉES (les colis du nombre publié) ; `coches` = ce qui part (`resumeLot(...).partent`).
export function ecartNomme(rangs, coches) {
  let sans = 0, imprimes = 0;
  for (const r of rangs || []) { if (!r) continue; if (r.bordereau === 'attente') sans++; else if (r.bordereau === 'imprime') imprimes++; }
  return { coches: Number.isFinite(coches) && coches > 0 ? coches : 0, sans, imprimes };
}

// LA RECHERCHE : les rangées qui CONTIENNENT le texte tapé (N°, titre, taille, acheteur, compte, transporteur, suivi).
export function filtrerRangs(rangs, q) {
  const cle = cleRecherche(q);
  if (!cle) return rangs || [];
  // (30 déc., v18-lotapp) une vente en lot se trouve aussi par le N°, le titre ou la taille de CHACUN de ses articles.
  const arts = (r) => (r && r.lot && Array.isArray(r.lot.articles) ? r.lot.articles : []);
  return (rangs || []).filter((r) => contientRecherche(cle, { num: r.num, textes: [r.titre, r.taille, r.acheteur, r.compte, r.transporteur, r.suivi, r.etat && r.etat.texte, ...arts(r).flatMap((a) => [a.titre, a.taille])] })
    || arts(r).some((a) => a.num && contientRecherche(cle, { num: a.num, textes: [] })));
}

// LE DÉTAIL À L'ORDINATEUR : la rangée choisie si elle est encore dans la liste, sinon AUCUNE (l'état vide dessiné de la
// coque) — jamais une autre vente montrée à la place de celle qu'il a touchée.
export function rangChoisi(rangs, cle) {
  const c = str(cle);
  return c ? ((rangs || []).find((r) => r && r.cle === c) || null) : null;
}

// LE PLEIN « Imprimer N bordereaux » : N = les ventes cochées qui partent (`nC`) + les retours cochés (`nR`) ;
// rien de coché ⇒ indisponible AVEC sa raison (`raison`), jamais un bouton mort.
// (12 déc., bancs-impression) `pret` : le PDF du lot par défaut est déjà préparé (le toucher l'ouvre dans le geste, iPhone) — le
// repère `data-impr-pret` du bouton d'avant, perdu au passage au v4 (aucun changement visible).
export function pleinImprimer({ nC = 0, nR = 0, occupe = false, total = 0, pret = false } = {}) {
  const n = Math.max(0, nC) + Math.max(0, nR);
  return { n, nVentes: Math.max(0, nC), nRetours: Math.max(0, nR), occupe: !!occupe, dispo: n > 0 && !occupe, pret: !!pret && n > 0,
    raison: n > 0 ? '' : total > 0 ? 'rien-coche' : 'aucun-bordereau' };
}

// (28 déc., v18) Le lien vers LA conversation d'une vente Vinted (n° de conversation + compte de la vente) ; '' si l'un manque.
export function lienConvVente(r) {
  const conv = convDe(r && r.conv); const m = /^vinted:(\d{1,20})$/.exec(str(r && r.compteCle));
  return conv && m ? '?' + new URLSearchParams({ tab: 'messages', cible: 'conv', conv, compte: m[1] }) : '';
}
