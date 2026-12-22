// ═══════════════════════════════════════════════════════════════════════════
// « RETOURS ET LITIGES » — UN CAS PAR VENTE, TOUS SITES (17 déc., choix de Julien)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : un seul écran pour les retours, les litiges et les annulations avec retour, chaque cas avec l'article, le
// site, l'état, la date limite si elle est LUE, et le prochain pas en UNE phrase courte ; l'article revenu PROUVÉ se
// remet en stock sous SON N° ; un cas pas sûr va dans « À vérifier », visible, jamais caché.
//
// Ce module NE RE-DÉCIDE RIEN (§5, une règle par notion) — il ASSEMBLE deux résultats existants :
//   · `litiges` : `litigesDesVentes` (src/litigesEcran.js, sur `litigesEnCours` de src/litiges.js) — les ventes en
//     litige / retour / annulation / suspendues que VRM LIT (transaction Vinted 430/440, statut de la commande, e-mails
//     reconnus, retours eBay Post-Order) ; la date limite LUE (`limite`, `limiteTexte`), « à confirmer » quand seul un vieux
//     détail de transaction le dit (`aConfirmer`) ;
//   · `retours` : `retoursEnCours` (src/retoursStock.js) — le colis qui revient : étape (initié · en route · remboursé),
//     « reçu » PROUVÉ (son toucher, ou l'arrivée lue chez le transporteur / dans l'e-mail du MÊME n°), le N° PAR IDENTITÉ
//     (transaction → annonce → fiche ; eBay : SKU).
// L'IDENTITÉ d'un cas (§5, jamais une ressemblance) : Vinted = SON n° de transaction ; eBay = SON n° de retour
// (`ebay:{returnId}`, la clé que les deux règles portent déjà). Un litige et un retour de la MÊME identité = UN cas.
// Une carte SANS identité (ni transaction, ni retour, ni N°) n'est jamais rapprochée d'une autre : elle va « À vérifier ».
//
// LES GROUPES (chacun visible, aucun cas caché) :
//   agir      un litige / une annulation / une suspension à trancher sur le site, ou un article revenu à remettre en stock ;
//   attente   un retour initié ou en route (rien à faire : attendre le colis) ;
//   averifier « à confirmer » (état périmé), aucune identité, ou revenu SANS N° connu (VRM ne choisit pas de N°) ;
//   anciens   échéance passée / vieux e-mail (règle de src/litiges.js), ou retour remboursé il y a plus de 45 j.
// LE PROCHAIN PAS (une clé `rlc.p.*`, une phrase ≤ 8 mots) et LE GESTE (le chemin EXISTANT, jamais un neuf) :
//   stock    revenu PROUVÉ (`recu`) avec SON N° ⇒ « Remettre en stock » (`remiseEnStock` : le N° est GARDÉ, jamais réattribué ;
//            un N° porté par un autre article présent ⇒ la question d'avant, rien n'est deviné) ;
//   recu     colis arrivé selon Vinted / eBay, ou remboursé, pas encore noté reçu ⇒ « Reçu » (SON toucher, la fonction d'avant) ;
//   site     un litige / une annulation ⇒ « Ouvrir » la vente sur SON site (le lien de `gesteDe`) — VRM ne répond jamais seul.
// Trois états partout : `undefined` en cours · `null` pas su · valeur lue. Module PUR (aucune lecture, aucune écriture,
// aucune langue). Exécuté par scripts/audit-retours-litiges-cas.cjs (avec mutations).
// ═══════════════════════════════════════════════════════════════════════════

const str = (v) => String(v == null ? '' : v).trim();
// (22 déc., nouveau-fin) L'heure de capture d'un cas (ms) : la plus récente de SA carte de litige (`captureLe`, src/litiges.js) et de
// SA ligne de retour (`captureLe`, src/retoursStock.js) — un nouvel événement sur un cas connu le rallume. Rien de lu ⇒ null (« pas
// su » : pas de « Nouveau »). Jamais la date de la vente.
const msDe = (v) => { if (v == null || v === '') return null; const x = typeof v === 'number' ? v : Date.parse(str(v)); return Number.isFinite(x) && x > 0 ? x : null; };
const plusTard = (a, b) => (a == null ? b : b == null ? a : Math.max(a, b));
export const GROUPES_RLC = ['agir', 'averifier', 'attente', 'anciens'];

// L'identité d'une carte de litige, ou '' (aucune). eBay : la clé `ebay:{returnId}` que `litigesEnCours` pose.
export function identiteCarte(c) {
  if (!c) return '';
  const site = str(c.plateforme) || 'vinted';
  if (site === 'ebay') return /^ebay:.+/.test(str(c.cle)) ? str(c.cle) : '';
  return str(c.tx) ? 'vinted:' + str(c.tx) : '';
}
// L'identité d'une ligne de retour (`retoursEnCours`), ou ''.
export function identiteRetour(l) {
  if (!l) return '';
  if (l.plateforme === 'ebay') return str(l.returnId) ? 'ebay:' + str(l.returnId) : '';
  return str(l.tx) ? 'vinted:' + str(l.tx) : '';
}

// Le geste et la phrase d'une ligne de retour. `aReceptionner(l)` : `retourAReceptionner` (fourni, la même règle que Ventes).
function etatRetour(l, aReceptionner) {
  if (l.recu) return l.num ? { groupe: 'agir', etape: 'recu', prochain: 'stock', geste: 'stock' } : { groupe: 'averifier', etape: 'recu', prochain: 'sansNumero', geste: '' };
  const aRecep = typeof aReceptionner === 'function' ? !!aReceptionner(l) : false;
  if (l.etape === 'rembourse' || l.livreeSelonVinted) return { groupe: 'agir', etape: l.etape === 'rembourse' ? 'rembourse' : 'arrive', prochain: 'recu', geste: 'recu' };
  // En route avec SON N° : on attend le colis, « Reçu » reste à portée (le même bouton que Ventes, `retourAReceptionner`).
  if (aRecep) return { groupe: 'attente', etape: 'enroute', prochain: 'recu', geste: 'recu' };
  return { groupe: 'attente', etape: l.etape === 'en-route' ? 'enroute' : 'initie', prochain: 'attendre', geste: '' };
}
// Le prochain pas d'un litige (sans colis de retour lu).
const PROCHAIN_GENRE = { probleme: 'repondre', annulation: 'annulation', suspendue: 'suspendue', retour: 'retourSite' };

// litiges  : résultat de `litigesDesVentes` (undefined en cours · objet) ;
// retours  : résultat de `retoursEnCours` (undefined en cours · null pas su · { etat, lignes }) ;
// aReceptionner : `retourAReceptionner`.
// Rend { etat, groupes: { agir, averifier, attente, anciens }, n, plateformes, manques }.
export function casRetoursLitiges({ litiges, retours, aReceptionner = null } = {}) {
  const etatL = !litiges ? 'encours' : str(litiges.etat) || 'encours';
  const etatR = retours === undefined ? 'encours' : retours === null ? 'passu' : str(retours.etat) || 'encours';
  const plateformes = litiges && Array.isArray(litiges.plateformes) ? litiges.plateformes : [];
  const manques = [...(litiges && Array.isArray(litiges.manques) ? litiges.manques : [])];
  if (etatR === 'passu' && !manques.includes('retours')) manques.push('retours');
  const groupes = { agir: [], averifier: [], attente: [], anciens: [] };
  if (etatL === 'encours' && etatR === 'encours') return { etat: 'encours', groupes, n: 0, plateformes, manques };
  if (etatL !== 'lu' && etatR !== 'lu') return { etat: 'passu', groupes, n: 0, plateformes, manques };

  const parId = new Map();
  const sansId = [];
  const nouveau = (base) => ({ cle: '', site: 'vinted', identite: '', tx: '', num: '', titre: '', photo: '', genre: '', etape: '', limite: null, limiteTexte: '',
    presse: false, depassee: false, aConfirmer: false, ancien: false, recu: false, carte: null, ligne: null, lien: '', capteLe: null, ...base });
  const cartes = etatL === 'lu' ? [...(litiges.cartes || []).map((c) => [c, false]), ...(litiges.anciennes || []).map((c) => [c, true])] : [];
  for (const [c, ancien] of cartes) {
    if (!c) continue;
    const id = identiteCarte(c);
    const photo = c.preuves && c.preuves.photo && c.preuves.photo.etat === 'ok' ? str(c.preuves.photo.src) : '';
    const cas = nouveau({ cle: id || 'sans:' + str(c.cle), site: str(c.plateforme) || 'vinted', identite: id, tx: str(c.tx), num: str(c.num), titre: str(c.titre), photo,
      genre: str(c.genre), limite: c.limite || null, limiteTexte: str(c.limiteTexte), presse: !!c.presse, depassee: !!c.depassee, aConfirmer: !!c.aConfirmer,
      ancien, carte: c, lien: c.geste && c.geste.url ? str(c.geste.url) : '', capteLe: msDe(c.captureLe) });
    if (!id) { sansId.push(cas); continue; }
    if (!parId.has(id)) parId.set(id, cas);
  }
  const lignes = etatR === 'lu' && Array.isArray(retours.lignes) ? retours.lignes : [];
  for (const l of lignes) {
    if (!l) continue;
    const id = identiteRetour(l);
    if (!id) { sansId.push(nouveau({ cle: 'sans:' + str(l.cle), site: l.plateforme === 'ebay' ? 'ebay' : 'vinted', num: str(l.num), titre: str(l.titre), genre: 'retour', ligne: l, recu: !!l.recu, ancien: !!l.ancien })); continue; }
    const cas = parId.get(id) || nouveau({ cle: id, site: l.plateforme === 'ebay' ? 'ebay' : 'vinted', identite: id, tx: str(l.tx), genre: 'retour' });
    cas.ligne = l;
    cas.capteLe = plusTard(cas.capteLe, msDe(l.captureLe));
    cas.recu = !!l.recu;
    if (!cas.num && str(l.num)) cas.num = str(l.num);       // le N° résolu PAR IDENTITÉ (retoursStock) complète, jamais n'écrase
    if (!cas.titre) cas.titre = str(l.titre);
    if (l.ancien) cas.ancien = true;
    parId.set(id, cas);
  }

  const ranger = (cas) => {
    if (cas.ligne) {
      const e = etatRetour(cas.ligne, aReceptionner);
      cas.etape = e.etape; cas.prochain = e.prochain; cas.geste = e.geste;
      cas.groupe = cas.ancien && !cas.recu ? 'anciens' : e.groupe;
      // Une date limite LUE et proche (ou passée) sur la carte du litige ne s'endort jamais dans « En attente ».
      if (cas.groupe === 'attente' && (cas.presse || cas.depassee)) cas.groupe = 'agir';
    } else {
      cas.etape = cas.aConfirmer ? 'aconfirmer' : cas.genre || 'litige';
      cas.prochain = cas.aConfirmer ? 'confirmer' : PROCHAIN_GENRE[cas.genre] || 'ouvrir';
      cas.geste = cas.lien ? 'site' : '';
      cas.groupe = cas.ancien ? 'anciens' : 'agir';
    }
    // « À confirmer » et aucune identité : jamais un geste de stock, toujours visibles dans « À vérifier ».
    if (cas.aConfirmer && !cas.recu) { cas.groupe = 'averifier'; cas.prochain = 'confirmer'; if (cas.geste !== 'site') cas.geste = cas.lien ? 'site' : ''; }
    if (!cas.identite) { cas.groupe = cas.ancien ? 'anciens' : 'averifier'; cas.prochain = 'identite'; cas.geste = cas.lien ? 'site' : ''; }
    groupes[cas.groupe].push(cas);
  };
  for (const cas of parId.values()) ranger(cas);
  for (const cas of sansId) ranger(cas);

  // Ordre : la date limite LUE la plus proche (pressée d'abord), puis l'article revenu, puis la clé (stable).
  const t = (c) => { const x = Date.parse(str(c.limite)); return Number.isFinite(x) ? x : Infinity; };
  const cmp = (a, b) => (b.presse ? 1 : 0) - (a.presse ? 1 : 0) || t(a) - t(b) || (b.geste === 'stock' ? 1 : 0) - (a.geste === 'stock' ? 1 : 0) || (a.cle < b.cle ? -1 : a.cle > b.cle ? 1 : 0);
  for (const g of GROUPES_RLC) groupes[g].sort(cmp);
  const n = GROUPES_RLC.reduce((s, g) => s + groupes[g].length, 0);
  const partiel = etatL !== 'lu' || etatR !== 'lu' || manques.length > 0;
  return { etat: 'lu', partiel, groupes, n, plateformes, manques };
}
