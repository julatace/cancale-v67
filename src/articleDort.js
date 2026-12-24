// ═══════════════════════════════════════════════════════════════════════════
// « UN ARTICLE DORT » — LA RÈGLE DE LA NOTIFICATION (22 déc. 2026, lot finitions-22dec, choix de Julien :
// « alerte sur les articles qui stagnent »)
// ═══════════════════════════════════════════════════════════════════════════
// Rien n'est recalculé ici : le VERDICT vient de la règle qui le porte déjà.
//   · Vinted : `baisseConseillee` (src/baisseConseillee.js, 15 nov. : ≥ 30 j en ligne, ventes comparables, vues, favoris,
//     plancher) — « baisser à X € (plancher Y €) », « une offre aux favoris d'abord » (geste `favoris`), « republier
//     d'abord » (geste `republier`). Les autres décisions (une offre en cours, pas en retard, au plancher, achat pas
//     saisi) ne sont pas un article qui dort : rien.
//   · eBay : `dormantesDe` (src/ebay/dormantesGroupe.js, 9 déc. : 0 vente LUE et en ligne depuis N jours) — le geste
//     d'eBay est « recréer » (remettre en vente), dit « republier d'abord ».
// Aucun prix à la MISE EN LIGNE (refusé le 11 oct.) : les deux règles ne parlent qu'après 30 jours (eBay : SON seuil).
//
// LES GARDES (le serveur les applique, api/_lib/dort-notif.js ; scripts/audit-article-dort.cjs les exécute) :
//   · ÉTEINTE PAR DÉFAUT : seul `push_prefs.dort === true` l'allume (Paramètres → Notifications) ;
//   · UNE notification PAR ARTICLE, jamais répétée — SAUF s'il se remet à dormir après une baisse (prix lu plus bas
//     que celui de la notification) ;
//   · AU PLUS UNE PAR JOUR (jour de Paris), qui regroupe : un article ⇒ son verdict ; plusieurs ⇒ « N articles dorment » ;
//   · un article déjà proposé par « Personne n'a vu cette annonce » (vrm_baisse_dit, 30 j) ne resonne pas ici ;
//   · identités seulement (vinted:compte:annonce, ebay:annonce) et le N° de rangement — jamais un titre.
// Module PUR (aucune lecture, aucune écriture, `maintenant` passé).
// ═══════════════════════════════════════════════════════════════════════════

export const CAT_DORT = 'dort';                    // la catégorie du serveur (famille « Rappels »)
export const MEMO_DORT_DIT = 'vrm_dort_dit';       // la mémoire du SERVEUR : { jour, articles: { [cle]: { prixC, at } } }
export const MAX_ENTREES = 60;                     // articles par appel
export const MEMO_MAX = 3000;                      // articles retenus (les plus anciens partent d'abord)
export const MEMO_JOURS = 400;                     // au-delà, un article oublié peut resonner (plus d'un an après)
export const BAISSE_DIT_JOURS = 30;                // « Personne n'a vu cette annonce » l'a déjà dit : on se tait
export const VERDICTS = ['baisser', 'favoris', 'republier'];
const JOUR = 864e5;
const RE_CLE = /^(?:vinted:\d{1,20}:\d{4,15}|ebay:\d{6,20})$/;
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const euros = (c) => `${(c / 100).toFixed(c % 100 ? 2 : 0).replace('.', ',')} €`;

export function jourParis(t = Date.now()) {
  try { return new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t)); } catch (_) { return ''; }
}
const centimes = (e) => { const b = e && typeof e === 'object' ? e.amount : e; const n = b == null || String(b).trim() === '' ? NaN : Number(String(b).replace(',', '.').replace(/\s/g, '')); return Number.isFinite(n) && n > 0 && n < 1e6 ? Math.round(n * 100) : null; };

// ── LE VERDICT, REPRIS TEL QUEL ────────────────────────────────────────────
// `d` : le résultat de `baisseConseillee`. null ⇒ ce n'est pas un article qui dort (ou rien à lui dire).
export function verdictVinted(d) {
  if (!d || typeof d !== 'object') return null;
  if (d.decision === 'baisser' && Number.isFinite(Number(d.sugg))) return { verdict: 'baisser', suggC: centimes(d.sugg), plancherC: d.plancher == null ? null : centimes(d.plancher) };
  if (d.decision === 'garder' && d.geste === 'favoris') return { verdict: 'favoris' };
  if (d.decision === 'garder' && d.geste === 'republier') return { verdict: 'republier' };
  return null;
}
// Une annonce Vinted (compte, identifiant, prix LU, N°) et SA décision ⇒ une entrée, sinon null.
export function entreeVinted({ compte, id, prix, d, num = '' } = {}) {
  const v = verdictVinted(d); const prixC = centimes(prix);
  const cle = `vinted:${String(compte == null ? '' : compte).trim()}:${String(id == null ? '' : id).trim()}`;
  if (!v || prixC == null || !RE_CLE.test(cle)) return null;
  if (v.verdict === 'baisser' && !(v.suggC && v.suggC < prixC)) return null;
  return { cle, site: 'vinted', prixC, ...v, num: /^[A-Za-z0-9]{1,12}$/.test(String(num || '')) ? String(num) : '' };
}
// Une annonce eBay de `dormantesDe` (`dort === true` seulement : « ventes pas lues » n'est pas « 0 vente »).
export function entreeEbay(a) {
  if (!a || a.dort !== true) return null;
  const cle = `ebay:${String(a.itemId || '').trim()}`; const prixC = centimes(a.prix);
  if (!RE_CLE.test(cle) || prixC == null) return null;
  return { cle, site: 'ebay', prixC, verdict: 'republier', num: /^[A-Za-z0-9]{1,12}$/.test(String(a.num || '')) ? String(a.num) : '' };
}

// La liste reçue par le serveur, rebâtie champ par champ ; une entrée mal formée est écartée, un doublon aussi.
export function entreesPropres(l) {
  const out = [], vues = new Set();
  for (const e of Array.isArray(l) ? l.slice(0, MAX_ENTREES) : []) {
    const o = objet(e);
    const cle = String(o.cle || '');
    if (!RE_CLE.test(cle) || vues.has(cle) || !VERDICTS.includes(o.verdict)) continue;
    const prixC = Number(o.prixC);
    if (!Number.isInteger(prixC) || prixC < 100 || prixC >= 1e8) continue;
    const site = cle.startsWith('ebay:') ? 'ebay' : 'vinted';
    const x = { cle, site, prixC, verdict: o.verdict, num: /^[A-Za-z0-9]{1,12}$/.test(String(o.num || '')) ? String(o.num) : '' };
    if (o.verdict === 'baisser') {
      const suggC = Number(o.suggC), plC = o.plancherC == null ? null : Number(o.plancherC);
      if (site !== 'vinted' || !Number.isInteger(suggC) || !(suggC >= 100 && suggC < prixC)) continue;
      x.suggC = suggC; x.plancherC = Number.isInteger(plC) && plC > 0 && plC <= suggC ? plC : null;
    }
    vues.add(cle); out.push(x);
  }
  return out;
}

// ── QUI RESONNE ? ──────────────────────────────────────────────────────────
// `memo` : objet · null (jamais rien dit) · undefined (pas su ⇒ rien). `baisseDit` : le mémo de « Personne n'a vu
// cette annonce » ({ cles: { [cle]: at } }) ou null. Rend { neuves, memoApres } ou { raison }.
export function aNotifierDort({ memo, entrees, baisseDit = null, maintenant = Date.now() }) {
  if (memo === undefined) return { raison: 'mémo illisible — rien envoyé' };
  const l = entreesPropres(entrees);
  if (!l.length) return { raison: 'aucun article qui dort' };
  const m = objet(memo);
  const deja = {};
  for (const [k, v] of Object.entries(objet(m.articles))) { const o = objet(v); const at = Number(o.at); if (RE_CLE.test(k) && Number.isFinite(at) && maintenant - at < MEMO_JOURS * JOUR) deja[k] = { prixC: Number(o.prixC) || null, at }; }
  const bd = objet(objet(baisseDit).cles);
  const neuves = l.filter((e) => {
    const d = deja[e.cle];
    if (d && !(d.prixC && e.prixC < d.prixC)) return false;            // déjà dit, et pas baissé depuis
    const b = Number(bd[e.cle]);
    if (Number.isFinite(b) && maintenant - b < BAISSE_DIT_JOURS * JOUR) return false;   // l'autre notification l'a dit
    return true;
  });
  if (!neuves.length) return { raison: 'déjà dit pour chaque article' };
  const jour = jourParis(maintenant);
  if (m.jour === jour) return { raison: 'déjà une aujourd’hui' };
  for (const e of neuves) deja[e.cle] = { prixC: e.prixC, at: maintenant };
  const gardes = Object.entries(deja).sort((a, b) => b[1].at - a[1].at).slice(0, MEMO_MAX);
  return { neuves, memoApres: { v: 1, jour, articles: Object.fromEntries(gardes), at: new Date(maintenant).toISOString() } };
}

// ── LES MOTS ───────────────────────────────────────────────────────────────
export function phraseVerdict(e) {
  if (!e) return '';
  if (e.verdict === 'baisser') return `Baisser à ${euros(e.suggC)}${e.plancherC ? ` (plancher ${euros(e.plancherC)})` : ''}`;
  if (e.verdict === 'favoris') return 'Une offre aux favoris d’abord';
  return e.site === 'ebay' ? 'Le remettre en vente d’abord' : 'Le republier d’abord';
}
const nomSite = (s) => (s === 'ebay' ? 'eBay' : 'Vinted');
export function texteDort(neuves) {
  const l = Array.isArray(neuves) ? neuves.filter(Boolean) : [];
  if (!l.length) return null;
  const e = l[0];
  const qui = `${e.num ? `N°${e.num} · ` : ''}${nomSite(e.site)}`;
  if (l.length === 1) return { title: 'Un article dort', body: `${qui} · ${phraseVerdict(e)}. Touche pour agir.` };
  return { title: `${l.length} articles dorment`, body: `${qui} · ${phraseVerdict(e)} · et ${l.length - 1} autre${l.length > 2 ? 's' : ''}.` };
}
// Où mène le toucher : le geste existant. Vinted ⇒ Annonces, « Qui dorment » (la baisse conseillée, l'offre aux
// favoris, republier) ; eBay seul ⇒ « Qui dorment » d'eBay (recréer). Construit par le serveur (lienNotif).
export const vueDort = (neuves) => ((Array.isArray(neuves) ? neuves : []).every((e) => e && e.site === 'ebay') ? { site: 'ebay', vue: 'ebaydormantes' } : { site: 'vinted', vue: 'dorment' });
