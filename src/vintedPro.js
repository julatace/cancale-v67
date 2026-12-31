// ════════════════════════════════════════════════════════════════════════════
//  LES COMPTES VINTED PRO — RECONNUS ET COMPTÉS JUSTE (11 nov., lot vinted-pro)
// ════════════════════════════════════════════════════════════════════════════
// Julien (demande validée) : reconnaître les comptes Vinted Pro et calculer juste
// pour eux. Module PUR (aucun accès réseau) : l'écran Comptes liés, la facture Pro
// et les audits lisent la MÊME règle (§11).
//
// 1. PRO SEULEMENT SI LU, JAMAIS DEVINÉ.
//    · le profil Vinted (`harvest_{uid}_profile`, `users/current` rangé par
//      l'extension) lu par `typeCompteVinted` (App.jsx = background.js, texte pour
//      texte) : true · false · null ;
//    · la MENTION de Vinted dans un e-mail de vente de CE compte (`email_sale_*`,
//      `pro:true` posé par api/email-inbound.js sur « membre Vinted Pro » — jamais
//      déduit d'une adresse dans le texte).
//    Le profil lu fait foi (il dit l'état d'AUJOURD'HUI) ; l'e-mail ne décide que
//    quand le profil n'est pas lu. Rien des deux ⇒ « pas su », dit (jamais
//    « particulier » par défaut).
//
// 2. LES FRAIS PRO : SEULEMENT CE QUE VINTED ÉCRIT.
//    MESURÉ le 11 nov. (lecture seule, formes et sommes, aucune donnée recopiée) :
//    77 transactions de vente lues sur ses 2 comptes Pro (`harvest_{uid}_txn_*`) ont
//    EXACTEMENT la forme des 1 287 de ses comptes particuliers. Aucune ne porte un
//    frais du vendeur : `service_fee` est la Protection acheteurs, AJOUTÉE au prix
//    (`total_amount_without_tax` = `offer.price` + `service_fee` sur 77/77) — c'est
//    l'acheteur qui la paie, elle n'est ni une recette ni une charge du vendeur.
//    ⇒ la commission du vendeur Pro ne se lit QUE sur le relevé du porte-monnaie :
//      la ligne de la vente (par son n° de transaction, `tx`, jamais par un montant
//      qui ressemble) dit ce qui a été crédité ; commission = prix − crédit. Sans
//      cette ligne : « — » et la raison. Jamais un taux inventé.
//    Le barème public de Vinted est CITÉ (source, « à vérifier ») et n'entre dans
//    AUCUN calcul : la page n'a pas pu être relue depuis la session (réseau).
//
// 3. L'ARGENT D'UNE VENTE PRO.
//    · Chiffre d'affaires (ce qui se déclare à l'URSSAF en micro) = le PRIX DE
//      L'ARTICLE (`offer.price`) : une recette se déclare brute, la commission
//      d'une plateforme est une dépense (non déductible en micro) — et la
//      protection acheteurs n'est jamais dedans. C'est déjà la règle de
//      `ventesDeclarables` (prix de la commande) : ce module le VÉRIFIE et le dit.
//    · Argent reçu = le crédit LU au relevé ; pas de ligne ⇒ « — ».
//    · Une autre devise que l'euro ⇒ écartée et dite (VRM reste en euros).
// ════════════════════════════════════════════════════════════════════════════

// Le barème public — CITÉ, jamais calculé avec.
export const BAREME_VINTED_PRO = Object.freeze({
  sources: ['https://www.vinted.fr/pricelist', 'https://www.vinted.fr/pro-guide'],
  aVerifier: true,
  // Ce que tes propres transactions montrent (mesuré, pas le barème) : la
  // protection acheteurs vaut 5 % du prix + 0,70 € sur 77/77 ventes Pro lues.
  constate: 'protection acheteurs = 5 % + 0,70 €, payée par l’acheteur',
});

const txt = (v) => String(v == null ? '' : v).trim();

// Un montant Vinted (« 100.0 », 3, { amount: '2.15' }) en CENTIMES ; illisible ⇒ null.
export function centimesVinted(v) {
  const x = v && typeof v === 'object' ? (v.amount != null ? v.amount : v.value) : v;
  if (x == null || txt(x) === '') return null;
  const s = txt(x).replace(',', '.');
  if (!/^-?\d+(?:\.\d+)?$/.test(s)) return null;
  const c = Math.round(Number(s) * 100);
  return Number.isSafeInteger(c) ? c : null;
}

// ── 1. LE STATUT D'UN COMPTE ────────────────────────────────────────────────
// profil : true · false · null (règle `typeCompteVinted`) ; emailsPro : nombre
// d'e-mails de vente Vinted Pro de CE compte (par son uid) — null = pas lus.
// → { etat: 'pro' | 'particulier' | 'passu', source: 'profil' | 'email' | '', raison }
export function statutProVinted({ profil = null, emailsPro = null } = {}) {
  if (profil === true) return { etat: 'pro', source: 'profil', raison: '' };
  if (profil === false) return { etat: 'particulier', source: 'profil', raison: '' };
  if (Number.isFinite(emailsPro) && emailsPro > 0) return { etat: 'pro', source: 'email', raison: '' };
  return { etat: 'passu', source: '', raison: emailsPro == null ? 'rien-lu' : 'profil-pas-lu' };
}

// Les comptes Pro pour la facture (src/FacturePro.jsx) : la carte { uid: true|false }
// du profil, complétée par les e-mails Pro là où le profil n'est pas lu. Jamais un
// compte écrit « false » par un e-mail absent.
export function comptesProFacture(parProfil, uidsEmailsPro) {
  const out = new Map(parProfil instanceof Map ? parProfil : []);
  for (const u of (uidsEmailsPro || [])) {
    const k = txt(u);
    if (/^\d{1,20}$/.test(k) && typeof out.get(k) !== 'boolean') out.set(k, true);
  }
  return out;
}

// ── 2 et 3. L'ARGENT D'UNE VENTE ─────────────────────────────────────────────
// txn : les SCALAIRES d'une transaction (`side`, `prix`, `devise`, `frais`,
//       `total`, `statut`) ; ligneReleve : la ligne du relevé de CETTE transaction
//       (`{ tx, montant, devise }`) ou null.
// → null (pas une vente) ou { cle, caC, protectionC, recuC, commissionC, raison }
//   raison : '' · 'devise' · 'prix-pas-lu' · 'commission-pas-lue' · 'ecart-releve'
export function argentVentePro(txn, ligneReleve = null) {
  if (!txn || txt(txn.side) !== 'seller') return null;
  const dev = txt(txn.devise).toUpperCase();
  if (dev && dev !== 'EUR') return { caC: null, protectionC: null, recuC: null, commissionC: null, raison: 'devise' };
  const caC = centimesVinted(txn.prix);
  if (caC == null) return { caC: null, protectionC: null, recuC: null, commissionC: null, raison: 'prix-pas-lu' };
  // La protection n'est « payée par l'acheteur » que si Vinted l'AJOUTE au prix.
  const f = centimesVinted(txn.frais), tot = centimesVinted(txn.total);
  const protectionC = f != null && tot != null && tot === caC + f ? f : null;
  const lr = ligneReleve && typeof ligneReleve === 'object' ? ligneReleve : null;
  const devR = lr ? txt(lr.devise).toUpperCase() : '';
  const recu = lr && (!devR || devR === 'EUR') ? centimesVinted(lr.montant) : null;
  if (recu == null || recu <= 0) return { caC, protectionC, recuC: null, commissionC: null, raison: 'commission-pas-lue' };
  // Le crédit dépasse le prix (port remboursé, geste commercial…) : on ne sait pas
  // ce qu'il contient — le reçu est dit, la commission ne l'est pas.
  if (recu > caC) return { caC, protectionC, recuC: recu, commissionC: null, raison: 'ecart-releve' };
  // (31 déc., cotisations 2027) Versée depuis le 1er janvier 2027 (heure de Paris) : ce qui manque au crédit peut être la cotisation que
  // Vinted retient pour l'URSSAF, pas une commission ⇒ la commission n'est plus sue, jamais devinée.
  if (Date.parse(txt(txn.verseLe)) >= Date.parse('2027-01-01T00:00:00+01:00') && recu < caC) return { caC, protectionC, recuC: recu, commissionC: null, raison: 'cotisation-possible' };
  return { caC, protectionC, recuC: recu, commissionC: caC - recu, raison: '' };
}

// Les lignes de relevé PAR n° de transaction (identité, §5). Deux lignes au même n°
// (crédit puis correction) ⇒ on ne choisit pas : la vente reste « — ».
export function relevesParTx(lignes) {
  const m = new Map(), doubles = new Set();
  for (const l of (lignes || [])) {
    const tx = l && txt(l.tx);
    if (!/^\d{3,20}$/.test(tx) || !(Number(l.montant) > 0)) continue;
    if (m.has(tx)) doubles.add(tx); else m.set(tx, l);
  }
  for (const d of doubles) m.delete(d);
  return m;
}

// Le résumé d'un compte Pro (la carte de Comptes liés). Sommes en centimes ; chaque
// total dit sa couverture (« sur N »), jamais un total partiel présenté complet.
export function resumeArgentPro(txns, lignesReleve) {
  const parTx = relevesParTx(lignesReleve);
  const r = { n: 0, nCa: 0, caC: 0, nProtection: 0, protectionC: 0, nRecu: 0, recuC: 0, nCommission: 0, commissionC: 0, ecartees: 0, raisons: {} };
  for (const t of (txns || [])) {
    const tx = t && txt(t.tx);
    const a = argentVentePro(t, tx ? parTx.get(tx) || null : null);
    if (!a) continue;
    r.n += 1;
    if (a.raison) r.raisons[a.raison] = (r.raisons[a.raison] || 0) + 1;
    if (a.caC == null) { r.ecartees += 1; continue; }
    r.nCa += 1; r.caC += a.caC;
    if (a.protectionC != null) { r.nProtection += 1; r.protectionC += a.protectionC; }
    if (a.recuC != null) { r.nRecu += 1; r.recuC += a.recuC; }
    if (a.commissionC != null) { r.nCommission += 1; r.commissionC += a.commissionC; }
  }
  return r;
}

// La projection des transactions d'UN compte (scalaires seulement, §4.4).
export const SELECT_TXN_PRO = 'id,tx:data->payload->transaction->>id,side:data->payload->transaction->>user_side,'
  + 'prix:data->payload->transaction->offer->price->>amount,devise:data->payload->transaction->offer->price->>currency_code,'
  + 'frais:data->payload->transaction->service_fee->>amount,total:data->payload->transaction->total_amount_without_tax->>amount,'
  + 'statut:data->payload->transaction->>status,verseLe:data->payload->transaction->>status_updated_at';

// ── 3 bis. LE PRIX D'UNE VENTE PRO DANS LE CA (mesuré le 11 nov.) ─────────────
// Sur ses 2 comptes Pro, la LISTE des ventes (`my_orders.price`) et la transaction
// (`offer.price`, le prix de l'article) DIFFÈRENT sur 56 ventes sur 77 (+0,47 € à
// +1,25 €, ventes de mai à septembre) ; sur ses comptes particuliers elles sont
// égales 468 fois sur 468. Vinted ne dit pas ce que contient l'écart. Le CA prenait
// le prix de la liste : sur un compte Pro, un prix que deux lectures de Vinted
// contredisent n'est PAS su. La règle, posée sur la vente au chargement
// (`_prixPro`, lu par `ventesDeclarables` — aucun calcul ici n'est deviné) :
//   · compte pas Pro (ou pas su) ⇒ rien ne change ;
//   · les deux prix égaux ⇒ compté (`compter: true`) ;
//   · différents ⇒ le RELEVÉ du porte-monnaie tranche (la ligne de CETTE transaction) :
//     crédit = prix de la liste ⇒ compté tel quel ; crédit = prix de l'article ⇒ le
//     prix devient celui de l'article (`_prixListe` garde l'autre) ; sinon, ou pas de
//     ligne ⇒ mise à part et NOMMÉE (« au moins ») ;
//   · (16 nov. au soir, décision de Julien) liste AU-DESSUS de l'article de 2 € au plus, relevé
//     muet ⇒ comptée au prix de l'ARTICLE, l'écart gardé à côté (`ecartC`, dit, jamais compté) ;
//   · transaction pas lue ⇒ comptée au prix de la liste, « à vérifier » (27 déc. ; mise à part avant : voir `prixVentePro`).
// Une vente DÉJÀ DÉCLARÉE garde sa place (son mois de déclaration) : on ne retire
// jamais une vente d'une déclaration faite.
export const RAISON_DEUX_PRIX = 'deux prix chez Vinted';
export const RAISON_DEUX_PRIX_RELEVE = 'deux prix chez Vinted, le relevé en dit un troisième';
// (16 nov. au soir, décision de Julien) L'écart liste − article COMPTÉ au prix de l'article : 2 € au plus.
export const ECART_MAX_C = 200;
export const RAISON_PRO_PAS_LU = 'prix de l’article pas lu (compte Pro)';
// ⚠️ (27 déc., audit « chiffres ») UNE VENTE N'EST PLUS JAMAIS EXCLUE PARCE QUE SON DÉTAIL N'EST PAS LU. Mesuré : le jour où le profil
// d'un compte est lu « Pro », TOUT son passé (1 741 ventes sur 1 822, détail jamais relu) sortait du CA déclaré, du bénéfice, des seuils
// de TVA et de l'URSSAF (novembre 2026 : 3 146,10 € ⇒ 2 423,10 €). Désormais :
//   · vendue AVANT le passage en Pro (`depuis`, une date LUE — le profil capté aujourd'hui n'en porte aucune, donc null) ⇒ le prix
//     de la liste, sans réserve (c'était un compte particulier) ;
//   · détail pas lu ⇒ comptée au prix de la LISTE et marquée `aVerifier` (dite à côté du total : `aVerifierPro`). Écart mesuré
//     liste − article : 1,45 € au plus par vente, sur 93.
// Un détail LU garde les règles ci-dessus, inchangées ; un prix de liste illisible reste mis à part.
export function prixVentePro(o, txn, ligneReleve, { depuis = null } = {}) {
  const liste = centimesVinted(o && o.price);
  if (liste == null) return { compter: false, code: 'pro-pas-lu', raison: RAISON_PRO_PAS_LU };
  const tVente = Date.parse((o && o.date) || '');
  if (Number.isFinite(depuis) && depuis > 0 && Number.isFinite(tVente) && tVente < depuis) return { compter: true, code: 'avant-pro' };
  if (!txn) return { compter: true, code: 'pro-a-verifier', aVerifier: true };
  const dev = txt(txn.devise).toUpperCase();
  if (dev && dev !== 'EUR') return { compter: false, code: 'devise', raison: 'autre devise que l’euro' };
  const art = centimesVinted(txn.prix);
  if (art == null) return { compter: true, code: 'pro-a-verifier', aVerifier: true };
  if (art === liste) return { compter: true };
  const cr = ligneReleve ? centimesVinted(ligneReleve.montant) : null;
  if (cr != null && cr === liste) return { compter: true, tranche: 'releve' };
  if (cr != null && cr === art) return { compter: true, tranche: 'releve', prixArticle: art };
  // (16 nov. au soir, DÉCISION DE JULIEN, lot deux-prix-compter) La liste AU-DESSUS de l'article de
  // quelques centimes à 2 € (mesuré : 66 ventes Pro, +0,47 € à +1,45 €, toutes finalisées ; ce n'est PAS
  // la protection acheteurs), relevé muet ⇒ COMPTÉE au prix de l'ARTICLE (le plus bas) ; l'écart
  // (liste − article) est gardé à côté (`ecartC`) pour être ÉCRIT, jamais ajouté au total.
  // Écart négatif, au-delà de 2 €, ou un relevé qui dit un troisième prix ⇒ à part comme avant.
  if (cr == null && liste > art && liste - art <= ECART_MAX_C) {
    return { compter: true, code: 'deux-prix-ecart', tranche: 'ecart', prixArticle: art, listeC: liste, artC: art, ecartC: liste - art };
  }
  // (16 nov., lot argent-mieux) La raison est UNE phrase, la même pour toutes les ventes de ce cas : les
  // prix vivent à côté (`listeC`, `artC`, `releveC`, centimes). Avant, chaque vente portait ses deux prix
  // DANS sa raison : les ventes se groupant par raison, 60 ventes faisaient 60 groupes (« le mur »).
  // La règle ne change pas : la vente reste mise à part (`compter: false`).
  return cr != null
    ? { compter: false, code: 'deux-prix-releve', raison: RAISON_DEUX_PRIX_RELEVE, listeC: liste, artC: art, releveC: cr }
    : { compter: false, code: 'deux-prix', raison: RAISON_DEUX_PRIX, listeC: liste, artC: art };
}
// Pose `_prixPro` sur les ventes d'UN compte. pro : true · false · null ;
// txns : Map(tx → scalaires) · null (pas lu) ; releve : Map(tx → ligne) · null ; depuis : le passage en Pro (ms), s'il est LU.
export function appliquerPrixPro(items, { pro = null, txns = null, releve = null, depuis = null } = {}) {
  if (pro !== true || !Array.isArray(items)) return items;
  return items.map((o) => {
    if (!o || o.transaction_id == null) return o;
    const tx = String(o.transaction_id);
    const r = prixVentePro(o, txns ? txns.get(tx) || null : null, releve ? releve.get(tx) || null : null, { depuis });
    const n = { ...o, _prixPro: r };
    if (r.prixArticle != null) { n._prixListe = o.price; n.price = { amount: (r.prixArticle / 100).toFixed(2), currency_code: 'EUR' }; }
    return n;
  });
}

// (16 nov. au soir, décision de Julien, lot deux-prix-compter) L'écart des ventes Pro COMPTÉES au prix
// de l'article : la somme (centimes) et le nombre, sur des lignes de `ventesDeclarables` / `ventesFaites`
// (`ecartC` posé par la règle). ÉCRIT à côté du total (« dont 44,37 € d'écart non compté »), jamais
// ajouté. `garde` : un filtre (le mois, la période). → { n, c }
export function ecartNonCompte(lignes, garde = null) {
  let n = 0, c = 0;
  for (const l of (lignes || [])) {
    if (!l || !Number.isSafeInteger(l.ecartC) || l.ecartC <= 0) continue;
    if (garde && !garde(l)) continue;
    n += 1; c += l.ecartC;
  }
  return { n, c };
}

// (27 déc.) Les ventes Pro comptées au prix de la LISTE, détail pas encore lu (`proAVerif`, posé par la règle) : leur nombre, DIT à côté.
export const aVerifierPro = (lignes, garde = null) => (lignes || []).reduce((n, l) => n + (l && l.proAVerif === true && (!garde || garde(l)) ? 1 : 0), 0);

// ── LES LECTURES D'UN COMPTE PRO, MISES EN FORME (16 nov. au soir, lot deux-prix-compter) ──────────────
// UNE mise en forme pour l'app (`lecturePrixPro`, au chargement des ventes) ET le serveur (bilan de la
// semaine / du mois, preuve d'une facture Pro) : §5, une seule règle par notion. Les lectures restent
// chez chacun (même projection, `SELECT_PROFIL_PRO` / `SELECT_TXN_PRO`) ; `typeCompte` est la règle
// `typeCompteVinted` (App.jsx = background.js, recopiée au jeton près dans api/_lib/ventes-regle.js).
//   profil  : lignes lues (`harvest_{uid}_profile`, projection) · null/undefined = lecture ratée ;
//   txns    : lignes lues (`harvest_{uid}_txn_*`, SELECT_TXN_PRO) · null/undefined = ratée ;
//   releves : lignes lues (`harvest_{uid}_releve_*`, `id,l`) · null/undefined = ratée.
// → { pro, txns, releve } pour `appliquerPrixPro`. Profil pas lu ⇒ pro null (rien ne change) ;
//   compte pas Pro ⇒ les transactions ne servent pas (`pro` seul).
export const SELECT_PROFIL_PRO = 'business:data->payload->user->business,business_account_id:data->payload->user->business_account_id,business_account:data->payload->user->business_account';
export function lectureProDeLignes({ profil, txns, releves, typeCompte } = {}) {
  const pro = Array.isArray(profil) && profil[0] && typeof typeCompte === 'function' ? typeCompte({ user: profil[0] }) : null;
  if (pro !== true) return { pro };
  const t = Array.isArray(txns) ? new Map(txns.filter((x) => x && x.tx).map((x) => [String(x.tx), x])) : null;
  const r = Array.isArray(releves) ? relevesParTx(releves.flatMap((x) => (x && Array.isArray(x.l) ? x.l : []))) : null;
  return { pro, txns: t, releve: r };
}
