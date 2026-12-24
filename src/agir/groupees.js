// ═══════════════════════════════════════════════════════════════════════════
// « ACTIONS GROUPÉES » — LA RÈGLE PURE (17 déc., lot actions-groupees)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (17 déc.) choisit « Actions groupées » : comme Photos sur iPhone, il touche « Sélectionner », coche des articles
// (ou « Tout sélectionner » dans le filtre en cours), et une barre en bas propose Baisser · Republier · Masquer · Modifier.
// Ce module ne lit rien, n'écrit rien : il dit, ARTICLE PAR ARTICLE, ce qui partira et ce qui sera sauté, avec la raison.
// L'envoi passe ensuite par la porte (`envoyerSerie`, src/agir/porte.js : `peutAgir` relu, la file `cmd_dist_*`, exécutée
// par l'extension sous TOUTES ses gardes — plafond horaire, réserve, une requête à la fois, compte de l'onglet, pause
// 403/429, arrêt au captcha).
//
// LE PLANCHER (CLAUDE.md §3 « Baisse de prix par règle ») n'est JAMAIS franchi : le prix mini, sinon ta règle générale
// (`plancherBaisse`, la MÊME règle que la baisse automatique, src/reglesAuto.js) ; ni l'un ni l'autre ⇒ l'article est
// SAUTÉ et dit (« Sans plancher »), jamais baissé. Une baisse qui passerait dessous est REMONTÉE au plancher (dit).
// Une baisse seulement (jamais une hausse par la file) ; jamais sous 1 €.
// La SUPPRESSION n'est pas une action groupée (§3 : toujours son toucher, une annonce à la fois) : `ACTIONS_GROUPEES`
// ne la contient pas, et `envoyerSerie` la refuse de toute façon.
import { plancherBaisse } from '../reglesAuto.js';
import { prixReferenceDe } from '../plancherPrix.js';   // (23 déc.) la base de SA règle générale

export const ACTIONS_GROUPEES = Object.freeze(['baisser', 'republier', 'masquer', 'modifier']);
// Les sites où une baisse part par la file (`GESTES_AGIR[site].baisser`, dist `prix`).
export const SITES_BAISSE = Object.freeze(['vinted', 'leboncoin', 'vestiaire']);
const compteDe = (site, c) => (site === 'leboncoin' ? String(c == null ? '' : c).replace(/^lbc-account:/i, '') : String(c == null ? '' : c));
const cents = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 && n < 1e6 ? Math.round(n * 100) : null; };

// Le plancher d'UN article : { c, de: 'mini' | 'achat' } ou null.
// (23 déc., Julien : « Prix d'achat plus 10 %, tu enlèves totalement cette règle ») le prix mini, sinon SA règle générale
//    (`regle`) sur le PRIX DE RÉFÉRENCE de CETTE annonce `x` (`prixRefs`, ligne synchronisée `vrm_prix_ref`) ; jamais l'achat.
export function plancherArticle(a, x = null, { regle = null, prixRefs = null } = {}) {
  if (!a || typeof a !== 'object') return null;
  const pC = x ? cents(x.prix) : null;
  const cle = x ? String(x.site) + ':' + String(x.id) : '';
  return plancherBaisse({ min: a.prixMini, numero: a.numero }, { prixC: cle ? prixReferenceDe(prixRefs, cle, pC) : pC, regle });
}

// Le réglage tapé : { mode: 'pct' | 'eur', valeur } ⇒ { ok, mode, v } (v en % ou en centimes) ou { ok: false }.
export function lireReglage(r) {
  const mode = r && r.mode === 'eur' ? 'eur' : 'pct';
  const n = Number(String(r && r.valeur != null ? r.valeur : '').replace(',', '.').replace(/\s|€|%/g, ''));
  if (!Number.isFinite(n) || n <= 0) return { ok: false, mode };
  if (mode === 'pct') return n >= 1 && n <= 90 ? { ok: true, mode, v: n } : { ok: false, mode };
  const c = Math.round(n * 100);
  return c >= 1 && c < 1e7 ? { ok: true, mode, v: c } : { ok: false, mode };
}

// Le prix voulu (centimes) AVANT le plancher : −x % (au centime inférieur) ou −x €.
export function prixVoulu(avantC, reglage) {
  if (!Number.isInteger(avantC) || avantC <= 0 || !reglage || !reglage.ok) return null;
  return reglage.mode === 'pct' ? Math.floor(avantC * (100 - reglage.v) / 100) : avantC - reglage.v;
}

// UNE annonce : { etat: 'part', versC, remonte } ou { etat: 'saute', raison }.
export function baisseAnnonce({ avantC, plancher, reglage }) {
  if (!plancher || !Number.isInteger(plancher.c)) return { etat: 'saute', raison: 'sans-plancher' };
  if (!Number.isInteger(avantC) || avantC <= 0) return { etat: 'saute', raison: 'prix' };
  if (avantC <= plancher.c) return { etat: 'saute', raison: 'au-plancher' };
  const voulu = prixVoulu(avantC, reglage);
  if (voulu == null) return { etat: 'saute', raison: 'reglage' };
  const remonte = voulu < plancher.c;
  const versC = remonte ? plancher.c : voulu;
  if (versC >= avantC) return { etat: 'saute', raison: 'au-plancher' };
  if (versC < 100) return { etat: 'saute', raison: 'trop-bas' };
  return { etat: 'part', versC, remonte };
}

const base = (a, x) => ({ cle: x ? x.site + ':' + compteDe(x.site, x.compte) + ':' + String(x.id) : 'article:' + String(a && a.cle),
  article: a, site: x ? x.site : '', compte: x ? compteDe(x.site, x.compte) : '', id: x ? String(x.id) : '', numero: (a && a.numero) || '', pseudo: (x && x.pseudo) || '', titre: (x && x.titre) || (a && a.titre) || '' });

// LE PLAN D'UNE BAISSE GROUPÉE. `juger(site, compte, geste)` → le verdict de la porte (`agirMaintenant(…, 'file')`).
// Rend [{ cle, article, site, compte, id, numero, titre, avantC, versC?, remonte?, etat: 'part'|'saute', raison?, verdict? }].
export function planBaisse(articles, reglageBrut, juger, opts = {}) {
  const reglage = lireReglage(reglageBrut);
  const out = [];
  for (const a of Array.isArray(articles) ? articles : []) {
    const enLigne = (a && Array.isArray(a.annonces) ? a.annonces : []).filter((x) => x && x.etat === 'enligne');
    if (!enLigne.length) { out.push({ ...base(a, null), avantC: null, etat: 'saute', raison: 'pas-en-ligne' }); continue; }
    for (const x of enLigne) {
      const plancher = plancherArticle(a, x, opts);
      const l = { ...base(a, x), avantC: cents(x.prix), plancher };
      if (!SITES_BAISSE.includes(x.site)) { out.push({ ...l, etat: 'saute', raison: 'site' }); continue; }
      if (x.verif) { out.push({ ...l, etat: 'saute', raison: 'verif' }); continue; }
      const b = baisseAnnonce({ avantC: l.avantC, plancher, reglage });
      if (b.etat !== 'part') { out.push({ ...l, ...b }); continue; }
      const v = typeof juger === 'function' ? juger(x.site, l.compte, 'baisser') : null;
      if (!v || !v.ok) { out.push({ ...l, etat: 'saute', raison: 'porte', verdict: v || null }); continue; }
      out.push({ ...l, ...b });
    }
  }
  return out;
}

// LE PLAN D'UN MASQUAGE GROUPÉ (Vinted seulement : la seule plateforme qui masque par la file). `voulu` : true = masquer,
// false = démasquer. Une annonce déjà dans l'état voulu est sautée (« déjà »), jamais renvoyée.
export function planMasquer(articles, voulu, juger) {
  const out = [];
  for (const a of Array.isArray(articles) ? articles : []) {
    const vs = (a && Array.isArray(a.annonces) ? a.annonces : []).filter((x) => x && x.site === 'vinted');
    if (!vs.length) { out.push({ ...base(a, null), etat: 'saute', raison: 'pas-vinted' }); continue; }
    const cibles = vs.filter((x) => x.etat === (voulu ? 'enligne' : 'masquee'));
    if (!cibles.length) { out.push({ ...base(a, vs[0]), etat: 'saute', raison: vs.some((x) => x.etat === (voulu ? 'masquee' : 'enligne')) ? 'deja' : 'pas-en-ligne' }); continue; }
    for (const x of cibles) {
      const l = base(a, x);
      if (x.verif) { out.push({ ...l, etat: 'saute', raison: 'verif' }); continue; }
      const v = typeof juger === 'function' ? juger('vinted', l.compte, 'masquer') : null;
      if (!v || !v.ok) { out.push({ ...l, etat: 'saute', raison: 'porte', verdict: v || null }); continue; }
      out.push({ ...l, etat: 'part' });
    }
  }
  return out;
}

// Les commandes de la file pour `envoyerSerie(geste, distGeste, liste)`.
export function commandesBaisse(plan) {
  return (Array.isArray(plan) ? plan : []).filter((l) => l.etat === 'part' && Number.isInteger(l.versC) && Number.isInteger(l.avantC) && l.versC < l.avantC && l.versC >= (l.plancher ? l.plancher.c : Infinity))
    .map((l) => ({ cle: l.cle, site: l.site, compte: l.compte, id: l.id, num: l.numero, avant: l.avantC / 100, args: { id: l.id, prix: l.versC / 100, prixAvant: l.avantC / 100 } }));
}
export function commandesMasquer(plan) {
  return (Array.isArray(plan) ? plan : []).filter((l) => l.etat === 'part').map((l) => ({ cle: l.cle, site: 'vinted', compte: l.compte, id: l.id, num: l.numero, args: { id: l.id } }));
}

// 23 déc. (ext. 5.778, Julien : « Les 8 », idée 6) LE PLAFOND D'ACTIONS, DIT avant le lancement : par compte, l'extension
//    garde SA cadence (`actionsHeure`, 50 par défaut) moins la réserve de 5 gestes ; au-delà, les commandes ATTENDENT leur
//    tour dans la file (rien n'est forcé, rien n'est perdu). Ce que l'heure a déjà consommé n'est pas connu ici : c'est un
//    plancher (« au moins »). `plafondDe(compte)` rend la cadence du compte (un entier) ou null (pas su ⇒ le défaut).
export const AG_RESERVE = 5;
export const AG_CADENCE_DEFAUT = 50;
export function attentePlafond(cmds, plafondDe) {
  const par = new Map();
  for (const c of Array.isArray(cmds) ? cmds : []) { const k = String(c && c.compte); par.set(k, (par.get(k) || 0) + 1); }
  let attendent = 0, max = null;
  for (const [compte, n] of par) {
    let p = null; try { p = typeof plafondDe === 'function' ? plafondDe(compte) : null; } catch (_) { p = null; }
    const plafond = Number.isInteger(p) && p > 0 ? p : AG_CADENCE_DEFAUT;
    const place = Math.max(0, plafond - AG_RESERVE);
    max = max == null ? place : Math.min(max, place);
    attendent += Math.max(0, n - place);
  }
  return { attendent, max: max == null ? AG_CADENCE_DEFAUT - AG_RESERVE : max };
}

// Le résumé montré AVANT le lancement : { part, saute, comptes, remontes, raisons: { raison: n } }.
export function resumePlan(plan) {
  const r = { part: 0, saute: 0, comptes: 0, remontes: 0, raisons: {} };
  const cs = new Set();
  for (const l of Array.isArray(plan) ? plan : []) {
    if (l.etat === 'part') { r.part++; cs.add(l.site + ':' + l.compte); if (l.remonte) r.remontes++; }
    else { r.saute++; r.raisons[l.raison] = (r.raisons[l.raison] || 0) + 1; }
  }
  r.comptes = cs.size;
  return r;
}
