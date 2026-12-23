// ════════════════════════════════════════════════════════════════════════════
//  UN CODE IMPRIMÉ SUR L'ÉTIQUETTE ⇒ LA VENTE DE CETTE ÉTIQUETTE (17 nov., lot scan-bordereau-vente)
//
//  Julien (17 nov. au matin, en production) : « le scanner de bordereau ne marche pas, faut retrouver
//  l'article qu'il y a à l'intérieur ». Il avait imprimé un bordereau de VENTE Vinted et l'avait scanné.
//
//  MESURÉ (lecture seule, son dernier bordereau Mondial Relay du 16 nov. ; rien recopié ici) : l'étiquette
//  porte QUATRE codes-barres Code 128. Trois sont le MÊME, imprimés en grand (deux tournés) : une lettre puis
//  19 chiffres (« H 100452 0249… » en clair dessous) — il ne contient PAS le n° de suivi et n'est rangé nulle
//  part chez VRM. Le quatrième, plus petit et tourné sur le bord : 26 chiffres « 55… », dont les chiffres 3 à 10
//  sont le n° de suivi de l'e-mail. Le téléphone lit d'abord le grand ⇒ « pas un n° de suivi », à chaque fois.
//  Et une étiquette captée par l'extension (`harvest_{uid}_label_{tx}`) ne porte AUCUN n° de suivi rangé.
//
//  LA RÈGLE (une identité EXACTE, §5) : chaque code-barres de transporteur est imprimé EN CLAIR sous lui, sur
//  l'étiquette rangée pour SA transaction (`email_bord_{tx}`, `harvest_{uid}_label_{tx}` — reliées à la vente
//  par son n° de transaction). Un code lu qui n'est pas un n° de suivi connu est cherché, lettres et chiffres
//  seulement, dans le texte de ces étiquettes (le lecteur sans IA d'api/_lib/texte-pdf.js, celui du serveur) :
//    · UNE étiquette le porte ⇒ sa vente ;
//    · deux ou plus ⇒ la liste, il choisit (jamais l'une à sa place) ;
//    · aucune ⇒ rien, dit ; une étiquette illisible ⇒ « pas su », dit.
//  Un code trop court (< 10 signes) n'est jamais cherché : il pourrait être le morceau d'un autre.
//  Module PUR : l'app (src/App.jsx), le scanner et scripts/bancs/scan-bordereau-vente.cjs l'exécutent.
// ════════════════════════════════════════════════════════════════════════════
export const CODE_MIN = 10;
export const MAX_ETIQUETTES = 60;
export const PARALLELE = 4;

// Lettres et chiffres seulement, en majuscules (le texte sous un code-barres est souvent espacé par groupes).
export const normaliserCode = (s) => String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, '');
export const codeCherchable = (brut) => normaliserCode(brut).length >= CODE_MIN;

// Le texte d'une étiquette porte-t-il CE code ? (21 déc., scanner-colis — « jamais un contient », §5) Le code doit être ENTIER
// dans le texte : il commence et finit sur une limite (un signe qui n'est ni lettre ni chiffre, ou le bord du texte). Le texte
// en clair sous un code-barres est souvent imprimé par groupes (« H 100452 0249… ») : le code peut donc être une SUITE de
// morceaux voisins (lettres et chiffres) mis bout à bout — jamais un bout de morceau. Avant, `includes` sur le texte collé :
// un code pouvait être le milieu d'un n° plus long, ou finir au début du mot suivant (« …0249 » + « Mondial » collés).
export const morceauxEtiquette = (texte) => String(texte == null ? '' : texte).toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
export function etiquettePorte(texte, code) {
  const c = normaliserCode(code);
  if (c.length < CODE_MIN || texte == null) return false;
  const M = morceauxEtiquette(texte);
  for (let i = 0; i < M.length; i++) {
    if (!c.startsWith(M[i])) continue;
    let s = '';
    for (let j = i; j < M.length && s.length < c.length; j++) { s += M[j]; if (s === c) return true; if (!c.startsWith(s)) break; }
  }
  return false;
}

// (18 déc., lot scanner-colis) LES CODES-BARRES DE L'ÉTIQUETTE. Julien (18 déc.) : « j'ai scanné toutes mes ventes, Mondial
// Relay, Chronopost : aucune reconnue, alors que les bordereaux sont dans l'app ». MESURÉ (lecture seule, formes seulement) :
// la plupart des étiquettes captées par l'extension n'ont AUCUN n° de suivi rangé, et la valeur d'un code-barres n'est pas
// toujours écrite en clair dans le texte du PDF. Le PDF est donc aussi LU COMME UNE IMAGE, par le même lecteur que la caméra :
// chaque valeur de code-barres imprimée sur l'étiquette de CETTE transaction est une identité exacte.
//   · égalité de la valeur ENTIÈRE (lettres et chiffres, majuscules) avec le code scanné — jamais un « contient » ;
//   · ou le même n° de suivi tiré des deux par la même règle (`extraire`, src/scanColis.js `lireCodeColis`) ;
//   · une valeur de moins de CODE_MIN_EGAL signes ne désigne rien (un nombre court se retrouve partout).
export const CODE_MIN_EGAL = 8;
const suiviDe = (extraire, v) => { if (typeof extraire !== 'function') return ''; try { const l = extraire(v); return l && l.suivi ? normaliserCode(l.suivi) : ''; } catch (_) { return ''; } };
export function codesPortent(codes, code, { brut = '', suivi = '', extraire = null } = {}) {
  if (!Array.isArray(codes) || !codes.length) return false;
  const cibles = new Set([normaliserCode(code), normaliserCode(brut)].filter((x) => x.length >= CODE_MIN_EGAL));
  const s = normaliserCode(suivi);
  for (const d of codes) {
    const v = normaliserCode(d);
    if (v.length >= CODE_MIN_EGAL && cibles.has(v)) return true;
    if (s.length >= CODE_MIN_EGAL && suiviDe(extraire, d) === s) return true;
  }
  return false;
}
// La lecture d'une étiquette : une chaîne (le texte, comme avant) ou { texte, codes } ; null = pas lue.
const texteDe = (l) => (typeof l === 'string' ? l : l && typeof l.texte === 'string' ? l.texte : '');
const codesDe = (l) => (l && typeof l === 'object' && Array.isArray(l.codes) ? l.codes : []);
export const lecturePorte = (l, code, opts = {}) => etiquettePorte(texteDe(l), code) || codesPortent(codesDe(l), code, opts);

// `candidats` : [{ cle, ... }] ; `lireTexte(candidat)` ⇒ Promise<string | { texte, codes } | null> (null = étiquette pas lue).
// `opts` : { brut, suivi, extraire } (le code tel que lu, le n° de suivi qu'on en a tiré, la règle qui le tire).
// Rend { etat: 'un' | 'plusieurs' | 'aucun' | 'pasSu', trouves, pasLus }.
export async function chercherCodeDansEtiquettes(code, candidats, lireTexte, { parallele = PARALLELE, brut = '', suivi = '', extraire = null } = {}) {
  const c = normaliserCode(code);
  const porteurs = [c, normaliserCode(brut)].some((x) => x.length >= CODE_MIN_EGAL) || normaliserCode(suivi).length >= CODE_MIN_EGAL;
  if (c.length < CODE_MIN && !porteurs) return { etat: 'aucun', trouves: [], pasLus: 0 };
  const liste = (Array.isArray(candidats) ? candidats : []).slice(0, MAX_ETIQUETTES);
  const trouves = []; let pasLus = 0; let i = 0;
  const suivant = async () => {
    while (i < liste.length) {
      const x = liste[i++];
      let t = null; try { t = await lireTexte(x); } catch (_) { t = null; }
      if (t == null) { pasLus++; continue; }
      if (lecturePorte(t, c, { brut, suivi, extraire })) trouves.push(x);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(parallele, liste.length)) }, suivant));
  if (trouves.length === 1) return { etat: 'un', trouves, pasLus };
  if (trouves.length > 1) return { etat: 'plusieurs', trouves, pasLus };
  return { etat: pasLus ? 'pasSu' : 'aucun', trouves: [], pasLus };
}
