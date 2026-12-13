// ══════════════════════════════════════════════════════════════════════════════
// LA VOIX OFF (13 déc., lot tuto-boite) — la voix du NAVIGATEUR, jamais une voix payante
// ══════════════════════════════════════════════════════════════════════════════
// §2.9 : aucune clé, aucun serveur. `speechSynthesis` (Web Speech API) est gratuit et local.
// Le choix de la voix suit la règle de la Bienvenue (30 oct., « la voix est horrible ») : les voix
// naturelles / neuronales d'abord, puis « améliorée » / « premium », puis Google ; une voix « compacte »
// du système (robotique) n'est JAMAIS prise : pas de bonne voix ⇒ pas de voix, la légende suffit.
// La langue est celle de VRM (Paramètres → Langue), pas celle du système.
// ══════════════════════════════════════════════════════════════════════════════

export const voixDisponible = () => {
  try { return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function'; } catch (_) { return false; }
};

// La note d'une voix (0 = refusée).
export function noteVoix(v) {
  const n = `${(v && v.name) || ''} ${(v && v.voiceURI) || ''}`;
  if (/natural|neural|online/i.test(n)) return 4;
  if (/premium|enhanced|am[ée]lior|verbessert|mejorad|migliorat/i.test(n)) return 3;
  if (/google/i.test(n)) return 2;
  return 0;
}

// La meilleure voix d'une langue (`fr-FR`, `en-GB`…) parmi `voix` ; la région exacte départage.
export function meilleureVoix(voix, locale) {
  const l = String(locale || 'fr-FR');
  const base = l.slice(0, 2).toLowerCase();
  let best = null, nb = 0;
  for (const v of voix || []) {
    if (!v || !new RegExp(`^${base}([-_]|$)`, 'i').test(String(v.lang || ''))) continue;
    const q = noteVoix(v);
    if (q <= 0) continue;
    const k = q + (String(v.lang || '').replace('_', '-').toLowerCase() === l.toLowerCase() ? 0.5 : 0);
    if (k > nb) { best = v; nb = k; }
  }
  return best;
}

export function voixPour(locale) {
  if (!voixDisponible()) return null;
  try { return meilleureVoix(window.speechSynthesis.getVoices(), locale); } catch (_) { return null; }
}

// Dire un texte ; `onFin` est appelé UNE fois (fin, erreur ou coupure). Rend une fonction qui coupe.
export function dire(texte, { voix, locale, onFin } = {}) {
  let fini = false;
  const finir = () => { if (!fini) { fini = true; if (onFin) onFin(); } };
  if (!voixDisponible() || !voix || !texte) { finir(); return () => {}; }
  try {
    const s = window.speechSynthesis;
    s.cancel();
    const u = new window.SpeechSynthesisUtterance(texte);
    u.voice = voix; u.lang = voix.lang || locale || 'fr-FR'; u.rate = 1; u.pitch = 1;
    u.onend = finir; u.onerror = finir;
    s.speak(u);
    return () => { u.onend = null; u.onerror = null; try { s.cancel(); } catch (_) { /* rien */ } };
  } catch (_) { finir(); return () => {}; }
}

export function taire() { try { if (voixDisponible()) window.speechSynthesis.cancel(); } catch (_) { /* rien */ } }
