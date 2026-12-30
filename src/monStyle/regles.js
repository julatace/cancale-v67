// ════════════════════════════════════════════════════════════════════════════
//  « MON STYLE » — LA RÈGLE (30 déc. 2026, lot creation-parfaite)
//  Julien : « il faudrait qu'on puisse envoyer des exemples pour que l'IA puisse apprendre ». Ses EXEMPLES (ses annonces déjà
//  lues, ou ce qu'il colle) deviennent des MODÈLES : chaque exemple, ses faits remplacés par des cases ({marque}, {modele},
//  {taille}, {couleur}, {etat}, {matiere}). Tout le reste est à LUI et reste tel quel : l'ordre, les séparateurs, les emoji, les
//  phrases fixes (« envoi rapide »), les hashtags, la longueur du titre.
//  ⚠️ JAMAIS UN FAIT INVENTÉ : une case sans valeur (taille pas sue) n'écrit rien — son mot (titre) ou sa ligne (description)
//  saute et le manque est NOMMÉ (`manque`). Une ligne propre à UN exemple (« petite tache au talon ») n'est jamais recopiée ; un
//  chiffre fixe hors case non plus (« 90 » d'un autre modèle). Aucune IA, aucun réseau : module PUR (le banc et l'audit l'exécutent).
// ════════════════════════════════════════════════════════════════════════════
export const CHAMPS_STYLE = Object.freeze(['marque', 'modele', 'taille', 'couleur', 'etat', 'matiere']);
export const MIN_EXEMPLES = 1, MAX_EXEMPLES = 10, TITRE_MAX = 100;
const s = (v) => String(v == null ? '' : v).trim();
const sansAccent = (x) => s(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const echap = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Les couleurs (et leurs accords) et les états, tels qu'un vendeur les écrit.
const COULEURS = { Blanc: ['blanches', 'blanche', 'blancs', 'blanc', 'white'], Noir: ['noires', 'noire', 'noirs', 'noir', 'black'], Gris: ['grises', 'grise', 'gris', 'grey', 'gray'],
  Beige: ['beiges', 'beige'], Bleu: ['bleues', 'bleue', 'bleus', 'bleu', 'blue', 'navy'], Rouge: ['rouges', 'rouge', 'red'], Vert: ['vertes', 'verte', 'verts', 'vert', 'green'],
  Rose: ['roses', 'rose', 'pink'], Marron: ['marrons', 'marron', 'brown'], Multicolore: ['multicolores', 'multicolore'] };
const ETATS = ['neuf avec étiquette', 'neuf sans étiquette', 'neuves avec étiquette', 'neuves sans étiquette', 'très bon état', 'tres bon etat', 'bon état', 'bon etat', 'satisfaisant', 'neuves', 'neuve', 'neufs', 'neuf'];
// Une phrase générale (jamais un fait de l'article) : gardée même vue dans un seul exemple.
const GENERALE = /(^|[^\p{L}])(envoi|exp[ée]di|rapide|soign|colis|emball|question|h[ée]sit|dispo|lot\b|remise|r[ée]duc|achat|fumeur|animaux|authenti|100\s?%|original|merci|n[ée]goci|offre|livr|mondial|relais|suivi|bundle|ship|fast|smoke|pets?\b|thank)/iu;
const CASE = /\{(marque|modele|taille|couleur|etat|matiere|#marque|#modele)\}/g;

// Trouver un fait dans un texte : [début, fin, texte trouvé] ou null.
function trouver(texte, champ, fait, marques, estTitre = false) {
  const t = texte;
  const chercher = (mots) => { let best = null; for (const m of mots) { if (!s(m)) continue; const r = new RegExp('(^|[^\\p{L}\\p{N}])(' + echap(s(m)) + ')(?=$|[^\\p{L}\\p{N}])', 'iu'); const x = r.exec(t); if (x) { const d = x.index + x[1].length; if (!best || x[2].length > best[2].length) best = [d, d + x[2].length, x[2]]; } } return best; };
  if (champ === 'taille') {
    if (s(fait)) { const v = s(fait).replace(',', '[.,]'); const r = new RegExp('(?:^|[^\\d])(' + v + ')(?![\\d])'); const x = r.exec(t); if (x) { const d = x.index + x[0].indexOf(x[1]); return [d, d + x[1].length, x[1]]; } return null; }
    const x = /(?:taille|pointure|size|eu|t\.?)\s*:?\s*(\d{2}(?:[.,]5)?)(?!\d)/i.exec(t); if (x) { const d = x.index + x[0].lastIndexOf(x[1]); return [d, d + x[1].length, x[1]]; }
    // Un titre écrit souvent la pointure seule (« Jordan 1 Mid 44 ») : la DERNIÈRE de 35 à 49, jamais collée à d'autres chiffres.
    if (estTitre) { let y = null; const r = /(^|[^\d.,])((?:3[5-9]|4\d)(?:[.,]5)?)(?![\d])/g; let z; while ((z = r.exec(t))) y = [z.index + z[1].length, z.index + z[1].length + z[2].length, z[2]]; return y; }
    return null;
  }
  if (champ === 'couleur') { const mots = s(fait) ? (COULEURS[s(fait)] || [s(fait)]) : Object.values(COULEURS).flat(); return chercher(mots); }
  if (champ === 'etat') return chercher(s(fait) ? [s(fait), ...ETATS.filter((e) => sansAccent(e).startsWith(sansAccent(fait).slice(0, 4)))] : ETATS);
  if (champ === 'marque') return chercher(s(fait) ? [s(fait)] : marques);
  return s(fait) ? chercher([s(fait)]) : null;
}

// Un exemple ({ titre, description, faits? }) ⇒ { titre, description } en modèles (cases à la place des faits), et les faits trouvés.
export function modeleDe(ex, { marques = [] } = {}) {
  const f0 = (ex && ex.faits) || {};
  const faits = {};
  const remplacer = (texte, estTitre) => {
    let t = s(texte); if (!t) return '';
    // Les hashtags d'abord (#nike, #airmax90) : une case s'ils redisent un fait.
    t = t.replace(/#([\p{L}\p{N}_]+)/gu, (m, h) => { const k = sansAccent(h).replace(/[^a-z0-9]/g, '');
      if (faits.marque && k === sansAccent(faits.marque).replace(/[^a-z0-9]/g, '')) return '{#marque}';
      if (faits.modele && k === sansAccent(faits.modele).replace(/[^a-z0-9]/g, '')) return '{#modele}'; return m; });
    // Le modèle EN DERNIER : sans modèle connu, ce qui reste entre la marque et le fait suivant (titre) l'est.
    for (const c of ['marque', 'etat', 'couleur', 'taille', 'matiere', 'modele']) {
      const v = s(f0[c]) || faits[c] || '';
      for (let n = 0; n < 4 && !(c === 'modele' && !v); n++) {
        const r = trouver(t, c, v, marques, estTitre); if (!r) break;
        if (!faits[c]) faits[c] = c === 'taille' ? r[2].replace('.', ',') : r[2];
        const min = r[2] === r[2].toLowerCase() && r[2] !== r[2].toUpperCase();
        t = t.slice(0, r[0]) + '{' + c + '}' + t.slice(r[1]);
        if (min && (c === 'couleur' || c === 'etat')) faits['min_' + c] = true;
      }
      // Le titre : sans modèle connu, ce qui suit la marque jusqu'au fait suivant EST le modèle.
      if (estTitre && c === 'modele' && !v && faits.marque) {
        const x = /\{marque\}\s+([^{#|·•\-–—/]+?)(?=\s*(\{|#|\||·|•|-|–|—|\/|$))/u.exec(t);
        if (x && s(x[1]) && !/^\d{2}([.,]5)?$/.test(s(x[1]))) { faits.modele = s(x[1]); t = t.replace(x[0], '{marque} {modele}'); }
      }
    }
    return t;
  };
  const titre = remplacer(ex && ex.titre, true);
  const description = remplacer(ex && ex.description, false);
  return { titre, description, faits };
}

const lignes = (t) => String(t || '').split(/\r?\n/);
const champsDe = (t) => [...String(t || '').matchAll(CASE)].map((m) => m[1]);
const normLigne = (l) => sansAccent(l).replace(/\s+/g, ' ').trim();

// SES exemples ⇒ SON style : { n, titre, description, longueurTitre, emoji, hashtags } ou null (aucun exemple utilisable).
export function analyserStyle(exemples, { marques = [] } = {}) {
  const ex = (Array.isArray(exemples) ? exemples : []).filter((e) => e && (s(e.titre) || s(e.description))).slice(0, MAX_EXEMPLES);
  if (!ex.length) return null;
  const mods = ex.map((e) => modeleDe(e, { marques }));
  // Le titre : le modèle qui porte le plus de cases, puis le plus fréquent (même suite de cases).
  const sig = (t) => champsDe(t).join('>');
  const comptes = {}; for (const m of mods) if (m.titre) comptes[sig(m.titre)] = (comptes[sig(m.titre)] || 0) + 1;
  const titres = mods.filter((m) => m.titre).sort((a, b) => (comptes[sig(b.titre)] - comptes[sig(a.titre)]) || (champsDe(b.titre).length - champsDe(a.titre).length));
  // Un mot fixe avec un chiffre n'est jamais gardé (« 90 » d'un autre modèle).
  const titre = titres.length ? titres[0].titre.split(/(\s+)/).filter((w) => !(/\d/.test(w.replace(CASE, '')))).join('').replace(/\s{2,}/g, ' ').trim() : '';
  const longueurTitre = Math.min(TITRE_MAX, Math.max(...ex.map((e) => s(e.titre).length), 0) || TITRE_MAX);
  // La description : le modèle dont les lignes se retrouvent le plus chez les autres ; une ligne sans case n'est gardée que vue
  // dans DEUX exemples, ou générale (« envoi rapide ») — jamais un détail propre à une paire.
  const descs = mods.filter((m) => s(m.description));
  const vues = {}; for (const m of descs) for (const l of new Set(lignes(m.description).map(normLigne).filter(Boolean))) vues[l] = (vues[l] || 0) + 1;
  const score = (m) => lignes(m.description).reduce((a, l) => a + (vues[normLigne(l)] > 1 ? 2 : 0) + champsDe(l).length, 0);
  const choisie = descs.sort((a, b) => score(b) - score(a))[0];
  const description = choisie ? lignes(choisie.description).filter((l) => {
    if (!s(l)) return true;
    const fixe = l.replace(CASE, '');
    if (champsDe(l).length) return !/\d/.test(fixe.replace(/[#][\p{L}\p{N}_]+/gu, ''));
    if (/\d/.test(fixe) && !GENERALE.test(fixe)) return false;
    // Une ligne de hashtags est SA signature (#sneakers #streetwear) : gardée.
    return vues[normLigne(l)] > 1 || GENERALE.test(l) || /^\s*(#[\p{L}\p{N}_]+[\s,]*)+$/u.test(l);
  }).join('\n').replace(/\n{3,}/g, '\n\n').trim() : '';
  const tout = ex.map((e) => s(e.titre) + ' ' + s(e.description)).join(' ');
  return { v: 1, n: ex.length, titre, description, longueurTitre, minuscules: mods.some((m) => m.faits.min_couleur || m.faits.min_etat), emoji: /\p{Extended_Pictographic}/u.test(tout), hashtags: /#[\p{L}\p{N}_]+/u.test(tout) };
}

const valeur = (c, f, style) => {
  if (c === '#marque' || c === '#modele') { const v = s(f[c.slice(1)]); return v ? '#' + sansAccent(v).replace(/[^a-z0-9]/g, '') : ''; }
  const v = s(f[c]); if (!v) return '';
  return (c === 'couleur' || c === 'etat') && style && style.min ? v.toLowerCase() : v;
};
// Remplir un modèle. Rend { texte, manque: [champs sans valeur] }.
function remplir(modele, f, { parLigne = false, style = null } = {}) {
  const manque = new Set();
  const remplitUn = (t) => t.replace(CASE, (m, c) => { const v = valeur(c, f, style); if (!v) manque.add(c.replace('#', '')); return v; });
  if (!parLigne) {
    // Un mot qui porte une case sans valeur saute EN ENTIER (« T{taille} »), et son étiquette juste avant (« Taille {taille} »).
    const mots = String(modele || '').split(/(\s+)/).map((w) => { if (!/\{/.test(w)) return w; const avant = manque.size; const r = remplitUn(w); return manque.size > avant ? '\u0000' : r; });
    for (let i = 0; i < mots.length; i++) if (mots[i] === '\u0000') { for (let j = i - 1; j >= 0; j--) { if (/^\s*$/.test(mots[j])) continue; if (/^(taille|pointure|size|eu|t\.?|:)$/i.test(mots[j])) mots[j] = ''; break; } mots[i] = ''; }
    return { texte: mots.join('').replace(/\s{2,}/g, ' ').replace(/\s+([,.;:!?])/g, '$1').replace(/^[\s\-–—|·•,]+|[\s\-–—|·•,]+$/g, '').trim(), manque: [...manque] };
  }
  const out = [];
  for (const l of lignes(modele)) { const avant = manque.size; const r = remplitUn(l); if (manque.size > avant && champsDe(l).some((c) => !valeur(c, f, style))) continue; out.push(r); }
  return { texte: out.join('\n').replace(/\n{3,}/g, '\n\n').trim(), manque: [...manque] };
}

// Les FAITS de l'article ({ marque, modele, taille, couleur, etat, matiere, defauts }) écrits dans SON style.
// Rend { titre, description, manque: ['taille', …], par: 'style' } ou null (aucun style).
export function ecrireDansSonStyle(faits, style) {
  if (!style || !(s(style.titre) || s(style.description))) return null;
  const f = Object.fromEntries(Object.entries(faits || {}).map(([k, v]) => [k, s(v)]));
  const min = !!style.minuscules;
  const T = remplir(style.titre, f, { style: { min } });
  let titre = T.texte;
  // La longueur de SES titres est un repère (dit, jamais une coupe) : seule la limite du site coupe, au mot.
  const max = TITRE_MAX;
  if (titre.length > max) { const m = titre.slice(0, max + 1).split(' '); m.pop(); titre = m.join(' ').replace(/[\s\-–—|·•,]+$/, ''); }
  const D = remplir(style.description, f, { parLigne: true, style: { min } });
  let description = D.texte;
  // Les défauts qu'IL a écrits se disent TOUJOURS (jamais cachés par un modèle qui n'en parle pas).
  if (s(f.defauts) && !description.includes(s(f.defauts))) description = description ? description.replace(/\n(?=[^\n]*$)/, '\n' + s(f.defauts) + '\n') : s(f.defauts);
  if (s(f.defauts) && !description.includes(s(f.defauts))) description = description + '\n' + s(f.defauts);
  const manque = [...new Set([...T.manque, ...D.manque])].filter((c) => CHAMPS_STYLE.includes(c));
  return { titre, description: description.trim(), manque, par: 'style' };
}

// Une réponse de l'IA du navigateur n'est prise que si elle n'INVENTE rien : chaque chiffre vient des faits, aucune autre
// marque connue, aucune couleur ni aucun état autres que les siens. Sinon null (on garde la règle).
export function reponseSure(rep, faits, { marques = [] } = {}) {
  if (!rep || typeof rep !== 'object') return null;
  const titre = s(rep.titre).slice(0, TITRE_MAX), description = s(rep.description).slice(0, 5000);
  if (!titre && !description) return null;
  const f = Object.fromEntries(Object.entries(faits || {}).map(([k, v]) => [k, s(v)]));
  const tout = titre + '\n' + description;
  const chiffresOk = new Set(Object.values(f).join(' ').match(/\d+(?:[.,]\d+)?/g) || []);
  for (const n of tout.match(/\d+(?:[.,]\d+)?/g) || []) if (!chiffresOk.has(n) && !chiffresOk.has(n.replace('.', ',')) && !chiffresOk.has(n.replace(',', '.'))) return null;
  for (const m of marques) if (s(m) && sansAccent(m) !== sansAccent(f.marque) && !sansAccent(f.modele).includes(sansAccent(m)) && new RegExp('(^|[^\\p{L}])' + echap(sansAccent(m)) + '($|[^\\p{L}])', 'u').test(sansAccent(tout))) return null;
  for (const [c, mots] of Object.entries(COULEURS)) if (c !== f.couleur && c !== f.couleur2 && mots.some((w) => new RegExp('(^|[^\\p{L}])' + w + '($|[^\\p{L}])', 'iu').test(tout))) return null;
  return { titre, description, manque: [], par: 'ia' };
}

// LA PORTE (une ligne : la règle d'offre se décidera ici, Julien n'a pas encore tranché). Aujourd'hui : partout où l'IA de VRM
// l'est déjà (`iaPermise`, la porte de src/iaNavigateur.js), et la règle sans IA pour tous.
export const monStylePermis = ({ iaPermise = false } = {}) => ({ regles: true, ia: !!iaPermise });

// Ce qui est rangé (`vrm_mon_style`, synchronisé avec SON compte) : { v, exemples: [{ titre, description, source, id? }], style, valide, at }.
// Rien ne sert tant qu'il n'a pas VALIDÉ (« Voici ton style » → « C'est mon style »).
export const styleValide = (x) => (x && x.v === 1 && x.valide === true && x.style && (s(x.style.titre) || s(x.style.description)) ? x.style : null);
export function rangerStyle(exemples, { marques = [], valide = false, maintenant = new Date().toISOString() } = {}) {
  const ex = (Array.isArray(exemples) ? exemples : []).filter((e) => e && (s(e.titre) || s(e.description))).slice(0, MAX_EXEMPLES)
    .map((e) => ({ titre: s(e.titre).slice(0, 200), description: s(e.description).slice(0, 3000), source: e.source === 'annonce' ? 'annonce' : 'saisi', ...(e.id ? { id: String(e.id) } : {}),
      ...(e.faits ? { faits: Object.fromEntries(CHAMPS_STYLE.filter((k) => s(e.faits[k])).map((k) => [k, s(e.faits[k])])) } : {}) }));
  return { v: 1, exemples: ex, style: analyserStyle(ex, { marques }), valide: !!valide, at: maintenant };
}
