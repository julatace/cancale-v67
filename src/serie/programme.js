// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  PUBLICATION PROGRAMMÉE (22 déc. 2026, lot publication-programmee — docs/passation/2026-12-22-publication-programmee.md)
//  Julien (conversation B, vidéo du 22 déc.) : « on attend que l'extension soit connectée, soit on publie à la main » ; il faut
//  choisir le compte ; « à intervalle de 1 à 2 minutes, toutes les annonces publiées » ; un petit calendrier, un jour et une plage
//  horaire (« 18 h–21 h »).
//  C'EST LUI qui lance : il choisit le jour, l'heure de début (et, s'il veut, l'heure de fin), l'espacement (fixe ou au hasard, SON
//  choix) et touche « Programmer ». Rien n'est jamais programmé à l'aveugle (§3 « Republication » : refusé sans son lancement).
//  Chaque article garde, dans SA tâche de la file `vrm_aussi_file`, `prog: { a, e, j, id }` :
//    a  l'heure (ms) avant laquelle l'extension ne la prend JAMAIS ;
//    e  l'écart (ms) qu'il a voulu avant elle : extension éteinte à l'heure dite ⇒ à son retour, les tâches repartent AU MÊME
//       RYTHME (jamais tout d'un coup) — `faProgDue`, bloc <file-aussi-regle> ;
//    j  la fin de SA plage (0 = aucune) : plage passée ⇒ plus rien ne part, VRM lui demande s'il faut continuer ;
//    id la programmation (pour la relire et la reprendre ensemble).
//  L'exécution reste celle de la file (src/enAttente/fileAussi.js, ext. `publierprog`) : compte de l'onglet SEULEMENT, plafonds de
//  l'extension (50 actions/h), arrêt au captcha, pause 403/429 — rien de tout cela n'est réglable d'ici.
//  Module PUR (aucune lecture, aucune écriture) : scripts/audit-publication-programmee.cjs.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════

export const PROG_ECART_MIN = 1;                 // minutes : jamais deux publications à moins d'une minute
export const PROG_ECART_MAX = 120;               // minutes
export const PROG_AVANCE_MIN_MS = 60000;         // au moins une minute devant soi (sinon : « Tout publier »)
export const PROG_AVANCE_MAX_MS = 7 * 86400000;  // au plus 7 jours
export const PROG_MAX = 50;                      // articles par programmation
export const PROG_DEFAUT = { mode: 'hasard', min: 1, max: 2 };   // « à intervalle de 1 à 2 minutes » (Julien)

const ent = (v) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? n : NaN; };

// SON espacement, borné ; forme fausse ⇒ null (rien n'est programmé).
export function espacementValide(e) {
  const x = e && typeof e === 'object' ? e : {};
  const min = ent(x.min), max = x.mode === 'hasard' ? ent(x.max) : min;
  if (!['fixe', 'hasard'].includes(x.mode)) return null;
  if (!(min >= PROG_ECART_MIN && min <= PROG_ECART_MAX)) return null;
  if (!(max >= min && max <= PROG_ECART_MAX)) return null;
  return { mode: x.mode, min, max };
}

// Les heures de départ de `n` articles. `debut` / `fin` en ms (fin = 0 : pas de plage). `rnd` : tirage (injectable pour l'audit).
// ⇒ { ok: true, heures: [ms], ecarts: [ms] } | { ok: false, raison, tient? }.
//   raison : 'rien' · 'trop' · 'espacement' · 'trop-tot' · 'trop-loin' · 'plage' · 'plage-courte' (tient = combien tiennent).
// Au hasard : chaque écart est tiré entre SON minimum et SON maximum (à la seconde), jamais deux fois le même de suite.
export function planifier({ n, debut, fin = 0, espacement, maintenant, rnd = Math.random } = {}) {
  const N = ent(n);
  if (!(N >= 1)) return { ok: false, raison: 'rien' };
  if (N > PROG_MAX) return { ok: false, raison: 'trop' };
  const esp = espacementValide(espacement);
  if (!esp) return { ok: false, raison: 'espacement' };
  const t0 = Number(maintenant), a = Number(debut), z = Number(fin) || 0;
  if (!Number.isFinite(t0) || !Number.isFinite(a)) return { ok: false, raison: 'trop-tot' };
  if (a < t0 + PROG_AVANCE_MIN_MS) return { ok: false, raison: 'trop-tot' };
  if (a > t0 + PROG_AVANCE_MAX_MS) return { ok: false, raison: 'trop-loin' };
  if (z && !(z > a)) return { ok: false, raison: 'plage' };
  const heures = [a], ecarts = [0];
  let avant = -1;
  for (let i = 1; i < N; i++) {
    let s;
    if (esp.mode === 'fixe') s = esp.min * 60;
    else {
      const lo = esp.min * 60, hi = esp.max * 60;
      s = lo + Math.floor(Math.min(0.999999, Math.max(0, Number(rnd()) || 0)) * (hi - lo + 1));
      if (s === avant && hi > lo) s = s === hi ? s - 1 : s + 1;   // jamais deux fois le même temps de suite
    }
    avant = s;
    heures.push(heures[i - 1] + s * 1000); ecarts.push(s * 1000);
  }
  if (z) { const tient = heures.filter((h) => h <= z).length; if (tient < N) return { ok: false, raison: 'plage-courte', tient }; }
  return { ok: true, heures, ecarts, espacement: esp };
}

// La part « prog » d'une demande de la file (src/atelier/publier.js `demandesFile` ⇒ fileAussi `faDemande`).
export const progDemande = (heure, ecart, fin, id) => ({ a: Number(heure), e: Math.max(0, Number(ecart) || 0), j: Number(fin) || 0, id: String(id || '').slice(0, 40) });

// L'état AFFICHÉ d'une tâche programmée (la file, telle qu'elle est lue) :
//   'programmee' (pas encore l'heure) · 'attend' (l'heure est passée, l'extension ne l'a pas encore prise : onglet, compte, plafond…)
//   · 'plage' (plage passée : SA réponse d'abord) · 'en-cours' · 'en-ligne' · 'brouillon' · 'a-choisir' · 'pas-su' · 'arrete' · 'annulee'.
export function etatProgramme(job, maintenant) {
  const j = job && typeof job === 'object' ? job : null;
  if (!j) return 'pas-su';
  if (j.etat === 'fait') return 'en-ligne';
  if (j.etat === 'annule') return 'annulee';
  if (j.etat !== 'attente') return j.etat;
  const p = j.prog || {}, t = Number(maintenant);
  if (Number(p.j) > 0 && t > Number(p.j)) return 'plage';
  return t < Number(p.a) ? 'programmee' : 'attend';
}

// Les tâches programmées, rangées par heure ; `id` : une programmation seulement. ⇒ [{ cle, job, etat }].
export function tachesProgrammees(jobs, maintenant, id = '') {
  return Object.entries(jobs && typeof jobs === 'object' ? jobs : {})
    .filter(([, j]) => j && j.prog && Number(j.prog.a) > 0 && (!id || j.prog.id === id))
    .map(([cle, job]) => ({ cle, job, etat: etatProgramme(job, maintenant) }))
    .sort((x, y) => Number(x.job.prog.a) - Number(y.job.prog.a));
}

// SES gestes sur des tâches encore EN ATTENTE (rien n'est parti) — hors du bloc recopié : l'extension n'en fait aucun.
//   'maintenant' : cette tâche part dès que l'extension la voit (écart 0, plage levée) ;
//   'continuer'  : plage passée ⇒ les tâches restantes de la programmation repartent de maintenant (+1 min), AU MÊME RYTHME
//                  (chacune garde SON écart), plage levée.
// ⇒ { ok, jobs } | { ok: false, code: 'trop-tard' | 'rien' }. Une tâche prise par l'extension (en cours, faite…) ⇒ trop tard.
export function reprogrammer(jobs, quoi, cles, maintenant) {
  const L = { ...(jobs && typeof jobs === 'object' ? jobs : {}) };
  const t = Number(maintenant) || 0;
  const l = (Array.isArray(cles) ? cles : []).map((k) => [k, L[k]]).filter(([, j]) => j && j.prog);
  if (!l.length) return { ok: false, code: 'rien' };
  if (l.some(([, j]) => j.etat !== 'attente')) return { ok: false, code: 'trop-tard' };
  if (quoi === 'maintenant') {
    for (const [k, j] of l) L[k] = { ...j, prog: { ...j.prog, a: t, e: 0, j: 0 }, maj: t };
    return { ok: true, jobs: L };
  }
  if (quoi === 'continuer') {
    l.sort((x, y) => Number(x[1].prog.a) - Number(y[1].prog.a));
    let h = t + PROG_AVANCE_MIN_MS;
    l.forEach(([k, j], i) => { if (i > 0) h += Math.max(PROG_ECART_MIN * 60000, Number(j.prog.e) || 0); L[k] = { ...j, prog: { ...j.prog, a: h, j: 0 }, maj: t }; });
    return { ok: true, jobs: L };
  }
  return { ok: false, code: 'rien' };
}
