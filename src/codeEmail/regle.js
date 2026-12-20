// ════════════════════════════════════════════════════════════════════════════
//  LE CODE DE L'E-MAIL — LA RÈGLE (16 déc., onboarding ; écran : CodeEmail.jsx)
//  Pure, sans React : ce que devient la saisie à chaque frappe ou collage.
//  · seuls les chiffres comptent (« 482 917 », « 482-917 », « Code : 482917 ») ;
//  · LONGUEUR_CODE cases (8 depuis le 20 déc., codes-anti-robot : la MÊME longueur que
//    `mailer_otp_length` de scripts/configurer-auth-production.mjs — 100 fois plus de codes
//    possibles qu'à 6 chiffres) ; un collage plus long (jusqu'à 10) ajoute des cases ;
//  · un code plus court (6 ou 7 chiffres : l'ancien réglage de Supabase, le temps que
//    Julien pose le nouveau) se valide par « Valider » ou la touche Entrée (`validable`) ;
//  · après un code refusé, la frappe suivante REPART de la case 1 (le code faux
//    reste lisible, encadré, jusque-là) ;
//  · l'envoi part seul quand les LONGUEUR_CODE chiffres sont là (ou le code collé
//    entier), une fois par valeur.
// ════════════════════════════════════════════════════════════════════════════
export const LONGUEUR_CODE = 8;
export const LONGUEUR_MIN = 6;
export const LONGUEUR_MAX = 10;

export const chiffresDe = (v) => String(v == null ? '' : v).replace(/\D/g, '').slice(0, LONGUEUR_MAX);

// `avant` : la valeur affichée ; `brut` : ce que le champ contient maintenant ; `refuse` : le code affiché a été refusé.
export function saisie(avant, brut, refuse) {
  const a = chiffresDe(avant);
  const n = chiffresDe(brut);
  if (!refuse) return n;
  // Refusé : un effacement vide tout ; une frappe garde seulement ce qui vient d'être ajouté.
  if (n.length <= a.length) return n.startsWith(a) ? '' : (n.length < a.length ? '' : n);
  return n.startsWith(a) ? n.slice(a.length) : n;
}

export const nombreCases = (v) => Math.max(LONGUEUR_CODE, chiffresDe(v).length);
export const complet = (v) => chiffresDe(v).length >= LONGUEUR_CODE;
export const validable = (v) => chiffresDe(v).length >= LONGUEUR_MIN;

// « 0:28 » — le temps avant de pouvoir renvoyer.
export const minutesSecondes = (s) => { const t = Math.max(0, Math.ceil(Number(s) || 0)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
