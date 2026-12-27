// ════════════════════════════════════════════════════════════════════════════
//  LES DÉFAUTS — JAMAIS « DÉFAUT CI, DÉFAUT LÀ » (22 déc. 2026, annonce-complete)
//  Julien : « ChatGPT me dit des défauts alors qu'il n'y a rien, ça me fait perdre des ventes ». Donc :
//   · une IA ne propose qu'un défaut NET et IMPORTANT (`TYPES_NETS` : tache, trou, déchirure, semelle très usée,
//     décoloration marquée, accroc), VU sur UNE photo précise (son index, sa zone si elle la donne), avec une confiance
//     d'au moins `SEUIL_DEFAUT` — en dessous, RIEN ; jamais « petites traces », jamais l'usure normale ;
//   · un défaut proposé n'entre dans le texte QUE s'il est GARDÉ d'un toucher (`statut: 'garde'`) ; celui qu'IL a tapé est
//     le sien (source 'saisi') ;
//   · FILTRE DE SORTIE (`filtrerDefauts`) : toute phrase d'une description produite par une IA (Chrome ou en ligne) qui évoque
//     un défaut, une usure, une tache, un trou, des « traces d'usage », « voir photos »… est SUPPRIMÉE, en 5 langues, SAUF les
//     phrases gardées. Par défaut, la description ne contient donc AUCUN défaut ;
//   · l'état reste cohérent : un défaut gardé ne va pas avec « Neuf avec étiquette » / « Neuf sans étiquette »
//     (`incoherenceEtat`).
// Module PUR, exécuté par scripts/audit-defauts.cjs.
// ════════════════════════════════════════════════════════════════════════════

export const SEUIL_DEFAUT = 0.8;
export const TYPES_NETS = Object.freeze(['tache', 'trou', 'dechirure', 'semelle-usee', 'decoloration', 'accroc']);
// (27 déc.) Le mode « Critique », qu'IL choisit (src/publier/etatChoisi.js) : les défauts LÉGERS aussi, dès une vraie visibilité ;
// toujours PROPOSÉS, jamais écrits sans SON toucher.
export const SEUIL_CRITIQUE = 0.5;
export const TYPES_CRITIQUES = Object.freeze([...TYPES_NETS, 'usure', 'rayure', 'trace', 'bouloches']);
export const typesDefaut = (mode) => (mode === 'critique' ? TYPES_CRITIQUES : TYPES_NETS);
const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
const court = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);

// Les mots d'un défaut, en 5 langues (sans accents, en minuscules). Une phrase qui en contient un est une phrase de défaut.
export const MOTS_DEFAUT = Object.freeze({
  fr: ['defaut', 'defauts', 'imperfection', 'tache', 'taches', 'tachee', 'trou', 'trous', 'troue', 'dechir', 'accroc', 'usure', 'use', 'usee', 'uses', 'usees', 'abim', 'rayure', 'raye', 'decolor', 'delave', 'jauni', 'bouloch', 'craquel', 'fissur', 'decoll', 'trace', 'traces', 'marque d\'usage', 'signes d\'usage', 'voir photo', 'voir les photos', 'voir photos', 'petit souci', 'leger souci'],
  en: ['flaw', 'flaws', 'defect', 'defects', 'imperfection', 'stain', 'stains', 'stained', 'hole', 'holes', 'tear', 'torn', 'rip', 'ripped', 'snag', 'wear', 'worn', 'scuff', 'scuffs', 'scratch', 'scratches', 'fading', 'faded', 'discolor', 'yellowing', 'pilling', 'crack', 'peeling', 'mark', 'marks', 'signs of use', 'see photo', 'see pictures', 'see pics'],
  es: ['defecto', 'defectos', 'imperfeccion', 'mancha', 'manchas', 'manchado', 'agujero', 'agujeros', 'roto', 'rotura', 'desgarr', 'enganchon', 'desgaste', 'desgastado', 'gastado', 'rozadura', 'rayado', 'descolor', 'desteñido', 'destenido', 'amarillent', 'bolitas', 'grieta', 'despegad', 'marcas de uso', 'signos de uso', 'ver fotos', 'ver foto'],
  it: ['difetto', 'difetti', 'imperfezion', 'macchia', 'macchie', 'macchiato', 'buco', 'buchi', 'strappo', 'strappat', 'usura', 'usurat', 'consumat', 'graffi', 'graffio', 'scolorit', 'sbiadit', 'ingiallit', 'pallini', 'crepa', 'scollat', 'segni di usura', 'segni d\'uso', 'vedi foto', 'guarda le foto'],
  de: ['fehler', 'mangel', 'maengel', 'makel', 'fleck', 'flecken', 'loch', 'loecher', 'riss', 'gerissen', 'zieher', 'abnutzung', 'abgenutzt', 'getragen', 'kratzer', 'verblasst', 'verfaerbt', 'vergilbt', 'pilling', 'knoetchen', 'bruch', 'abgeloest', 'gebrauchsspuren', 'tragespuren', 'siehe foto', 'siehe fotos', 'siehe bilder'],
});
const TOUS = [...new Set(Object.values(MOTS_DEFAUT).flat().map(norm))];
// Racines (jamais des mots entiers) : comptées en DÉBUT de mot (« dechir » ⇒ déchiré, déchirure) ; tout le reste : le mot EXACT
// (« mark » ne doit pas attraper « marque », ni « use » « user »).
const RACINES = new Set(['dechir', 'abim', 'decolor', 'bouloch', 'craquel', 'fissur', 'decoll', 'discolor', 'desgarr', 'despegad', 'descolor', 'amarillent',
  'imperfezion', 'strappat', 'usurat', 'consumat', 'scolorit', 'sbiadit', 'ingiallit', 'scollat']);
// Une négation qui dit « sans défaut » est AUSSI une affirmation sur l'état (promesse) : supprimée elle aussi.
export function phraseDeDefaut(phrase) {
  const p = ' ' + norm(phrase).replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ') + ' ';
  const mots = p.trim().split(' ');
  return TOUS.some((m) => {
    const k = m.replace(/[^a-z0-9' ]+/g, ' ').trim();
    if (k.includes(' ')) return p.includes(' ' + k + ' ');
    return RACINES.has(k) ? mots.some((w) => w.startsWith(k)) : mots.includes(k);
  });
}
// (23 déc.) SANS lookbehind `(?<=…)` : Safari < 16.4 refuse de lire TOUT le fichier qui en contient un (audit-safari).
// Même découpe : après . ! ? … suivi d'espaces, ou à chaque saut de ligne.
const phrasesDe = (t) => String(t == null ? '' : t).replace(/([.!?…])\s+/g, '$1\n').split(/\n+/).map((x) => x.trim()).filter(Boolean);

// LE FILTRE DE SORTIE : `texte` produit par une IA ; `gardes` : les phrases de défaut qu'IL a gardées (ou tapées). Rend le texte
// sans aucune phrase de défaut non gardée (les sauts de ligne entre phrases conservés).
export function filtrerDefauts(texte, gardes = []) {
  const ok = new Set((Array.isArray(gardes) ? gardes : []).map((g) => norm(g).replace(/[.!?…\s]+$/, '')).filter(Boolean));
  const lignes = String(texte == null ? '' : texte).split('\n');
  const out = [];
  for (const l of lignes) {
    const ph = phrasesDe(l).filter((p) => !phraseDeDefaut(p) || ok.has(norm(p).replace(/[.!?…\s]+$/, '')) || [...ok].some((g) => norm(p).includes(g)));
    if (ph.length || !l.trim()) out.push(ph.join(' '));
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

// Ce qu'une IA a VU (sortie brute) ⇒ les défauts PROPOSÉS : un type net, une photo précise, une confiance ≥ le seuil.
// `lus` : [{ type, phrase, confiance, photo, zone? }] ; `nPhotos` : le nombre de photos. Rend [{ id, type, phrase, photo, zone, statut }].
export function defautsProposes(lus, nPhotos = 0, mode = 'normal') {
  const types = typesDefaut(mode), seuil = mode === 'critique' ? SEUIL_CRITIQUE : SEUIL_DEFAUT;
  const out = [];
  for (const d of Array.isArray(lus) ? lus : []) {
    if (!d || !types.includes(d.type)) continue;
    const c = Number(d.confiance); if (!Number.isFinite(c) || c < seuil) continue;
    const ph = Number(d.photo); if (!Number.isInteger(ph) || ph < 0 || ph >= nPhotos) continue;   // VU sur une photo précise
    const phrase = court(d.phrase, 90).replace(/[.!?…\s]+$/, ''); if (!phrase || !phraseDeDefaut(phrase)) continue;
    const z = d.zone && typeof d.zone === 'object' ? ['x', 'y', 'w', 'h'].map((k) => Number(d.zone[k])) : null;
    const zone = z && z.every((v) => Number.isFinite(v) && v >= 0 && v <= 1) && z[2] > 0 && z[3] > 0 ? { x: z[0], y: z[1], w: z[2], h: z[3] } : null;
    const id = d.type + ':' + ph + ':' + norm(phrase).slice(0, 24);
    if (out.some((x) => x.id === id)) continue;
    out.push({ id, type: d.type, phrase: phrase.charAt(0).toUpperCase() + phrase.slice(1), photo: ph, zone, statut: 'propose' });
    if (out.length >= 4) break;
  }
  return out;
}
// SON toucher : 'garde' | 'retire'.
export function deciderDefaut(defauts, id, statut) {
  return (Array.isArray(defauts) ? defauts : []).map((d) => (d.id === id && (statut === 'garde' || statut === 'retire') ? { ...d, statut } : d));
}
// Les phrases qui entrent dans le texte : les gardées seulement.
export const phrasesGardees = (defauts) => (Array.isArray(defauts) ? defauts : []).filter((d) => d && d.statut === 'garde').map((d) => d.phrase);
export const defautsEnAttente = (defauts) => (Array.isArray(defauts) ? defauts : []).filter((d) => d && d.statut === 'propose');
// Un défaut gardé (ou tapé) avec un état « neuf » : incohérent.
export function incoherenceEtat(etat, defauts, saisis = '') {
  const neuf = /^neuf/.test(norm(etat));
  return neuf && (phrasesGardees(defauts).length > 0 || !!court(saisis, 200));
}
