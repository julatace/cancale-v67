// ── LA VIDÉO DE LA PAGE D'ACCUEIL — UNE constante à remplir le jour J (1er déc., accueil-public) ──
// Julien : « une vidéo explicative à voix magnifique », tournée quand l'app sera finie. La section
// « Voir VRM en … » (src/accueil/AccueilVideo.jsx) lit SEULEMENT ceci ; le jour J on remplace les
// fichiers et ces champs, rien d'autre (préparation : docs/video/).
// En attendant, le film de 45 s tourné dans l'app actuelle (scripts/films/accueil-video.cjs, sans voix,
// données inventées) : jamais un lecteur vide ou cassé.
// Contrôle : node scripts/audit-accueil-video.cjs (fichiers présents, H.264 / VP9, durée réelle = `duree`
// à 1,5 s près, affiche aux dimensions dites, cinq pistes WebVTT, lecteur `preload="none"` + `playsInline`).
export const VIDEO = Object.freeze({
  // 'provisoire' (le film de 45 s, muet) · 'definitive' (la vidéo de ~2 min, l'un des deux chemins de docs/video/ :
  // (a) une vraie voix humaine — Julien ou un comédien voix off — ou (b) sans voix, musique et grands textes à l'écran).
  etat: 'provisoire',
  mp4: '/accueil/film-45s.mp4',          // H.264, `+faststart`
  webm: '/accueil/film-45s.webm',        // VP9 (proposée d'abord aux navigateurs qui la lisent)
  affiche: '/accueil/film-45s-affiche.webp',  // une vraie image du film (l'app en mode exemple)
  largeur: 720,
  hauteur: 1280,
  duree: 38.2,                           // secondes, celle du fichier (l'audit la relit)
  son: false,                            // `true` dès que la vidéo a une piste audio (voix OU musique) : lue avec le son
  voix: false,                           // `true` seulement pour le chemin (a) : une voix humaine dit le texte
  sousTitres: Object.freeze({
    fr: '/accueil/film-45s.fr.vtt', en: '/accueil/film-45s.en.vtt', es: '/accueil/film-45s.es.vtt',
    it: '/accueil/film-45s.it.vtt', de: '/accueil/film-45s.de.vtt',
  }),
});

// « 40 s », « 2 min » : la durée DITE, arrondie (5 s près sous 90 s, à la minute au-delà).
export function dureeDite(s) {
  const n = Number(s);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n < 90 ? `${Math.max(5, Math.round(n / 5) * 5)} s` : `${Math.round(n / 60)} min`;
}

// La transcription : le texte des sous-titres, sans horodatage ni doublon (WebVTT → lignes).
export function transcriptionDe(vtt) {
  const lignes = String(vtt || '').replace(/\r/g, '').split('\n');
  const out = [];
  for (const l of lignes) {
    const t = l.trim();
    if (!t || t === 'WEBVTT' || /^\d+$/.test(t) || /-->/.test(t) || /^(NOTE|STYLE|REGION)\b/.test(t)) continue;
    if (!out.includes(t)) out.push(t);   // une ligne une fois (une réplique répétée ne se relit pas)
  }
  return out;
}
