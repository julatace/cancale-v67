// ═══════════════════════════════════════════════════════════════════════════
// « PEUT-ON AGIR SUR CE COMPTE ? » — LA porte commune de tous les gestes de l'app (24 nov., lot agir-si-connecte)
// ═══════════════════════════════════════════════════════════════════════════
// Julien, 24 nov. : « Je vais devoir répondre à mes messages, republier dans l'application, faire absolument tout si
// l'extension est connectée. Si l'extension n'est pas connectée sur un compte, on peut voir les données mais on ne peut
// pas agir dessus. »  (Remplace, pour l'app, le « toute action dans le panneau » du 20 nov.)
//
// Règle PURE : aucune lecture, aucun rendu, aucune langue. Rend, pour (site, compte, geste) :
//   { ok: true,  voie: 'ici' | 'distance' | 'api', par }          — le geste peut partir, et par où ;
//   { ok: false, raison, cle, vars, geste }                         — LECTURE SEULE : la raison (code), sa phrase
//                                                                     (`agir.raison.*`) et LE geste (`agir.geste.*`).
// Les données restent TOUJOURS visibles : la porte ne cache rien, elle n'éteint que les boutons d'action.
//
// QUAND « ok » (Vinted, Leboncoin, Vestiaire) — toutes les conditions, sinon lecture seule :
//   1. le compte est une IDENTITÉ (uid Vinted, id Leboncoin, id Vestiaire) — jamais un nom ressemblant (§5) ;
//   2. une extension CONNECTÉE À CE COMPTE VRM a vu CE compte vendeur comme compte d'un de SES onglets RÉCEMMENT :
//        · voie 'ici' — l'extension de CE navigateur (pont vivant, branchée à CE compte VRM : `etatNavigateur` = ok/maj)
//          a ce compte dans son onglet : Vinted par le cookie lu à l'instant (`ext.etat.vinted.uid`), Leboncoin et
//          Vestiaire par la présence de CE navigateur (`presence_{appareil}`, < 3 min, compte privé de l'onglet) ;
//        · voie 'distance' — un AUTRE navigateur du vendeur (son ordinateur, « À distance », 22 nov., décision de
//          Julien) est allumé (< 3 min) avec ce compte dans son onglet, et le geste a son équivalent dans la file
//          `cmd_dist_*` (ADIST_GESTES : répondre, offres Vinted, baisse de prix, masquer, republier, bordereau). Les
//          lignes `presence_*` sont SES lignes (RLS, `owner`) : l'extension qui les écrit est connectée à CE compte VRM ;
//   3. cette extension SAIT le geste : sa version ≥ la capacité (`EXT_CAPACITES`, jamais une version écrite ici) ; à
//      distance, ≥ `adistance` aussi. Version illisible = « pas su » = non ;
//   4. elle n'est ni DÉPASSÉE (`depassee`, 5.448) ni ARRÊTÉE sur ce site (`arret` captcha / pause / session, 5.448,
//      daté de moins de 30 min), et « Tout arrêter » n'est pas posé.
// « Pas su » (lecture en cours, lecture ratée, rien publié) ne vaut JAMAIS « ok » (§5, §8).
// eBay : l'API officielle, rien à voir avec l'extension — la porte lit SON jeton (true · false · null pas su).
//
// Ce que la porte ne fait PAS : remplacer les garde-fous de l'extension. Au moment du geste, l'extension revérifie le
// compte de l'onglet (garde / gardeStricte), le plafond de 50/h (réserve 5), une requête à la fois, la pause 429/403,
// l'ordre de la republication (coffre → brouillon → suppression → en ligne) — §3. La porte dit seulement, AVANT, si le
// bouton a une chance d'aboutir, et n'envoie rien quand la réponse est non.
// Exécutée par scripts/audit-agir-si-connecte.cjs (50 comptes aux mêmes titres, A connecté, B non).
// ═══════════════════════════════════════════════════════════════════════════
import { etatNavigateur, cmpVersion } from '../extension/peutFaire.js';
import { ADIST_GESTES, ADIST_ALLUME_MS } from '../aDistance.js';
import { crGesteAppInterdit } from '../compteRestreint.js';
import { etatSecours, secoursCoupeGestes } from '../secours/regle.js';

export const SITES_AGIR = ['vinted', 'leboncoin', 'vestiaire', 'ebay'];
export const ARRET_RECENT_MS = 30 * 60000;
export const NOMS_SITES_AGIR = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay' };

// LES GESTES de l'app, par site : la capacité exigée (clé d'EXT_CAPACITES) et l'équivalent « à distance » (ou null :
// le geste ne part que du panneau de l'extension de CE navigateur).
export const GESTES_AGIR = Object.freeze({
  vinted: Object.freeze({
    repondre: { cap: 'messagerie', dist: 'repondre' },
    // (23 déc., ext. 5.784 `photomessage`) SES photos dans une conversation (la commande `photo`, les requêtes de la page) ; une
    //    extension plus ancienne refuserait la commande : jamais promis (`capExigee` : « Mets l'extension à jour »).
    photo: { cap: 'photomessage', dist: 'photo', distCap: 'photomessage', capExigee: true },
    offre: { cap: 'messagerie', dist: 'accepter' },        // refuser · contre-offre (même capacité, même voie)
    // 5.463 (`accepteroffre`, 29 nov.) : ACCEPTER depuis les messages — l'extension ouvre la conversation, touche « Accepter » de
    //    Vinted, le VOIT accepté, et passe la garde du prix à la main ; une extension plus ancienne ne le promet pas.
    accepter: { cap: 'accepteroffre', dist: 'accepter', distCap: 'accepteroffre' },
    // 5.472 (`contreoffrepage`, 30 nov.) : la CONTRE-OFFRE au niveau d'« Accepter » (CETTE offre relue, offre changée, vendue
    //    ailleurs, garde du prix, une tentative, « fait » sur preuve) ; une extension plus ancienne ne le promet pas.
    contre: { cap: 'contreoffrepage', dist: 'contreOffre', distCap: 'contreoffrepage' },
    // 5.474 (`offreacheteur`, 1er déc. — Julien : « faire une offre depuis l'extension […] et pareil dans vrm ») : SON « Faire une
    //    offre » à l'acheteur d'une conversation (aucune offre reçue en attente) — l'extension relit le fil, tape SON prix dans
    //    « Faire une offre » de Vinted, touche « Proposer », la VOIT partie ; une extension plus ancienne ne le promet pas.
    offrir: { cap: 'offreacheteur', dist: 'contreOffre', distCap: 'offreacheteur' },
    favoris: { cap: 'favoris', dist: 'favoris', distCap: 'favorisdistance' },   // 5.453.1 : avant, la commande « favoris » ne choisissait jamais rien (distFavoris)
    // 5.560 (`favorispilote`, 5 déc.) : piloter DEPUIS VRM l'envoi aux favoris de CE compte (SA pause, SA reprise, « Tout arrêter »),
    //    et le suivre en direct (la présence de l'ordinateur) ; une extension plus ancienne ne le promet pas (« Mets l'extension à jour »).
    favorisPilote: { cap: 'favorispilote', dist: 'favorisPilote', distCap: 'favorispilote' },
    // 23 déc. (ext. 5.778 `pausetout`, Julien : « Les 8 ») : « Tout mettre en pause » / « Reprendre » — toutes les écritures de l'extension
    //    de l'ordinateur qui a CE compte dans son onglet (rien ne part chez Vinted) ; une extension plus ancienne ne le promet pas.
    pauseTout: { cap: 'pausetout', dist: 'pauseTout', distCap: 'pausetout' },
    republier: { cap: 'republierpage', dist: 'republier' },
    // 5.657 (`repubmodes`, 15 déc. — Julien : « soit de en ligne à brouillon, soit de en ligne à en ligne ») : « En ligne →
    //    brouillon » (le brouillon seul, l'ancienne reste en ligne) et SA validation (l'ancienne retirée, puis le brouillon en
    //    ligne) — la commande `republier` avec son `mode` ; une extension plus ancienne ignorerait le mode et SUPPRIMERAIT
    //    l'ancienne : jamais promis avant la 5.657 (« Mets l'extension à jour »).
    republierBrouillon: { cap: 'repubmodes', dist: 'republier', distCap: 'repubmodes' },
    // 5.705 (`repubchoix`, 18 déc. — Julien : « publier tout de suite », « brouillon puis en ligne », « laisser en brouillon ») :
    //    la commande `republier` avec le mode « vite » (mise en ligne après 45–75 s au hasard) ou « horsligne » (coffre →
    //    brouillon → suppression, rien en ligne) ; une extension plus ancienne ignorerait le mode : jamais promis avant la 5.705.
    republierChoix: { cap: 'repubchoix', dist: 'republier', distCap: 'repubchoix' },
    // (22 déc., cloud-annonces, ext. `remiseenvente` — Julien : « Remettre en ligne marche même après une vente ») : la commande
    //    `republier` mode « remise » ⇒ `recreerVinted` + `dupliquer` (l'annonce vendue n'est jamais supprimée), refusée par l'extension
    //    si la lecture complète du compte la montre encore en ligne. Une extension sans elle refuserait le mode : jamais promis
    //    (`capExigee` : pas de version servie en repli tant que `EXT_CAPACITES` ne la porte pas).
    remettreEnVente: { cap: 'remiseenvente', dist: 'republier', distCap: 'remiseenvente', capExigee: true },
    // 5.740 (`repubretouches`, 20 déc. — Julien : « retoucher moi-même ») : la commande `republier` avec SON plan des photos (vues,
    //    gardées, ordre, retouches) ; une extension plus ancienne l'ignorerait et enverrait les photos d'origine : jamais promis.
    republierPhotos: { cap: 'repubretouches', dist: 'republier', distCap: 'repubretouches' },
    // 5.740 (`repubreglages`, 20 déc. — le panneau complet) : la commande `republier` avec SES réglages (titre, prix − / + %, délai) ;
    //    une extension plus ancienne les ignorerait (titre et prix d'origine, en silence) : jamais promis.
    republierReglages: { cap: 'repubreglages', dist: 'republier', distCap: 'repubreglages' },
    supprimer: { cap: 'supprimervinted', dist: 'supprimer', distCap: 'repubmain' },   // 5.483 : l'ancienne d'une republication à la main, SON clic « sans retour »
    baisser: { cap: 'baisseprix', dist: 'prix' },
    prix: { cap: 'baisseprix', dist: null },               // changer / remettre un prix (une hausse ne part jamais par la file)
    masquer: { cap: 'masquercarte', dist: 'masquer' },
    // 5.569 (`modifannonce`, 7 déc. — Julien : « tu fais tout pareil » que Vintex) : MODIFIER une annonce (prix, titre,
    //    description, couleurs) EN PLACE par la séquence de la page vinted.fr ; une extension plus ancienne ne le promet pas.
    modifier: { cap: 'modifannonce', dist: 'modifier', distCap: 'modifannonce' },
    retirerPhoto: { cap: 'retirerphotoetiquette', dist: 'modifier', distCap: 'retirerphotoetiquette' },   // (26 déc., tiroir « Modifier ») la MÊME commande `modifier`, avec UNE photo retirée : une extension plus ancienne ne la connaît pas
    vacances: { cap: 'vacances', dist: 'vacances', distCap: 'agirtout' },   // 5.783 (`vacancespage`) : le même chemin que le panneau (requêtes de la page apprises, sinon l'interrupteur)
    // 5.783 (`lotgroupe`, 23 déc. — Julien : « vas-y fais tout ») : SON « Envoyer le lot » depuis Favoris, par l'extension de CE
    //    compte (le chemin du panneau, tout recalculé) ; une extension plus ancienne ne le promet pas.
    // 5.828 (`confirmerachat`) : « Tout est conforme » d'UN achat reçu (l'argent part au vendeur), SA confirmation ; relu avant d'être dit fait.
    confirmerAchat: { cap: 'confirmerachat', dist: 'confirmerAchat', distCap: 'confirmerachat', capExigee: true },
    lot: { cap: 'lotgroupe', dist: 'lot', distCap: 'lotgroupe', capExigee: true },
    creer: { cap: 'creervinted', dist: 'creer', distCap: 'agirtout' },
    // 5.770 (`remettreretour`, 22 déc.) : remettre en vente un RETOUR depuis le coffre (le moteur en `dupliquer`, l'annonce vendue
    //    jamais supprimée) ; une extension plus ancienne ne connaît pas la commande : jamais promis avant la 5.770.
    remettre: { cap: 'remettreretour', dist: 'remettre', distCap: 'remettreretour' },
    publier: { cap: 'creervinted', dist: 'creer', distCap: 'agirtout' },
    bordereau: { cap: 'commande', dist: 'bordereau' },
    automatisations: { cap: 'panneaucomplet', dist: null },
    // 5.589 (`vintedfile`, 9 déc. — atelier « Publier sur N sites ») : la tâche Vinted de la file par site (`vrm_aussi_file`),
    //    lancée par l'extension (ce Chrome ou l'ordinateur allumé) qui a CE compte dans son onglet — par le dépôt existant.
    publierfile: { cap: 'vintedfile', dist: null, distCap: 'vintedfile', fileSite: true },
  }),
  leboncoin: Object.freeze({
    repondre: { cap: 'lbcrepondre', dist: 'repondre' },
    // 5.466 (`lbcaccepteroffre`, 30 nov., Julien : « fait pareil pour leboncoin ») : ACCEPTER / REFUSER une offre depuis les
    //    messages — l'extension ouvre la conversation, touche le vrai bouton de Leboncoin (appris de SON geste) et le VOIT fait.
    accepter: { cap: 'lbcaccepteroffre', dist: 'accepter', distCap: 'lbcaccepteroffre' },
    offre: { cap: 'lbcaccepteroffre', dist: 'refuser', distCap: 'lbcaccepteroffre' },   // refuser (même capacité, même voie)
    contre: { cap: 'lbccontreoffre', dist: 'contreOffre', distCap: 'lbccontreoffre' },   // 5.472 : la contre-offre, apprise de SON geste
    baisser: { cap: 'lbcprix', dist: 'prix' },
    prix: { cap: 'lbcprix', dist: null },
    pause: { cap: 'lbcinterface', dist: 'pause', distCap: 'agirtout' },
    supprimer: { cap: 'lbcsupprime', dist: 'supprimer', distCap: 'agirtout' },
    republier: { cap: 'lbcrepublier', dist: null },   // 5.539 (4 déc.) : par le panneau seulement — copie gardée avant la suppression, même N°
    republierseul: { cap: 'lbcrepubseul', dist: null },   // 5.640 (12 déc.) : même geste, article SANS annonce Vinted — copie prise sur l'annonce Leboncoin relue
    // `repubretoucheslbc` (21 déc. — Julien : les retouches de « Republier » aussi sur Leboncoin) : SON plan des photos, rangé dans VRM,
    //    relu et posé sur la copie par le panneau ; une extension plus ancienne l'ignorerait (photos d'origine, en silence) : jamais promis.
    republierPhotos: { cap: 'repubretoucheslbc', dist: null },
    publier: { cap: 'publication', dist: 'publier', distCap: 'agirtout' },
    favoris: { cap: 'lbcecrireinteresses', dist: null },
    automatisations: { cap: 'panneaucomplet', dist: null },
    publierfile: { cap: 'aussifile', dist: null, distCap: 'aussifile', fileSite: true },   // 9 déc. : la file par site (5.472)
    // 17 déc. (« Vendre partout, 1 fiche », ext. 5.677.0 `partoutfiche`) : la même file, pour la fiche « partout » d'un article déjà en ligne
    //   (`vrm_partout_fiches`) — une extension plus ancienne ne la retrouverait pas (la tâche s'arrêterait, rien ne part) : elle n'est pas promise.
    publierpartout: { cap: 'partoutfiche', dist: null, distCap: 'partoutfiche', fileSite: true },
  }),
  vestiaire: Object.freeze({
    repondre: { cap: 'vcrepondre', dist: 'repondre' },
    offre: { cap: 'vcoffrerepondre', dist: 'offre', distCap: 'agirtout' },
    // 5.467 (`vcaccepteroffre`, 30 nov.) : ACCEPTER / REFUSER par la page de Vestiaire — l'extension ouvre l'offre dans son onglet
    //    de travail, touche le vrai bouton, le VOIT fait ; une extension plus ancienne ne le promet pas (bouton éteint, dit).
    accepter: { cap: 'vcaccepteroffre', dist: 'offre', distCap: 'vcaccepteroffre' },
    contre: { cap: 'vccontreoffre', dist: 'offre', distCap: 'vccontreoffre' },   // 5.472 : la contre-offre par la PAGE (plus de requête rejouée)
    baisser: { cap: 'vcprix', dist: 'prix' },
    prix: { cap: 'vcprix', dist: null },
    publier: { cap: 'vcpublier', dist: null },
    supprimer: { cap: 'vcsupprime', dist: null },   // 5.539 (4 déc.) : par le panneau, le geste APPRIS de SA suppression à la main
    favoris: { cap: 'vcaimes', dist: 'aimes', distCap: 'agirtout' },
    automatisations: { cap: 'panneaucomplet', dist: null },
    publierfile: { cap: 'aussifile', dist: null, distCap: 'aussifile', fileSite: true },   // 9 déc. : la file par site (5.472)
    // 17 déc. (« Vendre partout, 1 fiche », ext. 5.677.0 `partoutfiche`) : la même file, pour la fiche « partout » d'un article déjà en ligne
    //   (`vrm_partout_fiches`) — une extension plus ancienne ne la retrouverait pas (la tâche s'arrêterait, rien ne part) : elle n'est pas promise.
    publierpartout: { cap: 'partoutfiche', dist: null, distCap: 'partoutfiche', fileSite: true },
  }),
});

const str = (v) => String(v == null ? '' : v).trim();
const versionOk = (v) => /^\d{1,3}\.\d{1,4}\.\d{1,4}$/.test(str(v));
export function compteValide(site, c) {
  const x = str(c);
  if (site === 'vinted') return /^\d{1,20}$/.test(x);
  if (site === 'leboncoin') return /^[0-9a-z_-]{1,64}$/i.test(x.replace(/^lbc-account:/i, ''));
  if (site === 'vestiaire') return /^[\w-]{1,40}$/.test(x);
  if (site === 'ebay') return /^[\w.-]{1,64}$/.test(x);
  return false;
}
const idCompte = (site, c) => (site === 'leboncoin' ? str(c).replace(/^lbc-account:/i, '') : str(c));

// Le navigateur ICI peut-il porter un geste ? (`etatNavigateur` de la page Extension : la même règle, §11)
function navIci(f) {
  try { const n = etatNavigateur({ ...f, telephone: false }); return { agit: n.code === 'ok' || n.code === 'maj', code: n.code }; } catch (_) { return { agit: false, code: 'passu' }; }
}

// Les 5.448 : la ligne `ext_appareil_{id}` du navigateur qui porterait le geste. Rend un code d'empêchement ou ''.
function empechement5448(f, id, site) {
  const rows = Array.isArray(f.appareils) ? f.appareils : [];
  const r = rows.find((x) => x && str(x.id).replace(/^ext_appareil_/, '') === str(id));
  if (!r) return '';
  if (String(r.depassee) === 'true') return 'depassee';
  const a = r.arret && typeof r.arret === 'object' ? r.arret : null;
  const at = a ? Number(a.at) : 0;
  const siteA = a ? ({ lbc: 'leboncoin', vc: 'vestiaire' }[str(a.site)] || str(a.site)) : '';
  if (a && at > 0 && f.maintenant - at < ARRET_RECENT_MS && (!siteA || siteA === site)) {
    const code = str(a.code);
    if (code === 'captcha') return 'captcha';
    if (code === 'pause') return 'pause';
    if (code === 'session') return 'session';
    if (code === 'version-depassee') return 'depassee';
  }
  return '';
}

// (27 déc., banc e2e-extension) La version à INSTALLER, dite au vendeur : celle qui est servie. Le seuil du geste (« installe la 5.336.0 »)
//    n'est plus téléchargeable nulle part ; il ne sert qu'à juger.
const versionAInstaller = (servie, exige) => (versionOk(servie) && cmpVersion(str(servie), exige) > 0 ? str(servie) : exige);
const non = (raison, vars = {}, geste = null) => ({ ok: false, lecture: true, raison, cle: 'agir.raison.' + raison, vars, geste });

// f = {
//   maintenant, attendue, capacites, moi, ext (faitsExtensionApp), brancheEnCours,
//   presences: undefined (on lit) | null (pas su) | [adistPresence],
//   appareils: undefined | null | [lignes ext_appareil_* : { id, depassee, arret }],
//   toutArrete: { on, at, vacances } | null,
//   ebay: { [compte]: true | false | null } | undefined,
//   noms: { [site]: { [id]: nom } }   — pour la phrase (« Connecte l'extension sur shop_x »).
//   restrictions: { [uid Vinted]: { sorte: 'restreint' | 'suspendu' | 'banni', jusqua, date } } | undefined (5.553).
// }
// `par` : 'file' — le geste partira par la file `cmd_dist_*` (même depuis CE navigateur) ⇒ il exige aussi `adistance` ;
//         'panneau' — il s'ouvre dans le panneau de l'extension de CE navigateur ⇒ seule la voie 'ici' compte ;
//         ''  — l'une ou l'autre (le badge du compte).
export function peutAgir(f, { site, compte, geste, par = '' } = {}) {
  const file = par === 'file';
  const F = f || {};
  const maintenant = Number(F.maintenant) || Date.now();
  const s = str(site);
  const nom = (F.noms && F.noms[s] && F.noms[s][idCompte(s, compte)]) || idCompte(s, compte) || '—';
  const base = { compte: nom, site: NOMS_SITES_AGIR[s] || s };
  if (!SITES_AGIR.includes(s)) return non('site', base);
  // (31 déc., v19) HORS LIGNE d'abord, sur tous les sites : la présence de l'extension, relue de l'appareil, pouvait encore dire « connectée »
  // et le bouton paraissait marcher. Éteint, avec la vraie raison ; il se rallume seul au retour (src/horsLigneRegle.js).
  if (F.horsLigne === true) return non('hors-ligne', base);

  // eBay : l'API officielle, gardée par SON jeton (jamais l'extension).
  if (s === 'ebay') {
    if (!compteValide('ebay', compte)) return non('compte', base, 'ouvrir-comptes');
    const j = F.ebay && typeof F.ebay === 'object' ? F.ebay[str(compte)] : undefined;
    if (j === true) return { ok: true, voie: 'api', par: null };
    if (j === 'expire') return non('ebay-expire', base, 'reconnecter-ebay');   // (24 nov., lot agir-tout) jeton expiré ⇒ « Reconnecter eBay »
    if (j === false) return non('ebay-jeton', base, 'relier-ebay');
    return non('ebay-passu', base, null);
  }

  const g = GESTES_AGIR[s][str(geste)];
  if (!g) return non('geste', base);
  // 1. L'identité du compte. Le joker '*' (« le compte de l'onglet, quel qu'il soit ») n'est permis qu'au PANNEAU de
  //    l'extension de CE navigateur (et aux réglages « automatisations ») : c'est elle qui agit, au nom du compte de
  //    SON onglet, et sa garde refuse une annonce d'un autre compte. Jamais par la file (un compte nommé, toujours).
  const joker = str(compte) === '*' && (str(geste) === 'automatisations' || par === 'panneau');
  if (!joker && !compteValide(s, compte)) return non('compte', base, 'ouvrir-comptes');
  const id = joker ? '*' : idCompte(s, compte);
  // (1er janv. 2027) L'arrêt posé PAR le mode vacances ne ferme pas le geste « vacances » lui-même (la règle de l'extension,
  // `arretEstVacances`) : sinon « Je suis rentré » n'envoyait rien et les comptes restaient fermés. Un « Tout arrêter » posé à part le ferme.
  if (F.toutArrete && F.toutArrete.on === true && !(str(geste) === 'vacances' && F.toutArrete.vacances === true)) return non('tout-arrete', base, 'reprendre');
  // (22 déc., mode secours — src/secours/regle.js) Vinted a changé une page OÙ l'extension agit (elle a refusé un geste faute de
  // trouver ce qu'elle attendait, il y a moins de 30 min) : AUCUN geste Vinted ne part, sur aucun compte — lecture claire. Ça
  // reprend seul quand l'arrêt vieillit ; rien n'est contourné.
  if (s === 'vinted' && secoursCoupeGestes(etatSecours({ rows: F.appareils, maintenant }))) return non('page-vinted', base, null);
  // (5 déc., ext. 5.553) Vinted a RESTREINT, suspendu ou bloqué CE compte (`panel_comptes_etat`, src/compteRestreint.js) :
  // ce que Vinted interdit (vendre, publier, modifier…) est éteint, avec la raison et la date ; répondre reste permis.
  // `F.restrictions` : { [uid]: { sorte, jusqua, date } } — absent ou pas su ⇒ rien n'est refusé sur un doute.
  if (s === 'vinted' && !joker && F.restrictions && typeof F.restrictions === 'object') {
    const rs = F.restrictions[id];
    if (rs && crGesteAppInterdit(rs.sorte, geste)) {
      const v = { ...base, date: str(rs.date) };
      if (rs.sorte === 'restreint') return rs.date ? non('compte-restreint', v, null) : non('compte-restreint-sans-date', v, null);
      if (rs.sorte === 'suspendu') return non('compte-suspendu', v, null);
      return non('compte-banni', v, null);
    }
  }

  const caps = F.capacites || {};
  // (22 déc., cloud-annonces) `capExigee` : une capacité que la table ne connaît pas encore (le train de l'extension lui donne sa
  //    version) ne retombe PAS sur la version servie — le geste reste éteint (« Mets l'extension à jour »), jamais promis.
  const exige = caps[g.cap] || (g.capExigee ? '9999.0.0' : F.attendue) || '9999.0.0';
  // Le geste par la file : `adistance`, et la version où CE geste est entré dans la file (`distCap`, 5.450).
  const exigeDist = [caps.adistance || '9999.0.0', g.distCap ? (caps[g.distCap] || '9999.0.0') : '0.0.0'].sort(cmpVersion).pop();
  const presences = F.presences;
  const ext = F.ext || {};
  const nav = navIci(F);
  const appareilIci = str(ext.etat && ext.etat.ici && ext.etat.ici.appareil);
  const tient = (p) => p && Array.isArray(p.comptes) && p.comptes.some((c) => c && c.site === s && (joker || idCompte(s, c.id) === id));

  // 2a. ICI : l'extension de CE navigateur, branchée à CE compte VRM, a ce compte dans son onglet.
  let ici = false;
  if (nav.agit) {
    if (s === 'vinted') {
      const u = str(ext.etat && ext.etat.vinted && ext.etat.vinted.uid);
      ici = !!u && (joker || u === id) && !(ext.etat && ext.etat.vintedPasSu);
    }
    if (!ici && appareilIci && Array.isArray(presences)) {
      const p = presences.find((x) => x && x.id === appareilIci);
      ici = !!(p && p.allume && tient(p));
    }
  }
  if (ici) {
    const ver = str(ext.version);
    if (!versionOk(ver)) return non('version-passu', base, 'mettre-a-jour');
    if (cmpVersion(ver, exige) < 0) return non('retard', { ...base, version: ver, attendue: versionAInstaller(F.attendue, exige) }, 'mettre-a-jour');
    if (file && (!g.dist || cmpVersion(ver, exigeDist) < 0)) return non(g.dist ? 'retard' : 'ici-seulement', { ...base, version: ver, attendue: versionAInstaller(F.attendue, exigeDist), ou: '' }, 'mettre-a-jour');
    const e = empechement5448(F, appareilIci, s);
    if (e) return non(e, base, e === 'depassee' ? 'mettre-a-jour' : 'ouvrir-site');
    const pIci = Array.isArray(presences) ? presences.find((x) => x && x.id === appareilIci) : null;
    return Object.assign({ ok: true, voie: 'ici', par: { id: appareilIci, ici: true } }, serveurPret(pIci, s, id, base.compte));
  }

  // 2b. À DISTANCE : un autre navigateur du vendeur, allumé, a CE compte dans son onglet.
  if (par === 'panneau') {
    if (nav.agit && s === 'vinted' && str(ext.etat && ext.etat.vinted && ext.etat.vinted.login)) return non('autre-compte', { ...base, autre: str(ext.etat.vinted.login) }, 'ouvrir-site');
    if (!nav.agit) return non(ext.present ? 'nav-' + (['retard', 'maj', 'vrm', 'autre-vrm', 'muette', 'plusieurs', 'perime'].includes(nav.code) ? nav.code : 'autre') : 'ici-absente', base, nav.code === 'vrm' || nav.code === 'autre-vrm' ? 'brancher' : nav.code === 'retard' ? 'mettre-a-jour' : 'ouvrir-site');
    if (s !== 'vinted' && presences === undefined) return non('lecture', base);
    if (s !== 'vinted' && !Array.isArray(presences)) return non('passu', base, 'reessayer');
    return non('pas-ouvert', base, 'ouvrir-site');
  }
  if (presences === undefined) return non('lecture', base);
  if (!Array.isArray(presences)) return non('passu', base, 'reessayer');
  const allumees = presences.filter((p) => p && p.allume && Number(p.atMs) > 0 && maintenant - Number(p.atMs) < ADIST_ALLUME_MS + 60000)
    .sort((a, b) => b.atMs - a.atMs);
  const avec = allumees.filter((p) => p.id !== appareilIci && tient(p));
  if (avec.length) {
    // `fileSite` (9 déc.) : le geste part par la file PAR SITE (`vrm_aussi_file`), que l'extension de l'ordinateur allumé lance
    // elle-même — pas par `cmd_dist_*` ; la version exigée est sa capacité (`distCap`).
    if (!g.fileSite && (!g.dist || !ADIST_GESTES[g.dist] || !ADIST_GESTES[g.dist].includes(s))) return non('ici-seulement', { ...base, ou: nomOrdi(avec[0]) }, 'ouvrir-site');
    const p = avec.find((x) => versionOk(x.ver) && cmpVersion(x.ver, exige) >= 0 && cmpVersion(x.ver, exigeDist) >= 0);
    if (!p) return non('retard', { ...base, version: versionOk(avec[0].ver) ? avec[0].ver : '?', attendue: versionAInstaller(F.attendue, [exige, exigeDist].sort(cmpVersion).pop()) }, 'mettre-a-jour');
    const e = empechement5448(F, p.id, s);
    if (e) return non(e, base, e === 'depassee' ? 'mettre-a-jour' : 'ouvrir-site');
    return Object.assign({ ok: true, voie: 'distance', par: { id: p.id, nav: p.nav, sys: p.sys, ici: false } }, serveurPret(p, s, id, base.compte));
  }
  // 3. Personne n'a ce compte ouvert : on dit pourquoi, et le geste.
  if (!nav.agit && (!allumees.length || ext.present)) {
    if (ext.present && nav.code !== 'ok' && nav.code !== 'maj') return non('nav-' + (['retard', 'maj', 'vrm', 'autre-vrm', 'muette', 'plusieurs', 'perime'].includes(nav.code) ? nav.code : 'autre'), base, nav.code === 'vrm' || nav.code === 'autre-vrm' ? 'brancher' : nav.code === 'retard' ? 'mettre-a-jour' : 'ouvrir-site');
    return non('aucune', base, 'ouvrir-site');
  }
  const autre = (nav.agit && s === 'vinted' && str(ext.etat && ext.etat.vinted && ext.etat.vinted.login))
    || ((allumees.flatMap((p) => p.comptes || []).find((c) => c && c.site === s) || {}).nom || '');
  if (autre) return non('autre-compte', { ...base, autre }, 'ouvrir-site');
  return non('pas-ouvert', base, 'ouvrir-site');
}

// 5.469 (« Mode ordinateur allumé », 28 nov.) : le profil qui porte ce compte Vinted a sa veille allumée et PRÊTE (ni
// déconnecté, ni en pause, ni en vérification) ⇒ « ordinateur allumé · compte X prêt » (`agir.serveur.pret`).
function serveurPret(p, site, id, nom) {
  const s = p && p.serveur;
  if (site !== 'vinted' || !s || s.on !== true || s.uid !== String(id) || s.deconnecte || !['pret', 'budget', ''].includes(String(s.code || ''))) return {};
  return { serveur: true, cle: 'agir.serveur.pret', vars: { nom } };
}
const NOMS_NAV = { chrome: 'Chrome', edge: 'Edge', opera: 'Opera', firefox: 'Firefox', orion: 'Orion', brave: 'Brave', arc: 'Arc' };
const NOMS_SYS = { mac: 'Mac', windows: 'Windows', linux: 'Linux', chromeos: 'Chromebook' };
export function nomOrdi(p) { return [NOMS_NAV[str(p && p.nav).toLowerCase()] || '', NOMS_SYS[str(p && p.sys).toLowerCase()] || ''].filter(Boolean).join(' · ') || 'Chrome'; }

// UN COMPTE en lecture seule ? Le badge par compte, là où vivent les actions : « lecture seule » si AUCUN geste de ce
// site n'est possible sur ce compte (la raison du premier).
export function etatCompteAgir(f, site, compte) {
  if (site === 'ebay') { const r = peutAgir(f, { site, compte, geste: 'x' }); return r.ok ? { lecture: false } : { lecture: true, raison: r }; }
  const gestes = Object.keys(GESTES_AGIR[site] || {});
  let premier = null;
  for (const g of gestes) { const r = peutAgir(f, { site, compte, geste: g }); if (r.ok) return Object.assign({ lecture: false, voie: r.voie }, r.serveur ? { serveur: true, cle: r.cle, vars: r.vars } : {}); if (!premier) premier = r; }
  return { lecture: true, raison: premier };
}
