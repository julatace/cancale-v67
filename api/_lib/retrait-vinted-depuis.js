// UN ACHAT VU « AU POINT RELAIS » DANS UNE CAPTURE D'APRÈS LA PHOTO DE L'APP : COMPTÉ, OU PAS ? (31 déc., v19-vrai)
// Le widget datait l'arrivée au moment de la CAPTURE : un Chronopost disponible depuis neuf jours (parti, sa garde est de quatre) comptait
// comme un colis tout neuf, et un achat sans n° de suivi aussi. Mesuré : le widget disait « au moins 8 », l'app 6. Pure, sans lecture.
//   l   : SA ligne de suivi (`harvest_{uid}_suivi_{tx}` : `suivi`, `transporteur`, `etapes` [{ code, at }]) ; `undefined` = pas lue
//   cap : l'instant de la capture (ms), la borne quand aucune étape n'est datée
//   juger({ arriveeMs, transporteur }) : LA règle `etatRetrait` ; fini(k) : le transporteur dit CE n° retiré ou reparti
// Rend 'compte' · 'non' · 'passu' (aucune identité, ligne pas lue : « au moins », jamais un colis de plus — décision du 21 déc.).
const CLE = { vintedgo: 'vinted', relaispickup: 'chronopost', pickup: 'chronopost', shoptoshop: 'chronopost' };
const cleT = (t) => { const k = String(t || '').toLowerCase().replace(/[^a-z]/g, ''); return CLE[k] || k; };
const FINI = /^(?:delivered|return_)/;
export function colisVintedCompte(l, { cap = null, juger, fini = () => false } = {}) {
  const k = String((l && l.suivi) || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!k) return 'passu';
  if (fini(k)) return 'non';
  const E = (Array.isArray(l.etapes) ? l.etapes : []).map((e) => ({ code: String((e && e.code) || ''), ms: Date.parse((e && e.at) || '') })).filter((e) => Number.isFinite(e.ms)).sort((a, b) => b.ms - a.ms);
  if (E.length && FINI.test(E[0].code)) return 'non';
  const a = E.find((e) => e.code === 'available_for_pickup');
  return juger({ arriveeMs: a ? a.ms : cap, transporteur: cleT(l.transporteur) }).etat === 'a_retirer' ? 'compte' : 'non';
}
