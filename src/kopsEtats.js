// ═══════════════════════════════════════════════════════════════════════════
// L'ÉTAT D'UN ACHAT LU SUR L'OUTIL DE SES COMPTES D'ACHAT (7 déc., ext. 5.577 `kopscapte`) — module PUR
// ═══════════════════════════════════════════════════════════════════════════
// Julien (7 déc.) : « je veux vraiment que achat annuler en cour etc soit capter que tout soit parfait stp ».
// Chaque achat porte SON état exact, lu sur un CHAMP MACHINE, dans cet ordre :
//   1. le code de statut de l'outil (`codeStatut` : colonne « Statut (code) » du fichier, `status_key`… d'une réponse ;
//      un `status` écrit comme un code, ex. « ready_for_pickup ») — table EXACTE `CODES_OUTIL` ;
//   2. le code de statut Vinted (`statutCode` : colonne « Statut Vinted (code) », `vinted_status_code`…) — seulement les
//      codes déjà mesurés dans VRM (230 payée, 220 et ≥ 500 annulée / paiement échoué, 430 suspendue, 440 retour,
//      450 finalisée) ; un autre code ne dit rien ;
//   3. le statut AFFICHÉ (badge de la rangée, onglet de la liste, mot de Vinted) — table EXACTE `LIBELLES` : le libellé
//      entier, jamais un mot cherché dans une phrase.
// Rien de reconnu ⇒ « inconnu » (la valeur brute gardée pour être montrée et ajoutée à la table) : jamais rangé au hasard.
// L'état le plus FRAIS gagne (`etatLuLe`, la date de LECTURE) : un achat annulé puis rétabli est remis ; un annulé reste
// visible comme annulé (onglet « Annulées »), hors dépenses, hors « à recevoir », hors « à retirer ».
// ═══════════════════════════════════════════════════════════════════════════

export const ETATS_KOPS = Object.freeze(['en_cours', 'paye', 'envoye', 'transit', 'retirer', 'livre', 'termine', 'annule', 'rembourse', 'retour', 'litige', 'non_reclame']);

const sansAccent = (v) => String(v == null ? '' : v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// Un CODE : minuscules, sans accent, séparateurs ⇒ « _ » ; seulement [a-z0-9_].
export const normCode = (v) => { const t = sansAccent(v).trim().replace(/[\s.\-/]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, ''); return /^[a-z0-9_]{2,40}$/.test(t) ? t : ''; };
// Un LIBELLÉ : minuscules, sans accent, ponctuation ⇒ espace, espaces réduits.
export const normLibelle = (v) => sansAccent(v).replace(/[^a-z0-9]+/g, ' ').trim();
// Un statut « écrit comme un code » : un seul mot, ou des mots liés par « _ » (jamais une phrase avec espaces).
const resembleCode = (v) => typeof v === 'string' && /^[A-Za-z][A-Za-z0-9]*(?:[_-][A-Za-z0-9]+)*$/.test(v.trim());

const T = (etat, liste) => liste.map((k) => [k, etat]);
export const CODES_OUTIL = Object.freeze(Object.fromEntries([
  ...T('en_cours', ['pending', 'created', 'new', 'ordered', 'in_progress', 'processing', 'awaiting_payment', 'payment_pending', 'pending_payment', 'waiting_payment', 'en_cours']),
  ...T('paye', ['paid', 'payment_validated', 'payment_confirmed', 'payment_succeeded', 'payment_success', 'awaiting_shipment', 'waiting_shipment', 'to_ship', 'to_be_shipped', 'preparing', 'preparation', 'label_created', 'paye', 'payee', 'not_sent', 'label_pending', 'label_ready']),   // 5.700 : « not_sent » LU dans SA ligne (18 déc.)
  ...T('envoye', ['shipped', 'sent', 'dropped_off', 'handed_over', 'expediee', 'expedie', 'envoyee', 'envoye']),
  ...T('transit', ['in_transit', 'transit', 'on_the_way', 'out_for_delivery', 'in_delivery', 'en_transit', 'en_livraison']),
  ...T('retirer', ['ready_for_pickup', 'available_for_pickup', 'at_pickup_point', 'awaiting_pickup', 'to_pick_up', 'to_pickup', 'pickup_available', 'ready_to_pickup', 'ready_to_pick_up', 'a_retirer', 'pret_a_retirer']),
  ...T('livre', ['delivered', 'picked_up', 'received', 'to_validate', 'awaiting_confirmation', 'livree', 'livre', 'a_valider']),
  ...T('termine', ['completed', 'complete', 'finished', 'done', 'finalized', 'finalised', 'closed', 'terminee', 'termine', 'finalisee']),
  ...T('annule', ['cancelled', 'canceled', 'payment_failed', 'failed', 'expired', 'annulee', 'annule']),
  ...T('rembourse', ['refunded', 'remboursee', 'rembourse']),
  ...T('retour', ['return', 'return_requested', 'return_initiated', 'return_in_progress', 'returning', 'retour', 'retour_en_cours']),
  ...T('litige', ['dispute', 'disputed', 'in_dispute', 'claim', 'claimed', 'suspended', 'litige', 'en_litige']),
  ...T('non_reclame', ['not_collected', 'uncollected', 'unclaimed', 'not_picked_up', 'returned_to_sender', 'return_to_sender', 'non_reclamee', 'non_reclame']),
]));
// Les codes Vinted déjà mesurés dans VRM (src/litiges.js, src/carnetVendeurs.js, src/argentAVenir.js…).
export function etatDuCodeVinted(v) {
  const n = typeof v === 'number' ? v : /^\d{3}$/.test(String(v == null ? '' : v).trim()) ? Number(String(v).trim()) : NaN;
  if (!Number.isInteger(n) || n < 100 || n > 999) return '';
  if (n === 450) return 'termine';
  if (n === 440) return 'retour';
  if (n === 430) return 'litige';
  if (n === 230) return 'paye';
  if (n === 220 || n >= 500) return 'annule';
  return '';
}
export const LIBELLES = Object.freeze(Object.fromEntries([
  ...T('en_cours', ['en cours', 'commande en cours', 'in progress', 'pending', 'paiement en attente', 'en attente de paiement']),
  ...T('paye', ['payee', 'paye', 'payees', 'paid', 'paiement valide', 'preparation', 'en preparation', 'a expedier', 'etiquette en attente', 'etiquette prete']),   // 5.700 : les badges de Kops (photos du 18 déc.)
  ...T('envoye', ['expediee', 'expedie', 'expediees', 'envoyee', 'envoye', 'shipped', 'colis expedie', 'colis envoye']),
  ...T('transit', ['en transit', 'en livraison', 'in transit', 'in delivery', 'en route', 'colis en transit']),
  ...T('retirer', ['pret a retirer', 'prets a retirer', 'a retirer', 'ready for pickup', 'ready to pick up', 'disponible au point relais', 'colis disponible au point relais', 'au point relais']),
  ...T('livre', ['livree', 'livre', 'livrees', 'delivered', 'a valider', 'commande livree']),
  ...T('termine', ['terminee', 'terminees', 'termine', 'completed', 'finalisee', 'commande finalisee']),
  ...T('annule', ['annulee', 'annulees', 'annule', 'cancelled', 'canceled', 'commande annulee', 'paiement echoue']),
  ...T('rembourse', ['remboursee', 'remboursees', 'rembourse', 'refunded', 'commande remboursee']),
  ...T('retour', ['retour', 'retours', 'retour en cours', 'retour initie', 'return', 'returned item']),
  ...T('litige', ['litige', 'litiges', 'en litige', 'litige en cours', 'dispute', 'suspendue']),
  ...T('non_reclame', ['non reclamee', 'non reclamees', 'non reclame', 'not collected', 'unclaimed', 'commande non reclamee', 'retournee a l expediteur', 'retourne a l expediteur']),
]));

// Un onglet qui ne dit aucun état (« Toutes ») n'est ni un état ni un « inconnu ».
const NEUTRES = new Set(['toutes', 'tout', 'tous', 'all', 'toutes les commandes', 'all orders', 'commandes', 'orders', 'achats', 'purchases']);
const neutre = (v) => NEUTRES.has(normLibelle(v));
// L'état d'un enregistrement : { etat, source: 'outil' | 'vinted' | 'page' | '', brut }.
// ⚠️ (29 déc., lot kops-achats — Julien : « il y a des articles marqués en cours de livraison alors qu'ils sont retirés ») MESURÉ
// (base, lecture seule, scalaires) : Kops range ses commandes en GROUPES (`groupe` : in_progress · completed · canceled) et écrit
// à côté la phrase de Vinted (`formulation` : « Paiement validé », « Retour initié », « Transaction suspendue… »). « in_progress »
// est un groupe, pas un état : il valait « en_cours », qui court-circuitait TOUTES les règles d'un achat (`etapeAchat` rend
// « En cours » avant le suivi, le point relais, le retrait prouvé) — 85 achats « in_progress / Paiement validé » sur 87 portaient
// un n° de suivi, aucun ne pouvait jamais devenir « à retirer » ni « retiré ». Un état VAGUE (« en_cours ») cède donc à la phrase
// de Vinted quand elle est reconnue exactement (table `LIBELLES`) ; non reconnue, `commandeDeRec` la passe telle quelle aux règles
// des achats Vinted (`phraseVintedDe`). Un état précis (« completed », « canceled »…) ne change pas.
const enCoursVague = (e) => e && e.etat === 'en_cours';
export function etatKops(rec) {
  const e = etatKopsBrut(rec);
  if (!enCoursVague(e)) return e;
  const r = rec && typeof rec === 'object' ? rec : {};
  const l = normLibelle(r.formulation);
  if (l && LIBELLES[l] && LIBELLES[l] !== 'en_cours') return { etat: LIBELLES[l], source: 'page', brut: l };
  return e;
}
// La phrase de Vinted d'un achat dont l'outil ne dit qu'un état vague : `formulation` (la phrase de SA commande, lue sur l'outil),
// sinon ''. `commandeDeRec` la pose comme statut : les règles des achats Vinted la lisent (suspendue, retour, finalisée…).
export function phraseVintedDe(rec, e = etatKops(rec)) {
  // (1er janv. 2027, lot kops-direct) « inconnu » aussi : `status_title` de Kops porte la phrase ENTIÈRE de Vinted (« Le colis est disponible
  // au point relais ») ; hors de la table exacte, elle tombait sur « État inconnu » — un colis au point n'était jamais « À retirer ». Les
  // règles des achats Vinted lisent cette phrase ; celle qu'elles ne reconnaissent pas reste « À vérifier », montrée telle quelle.
  // `formulation` seule (un champ de statut nommé) : un texte libre de `statut` ne dit toujours rien.
  if (!enCoursVague(e) && !(e && e.etat === 'inconnu')) return '';
  const f = String((rec && rec.formulation) || '').replace(/\s+/g, ' ').trim();
  return f.length >= 4 && !neutre(f) ? f.slice(0, 140) : '';
}
// « Au point relais » dit par la phrase de Vinted (la MÊME règle que l'extension, background.js `tiersAuRelais` : audit-kops-direct H les
// compare). « En livraison vers le point relais », « déposé par le vendeur », « livré », « annulé » ne le disent pas.
export function phraseAuPoint(v) {
  const s = String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s || /annul|cancel|rembours|refund|retour|return|termin|finalis|complet|litige|dispute|\blivree?s?\b|deliver|picked up|recupere|\bsera\b|will be|en route|en livraison|vers le|achemin|transit|par le vendeur|expediteur/.test(s)) return false;
  return /^(?:colis |article )?(?:prets? )?a retirer$|pret a etre retire|disponible (?:au|en|a|dans|chez).*(?:relais|retrait|consigne|casier|locker|poste)|(?:depose|arrive)e?s? .*(?:relais|retrait|consigne|casier|locker|bureau de poste)|^au (?:point )?relais$|(?:ready|available|awaiting|to)(?: for| to)? ?pick ?up|at pickup point|pickup available/.test(s);
}
function etatKopsBrut(rec) {
  const r = rec && typeof rec === 'object' ? rec : {};
  const code = normCode(r.codeStatut);
  if (code && CODES_OUTIL[code]) return { etat: CODES_OUTIL[code], source: 'outil', brut: code };
  const v = etatDuCodeVinted(r.statutCode);
  if (v) return { etat: v, source: 'vinted', brut: String(r.statutCode) };
  for (const k of ['statut', 'groupe']) {
    if (!resembleCode(r[k]) || neutre(r[k])) continue;
    const c = normCode(r[k]); if (c && CODES_OUTIL[c]) return { etat: CODES_OUTIL[c], source: 'outil', brut: c };
  }
  for (const k of ['statut', 'groupe', 'formulation']) {
    const l = normLibelle(r[k]); if (l && LIBELLES[l]) return { etat: LIBELLES[l], source: 'page', brut: l };
  }
  const brut = [r.codeStatut, r.statutCode, r.statut, r.groupe, r.formulation].map((x) => (x == null ? '' : String(x).trim())).find((x) => x && !neutre(x)) || '';
  return { etat: brut ? 'inconnu' : '', source: '', brut: brut.slice(0, 80) };
}

// La phrase de statut que les règles des achats (App.jsx `etapeAchat`, `classifyOrderStatus`, src/achatsKops.js) lisent
// déjà pour un achat Vinted : le MÊME vocabulaire (Payé · En route · À retirer · Arrivé · À renvoyer · Annulé…).
// « en_cours », « litige » et « inconnu » : `_etatKops` le dit à `etapeAchat` (« En cours » n'est pas « Payé ») : `_etatKops` le dit à `etapeAchat`.
export const PHRASE_ETAT = Object.freeze({
  en_cours: 'En cours',
  paye: 'Paiement validé',
  envoye: 'Colis expédié',
  transit: 'Colis en transit',
  retirer: 'Colis disponible au point relais',
  livre: 'Commande livrée',
  termine: 'Commande finalisée',
  annule: 'Commande annulée',
  rembourse: 'Commande remboursée',
  retour: 'Retour en cours',
  litige: '',
  non_reclame: 'Commande non réclamée - Retournée à l’expéditeur',
});
// Les états où l'achat n'arrivera pas (ou plus) chez lui : hors dépenses et hors « à recevoir ».
export const ETATS_MORTS = Object.freeze(['annule', 'rembourse']);

// Lequel des deux enregistrements porte l'état le plus FRAIS (date de lecture) : 'neuf' | 'ancien'.
// Sans date des deux côtés : le neuf (il vient d'être lu) ; une seule date : celle-là gagne si elle est plus récente que
// rien — le neuf sans date est une lecture d'à l'instant SEULEMENT si l'ancien n'a pas de date non plus.
export function plusFrais(ancien, neuf) {
  const a = Date.parse((ancien && ancien.etatLuLe) || ''), n = Date.parse((neuf && neuf.etatLuLe) || '');
  if (Number.isFinite(a) && Number.isFinite(n)) return n >= a ? 'neuf' : 'ancien';
  if (Number.isFinite(a) && !Number.isFinite(n)) return 'ancien';
  return 'neuf';
}
export const CHAMPS_ETAT = Object.freeze(['formulation', 'statut', 'groupe', 'etape', 'codeStatut', 'statutCode', 'etatLuLe']);
export const porteEtat = (r) => !!(r && ['formulation', 'statut', 'groupe', 'codeStatut', 'statutCode'].some((k) => r[k] != null && r[k] !== ''));
