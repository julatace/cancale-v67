// ── LES RÈGLES « VENDU » ET « REÇU », CÔTÉ SERVEUR — UN MIROIR, PAS UNE COPIE ──
// Le bilan de la semaine (api/ship-reminders.js) tourne SANS l'app : il ne peut
// pas importer src/App.jsx (JSX, 30 000 lignes, React). Or la règle de ce qui
// compte comme une vente FAITE (`ventesFaites`) et comme de l'argent REÇU
// (`ventesDeclarables`, daté au versement) a UN propriétaire : l'app (§11).
//
// ⚠️ CE FICHIER N'EST PAS UNE SECONDE RÈGLE. Chaque déclaration ci-dessous est
//    le texte EXACT de sa jumelle dans src/App.jsx, fabriqué à partir d'elle.
//    `scripts/audit-bilan-semaine.cjs` relit les deux avec l'analyseur Babel et
//    exige qu'elles soient IDENTIQUES au caractère près (blancs mis à part) —
//    puis les exécute sur les mêmes ventes et exige les mêmes résultats.
//    Modifier une règle dans l'app sans la recopier ici passe donc au ROUGE.
//    (Précédent : `aExpedier`, la même dans l'app, l'extension et le widget,
//    jugée par audit-statuts.cjs.)
// ⚠️ NE RIEN MODIFIER ICI À LA MAIN : modifier App.jsx, puis refabriquer ce
//    fichier avec `node scripts/audit-bilan-semaine.cjs --recopie`.
/* eslint-disable */
// (1er nov.) Les règles Vestiaire ont UN propriétaire (api/_lib/vestiaire-regle.js),
// importé tel quel par l'app et ici — ce n'est pas une recopie.
import { vcVenteAnnulee, montantRecuVc, caBrutVc, dateVersementVc, dateVenteVc, etapeMotVc, vcArgentVerse } from './vestiaire-regle.js';
// (9 nov., suites serveur) L'offre Solo / Pro a UN propriétaire (api/_lib/plan-regle.js),
// importé tel quel par l'app ET ici : `compteEcarteRegle` (recopié d'App.jsx) l'appelle.
// La règle de l'offre d'un vendeur est lue côté serveur par api/_lib/plan-vendeur.js
// (`regleDuVendeur`) et passée en 4e argument ; absente ou « pas su » ⇒ le choix seul.
import { venteHorsPlan } from './plan-regle.js';
import { statutFr } from '../../src/statutVinted.js';

export const classifyOrderStatus = (status) => {
  // (12 nov., vitesse-volume) Mémoire par chaîne : la même règle, appelée des centaines de milliers de fois par rendu à 20 000 ventes (profil). Pure : même entrée, même sortie.
  const memo = typeof status === 'string' ? (classifyOrderStatus.memo || (classifyOrderStatus.memo = new Map())) : null;
  if (memo && memo.has(status)) return memo.get(status);
  const r = ((status) => {
    const s = (typeof statutFr === 'function' ? statutFr(status || '') : (status || ''));   // (11 déc.) le statut dans n'importe quelle langue (src/statutVinted.js)
    // Retour / remboursement / suspension = PAS une vente aboutie (l'article revient
    // ou la transaction n'est pas validée). Si Vinted finalise ensuite, le statut
    // capté redevient « finalisée » et la vente se reclasse automatiquement.
    if (/annul|cancel|refus|rembours|retour|suspend/i.test(s)) return 'cancelled';
    // « Le paiement a échoué » (statut 220, vu en base) : aucune vente n'a eu lieu.
    // Sans ce test il comptait dans les « ventes en cours » et comme colis à poster.
    if (/paiement\s+a\s+[ée]chou|[ée]chec\s+du\s+paiement/i.test(s)) return 'cancelled';
    // ⚠️ (1er nov., audit A12) UNE RÈGLE « PAS UNE VENTE » : tout état qui « a
    // échoué » fait REVENIR la paire pour l'anti double vente (`PAS_UNE_VENTE`,
    // app ET extension) ; il ne compte donc pas non plus comme vendu ici. Avant,
    // seul « le paiement a échoué » sortait : une autre « …a échoué » était
    // revenue d'un côté, vendue de l'autre. `audit-flux-divers.cjs` exige que
    // `classifyOrderStatus(s) === 'cancelled'` ⇔ `PAS_UNE_VENTE.test(s)`.
    if (/[ée]chou/i.test(s)) return 'cancelled';
    if (/finalis/i.test(s)) return 'completed';
    // (11 déc., lot coherence-donnees) Vinted écrit l'état dans la LANGUE du compte : mesuré en base, 183 ventes
    // « Order completed successfully. The buyer accepted the item. » / « Order completed! » restaient « en cours » —
    // jamais finalisées, donc absentes du REÇU, du CA déclaré et de l'URSSAF. « completed » vaut « finalisée », SAUF un
    // remboursement (« Auto-refund completed. ») : celui-là reste ce qu'il était (la garde le dit « à vérifier »).
    if (/\bcompleted\b/i.test(s) && !/refund/i.test(s)) return 'completed';
    return 'pending';
  })(status);
  if (memo) { if (memo.size > 5000) memo.clear(); memo.set(status, r); }
  return r;
};

export const tsCommande = (o) => Date.parse((o && o.date) || '') || 0;

export const montantCommande = (o) => {
  const p = o && o.price;
  if (p == null) return 0;
  const v = (typeof p === 'object') ? (p.amount ?? p.value) : p;
  const n = Number(String(v ?? '').replace(',', '.'));
  return isNaN(n) ? 0 : n;
};

export const montantCommandeLu = (o) => {
  const p = o && o.price;
  if (p == null) return null;
  // (11 nov., famille « pas su ≠ 0 ») une commande dans une autre devise n'est pas sue EN EUROS : écartée, jamais convertie.
  if (typeof p === 'object' && p.currency_code && String(p.currency_code).toUpperCase() !== 'EUR') return null;
  const v = (typeof p === 'object') ? (p.amount ?? p.value) : p;
  if (v == null || String(v).trim() === '') return null;
  const n = Number(String(v).replace(',', '.'));
  // (11 déc., lot coherence-donnees) Un montant négatif n'est pas un prix de vente : pas su, jamais soustrait d'un total.
  return isFinite(n) && n >= 0 ? n : null;
};

export const lbcAnnulee = (o) => o.stepStatus === 'cancelled' || /annul|cancel|refund|rembours/i.test((o.parcelStatus || '') + ' ' + (o.stepStatus || '') + ' ' + (o.stepLabel || ''));

export const lbcFinalisee = (o) => {
  if (o.parcelColor) return o.parcelColor === 'finished';           // ce que dit le colis
  // ⚠️ `delivered`/`livr[ée]` STRICT, pas `deliver`/`livr` : « out_for_delivery »
  //    et « en cours de livraison » sont EN TRANSIT, pas livrés — les compter
  //    gonflerait le CA d'une vente non finalisée (risque de litige). Même soin
  //    que le repli libellé plus bas.
  if (o.parcelStatus) return /delivered|livr[ée]/i.test(o.parcelStatus);
  if (o.stepStatus === 'done') return true;                         // liste v3
  if (o.stepStatus === 'cancelled') return false;
  // repli (lignes déjà captées, sans colis) : UNIQUEMENT les libellés TERMINAUX
  // mesurés — « Paiement effectué » (vendeur payé), « Terminé » (acheteur a reçu),
  // « livré/livrée », « colis reçu », « finalisé/clôturé/clos ». ⚠️ `livr[ée]`
  // et pas `livr` : « en cours de livraison » = EN TRANSIT, pas livré. Et pas de
  // « reçu » seul (ambigu : « paiement reçu » peut être un palier amont).
  return /paiement effectu|termin[ée]|finalis|cl[oô]tur|livr[ée]|colis re[çc]u|\bclos/i.test((o.stepLabel || '') + ' ' + (o.stepStatus || ''));
};

export const lbcExpediee = o => {
  const t=[o.parcelStatus,o.stepStatus,o.stepLabel].filter(Boolean).join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  if(/(?:a|avant) (?:envoyer|expedier)|attente (?:de |du )?(?:depot|expedition|prise en charge)/.test(t))return false;
  return /in[_ -]?transit|out[_ -]?for[_ -]?delivery|shipped|dispatched|collected|en cours de livraison|colis (?:envoye|depose|remis)|expedie(?:e|s)?\b|pris en charge|collecte par/.test(t);
};

export const venteFinalisee = (o) => classifyOrderStatus(o && o.status) === 'completed';

export const commandeEbayEngagee = (o) => !!o
  && !(/CANCEL/i.test(String((o.cancelStatus && o.cancelStatus.cancelState) || '')) && !/REJECT/i.test(String((o.cancelStatus && o.cancelStatus.cancelState) || '')))
  && !/FAILED|FULLY_REFUNDED/i.test(String(o.orderPaymentStatus || ''));

export const montantRecuEbay = (o) => {
  const lu = (m) => (m && typeof m === 'object' && m.value != null && String(m.value).trim() !== '' && isFinite(Number(m.value))) ? m : null;
  const d = lu(o && o.paymentSummary && o.paymentSummary.totalDueSeller);
  const f = lu(o && o.totalMarketplaceFee);
  if (!d) return { eur: null, raison: 'montant reçu inconnu' };
  if (d.currency !== 'EUR') return { eur: null, raison: 'devise ' + (d.currency || 'inconnue') };
  if (!f) return { eur: null, raison: 'frais eBay inconnus' };
  if (f.currency !== 'EUR') return { eur: null, raison: 'devise ' + (f.currency || 'inconnue') };
  // (28 nov., ebay-livraison — §2.8) LE PORT N'ENTRE NULLE PART. En livraison gérée par eBay, si le dû au vendeur PORTE le port
  // payé par l'acheteur (il est plus proche de « articles + port » que des articles seuls — `pricingSummary.priceSubtotal`,
  // `deliveryCost` − `deliveryDiscount`, en euros), ce port est retiré : il paie l'étiquette, il n'est pas une recette. Les
  // montants de la MÊME commande sont comparés, rien n'est deviné ; illisible ⇒ rien n'est retiré (le dû tel qu'avant).
  // (1er janv. 2027, eBay de A à Z) LE DÛ PEUT ÊTRE DÉJÀ NET DE FRAIS. La définition d'eBay dit « tous frais d'articles, de port et
  // de taxes compris », des réponses publiées le montrent frais déjà retirés : les retirer encore sous-comptait le reçu ET le CA.
  // Aucune des deux formes n'est supposée : les montants de la MÊME commande tranchent. Le dû est comparé à « articles » ± port
  // ± taxe étrangère qu'eBay collecte et reverse lui-même (`ebayCollectAndRemitTaxes`) ± frais ; toute lecture
  // doit tomber juste (2 centimes) ; deux lectures justes rendent le MÊME reçu (articles − frais). Articles illisibles ⇒ la lecture d'avant.
  // `brut` : le prix de vente, frais compris, port et taxe exclus — le chiffre d'affaires (18 déc., B1).
  const cE = (m) => (m && m.currency === 'EUR' ? Math.round(Number(m.value) * 100) : 0);
  const ps = o && o.pricingSummary, sous = lu(ps && ps.priceSubtotal), port = lu(ps && ps.deliveryCost), remise = lu(ps && ps.deliveryDiscount);
  const dC = cE(d), fC = cE(f);
  let portC = 0, taxeC = 0, net = false;
  if (sous && sous.currency === 'EUR') {
    const sC = cE(sous) - Math.abs(cE(lu(ps.priceDiscount))), pC = Math.max(0, cE(port) - Math.abs(cE(remise)));
    let tC = 0;
    for (const l of (Array.isArray(o.lineItems) ? o.lineItems : [])) for (const t of (l && Array.isArray(l.ebayCollectAndRemitTaxes) ? l.ebayCollectAndRemitTaxes : [])) tC += Math.max(0, cE(lu(t && t.amount)));
    let ecart = Infinity;
    for (const n of (fC > 0 ? [false, true] : [false])) for (const t of (tC > 0 ? [0, tC] : [0])) for (const p of (pC > 0 ? [0, pC] : [0])) {
      const e = Math.abs(dC - (sC + p + t - (n ? fC : 0)));
      if ((n || t) && e > 2) continue;   // « déjà net » et « taxe dedans » ne se concluent qu'à 2 centimes près, jamais au plus proche
      if (e < ecart) { ecart = e; net = n; taxeC = t; portC = p; }
    }
    // (1er janv., soir) Aucune lecture ne tombe juste ⇒ « pas sûr » : hors des totaux et DITE, jamais le plus proche choisi à sa place.
    if (ecart > 2) return { eur: null, raison: 'montant pas sûr' };
  }
  const eurC = dC - portC - taxeC - (net ? 0 : fC);
  return { eur: eurC / 100, raison: '', brut: (eurC + fC) / 100, ...(portC ? { portRetire: portC / 100 } : {}), ...(taxeC ? { taxeRetiree: taxeC / 100 } : {}), ...(net ? { fraisDejaRetires: true } : {}) };
};

export const ymDeTs = (t) => { try { return (ymDeTs._f || (ymDeTs._f = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }))).format(new Date(t)).slice(0, 7); } catch (_) { return ''; } };

export const indexDeclarations = (reg) => {
  if (!reg || typeof reg !== 'object' || Array.isArray(reg)) return null;
  const idx = new Map();
  for (const ym of Object.keys(reg).sort()) {
    const d = reg[ym]; if (!d || !Array.isArray(d.ids)) continue;
    for (const id of d.ids) {
      const k = String(id); const a = idx.get(k);
      if (a) { if (!a.includes(ym)) a.push(ym); } else idx.set(k, [ym]);
    }
  }
  return idx;
};

export const moisDeclare = (reg, ym) => !!(reg && typeof reg === 'object' && reg[ym] && Array.isArray(reg[ym].ids));

export const STATUT_FINALISEE_VERSEMENT = 'Commande finalisée - argent reçu';

export const ETAT_VENTE_DEFINITIF = /rembours|refund|annul|cancel|refus|[ée]chou|[ée]chec|non\s*r[ée]clam|not\s+sent/i;

export const finaliseeAuVersement = (o, versement) => {
  if (!o || typeof o !== 'object') return false;
  // Une vente vue par e-mail seulement (src/venteEmailFraiche.js) n'entre JAMAIS dans le CA déclaré (décision du 6 nov.) : rien ici.
  if (o._venteEmail) return false;
  if (classifyOrderStatus(o.status) === 'completed') return false;
  if (typeof versement !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(versement) || isNaN(Date.parse(versement))) return false;
  if (String(o.transaction_user_status || '') === 'failed') return false;
  // (28 déc., matrice des états) Un litige ENCORE OUVERT lu dans la conversation (`_litige`, src/litigeFil.js : posé seulement si
  // aucune transaction relue après le signalement ne l'a clos) n'est pas « finalisé » par une date de versement. Un « retour
  // initié » ou une « suspension » lus sur la LISTE le sont, eux : c'est la décision de Julien du 11 déc. (litige clos sans
  // retour, l'argent versé ⇒ la vente compte au mois du versement ; audit-litige-sans-retour, audit-retours-litiges C2).
  // (29 déc., revue « ventes ») … SAUF un versement daté APRÈS le signalement (`_litigeAt`, posé par `avecHeureLitige`, src/litigeFil.js) :
  // Vinted ne verse qu'une fois le litige réglé (la règle de `commandeClose`, src/litiges.js) — le manteau réglé en faveur du vendeur,
  // payé, revient dans le Reçu. Le même jour, ou l'heure du signalement pas sue ⇒ le litige reste (jamais deviné).
  if (o._litige && !(Number.isFinite(o._litigeAt) && Date.parse(versement) > o._litigeAt)) return false;
  return !ETAT_VENTE_DEFINITIF.test(String(o.status || ''));
};

export const ventesAuVersement = (ventes, versements) => {
  if (!Array.isArray(ventes) || !versements || typeof versements !== 'object') return ventes;
  let change = false;
  const out = ventes.map((o) => {
    const tx = o ? (o.transaction_id != null ? o.transaction_id : o.id) : null;
    if (tx == null) return o;
    const v = versements[String(tx)];
    if (!finaliseeAuVersement(o, v)) return o;
    change = true;
    return { ...o, status: STATUT_FINALISEE_VERSEMENT, transaction_user_status: 'completed', _statutListe: o.status == null ? '' : String(o.status), _tusListe: o.transaction_user_status == null ? '' : String(o.transaction_user_status), _finaliseeAuVersement: v, ...(o._litige ? { _litige: null, _litigeClosAuVersement: o._litige } : {}) };
  });
  return change ? out : ventes;
};

export const ventesDeclarables = ({ vinted: vintedListe, lbc, ebay, vestiaire, masquee, exclu, excluAutre, versements, declare, importees, main, perso } = {}) => {
  // (1er janv. 2027, eBay de A à Z) LE JOUR D'UNE VENTE eBAY DANS LE CA : celui où l'acheteur l'a PAYÉE (`payments[].paymentDate`) —
  // commandée le 31 décembre et payée le 2 janvier, elle est de janvier. Jamais avant la commande ; pas lu ⇒ le jour de la commande.
  const dateePayeeEbay = (e) => {
    const t0 = Date.parse((e && e.creationDate) || '');
    let t = t0;
    for (const p of (e && e.paymentSummary && Array.isArray(e.paymentSummary.payments) ? e.paymentSummary.payments : [])) {
      const q = Date.parse((p && p.paymentDate) || '');
      if (t0 && q > t && !/FAILED/i.test(String(p.paymentStatus || ''))) t = q;
    }
    return t;
  };
  // (11 déc.) Une vente dont l'argent est VERSÉ est finalisée, quoi que dise une liste plus ancienne (`ventesAuVersement`).
  const vinted = ventesAuVersement(vintedListe, versements);
  const lignes = [], aDater = [], ecartees = [], vus = new Set();
  // (31 déc., cotisations 2027) Les retenues LUES (`__vrmRetenues`, tx → { c }). Une vente remboursée APRÈS sa retenue sort du CA : elle est
  // rendue à part (`retenuesRendues`), l'URSSAF régularise. Avant le 1er janvier 2027, la carte est vide : rien ne change.
  const retenues = versements && versements.__vrmRetenues instanceof Map ? versements.__vrmRetenues : null, retenuesRendues = [];
  const credits = versements && versements.__vrmCredits instanceof Map ? versements.__vrmCredits : null;
  const retDe = (tx) => (retenues && tx != null ? retenues.get(String(tx)) || null : null);
  let exclues = 0;
  const garde = (l) => { if (vus.has(l.id)) return false; vus.add(l.id); return true; };
  const idx = indexDeclarations(declare);
  // Le mois où la vente COMPTE : celui de sa déclaration s'il y en a une, sinon
  // celui du versement (ou de la vente pour Leboncoin, de la commande pour eBay).
  const place = (l) => {
    if (!idx) return l;
    const d = idx.get(l.id);
    if (d) { l.ymVers = l.ym || null; l.ym = d[0]; l.declaree = true; if (d.length > 1) l.double = d.slice(); }
    else if (l.ym && moisDeclare(declare, l.ym)) {
      // L'absence de la liste ne prouve un oubli que selon la RÈGLE de la
      // déclaration : à la date de vente, une vente Vinted vendue le mois d'avant
      // appartient à la déclaration de ce mois-là.
      const tv = l.plateforme === 'Vinted' ? Date.parse(l.dateVente || '') : 0;
      const ymV = tv ? ymDeTs(tv) : null;
      if (declare[l.ym].regle === 'vente' && ymV && ymV < l.ym && !moisDeclare(declare, ymV)) l.moisVenteAvant = ymV;
      else l.apres = true;
    }
    return l;
  };
  // Une vente sans date mais DÉCLARÉE n'est plus « à dater » : son mois est
  // celui où il l'a déclarée. `ts` reste vide (aucune date de versement connue).
  const aDaterOuDeclaree = (l) => {
    const d = idx && idx.get(l.id);
    if (!d) { aDater.push(l); return; }
    lignes.push(Object.assign(l, { ts: null, ym: d[0], ymVers: null, declaree: true }, d.length > 1 ? { double: d.slice() } : {}));
  };
  for (const o of (vinted || [])) {
    if (o && retenues && !venteFinalisee(o) && !(exclu && exclu(o))) { const x = retDe(o.transaction_id != null ? o.transaction_id : o.id); if (x && x.c > 0) retenuesRendues.push({ id: 'vinted:' + (o.transaction_id != null ? o.transaction_id : o.id), c: x.c }); }
    if (!o || !venteFinalisee(o)) continue;
    if (exclu && exclu(o)) { exclues += 1; continue; }
    const tx = o.transaction_id != null ? o.transaction_id : o.id;
    const id = 'vinted:' + (tx != null ? tx : ('?' + lignes.length));
    // (1er nov., audit A10) Un prix illisible n'est jamais 0 € : la vente est
    // mise à part et DITE (`manque`), le total devient « au moins ».
    const eur = montantCommandeLu(o), masq = !!(masquee && masquee(o));
    const v = (versements && tx != null) ? versements[String(tx)] : null;
    const t = v ? Date.parse(v) : 0;
    if (eur == null) { if (!vus.has(id)) { vus.add(id); ecartees.push({ id, plateforme: 'Vinted', raison: 'prix pas lu', titre: o.title || '', manque: true, ts: t || null, tsVente: tsCommande(o) || null }); } continue; }
    // (16 nov. au soir, décision de Julien, lot deux-prix-compter) Une vente Pro à deux prix dont la liste
    // dépasse l'article de 2 € au plus est COMPTÉE au prix de l'article (`o.price`, posé par src/vintedPro.js) ;
    // l'écart (liste − article, centimes) suit la ligne (`ecartC`) pour être ÉCRIT à côté, jamais ajouté.
    const ecartPro = o._prixPro && o._prixPro.compter === true && Number.isSafeInteger(o._prixPro.ecartC) && o._prixPro.ecartC > 0 ? { ecartC: o._prixPro.ecartC } : o._prixPro && o._prixPro.aVerifier === true ? { proAVerif: true } : null;   // (27 déc.) détail Pro pas lu : comptée, « à vérifier »
    // (7 déc., reglages-donnees) AVANT « à dater » : sans date de versement, un prix Pro pas su partait dans le CA de l'année et DAC7 comme sûr.
    // (11 nov., lot vinted-pro) Compte Vinted PRO : un prix que Vinted contredit (liste ≠ article,
    // relevé muet) n'est pas su ⇒ mise à part et NOMMÉE — sauf une vente déjà déclarée, qui garde son mois.
    // (16 nov., lot argent-mieux) Les deux prix LUS sont gardés à côté (`deux`, centimes) : la liste groupée
    // dit « au moins » la somme du plus bas (jamais un des deux choisi pour le total, qui reste sans elles).
    if (o._prixPro && o._prixPro.compter === false && !(idx && idx.get(id))) { if (!vus.has(id)) { vus.add(id); const pp = o._prixPro; const deux = Number.isSafeInteger(pp.listeC) && Number.isSafeInteger(pp.artC) ? { listeC: pp.listeC, artC: pp.artC, releveC: Number.isSafeInteger(pp.releveC) ? pp.releveC : null } : null; ecartees.push({ id, plateforme: 'Vinted', raison: pp.raison || 'prix pas lu', code: pp.code || '', ...(deux ? { deux, auMoinsC: Math.min(deux.listeC, deux.artC) } : {}), titre: o.title || '', manque: true, ts: t || null, tsVente: tsCommande(o) || null, itemId: o.item_id != null ? String(o.item_id) : '' }); } continue; }
    // (22 déc., Vinted comme eBay) `compteVinted` : l'identifiant du compte Vinted de la vente (son identité) — le précompte
    // ne couvre que les comptes PRO (src/urssafPrecompte.js), le CA du mois est donc aussi publié par compte.
    const compteVinted = (o._acc && o._acc.vinted_user_id != null && String(o._acc.vinted_user_id)) || null;
    if (!t) { if (!vus.has(id)) { vus.add(id); aDaterOuDeclaree({ id, plateforme: 'Vinted', eur, titre: o.title || '', masquee: masq, o, dateVente: o.date, compteVinted, ...ecartPro }); } continue; }
    const l = { id, plateforme: 'Vinted', ts: t, ym: ymDeTs(t), eur, titre: o.title || '', masquee: masq, o, dateVente: o.date, compteVinted, ...ecartPro };
    { const x = retDe(tx); if (x && ymDeTs(t) >= '2027-01' && x.c <= Math.round(eur * 100)) { l.retC = x.c; if (x.taux != null) l.retTaux = x.taux; }
      else if (!x && credits && ymDeTs(t) >= '2027-01' && tx != null && credits.get(String(tx)) === Math.round(eur * 100)) l.retNul = true; }   // créditée de son prix entier : LUE sans retenue
    if (garde(l)) lignes.push(place(l));
  }
  for (const v of (lbc || [])) {
    if (!v || v.isSeller !== true || !v.txId) continue;
    if (lbcAnnulee(v) || !lbcFinalisee(v)) continue;
    // (3 nov.) Un compte Leboncoin, Vestiaire ou eBay écarté par SON choix
    // (Paramètres → Plateformes → Mes comptes, `excluAutre`, api/_lib/comptes-exclus.js) :
    // comme un compte Vinted exclu, sa vente n'entre dans AUCUN total.
    if (excluAutre && excluAutre('leboncoin', v)) { exclues += 1; continue; }
    const eur = v.price != null ? Number(v.price) / 100 : NaN;
    const id = 'lbc:' + v.txId;
    if (!isFinite(eur)) { if (!vus.has(id)) { vus.add(id); ecartees.push({ id, plateforme: 'Leboncoin', raison: 'prix inconnu', titre: v.title || '', manque: true }); } continue; }
    const t = Date.parse(v.dateVente || '');
    if (!t) { if (!vus.has(id)) { vus.add(id); aDaterOuDeclaree({ id, plateforme: 'Leboncoin', eur, titre: v.title || '', masquee: false }); } continue; }
    const l = { id, plateforme: 'Leboncoin', ts: t, ym: ymDeTs(t), eur, titre: v.title || '', masquee: false };
    if (garde(l)) lignes.push(place(l));
  }
  for (const e of (ebay || [])) {
    // (2 nov., audit P1) Une commande REMBOURSÉE EN PARTIE (`PARTIALLY_REFUNDED`)
    // sortait de partout sans rien dire : elle est mise à part et NOMMÉE (« au
    // moins »), son montant réel n'étant pas lu (§5 : un total partiel se dit).
    if (e && e.orderId && String(e.orderPaymentStatus || '').toUpperCase() === 'PARTIALLY_REFUNDED') {
      if (excluAutre && excluAutre('ebay', e)) { exclues += 1; continue; }
      const idp = 'ebay:' + e.orderId;
      if (!vus.has(idp)) { vus.add(idp); ecartees.push({ id: idp, plateforme: 'eBay', raison: 'remboursement partiel — montant à vérifier sur eBay', titre: (Array.isArray(e.lineItems) && e.lineItems[0] && e.lineItems[0].title) || '', manque: true, ts: dateePayeeEbay(e) || null }); }   // (1er janv.) datée : à part dans SON mois, pas dans tous
      continue;
    }
    if (!e || String(e.orderPaymentStatus || '').toUpperCase() !== 'PAID' || !e.orderId) continue;
    if (excluAutre && excluAutre('ebay', e)) { exclues += 1; continue; }
    // (revue argent, 19 oct.) Une commande ANNULÉE garde `PAID` (eBay le temps
    // du remboursement, et VRM quand il accepte une annulation :
    // `annulerCommandeRangee`). Ce n'est pas de l'argent reçu : hors du CA.
    if (!commandeEbayEngagee(e)) continue;
    const id = 'ebay:' + e.orderId;
    const recu = montantRecuEbay(e);
    // (2 nov., audit des données G1) `manque` : elle n'est dans AUCUN mois, le
    // « reçu », le CA déclaré et la carte URSSAF disent « au moins » et la nomment.
    if (recu.eur == null) { if (!vus.has(id)) { vus.add(id); ecartees.push({ id, plateforme: 'eBay', raison: recu.raison, titre: '', manque: true, ts: dateePayeeEbay(e) || null }); } continue; }
    const eur = recu.eur;
    // (15 déc., Julien : « tu ne calcules pas l'argent transféré du porte-monnaie vers un compte bancaire ») Datée à la
    // COMMANDE payée, toujours. Le versement d'eBay vers SA banque (Finances API, `_versementEbay`) ne date plus rien :
    // c'est un virement, pas une recette (`audit-argent-recu`).
    // (1er janv. 2027) … au jour où l'acheteur l'a PAYÉE, quand eBay le dit (`dateePayeeEbay`).
    const t = dateePayeeEbay(e);
    // (4 déc., chasse chiffres) `tsVente` : la date de la COMMANDE, pour « Finalisé ».
    const tsVenteE = Date.parse(e.creationDate || '') || null;
    // (11 nov., export comptable) Les frais eBay LUS (`totalMarketplaceFee`, en euros : `montantRecuEbay` l'a vérifié).
    const frais = Math.round(Number(e.totalMarketplaceFee.value) * 100) / 100;
    // (18 déc., décision de Julien — B1) `ca` : le CHIFFRE D'AFFAIRES déclaré = le prix de vente (dû au vendeur, port
    // retiré), AVANT les frais eBay — une charge, pas une déduction. `eur` reste l'argent reçu (frais retirés).
    const caE = Math.round(eur * 100 + frais * 100) / 100;
    if (!t) { if (!vus.has(id)) { vus.add(id); aDaterOuDeclaree({ id, plateforme: 'eBay', eur, ca: caE, frais, titre: '', masquee: false, tsVente: tsVenteE }); } continue; }
    const titre = (Array.isArray(e.lineItems) && e.lineItems[0] && e.lineItems[0].title) || '';
    // (22 déc., précompte eBay) `compteEbay` : la réf. du compte (son identité, 'principal' ou sa clé) — le précompte
    // ne couvre que les comptes PRO (src/urssafPrecompte.js), le CA du mois est donc aussi publié par compte.
    const l = { id, plateforme: 'eBay', ts: t, ym: ymDeTs(t), eur, ca: caE, frais, titre, masquee: false, dateeAu: tsVenteE && t > tsVenteE && ymDeTs(t) !== ymDeTs(tsVenteE) ? 'paiement' : 'commande', tsVente: tsVenteE, compteEbay: (e._compte ? String(e._compte) : (e.orderId || e.id ? 'principal' : '')) || null /* = identiteCompteVente('ebay', e) (src/identiteCompteVente.js), écrit ici pour que la règle recopiée côté serveur reste autonome */ };
    if (garde(l)) lignes.push(place(l));
  }
  // (1er nov., audit A2) VESTIAIRE : une vente compte si son montant REÇU est
  // sûr (`montantRecuVc` : la clé dit que c'est ce que Vestiaire te verse, en
  // euros) et datée de son VERSEMENT (`dateVersementVc`). Montant pas sûr ⇒
  // mise à part et NOMMÉE (`manque`) : le total dit « au moins », jamais un
  // total partiel présenté complet (§5). Finalisée sans date de versement ⇒
  // « à dater » ; pas encore versée ⇒ pas encore reçue (comme Vinted).
  for (const v of (vestiaire || [])) {
    if (!v || !v.id || vcVenteAnnulee(v)) continue;
    if (excluAutre && excluAutre('vestiaire', v)) { exclues += 1; continue; }
    const id = 'vestiaire:' + v.id;
    if (vus.has(id)) continue;
    const recu = montantRecuVc(v);
    if (recu.eur == null) { vus.add(id); ecartees.push({ id, plateforme: 'Vestiaire', raison: recu.raison, titre: '', manque: true, tsVente: dateVenteVc(v) || null }); continue; }
    const t = dateVersementVc(v);
    // (18 déc., décision de Julien — B1) Le CA déclaré = le PRIX DE VENTE lu (`caBrutVc`), la commission est une charge.
    // Une vente comptée (versée) au prix de vente pas lu ⇒ mise à part et NOMMÉE (« au moins »), jamais le versé à sa place.
    const brut = caBrutVc(v);
    if (brut.eur == null) { if (t || vcArgentVerse(v)) { vus.add(id); ecartees.push({ id, plateforme: 'Vestiaire', raison: brut.raison, titre: '', manque: true, tsVente: dateVenteVc(v) || null }); } continue; }
    const fraisV = Math.round(brut.eur * 100 - recu.eur * 100) / 100;
    // (4 déc., chasse chiffres) `tsVente` : la date de VENTE (`dateVenteVc`), pour « Finalisé » — `ts` reste celle du versement.
    const tsVenteV = dateVenteVc(v) || null;
    // (1er déc., #1576) VERSÉE selon la règle partagée (`vcArgentVerse` : le mot de la liste OU l'étape « paiement » de la frise) :
    // avant, une vente payée selon la frise seule n'était ni reçue, ni « à dater », ni « à venir ».
    if (!t) { if (vcArgentVerse(v)) { vus.add(id); aDaterOuDeclaree({ id, plateforme: 'Vestiaire', eur: recu.eur, ca: brut.eur, frais: fraisV, titre: '', masquee: false, tsVente: tsVenteV }); } continue; }
    const l = { id, plateforme: 'Vestiaire', ts: t, ym: ymDeTs(t), eur: recu.eur, ca: brut.eur, frais: fraisV, titre: '', masquee: false, tsVente: tsVenteV };
    if (garde(l)) lignes.push(place(l));
  }
  // (11 nov.) LES VENTES IMPORTÉES (Paramètres → Importer, src/importStock.js), marquées
  // `source: 'importe'`. Une vente importée dont le n° de commande est celui d'une vente
  // LUE par VRM (même identité `plateforme:n°`, lue avant ou après l'import) ne compte
  // pas : elle y est déjà. Jamais par le titre ni le montant (§5).
  const prefImp = { Vinted: 'vinted:', Leboncoin: 'lbc:', eBay: 'ebay:', Vestiaire: 'vestiaire:' };
  const lusImp = new Set();
  if ((importees || []).length) {
    for (const o of (vinted || [])) { const tx = o && (o.transaction_id != null ? o.transaction_id : o.id); if (tx != null) lusImp.add('vinted:' + tx); }
    for (const v of (lbc || [])) if (v && v.txId) lusImp.add('lbc:' + v.txId);
    for (const e of (ebay || [])) if (e && e.orderId) lusImp.add('ebay:' + e.orderId);
    for (const v of (vestiaire || [])) if (v && v.id) lusImp.add('vestiaire:' + v.id);
  }
  const eurImp = (p) => { const x = String(p == null ? '' : p).trim(); if (!x) return null; const n = Number(x.replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null; };
  const dejaLueImp = (v) => { const pr = prefImp[v.plateforme]; const r = String(v.ref == null ? '' : v.ref).trim(); return !!(pr && r && lusImp.has(pr + r)); };
  // Le CA DÉCLARÉ : daté au VERSEMENT écrit dans son fichier ; sans versement ⇒ « à
  // dater », dans aucun mois ; montant vide ⇒ mise à part et NOMMÉE (« au moins »).
  for (const v of (importees || [])) {
    if (!v || !v.id || dejaLueImp(v)) continue;
    const id = 'importe:' + v.id, pl = v.plateforme || 'Autre';
    if (vus.has(id)) continue;
    const eur = eurImp(v.prix);
    if (eur == null) { vus.add(id); ecartees.push({ id, plateforme: pl, raison: 'montant vide dans ton fichier', titre: v.titre || '', manque: true, importee: true }); continue; }
    const t = /^\d{4}-\d{2}-\d{2}$/.test(String(v.versement || '')) ? Date.parse(v.versement + 'T12:00:00') : 0;
    // (4 déc., chasse chiffres) `tsVente` : la date de VENTE de son fichier (jamais celle du versement), pour « Finalisé ».
    const tsVenteI = /^\d{4}-\d{2}-\d{2}$/.test(String(v.date || '')) ? Date.parse(v.date + 'T12:00:00') : null;
    if (!t) { vus.add(id); aDaterOuDeclaree({ id, plateforme: pl, eur, titre: v.titre || '', masquee: false, importee: true, tsVente: tsVenteI }); continue; }
    const l = { id, plateforme: pl, ts: t, ym: ymDeTs(t), eur, titre: v.titre || '', masquee: false, importee: true, tsVente: tsVenteI };
    if (garde(l)) lignes.push(place(l));
  }
  // (11 nov., saisie rapide) VENDU AILLEURS (main propre, entre amis, autre site) : l'argent
  // est reçu le jour de la vente ⇒ daté de la date SAISIE (src/venteAilleurs.js). Identité
  // `main:<annonce>` ; une paire dont la vente Vinted est comptée n'arrive jamais ici.
  for (const m of (main || [])) {
    if (!m || !m.id) continue;
    const id = 'main:' + m.id;
    const eur = Number(m.eur);
    if (vus.has(id) || !isFinite(eur) || eur <= 0) continue;
    const t = Number(m.ts) || 0;
    if (!t) { vus.add(id); aDaterOuDeclaree({ id, plateforme: 'Ailleurs', eur, titre: m.titre || '', masquee: false }); continue; }
    const l = { id, plateforme: 'Ailleurs', ts: t, ym: ymDeTs(t), eur, titre: m.titre || '', masquee: false };
    if (garde(l)) lignes.push(place(l));
  }
  // (24 déc., compta-juste-2, proposition 165) Une vente « affaire personnelle », sur SON choix (`perso(id)`, src/ventePersonnelle.js,
  // par SON identité) : hors du CA déclaré, des registres et des exports — rendue à part (`personnelles`) pour être DITE.
  const personnelles = [];
  if (typeof perso === 'function') {
    const horsPerso = (l) => { if (l && perso(l.id)) { personnelles.push(l); return false; } return true; };
    const gardees = lignes.filter(horsPerso), aDaterGardees = aDater.filter(horsPerso);
    lignes.length = 0; lignes.push(...gardees); aDater.length = 0; aDater.push(...aDaterGardees);
  }
  return { lignes, aDater, ecartees, exclues, declare: idx ? 'lu' : 'pasSu', personnelles, ...(retenuesRendues.length ? { retenuesRendues } : {}) };
};

export const ventesFaites = ({ vinted: vintedListe, lbc, ebay, vestiaire, cachee, excluAutre, importees, main, versements } = {}) => {
  // (11 déc.) `versements` (facultatif, tx → date, LA carte de `datesDeVersement`) : une vente VERSÉE est vendue, même si une
  // liste plus ancienne la dit encore « retour initié » (litige clos sans retour, `ventesAuVersement`). Absent ⇒ la liste seule.
  const vinted = ventesAuVersement(vintedListe, versements);
  const lignes = [], vus = new Set();
  let sansDate = 0, ecartees = 0;   // ecartees : commandes eBay au montant reçu illisible (montantRecuEbay)
  // (1er nov., audits A2 et A10) Les ventes FAITES dont l'argent ne se lit pas
  // (Vinted au prix illisible, Leboncoin au prix inconnu, Vestiaire au montant
  // pas sûr) : jamais 0 €, jamais tues — rangées ici, avec leur date de vente
  // quand on l'a (`ts`), pour que chaque total dise « au moins » et les NOMME.
  const nonComptees = [];
  const garde = (id) => { if (vus.has(id)) return false; vus.add(id); return true; };
  for (const o of (vinted || [])) {
    if (!o || (cachee && cachee(o))) continue;
    if (classifyOrderStatus(o.status) === 'cancelled') continue;
    const t = tsCommande(o); if (!t) continue;
    const tx = o.transaction_id != null ? o.transaction_id : o.id;
    if (tx != null && !garde('vinted:' + tx)) continue;
    const eurV = montantCommandeLu(o);
    if (eurV == null) { nonComptees.push({ plateforme: 'Vinted', raison: 'prix pas lu', ts: t }); continue; }
    // (11 déc., lot coherence-donnees) LA GARDE : une vente que Vinted CONTREDIT n'est pas montrée comme vraie. Le champ
    // machine dit `failed` (« Not sent. Buyer refunded. », mesuré : 4 en base) alors que l'état texte ne dit pas annulée ;
    // ou une date de vente à plus d'un jour dans le futur. Mise à part et NOMMÉE (« à vérifier »), jamais comptée, jamais
    // tue : le total dit « au moins » (src/coherence/invariants.js, `etatContreditParMachine`, `datesImpossibles`).
    if (String(o.transaction_user_status || '').toLowerCase() === 'failed') { nonComptees.push({ plateforme: 'Vinted', raison: 'à vérifier : remboursée selon Vinted', aVerifier: 'etat-contredit', ts: t }); continue; }
    if (t > Date.now() + 864e5) { nonComptees.push({ plateforme: 'Vinted', raison: 'à vérifier : date dans le futur', aVerifier: 'dates-impossibles', ts: null }); continue; }
    // (31 oct.) `compte` : le compte qui a vendu (Statistiques → « Par compte »), le même nom que le relevé des ventes.
    // (4 nov.) `tx` et `uid` : l'identité de la vente et de son compte, pour les statistiques des offres (src/statsOffres.js).
    // (16 nov. au soir, décision de Julien) Vente Pro à deux prix comptée au prix de l'article : l'écart suit la ligne, jamais compté.
    const ecartPro = o._prixPro && o._prixPro.compter === true && Number.isSafeInteger(o._prixPro.ecartC) && o._prixPro.ecartC > 0 ? { ecartC: o._prixPro.ecartC } : o._prixPro && o._prixPro.aVerifier === true ? { proAVerif: true } : null;   // (27 déc.) détail Pro pas lu : comptée, « à vérifier »
    lignes.push({ plateforme: 'Vinted', ts: t, eur: eurV, compte: String((o._acc && (o._acc.login || o._acc.vinted_user_id)) || ''), uid: String((o._acc && o._acc.vinted_user_id) || ''), tx: tx != null ? String(tx) : '', ...(o.title ? { titre: String(o.title) } : {}), ...ecartPro });   // (1er janv. 2027) le titre de CETTE commande : la liste sous « Vendu » (Argent) dit quel article, pas seulement le compte
  }
  for (const v of (lbc || [])) {
    if (!v || v.isSeller !== true || !v.txId || lbcAnnulee(v)) continue;
    if (excluAutre && excluAutre('leboncoin', v)) continue;   // (3 nov.) compte écarté par son choix
    const eur = v.price != null ? Number(v.price) / 100 : NaN;
    if (!isFinite(eur)) { if (garde('lbc:' + v.txId)) nonComptees.push({ plateforme: 'Leboncoin', raison: 'prix inconnu', ts: Date.parse(v.dateVente || '') || null }); continue; }
    const t = Date.parse(v.dateVente || '');
    if (!t) { if (garde('lbc:' + v.txId)) sansDate += 1; continue; }
    // (1er nov., audit A11) Une date posée à la main (`dateSaisie`, rangée à midi
    // par `avecDatesLbc`) ou lue sans heure n'a pas d'HEURE : elle ne compte dans
    // aucune case « Quand tu vends » (`heureLue: false` ⇒ « sans heure »).
    if (garde('lbc:' + v.txId)) lignes.push({ plateforme: 'Leboncoin', ts: t, eur, compte: String(v.account || ''), tx: String(v.txId), heureLue: !(v.dateSaisie === true || /^\d{4}-\d{2}-\d{2}$/.test(String(v.dateVente).trim())) });
  }
  for (const e of (ebay || [])) {
    if (e && excluAutre && excluAutre('ebay', e)) continue;   // (3 nov.) compte écarté par son choix
    // (2 nov., P1) Remboursée en partie : vendue, mais son montant n'est pas sûr ⇒ nommée.
    if (e && e.orderId && String(e.orderPaymentStatus || '').toUpperCase() === 'PARTIALLY_REFUNDED') { if (garde('ebay:' + e.orderId)) nonComptees.push({ plateforme: 'eBay', raison: 'remboursement partiel — montant à vérifier', ts: Date.parse(e.creationDate || '') || null }); continue; }
    if (!e || String(e.orderPaymentStatus || '').toUpperCase() !== 'PAID' || !e.orderId) continue;
    if (!commandeEbayEngagee(e)) continue;   // annulée : rien de vendu (même règle que le CA déclaré)
    const eur = montantRecuEbay(e).eur, t = Date.parse(e.creationDate || '');
    // (2 nov., audit des données G1) Frais eBay pas encore lus, autre devise :
    // la commande est VENDUE mais son argent ne se lit pas — NOMMÉE comme les
    // autres (`nonComptees`, avec sa date), sinon Ma journée, Statistiques, le
    // widget et le bilan disaient un « vendu » complet sans elle (§5).
    if (eur == null && !vus.has('ebay:' + e.orderId)) nonComptees.push({ plateforme: 'eBay', raison: montantRecuEbay(e).raison, ts: t || null });
    if (eur == null) { if (garde('ebay:' + e.orderId)) ecartees += 1; continue; }
    if (!t) continue;
    if (garde('ebay:' + e.orderId)) lignes.push({ plateforme: 'eBay', ts: t, eur, compte: String(e._pseudo || e._compte || ''), tx: String(e.orderId) });   // (11 nov.) `tx` : l'identité de la vente (Statistiques → Par catégorie)
  }
  // VESTIAIRE, au jour de la VENTE : compté si le montant reçu est sûr et la
  // vente datée ; sinon NOMMÉ (`nonComptees`), jamais deviné.
  for (const v of (vestiaire || [])) {
    if (!v || !v.id || vcVenteAnnulee(v) || (excluAutre && excluAutre('vestiaire', v)) || !garde('vestiaire:' + v.id)) continue;
    const t = dateVenteVc(v), recu = montantRecuVc(v);
    if (recu.eur == null) { nonComptees.push({ plateforme: 'Vestiaire', raison: recu.raison, ts: t || null }); continue; }
    if (!t) { nonComptees.push({ plateforme: 'Vestiaire', raison: 'vente pas datée', ts: null }); continue; }
    lignes.push({ plateforme: 'Vestiaire', ts: t, eur: recu.eur, compte: String(v.compte || ''), tx: String(v.id) });
  }
  // (11 nov.) LES VENTES IMPORTÉES (Paramètres → Importer, src/importStock.js), marquées
  // `source: 'importe'`. Une vente importée dont le n° de commande est celui d'une vente
  // LUE par VRM (même identité `plateforme:n°`, lue avant ou après l'import) ne compte
  // pas : elle y est déjà. Jamais par le titre ni le montant (§5).
  const prefImp = { Vinted: 'vinted:', Leboncoin: 'lbc:', eBay: 'ebay:', Vestiaire: 'vestiaire:' };
  const lusImp = new Set();
  if ((importees || []).length) {
    for (const o of (vinted || [])) { const tx = o && (o.transaction_id != null ? o.transaction_id : o.id); if (tx != null) lusImp.add('vinted:' + tx); }
    for (const v of (lbc || [])) if (v && v.txId) lusImp.add('lbc:' + v.txId);
    for (const e of (ebay || [])) if (e && e.orderId) lusImp.add('ebay:' + e.orderId);
    for (const v of (vestiaire || [])) if (v && v.id) lusImp.add('vestiaire:' + v.id);
  }
  const eurImp = (p) => { const x = String(p == null ? '' : p).trim(); if (!x) return null; const n = Number(x.replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null; };
  const dejaLueImp = (v) => { const pr = prefImp[v.plateforme]; const r = String(v.ref == null ? '' : v.ref).trim(); return !!(pr && r && lusImp.has(pr + r)); };
  // VENDU : au jour de la VENTE écrit dans son fichier (sans heure : `heureLue: false`).
  for (const v of (importees || [])) {
    if (!v || !v.id || dejaLueImp(v) || !garde('importe:' + v.id)) continue;
    const pl = v.plateforme || 'Autre';
    const t = /^\d{4}-\d{2}-\d{2}$/.test(String(v.date || '')) ? Date.parse(v.date + 'T12:00:00') : 0;
    const eur = eurImp(v.prix);
    // (10 déc., ventes-email-plateformes) Une vente Leboncoin / eBay / Vestiaire connue PAR E-MAIL seulement (`source: 'email'`,
    // src/ventesEmailSites.js `pourVendu`) passe par la même entrée : même identité `plateforme:n°` (la capture du même n° la
    // fait sortir), mais elle n'est pas « importée » et son montant manquant se dit « pas lu dans l'e-mail ».
    const parEmail = v.source === 'email';
    const marque = parEmail ? { email: true } : { importee: true };
    if (eur == null) { nonComptees.push({ plateforme: pl, raison: parEmail ? 'montant pas lu dans l’e-mail' : 'montant vide dans ton fichier', ts: t || null, ...marque }); continue; }
    // (1er déc., tout-compter) Sans date : NOMMÉE à son site (« vente pas datée »), plus comptée dans `sansDate` — que
    // chaque écran dit « Leboncoin sans date » (une vente importée ou vendue ailleurs y était annoncée « Leboncoin »).
    if (!t) { nonComptees.push({ plateforme: pl, raison: 'vente pas datée', ts: null, ...marque }); continue; }
    // (10 déc.) Une vente par e-mail porte SON identité (`tx` : le n° de commande ou d'annonce lu) et son titre (affichage) :
    // « Dernières ventes » d'Aujourd'hui la montre comme les autres (jamais par le titre).
    lignes.push({ plateforme: pl, ts: t, eur, compte: '', heureLue: false, ...marque, ...(parEmail ? { tx: String(v.ref || v.id), titre: String(v.titre || '') } : {}) });
  }
  // (11 nov., saisie rapide) VENDU AILLEURS, au jour SAISI (src/venteAilleurs.js).
  for (const m of (main || [])) {
    if (!m || !m.id || !garde('main:' + m.id)) continue;
    const eur = Number(m.eur), t = Number(m.ts) || 0;
    if (!isFinite(eur) || eur <= 0) continue;
    if (!t) { nonComptees.push({ plateforme: 'Ailleurs', raison: 'vente pas datée', ts: null }); continue; }
    lignes.push({ plateforme: 'Ailleurs', ts: t, eur, compte: '', tx: 'main:' + m.id });
  }
  return { lignes, sansDate, ecartees, nonComptees };
};

export const compteEcarteChoix = (uid, masques, panneau) => {
  const k = String(uid ?? '');
  const pa = panneau || {};
  if (pa[k] === false) return false;
  return (masques && masques.has(k)) || pa[k] === true;
};

export const compteEcarteRegle = (uid, masques, panneau, regle) => compteEcarteChoix(uid, masques, panneau) || venteHorsPlan(regle, uid);

export const datesDeVersement = (txn, releve, conversations, emails) => {
  if (!Array.isArray(txn)) return null;
  const jourOk = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d) && !isNaN(Date.parse(d));
  const identite = (tx) => (tx == null ? '' : String(tx).trim());
  const out = {};
  const sources = new Map();
  const poser = (src, carte) => { for (const [tx, d] of carte) if (out[tx] == null) { out[tx] = d; sources.set(tx, src); } };
  const uneSource = (lignes, lire) => {
    const vus = new Map();
    for (const r of (Array.isArray(lignes) ? lignes : [])) {
      const x = r ? lire(r) : null;
      if (!x) continue;
      const tx = identite(x.tx);
      if (!/^\d{1,20}$/.test(tx) || !jourOk(x.d)) continue;
      const q = vus.get(tx);
      if (!q) vus.set(tx, { d: x.d, jours: new Set([x.d.slice(0, 10)]) });
      else q.jours.add(x.d.slice(0, 10));
    }
    const carte = new Map();
    for (const [tx, q] of vus) if (q.jours.size === 1) carte.set(tx, q.d);
    return carte;
  };
  poser('transaction', uneSource(txn, (r) => (String(r.s) === '450' ? { tx: r.tx, d: r.su } : null)));
  if (releve && typeof releve === 'object') poser('releve', uneSource(Object.entries(releve), ([tx, d]) => ({ tx, d })));
  poser('conversation', uneSource(conversations, (r) => (r.src === 'conversation' ? { tx: r.tx, d: r.at } : null)));
  poser('email', uneSource(emails, (r) => ({ tx: r.tx, d: r.at })));
  Object.defineProperty(out, '__vrmSources', { value: sources, enumerable: false });
  Object.defineProperty(out, '__vrmParReleve', { value: new Set([...sources].filter(([, s]) => s === 'releve').map(([tx]) => tx)), enumerable: false });
  return out;
};

export function typeCompteVinted(json) {
  const u = json && typeof json === 'object' ? (json.user && typeof json.user === 'object' ? json.user : null) : null;
  if (!u) return null;
  const ba = u.business_account;
  const baid = u.business_account_id;
  if (u.business === true || (ba && typeof ba === 'object') || (baid != null && baid !== 0 && baid !== '')) return true;
  if (u.business === false && (ba == null) && (baid == null || baid === 0 || baid === '')) return false;
  return null;
}

export const compteEcarte = compteEcarteRegle;
