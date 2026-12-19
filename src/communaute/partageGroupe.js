// ════════════════════════════════════════════════════════════════════════════
//  LE PARTAGE AVEC LE PROPRIÉTAIRE DU GROUPE (19 déc. 2026, brouillon 070)
//  Julien : « Quand la personne rejoint le groupe, VRM lui dit : "Monsieur X est le
//  propriétaire du groupe. Est-ce que tu autorises VRM à partager tes ventes et tes
//  achats avec cette personne ?" » ; « il peut cacher certaines marques, certaines
//  informations » ; « voir l'évolution, ses statistiques ».
//
//  Module PUR (sauf `publierPartageGroupe` / `ecouterPartageGroupe` / `noterReleveProgression`,
//  qui lisent localStorage et appellent la route). Exécuté par scripts/audit-groupe-partage.cjs,
//  importé par la route (api/_lib/groupe-partage.js) : LA MÊME projection et LA MÊME progression
//  des deux côtés.
//  Aucune règle de chiffre ici : la progression est celle de « Mes chiffres »
//  (src/statsVendeur.js : `articleVendu`, `bornesSv`, `resume`, `ecart`).
//  Trois états : `undefined` en lecture · `null` pas su (« — ») · la valeur.
// ════════════════════════════════════════════════════════════════════════════
import { articleVendu, bornesSv, resume, ecart } from '../statsVendeur.js';

export const VERSION_TEXTE = '2026-12-19';   // = vrm_gp_version() du brouillon 070
export const CHAMPS = ['prix_vente', 'prix_achat', 'site', 'article'];
export const PORTEES = ['liste', 'totaux'];
export const DEFAUT = Object.freeze({ portee: 'liste', marques: [], champs: [] });
export const PAS = ['semaine', 'mois'];
// Ce qui est partagé (dit AVANT le choix) et ce qui ne l'est JAMAIS : les clés de traduction.
export const PARTAGE_OUI = ['article', 'prix', 'date', 'site', 'statut'];
export const PARTAGE_JAMAIS = ['identites', 'messages', 'adresses', 'suivi', 'codes', 'banque', 'emails'];
// Les seules clés d'une ligne qui peuvent sortir vers le propriétaire.
export const CLES_VENTE = ['t', 's', 'a', 'm', 'p', 'c'];
export const CLES_ACHAT = ['t', 's', 'a', 'm', 'p'];

const fini = (v) => v != null && v !== '' && Number.isFinite(Number(v));
const prix = (v) => (fini(v) && Number(v) >= 0 && Number(v) <= 1e6 ? Math.round(Number(v) * 100) / 100 : null);
const texte = (s, n) => String(s == null ? '' : s).replace(/[<>]/g, '').trim().slice(0, n);
export const normMarque = (s) => String(s || '').trim().toLowerCase();
export const MARQUE_RE = /^[\p{L}\p{N} &'.+-]{1,40}$/u;

// ── CE QUE L'APP DU MEMBRE PUBLIE ────────────────────────────────────────────
// Les ventes : les lignes de Statistiques (`lignesReleve` : { plateforme, ts, eur, achat, titre, marque, marqueLue,
// enLigne }). Rien d'autre ne part : ni acheteur, ni pays, ni compte, ni N°, ni transaction.
export function ventesAPublier(lignes, max = 2000) {
  if (!Array.isArray(lignes)) return null;
  const out = [];
  for (const x of lignes) {
    if (!x || !fini(x.ts) || !(Number(x.ts) > 0)) continue;
    const l = { t: Math.round(Number(x.ts)), s: texte(x.plateforme, 20), a: texte(x.titre, 120), m: texte(x.marqueLue || x.marque, 60) };
    const p = prix(x.eur), c = prix(x.achat);
    if (p != null) l.p = p;
    if (c != null) l.c = c;
    if (fini(x.enLigne) && Number(x.enLigne) > 0 && Number(x.enLigne) <= l.t) l.l = Math.round(Number(x.enLigne));
    out.push(l);
  }
  return out.sort((a, b) => b.t - a.t).slice(0, max);
}
// Les achats : `vrm_achats_releve` ({ l: [[ts, compte, titre, €|null]] }, l'écran Achats). Le compte ne part pas ;
// « Hors plateforme » n'a pas de site.
export function achatsAPublier(releve, max = 2000) {
  const L = releve && Array.isArray(releve.l) ? releve.l : null;
  if (!L) return null;
  const out = [];
  for (const r of L) {
    if (!Array.isArray(r) || !fini(r[0]) || !(Number(r[0]) > 0)) continue;
    const l = { t: Math.round(Number(r[0])), s: r[1] === 'Hors plateforme' ? '' : 'Vinted', a: texte(r[2], 120), m: '' };
    const p = prix(r[3]);
    if (p != null) l.p = p;
    out.push(l);
  }
  return out.sort((a, b) => b.t - a.t).slice(0, max);
}

// ── LES MASQUES (la base les applique ; ceci est la MÊME règle, pour l'aperçu du membre) ──
const echapper = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function masquee(l, marques) {
  const m = normMarque(l && l.m), a = String((l && l.a) || '').toLowerCase();
  return (marques || []).some((mq) => m === mq || new RegExp('(^|[^\\p{L}\\p{N}])' + echapper(mq) + '($|[^\\p{L}\\p{N}])', 'u').test(a));
}
export function appliquerMasques(lignes, { marques = [], champs = [] } = {}, achat = false) {
  if (!Array.isArray(lignes)) return null;
  const mq = marques.map(normMarque).filter(Boolean);
  const retirer = new Set([
    ...(!achat && champs.includes('prix_vente') ? ['p'] : []),
    ...(champs.includes('prix_achat') ? [achat ? 'p' : 'c'] : []),
    ...(champs.includes('site') ? ['s'] : []),
    ...(champs.includes('article') ? ['a'] : []),
  ]);
  return lignes.filter((l) => !masquee(l, mq)).map((l) => Object.fromEntries(Object.entries(l).filter(([k]) => !retirer.has(k))));
}

// ── LA PROGRESSION (« Ma progression », et ce que voit le propriétaire) ──────
const versArticle = (l) => articleVendu({ plateforme: l.s || '', ts: l.t, eur: l.p, achat: l.c, titre: l.a || '', marque: l.m || '', enLigne: l.l });
const entre = (L, de, a) => L.filter((x) => x.t >= de && x.t < a);
function achatsResume(L) {
  const n = L.length, lus = L.filter((x) => fini(x.p));
  const somme = Math.round(lus.reduce((s, x) => s + Number(x.p) * 100, 0)) / 100;
  return { n, depense: { valeur: n === 0 ? 0 : lus.length ? somme : null, k: lus.length, n, partiel: lus.length > 0 && lus.length < n } };
}
// Les `nb` dernières périodes (la dernière = en cours) : { de, a, ventes, ca, partiel, achats }.
function serie(V, A, pas, maintenant, nb) {
  const d = new Date(maintenant), out = [];
  const m0 = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const lundi = new Date(m0); lundi.setDate(lundi.getDate() - ((lundi.getDay() + 6) % 7));
  for (let i = nb - 1; i >= 0; i -= 1) {
    let de, a;
    if (pas === 'semaine') { const x = new Date(lundi); x.setDate(x.getDate() - 7 * i); de = x.getTime(); const y = new Date(x); y.setDate(y.getDate() + 7); a = y.getTime(); }
    else { de = new Date(d.getFullYear(), d.getMonth() - i, 1).getTime(); a = new Date(d.getFullYear(), d.getMonth() - i + 1, 1).getTime(); }
    const v = V ? entre(V, de, a) : null, ac = A ? entre(A, de, a) : null;
    const r = v ? resume(v.map(versArticle).filter(Boolean)) : null;
    out.push({ de, a, enCours: i === 0, ventes: v ? v.length : null, ca: r ? r.ca.valeur : null, partiel: r ? r.ca.partiel : false, achats: ac ? ac.length : null });
  }
  return out;
}
// ventes / achats : les lignes PUBLIÉES (déjà masquées côté propriétaire) ; null = pas su.
export function progression(ventes, achats, pas = 'mois', maintenant = Date.now()) {
  const V = Array.isArray(ventes) ? ventes.filter((l) => l && fini(l.t)) : null;
  const A = Array.isArray(achats) ? achats.filter((l) => l && fini(l.t)) : null;
  if (!V && !A) return null;
  const b = bornesSv(PAS.includes(pas) ? pas : 'mois', maintenant);
  const R = (L) => (L ? resume(L.map(versArticle).filter(Boolean)) : null);
  const cur = V ? R(entre(V, b.de, b.a)) : null, prec = V ? R(entre(V, b.prevDe, b.prevA)) : null;
  const ac = A ? achatsResume(entre(A, b.de, b.a)) : null, ap = A ? achatsResume(entre(A, b.prevDe, b.prevA)) : null;
  const nb = (x) => ({ valeur: x ? x.n : null, partiel: false });
  return {
    pas: b.type, de: b.de, a: b.a, prevDe: b.prevDe, prevA: b.prevA, enCours: b.enCours,
    ventes: cur ? { n: cur.n, ca: cur.ca, panier: cur.panier, delai: cur.delai, benefice: cur.benefice } : null,
    achats: ac,
    tendance: {
      ventes: cur && prec ? ecart(nb(cur), nb(prec)) : null,
      ca: cur && prec ? ecart(cur.ca, prec.ca) : null,
      panier: cur && prec ? ecart({ valeur: cur.panier.valeur, partiel: cur.ca.partiel }, { valeur: prec.panier.valeur, partiel: prec.ca.partiel }) : null,
      achats: ac && ap ? ecart(nb(ac), nb(ap)) : null,
      depense: ac && ap ? ecart(ac.depense, ap.depense) : null,
    },
    serie: serie(V, A, b.type, maintenant, b.type === 'semaine' ? 8 : 6),
  };
}

// ── CE QUI SORT VERS LE PROPRIÉTAIRE (la route l'applique sur ce que la base a rendu) ──
// Une seconde barrière, en liste blanche : seules les clés permises d'une ligne passent ;
// `l` (mise en ligne) sert au délai et ne sort jamais ; portée « totaux » ⇒ aucune ligne.
const garder = (L, cles) => (Array.isArray(L) ? L.filter((x) => x && typeof x === 'object').map((x) => {
  const o = {}; for (const k of cles) if (x[k] !== undefined && x[k] !== null) o[k] = x[k]; return o;
}) : null);
export function projeterMembre(m, maintenant = Date.now()) {
  if (!m || typeof m !== 'object') return null;
  const base = { id: String(m.id || ''), nom: texte(m.nom, 40) };
  if (m.partage !== true) return { ...base, partage: false };
  const champs = Array.isArray(m.champs) ? m.champs.filter((c) => CHAMPS.includes(c)) : [];
  const portee = PORTEES.includes(m.portee) ? m.portee : 'totaux';
  // La base a déjà retiré marques et champs ; on les retire encore (liste blanche), puis on calcule.
  const V = garder(m.ventes, [...CLES_VENTE, 'l']), A = garder(m.achats, CLES_ACHAT);
  const sansChamps = (L, achat) => (L ? appliquerMasques(L, { champs }, achat) : null);
  const Vm = sansChamps(V, false), Am = sansChamps(A, true);
  const out = {
    ...base, partage: true, portee, champs, marquesMasquees: Number.isInteger(m.marques_masquees) ? m.marques_masquees : 0,
    depuis: m.depuis || null, publieLe: m.publie_le || null,
    progression: { semaine: progression(Vm, Am, 'semaine', maintenant), mois: progression(Vm, Am, 'mois', maintenant) },
  };
  if (portee === 'liste') { out.ventes = garder(Vm, CLES_VENTE); out.achats = garder(Am, CLES_ACHAT); }
  return out;
}

// ── L'APP DU MEMBRE : RANGER, PUBLIER ────────────────────────────────────────
export const CLE_RELEVE_PROGRESSION = 'vrm_progression_releve';
export const CLE_PARTAGE_ACTIF = 'vrm_gp_actif';   // « j'autorise dans au moins un groupe » (rendu par la base)
export const CLE_SIGNATURE = 'vrm_gp_signature';
const lireLocal = (k) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (_) { return null; } };
const ecrireLocal = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
export const noterPartageActif = (oui) => { ecrireLocal(CLE_PARTAGE_ACTIF, oui === true); if (oui !== true) ecrireLocal(CLE_SIGNATURE, null); };
// Statistiques range les ventes de « Ma progression » (cet appareil) ; rien ne part sans un « Autoriser ».
export function noterReleveProgression(lignes, maintenant = Date.now()) {
  const l = ventesAPublier(lignes);
  if (!l) return;
  const avant = lireLocal(CLE_RELEVE_PROGRESSION);
  if (avant && JSON.stringify(avant.l) === JSON.stringify(l)) return;
  ecrireLocal(CLE_RELEVE_PROGRESSION, { v: 1, l, at: Math.round(maintenant) });
  try { window.dispatchEvent(new CustomEvent('vrm:save', { detail: { k: CLE_RELEVE_PROGRESSION } })); } catch (_) {}
}
export const mesVentes = (lire = lireLocal) => { const r = lire(CLE_RELEVE_PROGRESSION); return r && Array.isArray(r.l) ? r.l : null; };
export const mesAchats = (lire = lireLocal) => achatsAPublier(lire('vrm_achats_releve'));
// Rend 'rien' · 'inchange' · 'publie' · 'refuse' · 'pas-su'.
export async function publierPartageGroupe(headers, { force = false, lire = lireLocal, envoyer = fetch } = {}) {
  if (lire(CLE_PARTAGE_ACTIF) !== true) return 'rien';
  const ventes = mesVentes(lire), achats = mesAchats(lire);
  if (!ventes && !achats) return 'rien';
  const sig = JSON.stringify([ventes, achats]);
  if (!force && lire(CLE_SIGNATURE) === sig) return 'inchange';
  try {
    const r = await envoyer('/api/compte?mode=communaute', { method: 'POST', headers: { ...headers(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'partage-publier', ventes, achats }) });
    const j = await r.json().catch(() => null);
    if (r.ok && j && j.ok) { ecrireLocal(CLE_SIGNATURE, sig); return 'publie'; }
    if (j && j.erreur === 'rien-a-partager') { noterPartageActif(false); return 'refuse'; }
    return 'pas-su';
  } catch (_) { return 'pas-su'; }
}
const SOURCES = [CLE_RELEVE_PROGRESSION, 'vrm_achats_releve'];
export function ecouterPartageGroupe(headers) {
  if (typeof window === 'undefined') return () => {};
  let t = null;
  const plus_tard = (ms) => { clearTimeout(t); t = setTimeout(() => { if (lireLocal(CLE_PARTAGE_ACTIF) === true) publierPartageGroupe(headers); }, ms); };
  const f = (e) => { const k = e && e.detail && e.detail.k; if (SOURCES.includes(k)) plus_tard(8000); };
  window.addEventListener('vrm:save', f);
  plus_tard(20000);
  return () => { clearTimeout(t); window.removeEventListener('vrm:save', f); };
}
