// ═══════════════════════════════════════════════════════════════════════════
// PARLER À LA LOUPE (11 nov.) — le moteur de dictée, UN pour toute l'app.
// ═══════════════════════════════════════════════════════════════════════════
// La reconnaissance est celle du NAVIGATEUR (Web Speech API, `fr-FR`) : aucune
// clé, aucun serveur à nous, aucun son enregistré ni envoyé par VRM (§2.9). Le
// navigateur, lui, peut faire reconnaître la voix par le service de son éditeur
// (Google pour Chrome, Microsoft pour Edge, Apple pour Safari) — c'est dit dans
// le « Pourquoi ? » de la loupe (`POURQUOI_VOIX`).
//   · `voixDisponible()` : l'API existe ⇒ un micro ; sinon AUCUN bouton (jamais un
//     bouton mort — Firefox, certains Safari) ;
//   · `ecouter({ canal, onDirect, onFinal, onErreur, onFin })` : la transcription
//     EN DIRECT (`interimResults`) à chaque mot, puis UNE fois le texte final ;
//   · une erreur devient un code (`codeErreurVoix`) et une phrase qui dit quoi
//     faire (`PHRASES_VOIX`) ; un micro REFUSÉ éteint les micros de la session
//     (`VOIX.refus`) et la loupe dit pourquoi.
//   · `etatVoix(canal)` / `ecouterEtatVoix(fn)` : ce qui s'affiche (j'écoute, ce
//     qui est entendu, l'erreur), lu par les composants (src/composants/voix.jsx).
// Exécuté (avec une fausse reconnaissance) par scripts/audit-parler-loupe.cjs.
// (1er déc., recherche vocale parfaite — scripts/audit-voix-parfaite.cjs)
//   · ARRÊT TOUT SEUL au silence : 2,2 s sans mot nouveau après avoir parlé ⇒ fini
//     (Safari iPhone n'arrête pas toujours seul) ; rien entendu en 8 s ⇒ « Je n'ai
//     rien entendu » ; jamais plus de 20 s d'écoute ; la tranche finale arrête aussi ;
//   · `parle` : le navigateur entend une voix (onspeechstart) — l'onde s'anime plus ;
//   · « service-not-allowed » (iPhone : app de l'écran d'accueil, dictée coupée dans
//     Réglages) a SA phrase (`service`) ; une langue que le navigateur ne reconnaît
//     pas a la sienne (`langue`). Les phrases affichées passent par tr() (voix.erreur.*) ;
//     `PHRASES_VOIX` reste la source française.

export const voixDisponible = () => typeof window !== 'undefined' && typeof (window.SpeechRecognition || window.webkitSpeechRecognition) === 'function';

// Refusé une fois (permission du navigateur, service coupé) ⇒ plus de micro de la session.
// (1er déc.) `raison` : « refus » (micro refusé) ou « service » (reconnaissance interdite ici) — la phrase qui reste ;
// `lang` : la langue de la reconnaissance, celle de l'app (posée par App.jsx), le défaut d'`ecouter`.
export const VOIX = { refus: false, raison: null, lang: 'fr-FR' };

export const PHRASES_VOIX = {
  service: 'La reconnaissance vocale n’est pas permise ici (app ajoutée à l’écran d’accueil, ou dictée coupée dans les réglages de l’appareil) : ouvre VRM dans le navigateur, ou tape ta recherche.',
  langue: 'Ton navigateur ne reconnaît pas la voix dans cette langue. Tape ta recherche.',
  refus: 'Micro refusé par le navigateur : autorise-le pour ce site (cadenas à gauche de l’adresse) puis recharge, ou tape ta recherche.',
  'aucun-son': 'Je n’ai rien entendu. Touche le micro et parle tout de suite.',
  reseau: 'La reconnaissance de ton navigateur ne répond pas. Tape ta recherche.',
  materiel: 'Aucun micro trouvé sur cet appareil. Tape ta recherche.',
  autre: 'La dictée s’est arrêtée. Réessaie ou tape ta recherche.',
};

export const POURQUOI_VOIX = 'La voix est reconnue par ton navigateur, pas par VRM : VRM n’enregistre aucun son et n’en envoie aucun. Selon le navigateur, la reconnaissance peut passer par le service de son éditeur (Google pour Chrome, Microsoft pour Edge, Apple pour Safari). Sans reconnaissance dans le navigateur (Firefox, certains Safari), il n’y a pas de micro.';

// L'erreur du navigateur → un code à nous (null : arrêt voulu, rien à dire).
export const codeErreurVoix = (e) => {
  const c = e && typeof e === 'object' ? e.error : e;
  if (c === 'not-allowed') return 'refus';
  if (c === 'service-not-allowed') return 'service';
  if (c === 'language-not-supported') return 'langue';
  if (c === 'no-speech') return 'aucun-son';
  if (c === 'network') return 'reseau';
  if (c === 'audio-capture') return 'materiel';
  if (c === 'aborted') return null;
  return 'autre';
};

// ── L'état affiché, par canal (« loupe », « champ-… ») ──────────────────────
const ETATS = new Map();
const ECOUTEURS = new Set();
const VIDE = Object.freeze({ ecoute: false, direct: '', erreur: null, parle: false });
export const etatVoix = (canal) => ETATS.get(canal) || VIDE;
export const ecouterEtatVoix = (fn) => { ECOUTEURS.add(fn); return () => { ECOUTEURS.delete(fn); }; };
const poser = (canal, part) => {
  const avant = etatVoix(canal);
  ETATS.set(canal, Object.freeze({ ...avant, ...part }));
  for (const fn of [...ECOUTEURS]) { try { fn(canal); } catch (_) {} }
};
export const effacerErreurVoix = (canal) => { if (etatVoix(canal).erreur) poser(canal, { erreur: null }); };

// Ce que la reconnaissance a rendu → { texte, fini } (toutes les tranches, dans l'ordre).
// Une tranche sans `isFinal` (vieux navigateurs) compte comme finale.
export const lireResultats = (e) => {
  const rs = e && e.results; if (!rs) return { texte: '', fini: false };
  let texte = '', fini = rs.length > 0;
  for (let i = 0; i < rs.length; i++) {
    const r = rs[i]; const alt = r && r[0]; const t = alt && alt.transcript ? String(alt.transcript) : '';
    texte += t; if (r && r.isFinal === false) fini = false;
  }
  return { texte: texte.replace(/\s+/g, ' ').trim(), fini };
};

const ACTIVES = new Map();   // canal → reconnaissance en cours (une par canal)
export const ecouteEnCours = (canal) => ACTIVES.has(canal);
export const arreterVoix = (canal) => { const r = ACTIVES.get(canal); if (r) { try { r.stop(); } catch (_) {} } };
export const annulerVoix = (canal) => { const r = ACTIVES.get(canal); ACTIVES.delete(canal); if (r) { try { r.abort ? r.abort() : r.stop(); } catch (_) {} } poser(canal, { ecoute: false, direct: '' }); };

// Écouter UNE phrase. Rend false si rien n'a pu démarrer (pas d'API, micro refusé).
// (14 nov., proposition 105) `lang` : la langue de la reconnaissance (celle de VRM, Paramètres → Langue) ; défaut `fr-FR`.
export const DELAIS_VOIX = { silence: 2200, attente: 8000, max: 20000 };
export function ecouter({ canal = 'defaut', onDirect, onFinal, onErreur, onFin, lang = VOIX.lang || 'fr-FR', delais = DELAIS_VOIX } = {}) {
  if (!voixDisponible() || VOIX.refus) return false;
  if (ACTIVES.has(canal)) { arreterVoix(canal); return true; }   // re-toucher le micro = « j'ai fini »
  let rec;
  try { const SR = window.SpeechRecognition || window.webkitSpeechRecognition; rec = new SR(); } catch (_) { return false; }
  let fini = false, dernier = '', parSilence = false;
  // Les minuteries du silence (une à la fois) et de la durée maximale.
  const D = { ...DELAIS_VOIX, ...(delais || {}) };
  let tSilence = null, tMax = null;
  const minuter = (ms, f) => { const t = setTimeout(f, ms); try { if (t && typeof t.unref === 'function') t.unref(); } catch (_) {} return t; };
  const arretSilence = () => { if (ACTIVES.get(canal) !== rec) return; parSilence = true; try { rec.stop(); } catch (_) {} };
  const reArmer = (ms) => { if (tSilence) clearTimeout(tSilence); tSilence = minuter(ms, arretSilence); };
  const lacher = () => { if (tSilence) clearTimeout(tSilence); if (tMax) clearTimeout(tMax); tSilence = tMax = null; };
  const finir = (texte) => {
    if (fini) return; fini = true;
    const t = String(texte || '').trim();
    if (t && onFinal) { try { onFinal(t); } catch (_) {} }
  };
  try { rec.lang = /^[a-z]{2}-[A-Z]{2}$/.test(String(lang || '')) ? lang : 'fr-FR'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1; } catch (_) {}
  rec.onresult = (e) => {
    if (ACTIVES.get(canal) !== rec) return;
    const r = lireResultats(e); if (!r.texte) return;
    dernier = r.texte;
    poser(canal, { direct: r.texte });
    if (onDirect) { try { onDirect(r.texte, r.fini); } catch (_) {} }
    if (r.fini) { finir(r.texte); lacher(); try { rec.stop(); } catch (_) {} } else reArmer(D.silence);
  };
  rec.onspeechstart = () => { if (ACTIVES.get(canal) === rec) poser(canal, { parle: true }); };
  rec.onspeechend = () => { if (ACTIVES.get(canal) === rec) poser(canal, { parle: false }); };
  rec.onerror = (e) => {
    if (ACTIVES.get(canal) !== rec) return;
    const code = codeErreurVoix(e);
    if (code === 'refus') VOIX.refus = true;
    if (code === 'service') { VOIX.refus = true; VOIX.raison = 'service'; }
    if (code) { fini = true; lacher(); poser(canal, { erreur: code }); if (onErreur) { try { onErreur(code); } catch (_) {} } }
  };
  rec.onend = () => {
    if (ACTIVES.get(canal) !== rec) return;
    ACTIVES.delete(canal);
    lacher();
    // Certains navigateurs s'arrêtent sans tranche finale : ce qui a été entendu vaut.
    if (!fini && dernier) finir(dernier);
    // Arrêtée par NOTRE minuterie sans avoir rien entendu : on le dit (comme « no-speech »).
    const muet = !fini && !dernier && parSilence;
    poser(canal, { ecoute: false, direct: '', parle: false, ...(muet ? { erreur: 'aucun-son' } : {}) });
    if (muet && onErreur) { try { onErreur('aucun-son'); } catch (_) {} }
    if (onFin) { try { onFin(); } catch (_) {} }
  };
  ACTIVES.set(canal, rec);
  poser(canal, { ecoute: true, direct: '', erreur: null, parle: false });
  try { rec.start(); } catch (_) { ACTIVES.delete(canal); poser(canal, { ecoute: false }); return false; }
  reArmer(D.attente);
  tMax = minuter(D.max, arretSilence);
  return true;
}
