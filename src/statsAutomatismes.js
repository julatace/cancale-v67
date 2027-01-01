// ═══════════════════════════════════════════════════════════════════════════
// MES AUTOMATISMES — CE QUE FONT SES AUTOMATISMES, PAR COMPTE (22 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « des statistiques pour chaque utilisateur sur ce que font ses automatismes : le taux de republication, les
// messages aux favoris, etc. ». Un groupe de « Mes chiffres » (src/natif/ecrans/StatsVendeur.jsx), sur 7, 30 ou 90 jours.
//
// Module PUR (aucune lecture, aucune écriture). Il reçoit ce que leurs propriétaires ont écrit et n'ajoute que le LIEN
// et le COMPTE :
//   · les ventes : les articles du relevé de Ventes (`articlesVendus`, src/statsVendeur.js) — finalisées, comptes hors
//     totaux déjà retirés, montant `null` quand il n'est pas lu ;
//   · les gestes de l'extension : le journal `journal_vrm_{uid}_{nav}` (Vinted) et `journal_vc_{compte}_{nav}` (Vestiaire),
//     30 jours gardés par l'extension (JOURNAL_JOURS) — republiée (a → b), offre acceptée / refusée, contre-offre (x = la
//     transaction, auto = le moteur l'a fait) ;
//   · les republications de VRM : `vrm_repub_journal` (src/historiqueRepub.js `entreesDe` : nouvelle → { anc, at, fav, vues },
//     les compteurs de l'ancienne LUS au lancement) ;
//   · les messages aux favoris : `favoris_reponses_{uid}_{nav}` (60 jours gardés), attribués par LA règle
//     `ventesApresFavoris` (src/statsVendeur.js → `fvEnvoiDeVente`, src/favorisVentes.js) ;
//   · les baisses par règle : les commandes `cmd_prix_*` déposées par la règle (`source` = 'regle'), état « fait » ;
//   · l'IA (point d'entrée : branche `ia-reponses`) : `vrm_ra_{uid}` — réponses parties (`fait`), passées au vendeur
//     (`a_julien`), chacune avec SA conversation, SA transaction et SON annonce.
//
// ⚠️ LE LIEN GESTE → VENTE SE FAIT PAR IDENTITÉ SEULEMENT (CLAUDE.md §5) : l'identifiant de la NOUVELLE annonce (et la
//    chaîne des republications suivantes, d'identifiant en identifiant), la transaction (offres, IA), l'annonce et
//    l'acheteur (favoris, la règle existante). Jamais un titre, une marque, une taille, un prix.
// ⚠️ « PAS SU » N'EST PAS 0 : une source pas lue ⇒ `null` (l'écran dit « — » et la raison) ; une période plus longue que
//    ce que la source garde ⇒ `partiel` et `depuis` (l'écran dit « sur les 30 derniers jours »). Un taux, une médiane :
//    MIN_CAS cas au moins, toujours avec leur base (`k` sur `n`).
// ⚠️ CHAQUE NOMBRE EST LA LONGUEUR DE SA LISTE (`{ n, liste }`) : ce que l'écran ouvre au toucher est exactement ce qu'il
//    compte (scripts/audit-stats-automatismes.cjs le vérifie).
// ⚠️ LES COMPTES EXCLUS NE COMPTENT PAS : `ecarte(site, compte)` (le même prédicat que les totaux de Statistiques).
// ═══════════════════════════════════════════════════════════════════════════
import { ventesApresFavoris, MIN_CAS } from './statsVendeur.js';
import { venteParOffre } from './statsOffres.js';

const J = 86400000;
export const PERIODES_AUTO = [7, 30, 90];
// Ce que chaque source GARDE (mesuré dans l'extension) : au-delà, la période est partielle et le dit.
export const GARDE_JOURS = { journal: 30, favoris: 60 };
export const FENETRE_BAISSE_J = 7;
export const CHAINE_MAX = 20;
export const SORTES_OFFRE = ['offre_acceptee', 'contre_offre', 'offre_refusee'];

const idOk = (v) => (v != null && /^\d{1,20}$/.test(String(v)) ? String(v) : '');
const nb = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const mediane = (xs) => {
  if (!xs.length) return null;
  const s = xs.slice().sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
const un = (x) => Math.round(x * 10) / 10;
const taux = (k, n) => (n >= MIN_CAS ? Math.round((k / n) * 1000) / 10 : null);
const metrique = (liste) => ({ n: liste.length, liste });
export const cleCompteAuto = (site, compte) => `${site}|${compte || ''}`;

// ── LA PÉRIODE ──────────────────────────────────────────────────────────────
export function bornesAuto(jours, maintenant = Date.now()) {
  const j = PERIODES_AUTO.includes(Number(jours)) ? Number(jours) : 30;
  return { jours: j, de: maintenant - j * J, a: maintenant };
}
// Ce qu'une source garde, appliqué à la période : `depuis` (le début réellement couvert) et `partiel`.
function couverture(b, gardeJ) {
  if (!gardeJ || b.jours <= gardeJ) return { depuis: b.de, partiel: false };
  return { depuis: b.a - gardeJ * J, partiel: true };
}

// ── LES SOURCES, NORMALISÉES (lignes → gestes) ─────────────────────────────
// Les lignes du journal (`{ id, e }`) → [{ site, compte, s, t, a, b, x, p, vers, auto }], une fois chacune (deux Chrome
// publient chacun leur ligne : la même entrée n'est comptée qu'une fois). Le compte vient de l'IDENTIFIANT de la ligne,
// jamais du contenu.
export function gestesDesJournaux(rows) {
  if (!Array.isArray(rows)) return null;
  const out = [], vus = new Set();
  for (const r of rows) {
    const id = String((r && r.id) || '');
    const mv = /^journal_vrm_(\d{1,20})_[A-Za-z0-9-]{1,64}$/.exec(id);
    const mc = mv ? null : /^journal_vc_([\w-]{1,40})_[A-Za-z0-9-]{1,64}$/.exec(id);
    if ((!mv && !mc) || !Array.isArray(r.e)) continue;
    const site = mv ? 'Vinted' : 'Vestiaire', compte = mv ? mv[1] : mc[1];
    for (const e of r.e) {
      const t = nb(e && e.t);
      if (!e || t == null || typeof e.s !== 'string') continue;
      const k = [site, compte, e.s, t, e.a, e.b, e.x].join(':');
      if (vus.has(k)) continue; vus.add(k);
      out.push({ site, compte, s: e.s, t, a: idOk(e.a), b: idOk(e.b), x: idOk(e.x), p: nb(e.p), vers: nb(e.vers), auto: e.auto === true || (typeof e.auto === 'string' && !!e.auto) });   // (29 déc.) une clé d'automatisme (extension 5.822.0) est un geste fait seul
    }
  }
  return out;
}
// Les commandes de prix déposées PAR LA RÈGLE (`meta` projetée) → [{ compte, item, t, etat, prix, avant }].
export function baissesDesCommandes(rows) {
  if (!Array.isArray(rows)) return null;
  const out = [], vus = new Set();
  for (const r of rows) {
    if (!r || !/^cmd_prix_[a-z0-9]{8,40}$/.test(String(r.id || '')) || r.src !== 'regle') continue;
    const m = /^vinted:(\d{1,20})$/.exec(String(r.cle || ''));
    if (!m || vus.has(r.id)) continue; vus.add(r.id);
    out.push({ compte: idOk(r.uid), item: m[1], t: nb(r.fini) || nb(r.dem), etat: String(r.etat || ''), prix: nb(r.prix), avant: nb(r.avant) });
  }
  return out;
}
// Les lignes de l'IA (`vrm_ra_{uid}`, `j`) → [{ compte, id, at, etat, tx, item }] ; le TEXTE n'est jamais gardé ici.
export function reponsesIA(rows) {
  if (!Array.isArray(rows)) return null;
  const out = [];
  for (const r of rows) {
    const m = /^vrm_ra_(\d{1,20})$/.exec(String((r && r.id) || ''));
    if (!m || !Array.isArray(r.j)) continue;
    for (const e of r.j) {
      if (!e || typeof e !== 'object') continue;
      out.push({ compte: m[1], id: String(e.id || ''), at: nb(e.at), etat: String(e.etat || ''), tx: idOk(e.tx), item: idOk(e.item) });
    }
  }
  return out;
}

// ── LE CALCUL ───────────────────────────────────────────────────────────────
// d = {
//   arts      : les articles vendus (`articlesVendus`) | null | undefined,
//   gestes    : `gestesDesJournaux` | null | undefined,
//   repub     : `entreesDe(vrm_repub_journal)` | null | undefined,
//   items     : { [id annonce]: { uid, favourites, views, title } } (le dressing lu) | null,
//   envois    : les messages aux favoris partis (`envoisDesLignes`) | null | undefined,
//   baisses   : `baissesDesCommandes` | null | undefined,
//   ia        : `reponsesIA` | null | undefined,
//   txn       : { [tx]: transaction projetée (forme `venteParOffre`) } | null,
//   ecarte    : (site, compte) → true si le compte est hors totaux,
//   compte    : '' (tous) | `cleCompteAuto(site, compte)`,
//   maintenant,
// }
// Chaque section : `undefined` (en lecture) · `null` (pas su) · la valeur. Rien n'est inventé.
export function statsAutomatismes(d, periode) {
  const maintenant = Number.isFinite(d && d.maintenant) ? d.maintenant : Date.now();
  const b = bornesAuto(periode, maintenant);
  const ecarte = typeof (d && d.ecarte) === 'function' ? d.ecarte : () => false;
  const filtre = String((d && d.compte) || '');
  const items = (d && d.items) || null;
  const arts = d ? d.arts : undefined;
  const dans = (t, de = b.de) => t != null && t >= de && t < b.a;
  // Garder un geste : son compte n'est pas exclu ; avec un compte choisi, c'est le sien (un compte pas su n'y est pas).
  const garde = (site, compte) => !(compte && ecarte(site, compte)) && (!filtre || cleCompteAuto(site, compte) === filtre);
  const sansSource = (x) => (x === undefined ? undefined : null);
  const artsOk = Array.isArray(arts);

  // Les ventes par IDENTITÉ : l'annonce (Vinted), la transaction (par site).
  const venteParItem = new Map(), venteParTx = new Map();
  if (artsOk) for (const a of arts) {
    if (a.plateforme === 'Vinted' && a.item) { const l = venteParItem.get(a.item) || []; l.push(a); venteParItem.set(a.item, l); }
    if (a.id) venteParTx.set(a.plateforme + ':' + a.id, a);
  }
  const venteApres = (item, t) => { const l = venteParItem.get(String(item)) || []; let v = null; for (const a of l) if (a.ts >= t && (!v || a.ts < v.ts)) v = a; return v; };

  // Par compte (avant le filtre de compte, après les exclusions) : combien de gestes de chaque sorte.
  const parCompte = new Map();
  const compter = (site, compte, quoi) => {
    if (compte && ecarte(site, compte)) return;
    const k = cleCompteAuto(site, compte);
    const o = parCompte.get(k) || { cle: k, site, compte: compte || '', repub: 0, messages: 0, offres: 0, baisses: 0, ia: 0 };
    o[quoi] += 1; parCompte.set(k, o);
  };

  // ── Republication ──
  let repub;
  const gestes = d ? d.gestes : undefined;
  const repubJ = d ? d.repub : undefined;
  if (!artsOk) repub = sansSource(arts);
  else if (gestes === undefined || repubJ === undefined) repub = undefined;   // une des deux encore en lecture : rien d'affiché à moitié
  else if (gestes == null && repubJ == null) repub = null;
  else {
    const ev = new Map();   // nouvelle annonce → { item, ancien, t, compte, favAvant, vuesAvant }
    for (const g of (Array.isArray(gestes) ? gestes : [])) {
      if (g.site !== 'Vinted' || g.s !== 'republiee' || !g.a || !g.b) continue;
      if (!ev.has(g.b)) ev.set(g.b, { item: g.b, ancien: g.a, t: g.t, compte: g.compte, favAvant: null, vuesAvant: null });
    }
    for (const [nid, e] of Object.entries(repubJ && typeof repubJ === 'object' ? repubJ : {})) {
      if (!idOk(nid) || !e || !idOk(e.anc) || !Number.isFinite(e.at)) continue;
      const x = ev.get(nid);
      const cpt = (items && items[nid] && idOk(items[nid].uid)) || (items && items[e.anc] && idOk(items[e.anc].uid)) || '';
      if (x) { x.favAvant = e.fav == null ? null : e.fav; x.vuesAvant = e.vues == null ? null : e.vues; if (!x.compte) x.compte = cpt; }
      else ev.set(nid, { item: nid, ancien: String(e.anc), t: e.at, compte: cpt, favAvant: e.fav == null ? null : e.fav, vuesAvant: e.vues == null ? null : e.vues });
    }
    // La chaîne : une annonce republiée à son tour (ancien → nouvelle), d'identifiant en identifiant.
    const suivante = new Map();
    for (const e of ev.values()) { const s = suivante.get(e.ancien); if (!s || e.t < s.t) suivante.set(e.ancien, e); }
    const bout = (item, t) => {
      let id = item, v = venteApres(id, t), n = 0; const vus = new Set([id]);
      while (!v && suivante.has(id) && n < CHAINE_MAX) { const s = suivante.get(id); if (vus.has(s.item) || s.t < t) break; id = s.item; vus.add(id); v = venteApres(id, t); n += 1; }
      return { dernier: id, vente: v };
    };
    // Le journal de l'extension garde 30 jours ; pas lu du tout ⇒ les republications qu'il est seul à connaître manquent.
    const cv = Array.isArray(gestes) ? couverture(b, GARDE_JOURS.journal) : { depuis: b.de, partiel: true };
    const lignes = [];
    for (const e of ev.values()) {
      if (!dans(e.t)) continue;
      compter('Vinted', e.compte, 'repub');
      if (!garde('Vinted', e.compte)) continue;
      const { dernier, vente } = bout(e.item, e.t);
      const it = items ? items[dernier] : null;
      // (28 déc., lot attribution) « Republiée » = la NOUVELLE annonce RELUE en ligne après le geste (lue dans un dressing :
      // `items[nouvelle]`, ou vendue — une vente prouvée l'a vue en ligne). Acceptée par Vinted mais pas encore relue ⇒
      // pas comptée, nommée à part (`aRelire`) ; annonces pas lues du tout ⇒ toutes « à relire » (jamais supposées en ligne).
      const vue = !!vente || !!(items && items[e.item]);
      lignes.push({ k: 'r:' + e.item, site: 'Vinted', compte: e.compte, t: e.t, item: e.item, ancien: e.ancien, vente, vue,
        jours: vente ? un((vente.ts - e.t) / J) : null,
        favAvant: e.favAvant, vuesAvant: e.vuesAvant,
        favApres: it && nb(it.favourites) != null ? nb(it.favourites) : null, vuesApres: it && nb(it.views) != null ? nb(it.views) : null });
    }
    lignes.sort((x, y) => y.t - x.t);
    const aRelire = lignes.filter((l) => !l.vue).length;
    lignes.splice(0, lignes.length, ...lignes.filter((l) => l.vue));
    const vendues = lignes.filter((l) => l.vente);
    const jj = vendues.map((l) => l.jours);
    const paires = (av, ap) => lignes.filter((l) => l[av] != null && l[ap] != null);
    const pf = paires('favAvant', 'favApres'), pv = paires('vuesAvant', 'vuesApres');
    repub = {
      republiees: metrique(lignes), aRelire, vendues: metrique(vendues), taux: taux(vendues.length, lignes.length),
      delaiMedian: jj.length >= MIN_CAS ? un(mediane(jj)) : null, kDelai: jj.length,
      favoris: { k: pf.length, n: lignes.length, avant: pf.length >= MIN_CAS ? mediane(pf.map((l) => l.favAvant)) : null, apres: pf.length >= MIN_CAS ? mediane(pf.map((l) => l.favApres)) : null, liste: pf },
      vues: { k: pv.length, n: lignes.length, avant: pv.length >= MIN_CAS ? mediane(pv.map((l) => l.vuesAvant)) : null, apres: pv.length >= MIN_CAS ? mediane(pv.map((l) => l.vuesApres)) : null, liste: pv },
      ...cv, journalLu: Array.isArray(gestes), repubLu: !!repubJ,
    };
  }

  // ── Messages aux favoris (Vinted : Leboncoin ne dit pas qui ; Vestiaire n'a pas encore de journal d'envois) ──
  let favoris;
  const envois = d ? d.envois : undefined;
  if (!artsOk || !Array.isArray(envois)) favoris = !artsOk ? sansSource(arts) : sansSource(envois);
  else {
    const cv = couverture(b, GARDE_JOURS.favoris);
    const E = [];
    for (const e of envois) {
      const t = nb(e && e.t);
      if (t == null || !dans(t)) continue;
      compter('Vinted', idOk(e.compte), 'messages');
      if (garde('Vinted', idOk(e.compte))) E.push(e);
    }
    // LA règle des ventes après un message (fvEnvoiDeVente : même annonce, même acheteur LU des deux côtés, l'envoi le plus
    // récent ≤ 14 j avant) ; acheteur pas lu d'un côté ⇒ `aVerifier` (le nombre devient « au moins »).
    const AF = ventesApresFavoris({ envois: E, arts, de: b.de, a: b.a });
    const ligneEnvoi = (e) => ({ k: 'f:' + e.compte + ':' + e.t + ':' + (e.i || ''), site: 'Vinted', compte: idOk(e.compte), t: Number(e.t), item: idOk(e.i), vente: null });
    const ventes = AF.ventes.map((v) => ({ k: 'fv:' + v.a.id, site: 'Vinted', compte: idOk(v.envoi.compte), t: Number(v.envoi.t), item: v.a.item, vente: v.a, jours: v.jours, verifie: v.verifie }));
    favoris = {
      envoyes: metrique(E.map(ligneEnvoi).sort((x, y) => y.t - x.t)),
      offres: metrique(E.filter((e) => e.o === 1 || e.o === true).map(ligneEnvoi)),
      offresAcceptees: metrique(E.filter((e) => e.oa === 1 || e.oa === true).map(ligneEnvoi)),
      ventes: metrique(ventes), taux: AF.taux, verifies: AF.verifies, aVerifier: AF.aVerifier, auMoins: AF.auMoins,
      argent: AF.ca, argentK: ventes.filter((v) => v.vente.eur != null).length, argentPartiel: AF.caPartiel,
      ...cv,
    };
  }

  // ── Offres automatiques et négociation (le moteur des offres : `auto` posé par l'extension) ──
  let offres;
  if (!artsOk || !Array.isArray(gestes)) offres = !artsOk ? sansSource(arts) : sansSource(gestes);
  else {
    const cv = couverture(b, GARDE_JOURS.journal);
    const G = [];
    for (const g of gestes) {
      if (!g.auto || !SORTES_OFFRE.includes(g.s) || !dans(g.t)) continue;
      compter(g.site, g.compte, 'offres');
      if (garde(g.site, g.compte)) G.push(g);
    }
    const ligne = (g) => {
      const v = g.x ? venteParTx.get(g.site + ':' + g.x) : null;
      return { k: 'o:' + g.site + ':' + g.compte + ':' + g.s + ':' + g.t + ':' + g.x, site: g.site, compte: g.compte, t: g.t, item: g.a, tx: g.x, vente: v && v.ts >= g.t ? v : null, p: g.p, vers: g.vers };
    };
    const acceptees = G.filter((g) => g.s === 'offre_acceptee').map(ligne);
    const contres = G.filter((g) => g.s === 'contre_offre').map(ligne);
    // Une vente conclue : UNE transaction touchée par le moteur (acceptée ou contrée), vendue après le geste — une fois.
    const parTx = new Map();
    for (const l of acceptees.concat(contres)) if (l.vente && l.tx && !parTx.has(l.site + ':' + l.tx)) parTx.set(l.site + ':' + l.tx, l);
    const ventes = [...parTx.values()].sort((x, y) => y.vente.ts - x.vente.ts);
    // Le prix obtenu contre le prix affiché : LA transaction lue (`venteParOffre`, la même que Statistiques › Offres).
    const prix = [];
    for (const l of ventes) {
      if (l.site !== 'Vinted' || !d.txn) continue;
      const t = d.txn[l.tx]; const o = venteParOffre(t);
      if (o.etat !== 'offre' && o.etat !== 'sans') continue;
      const ip = nb(t && (typeof t.ip === 'object' && t.ip ? t.ip.amount : t.ip));
      if (!(ip > 0)) continue;
      prix.push({ affiche: ip, obtenu: Math.round((ip - (o.remise || 0)) * 100) / 100 });
    }
    const pct = prix.length >= MIN_CAS ? un((prix.reduce((s, x) => s + x.obtenu, 0) / prix.reduce((s, x) => s + x.affiche, 0)) * 100) : null;
    offres = { acceptees: metrique(acceptees.sort((x, y) => y.t - x.t)), contres: metrique(contres.sort((x, y) => y.t - x.t)), ventes: metrique(ventes),
      taux: taux(ventes.length, new Set(acceptees.concat(contres).filter((l) => l.tx).map((l) => l.site + ':' + l.tx)).size),
      txTouchees: new Set(acceptees.concat(contres).filter((l) => l.tx).map((l) => l.site + ':' + l.tx)).size,
      prixPct: pct, kPrix: prix.length, txnLu: !!d.txn, ...cv };
  }

  // ── Baisses de prix par règle ──
  let baisses;
  const B = d ? d.baisses : undefined;
  if (!artsOk || !Array.isArray(B)) baisses = !artsOk ? sansSource(arts) : sansSource(B);
  else {
    const faites = [];
    for (const x of B) {
      if (x.etat !== 'fait' || !dans(x.t)) continue;
      compter('Vinted', x.compte, 'baisses');
      if (!garde('Vinted', x.compte)) continue;
      const v = venteApres(x.item, x.t);
      faites.push({ k: 'b:' + x.item + ':' + x.t, site: 'Vinted', compte: x.compte, t: x.t, item: x.item, prix: x.prix, avant: x.avant,
        vente: v && v.ts - x.t <= FENETRE_BAISSE_J * J ? v : null, recul: maintenant - x.t >= FENETRE_BAISSE_J * J });
    }
    faites.sort((x, y) => y.t - x.t);
    const recul = faites.filter((l) => l.recul);
    const vendues = faites.filter((l) => l.vente);
    const vendRecul = recul.filter((l) => l.vente);
    baisses = { faites: metrique(faites), vendues: metrique(vendues), recul: recul.length, vendRecul: vendRecul.length, taux: taux(vendRecul.length, recul.length), depuis: b.de, partiel: false };
  }

  // ── L'IA (point d'entrée : `vrm_ra_{uid}`, branche ia-reponses) ──
  let ia;
  const IA = d ? d.ia : undefined;
  if (!artsOk || !Array.isArray(IA)) ia = !artsOk ? sansSource(arts) : sansSource(IA);
  else if (!IA.length) ia = { absente: true };
  else {
    const R = [], AJ = [];
    for (const e of IA) {
      if (!dans(e.at)) continue;
      // (23 déc., intégration) le train ext 14 note « au_vendeur » (VRM sert d'autres vendeurs) ; l'ancien journal garde « a_julien ».
      if (e.etat !== 'fait' && e.etat !== 'a_julien' && e.etat !== 'au_vendeur') continue;
      compter('Vinted', e.compte, 'ia');
      if (!garde('Vinted', e.compte)) continue;
      const v = e.tx ? venteParTx.get('Vinted:' + e.tx) : null;
      const l = { k: 'ia:' + e.compte + ':' + e.id, site: 'Vinted', compte: e.compte, t: e.at, item: e.item, tx: e.tx, vente: v && v.ts >= e.at ? v : null };
      (e.etat === 'fait' ? R : AJ).push(l);
    }
    const parTx = new Map();
    for (const l of R) if (l.vente && !parTx.has(l.tx)) parTx.set(l.tx, l);
    const ventes = [...parTx.values()];
    const convs = new Set(R.filter((l) => l.tx).map((l) => l.tx)).size;
    ia = { absente: false, reponses: metrique(R.sort((x, y) => y.t - x.t)), aJulien: metrique(AJ.sort((x, y) => y.t - x.t)), ventes: metrique(ventes), taux: taux(ventes.length, convs), convs };
  }

  const comptes = [...parCompte.values()].map((o) => ({ ...o, total: o.repub + o.messages + o.offres + o.baisses + o.ia }))
    .sort((x, y) => y.total - x.total || (x.cle < y.cle ? -1 : 1));
  return { ...b, compte: filtre, repub, favoris, offres, baisses, ia, comptes };
}
