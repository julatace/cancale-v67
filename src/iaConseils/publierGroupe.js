// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  PUBLIER UN GROUPE D'ANNONCES « PRÊT À PUBLIER » — TOUS LES CAS, TOUT PERSONNALISABLE (22 déc. 2026, lot ia-trois-idees)
//  Julien (22 déc.) : « je veux plein de cas possibles, que tout soit personnalisable ». Cinq façons, dans la même feuille,
//  avec un défaut mémorisé PAR COMPTE :
//    suite      tout de suite, l'une après l'autre, un délai AU HASARD entre chaque (bornes réglables, défaut 1 à 2 min —
//               ceux de la publication programmée) ;
//    meilleur   au meilleur moment (./meilleuresHeures.js) — sans conseil (moins de 20 ventes mesurées) : refusé et dit ;
//    etaler     étaler sur N jours (7 par défaut), au plus K par jour (3 par défaut), dans ses meilleurs créneaux s'ils sont
//               connus, sinon dans sa plage préférée, sinon répartis sur la journée ;
//    date       à une date et une heure (la publication programmée existante, `prog` de la file) ;
//    connexion  quand l'extension se connecte (la file existante de l'accompagnement : aucune heure posée ici).
//  Réglages communs : jours exclus (« pas le dimanche »), plage horaire préférée, ordre (comme préparé · les plus chères
//  d'abord · au hasard).
//  GARDES NON RÉGLABLES (jamais franchies, quelle que soit la demande) : au plus PLAFOND_HEURE publications par heure
//  glissante et PLAFOND_JOUR par jour ; jamais deux à moins d'une minute ; délais TOUJOURS au hasard (jamais deux fois le
//  même écart de suite) ; aucun blocage nocturne IMPOSÉ (la plage n'existe que s'il la pose). L'exécution reste celle de la
//  file et de l'extension (compte de l'onglet seulement, un compte à la fois, arrêt au captcha, prudence, pause 403/429).
//  Ce module ne LANCE rien : il rend un PLAN ; c'est SON toucher « Lancer » qui l'envoie (./IaConseils.jsx).
//  Module PUR (sauf lire/poser les réglages, une commodité par appareil) : scripts/audit-ia-trois-idees.cjs (section G).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════

export const MODES = Object.freeze(['suite', 'meilleur', 'etaler', 'date', 'connexion']);
export const ORDRES = Object.freeze(['prepare', 'prix', 'hasard']);
export const PLAFOND_HEURE = 15;       // publications par heure glissante (une publication = plusieurs actions de l'extension)
export const PLAFOND_JOUR = 50;        // comme REPUB_PAR_JOUR
export const ECART_MIN_S = 60;         // jamais deux publications à moins d'une minute
export const MAX_GROUPE = 200;
export const REGLAGES_DEFAUT = Object.freeze({
  mode: 'suite', suite: { min: 1, max: 2 }, etaler: { jours: 7, parJour: 3 }, date: 0,
  joursExclus: [], plage: null, ordre: 'prepare',
});
const J = 86400000, H = 3600000;
const ent = (v, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? n : d; };
const borne = (v, a, b, d) => Math.max(a, Math.min(b, ent(v, d)));

// Des réglages BORNÉS (une forme fausse retombe sur le défaut, jamais au-delà des gardes).
export function reglagesValides(r) {
  const x = r && typeof r === 'object' ? r : {};
  const min = borne(x.suite && x.suite.min, 1, 120, 1), max = borne(x.suite && x.suite.max, min, 240, Math.max(min, 2));
  const plage = x.plage && Number.isFinite(Number(x.plage.debut)) && Number.isFinite(Number(x.plage.fin))
    ? { debut: borne(x.plage.debut, 0, 23, 18), fin: borne(x.plage.fin, 1, 24, 21) } : null;
  return {
    mode: MODES.includes(x.mode) ? x.mode : REGLAGES_DEFAUT.mode,
    suite: { min, max },
    etaler: { jours: borne(x.etaler && x.etaler.jours, 1, 30, 7), parJour: borne(x.etaler && x.etaler.parJour, 1, PLAFOND_JOUR, 3) },
    date: Number(x.date) > 0 ? Number(x.date) : 0,
    joursExclus: [...new Set((Array.isArray(x.joursExclus) ? x.joursExclus : []).map((j) => ent(j, -1)).filter((j) => j >= 0 && j <= 6))].slice(0, 6),
    plage: plage && plage.fin > plage.debut ? plage : null,
    ordre: ORDRES.includes(x.ordre) ? x.ordre : 'prepare',
  };
}

// Le défaut mémorisé PAR COMPTE (commodité de cet appareil ; illisible ⇒ le défaut).
const cleReglages = (compte) => `vrm_pub_groupe_${String(compte || 'tous').replace(/[^\w-]/g, '').slice(0, 40)}`;
export function lireReglages(compte, stock = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  try { return reglagesValides(JSON.parse((stock && stock.getItem(cleReglages(compte))) || 'null')); } catch (_) { return reglagesValides(null); }
}
export function poserReglages(compte, r, stock = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  try { if (stock) stock.setItem(cleReglages(compte), JSON.stringify(reglagesValides(r))); return true; } catch (_) { return false; }
}

// L'ordre de publication. `articles` : [{ id, prix? }].
export function ordonner(articles, ordre, rnd = Math.random) {
  const l = (Array.isArray(articles) ? articles : []).filter((a) => a && a.id != null);
  if (ordre === 'prix') return l.map((a, i) => ({ a, i })).sort((x, y) => ((Number(y.a.prix) || 0) - (Number(x.a.prix) || 0)) || (x.i - y.i)).map((x) => x.a);
  if (ordre === 'hasard') { const c = l.slice(); for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.min(0.999999, Math.max(0, Number(rnd()) || 0)) * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; }
  return l.slice();
}

const jourDe = (t) => (new Date(t).getDay() + 6) % 7;
const debutJour = (t) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const aHeure = (jour0, h) => { const d = new Date(jour0); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, 0, 0, 0).getTime(); };
const tirer = (rnd) => Math.min(0.999999, Math.max(0, Number(rnd()) || 0));

// Un écart au hasard entre min et max minutes (à la seconde), jamais le même que le précédent.
function ecartHasard(min, max, avant, rnd) {
  const lo = Math.max(ECART_MIN_S, min * 60), hi = Math.max(lo + 1, max * 60);
  let s = lo + Math.floor(tirer(rnd) * (hi - lo + 1));
  if (s === avant) s = s >= hi ? s - 1 : s + 1;
  return s;
}

// Le prochain instant permis ≥ t : jour non exclu, dans la plage s'il en a posé une, plafonds du jour et de l'heure tenus.
function permis(t, R, heures, plafJour) {
  for (let k = 0; k < 400; k++) {
    const j0 = debutJour(t);
    if (R.joursExclus.includes(jourDe(t))) { t = aHeure(j0 + J + 2 * H, R.plage ? R.plage.debut : 0); continue; }
    if (R.plage) {
      const a = aHeure(j0, R.plage.debut), z = aHeure(j0, R.plage.fin);
      if (t < a) { t = a; continue; }
      if (t >= z) { t = aHeure(j0 + J + 2 * H, R.plage.debut); continue; }
    }
    const duJour = heures.filter((h) => debutJour(h) === j0).length;
    if (duJour >= plafJour) { t = aHeure(j0 + J + 2 * H, R.plage ? R.plage.debut : 0); continue; }
    const dansHeure = heures.filter((h) => h > t - H && h <= t).length;
    if (dansHeure >= PLAFOND_HEURE) { const plusVieille = heures.filter((h) => h > t - H && h <= t).sort((x, y) => x - y)[0]; t = plusVieille + H + 1000; continue; }
    return t;
  }
  return null;
}

// LE PLAN. `articles` [{ id, prix? }] · `reglages` · `creneaux` : la sortie de `meilleuresHeures` (pour 'meilleur' et 'etaler')
// · `maintenant` · `rnd` (injectable).
// Rend { ok: true, mode, plan: [{ id, a (ms) | null }], resume } ou { ok: false, raison: 'rien'|'trop'|'sans-conseil'|'date'|'place', tient? }.
// 'connexion' : chaque `a` vaut null — la file existante les prend quand l'extension se connecte, au rythme de l'extension.
export function planifierGroupe({ articles, reglages, creneaux = null, maintenant = Date.now(), rnd = Math.random } = {}) {
  const R = reglagesValides(reglages);
  const l = ordonner(articles, R.ordre, rnd);
  if (!l.length) return { ok: false, raison: 'rien' };
  if (l.length > MAX_GROUPE) return { ok: false, raison: 'trop' };
  if (R.mode === 'connexion') return { ok: true, mode: 'connexion', plan: l.map((a) => ({ id: a.id, a: null })), resume: { n: l.length, du: null, au: null, parJour: null, plage: R.plage } };
  const heures = [];
  let avant = -1;
  const suivant = (t) => { const s = ecartHasard(R.suite.min, R.suite.max, avant, rnd); avant = s; return t + s * 1000; };

  if (R.mode === 'suite' || R.mode === 'date') {
    let t;
    if (R.mode === 'date') { if (!(R.date > maintenant + 60000)) return { ok: false, raison: 'date' }; t = R.date; }
    else t = maintenant + 60000 + Math.floor(tirer(rnd) * 60) * 1000;
    for (let i = 0; i < l.length; i++) {
      if (i > 0) t = suivant(heures[i - 1]);
      t = permis(t, R, heures, PLAFOND_JOUR);
      if (t == null) return { ok: false, raison: 'place', tient: heures.length };
      if (heures.length && t - heures[heures.length - 1] < ECART_MIN_S * 1000) t = heures[heures.length - 1] + ECART_MIN_S * 1000 + Math.floor(tirer(rnd) * 30) * 1000;
      heures.push(t);
    }
  } else {
    const ok = creneaux && creneaux.etat === 'ok' && Array.isArray(creneaux.creneaux) && creneaux.creneaux.length ? creneaux.creneaux : null;
    if (R.mode === 'meilleur' && !ok) return { ok: false, raison: 'sans-conseil' };
    const nJours = R.mode === 'etaler' ? R.etaler.jours : 30;
    const parJour = Math.min(PLAFOND_JOUR, R.mode === 'etaler' ? R.etaler.parJour : PLAFOND_JOUR);
    // La fenêtre d'UN jour : le meilleur créneau de ce jour s'il est connu, sinon (étaler) la plage préférée, sinon 9-21 h
    // (une simple répartition, rien n'est bloqué : il peut poser 0-24 h).
    const fenetre = (j0) => {
      const jr = jourDe(j0 + 2 * H);
      const c = ok ? ok.find((x) => (x.jour == null || x.jour === jr)) : null;
      if (c) return { debut: c.debut != null ? c.debut : (R.plage ? R.plage.debut : 9), fin: c.fin != null ? c.fin : (R.plage ? R.plage.fin : 21) };
      if (R.mode === 'meilleur') return null;
      return R.plage || { debut: 9, fin: 21 };
    };
    const jours = [];
    for (let k = 0; k < nJours; k++) {
      const j0 = debutJour(maintenant + k * J + 2 * H);
      if (R.joursExclus.includes(jourDe(j0 + 2 * H))) continue;
      const f = fenetre(j0);
      if (!f) continue;
      const a = Math.max(aHeure(j0, f.debut), maintenant + 60000), z = aHeure(j0, f.fin);
      if (z - a < 5 * 60000) continue;
      jours.push({ a, z, cap: Math.min(parJour, Math.max(1, Math.floor((z - a) / H)) * PLAFOND_HEURE) });   // jamais plus que l'heure n'en tient
    }
    const tient = jours.reduce((n, j) => n + j.cap, 0);
    if (tient < l.length) return { ok: false, raison: 'place', tient };
    // Étaler : réparti régulièrement sur les jours (jamais plus de parJour) ; au meilleur moment : on remplit dans l'ordre.
    const parJ = jours.map(() => 0);
    if (R.mode === 'etaler') {
      for (let i = 0; i < l.length; i++) { let k = Math.floor(i * jours.length / l.length), tours = 0; while (parJ[k] >= jours[k].cap && tours++ < jours.length) k = (k + 1) % jours.length; if (parJ[k] >= jours[k].cap) return { ok: false, raison: 'place', tient }; parJ[k]++; }
    } else { let r = l.length; for (let k = 0; k < jours.length && r > 0; k++) { parJ[k] = Math.min(jours[k].cap, r); r -= parJ[k]; } }
    for (let k = 0; k < jours.length; k++) {
      const n = parJ[k]; if (!n) continue;
      const { a, z } = jours[k], pas = (z - a) / n;
      for (let i = 0; i < n; i++) {
        let t = a + i * pas + Math.floor(tirer(rnd) * Math.max(1, pas - ECART_MIN_S * 1000));
        if (heures.length && t - heures[heures.length - 1] < ECART_MIN_S * 1000) t = heures[heures.length - 1] + ECART_MIN_S * 1000 + Math.floor(tirer(rnd) * 45) * 1000;
        const p = permis(t, R, heures, parJour);
        if (p == null) return { ok: false, raison: 'place', tient: heures.length };
        heures.push(p);
      }
    }
  }
  const plan = l.map((a, i) => ({ id: a.id, a: heures[i] }));
  return { ok: true, mode: R.mode, plan, resume: resumePlan(heures, R) };
}

// Le résumé avant de lancer : « 20 annonces · du lun. au dim. · 3 par jour · 18-21 h ».
export function resumePlan(heures, R) {
  const h = (heures || []).filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!h.length) return { n: 0, du: null, au: null, parJour: null, plage: R ? R.plage : null };
  const parJ = new Map(); for (const x of h) { const k = debutJour(x); parJ.set(k, (parJ.get(k) || 0) + 1); }
  const hs = h.map((x) => new Date(x).getHours());
  return { n: h.length, du: h[0], au: h[h.length - 1], parJour: Math.max(...parJ.values()), jours: parJ.size, plage: (R && R.plage) || { debut: Math.min(...hs), fin: Math.max(...hs) + 1 } };
}
