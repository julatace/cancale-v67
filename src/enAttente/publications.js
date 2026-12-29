// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PUBLICATIONS EN ATTENTE » — LA RÈGLE (27 déc. 2026, lot publications)
//  Julien : « on dit : tu la publies que quand l'extension est allumée sur CE compte précis. […] ça attend que ça soit connecté
//  sur le compte […] et je veux voir en liste d'attente ce que j'ai. Et après je peux modifier sur quel compte publier. »
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// UNE liste, deux écrans : l'app (src/enAttente/Publications.jsx) et le panneau de l'extension (vrm-publier.js, copie empaquetée
// par scripts/recopier-gardes-extension.cjs). Module PUR : aucune lecture, aucune écriture, aucun texte.
// La file reste `vrm_aussi_file` (src/enAttente/fileAussi.js) : ici, ce qu'elle DIT (l'état en un mot) et ce qu'IL en fait.
//  · L'ÉTAT ne promet rien : « en ligne » seulement avec l'identifiant rendu par le site ; « attend le compte » tant que le compte
//    visé n'est pas celui de l'onglet ; « pas su » ne vaut jamais « publié ».
//  · UN GESTE ne touche que ce qui n'est PAS PARTI. En cours, en ligne, pas su ⇒ refusé (`trop-tard`) ; dans un lot, les autres
//    passent et le nombre refusé est rendu (dit à l'écran).
//  · CHANGER DE COMPTE retire tout accord déjà donné : l'extension redemande sur le nouveau compte (l'heure choisie reste).
//  · PAUSE : la tâche perd son accord et range son heure — même une extension d'avant ne la prend pas.
import { faCompte, faMemeCompte, faPourCompte, FA_ETATS } from './fileAussi.js';

const PB_GESTES = ['compte', 'heure', 'ouverture', 'maintenant', 'pause', 'reprendre', 'monter', 'descendre', 'retirer'];
const PB_AVANCE_MIN = 60000;              // une heure choisie : au moins une minute devant soi
const PB_AVANCE_MAX = 7 * 86400000;       // et au plus 7 jours (comme « Programmer »)
const PB_FAIT_MONTRE = 48 * 3600000;      // une publication faite reste dans la liste 2 jours
const s = (v) => String(v == null ? '' : v).trim();

// Rien n'est parti : il peut tout changer. (« brouillon-arret » : un brouillon existe déjà chez Vinted ⇒ il se finit là-bas.)
const pbLibre = (j) => !!j && (j.etat === 'attente' || j.etat === 'a-choisir' || (j.etat === 'arrete' && j.code !== 'brouillon-arret'));
const pbQuand = (j) => (j && j.prog ? Number(j.prog.a) || 0 : Number.isFinite(j && j.rang) ? j.rang : Number(j && j.at) || 0);

// L'état d'une tâche, en UN code. `x` : { manque (le premier champ qui manque à la fiche, '' si prête), ouvert (le compte visé est
// celui de l'onglet : true · false · null pas su), maintenant }.
function pbEtat(job, x = {}) {
  const j = job && typeof job === 'object' ? job : null;
  const manque = s(x.manque), t = Number(x.maintenant) || Date.now();
  if (!j) return manque ? { code: 'completer', champ: manque } : { code: 'prete' };
  if (j.etat === 'en-cours') return { code: 'cours' };
  if (j.etat === 'fait') return Array.isArray(j.ecarts) && j.ecarts.length ? { code: 'ecart', champs: j.ecarts.slice(0, 12).map(s) } : { code: /^[\w-]{1,40}$/.test(s(j.id)) ? 'ligne' : 'pas-su' };
  if (j.etat === 'brouillon') return { code: Number(j.enLigne) > Number(j.enLignePris || 0) ? 'cours' : 'brouillon' };
  if (j.etat === 'pas-su') return { code: 'pas-su' };
  if (j.etat === 'annule') return { code: j.code === 'lui' ? 'retiree' : 'vendue' };
  if (j.etat === 'arrete') return { code: 'arret', raison: s(j.raison), cause: s(j.code) };
  if (j.etat === 'a-choisir') { const q = (Array.isArray(j.questions) ? j.questions : [])[0]; const c = s(q && q.champ);
    // La fiche a été complétée depuis (rien ne manque plus, et le site ne pose pas SA liste de choix) ⇒ prête à relancer.
    if (x.prete === true && !manque && !(q && ((Array.isArray(q.options) && q.options.length) || (Array.isArray(q.choix) && q.choix.length)))) return { code: 'complete' };
    return { code: 'completer', champ: manque || c || 'categorie' }; }
  if (!FA_ETATS.includes(j.etat)) return { code: 'pas-su' };
  // En attente.
  if (j.site === 'vinted' && !faCompte(j.compte)) return { code: 'compte' };
  if (manque) return { code: 'completer', champ: manque };
  if (j.pause === true) return { code: 'pause' };
  if (j.prog) {
    if (Number(j.prog.j) > 0 && t > Number(j.prog.j)) return { code: 'plage' };
    if (t < Number(j.prog.a)) return { code: 'heure', a: Number(j.prog.a) };
  }
  if (x.ouvert !== true) return { code: 'attend' };
  if (j.attendre === true && !j.prog && !(Number(j.confirme) > 0)) return { code: 'accord' };   // le bon compte est ouvert : l'extension demande
  return { code: 'part' };
}

// Les gestes possibles sur UNE rangée (l'écran ne montre que ceux-là).
function pbGestesDe(job) {
  if (!job || !pbLibre(job)) return [];
  const l = ['compte', 'heure'];
  if (job.prog) l.push('ouverture');
  if (job.etat === 'attente') l.push(job.pause === true ? 'reprendre' : 'pause');
  l.push('maintenant', 'retirer');
  return l;
}

// LES TÂCHES RANGÉES : ce qui demande SON geste, puis chaque compte (le compte ouvert d'abord), dans l'ordre où elles partiront, puis
// ce qui est fini. `ouvert(job)` ⇒ true/false/null. `manqueDe(job)` ⇒ '' | champ. Rend [{ cle, job, etat, rangee }].
function pbListe(jobs, { maintenant = Date.now(), ouvert = () => null, manqueDe = () => '' } = {}) {
  const t = Number(maintenant);
  const out = [];
  const jugee = (job) => { if (!pbLibre(job)) return {}; const m = manqueDe(job); return { manque: s(m), prete: m === '' }; };   // `null` : pas su ⇒ ni « prête », ni « il manque »
  for (const [cle, job] of Object.entries(jobs && typeof jobs === 'object' ? jobs : {})) {
    if (!job || (job.etat === 'annule' && job.code === 'lui')) continue;
    const fini = job.etat === 'fait' || job.etat === 'annule';
    if (fini && !(t - (Number(job.maj || job.at) || 0) < PB_FAIT_MONTRE)) continue;
    const o = ouvert(job);
    out.push({ cle, job, ouvert: o, etat: pbEtat(job, { ...jugee(job), ouvert: o, maintenant: t }), rangee: fini ? 'finie' : 'attend' });
  }
  const g = (x) => (x.rangee === 'finie' ? 9 : x.job.etat === 'en-cours' ? 0 : x.ouvert === true ? 1 : 2);
  return out.sort((a, b) => g(a) - g(b) || (a.rangee === 'finie' ? (Number(b.job.maj) || 0) - (Number(a.job.maj) || 0) : s(a.job.site).localeCompare(s(b.job.site)) || faCompte(a.job.compte).localeCompare(faCompte(b.job.compte)) || pbQuand(a.job) - pbQuand(b.job) || a.cle.localeCompare(b.cle)));
}
// Le nombre du menu : ce qui n'est pas fini (en attente, à compléter, en cours, à regarder) — jamais ce qui est en ligne ou retiré.
const pbNombre = (jobs) => Object.values(jobs && typeof jobs === 'object' ? jobs : {}).filter((j) => j && !['fait', 'annule'].includes(j.etat)).length;

// Les voisines d'une tâche : même site, même compte, même sorte (à une heure / à l'ouverture), encore en attente.
function pbVoisines(jobs, cle) {
  const j = jobs[cle]; if (!j) return [];
  return Object.entries(jobs).filter(([, x]) => x && x.etat === 'attente' && x.site === j.site && faCompte(x.compte) === faCompte(j.compte) && !!x.prog === !!j.prog)
    .sort((a, b) => pbQuand(a[1]) - pbQuand(b[1]) || a[0].localeCompare(b[0])).map(([k]) => k);
}
const pbPeutBouger = (jobs, cle) => { const l = pbVoisines(jobs, cle), i = l.indexOf(cle); return { monter: i > 0, descendre: i >= 0 && i < l.length - 1 }; };

// SON GESTE. `params` : { compte } · { heures: [ms], ecarts: [ms], id } (une par tâche, dans l'ordre de `cles`).
// ⇒ { ok, jobs, n, refuses } | { ok: false, code: 'geste' | 'rien' | 'trop-tard' | 'compte' | 'heure' | 'bout' }.
function pbGeste(jobs, geste, cles, params, maintenant) {
  const L = { ...(jobs && typeof jobs === 'object' ? jobs : {}) };
  const t = Number(maintenant) || 0, p = params && typeof params === 'object' ? params : {};
  if (!PB_GESTES.includes(geste) || !(t > 0)) return { ok: false, code: 'geste' };
  const vues = [...new Set((Array.isArray(cles) ? cles : []).map(s))].filter((k) => L[k]);
  if (!vues.length) return { ok: false, code: 'rien' };
  const l = vues.filter((k) => pbLibre(L[k]));
  if (!l.length) return { ok: false, code: 'trop-tard' };
  const sans = (j, ...ks) => { const o = { ...j }; for (const k of ks) delete o[k]; return o; };
  // Une tâche ARRÊTÉE (rien n'était parti) repart en attente dès qu'il la reprend en main.
  // « À choisir » (rien n'était parti) : relancée par lui, elle est rejugée — s'il manque encore un champ, elle le redira.
  const revive = (j) => (j.etat === 'arrete' || j.etat === 'a-choisir' ? { ...sans(j, 'code', 'questions'), etat: 'attente', raison: '' } : j);
  if (geste === 'monter' || geste === 'descendre') {
    const k = l[0], v = pbVoisines(L, k), i = v.indexOf(k), m = v[i + (geste === 'monter' ? -1 : 1)];
    if (i < 0 || !m) return { ok: false, code: 'bout' };
    if (L[k].prog) {   // à une heure : elles échangent leur créneau
      const a = L[k].prog, b = L[m].prog;
      L[k] = { ...L[k], prog: b, maj: t }; L[m] = { ...L[m], prog: a, maj: t };
    } else {           // l'ordre écrit pour toutes les voisines (deux tâches posées à la même milliseconde se rangent aussi)
      const o = v.slice(); o[i] = m; o[i + (geste === 'monter' ? -1 : 1)] = k;
      const rangs = v.map((x) => pbQuand(L[x])).sort((a, b) => a - b);
      for (let n = 1; n < rangs.length; n++) if (rangs[n] <= rangs[n - 1]) rangs[n] = rangs[n - 1] + 1;
      o.forEach((x, n) => { L[x] = { ...L[x], rang: rangs[n], maj: x === k || x === m ? t : L[x].maj }; });
    }
    return { ok: true, jobs: L, n: 1, refuses: 0 };
  }
  if (geste === 'compte') {
    const c = faCompte(p.compte);
    if (!/^[\w.@:-]{1,64}$/.test(c)) return { ok: false, code: 'compte' };
    for (const k of l) {
      const j = L[k].etat === 'a-choisir' ? L[k] : revive(L[k]);
      if (faMemeCompte(j.compte, c) && L[k].etat !== 'arrete') { L[k] = { ...j, maj: t }; continue; }
      L[k] = { ...sans(j, 'confirme', 'confirmePar'), compte: c, attendre: true, raison: '', maj: t };
    }
    return { ok: true, jobs: L, n: l.length, refuses: vues.length - l.length };
  }
  if (geste === 'retirer') { for (const k of l) L[k] = { ...L[k], etat: 'annule', code: 'lui', raison: '', maj: t }; return { ok: true, jobs: L, n: l.length, refuses: vues.length - l.length }; }
  if (geste === 'pause') {
    const q = l.filter((k) => L[k].etat === 'attente'); if (!q.length) return { ok: false, code: 'rien' };
    for (const k of q) { const j = L[k]; if (j.pause === true) continue; L[k] = { ...sans(j, 'confirme', 'confirmePar', 'prog'), ...(j.prog ? { progGarde: j.prog } : {}), pause: true, attendre: true, maj: t }; }
    return { ok: true, jobs: L, n: q.length, refuses: vues.length - q.length };
  }
  if (geste === 'reprendre') {
    // Son heure revient si elle est encore devant ; passée ⇒ la tâche attend l'ouverture du compte (jamais un départ surprise).
    const q = l.filter((k) => L[k].pause === true); if (!q.length) return { ok: false, code: 'rien' };
    for (const k of q) { const j = L[k], g = j.progGarde; L[k] = { ...sans(j, 'pause', 'progGarde'), attendre: true, ...(g && Number(g.a) > t ? { prog: g } : {}), maj: t }; }
    return { ok: true, jobs: L, n: q.length, refuses: vues.length - q.length };
  }
  if (geste === 'ouverture') {
    for (const k of l) L[k] = { ...sans(revive(L[k]), 'prog', 'progGarde', 'pause', 'confirme', 'confirmePar'), attendre: true, maj: t };
    return { ok: true, jobs: L, n: l.length, refuses: vues.length - l.length };
  }
  // 'heure' et 'maintenant' : SON accord vaut pour le compte visé — sans compte, rien (jamais le compte de l'onglet par surprise).
  if (l.some((k) => !faCompte(L[k].compte))) return { ok: false, code: 'compte' };
  const H = Array.isArray(p.heures) ? p.heures.map(Number) : [], E = Array.isArray(p.ecarts) ? p.ecarts.map(Number) : [];
  const id = s(p.id).slice(0, 40) || 'pb' + t.toString(36);
  if (geste === 'heure' && (H.length < l.length || H.slice(0, l.length).some((h) => !(h >= t + PB_AVANCE_MIN - 5000 && h <= t + PB_AVANCE_MAX + 86400000)))) return { ok: false, code: 'heure' };
  l.forEach((k, i) => {
    const e = i === 0 ? 0 : Math.max(60000, Number.isFinite(E[i]) ? E[i] : 90000);
    const a = geste === 'heure' ? H[i] : i === 0 ? t : Number(L[l[i - 1]].prog.a) + e;
    L[k] = { ...sans(revive(L[k]), 'pause', 'progGarde', 'confirme', 'confirmePar'), attendre: true, prog: { a: Math.round(a), e: Math.round(e), j: 0, id }, maj: t };
  });
  return { ok: true, jobs: L, n: l.length, refuses: vues.length - l.length };
}

export { PB_GESTES, pbLibre, pbEtat, pbGestesDe, pbListe, pbNombre, pbPeutBouger, pbGeste, pbQuand, faPourCompte as pbPourCompte };
