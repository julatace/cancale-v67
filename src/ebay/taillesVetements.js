// ════════════════════════════════════════════════════════════════════════════
//  LA TAILLE D'UN VÊTEMENT, POSÉE DANS LA CARACTÉRISTIQUE « TAILLE » D'eBAY (23 déc. 2026, lot ebay-huit)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « les vendeurs vendent des ARTICLES de tout type, pas seulement des chaussures ». Les pointures ont leurs tables par
// marque (./pointures.js) ; un VÊTEMENT n'en a aucune ici, exprès :
//   • une taille en LETTRES (XS, S, M, L, XL, XXL…) est la même partout : elle se pose telle quelle ;
//   • une taille de jean en POUCES (W32 L34) est la même partout : elle se pose telle quelle ;
//   • une taille en CHIFFRES (36, 38, 40…) change de sens selon le pays ET la marque (FR 38 = IT 42 = UK 10 = US 6 chez les
//     unes, pas chez les autres) : AUCUNE conversion — elle n'est posée que dans une caractéristique qui dit SON système
//     (« Taille FR »…) ou en texte libre telle qu'écrite ; dans une liste fermée d'eBay sans système, rien (« — »).
//   • Vinted écrit souvent « M / 38 / 10 » : la LETTRE est prise (la seule certaine) ; les chiffres ne sont jamais recopiés
//     dans une liste fermée.
// Jamais inventée : une caractéristique qu'on ne sait pas remplir reste VIDE et `raison` dit pourquoi.
// Module PUR, exécuté par scripts/audit-ebay-surveiller.cjs.
// ════════════════════════════════════════════════════════════════════════════

const LETTRES = ['XXXS', 'XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'XXXXL'];
const plat = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
// « 2XL » = « XXL », « 3XL » = « XXXL ».
export function lettreNormale(t) {
  const s = String(t || '').toUpperCase().replace(/\s+/g, '');
  const m = /^([2-4])XL$/.exec(s);
  if (m) return 'X'.repeat(Number(m[1])) + 'L';
  const n = /^([2-3])XS$/.exec(s);
  if (n) return 'X'.repeat(Number(n[1])) + 'S';
  return LETTRES.includes(s) ? s : null;
}
// Une caractéristique de TAILLE DE VÊTEMENT (pas une pointure) d'après son NOM.
const MOT_POINTURE = /(pointure|shoe|schuh|scarp|zapat|calzad)/;
const MOT_TAILLE = /^(taille|size|gr(o|ö)(ss|ß)e|talla|taglia)\b/;
export const estTailleVetement = (nom) => { const n = plat(nom); return MOT_TAILLE.test(n) && !MOT_POINTURE.test(n); };
const systemeNom = (nom) => { const m = /(^|[^a-z])(fr|eu|it|uk|us|de)([^a-z]|$)/i.exec(String(nom || '')); return m ? m[2].toUpperCase() : ''; };

// Ce qu'on lit d'une taille écrite : { lettre, jean: { w, l } | null, nombre, unique, texte }.
export function lireTailleVetement(texte) {
  const brut = String(texte == null ? '' : texte).trim();
  if (!brut) return null;
  if (/^(tu|taille unique|one size|os|unique)$/i.test(brut)) return { lettre: null, jean: null, nombre: null, unique: true, texte: brut };
  const jean = /W\s*(\d{2})\s*(?:[\/x ]\s*)?(?:L\s*(\d{2}))?/i.exec(brut);
  const morceaux = brut.split(/\s*[\/|]\s*/).map((x) => x.trim()).filter(Boolean);
  const lettre = morceaux.map(lettreNormale).find(Boolean) || null;
  const nombres = morceaux.map((x) => (/^\d{1,3}([.,]5)?$/.test(x) ? Number(x.replace(',', '.')) : null)).filter((x) => x != null);
  return { lettre, jean: jean ? { w: Number(jean[1]), l: jean[2] ? Number(jean[2]) : null } : null, nombre: nombres.length === 1 && !lettre ? nombres[0] : null, unique: false, texte: brut };
}

// La valeur à poser dans UNE caractéristique de taille de vêtement : { valeur, raison } — `valeur: ''` si rien de sûr.
// `sysTaille` : le système dans lequel la taille en chiffres a été écrite (ex. 'FR' sur Vinted.fr), sinon ''.
export function valeurTailleVetement(attribut, texte, { sysTaille = '' } = {}) {
  if (!attribut || !estTailleVetement(attribut.nom)) return { valeur: '', raison: 'pas-taille' };
  const t = lireTailleVetement(texte);
  if (!t) return { valeur: '', raison: 'vide' };
  const liste = Array.isArray(attribut.valeurs) ? attribut.valeurs.map(String) : [];
  const fermee = liste.length > 0 && attribut.mode === 'SELECTION_ONLY';
  const dansListe = (v) => { if (!liste.length) return v; const ok = liste.filter((x) => plat(x) === plat(v) || lettreNormale(x) === v); return ok.length === 1 ? ok[0] : ''; };
  let voulu = '', raison = '';
  if (t.unique) { voulu = liste.length ? (liste.find((x) => /unique|one size|einheits|unica|única/i.test(x)) || '') : t.texte; raison = voulu ? '' : 'unique-absente'; }
  else if (t.lettre) { voulu = dansListe(t.lettre); raison = voulu ? '' : 'hors-liste'; }
  else if (t.jean) { const v = 'W' + t.jean.w + (t.jean.l ? ' L' + t.jean.l : ''); voulu = fermee ? dansListe(v) : v; raison = voulu ? '' : 'hors-liste'; }
  else if (t.nombre != null) {
    const sysA = systemeNom(attribut.nom), sysT = String(sysTaille || '').toUpperCase();
    // Un nombre ne va que là où le système est LE SIEN (ou en texte libre sans système, tel qu'écrit) : jamais converti.
    if (sysA && sysT && sysA === sysT) { voulu = fermee ? dansListe(String(t.nombre)) : String(t.nombre); raison = voulu ? '' : 'hors-liste'; }
    else if (!sysA && !fermee) { voulu = t.texte; }
    else raison = 'chiffre-sans-table';
  } else raison = 'illisible';
  if (voulu && attribut.longueurMax && voulu.length > attribut.longueurMax) return { valeur: '', raison: 'trop-long' };
  return { valeur: voulu, raison: voulu ? '' : raison };
}
