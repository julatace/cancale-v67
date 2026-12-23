// ════════════════════════════════════════════════════════════════════════════
//  LES GROUPES « PRO » — LES RÈGLES PURES (1er déc. 2026)
//  Julien : « des personnes qui font des accompagnements avec plusieurs milliers
//  d'utilisateurs […] un vrai système de podium, de courbes, de vraies analyses par
//  marque, par modèle ». La base (migration 051) dit QUI voit QUOI ; ce module dit
//  COMMENT on classe, sans rien lire : il est exécuté par scripts/audit-groupes-pro.cjs.
//
//  RÈGLES (§5 de CLAUDE.md) :
//   · « pas su » n'est jamais 0 : une ligne sans chiffre publié pour la période,
//     publiée AVANT le début de la période, ou dont la moitié « ventes » n'est pas
//     connue ⇒ valeur null, hors du classement, en bas, avec SA raison ;
//   · un total partiel se dit partiel : une publication plus vieille que 24 h et
//     antérieure à la fin de la période ⇒ « au moins » (`partiel`) ;
//   · le bénéfice ne porte que sur les ventes au prix d'achat CONNU, et dit sa
//     couverture (« sur 8 ventes de 12 ») ; aucun prix d'achat connu ⇒ null ;
//   · la vitesse = le délai médian mise en ligne → vente, à partir de 3 ventes
//     datées (sinon null, « moins de 3 ventes datées ») ; plus court = mieux ;
//   · rang « de compétition » : deux ex aequo partagent le rang (1, 1, 3).
//  Ce que l'app du membre PUBLIE (perf, analyses) est construit ici aussi, depuis
//  ses publications à lui (`vrm_benefice_jours`, `vrm_groupe_releve`) — aucune règle
//  de calcul refaite : le bénéfice est celui de Ventes (BENEF_CHAMPS), le modèle
//  celui de Statistiques (`modeleSur`, une statistique, jamais une identité).
// ════════════════════════════════════════════════════════════════════════════
import { semaineIso, lundiDe, dernieresPeriodes } from './accompagnement.js';
import { cleMarque } from '../ceQuiRapporte.js';

export const METRIQUES = ['ventes', 'ca', 'benefice', 'vitesse'];
export const PERIODES = ['semaine', 'mois', 'annee'];
export const VITESSE_MIN = 3;          // ventes datées pour classer la vitesse
export const FRAIS_H = 24 * 3600000;   // une publication de moins de 24 h est « à jour »
const J = 86400000;

const deux = (n) => String(n).padStart(2, '0');
export const cleJour = (t) => { const d = new Date(t); return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`; };

// ── LES PÉRIODES ─────────────────────────────────────────────────────────────
// La clé de la période en cours et ses bornes (ms, heure locale).
export function periodeDe(type, maintenant = Date.now()) {
  const d = new Date(maintenant);
  if (type === 'annee') {
    const an = d.getFullYear();
    return { type, cle: String(an), debut: new Date(an, 0, 1).getTime(), fin: new Date(an + 1, 0, 1).getTime() };
  }
  if (type === 'mois') {
    return { type, cle: `${d.getFullYear()}-${deux(d.getMonth() + 1)}`, debut: new Date(d.getFullYear(), d.getMonth(), 1).getTime(), fin: new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime() };
  }
  const cle = semaineIso(cleJour(maintenant));
  const l = lundiDe(cle);
  const debut = new Date(l.getUTCFullYear(), l.getUTCMonth(), l.getUTCDate()).getTime();
  return { type: 'semaine', cle, debut, fin: debut + 7 * J };
}
// Les clés de la courbe d'une période : 12 semaines pour semaine et mois, 12 mois pour l'année.
export function clesCourbe(type, maintenant = Date.now()) {
  return type === 'annee' ? dernieresPeriodes('mois', 12, maintenant) : dernieresPeriodes('semaine', 12, maintenant);
}

// L'état d'une publication pour une période : 'pas-su' (rien, ou publiée avant le
// début), 'partiel' (publiée avant la fin, il y a plus de 24 h), 'ok'.
export function etatPublication(at, P, maintenant = Date.now()) {
  const t = Number(at);
  if (at == null || !Number.isFinite(t) || t <= 0) return 'pas-su';
  if (t < P.debut) return 'pas-su';
  if (t < P.fin && maintenant - t > FRAIS_H) return 'partiel';
  return 'ok';
}

// ── LA VALEUR D'UNE LIGNE POUR UNE MÉTRIQUE ──────────────────────────────────
// `l` = une ligne de `vrm_accomp_pro_classement` : { ventes, ca (centimes), at,
// perf: [nCout, caCouvertC, coutC, nDelai, delai10] | null, perf_at }.
// Rend { valeur, partiel, raison, couverture? } — valeur null ⇒ raison dite.
export function valeurDe(l, metrique, P, maintenant = Date.now()) {
  if (!l) return { valeur: null, partiel: false, raison: 'pas-su' };
  if (metrique === 'ventes' || metrique === 'ca') {
    const e = etatPublication(l.at, P, maintenant);
    if (l.ventes == null || e === 'pas-su') return { valeur: null, partiel: false, raison: 'pas-su' };
    return { valeur: metrique === 'ventes' ? Number(l.ventes) : Number(l.ca) / 100, partiel: e === 'partiel', raison: '' };
  }
  const e = etatPublication(l.perf_at, P, maintenant);
  const p = Array.isArray(l.perf) && l.perf.length === 5 ? l.perf.map(Number) : null;
  if (!p || e === 'pas-su') return { valeur: null, partiel: false, raison: 'pas-su' };
  if (metrique === 'benefice') {
    if (!(p[0] > 0)) return { valeur: null, partiel: false, raison: 'cout' };
    const n = l.ventes == null ? null : Number(l.ventes);
    return { valeur: (p[1] - p[2]) / 100, partiel: e === 'partiel', raison: '', couverture: { connues: p[0], sur: n != null && n >= p[0] ? n : null } };
  }
  if (metrique === 'vitesse') {
    if (!(p[3] >= VITESSE_MIN)) return { valeur: null, partiel: false, raison: 'peu' };
    return { valeur: p[4] / 10, partiel: e === 'partiel', raison: '', couverture: { connues: p[3] } };
  }
  return { valeur: null, partiel: false, raison: 'pas-su' };
}

// ── LE CLASSEMENT ────────────────────────────────────────────────────────────
// Rend { classes: [{ …ligne, valeur, partiel, rang, couverture }], horsClasse: [{ …, raison }] }.
// Tri : la valeur (décroissante ; croissante pour la vitesse), puis le nom — stable,
// indépendant de l'ordre d'arrivée. Rang de compétition (ex aequo ⇒ même rang).
export function classer(lignes, metrique = 'ventes', P, maintenant = Date.now()) {
  if (!Array.isArray(lignes)) return null;
  const m = METRIQUES.includes(metrique) ? metrique : 'ventes';
  const asc = m === 'vitesse';
  const nomCmp = (a, b) => String(a.nom || '').localeCompare(String(b.nom || ''), 'fr', { sensitivity: 'base' }) || String(a.id).localeCompare(String(b.id));
  const toutes = lignes.map((l) => ({ ...l, ...valeurDe(l, m, P, maintenant) }));
  const classes = toutes.filter((x) => x.valeur != null && Number.isFinite(x.valeur))
    .sort((a, b) => (asc ? a.valeur - b.valeur : b.valeur - a.valeur) || nomCmp(a, b));
  let rang = 0;
  classes.forEach((x, i) => { if (i === 0 || x.valeur !== classes[i - 1].valeur) rang = i + 1; x.rang = rang; });
  const horsClasse = toutes.filter((x) => !(x.valeur != null && Number.isFinite(x.valeur))).sort(nomCmp).map((x) => ({ ...x, rang: null }));
  return { metrique: m, classes, horsClasse };
}
// Le podium : les rangs 1 à 3 (au plus 3 marches ; des ex aequo partagent une marche).
export function podium(C) {
  if (!C || !C.classes.length) return [];
  return C.classes.filter((x) => x.rang <= 3).slice(0, 3);
}

// ── LES COURBES ──────────────────────────────────────────────────────────────
// `series` = celles de `vrm_accomp_pro_courbes` ({ id, nom, at, points: [[n, caC] | null] }),
// rendues en { id, nom, points: [{ cle, v | null }] } pour 'ventes' ou 'ca'. Un point
// d'une période qui commence APRÈS la publication ⇒ null (pas su), jamais 0.
export function pointsCourbe(serie, cles, metrique = 'ventes', bornes = null) {
  if (!serie || !Array.isArray(serie.points)) return null;
  return cles.map((cle, i) => {
    const p = serie.points[i];
    const debut = bornes ? bornes(cle) : null;
    if (!Array.isArray(p) || (debut != null && !(Number(serie.at) >= debut))) return { cle, v: null };
    return { cle, v: metrique === 'ca' ? Number(p[1]) / 100 : Number(p[0]) };
  });
}
// Le début (ms) d'une clé de période (« 2026-W48 », « 2026-11 », « 2026 »).
export function debutCle(cle) {
  const s = String(cle || '');
  let m = /^(\d{4})-W(\d{2})$/.exec(s);
  if (m) { const l = lundiDe(s); return new Date(l.getUTCFullYear(), l.getUTCMonth(), l.getUTCDate()).getTime(); }
  m = /^(\d{4})-(\d{2})$/.exec(s);
  if (m) return new Date(+m[1], +m[2] - 1, 1).getTime();
  m = /^(\d{4})$/.exec(s);
  return m ? new Date(+m[1], 0, 1).getTime() : null;
}

// ── CE QUE L'APP DU MEMBRE PUBLIE (perf, analyses) ───────────────────────────
// Le relevé du groupe (`vrm_groupe_releve`, cet appareil, écrit par Statistiques) :
// { v: 1, l: [[ts, delai10 | null, marqueCle, marqueNom, modeleCle, modeleNom, prixC]], at }.
// Depuis les lignes de Statistiques (`lignesReleve` : { ts, eur, marqueLue, modele, enLigne }).
const propre = (s, n = 80) => String(s == null ? '' : s).replace(/[<>]/g, '').trim().slice(0, n);
export function releveGroupe(lignes, maintenant = Date.now()) {
  if (!Array.isArray(lignes)) return null;
  const l = [];
  for (const x of lignes) {
    if (!x || !Number.isFinite(Number(x.ts)) || x.eur == null || !Number.isFinite(Number(x.eur)) || Number(x.eur) < 0) continue;
    const ts = Number(x.ts), e = Number(x.enLigne);
    const delai = x.enLigne != null && Number.isFinite(e) && e > 0 && ts >= e ? Math.round((ts - e) / J * 10) : null;
    const mq = propre(x.marqueLue, 60);
    const mo = x.modele && x.modele.cle ? x.modele : null;
    l.push([Math.round(ts), delai, mq ? propre(cleMarque(mq), 60) : '', mq, mo ? propre(mo.cle) : '', mo ? propre(mo.nom) : '', Math.round(Number(x.eur) * 100)]);
  }
  l.sort((a, b) => b[0] - a[0]);
  return { v: 1, l: l.slice(0, 2000), at: Math.round(maintenant) };
}

const mediane = (s) => { const t = s.slice().sort((a, b) => a - b); const n = t.length; return n ? (n % 2 ? t[(n - 1) / 2] : (t[n / 2 - 1] + t[n / 2]) / 2) : null; };
// PERF : par semaine, mois, année — [nCout, caCouvertC, coutC, nDelai, delaiMedian10].
// `benef` = `vrm_benefice_jours` ({ jours: { 'AAAA-MM-JJ': [n, ca, frais, nCout, cout, caCouvert, …] } }).
// Une moitié inconnue reste 0 DANS la case, mais la case dit son propre compte
// (nCout = 0 ⇒ « aucun prix d'achat connu », nDelai = 0 ⇒ « pas daté ») : jamais un 0 € de bénéfice inventé.
export function perfPartage({ benef = null, releve = null, maintenant = Date.now() } = {}) {
  const jours = benef && benef.jours && typeof benef.jours === 'object' ? benef.jours : null;
  const lignes = releve && Array.isArray(releve.l) ? releve.l : null;
  if (!jours && !lignes) return null;
  const semOk = new Set(dernieresPeriodes('semaine', 104, maintenant)), moisOk = new Set(dernieresPeriodes('mois', 24, maintenant));
  const anOk = new Set([0, 1, 2].map((i) => String(new Date(maintenant).getFullYear() - i)));
  const B = { semaines: {}, mois: {}, annees: {} }, D = { semaines: {}, mois: {}, annees: {} };
  const cles = (k) => [['semaines', semaineIso(k), semOk], ['mois', k.slice(0, 7), moisOk], ['annees', k.slice(0, 4), anOk]];
  for (const [k, v] of Object.entries(jours || {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !Array.isArray(v)) continue;
    const nCout = Math.max(0, Math.round(Number(v[3]) || 0)), cout = Math.max(0, Math.round(Number(v[4]) || 0)), caC = Math.max(0, Math.round(Number(v[5]) || 0));
    if (!nCout && !cout && !caC) continue;
    for (const [t, c, ok] of cles(k)) { if (!c || !ok.has(c)) continue; const a = B[t][c] || (B[t][c] = [0, 0, 0]); a[0] += nCout; a[1] += caC; a[2] += cout; }
  }
  for (const r of lignes || []) {
    if (!Array.isArray(r) || r[1] == null || !Number.isFinite(Number(r[1]))) continue;
    const k = cleJour(Number(r[0]));
    for (const [t, c, ok] of cles(k)) { if (!c || !ok.has(c)) continue; (D[t][c] || (D[t][c] = [])).push(Number(r[1])); }
  }
  const out = { v: 1, semaines: {}, mois: {}, annees: {}, at: Math.round(maintenant) };
  for (const t of ['semaines', 'mois', 'annees']) {
    for (const c of new Set([...Object.keys(B[t]), ...Object.keys(D[t])])) {
      const b = B[t][c] || [0, 0, 0], d = D[t][c] || [];
      const med = mediane(d);
      out[t][c] = [b[0], b[1], b[2], d.length, med == null ? 0 : Math.round(med)];
    }
  }
  return out;
}
// ANALYSES : les ventes des 400 derniers jours, 600 au plus — [jour, marqueCle, marqueNom, modeleCle, modeleNom, prixC, delai10 | null].
export function analysesPartage({ releve = null, maintenant = Date.now() } = {}) {
  const lignes = releve && Array.isArray(releve.l) ? releve.l : null;
  if (!lignes) return null;
  const j0 = Math.floor(maintenant / J) - 400;
  const l = lignes.filter((r) => Array.isArray(r) && Number.isFinite(Number(r[0])) && Math.floor(Number(r[0]) / J) >= j0 && Number.isFinite(Number(r[6])))
    .slice(0, 600)
    .map((r) => [Math.floor(Number(r[0]) / J), propre(r[2]), propre(r[3]), propre(r[4]), propre(r[5]), Math.max(0, Math.round(Number(r[6]))),
      r[1] == null || !Number.isFinite(Number(r[1])) ? null : Math.max(0, Math.round(Number(r[1])))]);
  return { v: 1, l, at: Math.round(maintenant) };
}

// ── LES ANALYSES : la période en jours (depuis 1970) ─────────────────────────
export const FENETRES_ANALYSES = { '30': 30, '90': 90, '365': 365 };
export function bornesAnalyses(fenetre, maintenant = Date.now()) {
  const n = FENETRES_ANALYSES[String(fenetre)] || 90;
  const fin = Math.floor(maintenant / J);
  return { debut: fin - n + 1, fin };
}

// ── PUBLIER (l'app du membre) ────────────────────────────────────────────────
export const CLE_RELEVE_GROUPE = 'vrm_groupe_releve';
export const CLE_PRO_ANALYSES = 'vrm_accomp_pro_analyses';   // « analyses » allumé quelque part (rendu par la base)
export const CLE_PRO_SIGNATURE = 'vrm_accomp_pro_signature';
const lireLocal = (k) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (_) { return null; } };
const ecrireLocal = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
export const noterAnalysesPro = (oui) => { ecrireLocal(CLE_PRO_ANALYSES, oui === true); if (oui !== true) ecrireLocal(CLE_PRO_SIGNATURE, null); };
// Statistiques range le relevé du groupe (cet appareil) et prévient : rien ne part si le membre ne partage rien.
export function noterReleveGroupe(lignes, maintenant = Date.now()) {
  const r = releveGroupe(lignes, maintenant);
  if (!r) return;
  const avant = lireLocal(CLE_RELEVE_GROUPE);
  if (avant && JSON.stringify(avant.l) === JSON.stringify(r.l)) return;
  ecrireLocal(CLE_RELEVE_GROUPE, r);
  try { window.dispatchEvent(new CustomEvent('vrm:save', { detail: { k: CLE_RELEVE_GROUPE } })); } catch (_) {}
}
// Rend 'rien' · 'inchange' · 'publie' · 'refuse' · 'pas-su'. `publie` = ce que la base dit avoir rangé.
export async function publierPro(headers, { lire = lireLocal, envoyer = fetch, publie, maintenant = Date.now() } = {}) {
  const niveau = Number(lire('vrm_accomp_niveau')) || 0, an = lire(CLE_PRO_ANALYSES) === true;
  if (niveau < 1 && !an) return 'rien';
  const perf = niveau >= 1 ? perfPartage({ benef: lire('vrm_benefice_jours'), releve: lire(CLE_RELEVE_GROUPE), maintenant }) : null;
  const analyses = an ? analysesPartage({ releve: lire(CLE_RELEVE_GROUPE), maintenant }) : null;
  if (!perf && !analyses) return 'rien';
  const sig = JSON.stringify([niveau, an, perf && { ...perf, at: 0 }, analyses && { ...analyses, at: 0 }]);
  const manque = publie !== undefined && ((perf && !(publie && publie.perf_le)) || (analyses && !(publie && publie.analyses_le)));
  if (!manque && lire(CLE_PRO_SIGNATURE) === sig) return 'inchange';
  try {
    const r = await envoyer('/api/compte?mode=communaute', { method: 'POST', headers: { ...headers(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'pro-publier', perf, analyses }) });
    const j = await r.json().catch(() => null);
    if (r.ok && j && j.ok) { ecrireLocal(CLE_PRO_SIGNATURE, sig); return 'publie'; }
    if (j && j.erreur === 'non-installe') return 'rien';
    return j && j.erreur && j.erreur !== 'pas-su' ? 'refuse' : 'pas-su';
  } catch (_) { return 'pas-su'; }
}
const SOURCES_PRO = ['vrm_benefice_jours', CLE_RELEVE_GROUPE];
export function ecouterPartagePro(headers) {
  if (typeof window === 'undefined') return () => {};
  let t = null;
  const plus_tard = (ms) => { clearTimeout(t); t = setTimeout(() => { publierPro(headers); }, ms); };
  const f = (e) => { const k = e && e.detail && e.detail.k; if (SOURCES_PRO.includes(k)) plus_tard(9000); };
  window.addEventListener('vrm:save', f);
  plus_tard(17000);
  return () => { clearTimeout(t); window.removeEventListener('vrm:save', f); };
}

// ── LA CRÉATION : la validation d'un champ (la même que la base) ─────────────
export const LIMITES = { nom: [2, 60], description: [0, 500], regles: [0, 2000], moi: [2, 40] };
export function erreurChamp(champ, valeur) {
  const v = String(valeur == null ? '' : valeur).trim();
  const [min, max] = LIMITES[champ] || [0, 9999];
  if (champ !== 'description' && champ !== 'regles' && v.length === 0) return 'requis';
  if (v.length < min) return 'court';
  if (v.length > max) return 'long';
  if ((champ === 'nom' || champ === 'moi') && /[@<>]/.test(v)) return 'caracteres';
  if (/[<>]/.test(v)) return 'chevrons';
  return '';
}
