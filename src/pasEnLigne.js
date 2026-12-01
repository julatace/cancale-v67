// ═══════════════════════════════════════════════════════════════════════════
// « ACHETÉS MAIS PAS ENCORE EN LIGNE » (11 nov. 2026, lot pas-en-ligne)
// docs/passation/2026-11-11-pas-en-ligne.md
// ═══════════════════════════════════════════════════════════════════════════
// Julien (demande validée, « compliqué à mettre en place » : JUSTE plutôt que
// vite) : les articles achetés ou rangés depuis plus de X jours (réglable) qui
// ne sont en ligne sur AUCUN site — PROUVÉ.
//
// ⚠️ L'IDENTITÉ (§5) — jamais le titre, jamais la ressemblance :
//   · un article qui porte un N° (achat hors plateforme numéroté, ligne de stock
//     importée) est EN LIGNE si une annonce actuelle (n'importe quel site, en
//     ligne, à confirmer ou masquée) porte CE N° (`cle`, « 007 » = « 7 ») ;
//   · un achat Vinted (sans N° avant sa mise en ligne) est EN LIGNE si une
//     annonce actuelle est RELIÉE à SA transaction (`buyFromId`, le lien posé
//     par SON clic). Un achat déjà relié à une annonce ou à une vente, quelle
//     qu'elle soit, a déjà été mis en ligne : il n'est pas ici (le devenir d'une
//     annonce supprimée appartient à « À trancher », src/cycleArticle.js).
// ⚠️ « PAS EN LIGNE » SE PROUVE, il ne se déduit pas d'une absence :
//   1. TOUTES les lectures de ses comptes et sites ont répondu, sont COMPLÈTES
//      et ont moins de 24 h (la règle <enligne-regle>) — sinon l'article est
//      « à confirmer », jamais compté, et le manque est NOMMÉ (« compte X pas
//      relu depuis 3 j ») ;
//   2. aucune annonce actuelle ne PEUT être lui : pour un article à N°, une
//      annonce sans N° pourrait l'être ; pour un achat sans N°, toute annonce
//      qui n'est reliée à aucun achat pourrait l'être (mesuré le 11 nov. sur
//      sa base : 10 fiches sur 564 reliées à un achat). Ces annonces sont
//      comptées et dites, avec le geste qui lève le doute (les relier).
// « Pas su » n'est pas « non » : lecture des annonces ratée ⇒ `su: false`,
// l'écran dit « — » et rien n'est listé.
//
// Module PUR (aucun accès au navigateur ni à la base) : Ma journée, l'écran
// Achats et scripts/audit-pas-en-ligne.cjs exécutent les MÊMES fonctions (§11).

export const JOUR_MS = 24 * 3600e3;
export const FRAIS_MS = 24 * 3600e3;          // la borne de « en ligne » (ENLIGNE_FRAIS_MS, LBC_FRAIS_MS)
export const SEUILS_PAS_EN_LIGNE = [7, 14, 30, 60];
export const SEUIL_DEFAUT = 14;
export const CLE_SEUIL_PAS_EN_LIGNE = 'vrm_pas_en_ligne_seuil';
export const seuilValide = (s) => (SEUILS_PAS_EN_LIGNE.includes(Number(s)) ? Number(s) : SEUIL_DEFAUT);

// « Ouvrir l'achat » depuis la liste : l'écran Achats le lit à son montage (une fois).
export const DEMANDE_OUVRIR_ACHAT = { id: null, at: 0 };

const arr = (a) => (Array.isArray(a) ? a : []);
const str = (v) => String(v == null ? '' : v).trim();
const cleDefaut = (n) => {
  const s = String(n == null ? '' : n).toUpperCase().replace(/[\s\-_.]/g, '').replace(/^N[°O]?(?=\d)/, '');
  const m = /^([A-Z]*)0*(\d+)$/.exec(s);
  return m ? m[1] + m[2] : s;
};
const montant = (v) => {
  if (v == null || v === '') return null;
  const x = typeof v === 'object' ? v.amount : v;
  const n = Number(String(x).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
};
// Une date « AAAA-MM-JJ » est un jour local (midi : jamais la veille par le fuseau).
const dateMs = (d) => {
  if (d == null || d === '') return null;
  if (typeof d === 'number') return Number.isFinite(d) ? (d < 1e12 ? d * 1000 : d) : null;
  const s = String(d);
  const t = /^\d{4}-\d{2}-\d{2}$/.test(s) ? Date.parse(s + 'T12:00:00') : Date.parse(s);
  return Number.isFinite(t) ? t : null;
};
const minuit = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const lotDeTitre = (t) => {
  const s = str(t);
  if (!/^lot\b/i.test(s)) return { lot: false, n: null };
  const m = /^lot\s+(?:de\s+)?(\d{1,3})\b/i.exec(s);
  const n = m ? Number(m[1]) : null;
  return { lot: true, n: n && n >= 2 ? n : null };
};
const ANNULE = /annul|cancel|refus|rembours|retour|suspend|[ée]chou|failed/i;

// ── 1. LES ARTICLES À JUGER (depuis les données brutes) ─────────────────────
//   hors      : `vinted_offvinted_buys` [{ id, title, price, date, numero, photo, createdAt }]
//   masquesHors : Set d'id (doubles masqués, `vrm_achats_hors_masques`)
//   importes  : `vrm_stock_importe` [{ id, numero, titre, prix, date, emplacement, createdAt, annonce? }]
//   achats    : achats Vinted lus [{ transaction_id, title, date, status, photo, prix }] (masqués déjà retirés) ;
//               `null` = pas lus (aucun achat Vinted n'est alors jugé : dit `achatsSu: false`)
//   liens     : Map tx → nombre de fiches/ventes reliées (`liensParAchat`)
//   connus    : Set de clés N° qui ont (ou ont eu) une annonce Vinted (`vinted_annonce_numeros`)
//   vendus    : Set de clés N° prouvées vendues (`vrm_stock_vendus`)
//   prixParNum : `vinted_buyprice_by_num` (SA saisie) — repli du prix d'un article à N°
// Rend { candidats, achatsSu, sansNumeroHors } ; candidat :
//   { id, sorte: 'num'|'achat', source: 'hors'|'import'|'vinted', cle, numero, tx, titre, depuis (ms|null),
//     depuisAuMoins, prix, photo, ou, lot: null|{ n, relies, reste }, doublon }
export function candidatsPasEnLigne({ hors = [], masquesHors = null, importes = [], achats = null, liens = null, connus = null, vendus = null,
  prixParNum = null, cle = cleDefaut } = {}) {
  const parCle = new Map(), parTx = new Map();
  const out = [];
  let sansNumeroHors = 0;
  const prixNum = (num) => (prixParNum && typeof prixParNum === 'object' ? montant(prixParNum[str(num)]) : null);
  const exclu = (k) => (connus && connus.has(k)) || (vendus && vendus.has(k));
  const poserNum = (c) => {
    const deja = parCle.get(c.cle);
    if (deja) {
      // Deux saisies sous le même N° : UN article (le N° est l'identité), dit en double.
      deja.doublon = true;
      if (c.depuis != null && (deja.depuis == null || c.depuis < deja.depuis)) deja.depuis = c.depuis;
      return;
    }
    parCle.set(c.cle, c); out.push(c);
  };
  for (const b of arr(hors)) {
    if (!b || b.id == null) continue;
    if (masquesHors && masquesHors.has(String(b.id))) continue;
    const k = b.numero != null && str(b.numero) ? cle(b.numero) : '';
    if (!k) {
      // Sans N° : son identité est l'achat lui-même ; il ne se relie à une annonce que par un N°.
      sansNumeroHors++;
      out.push({ id: 'hors:' + b.id, achatId: String(b.id), sorte: 'achat', source: 'hors', cle: '', numero: '', tx: '', titre: str(b.title),
        depuis: dateMs(b.date) ?? dateMs(b.createdAt), depuisAuMoins: !dateMs(b.date) && !!dateMs(b.createdAt),
        prix: montant(b.price), photo: !!b.photo, ou: '', lot: null, doublon: false });
      continue;
    }
    if (exclu(k)) continue;
    poserNum({ id: 'hors:' + b.id, achatId: String(b.id), sorte: 'num', source: 'hors', cle: k, numero: str(b.numero), tx: '', titre: str(b.title),
      depuis: dateMs(b.date) ?? dateMs(b.createdAt), depuisAuMoins: !dateMs(b.date) && !!dateMs(b.createdAt),
      prix: montant(b.price) ?? prixNum(b.numero), photo: !!b.photo, ou: '', lot: null, doublon: false });
  }
  for (const s of arr(importes)) {
    if (!s || s.id == null) continue;
    const k = s.numero != null && str(s.numero) ? cle(s.numero) : '';
    if (!k || exclu(k) || str(s.annonce)) continue;          // reliée à une annonce par SON clic : déjà en ligne une fois
    const d = dateMs(s.date);
    // Sans date du fichier : présente AU MOINS depuis l'import.
    poserNum({ id: 'import:' + s.id, achatId: '', sorte: 'num', source: 'import', cle: k, numero: str(s.numero), tx: '', titre: str(s.titre),
      depuis: d ?? dateMs(s.createdAt), depuisAuMoins: d == null && dateMs(s.createdAt) != null,
      prix: montant(s.prix) ?? prixNum(s.numero), photo: false, ou: str(s.emplacement), lot: null, doublon: false });
  }
  const achatsSu = Array.isArray(achats);
  for (const a of arr(achats)) {
    const tx = a && a.transaction_id != null ? str(a.transaction_id) : '';
    if (!tx || parTx.has(tx) || ANNULE.test(str(a.status))) continue;
    const n = (liens && liens.get(tx)) || 0;
    const l = lotDeTitre(a.title);
    let lot = null;
    if (n > 0) {
      // Déjà relié : mis en ligne une fois. Un lot au nombre écrit garde ce qui reste ;
      // un lot sans nombre ne se devine pas.
      if (!l.lot || l.n == null || n >= l.n) continue;
      lot = { n: l.n, relies: n, reste: l.n - n };
    } else if (l.lot) lot = { n: l.n, relies: 0, reste: l.n };
    const c = { id: 'vinted:' + tx, achatId: '', sorte: 'achat', source: 'vinted', cle: '', numero: '', tx, titre: str(a.title),
      depuis: dateMs(a.date), depuisAuMoins: false, prix: montant(a.prix), photo: a.photo || null, ou: '', lot, doublon: false };
    parTx.set(tx, c); out.push(c);
  }
  return { candidats: out, achatsSu, sansNumeroHors };
}

// ── 2. CE QUE LES LECTURES DISENT DE CHAQUE COMPTE ──────────────────────────
// Une source : { plateforme, nom, ok (la lecture a répondu), lu (ms|null : la
// lecture COMPLÈTE la plus récente), complet (false = lue en partie) }.
// Rend { plateforme, nom, etat: 'ok'|'ratee'|'jamais'|'vieille'|'partielle', lu, jours }.
export function etatSource(s, maintenant = Date.now()) {
  const base = { plateforme: str(s && s.plateforme), nom: str(s && s.nom) || str(s && s.plateforme), lu: null, jours: null };
  if (!s || s.ok !== true) return { ...base, etat: 'ratee' };
  const lu = Number.isFinite(s.lu) ? s.lu : null;
  if (lu == null) return { ...base, etat: 'jamais' };
  const age = Number(maintenant) - lu;
  const jours = Math.max(0, Math.floor(age / JOUR_MS));
  if (s.complet === false) return { ...base, etat: 'partielle', lu, jours };
  if (!(age <= FRAIS_MS)) return { ...base, etat: 'vieille', lu, jours };
  return { ...base, etat: 'ok', lu, jours };
}

// ── 3. LE JUGEMENT ──────────────────────────────────────────────────────────
//   candidats : la sortie de `candidatsPasEnLigne`
//   presents  : les annonces ACTUELLES, une par article (`annoncesActuelles`,
//               toutes plateformes, en ligne + à confirmer + masquées) :
//               [{ cles: [N°], txs: [tx des achats reliés] }] ; `null` = pas su
//   sources   : [{ plateforme, nom, ok, lu, complet }] (une par compte et site lus)
//   seuilJours, maintenant
//   ventesLibres : (1er déc.) les dates (ms) des VENTES qui ne sont reliées à aucun achat (annulées écartées) ;
//               `null` = pas lues. Un achat SANS N° vendu par une vente pas reliée n'est plus chez lui : une vente
//               pas reliée faite APRÈS son achat peut être lui ⇒ « peut-être vendu », ni compté ni « à confirmer »
//               (mesuré le 1er déc. : 2 001 « à confirmer » sur 2 050 achats gardés, 40 liens achat ↔ annonce/vente
//               en tout — ses achats vendus depuis 2023 restaient « pas en ligne » pour toujours).
// Rend { su, seuil, liste, aConfirmer, peutEtreVendus, recents, sansDate, enLigne, manques } :
//   liste      : PROUVÉS pas en ligne depuis au moins `seuil` jours, le plus ancien d'abord
//   aConfirmer : au moins `seuil` jours, preuve manquante ; `raisons` nommées
//   peutEtreVendus : nombre d'achats sans N° qu'une vente pas reliée peut être (ou ventes pas lues)
//   manques    : { sources: [état ≠ ok, un par compte], sansNumero: n, pasRelies: n, ventesSu: bool }
export function jugerPasEnLigne({ candidats, presents, sources = [], ventesLibres = null, seuilJours = SEUIL_DEFAUT, maintenant = Date.now(), cle = cleDefaut } = {}) {
  const seuil = seuilValide(seuilJours);
  const C = arr(candidats);
  // Un compte = une ligne : deux sources de la même plateforme et du même nom sont UN compte (la pire gagne).
  const etats = dedoublerSources(arr(sources).map((s) => etatSource(s, maintenant)));
  const sourcesKO = etats.filter((e) => e.etat !== 'ok');
  const ventesSu = Array.isArray(ventesLibres);
  // (1er déc., tout-compter) +∞ (une vente SANS date) compte : `Number.isFinite` l'écartait, et une vente sans date ne rendait
  // aucun achat « peut-être vendu » — le contraire de la règle écrite au § 5.
  const derniereVenteLibre = ventesSu ? ventesLibres.reduce((m, t) => (typeof t === 'number' && !Number.isNaN(t) && t > m ? t : m), -Infinity) : null;
  const vide = { su: false, seuil, liste: [], aConfirmer: [], peutEtreVendus: 0, recents: 0, sansDate: 0, enLigne: 0, manques: { sources: sourcesKO, sansNumero: 0, pasRelies: 0, ventesSu } };
  if (!Array.isArray(presents)) return vide;
  const presentCles = new Set(), presentTxs = new Set();
  for (const p of presents) {
    for (const k of arr(p && p.cles)) { const kk = cle(k); if (kk) presentCles.add(kk); }
    for (const t of arr(p && p.txs)) if (str(t)) presentTxs.add(str(t));
  }
  // Les annonces actuelles que RIEN ne rattache à un achat connu : ni un achat relié, ni le N°
  // d'un article à juger. Sans N° : elle pourrait être n'importe quel article.
  const clesCandidats = new Set(C.filter((c) => c.sorte === 'num').map((c) => c.cle));
  let sansNumero = 0, pasRelies = 0;
  for (const p of presents) {
    const cs = arr(p && p.cles).map(cle).filter(Boolean);
    const rattachee = arr(p && p.txs).some((t) => str(t)) || cs.some((k) => clesCandidats.has(k));
    if (rattachee) continue;
    pasRelies++;
    if (!cs.length) sansNumero++;
  }
  const liste = [], aConfirmer = [];
  let recents = 0, sansDate = 0, enLigne = 0, peutEtreVendus = 0;
  for (const c of C) {
    if (!c) continue;
    if (c.sorte === 'num' && presentCles.has(c.cle)) { enLigne++; continue; }
    if (c.sorte === 'achat' && c.tx && !c.lot && presentTxs.has(c.tx)) { enLigne++; continue; }
    if (c.depuis == null) { sansDate++; continue; }
    // En JOURS DU CALENDRIER (minuit local à minuit local) : « acheté le 1er » se lit pareil le matin et le soir.
    const jours = Math.max(0, Math.round((minuit(Number(maintenant)) - minuit(c.depuis)) / JOUR_MS));
    if (jours < seuil) { recents++; continue; }
    // Un achat sans N° : une vente pas reliée faite le jour de l'achat ou après peut être LUI (ventes pas lues : pas su).
    if (c.sorte === 'achat' && !(ventesSu && !(derniereVenteLibre >= minuit(c.depuis)))) { peutEtreVendus++; continue; }
    const raisons = sourcesKO.map((e) => ({ sorte: 'source', ...e }));
    if (c.sorte === 'num' && sansNumero > 0) raisons.push({ sorte: 'sans-numero', n: sansNumero });
    if (c.sorte === 'achat' && pasRelies > 0) raisons.push({ sorte: 'pas-relie', n: pasRelies });
    const x = { ...c, jours };
    if (raisons.length) aConfirmer.push({ ...x, raisons }); else liste.push(x);
  }
  const tri = (a, b) => (a.depuis - b.depuis) || String(a.cle || a.tx || a.id).localeCompare(String(b.cle || b.tx || b.id), 'fr', { numeric: true });
  liste.sort(tri); aConfirmer.sort(tri);
  return { su: true, seuil, liste, aConfirmer, peutEtreVendus, recents, sansDate, enLigne, manques: { sources: sourcesKO, sansNumero, pasRelies, ventesSu } };
}

const RANG_ETAT = { ok: 0, vieille: 1, partielle: 2, jamais: 3, ratee: 4 };
function dedoublerSources(etats) {
  const par = new Map();
  for (const e of etats) {
    const k = e.plateforme + '|' + e.nom;
    const d = par.get(k);
    if (!d || (RANG_ETAT[e.etat] || 0) > (RANG_ETAT[d.etat] || 0)) par.set(k, e);
  }
  return [...par.values()];
}

// ── 2 bis. LE NOMBRE ET LE MANQUE EN UNE LIGNE (1er déc., Julien : « rien de bon… aucun sens ») ──
// Le nombre affiché est le PROUVÉ ; « au moins » dès qu'un doute existe (§5 : un total partiel ne se présente
// pas comme complet) ; rien de prouvé avec un doute ⇒ « — » (« au moins 0 » ne se dit jamais).
export function nombrePasEnLigne(r) {
  if (!r || !r.su) return { n: null, auMoins: false };
  const doute = r.aConfirmer.length > 0 || (r.peutEtreVendus || 0) > 0 || r.manques.sources.length > 0;
  if (!r.liste.length) return { n: doute ? null : 0, auMoins: false };
  return { n: r.liste.length, auMoins: doute };
}
// Le manque PRINCIPAL, en une ligne : les lectures pas faites (par plateforme, le NOMBRE de comptes, jamais un
// identifiant), sinon les ventes, sinon les annonces pas reliées. Le détail compte par compte va sous « Pourquoi ? ».
// Rend null (rien ne manque) ou { sorte: 'sources', sites: [{ plateforme, nom, n }] } | { sorte: 'ventes'|'pas-relie'|'sans-numero', n }.
export function manquePrincipal(r) {
  if (!r || !r.su) return null;
  const ko = r.manques.sources;
  if (ko.length) {
    const par = new Map();
    for (const e of ko) { const x = par.get(e.plateforme) || { plateforme: e.plateforme, nom: e.nom, n: 0 }; x.n++; if (x.n > 1) x.nom = ''; par.set(e.plateforme, x); }
    return { sorte: 'sources', sites: [...par.values()] };
  }
  if ((r.peutEtreVendus || 0) > 0) return { sorte: r.manques.ventesSu === false ? 'ventes-pas-lues' : 'ventes', n: r.peutEtreVendus };
  if (r.aConfirmer.some((c) => c.sorte === 'achat') && r.manques.pasRelies > 0) return { sorte: 'pas-relie', n: r.manques.pasRelies };
  if (r.aConfirmer.some((c) => c.sorte === 'num') && r.manques.sansNumero > 0) return { sorte: 'sans-numero', n: r.manques.sansNumero };
  return null;
}

// ── 2 ter. LEBONCOIN : SES COMPTES, PAS CEUX DES ANNONCES CROISÉES (1er déc.) ──────────────
// Mesuré le 1er déc. (sa base, lecture seule) : `lbc_listings` porte 194 annonces ; 68 ont un `account`,
// réparti sur 49 comptes — 48 sont d'AUTRES vendeurs (annonces relevées en naviguant le 19 sept. ; une
// ancienne extension les étiquetait de leur propriétaire, déjà mesuré le 4 oct., `comptesLbcProuves`).
// La preuve « pas en ligne » les prenait pour ses comptes : « Leboncoin ·536a jamais lu en entier » × 47.
// SES comptes = ceux de « Mes comptes » (`lbc_accounts`, les mêmes que `comptesLbcLies`), ceux qui ont une
// lecture complète rangée par l'extension (`lectures`), ceux d'une de SES ventes (`prouves`) ; « 8442… » et
// « lbc-account:8442… » sont UN compte ; un compte qu'il a écarté (`exclus`) n'est pas nommé. Seules les
// annonces de SES comptes peuvent être un de ses articles.
//   items, lectures : `lbc_listings` ; comptes : `lbc_accounts.accounts` ; liens : `vrm_lbc_liens`
//   enVente(ad), etatDe(ad) → 'enligne'|'aconfirmer'|'sortie' (src/enLigneLbc.js) ; lectureDe(id) → ms|null
// Rend { comptes: [{ compte, nom, lu }], sansIdentite } ou null (`comptes` pas lu).
export function preuveLbcDe({ items = {}, comptes = null, lectures = {}, prouves = [], exclus = null, liens = {}, enVente, etatDe, lectureDe } = {}) {
  if (!comptes || typeof comptes !== 'object') return null;
  const id = (x) => str(x).replace(/^lbc-account:/i, '');
  const siens = new Map();
  const poser = (x, nom) => { const k = id(x); if (k && (!siens.has(k) || (!siens.get(k) && str(nom)))) siens.set(k, str(nom).slice(0, 64)); };
  for (const [k, a] of Object.entries(comptes)) if (a && typeof a === 'object') poser(a.id || k, a.name);
  for (const k of Object.keys(lectures && typeof lectures === 'object' ? lectures : {})) poser(k, '');
  for (const k of arr(prouves)) poser(k, '');
  let sansIdentite = 0;
  for (const ad of Object.values(items && typeof items === 'object' ? items : {})) {
    if (!ad || ad.id == null || !siens.has(id(ad.account || ad.lbcUser))) continue;
    if (typeof enVente === 'function' && !enVente(ad)) continue;
    if (typeof etatDe === 'function' && etatDe(ad) === 'sortie') continue;
    if (!(ad.ref || ad.customRef || (liens && liens[String(ad.id)] != null && str(liens[String(ad.id)])))) sansIdentite++;
  }
  const ecartes = exclus instanceof Set ? exclus : new Set(arr(exclus).map(id));
  const out = [];
  for (const [k, nom] of siens) if (!ecartes.has(k)) out.push({ compte: k, nom, lu: typeof lectureDe === 'function' ? lectureDe(k) : null });
  return { comptes: out, sansIdentite };
}

// ── 4. LES ANNONCES ACTUELLES → `presents` ──────────────────────────────────
// `articles` : `annoncesActuelles(...).articles` ({ cle, aussi, ids: ['v:123', 'leboncoin:12', …] }) ;
// `fiches` : `vinted_annonce_numeros` ; `horsArticles` : annonces lues mais hors de
// `articles` faute d'identité (eBay/Leboncoin/Vestiaire sans N°, état non dit) — chacune
// compte comme une annonce sans N° ni achat relié.
// Un article est relié à un achat par SES annonces Vinted (`buyFromId` de leur fiche) ou par
// une fiche Vinted qui porte SON N° (la même paire, publiée ailleurs).
export function presentsDe({ articles, fiches = {}, horsArticles = 0, cle = cleDefaut } = {}) {
  if (!Array.isArray(articles)) return null;
  const txParCle = new Map();
  for (const f of Object.values(fiches || {})) {
    if (!f || f.buyFromId == null || !str(f.buyFromId)) continue;
    const k = f.numero != null ? cle(f.numero) : '';
    if (!k) continue;
    if (!txParCle.has(k)) txParCle.set(k, new Set());
    txParCle.get(k).add(str(f.buyFromId));
  }
  const out = [];
  for (const a of articles) {
    if (!a) continue;
    const cles = [a.cle, ...arr(a.aussi)].map((k) => (k ? cle(k) : '')).filter(Boolean);
    const txs = new Set();
    for (const id of arr(a.ids)) {
      const m = /^v:(.+)$/.exec(String(id)); if (!m) continue;
      const f = fiches && fiches[m[1]];
      if (f && f.buyFromId != null && str(f.buyFromId)) txs.add(str(f.buyFromId));
    }
    for (const k of cles) for (const t of (txParCle.get(k) || [])) txs.add(t);
    out.push({ cles, txs: [...txs] });
  }
  for (let i = 0; i < Math.max(0, Number(horsArticles) || 0); i++) out.push({ cles: [], txs: [] });
  return out;
}

// ── 5. LES VENTES PAS RELIÉES À UN ACHAT → `ventesLibres` (1er déc.) ─────────────────────
// `ventes` : ses ventes Vinted lues ([{ transaction_id, date, status }]) ; `null` = pas lues ⇒ `null`.
// Une vente est RELIÉE à un achat par SON lien (`vinted_sale_overrides[tx].buyFromId`, posé par SON clic) ;
// une vente annulée, remboursée ou en retour n'a rien vendu (la paire est revenue). Rend [ms] (sans date : +∞,
// la plus prudente : elle peut être n'importe quel achat).
// (1er déc., tout-compter — Julien : « comptabilise toutes les ventes, les achats ») `autres` : les dates des ventes des
// AUTRES sites (Leboncoin, eBay, Vestiaire, vendu ailleurs, ventes importées), sorties de `ventesAutresLibres` ;
// `null` = un de ces sites pas lu (pas su ⇒ `null`), `undefined` = aucune (l'ancien appel, Vinted seul).
// Avant, une paire achetée sur Vinted et vendue sur Leboncoin restait « pas en ligne » pour toujours.
export function ventesLibresDe({ ventes, saleOv = {}, autres } = {}) {
  if (!Array.isArray(ventes) || autres === null) return null;
  const out = Array.isArray(autres) ? autres.filter((t) => typeof t === 'number' && !Number.isNaN(t)) : [];
  for (const v of ventes) {
    if (!v || v.transaction_id == null || ANNULE.test(str(v.status))) continue;
    const o = saleOv && saleOv[str(v.transaction_id)];
    if (o && o.buyFromId != null && str(o.buyFromId)) continue;
    const t = dateMs(v.date);
    out.push(t == null ? Infinity : t);
  }
  return out;
}

// ── 5 bis. LES VENTES DES AUTRES SITES → `autres` (1er déc., tout-compter) ─────────────────
// `vendus` : la sortie de `ventesFaites` (src/App.jsx, LA règle de « vendu », toutes plateformes : Leboncoin prouvée
// `isSeller`, non annulée ; eBay payée, engagée ; Vestiaire non annulée ; vendu ailleurs ; importées ; comptes écartés
// déjà retirés) — jamais une seconde règle. On en garde les ventes qui ne sont PAS une vente Vinted lue (celles-là
// passent par `ventes`, avec leur lien `buyFromId`) : leur date de vente, et +∞ pour une vente sans date ou au
// montant pas lu sans date (la plus prudente : elle peut être n'importe quel achat). Aucune n'est reliée à un achat
// par un lien de SON clic aujourd'hui : chacune peut être un achat sans N°. `null` (pas su) ⇒ `null`.
export function ventesAutresLibres(vendus) {
  if (!vendus || !Array.isArray(vendus.lignes)) return null;
  const out = [];
  const tsOk = (t) => (Number.isFinite(t) && t > 0 ? t : Infinity);
  for (const l of vendus.lignes) if (l && (l.plateforme !== 'Vinted' || l.importee)) out.push(tsOk(l.ts));
  for (const l of arr(vendus.nonComptees)) if (l && (l.plateforme !== 'Vinted' || l.importee)) out.push(tsOk(l.ts));
  for (let i = 0; i < Math.max(0, Number(vendus.sansDate) || 0); i++) out.push(Infinity);
  return out;
}
