// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LE N° D'UNE ANNONCE eBAY — GARDÉ, RECONNU PAR LE FILIGRANE, OU NEUF (23 déc. 2026, 22 h 30, lot ebay-complet)
//
//  Julien (par le coordinateur) : « si on publie une annonce qui a été postée sur Vinted avec le filigrane, VRM va le
//  reconnaître si c'est l'abonnement à 20 € et va attribuer automatiquement le numéro à l'annonce eBay » ; « si on publie
//  une annonce comme ça, sans passer par la republication, ça attribue aussi un numéro tout seul » ; « on aura toujours la
//  possibilité de relier une annonce Vinted à une annonce eBay, et celle qui prend le numéro de l'autre, c'est celle où il y
//  a un achat qui est relié ».
//
//  Dans l'ordre, pour UNE annonce eBay sans identité (ni SKU VRM-{n°} lu, ni lien posé, ni N° déjà donné) :
//    1. publiée DEPUIS un article connu (« Publier ailleurs », Nouvel article, brouillon) : son SKU VRM-{n°} est posé à
//       l'envoi (api/ebay.js `avecSku`) — elle n'arrive jamais ici ;
//    2. ses photos portent le FILIGRANE de VRM d'un article connu (code « k{id} » lu par l'extension, `photo_marque_ebay`) :
//       le N° de CET article, si l'identifiant de marque ne désigne qu'UN N° (fiches du studio + suivis « Republier à la
//       main ») ; deux N° pour la même marque ⇒ aucun (jamais deviné) ;
//    3. photos pas encore lues alors qu'une marque est possible : elle ATTEND (24 h si l'extension sait lire eBay, sinon
//       72 h : « pas su » ne vaut pas « lue sans marque ») ;
//    4. sinon : un N° NEUF (`prochainLibre`, après le plus haut, jamais un trou, jamais un ancien), puis le SKU VRM-{n°}.
//  Ensuite SON clic peut relier deux annonces du même article (src/liaisonSites.js) : le N° gardé est celui de l'annonce
//  qui a un ACHAT relié ; aucune ou les deux ⇒ il choisit ; le N° abandonné n'est jamais redonné (pool append-only).
//
//  ⚠️ Jamais par le titre, la marque, la taille, la photo « qui ressemble » : seulement l'identifiant lu dans les pixels.
//  ⚠️ Plan : la numérotation de VRM et le filigrane dès 19,99 € (api/_lib/plan-offres.js) — l'appelant passe `filigrane`
//     (porte `filigranePermis`) ; sans elle, aucun code n'est lu et rien n'attend.
//  ⚠️ Avant `DEPUIS_AUTO_EBAY`, une annonce sans identité d'un vendeur qui a aussi Vinted reste « à relier » (la règle du
//     19 nov. : son article a peut-être déjà un carton ; 188 annonces Leboncoin périmées l'avaient montré le 14 déc.) —
//     la décision de Julien vise les annonces qu'il PUBLIE désormais.
//  Module PUR : scripts/audit-ebay-numero.cjs l'exécute (50 articles identiques compris).
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════

export const DEPUIS_AUTO_EBAY = Date.parse('2026-12-24T00:00:00+01:00');
export const ATTENTE_MARQUE_MS = 24 * 3600e3;          // l'extension sait lire les photos eBay
export const ATTENTE_MARQUE_PAS_SU_MS = 72 * 3600e3;   // on ne sait pas si elle sait : la fenêtre du suivi

const str = (v) => String(v == null ? '' : v).trim();
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const cleDefaut = (v) => { let s = str(v).toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
const idMarqueOk = (n) => Number.isInteger(n) && n > 0 && n < 1e7;
const dateMs = (v) => { if (v == null || v === '') return null; const n = Number(v); if (Number.isFinite(n) && n > 0) return n < 1e11 ? n * 1000 : n; const t = Date.parse(String(v)); return Number.isFinite(t) ? t : null; };

// L'identifiant de marque d'un code lu (« k123 » ⇒ 123), sinon null. L'ancienne marque (un N° nu) n'est pas lue ici :
// elle ne désigne qu'une fiche du studio, par la règle `liaisonsParMarque` (src/enAttente.js).
export function idDuCode(code) { const m = /^k(\d{1,7})$/.exec(str(code)); const n = m ? Number(m[1]) : null; return idMarqueOk(n) ? n : null; }

// LES N° PORTÉS PAR UN IDENTIFIANT DE MARQUE — Map(id ⇒ Set de N°). Sources :
//   · `fichesStudio` (`vrm_fiches_neuves`) : une fiche marquée (`marquees`, `marqueId`), pas retirée, avec SON N° ;
//   · `suivis` (`vrm_repub_main`, clé = l'ancienne annonce Vinted) : `marqueId` + `marquees` ⇒ le N° de l'ancienne annonce
//     (`fichesVinted[ancien].numero`) et celui de la nouvelle si elle est désignée (`nouvelId`) — la reprise leur donne le
//     même N° ; deux N° différents ⇒ la marque désigne deux N° ⇒ aucune identité.
// Une carte absente (`null`) ⇒ `null` : « pas su », rien n'est décidé.
export function numerosParMarque({ fichesStudio, suivis, fichesVinted, cle = cleDefaut } = {}) {
  if (!objet(fichesStudio) || !objet(suivis) || !objet(fichesVinted)) return null;
  const out = new Map();
  const poser = (id, n) => { const k = cle(n); if (!idMarqueOk(id) || !k) return; (out.get(id) || out.set(id, new Set()).get(id)).add(k); };
  for (const f of Object.values(fichesStudio)) {
    if (!f || !f.marquees || f.retireeAt) continue;
    const id = Number(f.marqueId);
    if (idMarqueOk(id)) poser(id, f.numero);
  }
  for (const [anc, s] of Object.entries(suivis)) {
    if (!s || !s.marquees) continue;
    const id = Number(s.marqueId);
    if (!idMarqueOk(id)) continue;
    const fa = objet(fichesVinted[String(anc)]);
    if (fa) poser(id, fa.numero);
    const fn = str(s.nouvelId) ? objet(fichesVinted[str(s.nouvelId)]) : null;
    if (fn) poser(id, fn.numero);
  }
  return out;
}

// Une marque est-elle POSSIBLE sur une annonce mise en ligne à `depuisMs` ? Une fiche marquée ou un suivi marqué créé au
// plus 2 jours après (la même fenêtre que l'extension, `horizonMarques`). Cartes illisibles ⇒ true (pas su ⇒ on attend).
export function marquePossible({ depuisMs, fichesStudio, suivis } = {}) {
  if (!objet(fichesStudio) || !objet(suivis)) return true;
  const t = Number(depuisMs);
  const dates = [];
  for (const f of Object.values(fichesStudio)) if (f && f.marquees && !f.retireeAt) dates.push(dateMs(f.creeAt) || dateMs(f.marqueesAt));
  for (const s of Object.values(suivis)) if (s && s.marquees && idMarqueOk(Number(s.marqueId))) dates.push(dateMs(s.marqueesAt) || dateMs(s.photosAt) || dateMs(s.at));
  if (!dates.length) return false;
  if (!Number.isFinite(t) || t <= 0) return true;                       // date inconnue : comme l'extension, lue
  return dates.some((d) => d == null || d <= t + 2 * 24 * 3600e3);
}

// LA DÉCISION pour UNE annonce eBay sans identité.
//   annonce   : { id, depuis (ms ou ISO) }
//   code      : le code lu sur SES photos (`photo_marque_ebay.marques[id]`) ou '' ; `lueSans` : lue en entier sans marque
//   filigrane : la porte du plan (`filigranePermis()`) ; false ⇒ aucun code lu, rien n'attend
//   parMarque : `numerosParMarque(…)` (null = pas su)
//   portesEbay: Set des N° (clés) déjà portés par UNE AUTRE annonce eBay présente (« un article, une annonce par site »)
//   extLit    : 'ok' | 'retard' | 'absente' — l'extension sait-elle lire les photos eBay (`extSait('marquev2')`)
//   aVinted   : le vendeur a-t-il des annonces Vinted (true · false · null)
// Rend { sorte: 'marque', numero, id } · { sorte: 'attendre', raison, jusqua } · { sorte: 'neuf' } · { sorte: 'rien', raison }.
export function decisionNumeroEbay({ annonce, code = '', lueSans = false, filigrane = false, parMarque = null, portesEbay = new Set(), extLit = 'absente', marquePossibleIci = false, aVinted = null, maintenant = Date.now(), cle = cleDefaut } = {}) {
  const a = objet(annonce);
  if (!a || !/^\d{6,19}$/.test(str(a.id))) return { sorte: 'rien', raison: 'identite' };
  const depuis = dateMs(a.depuis);
  if (filigrane === true) {
    const mid = idDuCode(code);
    if (mid != null) {
      if (!(parMarque instanceof Map)) return { sorte: 'rien', raison: 'pas-su' };
      const ns = parMarque.get(mid);
      if (!ns || ns.size === 0) return { sorte: 'rien', raison: 'marque-inconnue' };
      if (ns.size > 1) return { sorte: 'rien', raison: 'marque-deux-numeros' };
      const n = [...ns][0];
      if (portesEbay instanceof Set && portesEbay.has(cle(n))) return { sorte: 'rien', raison: 'deja-sur-ebay', numero: n };
      return { sorte: 'marque', numero: n, id: mid };
    }
    if (str(code)) return { sorte: 'rien', raison: 'marque-ancienne' };     // un N° nu : la règle des fiches du studio s'en charge
    // Pas encore lue alors qu'une marque est possible ⇒ attendre (jamais un N° neuf qui recouvrirait l'article).
    if (!lueSans && marquePossibleIci) {
      const fen = extLit === 'ok' ? ATTENTE_MARQUE_MS : ATTENTE_MARQUE_PAS_SU_MS;
      if (depuis == null) return { sorte: 'attendre', raison: 'date-inconnue', jusqua: null };
      if (maintenant - depuis < fen) return { sorte: 'attendre', raison: extLit === 'ok' ? 'lecture' : 'lecture-pas-sue', jusqua: depuis + fen };
    }
  }
  // Un N° NEUF : un vendeur sans Vinted (la règle du 19 nov.), ou une annonce publiée depuis la décision du 23 déc.
  if (aVinted === false) return { sorte: 'neuf' };
  if (depuis != null && depuis >= DEPUIS_AUTO_EBAY) return { sorte: 'neuf' };
  return { sorte: 'rien', raison: aVinted === true ? 'a-relier' : 'pas-su' };
}

// Les opérations du N° reconnu par la marque : un LIEN vers l'article (`vrm_ebay_liens[id] = { numero, article: true, par:
// 'marque' }`, lu par `numEbayLu` comme un lien posé). Rien n'est écrit sur une annonce déjà reliée (relue à l'instant).
// Carte `null` ⇒ { refus: 'pas-su' }.
export function opsNumeroParMarque({ liens, itemId, numero, id, maintenant = new Date().toISOString(), cle = cleDefaut } = {}) {
  const L = objet(liens);
  if (!L) return { refus: 'pas-su' };
  const k = str(itemId);
  if (!/^\d{6,19}$/.test(k) || !cle(numero)) return { refus: 'identite' };
  const deja = L[k];
  if (deja != null && (typeof deja !== 'object' ? str(deja) : (deja.pairId || str(deja.numero)))) return { refus: 'deja' };
  return { ops: [{ k: 'vrm_ebay_liens', type: 'cle', id: k, apres: { numero: str(numero), article: true, par: 'marque', marque: Number(id) || null, at: maintenant }, avant: deja }] };
}

// Le SKU à poser chez eBay après un N° donné ici (neuf ou par la marque) : une fois, jamais en boucle. `lien.sku` :
// absent ⇒ à poser ; { pose: iso } ⇒ fait ; { refus: iso, raison } ⇒ dit, jamais réessayé seul.
export function skuAPoser(lien) {
  const l = objet(lien);
  if (!l || !str(l.numero) || l.pairId) return false;
  if (!(l.propre || l.article)) return false;
  return !objet(l.sku);
}
