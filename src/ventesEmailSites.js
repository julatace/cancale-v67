// ══════════════════════════════════════════════════════════════════════════════
// LES VENTES LEBONCOIN, EBAY, VESTIAIRE CONNUES PAR E-MAIL SEULEMENT (10 déc.)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (10 déc.) : « J'ai une vente sur Vestiaire Collective. Je n'ai pas encore chargé l'extension dessus, mais je
// veux déjà que tu puisses lire le mail de la vente. […] Fais pareil pour Leboncoin, pareil pour eBay. »
// Le serveur range chaque e-mail de vente reconnu sans gabarit dans SA ligne `vente_email_{site}_{c|a|m}{…}`
// (api/_lib/vente-email-classeur.js). Ce module PUR dit lesquelles se montrent, et comment elles comptent :
//   · une vente ANNULÉE ou RETOURNÉE (l'évènement daté par un e-mail sûr) ne se montre pas ;
//   · l'IDENTITÉ décide si la capture du site la porte déjà (jamais le titre, §5) : Vestiaire = l'identifiant de
//     l'article (`productId`), Leboncoin = n° de transaction ou id d'annonce, eBay = n° de commande ou n° d'objet.
//     Portée par la capture ⇒ la capture gagne, la ligne e-mail sort (jamais deux ventes) ;
//   · une capture « pas sue » (`null` / `undefined`) ⇒ RIEN de ce site n'entre (on ne peut pas savoir si c'est un double) ;
//   · `sure` ⇒ comptée dans VENDU (au jour de l'e-mail, sans heure : `heureLue: false`) si son montant se lit selon la
//     règle VENDU du site (Vestiaire et eBay : le NET reçu ; Leboncoin : le prix de vente) — sinon NOMMÉE « montant pas
//     lu dans l'e-mail » (jamais 0 €) ; jamais dans le CA déclaré (daté au VERSEMENT, §5) ;
//   · `probable` ⇒ montrée « à confirmer », HORS de tout total.
// Exécuté par scripts/audit-ventes-email-sites.cjs (mutations comprises).
// ══════════════════════════════════════════════════════════════════════════════

const str = (v) => String(v == null ? '' : v).trim();
export const SITES_EMAIL = Object.freeze(['vestiaire', 'leboncoin', 'ebay']);
export const NOM_SITE = Object.freeze({ vestiaire: 'Vestiaire', leboncoin: 'Leboncoin', ebay: 'eBay' });
export const JOURS_VENTES_EMAIL_SITES = 60;

// La requête PROJETÉE (§4.4 : jamais `select=data`) : les seuls champs lus.
export function requeteVentesEmailSites() {
  return 'id=like.vente_email_*&select=id,site:data->>site,commande:data->>commande,annonce:data->>annonce,titre:data->>titre,'
    + 'limite:data->>limite,issue:data->>issue,vente:data->>vente,venduLe:data->>venduLe,montant:data->montant,ev:data->evenements';
}

const montantEur = (m) => (m && typeof m === 'object' && str(m.devise).toUpperCase() === 'EUR' && Number.isFinite(Number(m.valeur)) && Number(m.valeur) >= 0 ? Math.round(Number(m.valeur) * 100) / 100 : null);
// LE MONTANT VENDU selon la règle VENDU du site (la même que `ventesFaites`) : Vestiaire et eBay comptent ce que le site
// te VERSE (net) ; Leboncoin compte le prix de vente. Autre devise, ou pas ce libellé ⇒ null (« pas lu »), jamais un autre.
export function montantVenduEmail(site, montant) {
  const m = montant && typeof montant === 'object' ? montant : {};
  if (site === 'leboncoin') return montantEur(m.prix);
  return montantEur(m.net);
}

// Les identités CAPTURÉES par site (pour sortir une ligne e-mail que la capture porte déjà).
//   vc   : ventes Vestiaire (`{ id, productId }`) ; lbc : ventes Leboncoin (`{ txId, itemId }`) ;
//   ebay : commandes eBay (`{ orderId, lineItems[].legacyItemId }`). `null`/`undefined` = pas su.
export function identitesCapturees({ vc, lbc, ebay } = {}) {
  const ens = (arr, f) => (Array.isArray(arr) ? new Set(arr.flatMap((x) => (x ? f(x) : [])).map(str).filter(Boolean)) : null);
  return {
    vestiaire: ens(vc, (v) => [v.id, v.productId]),
    leboncoin: ens(lbc, (v) => [v.txId, v.itemId]),
    ebay: ens(ebay, (e) => [e.orderId, ...((Array.isArray(e.lineItems) ? e.lineItems : []).map((l) => l && l.legacyItemId))]),
  };
}

const vrai = (v) => v === true || v === 'true';
// Les ventes e-mail à MONTRER. `lignes` : les lignes projetées (`undefined` lecture, `null` pas su ⇒ aucune).
// Rend { sures, aConfirmer } — chaque élément : { cle, site, commande, annonce, titre, limite, t, eur, issue }.
export function ventesEmailSites({ lignes, vc, lbc, ebay, maintenant = Date.now() } = {}) {
  const out = { sures: [], aConfirmer: [] };
  if (!Array.isArray(lignes)) return out;
  const capt = identitesCapturees({ vc, lbc, ebay });
  const depuis = maintenant - JOURS_VENTES_EMAIL_SITES * 86400000;
  const vues = new Set();
  for (const l of lignes) {
    if (!l || !/^vente_email_(vestiaire|leboncoin|ebay)_[cam][A-Za-z0-9_]{1,60}$/.test(str(l.id))) continue;
    const site = str(l.site);
    if (!SITES_EMAIL.includes(site) || !str(l.id).startsWith(`vente_email_${site}_`)) continue;
    if (!vrai(l.vente)) continue;                                            // une fin seule n'est pas une vente
    const ev = l.ev && typeof l.ev === 'object' ? l.ev : {};
    if (ev.annulation || ev.retour) continue;                               // défaite par un e-mail sûr
    const t = Date.parse(str(l.venduLe));
    if (!Number.isFinite(t) || t < depuis || t > maintenant + 86400000) continue;
    const ids = capt[site];
    if (!ids) continue;                                                     // capture pas sue : on ne sait pas si c'est un double
    const commande = str(l.commande), annonce = str(l.annonce);
    if ((commande && ids.has(commande)) || (annonce && ids.has(annonce))) continue;   // la capture gagne
    const cle = str(l.id);
    if (vues.has(cle)) continue;
    vues.add(cle);
    const issue = str(l.issue) === 'sure' ? 'sure' : 'probable';
    const x = { cle, site, commande, annonce, titre: str(l.titre).slice(0, 160), limite: str(l.limite), t, eur: montantVenduEmail(site, l.montant), issue,
      // Le montant ÉCRIT dans l'e-mail, pour l'affichage seulement (prix de vente, sinon le net, en euros) — jamais compté.
      affiche: (() => { const m = l.montant && typeof l.montant === 'object' ? l.montant : {}; const p = montantEur(m.prix); return p != null ? p : montantEur(m.net); })(),
      // (§5) Un colis reçu par le site, ou un versement : plus « à envoyer ».
      parti: !!(ev.recu || ev.paiement) };
    (issue === 'sure' ? out.sures : out.aConfirmer).push(x);
  }
  const recent = (a, b) => b.t - a.t;
  out.sures.sort(recent); out.aConfirmer.sort(recent);
  return out;
}

// CE QUE LE GROUPE « Reçues par e-mail » MONTRE : les sûres encore à envoyer (ni reçues par le site, ni versées), puis
// les « à confirmer ». Une liste pas lue (`null`) ⇒ rien.
export function aMontrer(liste) {
  if (!liste || typeof liste !== 'object') return [];
  return [...(Array.isArray(liste.sures) ? liste.sures.filter((x) => x && !x.parti) : []), ...(Array.isArray(liste.aConfirmer) ? liste.aConfirmer : [])];
}
// LA PAGE DE LA VENTE sur son site, par le n° LU dans l'e-mail (jamais deviné) ; rien de sûr ⇒ la page des ventes du site.
export function lienVenteSite(x) {
  if (!x || !SITES_EMAIL.includes(x.site)) return '';
  if (x.site === 'ebay') return /^\d{2}-\d{5}-\d{5}$/.test(str(x.commande)) ? `https://www.ebay.fr/mesh/ord/details?orderid=${encodeURIComponent(x.commande)}` : 'https://www.ebay.fr/sh/ord';
  if (x.site === 'leboncoin') return /^\d{5,20}$/.test(str(x.commande)) ? `https://www.leboncoin.fr/compte/part/transaction/${encodeURIComponent(x.commande)}` : 'https://www.leboncoin.fr/compte/part/mes-transactions';
  return 'https://www.vestiairecollective.com/';
}

// Le JOUR de Paris d'un instant (AAAA-MM-JJ) — la date de vente portée à VENDU (sans heure).
export function jourParis(ms) {
  try {
    const p = {}; for (const x of new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ms))) p[x.type] = x.value;
    return `${p.year}-${p.month}-${p.day}`;
  } catch (_) { return ''; }
}
// Les ventes SÛRES dans la forme que VENDU lit (`ventesFaites`, entrée `importees`) : identité `plateforme:n°` (la capture
// du même n° les fait sortir là aussi), date = le jour de l'e-mail, prix = le montant VENDU ou '' (NOMMÉE « montant pas lu
// dans l'e-mail »), `source: 'email'`. Les « à confirmer » n'y sont jamais.
export function pourVendu(sures) {
  return (Array.isArray(sures) ? sures : []).filter((x) => x && x.issue === 'sure').map((x) => ({
    id: 'email:' + x.cle, plateforme: NOM_SITE[x.site] || x.site, ref: x.commande || x.annonce || '', date: jourParis(x.t),
    prix: x.eur != null ? String(x.eur) : '', titre: x.titre || '', source: 'email',
  }));
}
