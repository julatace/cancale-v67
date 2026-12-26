// ══════════════════════════════════════════════════════════════════════════════
// LE TUTO « RELIER MA BOÎTE », ANIMÉ ET LU À VOIX HAUTE (13 déc., lot tuto-boite) — partie pure
// ══════════════════════════════════════════════════════════════════════════════
// Julien, 13 déc. : « faire un tuto hyper incroyable avec une voix off, une description, vraiment quelque
// chose de parfait, de simple, de compréhensible, pour que tout le monde puisse parfaitement relier sa
// boîte mail ». Le tuto JOUE les étapes du parcours (src/relierMaBoite.js, les MÊMES scènes dessinées et
// les MÊMES textes) : une souris glisse jusqu'à la bonne ligne, touche, l'adresse s'écrit, la case se coche.
//
// ⚠️ La voix est celle du NAVIGATEUR (speechSynthesis, src/voixOff.js) : gratuite, locale, aucune clé (§2.9).
// ⚠️ Rien n'est lu ni écrit ici : ce fichier dit les chapitres, le texte à dire et la durée d'un chapitre.
// ══════════════════════════════════════════════════════════════════════════════
import { ETAPES_MESSAGERIE, messagerieDuParcours } from './relierMaBoite.js';

// Les chapitres d'un tuto : l'idée (la copie qui part de ta boîte vers VRM), l'adresse VRM, les étapes de
// SA messagerie, l'e-mail d'essai, puis « À toi ». Une messagerie inconnue ⇒ les étapes génériques.
export function chapitresTuto(messagerie) {
  const m = messagerieDuParcours(messagerie) || 'inconnue';
  const etapes = ETAPES_MESSAGERIE[m].map((e, i) => ({ id: `${m}.${i + 1}`, k: 'etape', cle: e.cle, scene: e.scene, geste: e.geste }));
  return [
    { id: 'idee', k: 'idee', cle: 'tuto.idee' },
    { id: 'adresse', k: 'adresse', cle: 'tuto.adresse' },
    ...etapes,
    { id: 'essai', k: 'essai', cle: 'tuto.essai' },
    { id: 'fin', k: 'fin', cle: 'tuto.fin' },
  ];
}

// Ce que la voix DIT : la phrase écrite, sans les signes qu'une voix lit mal (⚙︎, →, guillemets, « · »).
//   roue   le mot pour ⚙︎ dans la langue (« la roue dentée »)
//   puis   le mot pour → (« puis »)
export function texteAParler(texte, { roue = '', puis = ',' } = {}) {
  let t = String(texte || '');
  t = t.replace(/\u2699\uFE0F?\uFE0E?/g, ` ${roue} `);
  t = t.replace(/\s*→\s*/g, ` ${puis} `);
  t = t.replace(/[«»“”„"]/g, ' ').replace(/\s·\s/g, ', ');
  t = t.replace(/\s+([,.;:!?])/g, '$1').replace(/\s{2,}/g, ' ').trim();
  return t;
}

// La durée d'un chapitre sans la voix (son coupé, ou aucune bonne voix) : le temps de LIRE la légende,
// jamais moins que l'animation de la scène (≈ 3,4 s), jamais plus de 12 s.
export const ANIMATION_MS = 3400;
export function dureeChapitre(texte) {
  const n = String(texte || '').length;
  return Math.min(12000, Math.max(ANIMATION_MS + 1400, 2400 + n * 55));
}

// Le moment de chaque temps de la scène (ms depuis le début du chapitre) : la souris arrive, glisse,
// touche, puis l'effet (surligne, frappe, coche). En mouvement réduit, tout est posé d'emblée.
export const TEMPS = Object.freeze({ arrive: 250, glisse: 700, touche: 1500, effet: 1750 });
export function tempsDe(ecoule, reduit = false) {
  if (reduit) return 'effet';
  if (ecoule >= TEMPS.effet) return 'effet';
  if (ecoule >= TEMPS.touche) return 'touche';
  if (ecoule >= TEMPS.glisse) return 'glisse';
  return ecoule >= TEMPS.arrive ? 'arrive' : 'debut';
}

// Le texte frappé à l'instant `ecoule` (l'adresse VRM, « vinted », le code) : une lettre toutes les 45 ms
// après le toucher, entier en mouvement réduit.
export function frappe(texte, ecoule, reduit = false) {
  const s = String(texte || '');
  if (reduit) return s;
  const k = Math.floor((ecoule - TEMPS.effet) / 45);
  return k <= 0 ? '' : s.slice(0, Math.min(s.length, k));
}

// Les expéditeurs que la règle d'iCloud doit aussi faire suivre (13 déc. : « relier les messages des
// transporteurs ») : « vinted » couvre aussi Vinted Go (vintedgo.com contient « vinted ») ; les transporteurs
// et les autres sites ont chacun leur mot (src/relierBoite.js EXPEDITEURS, `mot`).
export const MOTS_EN_PLUS = Object.freeze(['mondialrelay', 'chronopost', 'relaiscolis', 'leboncoin', 'ebay', 'vestiairecollective',
  'colissimo', 'laposte.fr', 'dpd', 'gls-', 'ups.com']);   // (26 déc.) les autres transporteurs que VRM range ; « laposte.fr » : laposte.net est personnel
// (26 déc.) UNE RÈGLE PAR MOT (iCloud) : la liste que l'on coche. « vinted » est la première, posée aux étapes d'avant.
export const REGLES_A_POSER = Object.freeze(['vinted', ...MOTS_EN_PLUS]);
export const CLE_REGLES = 'vrm_relier_regles';   // un confort sur CET appareil ; la preuve est l'e-mail reçu
export const reglesLues = (brut) => { try { const x = typeof brut === 'string' ? JSON.parse(brut) : brut; return Array.isArray(x) ? REGLES_A_POSER.filter((m) => x.includes(m)) : []; } catch (_) { return []; } };
export const basculerRegle = (faites, mot) => REGLES_A_POSER.filter((m) => (m === mot ? !faites.includes(m) : faites.includes(m)));
