// ── « TOUT SUR LE N° » : LA RECHERCHE PAR NUMÉRO (21 octobre) ───────────────
// Julien : « une recherche par numéro, partout » — il tape « 128 » (ou « B128 »,
// « n128 », « N°128 ») et voit tout ce qui concerne la paire N°128 : sa fiche
// (en ligne, à confirmer, plus en ligne), ses ventes (Vinted, Leboncoin, eBay),
// son bordereau (prêt · imprimé · posté), son carton dans le Stock, et si le N°
// est en double ou a été réattribué.
//
// ⚠️ PAR IDENTITÉ SEULEMENT (§5) : un numéro se compare par sa CLÉ (`cleNum` —
//    « b125 » = « B125 », « 007 » = « 7 »), jamais par sous-chaîne (« 12 » ne
//    désigne pas la N°128), jamais par titre (deux paires au même titre sont deux
//    paires). Une vente Vinted se relie par sa transaction : la correction posée à
//    la main sur la vente, sinon transaction → annonce (`txnItem`) → la fiche de
//    CETTE annonce. eBay et Leboncoin : leurs règles d'identité (SKU + carte 013,
//    lien / référence VRM), fournies par l'appelant (`o.numEbayLigne`,
//    `o.numEbayAnnonce`, `o.numLbc`) — elles ne sont pas réécrites ici (§11).
// ⚠️ L'ARCHIVE B (migration 013) : « 230 » (nouveau) et « B230 » (ancien) sont
//    deux clés différentes — jamais mélangées. Si l'ancien existe, on le DIT (un
//    lien vers « B230 »), on ne l'ajoute pas aux résultats.
// Trois états (jamais deux) : 'passu' (des données n'ont pas pu être lues, et
// rien n'a été trouvé dans le reste) · 'rien' (tout est lu, ce N° n'a jamais
// servi) · 'trouve'. Plus 'invalide' (ce n'est pas un numéro).
// Module PUR, sans React : l'écran et l'audit (`audit-recherche-numero.cjs`)
// appellent la même fonction.

import { trOu } from './i18n/index.js';
const arr = (a) => (Array.isArray(a) ? a : []);
const str = (v) => String(v == null ? '' : v).trim();

// Le numéro tapé → sa clé, ou null si ce n'est pas un numéro.
//   « N°128 », « n° 128 », « no 128 », « #128 » → 128 ;
//   « n128 » → 128, sauf si « N » est une vraie série de numéros (le préfixe
//   choisi dans Réglages ou la lettre d'archive) : « N128 » reste alors N128.
export const lireNumeroCherche = (q, o, series = []) => {
  const cleNum = o && o.cleNum; if (typeof cleNum !== 'function') return null;
  let s = str(q);
  if (!s) return null;
  s = s.replace(/^(?:n\s*°|n\s*º|no\.?\s+|num(?:[ée]ro)?\.?\s*|#)\s*/i, '');
  const avecN = /^[nN]\s*\d+$/.test(s);
  const serieN = arr(series).some((x) => str(x).toUpperCase() === 'N');
  if (avecN && !serieN) s = s.replace(/^[nN]\s*/, '');
  const k = cleNum(s);
  return /^([A-Z]{1,3})?\d{1,6}$/.test(k) ? k : null;
};

// Le cœur. `d` : les données lues (chaque source `null` = « pas su »).
//   fiches       { [idAnnonce]: { numero, title, photo, accountId, reattribue, … } }
//   pool         numéros servis (`vinted_used_numeros`)
//   enLigne      Set d'ids d'annonces en ligne · aConfirmer : Set d'ids « à confirmer »
//                · venduesMail : Set d'ids vendus d'après l'e-mail de vente, Vinted pas encore relu (24 nov.)
//                · masquees : Set d'ids masqués par Vinted (paires présentes, 22 oct.)
//   comptesOk    Set des comptes que la recherche regarde (null = tous)
//   ventes       commandes Vinted vendues · txnItem { tx: idAnnonce } · saleOv { tx: { numero } }
//   bordereaux   [{ tx, pdf, dateLimite? }] · imprimes { tx: … } · postes { tx: … }
//   ebayCommandes, ebayAnnonces, lbcVentes ([{ id, …vente }])
//   vcVentes     ventes Vestiaire (`ventesVcDe` : `id`, `num` posé par identité) · lbcAnnonces / vcAnnonces { [id]: annonce }
//   plan         la pièce du Stock · archive : la lettre d'archive ('' sinon)
// `o` : les règles de l'app (cleNum, conflits, numEbayLigne, numEbayAnnonce,
//   numLbc, ouStock, aPoster, revenue, expediee).
export const toutSurLeNumero = (q, d, o, series = []) => {
  const cleNum = o.cleNum;
  const k = lireNumeroCherche(q, o, series);
  if (!k) return { etat: 'invalide', cle: null };
  const D = d || {};
  const manques = [];
  const archive = str(D.archive).toUpperCase();
  const estAncien = !!archive && new RegExp('^' + archive + '\\d+$').test(k);
  const meme = (v) => v != null && str(v) !== '' && cleNum(v) === k;

  // 1. Les fiches (annonces numérotées) qui portent CE numéro.
  const fiches = D.fiches;
  const annonces = [], reattribues = [], horsSelection = [];
  if (fiches == null) manques.push('tes fiches numérotées');
  else {
    for (const [id, f] of Object.entries(fiches)) {
      if (!f) continue;
      const r = f.reattribue;
      // Ce N° a été DONNÉ à une autre paire par le règlement d'un doublon.
      if (r && meme(r.de) && !meme(f.numero)) reattribues.push({ sens: 'parti', id: String(id), de: str(r.de), vers: str(f.numero), ecrit: !!r.ecrit, title: f.title || '' });
      if (!meme(f.numero)) continue;
      // (29 déc., revue Stock n° 6) Une annonce d'un compte que la recherche ne regarde pas n'est pas MONTRÉE, mais elle porte ce N°
      // (le carton est physique) : elle compte dans le double, et le compte écarté est NOMMÉ dans les manques.
      if (D.comptesOk && f.accountId && !D.comptesOk.has(String(f.accountId))) {
        const e2 = D.enLigne == null ? 'passu' : (D.venduesMail && D.venduesMail.has(String(id))) ? 'vendue-mail' : D.enLigne.has(String(id)) ? 'en-ligne' : (D.aConfirmer && D.aConfirmer.has(String(id))) ? 'a-confirmer' : (D.masquees && D.masquees.has(String(id))) ? 'masquee' : 'autre';
        horsSelection.push({ id: String(id), title: f.title || '', etat: e2, accountId: String(f.accountId) });
        continue;
      }
      // (24 nov.) `venduesMail` : vendue d'après l'e-mail de vente (src/venteMailAnnonce.js), Vinted pas encore relu — plus « en ligne ».
      const etat = D.enLigne == null ? 'passu' : (D.venduesMail && D.venduesMail.has(String(id))) ? 'vendue-mail' : D.enLigne.has(String(id)) ? 'en-ligne' : (D.aConfirmer && D.aConfirmer.has(String(id))) ? 'a-confirmer' : (D.masquees && D.masquees.has(String(id))) ? 'masquee' : 'plus-en-ligne';
      annonces.push({ id: String(id), title: f.title || '', photo: f.photo || null, price: f.price || null, etat, accountId: f.accountId || null });
      if (r && meme(r.vers)) reattribues.push({ sens: 'arrive', id: String(id), de: str(r.de), vers: str(f.numero), ecrit: !!r.ecrit, title: f.title || '' });
    }
    if (D.enLigne == null) manques.push('tes annonces en ligne');
  }
  const idsFiches = new Set(annonces.map((a) => a.id));

  // 2. Les ventes Vinted : par la transaction, jamais par le titre.
  let ventesVinted = [];
  if (D.ventes == null || fiches == null) manques.push('tes ventes Vinted');
  else {
    if (D.txnItem == null) manques.push('le lien vente → annonce de Vinted');
    const vus = new Set();
    for (const v of arr(D.ventes)) {
      const tx = v && v.transaction_id != null ? String(v.transaction_id) : '';
      if (!tx || vus.has(tx)) continue;
      const ov = D.saleOv && D.saleOv[tx];
      let num = ov && str(ov.numero) ? ov.numero : null;
      let item = D.txnItem ? D.txnItem[tx] : null;
      if (num == null && item != null && fiches[String(item)]) num = fiches[String(item)].numero;
      if (!meme(num)) continue;
      vus.add(tx);
      ventesVinted.push({ ...v, _tx: tx, _item: item != null ? String(item) : null, _parCorrection: !!(ov && str(ov.numero)) });
    }
  }
  const txs = new Set(ventesVinted.map((v) => v._tx));

  // 3. Leboncoin et eBay, par leurs règles d'identité.
  let ventesLbc = [];
  if (D.lbcVentes == null) manques.push('tes ventes Leboncoin');
  else ventesLbc = arr(D.lbcVentes).filter((v) => v && meme(o.numLbc ? o.numLbc(v) : null));
  let ventesEbay = [];
  if (D.ebayCommandes == null) manques.push('tes commandes eBay');
  else for (const c of arr(D.ebayCommandes)) {
    const lignes = arr(c && c.lineItems);
    if (lignes.some((li) => meme(o.numEbayLigne ? o.numEbayLigne(c, li) : null))) ventesEbay.push(c);
  }
  let annoncesEbay = [];
  if (D.ebayAnnonces == null) manques.push('tes annonces eBay');
  else annoncesEbay = arr(D.ebayAnnonces).filter((a) => a && meme(o.numEbayAnnonce ? o.numEbayAnnonce(a) : null));

  // 3 bis. (4 déc., lot parite-app — §2.11) Vestiaire et les annonces Leboncoin, comme Vinted et eBay, par leurs
  // identités : une vente Vestiaire par le N° que `ventesVcDe` lui a posé (lien VRM, référence VRM-{n°}, N° donné à
  // SON produit — jamais le titre) ; une annonce Leboncoin par `numeroLbcIdentite`, une annonce Vestiaire par
  // `numeroVcIdentite`. `null` = pas su (dit dans les manques) ; absent (un appelant qui ne le lit pas) = rien cherché.
  let ventesVc = [];
  if (D.vcVentes === null) manques.push('tes ventes Vestiaire');
  else if (D.vcVentes !== undefined) ventesVc = arr(D.vcVentes).filter((v) => v && v.id != null && meme(v.num));
  const annoncesSite = (items, num, etat, site) => {
    const out = [];
    for (const [id, a] of Object.entries(items || {})) {
      if (!a || typeof a !== 'object') continue;
      let n = null; try { n = num ? num(a, String(id)) : null; } catch (_) { n = null; }
      if (!meme(n)) continue;
      let e = ''; try { e = etat ? str(etat(a, String(id))) : ''; } catch (_) { e = ''; }
      out.push({ site, id: String(id), title: str(a.subject || a.title || a.titre), etat: e });
    }
    return out.sort((x, y) => x.id.localeCompare(y.id));
  };
  let annoncesLbc = [];
  if (D.lbcAnnonces === null) manques.push('tes annonces Leboncoin');
  else if (D.lbcAnnonces !== undefined) annoncesLbc = annoncesSite(D.lbcAnnonces, o.numLbcAnnonce, o.etatLbc, 'leboncoin');
  let annoncesVc = [];
  if (D.vcAnnonces === null) manques.push('tes annonces Vestiaire');
  else if (D.vcAnnonces !== undefined) annoncesVc = annoncesSite(D.vcAnnonces, o.numVcAnnonce, o.etatVc, 'vestiaire');

  // 4. Les bordereaux des ventes Vinted trouvées (par transaction).
  let bordereaux = [];
  if (D.bordereaux == null) { if (txs.size) manques.push('tes bordereaux'); }
  else {
    const parTx = new Map();
    for (const b of arr(D.bordereaux)) {
      const tx = b && b.tx != null ? String(b.tx) : ''; if (!tx || !txs.has(tx)) continue;
      const av = parTx.get(tx) || {};
      // (16 nov., lot ecrans-restes) + la date limite LUE dans l'e-mail du bordereau (`dateLimite`, texte de l'e-mail) :
      // la fiche la dit (« à poster demain ») par la règle de Colis (`limiteExpedition`), jamais une date inventée.
      parTx.set(tx, { tx, pdf: !!(b.pdf || av.pdf), dateLimite: String((b.dateLimite || av.dateLimite || '')).trim() });
    }
    bordereaux = [...parTx.values()].map((b) => {
      const v = ventesVinted.find((x) => x._tx === b.tx);
      const poste = !!((D.postes && D.postes[b.tx]) || (v && o.expediee && o.expediee(v)));
      const imprime = !!(D.imprimes && D.imprimes[b.tx]);
      return { ...b, etat: poste ? 'poste' : imprime ? 'imprime' : b.pdf ? 'pret' : 'attente' };
    });
  }

  // 5. Le carton dans le Stock.
  let stock = null;
  if (D.plan == null) manques.push('ton Stock');
  else stock = o.ouStock ? (o.ouStock(D.plan, k) || null) : null;

  // 5 bis. (16 nov., lot ecrans-restes) La paire IMPORTÉE d'un autre outil sous ce N° (`vrm_stock_importe`,
  // src/stockImporteVue.js) : par le N° seul (`cleNum`), jamais un titre. `D.importes` null = pas su
  // (dit dans les manques) ; absent (un appelant qui ne le lit pas) = rien cherché, rien dit.
  // Elle n'entre PAS dans les porteurs du double (ci-dessous) : reliée à une annonce par SON clic, c'est la
  // même paire que cette annonce ; son N° n'a pu être importé que libre (refusé sinon, pool append-only).
  let importe = null;
  if (D.importes === null) manques.push('ton stock importé');
  else if (D.importes !== undefined && o.importeeDuNumero) importe = o.importeeDuNumero(D.importes, k) || null;

  // 6. Deux paires PRÉSENTES sous ce N° : la règle de l'app (`conflitsDeNumeros`).
  const porteurs = [];
  // Une annonce MASQUÉE par Vinted est une paire sur l'étagère (22 oct., la
  // règle de `porteursNum`) : elle porte son numéro.
  for (const a of annonces) if (a.etat === 'en-ligne' || a.etat === 'a-confirmer' || a.etat === 'masquee') porteurs.push({ type: 'annonce', titre: a.title, id: a.id, aConfirmer: a.etat === 'a-confirmer', masquee: a.etat === 'masquee' });
  const presentsHors = horsSelection.filter((a) => a.etat === 'en-ligne' || a.etat === 'a-confirmer' || a.etat === 'masquee');
  for (const a of presentsHors) porteurs.push({ type: 'annonce', titre: a.title, id: a.id, aConfirmer: a.etat === 'a-confirmer', masquee: a.etat === 'masquee', horsSelection: true });
  if (presentsHors.length) manques.push(trOu('rnum.compteMasque', 'un compte masqué'));
  for (const v of ventesVinted) {
    // `item` : l'identité de l'annonce vendue (transaction → item_id) — seule
    // preuve qu'une vente et son annonce encore ouverte sont UNE paire (1er nov.,
    // `conflitsDeNumeros` ne dispense plus jamais par le titre).
    if (o.aPoster && o.aPoster(v)) porteurs.push({ type: 'vente', titre: v.title || '', id: v._tx, item: v._item });
    // Annulée AVANT l'envoi : la paire n'a jamais quitté l'étagère, elle porte
    // encore son numéro (la règle de `porteursNum`).
    else if (o.revenue && o.revenue(v)) porteurs.push({ type: 'annulee', titre: v.title || '', id: v._tx });
  }
  if (stock) porteurs.push({ type: 'garage', id: stock.itemId + ':' + (stock.key || stock.pileIdx || '') });
  const double = !!(o.conflits && o.conflits({ [k]: porteurs }).length);

  const servi = D.pool == null ? null : arr(D.pool).some((x) => meme(x));
  if (D.pool == null) manques.push('la liste des numéros servis');
  // L'ancien numéro du même chiffre existe : on le dit, on ne le mélange pas.
  let ancien = null;
  if (archive && !estAncien && /^\d+$/.test(k) && fiches) {
    const ka = cleNum(archive + k);
    if (Object.values(fiches).some((f) => f && cleNum(f.numero || '') === ka) || arr(D.pool).some((x) => cleNum(x) === ka)) ancien = ka;
  }

  const trouve = annonces.length || ventesVinted.length || ventesLbc.length || ventesEbay.length || annoncesEbay.length || ventesVc.length || annoncesLbc.length || annoncesVc.length || bordereaux.length || stock || importe || reattribues.length || servi;
  const etat = trouve ? 'trouve' : manques.length ? 'passu' : 'rien';
  return {
    etat, cle: k, ancienNumero: estAncien, ancien, servi, double, porteurs,
    annonces, idsFiches: [...idsFiches], reattribues,
    ventes: { vinted: ventesVinted, lbc: ventesLbc, ebay: ventesEbay, vc: ventesVc }, annoncesEbay, annoncesLbc, annoncesVc,
    bordereaux, stock, importe, manques,
  };
};
