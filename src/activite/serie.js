// ── src/activite/serie.js — LA SÉRIE DE REPUBLICATIONS, TELLE QUE L'EXTENSION LA DIT À L'APP (2 janv. 2027) ─────────────────
// Julien : « dans l'application, sur l'ordi, on voit pas quand il y a une action qui est en ligne ou que quelque chose ne marche pas […]
// on sait pas forcément comment ça peut repartir ». L'extension 5.828 (`seriedirect`) dit la série en CODES (background.js,
// <serie-direct-regle>) : à l'app d'ici (`etat.direct.serie`) et dans la présence de son ordinateur (`presences[].serie`). RÈGLE PURE.
//   serieLue(x) → la série propre, ou null (forme inconnue ⇒ rien n'est dit)
//   ligneSerie(s, { nav0, nav, ici, horsLigne, tout }, maintenant) → l'action de la pastille : etat 'cours' | 'prochain' | 'pause' |
//     'verification' | 'arret' | 'hors', `motif` (une clé `act.m.*` / `act.r.*`), `prochain` (l'heure dite), `geste` ('reprendre' | 'vinted' | '')
const str = (v) => String(v == null ? '' : v), n = (v) => { const x = Number(v); return Number.isFinite(x) && x > 0 ? Math.round(x) : 0; };
const ETATS = ['cours', 'entre', 'verif', 'verif24', 'arret', 'stop'];
export const MOTIFS = Object.freeze(['enligne', 's.toi', 's.seul', 'c.pause', 'c.bloque', 'c.reseau', 'c.compte', 'c.onglet', 'c.occupe', 'c.vrm', 'c.interrompue', 'c.reprise',
  'g.frein', 'g.heure', 'g.jour', 'g.lecture', 'g.compte', 'g.prudence', 'g.serie', 'g.ouverture', 'g.calme', 'g.autre']);
// Pourquoi un article a arrêté la série : la cause que l'extension a écrite, sinon son code ; le reste ⇒ « refus » (sa phrase, en français, suit).
const RAISONS = { tout: 'tout', lui: 'lui', 'tout-arrete': 'tout', arret: 'tout', session: 'vrm', serveur: 'vrm', stockage: 'vrm', onglet: 'onglet', 'onglet-vinted': 'onglet', 'vinted-absent': 'onglet', compte: 'compte', 'vinted-autre': 'compte', 'autre-compte': 'compte',
  compte_lu: 'compte', 'compte-pas-lu': 'compte', plafond: 'plafond', 'plafond-jour': 'plafond', bloque: 'bloque', pause: 'pause', 'vinted-pause': 'pause', captcha: 'captcha', verification: 'captcha', 'secu-robot': 'captcha', version: 'version', retrait: 'copie',
  reseau: 'reseau', 'sans-reponse': 'reseau', timeout: 'reseau', session_vinted: 'session', session_toi: 'session', fiche: 'fiche', description: 'fiche', photo: 'photo', filigrane: 'photo', absente_ligne: 'absente', indispo: 'absente', interrompue: 'coupee', offre: 'offre', quota: 'offre', 'brouillon-supprime': 'brouillon' };
export const RAISONS_ACT = Object.freeze([...new Set(Object.values(RAISONS)), 'refus']);
export const OUBLI_HORS_MS = 24 * 3600000, OUBLI_ARRET_MS = 48 * 3600000;

export function serieLue(x) {
  if (!x || typeof x !== 'object' || x.v !== 1 || !ETATS.includes(x.k) || !/^\d{1,20}$/.test(str(x.uid)) || !(n(x.n) > 0)) return null;
  const code = (v) => (/^[a-z0-9_.-]{1,40}$/i.test(str(v)) ? str(v) : ''), pas = Number(x.pas);
  return { serie: n(x.serie), uid: str(x.uid), k: x.k, n: n(x.n), f: Math.min(n(x.f), n(x.n)), rang: Math.min(n(x.rang), n(x.n)), m: MOTIFS.includes(x.m) ? x.m : '', du: n(x.du), pas: Number.isInteger(pas) && pas >= 0 && pas <= 3 ? pas : -1,
    num: /^[A-Z]{0,2}\d{1,8}$/i.test(str(x.num)) ? str(x.num) : '', par: x.par === 'tout' || x.par === 'lui' ? x.par : '', cause: code(x.cause), code: code(x.code), raison: str(x.raison).slice(0, 160), fini: n(x.fin), finLe: n(x.finLe), demain: n(x.demain) };
}

export function ligneSerie(s, { nav0 = 'ici', nav = '', ici = false, horsLigne = false, tout = false, captcha = null } = {}, maintenant = Date.now()) {
  if (!s) return null;
  const base = { sorte: 'republier', serie: s.serie || 1, nav0, nav, ici, uid: s.uid, num: s.num, fait: s.f, total: s.n, rang: 0, pas: -1, prochain: 0, fin: 0, demain: 0, motif: '', raison: '', geste: '' };
  const arrete = s.k === 'arret' || s.k === 'stop';
  if (arrete && s.fini && maintenant - s.fini > OUBLI_ARRET_MS) return null;   // arrêtée depuis deux jours : l'écran Republier la garde, la pastille non
  if (tout && !arrete) return { ...base, etat: 'arret', motif: 'r.tout', geste: 'reprendre' };
  if (arrete) {
    const r = s.k === 'stop' ? (s.par === 'tout' ? 'tout' : 'lui') : tout || s.par === 'tout' ? 'tout' : RAISONS[s.cause] || RAISONS[s.code] || 'refus';
    return { ...base, etat: 'arret', motif: 'r.' + r, raison: r === 'refus' ? s.raison : '', geste: r === 'captcha' && captcha !== false ? 'vinted' : 'reprendre' };   // la vérification se fait sur Vinted ; faite (l'extension l'a vu) ⇒ « Reprendre ». Une page fermée, un autre compte : la porte (./reprise.js) dit « Ouvrir Vinted »
  }
  // L'ordinateur qui la menait ne répond plus : elle reprendra d'elle-même à la réouverture (l'extension relit son étape).
  if (horsLigne) return { ...base, etat: 'hors', motif: 'hors' };
  const suite = { ...base, fin: s.finLe > maintenant ? s.finLe : 0, demain: s.demain, pas: s.pas };
  if (s.k === 'verif' || s.k === 'verif24') return { ...suite, etat: 'pause', motif: s.k === 'verif' ? 'verif' : 'verif24', geste: s.k === 'verif24' ? 'reprendre' : '' };
  const du = s.du > maintenant ? s.du : 0;
  if (s.m === 's.toi') return { ...suite, etat: 'pause', motif: s.m, geste: 'vinted' };
  if (s.k === 'cours') return s.m && s.m !== 'enligne' ? { ...suite, etat: 'pause', motif: s.m, prochain: du } : { ...suite, etat: 'cours', rang: s.rang, motif: s.m, prochain: s.m ? du : 0 };
  if (s.m) return { ...suite, etat: 'pause', motif: s.m, prochain: du, geste: s.m === 'c.onglet' || s.m === 'c.compte' ? 'vinted' : '' };
  return { ...suite, etat: du ? 'prochain' : 'cours', prochain: du };
}

// « ≈ 40 min » : arrondi à 5 min sous une heure, à 10 au-delà — la même règle que la pastille du panneau (vrm-pilule.js). { h, m } ou null.
export function dureeArrondie(ms) {
  const m = Math.max(0, Number(ms) / 60000); if (!Number.isFinite(m)) return null;
  if (m < 60) return { h: 0, m: Math.max(5, Math.round(m / 5) * 5) };
  const r = Math.round(m / 10) * 10; return { h: Math.floor(r / 60), m: r % 60 };
}
