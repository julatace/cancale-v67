// ════════════════════════════════════════════════════════════════════════════
//  LE CODE DE L'E-MAIL — LA RÈGLE (16 déc., onboarding ; écran : CodeEmail.jsx)
//  Pure, sans React : ce que devient la saisie à chaque frappe ou collage.
//  · seuls les chiffres comptent (« 482 917 », « 482-917 », « Code : 482917 ») ;
//  · 6 cases ; un collage plus long (7 à 10 chiffres : la longueur se règle chez
//    Supabase) ajoute des cases, jamais ne coupe ;
//  · après un code refusé, la frappe suivante REPART de la case 1 (le code faux
//    reste lisible, encadré, jusque-là) ;
//  · l'envoi part seul quand les 6 chiffres sont là (ou le code collé entier),
//    une fois par valeur.
// ════════════════════════════════════════════════════════════════════════════
export const LONGUEUR_CODE = 6;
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

// « 0:28 » — le temps avant de pouvoir renvoyer.
export const minutesSecondes = (s) => { const t = Math.max(0, Math.ceil(Number(s) || 0)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
