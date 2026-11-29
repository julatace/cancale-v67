// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  RETOURS ET LITIGES PAR COMPTE (29 nov., lot parcours-recherche — demande de Julien)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// « Combien de retours et de litiges chaque compte vendeur a eus (période choisie), avec la raison quand elle est
// lue, et le lien vers chaque cas. »
//
// UNE SEULE SOURCE : le groupe « Retours et litiges » de Ventes (src/ecrans/Comptabilite.jsx) — les lignes de
// `retoursEnCours` (src/retoursStock.js : une VENTE que son état fait revenir, transaction 440 / « Retour initié »,
// non réclamée, retour eBay) et celles de `litigesEnCours` (src/litiges.js : la commande ou l'e-mail de Vinted qui
// dit « problème avec la commande », « annulation demandée », « transaction suspendue »). Ventes PUBLIE ces lignes
// (`publicationRetours`, sur cet appareil, de CE compte VRM) ; Statistiques les COMPTE (`retoursParCompte`). Aucune
// règle neuve : « vendue se prouve » (`PAS_UNE_VENTE`) a déjà décidé, ici on range et on compte.
//
// ⚠️ PAR IDENTITÉ (§5) : une ligne = SA transaction (Vinted), SON n° de retour (eBay), SON e-mail (un litige qu'aucune
//    commande ne porte encore). Un retour qui est AUSSI un litige (la même transaction) est UN cas : un retour, la
//    raison du litige à côté. Le compte est celui de la COMMANDE (son `_acc`), jamais deviné d'un titre ; sans compte
//    lisible, le cas est rangé « compte inconnu », jamais donné à un autre.
// ⚠️ TOTAL PARTIEL DIT (§5) : un cas sans date lisible n'entre dans aucune période (« sans date », compté à part) ;
//    une source pas lue est NOMMÉE (`manques`) ; un litige clos par la commande n'est plus gardé par Vinted (ni dans
//    la liste, ni dans les e-mails au-delà de 90 jours) — le nombre de litiges est donc « au moins », toujours.
// Module PUR (aucune lecture, aucune écriture, aucun React) : scripts/audit-parcours-recherche.cjs l'exécute.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════

export const CLE_PUB_RETOURS = 'vrm_pub_retours_litiges';
export const EVT_PUB_RETOURS = 'vrm:retours-litiges';
export const GENRES_LITIGE = ['probleme', 'annulation', 'suspendue'];
const str = (v) => String(v == null ? '' : v).trim();
const ms = (v) => { if (v == null || v === '') return null; const t = typeof v === 'number' ? v : Date.parse(v); return Number.isFinite(t) && t > 0 ? t : null; };

// Le lien du cas, sur SON site (le même que les rangées de « Retours et litiges »).
export function lienCas(l) {
  if (!l) return '';
  if (l.plateforme === 'ebay') return l.returnId ? `https://www.ebay.fr/rt/ReturnDetails?returnId=${encodeURIComponent(l.returnId)}` : 'https://www.ebay.fr/mye/myebay/v2/sold';
  const conv = str(l.conv || (l.vente && l.vente.conversation_id) || (l.commande && l.commande.conversation_id));
  if (conv) return `https://www.vinted.fr/inbox/${encodeURIComponent(conv)}`;
  if (str(l.tx)) return `https://www.vinted.fr/member/transactions/${encodeURIComponent(str(l.tx))}`;
  return '';
}

// ── LA PUBLICATION (écrite par Ventes) ───────────────────────────────────────────────────────────────────────────
// retours : le résultat de `retoursEnCours` · litiges : celui de `litigesEnCours` · compteDe(l) → { cle, nom } (la règle
// du nom de l'écran) · ventesLues : false si la liste des ventes n'a pas pu être lue.
// Rend { etat: 'encours' | 'passu' | 'lu', L: [{ cle, genre, site, compte, nom, at, raison, lien, num, tx }], manques }.
export function publicationRetours({ retours, litiges, compteDe = () => null } = {}) {
  const enCours = (r) => !r || r.etat === 'encours';
  if (enCours(retours) && enCours(litiges)) return { etat: 'encours', L: [], manques: [] };
  const manques = [];
  const R = retours && retours.etat === 'lu' ? retours : null;
  const Li = litiges && litiges.etat === 'lu' ? litiges : null;
  if (retours && retours.etat === 'passu') manques.push(...(retours.manques && retours.manques.length ? retours.manques : ['tes ventes Vinted']));
  if (litiges && litiges.etat === 'passu') manques.push(...(litiges.manques || []));
  for (const m of [...((R && R.manques) || []), ...((Li && Li.manques) || [])]) manques.push(m);
  if (!R && !Li) return { etat: 'passu', L: [], manques: [...new Set(manques)] };
  const compte = (l) => { let c = null; try { c = compteDe(l); } catch (_) { c = null; } return c && str(c.cle) ? { cle: str(c.cle), nom: str(c.nom) || str(c.cle) } : { cle: '', nom: '' }; };
  // Les litiges des VENTES seulement (un achat en litige n'est pas un litige du compte vendeur), par identité.
  const litigeParTx = new Map(), litigeParRetour = new Map(), litigesSeuls = [];
  for (const l of (Li ? Li.lignes : [])) {
    if (!l || l.sens !== 'vente') continue;
    if (l.plateforme === 'ebay' && str(l.returnId)) { litigeParRetour.set(str(l.returnId), l); continue; }
    if (str(l.tx)) { if (!litigeParTx.has(str(l.tx))) litigeParTx.set(str(l.tx), l); continue; }
    litigesSeuls.push(l);
  }
  const L = [], vus = new Set();
  for (const l of (R ? [...R.lignes, ...(R.remises || [])] : [])) {
    if (!l) continue;
    const cle = l.plateforme === 'ebay' ? 'ebay:' + str(l.returnId) : 'v:' + str(l.tx);
    if (cle === 'v:' || cle === 'ebay:' || vus.has(cle)) continue; vus.add(cle);
    const lit = l.plateforme === 'ebay' ? litigeParRetour.get(str(l.returnId)) : litigeParTx.get(str(l.tx));
    const c = compte(l);
    // La date du cas : celle que le site a posée sur le retour (lue), sinon la date de la vente ; jamais inventée.
    const at = ms(l.retourLe) || ms(l.vente && l.vente.date) || ms(l.retourEbay && l.retourEbay.date) || ms(lit && lit.recuLe);
    L.push({ cle, genre: 'retour', site: l.plateforme === 'ebay' ? 'ebay' : 'vinted', compte: c.cle, nom: c.nom, at,
      raison: str(lit && lit.raison).slice(0, 140), origine: str(l.origine), num: str(l.num), tx: str(l.tx), lien: lienCas(l) });
  }
  for (const [tx, l] of litigeParTx) {
    const cle = 'v:' + tx; if (vus.has(cle)) continue; vus.add(cle);
    if (l.genre === 'retour') {
      // Un « retour » dit par la commande, pas (encore) dans les retours lus : un retour quand même (sa transaction).
      const c = compte(l);
      L.push({ cle, genre: 'retour', site: 'vinted', compte: c.cle, nom: c.nom, at: ms(l.recuLe), raison: str(l.raison).slice(0, 140), origine: 'retour', num: str(l.num), tx, lien: lienCas(l) });
      continue;
    }
    if (!GENRES_LITIGE.includes(l.genre)) continue;
    const c = compte(l);
    L.push({ cle, genre: 'litige', sorte: l.genre, site: 'vinted', compte: c.cle, nom: c.nom, at: ms(l.recuLe), raison: str(l.raison).slice(0, 140), num: str(l.num), tx, lien: lienCas(l) });
  }
  for (const [rid, l] of litigeParRetour) {
    const cle = 'ebay:' + rid; if (vus.has(cle)) continue; vus.add(cle);
    const c = compte(l);
    L.push({ cle, genre: 'retour', site: 'ebay', compte: c.cle, nom: c.nom, at: ms(l.recuLe), raison: str(l.raison).slice(0, 140), num: str(l.num), tx: '', lien: lienCas(l) });
  }
  for (const l of litigesSeuls) {
    if (!GENRES_LITIGE.includes(l.genre)) continue;
    const cle = str(l.cle); if (!cle || vus.has(cle)) continue; vus.add(cle);
    const c = compte(l);
    L.push({ cle, genre: 'litige', sorte: l.genre, site: 'vinted', compte: c.cle, nom: c.nom, at: ms(l.recuLe), raison: str(l.raison).slice(0, 140), num: str(l.num), tx: '', lien: lienCas(l) });
  }
  return { etat: 'lu', L, manques: [...new Set(manques)] };
}

// ── LE COMPTE (lu par Statistiques) ──────────────────────────────────────────────────────────────────────────────
// pub : la publication (ou null : jamais publiée ⇒ « ouvre Ventes ») · de, a : la période (ms, [de, a[).
// Rend null (pas su) ou { comptes: [{ cle, nom, retours, litiges, total, raisons: [{ texte, n }], cas }], total,
//   retours, litiges, sansDate, manques, auMoins } — les comptes du plus touché au moins touché (à égalité, le nom).
export function retoursParCompte(pub, { de = -Infinity, a = Infinity } = {}) {
  if (pub === undefined) return undefined;
  if (!pub || pub.etat !== 'lu' || !Array.isArray(pub.L)) return null;
  const par = new Map();
  let sansDate = 0;
  for (const x of pub.L) {
    if (!x || (x.genre !== 'retour' && x.genre !== 'litige')) continue;
    const t = ms(x.at);
    if (t == null) { sansDate++; continue; }
    if (t < de || t >= a) continue;
    const k = str(x.compte) || '?';
    let c = par.get(k);
    if (!c) { c = { cle: k, nom: str(x.nom) || '', retours: 0, litiges: 0, total: 0, raisons: new Map(), cas: [] }; par.set(k, c); }
    if (x.genre === 'retour') c.retours++; else c.litiges++;
    c.total++;
    const r = str(x.raison);
    if (r) c.raisons.set(r.toLowerCase(), { texte: r, n: ((c.raisons.get(r.toLowerCase()) || {}).n || 0) + 1 });
    c.cas.push({ cle: x.cle, genre: x.genre, sorte: x.sorte || '', site: x.site, at: t, raison: r, num: str(x.num), lien: str(x.lien) });
  }
  const comptes = [...par.values()].map((c) => ({ ...c, raisons: [...c.raisons.values()].sort((p, q) => q.n - p.n || p.texte.localeCompare(q.texte)), cas: c.cas.sort((p, q) => q.at - p.at) }))
    .sort((p, q) => q.total - p.total || (p.cle === '?') - (q.cle === '?') || p.nom.localeCompare(q.nom));
  const retours = comptes.reduce((n, c) => n + c.retours, 0), litiges = comptes.reduce((n, c) => n + c.litiges, 0);
  const manques = Array.isArray(pub.manques) ? pub.manques : [];
  // « au moins » : une source manque, un cas sans date, ou des litiges (Vinted ne garde pas les litiges clos).
  return { comptes, retours, litiges, total: retours + litiges, sansDate, manques, auMoins: manques.length > 0 || sansDate > 0, litigesAuMoins: true };
}
