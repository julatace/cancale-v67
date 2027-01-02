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
// ⚠️⚠️ (2 janv. 2027, Julien : « la vente ne peut pas être faite parce qu'un mail est envoyé […] là, on est directement accès à
// l'application ») UNE VENTE eBAY NE VIENT QUE D'eBAY (sa connexion directe, `ebay_commandes`) : aucune ligne `vente_email_ebay_*` n'est une
// vente, ni « à confirmer », ni « à vérifier », nulle part (Ventes, Aujourd'hui, VENDU, widget, rappels, bilan). Leboncoin et Vestiaire, sans
// connexion directe, gardent la leur.
export const SITES_VENTE_PAR_EMAIL = Object.freeze(['vestiaire', 'leboncoin']);
export const NOM_SITE = Object.freeze({ vestiaire: 'Vestiaire', leboncoin: 'Leboncoin', ebay: 'eBay' });
export const JOURS_VENTES_EMAIL_SITES = 60;

// La requête PROJETÉE (§4.4 : jamais `select=data`) : les seuls champs lus.
export function requeteVentesEmailSites() {
  return 'id=like.vente_email_*&select=id,site:data->>site,commande:data->>commande,annonce:data->>annonce,titre:data->>titre,'
    + 'limite:data->>limite,sujet:data->>sujet,issue:data->>issue,vente:data->>vente,venduLe:data->>venduLe,montant:data->montant,ev:data->evenements';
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

// ── LEBONCOIN : « PEUT-ÊTRE DÉJÀ DANS TES VENTES » (10 déc., demande du coordinateur) ──────────────────────────────────
// Tant que le n° de l'e-mail Leboncoin n'est PAS prouvé égal au n° de transaction que lit l'extension (`purchase_id` :
// aucun e-mail de vente Leboncoin n'est encore arrivé pour le mesurer), une vente e-mail et une vente CAPTURÉE du même
// site, au même montant et au même jour, sans identité commune, sont PEUT-ÊTRE la même : la vente e-mail passe « à
// confirmer — peut-être déjà dans tes ventes », HORS de tout total (jamais comptée deux fois). Jamais fusionnées pour
// autant (§5 : jamais par le titre ni par la ressemblance) ; c'est le doute qui écarte, pas la ressemblance qui relie.
//   · montant : un montant inconnu d'un côté ne prouve pas la différence ⇒ compatible ;
//   · jour : la date de VENTE lue (`dateVente`, Paris) ; sans elle, la capture (`at`) à 3 jours au plus ⇒ compatible.
// Le compte de l'e-mail n'est pas connu (l'e-mail ne dit pas quel compte Leboncoin) : tout le site est comparé.
const centimes = (v) => (Number.isFinite(Number(v)) ? Math.round(Number(v) * 100) : null);
export function peutEtreDejaLbc(x, lbc) {
  if (!x || x.site !== 'leboncoin' || !Array.isArray(lbc)) return false;
  const montants = [x.montantsC].flat().filter((c) => c != null);
  const jour = jourParis(x.t);
  for (const v of lbc) {
    if (!v || v.isSeller === false) continue;
    const cap = [centimes(v.price != null ? Number(v.price) / 100 : null), centimes(v.prixListe != null ? Number(v.prixListe) / 100 : null)].filter((c) => c != null);
    const memeMontant = !montants.length || !cap.length || cap.some((c) => montants.includes(c));
    if (!memeMontant) continue;
    const dv = Date.parse(str(v.dateVente));
    const memeJour = Number.isFinite(dv) ? jourParis(dv) === jour : (() => { const a = Date.parse(str(v.at)); return Number.isFinite(a) && Math.abs(a - x.t) <= 3 * 86400000; })();
    if (memeJour) return true;
  }
  return false;
}
// (29 déc., revue e-mails #1 #35) LES LIGNES D'UNE MÊME VENTE sous deux identités (`_c{commande}` et `_a{annonce}`, rangées
// avant que le serveur ne cherche aussi par les champs) : par identité seule (§5), jamais par le titre.
//   · même site, même commande non vide ⇒ une vente (la ligne `_c` garde, l'autre est absorbée) ;
//   · une ligne SANS commande dont l'annonce est portée par UNE seule ligne avec commande ⇒ absorbée par elle ;
//     par PLUSIEURS (annonce à plusieurs exemplaires) ⇒ elle reste, « à confirmer » (`doute`), hors de tout total.
// Les évènements de la ligne absorbée (annulation, retour, colis reçu, versement) passent à la ligne qui garde.
export function regrouperParIdentite(lignes) {
  const absorbees = new Set(), doute = new Set(), evPlus = new Map();
  const L = (Array.isArray(lignes) ? lignes : []).filter(Boolean);
  const evBrut = (l) => (l && l.ev && typeof l.ev === 'object' ? l.ev : {});
  const absorber = (l, garde) => {
    absorbees.add(str(l.id));
    const e = { ...(evPlus.get(str(garde.id)) || {}) };
    for (const [k, v] of Object.entries(evBrut(l))) if (v && !e[k]) e[k] = v;
    if (vrai(l.vente)) e.venteAbsorbee = true;
    evPlus.set(str(garde.id), e);
  };
  const parCmd = new Map();
  for (const l of L) { const c = str(l.commande); if (!c) continue; const k = str(l.site) + '|' + c; if (!parCmd.has(k)) parCmd.set(k, []); parCmd.get(k).push(l); }
  for (const g of parCmd.values()) {
    if (g.length < 2) continue;
    const garde = g.find((l) => /_c/.test(str(l.id).replace(/^vente_email_[a-z]+_/, '_'))) || g[0];
    for (const l of g) if (l !== garde) absorber(l, garde);
  }
  // Une ligne VIDE (ni article, ni montant : « Cet objet n'a pas encore été vendu ? ») n'est pas absorbée : elle reste « à vérifier ».
  const montantLu = (l) => { const m = l && l.montant && typeof l.montant === 'object' ? l.montant : {}; return ['net', 'prix', 'total'].some((k) => m[k] && typeof m[k] === 'object' && m[k].valeur != null && m[k].valeur !== '' && Number.isFinite(Number(m[k].valeur))); };
  for (const l of L) {
    if (str(l.commande) || !str(l.annonce) || absorbees.has(str(l.id))) continue;
    if (vrai(l.vente) && !str(l.titre) && !montantLu(l)) continue;
    const m = L.filter((o) => o !== l && !absorbees.has(str(o.id)) && str(o.site) === str(l.site) && str(o.commande) && str(o.annonce) === str(l.annonce));
    if (m.length === 1) absorber(l, m[0]); else if (m.length > 1) doute.add(str(l.id));
  }
  const evDe = (l) => { const e = { ...evBrut(l) }; for (const [k, v] of Object.entries(evPlus.get(str(l.id)) || {})) if (v && !e[k]) e[k] = v; return e; };
  return { absorbees, evDe, doute };
}

// Les ventes e-mail à MONTRER. `lignes` : les lignes projetées (`undefined` lecture, `null` pas su ⇒ aucune).
// Rend { sures, aConfirmer } — chaque élément : { cle, site, commande, annonce, titre, limite, t, eur, issue, sujet, aVerifier }.
export function ventesEmailSites({ lignes, vc, lbc, ebay, maintenant = Date.now(), sites = SITES_VENTE_PAR_EMAIL } = {}) {
  const out = { sures: [], aConfirmer: [], anciennes: [] };
  if (!Array.isArray(lignes)) return out;
  const capt = identitesCapturees({ vc, lbc, ebay });
  const depuis = maintenant - JOURS_VENTES_EMAIL_SITES * 86400000;
  const vues = new Set();
  const valides = lignes.filter((l) => l && /^vente_email_(vestiaire|leboncoin|ebay)_[cam][A-Za-z0-9_]{1,60}$/.test(str(l.id))
    && sites.includes(str(l.site)) && str(l.id).startsWith(`vente_email_${str(l.site)}_`));
  const { absorbees, evDe, doute } = regrouperParIdentite(valides);
  for (const l of valides) {
    const site = str(l.site);
    if (absorbees.has(str(l.id))) continue;                                // (29 déc., #1 #35) la même vente, rangée sous son autre identité
    const ev = evDe(l);
    if (!vrai(l.vente) && !ev.venteAbsorbee) continue;                      // une fin seule n'est pas une vente
    if (ev.annulation || ev.retour) continue;                               // défaite par un e-mail sûr
    const t = Date.parse(str(l.venduLe));
    if (!Number.isFinite(t) || t > maintenant + 86400000) continue;
    // (29 déc., revue e-mails #0) La fenêtre de 60 jours borne ce qui se MONTRE (« à envoyer », « à confirmer ») — jamais VENDU :
    // une vente sûre d'octobre connue seulement par e-mail restait comptée en octobre ; elle en sortait en silence au 61e jour.
    const ancienne = t < depuis;
    const ids = capt[site];
    if (!ids) continue;                                                     // capture pas sue : on ne sait pas si c'est un double
    const commande = str(l.commande), annonce = str(l.annonce);
    // La capture gagne. (29 déc., #7) eBay : une commande LUE se juge sur la commande seule — le n° d'objet n'est pas l'identité
    // d'une vente (une annonce à plusieurs exemplaires porte plusieurs commandes) ; l'annonce ne juge qu'une ligne sans commande.
    if ((commande && ids.has(commande)) || (annonce && ids.has(annonce) && !(site === 'ebay' && commande))) continue;
    // … sa commande LUE absente de la capture, son objet capté par une AUTRE commande ⇒ peut-être la même, peut-être un 2e exemplaire :
    // jamais cachée (un colis caché est un colis perdu), jamais comptée deux fois — « à confirmer », hors de tout total.
    const objetCapte = site === 'ebay' && !!commande && !!annonce && ids.has(annonce);
    if (ancienne && str(l.issue) !== 'sure') continue;                      // une « à confirmer » de plus de 60 jours ne se montre plus
    const cle = str(l.id);
    if (vues.has(cle)) continue;
    vues.add(cle);
    const issue = str(l.issue) === 'sure' ? 'sure' : 'probable';
    const x = { cle, site, commande, annonce, titre: str(l.titre).slice(0, 160), limite: str(l.limite), t, eur: montantVenduEmail(site, l.montant), issue,
      // Le montant ÉCRIT dans l'e-mail, pour l'affichage seulement (prix de vente, sinon le net, en euros) — jamais compté.
      affiche: (() => { const m = l.montant && typeof l.montant === 'object' ? l.montant : {}; const p = montantEur(m.prix); return p != null ? p : montantEur(m.net); })(),
      // (§5) Un colis reçu par le site, ou un versement : plus « à envoyer ».
      parti: !!(ev.recu || ev.paiement || ancienne) };
    if (ancienne) x.ancienne = true;                                        // dans VENDU (`venduDe`), plus montrée ni « à envoyer » (liste `anciennes`)
    if (doute.has(cle) || objetCapte) { x.issue = 'probable'; x.peutEtreDeja = true; }    // (#1) annonce seule, portée par plusieurs commandes : rien deviné
    const mm = l.montant && typeof l.montant === 'object' ? l.montant : {};
    x.montantsC = [montantEur(mm.prix), montantEur(mm.net), montantEur(mm.total)].filter((v) => v != null).map((v) => Math.round(v * 100));
    // Leboncoin : même montant, même jour qu'une vente déjà captée, sans identité commune ⇒ « peut-être déjà », hors totaux.
    if (site === 'leboncoin' && peutEtreDejaLbc(x, lbc)) { x.issue = 'probable'; x.peutEtreDeja = true; }
    // (28 déc., mail-ebay — Julien : « Erreur ») Une « vente » SANS montant, SANS article et SANS n° de commande n'est pas une vente
    // à expédier : un e-mail d'eBay « Cet objet n'a pas encore été vendu ? » était rangé « À expédier · Vente eBay · — ». Elle
    // passe « à vérifier » (un montant lu dans une autre devise compte comme lu), HORS de tout total (ni VENDU, ni À expédier, ni le widget), avec le SUJET de son e-mail — jamais cachée.
    const montantLu = ['net', 'prix', 'total'].some((k) => mm[k] && typeof mm[k] === 'object' && mm[k].valeur != null && mm[k].valeur !== '' && Number.isFinite(Number(mm[k].valeur)));
    if (!commande && !x.titre && !montantLu) { x.issue = 'probable'; x.aVerifier = true; }
    // (29 déc., semaine-site — Julien : « j'ai même pas vendu sur eBay ») Sur eBay, une vente se PROUVE par son n° de commande ou par
    // le montant de l'avis de vente : un e-mail qui ne porte ni l'un ni l'autre (un n° d'objet seul, un titre seul) n'est pas une
    // vente sûre — « à vérifier », hors de tout total (ni « Ventes de la semaine par site », ni VENDU, ni À expédier).
    if (site === 'ebay' && !commande && !montantLu) { x.issue = 'probable'; x.aVerifier = true; }
    x.sujet = str(l.sujet).slice(0, 160);
    (ancienne ? out.anciennes : x.issue === 'sure' ? out.sures : out.aConfirmer).push(x);
  }
  const recent = (a, b) => b.t - a.t;
  out.sures.sort(recent); out.aConfirmer.sort(recent); out.anciennes.sort(recent);
  return out;
}

// CE QUE LE GROUPE « Reçues par e-mail » MONTRE : les sûres encore à envoyer (ni reçues par le site, ni versées), puis
// les « à confirmer ». Une liste pas lue (`null`) ⇒ rien.
export function aMontrer(liste) {
  if (!liste || typeof liste !== 'object') return [];
  return [...(Array.isArray(liste.sures) ? liste.sures.filter((x) => x && !x.parti) : []), ...(Array.isArray(liste.aConfirmer) ? liste.aConfirmer : [])];
}
// LES COLIS À ENVOYER connus PAR E-MAIL SEULEMENT, par site (les SÛRES, ni reçues par le site, ni versées) — le nombre que
// le widget et les rappels du serveur ajoutent à « à envoyer ». Vestiaire n'y est jamais : sa vente sûre est déjà dans
// `vc_ventes` (le serveur l'y range), comptée par la règle de Colis. `liste` pas sue ⇒ null.
export function colisEmailAEnvoyer(liste) {
  if (!liste || typeof liste !== 'object' || !Array.isArray(liste.sures)) return null;
  const out = { leboncoin: 0, ebay: 0, total: 0 };
  for (const x of liste.sures) { if (!x || x.parti || !(x.site in out) || x.site === 'total') continue; out[x.site] += 1; out.total += 1; }
  return out;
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
// (29 déc., revue e-mails #0) CE QUE VENDU LIT d'une liste : les sûres ET les sûres de plus de 60 jours (`anciennes`, plus montrées).
export const venduDe = (liste) => pourVendu(liste && typeof liste === 'object' ? [...(Array.isArray(liste.sures) ? liste.sures : []), ...(Array.isArray(liste.anciennes) ? liste.anciennes : [])] : []);
export function pourVendu(sures) {
  return (Array.isArray(sures) ? sures : []).filter((x) => x && x.issue === 'sure').map((x) => ({
    id: 'email:' + x.cle, plateforme: NOM_SITE[x.site] || x.site, ref: x.commande || x.annonce || '', date: jourParis(x.t),
    prix: x.eur != null ? String(x.eur) : '', titre: x.titre || '', source: 'email', site: x.site,
  }));
}
