// ════════════════════════════════════════════════════════════════════════════
//  RÉÉCRIRE LE TITRE ET LA DESCRIPTION À LA REPUBLICATION (26 déc. 2026, demande écrite de Julien) — LA RÈGLE PURE
// ════════════════════════════════════════════════════════════════════════════
//  Suite de src/republier/reecritureIA.js (le titre, 22 déc.) : la même garde du titre (`titreSur`), et la DESCRIPTION. L'app
//  l'importe, l'extension en porte la copie empaquetée (bloc <gardes-app>). L'IA n'apporte que des MOTS, jamais un FAIT :
//   · seulement à partir de ce qui est écrit : aucun nombre, lien, contact, prix, emoji, couleur, matière ni promesse
//     (« neuf », « jamais porté », « authentique », « sans défaut ») absent de l'ancien texte ;
//   · un DÉFAUT SIGNALÉ ne disparaît jamais : ses phrases, celles de l'état, de la taille et la référence (N°) sont reprises
//     TELLES QUELLES si l'IA ne les a pas gardées mot pour mot ;
//   · une sortie hors garde ⇒ rien n'est proposé : l'ancien texte part. Module sans IA ni réseau.
// ════════════════════════════════════════════════════════════════════════════
import { titreSur, TITRE_MAX } from './reecritureIA.js';
import { phraseDeDefaut } from '../publier/defauts.js';
import { COULEUR_VERS_LBC } from '../correspondances.js';

export const DESCRIPTION_IA_MAX = 3000;
const plat = (t) => String(t == null ? '' : t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const mots = (t) => plat(t).split(/[^a-z0-9]+/).filter(Boolean);
const nombres = (t) => (String(t || '').match(/\d+(?:[.,]\d+)?/g) || []).map((n) => n.replace(',', '.'));
const aDefaut = (t) => phraseDeDefaut(t) || /\b(manque\w*|missing|falta|manca|fehlt|sans (la )?boite|repar\w*|recoll\w*|marques? d|signes? d)\b/.test(plat(t));
const phrases = (ligne) => ligne.replace(/([.!?…])\s+/g, '$1\n').split('\n');   // sans lookbehind (audit-safari)
const RE_FAIT = /\b(etat|condition|estado|condizion|zustand|taille|pointure|size|talla|taglia|misura|gr(o|oss)e|eu|fr|cm)\b/;
const RE_REF = /\b(n°|nº|ref|vrm)\b|n°\s*\w+/i;
// Les phrases à garder telles quelles : défaut, état, taille, référence. Une ligne d'abord, puis ses phrases.
export function phrasesAGarder(origine) {
  const out = [];
  for (const ligne of String(origine || '').replace(/\r/g, '').split('\n')) for (const p of phrases(ligne)) {
    const t = p.trim(); if (!t) continue;
    if (aDefaut(t)) out.push({ t, k: 'defaut' }); else if (RE_REF.test(t)) out.push({ t, k: 'reference' }); else if (RE_FAIT.test(plat(t))) out.push({ t, k: 'fait' });
  }
  return out;
}
const PROMESSES = /\b(neufs?|neuves?|new|nuev[oa]s?|nuov[oaie]|neuwertig|jamais porte\w*|never worn|authenti\w*|original\w*|garanti\w*|parfait\w*|perfect\w*|perfett\w*|impeccable\w*|sans (aucun )?defaut|no flaws?|rare\w*|collector|limited|limitee?s?)\b/g;
// Couleurs et matières (5 langues) : un mot de cette liste absent de l'ancien texte est une caractéristique inventée.
const LEXIQUE = [...new Set([...Object.keys(COULEUR_VERS_LBC), ...('cuir daim toile synthetique mesh nubuck caoutchouc coton laine polyester soie lin velours denim cachemire viscose nylon satin fourrure dentelle '
  + 'leather suede canvas rubber cotton wool silk linen velvet cashmere fur lace black white grey gray blue red green pink brown yellow purple orange '
  + 'cuero ante lona goma algodon lana seda lino terciopelo negro blanco gris azul rojo verde rosa marron amarillo '
  + 'pelle camoscio tela gomma cotone seta velluto nero bianco grigio blu rosso marrone giallo '
  + 'leder wildleder gummi baumwolle wolle seide leinen samt schwarz weiss grau blau rot grun braun gelb').split(' ')].map(plat))].filter((m) => m.length >= 3);
// Rien d'ajouté : rend la raison du refus, ou ''.
export function ajoutInvente(texte, origine) {
  const t = String(texte || ''), o = plat(origine);
  if (/https?:|www\.|@|\b[\w-]+\.(?:com|fr|net|org|io)\b/i.test(t)) return 'lien';
  if (/€|\$|£|\beur(?:os?)?\b/i.test(t) && !/€|\$|£|\beur(?:os?)?\b/i.test(String(origine || ''))) return 'prix';
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(t) && !/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(String(origine || ''))) return 'emoji';
  const avant = new Set(nombres(origine)); if (nombres(t).some((n) => !avant.has(n))) return 'nombre';
  for (const m of plat(t).match(PROMESSES) || []) if (!o.includes(m)) return 'promesse';
  const l = new Set(mots(t)); for (const m of LEXIQUE) if ((m.includes(' ') ? plat(t).includes(m) : l.has(m)) && !o.includes(m)) return 'caracteristique';
  if (aDefaut(t) && !aDefaut(origine)) return 'defaut';
  return '';
}
// La description proposée, sûre ; '' ⇒ l'ancienne part. Les phrases à garder absentes de la proposition sont remises telles quelles.
export function descriptionSure(propose, origine) {
  const o = String(origine || '').replace(/\r/g, '').trim();
  let t = String(propose == null ? '' : propose).replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  if (o.length < 5 || t.length < 20) return '';
  if (ajoutInvente(t, o)) return '';
  const reste = phrasesAGarder(o).filter((p) => !t.includes(p.t)).map((p) => p.t);
  if (reste.length) t = `${t}\n\n${[...new Set(reste)].join('\n')}`;
  const avant = new Set(nombres(t)); if (nombres(o).some((n) => !avant.has(n))) return '';   // un nombre d'avant perdu (mesure, année…)
  if (t.length > DESCRIPTION_IA_MAX || plat(t) === plat(o)) return '';
  return t;
}
// Le titre : la garde du 22 déc., et ses nombres (la taille) et ses mots de défaut gardés.
export function titreRepubSur(propose, origine, opts = {}) {
  const t = titreSur(propose, origine, opts); if (!t || ajoutInvente(t, origine)) return '';
  const a = new Set(nombres(t)); if (nombres(origine).some((n) => !a.has(n))) return '';
  return aDefaut(origine) && !aDefaut(t) ? '' : t;
}
// La sortie de l'IA ⇒ { titre, description } (chacun '' si l'ancien doit partir), ou null (rien d'utilisable).
export function reecritureSure(brut, { titre = '', description = '', marque = '' } = {}) {
  let o = brut;
  if (typeof o === 'string') { const a = o.indexOf('{'), b = o.lastIndexOf('}'); if (a < 0 || b <= a) return null; try { o = JSON.parse(o.slice(a, b + 1)); } catch (_) { return null; } }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const r = { titre: titreRepubSur(o.titre, titre, { marque }), description: descriptionSure(o.description, description) };
  return r.titre || r.description ? r : null;
}
// CE QUI PART, jugé AU DÉPART de chaque article : `texte` : { titre?, description?, titreAvant, descriptionAvant } — l'annonce a
// changé depuis l'aperçu ⇒ l'ancien texte part (rien d'écrit sur une base qui n'est plus la bonne). SA version modifiée part telle quelle.
export function texteQuiPart(texte, { titre = '', description = '' } = {}) {
  const x = texte && typeof texte === 'object' ? texte : {}; const n = (t) => String(t == null ? '' : t).replace(/\r/g, '').replace(/\s+/g, ' ').trim();
  const t = n(x.titre), d = String(x.description == null ? '' : x.description).replace(/\r/g, '').trim();
  return { titre: t && t.length <= 100 && n(x.titreAvant) === n(titre) ? t : '', description: d.length >= 5 && d.length <= 5000 && n(x.descriptionAvant) === n(description) ? d : '' };
}
export const SCHEMA_REECRITURE = Object.freeze({ type: 'object', properties: { titre: { type: 'string', maxLength: TITRE_MAX }, description: { type: 'string', maxLength: 1500 } }, required: ['titre', 'description'], additionalProperties: false });
