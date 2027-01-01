// ════════════════════════════════════════════════════════════════════════════
//  VENDUE AILLEURS ⇒ RETIRÉE D'eBAY PAR LE SERVEUR, APP FERMÉE
//  (30 nov., lot `ebay-publication-complete`)
//
//  Julien (30 nov.) : « quand une annonce est vendue sur Vinted, on la supprime des
//  autres plateformes bien comme il faut ». Le retrait automatique d'eBay
//  (`vrm_ebay_retrait_auto`, ÉTEINT par défaut, allumé sur son clic confirmé) ne
//  tournait que VRM OUVERT (`passageRetraitEbayAuto` dans l'app) : une vente Vinted
//  à 9 h, VRM ouvert à 20 h ⇒ onze heures de double vente possible sur eBay. Le
//  serveur ne faisait que SONNER (`notifierDoubleVente`, api/email-inbound.js).
//
//  Ici, le MÊME retrait, côté serveur, au moment où la vente arrive par e-mail
//  (bordereau ou « vendu » de Vinted, vente Vestiaire) — avec des gardes AU MOINS
//  aussi strictes que la route `retirer` en mode `auto` (api/ebay.js) :
//    1. le réglage relu chez CE vendeur (illisible ⇒ rien ; éteint ⇒ rien) ;
//    2. la vente PROUVÉE (§5) : Vinted — la transaction captée (`harvest_{uid}_txn_{tx}`)
//       porte un état de commande non vide qui ne la fait pas revenir
//       (`classifyOrderStatus` ≠ annulée/remboursée/échouée) ; Vestiaire — la vente
//       de son e-mail, rangée (`vc_ventes`), N° par identité (`numeroVenteVc`) ;
//    3. l'IDENTITÉ (§5) : Vinted — l'`item_id` de CETTE transaction ⇒ la fiche
//       (`vinted_annonce_numeros`) ⇒ son N°, porté par UNE seule fiche ; le N° écrit
//       dans le titre (`numeroLu`) doit être le MÊME, sinon rien (jamais par titre) ;
//    4. eBay : UNE seule annonce active porte ce N° (`annoncesEbayParNumero` : SKU
//       `VRM-{n°}` traduit par 013, liens posés) ; deux ⇒ rien (« à vérifier ») ;
//    5. `GetItem` relu chez eBay : SKU toujours le même N°, annonce encore active,
//       mise en ligne AVANT la vente (sinon c'est une paire revenue et republiée) ;
//    6. `EndFixedPriceItem` (motif « plus disponible »), sortie de `ebay_listings`,
//       journal `ebay_retraits_auto{_clé}` (`par: 'serveur'`) — le journal que l'app
//       affiche déjà (« retirée d'eBay ✓ ») et que la notification relit.
//  Tout ce qui n'a PAS pu partir est noté dans `ebay_retraits_echecs` (une ligne par
//  vendeur, 50 derniers) avec SA raison : l'app le montre avec le geste (« Retire-la
//  d'eBay », « Reconnecte eBay »…). Jamais un « retirée » sans la réponse d'eBay.
//
//  Vente ANNULÉE ensuite : une annonce eBay terminée ne revient pas d'elle-même (eBay
//  crée une NOUVELLE annonce à la remise en vente) ; la règle existante reste : « Remettre
//  en vente » depuis eBay → Inactives, sur SON clic (3 nov.). Rien n'est republié seul.
//
//  Toutes les lectures et écritures passent par `deps` (le banc sert un faux eBay et
//  une fausse base : scripts/audit-ebay-publication-complete.cjs).
// ════════════════════════════════════════════════════════════════════════════
import { numDeSku } from './double-vente.js';
import { unSeulArticle } from './famille-republication.js';
import { numeroExterne, cleNum } from './numerotation.js';
import { classifyOrderStatus } from './ventes-regle.js';
// (9 déc., ebay-variations-quantite) Une VARIANTE vendue ailleurs passe à 0 (l'annonce reste) ; un exemplaire d'un lot : − 1.
import { lireVariations, lireQuantite, decisionVariante, decisionQuantite } from './ebay-variations.js';
import { retraitEbayAllume, retirerOuPauser } from './ebay-pause.js';   // (9 déc.) en pause si l'option « en rupture » est lue, sinon terminée

export const ID_ECHECS = 'ebay_retraits_echecs';
export const ECHECS_MAX = 50;
const ID_EBAY = /^\d{9,19}$/;
const NUM_OK = /^([A-Z]{1,3})?\d{1,6}$/;
const balise = (src, t) => { const m = new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>').exec(String(src || '')); return m ? m[1].trim() : ''; };
const sansVariations = (xml) => String(xml || '').replace(/<Variations>[\s\S]*?<\/Variations>/g, '');

// Le geste de chaque raison (clé de traduction `ebpub.retrait.<raison>`, l'app la dit).
export const RAISONS_RETRAIT = Object.freeze(['plusieurs-annonces', 'vente-pas-prouvee', 'numero-different', 'numero-ambigu', 'jeton', 'marche',
  'sku-pas-su', 'sku-change', 'debut-pas-su', 'ebay-apres-vente', 'incertain', 'refus', 'annonces-pas-su', 'numerotation-pas-sue', 'lot-pas-su', 'comptes-pas-su']);

// ── LE N° D'UNE VENTE VINTED, PAR IDENTITÉ (pur) ──────────────────────────────
// `txn` : la ligne captée projetée { it: item_id, ti: status_title } (ou null : pas captée) ;
// `fiches` : `vinted_annonce_numeros` (item_id → { numero }) ; `numeroLu` : le N° du titre (facultatif).
// Rend { numero } ou { raison }.
export function numeroVenteVinted({ txn, fiches, numeroLu = '' }) {
  if (!txn || !String(txn.ti || '').trim()) return { raison: 'vente-pas-prouvee' };            // conversation ou pas captée
  if (classifyOrderStatus(String(txn.ti)) === 'cancelled') return { raison: 'vente-pas-prouvee' };   // annulée, remboursée, échouée
  const itemId = String(txn.it || '').trim();
  if (!/^\d{3,15}$/.test(itemId)) return { raison: 'vente-pas-prouvee' };
  const f = fiches && typeof fiches === 'object' ? fiches : null;
  if (!f) return { raison: 'numero-ambigu' };
  const n = cleNum(f[itemId] && f[itemId].numero);
  if (!n || !NUM_OK.test(n)) return { raison: 'numero-ambigu' };
  const porteurs = unSeulArticle(Object.keys(f).filter((x) => f[x] && cleNum(f[x].numero) === n), f) ? 1 : 2;   // (31 déc.) republié : une chaîne d'annonces, UN article
  if (porteurs !== 1) return { raison: 'numero-ambigu' };                                      // 50 paires identiques : jamais
  const lu = String(numeroLu || '').split('+').map(cleNum).filter(Boolean);
  if (lu.length && !(lu.length === 1 && lu[0] === n)) return { raison: 'numero-different' };
  return { numero: n };
}

// ── CE QUI EST À RETIRER (pur) ────────────────────────────────────────────────
// `ebay` : Map N° → [{ itemId, titre, ligne }] (`annoncesEbayParNumero`) ou null (pas su).
// (9 déc., lot ebay-europe) `familles` : Map N° → Set(ItemID) des copies « Vendre en Europe » (src/ebay/europe.js,
// `famillesParNumero`) — plusieurs annonces du MÊME N° ne sont permises que si TOUTES sont de la famille rangée à SA
// publication (même paire, un site chacune) : alors chacune est retirée. Sinon, comme avant : « plusieurs-annonces ».
export function jugerRetraitServeur({ numeros, ebay, familles = null }) {
  const faire = [], sautes = [];
  if (!ebay || typeof ebay.get !== 'function') return { faire, sautes: (numeros || []).map((numero) => ({ numero, raison: 'annonces-pas-su' })) };
  for (const n of numeros || []) {
    const hits = (ebay.get(n) || []).filter((a) => a && ID_EBAY.test(String(a.itemId || '')));
    if (!hits.length) continue;                                                                  // pas sur eBay : rien à faire
    const fam = familles && typeof familles.get === 'function' ? familles.get(n) : null;
    if (hits.length > 1 && fam && hits.every((h) => fam.has(String(h.itemId)))) {
      for (const h of hits) faire.push({ numero: n, itemId: String(h.itemId), titre: String(h.titre || ''), ligne: String(h.ligne || 'ebay_listings') });
      continue;
    }
    if (hits.length > 1) { sautes.push({ numero: n, raison: 'plusieurs-annonces', itemIds: hits.map((h) => String(h.itemId)) }); continue; }
    faire.push({ numero: n, itemId: String(hits[0].itemId), titre: String(hits[0].titre || ''), ligne: String(hits[0].ligne || 'ebay_listings'), ...(hits[0].variante ? { variante: String(hits[0].variante) } : {}) });
  }
  return { faire, sautes };
}

// ── LE RETRAIT, ÉTAPE PAR ÉTAPE ───────────────────────────────────────────────
// deps : { owner, lireReglageVendeur(cle, owner), lireComptes(owner) → { comptes }, comptesActifs(reg),
//          marcheDuCompte(compte), accessToken(owner, suffixe), client({ token, marche }) → { trading(appel, inner, ecrit) },
//          modifierDonnee(id, owner, fn) → true | false | null, maintenant }
// `vente` : { numeros: [N°], venteMs, ou: 'Vinted' | 'Vestiaire' | 'Leboncoin', ebay: Map | null, mk: marqueur 013 (objet | null),
//             raisonAvant?: raison déjà connue (identité pas prouvée) }
// Rend { eteint } | { faits: [...], echecs: [...] }.
export async function retirerEbayServeur(deps, vente) {
  const { owner } = deps;
  const maintenant = Number(deps.maintenant) || Date.now();
  const reglage = await deps.lireReglageVendeur('vrm_ebay_retrait_auto', owner);
  if (reglage === undefined) return { eteint: false, faits: [], echecs: [], pasSu: 'reglage' };   // pas su ⇒ rien, rien noté
  if (retraitEbayAllume(reglage) === false) return { eteint: true, faits: [], echecs: [] };   // (9 déc.) allumé par défaut : seul « false » l'éteint
  const ou = ['Vinted', 'Leboncoin', 'Vestiaire'].includes(String(vente.ou || '')) ? String(vente.ou) : 'Vinted';
  const echecs = [], faits = [];
  const noter = (e) => echecs.push({ ...e, ou, at: maintenant });
  if (vente.raisonAvant) {
    // L'identité n'est pas prouvée : rien ne part ; on le dit SEULEMENT si une annonce eBay porte ce N° (sinon rien à faire).
    for (const n of vente.numeros || []) if (vente.ebay && typeof vente.ebay.get === 'function' && (vente.ebay.get(n) || []).length) noter({ numero: n, raison: vente.raisonAvant });
    await noterEchecs(deps, echecs);
    return { faits, echecs };
  }
  const venteMs = Number(vente.venteMs);
  let familles = null;
  if (typeof deps.lireFamillesEurope === 'function') { try { familles = await deps.lireFamillesEurope(owner); } catch (_) { familles = null; } }
  const j = jugerRetraitServeur({ numeros: vente.numeros, ebay: vente.ebay, familles });
  for (const s of j.sautes) noter(s);
  if (j.faire.length && vente.mk === undefined) { for (const f of j.faire) noter({ numero: f.numero, itemId: f.itemId, raison: 'numerotation-pas-sue' }); j.faire = []; }
  let reg = null;
  if (j.faire.length) { reg = await deps.lireComptes(owner); if (reg === undefined) { for (const f of j.faire) noter({ numero: f.numero, itemId: f.itemId, raison: 'comptes-pas-su' }); j.faire = []; } }   // (29 déc.) la base de VRM, pas eBay
  for (const f of j.faire) {
    const suffixe = f.ligne.slice('ebay_listings'.length);
    const compte = (deps.comptesActifs(reg) || []).find((c) => String((c && c.suffixe) || '') === suffixe);
    const marche = compte ? deps.marcheDuCompte(compte) : null;
    if (!compte || !marche || compte.siteInconnu) { noter({ numero: f.numero, itemId: f.itemId, raison: 'marche' }); continue; }
    const at = await deps.accessToken(owner, suffixe);
    if (!at || !at.ok) { noter({ numero: f.numero, itemId: f.itemId, raison: 'jeton' }); continue; }
    const cl = deps.client({ token: at.token, marche });
    const g = await cl.trading('GetItem', `<ItemID>${f.itemId}</ItemID>`);
    if (!g || g.status === 0 || !g.ok) { noter({ numero: f.numero, itemId: f.itemId, raison: 'sku-pas-su' }); continue; }
    const xml = sansVariations(g.xml);
    const statut = balise(xml, 'ListingStatus');
    if (statut && statut !== 'Active') continue;                                                // déjà terminée (l'autre e-mail de la même vente, ou lui) : rien
    // (9 déc.) UNE ANNONCE À VARIANTES : la variante de CE N° passe à 0, l'annonce reste pour les autres.
    const variantes = lireVariations(g.xml);
    if (f.variante || variantes) {
      const d = decisionVariante({ variantes, numero: f.numero, numeroDe: (sku) => numeroExterne(numDeSku(sku), f.itemId, 'ebayAnnonces', null, vente.mk || null) });
      if (d.raison) { noter({ numero: f.numero, itemId: f.itemId, raison: d.raison }); continue; }
      if (d.rien) continue;                                                                      // déjà à 0 : rien
      const debutV = Date.parse(balise(xml, 'StartTime') || '');
      if (!Number.isFinite(debutV) || !Number.isFinite(venteMs)) { noter({ numero: f.numero, itemId: f.itemId, raison: 'debut-pas-su' }); continue; }
      if (!(debutV < venteMs)) { noter({ numero: f.numero, itemId: f.itemId, raison: 'ebay-apres-vente' }); continue; }
      const w = await cl.trading('ReviseInventoryStatus', `<InventoryStatus><ItemID>${f.itemId}</ItemID><SKU>${d.sku}</SKU><Quantity>0</Quantity></InventoryStatus>`, true);
      if (!w || w.status === 0 || (!w.ok && !w.ack)) { noter({ numero: f.numero, itemId: f.itemId, raison: 'incertain' }); continue; }
      if (!w.ok) { noter({ numero: f.numero, itemId: f.itemId, raison: 'refus', message: String(w.err || '').slice(0, 200) }); continue; }
      // Relue : « 0 » se constate chez eBay, jamais se suppose.
      const g2 = await cl.trading('GetItem', `<ItemID>${f.itemId}</ItemID>`);
      const apres = g2 && g2.ok ? decisionVariante({ variantes: lireVariations(g2.xml), numero: f.numero, numeroDe: (sku) => numeroExterne(numDeSku(sku), f.itemId, 'ebayAnnonces', null, vente.mk || null) }) : null;
      if (!apres || apres.rien !== 'deja-zero') { noter({ numero: f.numero, itemId: f.itemId, raison: 'incertain' }); continue; }
      const entreeV = { itemId: f.itemId, sku: d.sku, variante: true, titre: f.titre.slice(0, 140), at: maintenant, ou, par: 'serveur' };
      const jv = await deps.modifierDonnee('ebay_retraits_auto' + suffixe, owner, (dj) => ({ ...(dj || {}), items: [entreeV, ...((dj && Array.isArray(dj.items)) ? dj.items : [])].slice(0, 50) }));
      faits.push({ ...entreeV, journal: jv === true });
      continue;
    }
    const lu = numeroExterne(numDeSku(balise(xml, 'SKU')), f.itemId, 'ebayAnnonces', null, vente.mk || null);
    if (!lu || lu !== f.numero) { noter({ numero: f.numero, itemId: f.itemId, raison: 'sku-change' }); continue; }
    const debut = Date.parse(balise(xml, 'StartTime') || '');
    if (!Number.isFinite(debut) || !Number.isFinite(venteMs)) { noter({ numero: f.numero, itemId: f.itemId, raison: 'debut-pas-su' }); continue; }
    if (!(debut < venteMs)) { noter({ numero: f.numero, itemId: f.itemId, raison: 'ebay-apres-vente' }); continue; }
    // (9 déc.) PLUSIEURS EXEMPLAIRES sous ce N° : un vendu ailleurs ⇒ − 1, une fois par vente (clé au journal),
    // relu ensuite. Le dernier exemplaire : le retrait d'avant (l'annonce terminée).
    const q = lireQuantite(g.xml);
    // Quantité pas lue ⇒ le retrait d'avant (terminer ne survend jamais).
    if (q.dispo != null && q.dispo > 1) {
      const cleVente = String(vente.cleVente || '').trim();
      // La clé de vente se vérifie DANS l'écriture du journal (comparer-et-échanger) : `dejaComptee` faux ici.
      const dq = decisionQuantite({ lue: q, cleVente, dejaComptee: false });
      if (dq.raison) { noter({ numero: f.numero, itemId: f.itemId, raison: dq.raison }); continue; }
      if (dq.rien) continue;
      if (dq.faire === 'baisser') {
        // La clé de vente RÉSERVÉE d'abord (`reserves`, à côté du journal : aucun lecteur du journal ne la prend pour un retrait
        // fait) : un second e-mail de la même vente ne baisse rien de plus. (29 déc., revue eBay) Le journal ne reçoit l'entrée
        // qu'une fois la quantité RELUE chez eBay ; eBay refuse clairement ⇒ la réservation est levée (le prochain e-mail
        // réessaie) ; pas su ⇒ elle reste « incertain » (jamais une seconde baisse, jamais « retirée »).
        const entreeQ = { itemId: f.itemId, sku: 'VRM-' + f.numero, exemplaires: { avant: q.dispo, vers: dq.vers }, cleVente, titre: f.titre.slice(0, 140), at: maintenant, ou, par: 'serveur' };
        const cleR = f.itemId + ':' + cleVente;
        const ligneJ = 'ebay_retraits_auto' + suffixe;
        const reserver = (etat) => (dj) => { const r = { ...((dj && dj.reserves && typeof dj.reserves === 'object') ? dj.reserves : {}) }; if (etat) r[cleR] = { etat, at: maintenant }; else delete r[cleR];
          const cles = Object.keys(r); if (cles.length > 50) for (const k of cles.sort((x, y) => (Number(r[x].at) || 0) - (Number(r[y].at) || 0)).slice(0, cles.length - 50)) delete r[k];
          return { ...(dj || {}), reserves: r }; };
        let dejaComptee = false;
        const jq = await deps.modifierDonnee(ligneJ, owner, (dj) => { dejaComptee = false; const l = dj && Array.isArray(dj.items) ? dj.items : []; dejaComptee = l.some((x) => x && x.itemId === f.itemId && x.cleVente === cleVente) || !!(dj && dj.reserves && dj.reserves[cleR]); if (dejaComptee) return undefined; return reserver('en-cours')(dj); });
        if (dejaComptee && jq !== null && jq !== false) continue;                                // cette vente est déjà comptée : rien
        if (jq !== true || dejaComptee) { noter({ numero: f.numero, itemId: f.itemId, raison: 'lot-pas-su' }); continue; }
        const w = await cl.trading('ReviseInventoryStatus', `<InventoryStatus><ItemID>${f.itemId}</ItemID><Quantity>${dq.vers}</Quantity></InventoryStatus>`, true);
        if (!w || w.status === 0 || (!w.ok && !w.ack)) { await deps.modifierDonnee(ligneJ, owner, reserver('incertain')); noter({ numero: f.numero, itemId: f.itemId, raison: 'incertain' }); continue; }
        if (!w.ok) { await deps.modifierDonnee(ligneJ, owner, reserver(null)); noter({ numero: f.numero, itemId: f.itemId, raison: 'refus', message: String(w.err || '').slice(0, 200) }); continue; }
        const g2 = await cl.trading('GetItem', `<ItemID>${f.itemId}</ItemID>`);
        const apres = g2 && g2.ok ? lireQuantite(g2.xml) : null;
        // Relue : jamais plus que voulu (une survente ne se suppose pas absente).
        if (!apres || apres.dispo == null || apres.dispo > dq.vers) { await deps.modifierDonnee(ligneJ, owner, reserver('incertain')); noter({ numero: f.numero, itemId: f.itemId, raison: 'incertain' }); continue; }
        const jf = await deps.modifierDonnee(ligneJ, owner, (dj) => { const l = dj && Array.isArray(dj.items) ? dj.items : []; return { ...reserver(null)(dj), items: [entreeQ, ...l].slice(0, 50) }; });
        faits.push({ ...entreeQ, journal: jf === true });
        continue;
      }
    }
    // (9 déc.) En PAUSE (quantité 0) si l'option « en rupture de stock » est LUE activée et que l'annonce n'a rien vendu ;
    // sinon terminée (api/_lib/ebay-pause.js — la même règle que la route).
    const r = await retirerOuPauser((nom, inner) => cl.trading(nom, inner, nom !== 'GetUserPreferences' && nom !== 'GetItem'), f.itemId, { xmlItem: g.xml });
    if (r.incertain) { noter({ numero: f.numero, itemId: f.itemId, raison: 'incertain' }); continue; }
    if (!r.ok) { noter({ numero: f.numero, itemId: f.itemId, raison: 'refus', message: String(r.err || '').slice(0, 200) }); continue; }
    if (r.deja) continue;                                                                        // déjà en pause (quantité 0) : rien de neuf
    // Terminée : sortie de la liste rangée (lire-fusionner-écrire gardé). En pause, elle reste chez eBay (et dans la liste).
    if (r.mode === 'fin') await deps.modifierDonnee('ebay_listings' + suffixe, owner, (d) => (!d || !Array.isArray(d.items) || !d.items.some((x) => x && String(x.itemId) === f.itemId)) ? undefined : { ...d, items: d.items.filter((x) => !(x && String(x.itemId) === f.itemId)) });
    const entree = { itemId: f.itemId, sku: 'VRM-' + f.numero, titre: f.titre.slice(0, 140), at: maintenant, ou, par: 'serveur', mode: r.mode, rupture: r.rupture, ...(r.mode === 'pause' ? { quantiteAvant: r.quantiteAvant } : {}) };
    const w = await deps.modifierDonnee('ebay_retraits_auto' + suffixe, owner, (d) => ({ ...(d || {}), items: [entree, ...((d && Array.isArray(d.items)) ? d.items : [])].slice(0, 50) }));
    faits.push({ ...entree, journal: w === true });
  }
  await noterEchecs(deps, echecs);
  return { faits, echecs };
}

// Le registre des retraits qui n'ont pas pu se faire : comparer-et-échanger, le même (N°, annonce, raison) une fois.
async function noterEchecs(deps, echecs) {
  if (!echecs.length) return null;
  return deps.modifierDonnee(ID_ECHECS, deps.owner, (d) => {
    const l = d && Array.isArray(d.items) ? d.items : [];
    const cle = (e) => [e.numero, e.itemId || '', e.raison].join('|');
    const deja = new Set(l.map(cle));
    const neufs = echecs.filter((e) => !deja.has(cle(e)));
    if (!neufs.length) return undefined;
    return { ...(d || {}), items: [...neufs, ...l].slice(0, ECHECS_MAX) };
  });
}

// Ce que l'app montre d'un échec : la raison et le geste (clés `ebpub.retrait.<raison>` / `.geste`).
export function echecVisible(e) {
  const r = RAISONS_RETRAIT.includes(String(e && e.raison)) ? String(e.raison) : 'refus';
  return { cle: 'ebpub.retrait.' + r, geste: 'ebpub.retrait.' + r + '.geste', vars: { n: String((e && e.numero) || ''), message: String((e && e.message) || '') } };
}
