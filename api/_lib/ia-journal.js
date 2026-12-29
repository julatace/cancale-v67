// ════════════════════════════════════════════════════════════════════════════
//  LE JOURNAL DE L'IA (27 déc. 2026) — Julien : « On doit voir tout ce que l'IA fait. »
// ════════════════════════════════════════════════════════════════════════════
//  UNE ligne par vendeur (`app_data` id `vrm_ia_journal`, SA ligne, lue par lui seul sous RLS), écrite par le SERVEUR en
//  comparer-et-échanger. Chaque action de l'IA y laisse : quand, quoi, l'article, ce qu'elle a LU, ce qu'elle a ÉCRIT, et la
//  suite (envoyé, mis dans la fiche, pas gardé) quand elle est PROUVÉE — jamais devinée.
//   · l'IA en ligne : notée ici même, au seul endroit qui appelle le fournisseur (ia-en-ligne.js, email-ia-secours.js) ;
//   · l'IA de Chrome : elle tourne sur l'appareil, qui dépose ce qu'elle a écrit (action `journal`, borné, débit limité) ;
//   · la suite (`issue`) : déposée par l'extension quand le message est PARTI ou la fiche ÉCRITE.
//  30 jours, 150 actions au plus. Effaçable par le vendeur. Une écriture ratée ne bloque JAMAIS l'IA.
//  Les règles sont pures (audit-ia-journal les exécute).
export const ID_JOURNAL_IA = 'vrm_ia_journal';
export const JOURNAL_IA = Object.freeze({ max: 150, jours: 30, lu: 500, ecrit: 600, champs: 14, total: 1400, fusionMs: 10 * 60000, suiteMs: 48 * 3600000 });
export const SORTES_JOURNAL = Object.freeze(['annonce', 'categorie', 'prix', 'reponse', 'favori', 'email', 'autre']);
export const ISSUES_JOURNAL = Object.freeze(['envoye', 'fiche', 'pas-garde']);
const propre = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, n);
const RE_ARTICLE = /^(num|annonce|conv|brouillon):[A-Za-z0-9_-]{1,40}$/;
const RE_K = /^[A-Za-z0-9_-]{4,64}$/;

// Ce que l'IA a écrit, en champs lisibles : [[clé, valeur]]. Un texte nu ⇒ [['texte', …]].
export function champsEcrits(sortie) {
  let o = sortie;
  if (typeof o === 'string') {
    const t = o, a = t.indexOf('{'), b = t.lastIndexOf('}');
    try { o = a >= 0 && b > a ? JSON.parse(t.slice(a, b + 1)) : null; } catch (_) { o = null; }
    if (!o || typeof o !== 'object') { const x = propre(t, JOURNAL_IA.ecrit); return x ? [['texte', x]] : []; }
  }
  if (!o || typeof o !== 'object') return [];
  const out = []; let reste = JOURNAL_IA.total;
  const dire = (v) => {
    if (typeof v === 'string' || typeof v === 'number') return propre(v, JOURNAL_IA.ecrit);
    if (Array.isArray(v)) return propre(v.map((x) => (x && typeof x === 'object' ? x.phrase || x.valeur || x.type || '' : x)).filter((x) => x !== '' && x != null).join(', '), JOURNAL_IA.ecrit);
    if (v && typeof v === 'object' && (typeof v.valeur === 'string' || typeof v.valeur === 'number')) return propre(v.valeur, JOURNAL_IA.ecrit);
    return '';
  };
  for (const [k, v] of Object.entries(o)) {
    if (out.length >= JOURNAL_IA.champs || reste <= 0) break;
    const x = dire(v).slice(0, reste); if (!x || (k === 'prixEstime' && Number(v) === 0)) continue;
    reste -= x.length; out.push([propre(k, 30), x]);
  }
  return out;
}
// Le titre de l'article, seulement s'il est ÉCRIT dans les données données à l'IA (jamais deviné).
export function titreLu(donnees) {
  const t = String(donnees || '');
  const m = /(?:^|\n)\s*(?:titre(?: actuel)?|article)\s*:\s*([^\n]{2,120})/i.exec(t) || /"(?:titre|article)"\s*:\s*"([^"\n]{2,120})"/i.exec(t);
  return m ? propre(m[1], 120) : '';
}
// Une action, bornée. null ⇒ rien à noter (sorte inconnue).
export function entreeIa({ sorte, article = '', cle = '', donnees = '', sortie = null, moteur = 'ligne', rate = false, maintenant = Date.now(), titre = '', qui = '', issue = '', images = 0 } = {}) {
  if (!SORTES_JOURNAL.includes(sorte)) return null;
  const a = RE_ARTICLE.test(String(article || '')) ? String(article) : '';
  const e = { k: RE_K.test(String(cle || '')) ? String(cle) : '', at: Number(maintenant), s: sorte, m: moteur === 'chrome' ? 'chrome' : 'ligne', n: 1, r: rate ? 'rate' : 'ok', e: rate ? [] : champsEcrits(sortie) };
  if (a) e.a = a;
  const t = propre(titre, 120) || titreLu(donnees); if (t) e.t = t;
  const lu = propre(donnees, JOURNAL_IA.lu); if (lu) e.lu = lu;
  if (Number(images) > 0) e.ph = Math.min(20, Math.round(Number(images)));
  if (ISSUES_JOURNAL.includes(issue)) { e.i = issue; e.iAt = Number(maintenant); }
  const q = propre(qui, 40); if (q) e.q = q;
  return e;
}
const famille = (s) => (s === 'categorie' ? 'annonce' : s);
const recentes = (l, maintenant) => (Array.isArray(l) ? l : []).filter((x) => x && Number(x.at) > maintenant - JOURNAL_IA.jours * 86400000).slice(0, JOURNAL_IA.max);
// L'IA pose plusieurs questions pour UN article (la catégorie cran par cran, la marque…) : la même action, complétée.
export function ajouterIa(liste, e, maintenant = Date.now()) {
  const l = recentes(liste, maintenant); if (!e) return l;
  const i = l.findIndex((x) => famille(x.s) === famille(e.s) && x.s !== 'favori' && !x.i && ((e.k && x.k === e.k) || (famille(e.s) === 'annonce' && e.a && x.a === e.a && e.at - Number(x.at) < JOURNAL_IA.fusionMs)));
  if (i < 0) return [e, ...l].slice(0, JOURNAL_IA.max);
  const x = l[i], vus = new Set((x.e || []).map((c) => c.join('\u0001')));
  const champs = [...(x.e || []), ...e.e.filter((c) => !vus.has(c.join('\u0001')))].slice(0, JOURNAL_IA.champs * 2);
  const f = { ...x, at: e.at, n: (Number(x.n) || 1) + 1, e: champs, r: x.r === 'ok' || e.r === 'ok' ? 'ok' : 'rate', s: x.s === e.s ? x.s : 'annonce' };
  if (!f.t && e.t) f.t = e.t; if (!f.lu && e.lu) f.lu = e.lu; if (!f.ph && e.ph) f.ph = e.ph; if (e.i) { f.i = e.i; f.iAt = e.iAt; }
  return [f, ...l.slice(0, i), ...l.slice(i + 1)];
}
// LA SUITE d'une action (le message est parti, la fiche est écrite) : la dernière action de CETTE sorte pour CET article,
// encore sans suite ; aucune (le texte venait de la mémoire : un autre acheteur du même article) ⇒ une ligne à elle.
export function suiteIa(liste, e, maintenant = Date.now()) {
  const l = recentes(liste, maintenant); if (!e || !e.i || !e.a) return l;
  const i = l.findIndex((x) => famille(x.s) === famille(e.s) && x.a === e.a && !x.i && x.r === 'ok' && e.at - Number(x.at) < JOURNAL_IA.suiteMs);
  if (i < 0) return e.e.length ? [e, ...l].slice(0, JOURNAL_IA.max) : l;
  const x = { ...l[i], i: e.i, iAt: e.iAt }; if (e.q) x.q = e.q; if (!x.t && e.t) x.t = e.t;
  if (e.e.length) x.p = e.e[0][1];   // le texte VRAIMENT parti (variables remplies)
  return [...l.slice(0, i), x, ...l.slice(i + 1)];
}

// ── L'ÉCRITURE (serveur). `modifier(id, owner, f)` = comparer-et-échanger. Ne lève jamais, bornée dans le temps. ──
export async function noterIa({ modifier, owner, entree, suite = false }) {
  try {
    if (typeof modifier !== 'function' || !owner || !entree) return false;
    const tenir = modifier(ID_JOURNAL_IA, owner, (d) => ({ ...(d || {}), v: 1, depuis: (d && d.depuis) || new Date(entree.at).toISOString(), l: (suite ? suiteIa : ajouterIa)(d && d.l, entree, entree.at) }));
    let t = null; const r = await Promise.race([Promise.resolve(tenir), new Promise((ok) => { t = setTimeout(() => ok(null), 4000); })]);
    clearTimeout(t); return r === true;
  } catch (_) { return false; }
}
// (27 déc., audit) Ce que l'IA de l'APPAREIL a lu (`donnees` : conversation, description) n'est JAMAIS gardé : seul le titre de l'article
// en est tiré. Une ancienne extension qui l'envoie encore ne le range donc plus.
// Un dépôt de l'appareil (action `journal`) ⇒ { entree, suite } ou { effacer: true } ou null.
export function depotJournal(c, maintenant = Date.now()) {
  if (!c || typeof c !== 'object') return null;
  if (c.effacer === true) return { effacer: true };
  const suite = ISSUES_JOURNAL.includes(c.issue);
  const texte = typeof c.sortie === 'string' ? c.sortie.slice(0, 8000) : '';
  if (!suite && !texte) return null;
  const e = entreeIa({ sorte: String(c.sorte || ''), article: c.article, cle: c.generation, sortie: texte || null, moteur: 'chrome', maintenant, titre: c.titre || titreLu(typeof c.donnees === 'string' ? c.donnees.slice(0, 2000) : ''), qui: c.qui, issue: suite ? c.issue : '', images: c.images });
  if (e && suite) e.m = c.moteur === 'chrome' ? 'chrome' : 'ligne';
  return e ? { entree: e, suite } : null;
}
