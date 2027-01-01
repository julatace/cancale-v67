// ── src/ebay/reussir.js — « POUR BIEN RÉUSSIR SUR eBAY » (10 déc., Julien : « montre-moi aussi l'onglet eBay. Il doit être totalement
// incroyable. Avec tout pour bien réussir dedans. ») ─────────────────────────────────────────────────────────────────────────────
// Huit points, chacun avec SON état lu dans SES données eBay — jamais deviné :
//   · 'fait'    : prouvé par une lecture ;
//   · 'afaire'  : prouvé qu'il reste quelque chose (avec le nombre quand il est lu) et le geste qui le règle ;
//   · 'passu'   : la lecture n'a pas répondu, ou eBay ne le dit pas ⇒ « — » et la raison, jamais compté fait ni à faire ;
//   · 'encours' : la lecture n'est pas finie (squelette de la même taille).
// Les points (l'ordre est celui d'un vendeur qui démarre) :
//   compte      un compte eBay relié au registre (hors le principal sous-entendu) ;
//   politiques  politiques de RETOUR et d'EXPÉDITION posées chez eBay (route `parametres`, `politiquesLues`) — §2.8 : VRM ne pose
//               jamais « livraison gratuite » ni n'achète d'étiquette ; il dit seulement si elles existent ;
//   annonce     au moins une annonce en ligne (`ebay_listings`, `annoncesEnLigneDe`) ;
//   conformes   aucune annonce « à corriger » (caractéristiques exigées par eBay et absentes — `sante.aCorriger`, lu à l'écran Santé) ;
//   envois      rien à expédier en attente (la règle `colisEbay` de l'app : `aExpedier`) ;
//   offres      aucune offre en attente de réponse (`tableau.offres`) ;
//   messages    aucune question d'acheteur sans réponse (`tableau.messages`) ;
//   niveau      le niveau vendeur eBay (Seller Standards) : au-dessus du standard ou Top ⇒ fait, sous le standard ⇒ à faire ;
//               pas encore évalué ⇒ « — » (eBay ne note qu'après des ventes).
// `progres` = faits / points LUS (un point pas su n'entre ni au numérateur ni au dénominateur, il est nommé à part).
// Fonction PURE. Exécutée par scripts/audit-ebay-reussir.cjs (+ --mutation).
export const POINTS_REUSSIR = Object.freeze(['compte', 'politiques', 'annonce', 'conformes', 'envois', 'offres', 'messages', 'niveau']);

const p = (cle, etat, extra = {}) => Object.freeze({ cle, etat, ...extra });
const tableauLu = (t) => t && t.ok !== false;

// `relie` : true / false / null / undefined · `politiques` : politiquesLues(...) | null | undefined · `enLigne` : { n } | null |
// undefined · `tableau` : la lecture `tableau` (undefined en cours, { ok:false } panne) · `aExpedier` : nombre | null.
export function pointsReussir({ relie, politiques, enLigne, tableau, aExpedier } = {}) {
  const out = [];
  out.push(relie === true ? p('compte', 'fait') : relie === false ? p('compte', 'afaire') : p('compte', relie === undefined ? 'encours' : 'passu'));

  if (politiques === undefined) out.push(p('politiques', 'encours'));
  else if (!politiques || !Array.isArray(politiques.retour) || !Array.isArray(politiques.expedition)) out.push(p('politiques', 'passu'));
  else {
    const manque = [politiques.retour.length ? null : 'retour', politiques.expedition.length ? null : 'expedition'].filter(Boolean);
    out.push(politiques.activees === false || manque.length ? p('politiques', 'afaire', { manque: politiques.activees === false ? ['activer', ...manque] : manque }) : p('politiques', 'fait'));
  }

  out.push(enLigne === undefined ? p('annonce', 'encours') : !enLigne || !Number.isInteger(enLigne.n) ? p('annonce', 'passu') : enLigne.n > 0 ? p('annonce', 'fait', { n: enLigne.n }) : p('annonce', 'afaire', { n: 0 }));

  const t = tableau;
  const lu = (part) => (t === undefined ? undefined : tableauLu(t) && part && !part.ko ? part : null);
  const sante = lu(t && t.sante);
  out.push(sante === undefined ? p('conformes', 'encours') : !sante || !Array.isArray(sante.aCorriger) ? p('conformes', 'passu') : sante.aCorriger.length ? p('conformes', 'afaire', { n: sante.aCorriger.length }) : p('conformes', 'fait'));

  out.push(aExpedier == null || !Number.isInteger(aExpedier) || aExpedier < 0 ? p('envois', aExpedier === undefined ? 'encours' : 'passu') : aExpedier > 0 ? p('envois', 'afaire', { n: aExpedier }) : p('envois', 'fait'));

  const of = lu(t && t.offres);
  out.push(of === undefined ? p('offres', 'encours') : !of || !Number.isInteger(of.n) ? p('offres', 'passu') : of.n > 0 ? p('offres', 'afaire', { n: of.n, auMoins: !!of.auMoins }) : p('offres', 'fait'));

  const ms = lu(t && t.messages);
  out.push(ms === undefined ? p('messages', 'encours') : !ms || !Number.isInteger(ms.n) ? p('messages', 'passu') : ms.n > 0 ? p('messages', 'afaire', { n: ms.n, auMoins: !!ms.auMoins }) : p('messages', 'fait'));

  const niv = sante === undefined ? undefined : sante && sante.niveau && !sante.niveau.ko ? sante.niveau.niveau : null;
  out.push(niv === undefined ? p('niveau', 'encours')
    : niv === 'TOP_RATED' || niv === 'ABOVE_STANDARD' ? p('niveau', 'fait', { niveau: niv })
      : niv === 'BELOW_STANDARD' ? p('niveau', 'afaire', { niveau: niv })
        : p('niveau', 'passu', { raison: sante && sante.niveau && !sante.niveau.ko ? 'pas-evalue' : 'pas-lu' }));
  return out;
}

// La couverture : { faits, lus, passu: [clés], complet } — `complet` seulement quand TOUT est lu ET fait.
export function progresReussir(points) {
  const L = Array.isArray(points) ? points : [];
  const lus = L.filter((x) => x.etat === 'fait' || x.etat === 'afaire');
  const faits = lus.filter((x) => x.etat === 'fait').length;
  const passu = L.filter((x) => x.etat === 'passu').map((x) => x.cle);
  const encours = L.some((x) => x.etat === 'encours');
  return { faits, lus: lus.length, passu, encours, complet: !encours && !passu.length && faits === L.length && L.length > 0 };
}
