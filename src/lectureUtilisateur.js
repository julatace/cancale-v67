// ════════════════════════════════════════════════════════════════════════════
// LE SEUL MESSAGE D'UNE LECTURE EN PANNE QU'UN VENDEUR REÇOIT (19 déc., ext. 5.718 `routesadaptatives`)
// ════════════════════════════════════════════════════════════════════════════
// Julien (19 déc.) : « API répond 404 sur 3 comptes… je ne sais pas pourquoi je reçois ça ». Avant, CHAQUE panne de lecture
// signalée par l'extension (5.613 `autodiag`) faisait un toast technique à TOUT vendeur : « Vinted a changé une adresse que
// l'extension lit (code 404) ». Désormais :
//   · l'extension essaie d'abord seule une autre route (apprise de SA page, ou la table servie par vrm.center) ;
//   · un vendeur n'entend parler QUE de sa boîte de messages, et seulement quand rien n'a repris (`code: 'geste'`, posé
//     par l'extension après le repli raté) : UN message simple, le geste à faire, aucun code, aucune adresse ;
//   · une fois par incident (la signature gardée dans ce navigateur), jamais la nuit (22 h – 8 h : il attend le matin,
//     rien n'est marqué « dit ») ; l'incident fini (la panne n'est plus publiée) ⇒ oublié, une nouvelle panne sera redite ;
//   · tout le reste (404, forme inconnue, « 400 sur 3 comptes ») est au PROPRIÉTAIRE seul (sonde des captures, Paramètres).
// Pur : l'écran (src/LigneFraicheur.jsx) le branche ; jugé par scripts/audit-routes-adaptatives.cjs (U1-U6).
export const CLE_MESSAGE_BOITE = 'fraicheur.boiteGeste';
export const estNuit = (heure) => !(Number.isInteger(heure) && heure >= 8 && heure < 22);
// pannes : [{ cle, code, chemin, signature }] (pannesLectureDe) · null/undefined (pas su : rien ne change)
// Rend { message: { signature, cle } | null, dites } — `dites` : la mémoire à garder (signatures encore en cours).
export function messageLectureUtilisateur(pannes, { heure, dites = [] } = {}) {
  const avant = Array.isArray(dites) ? dites.filter((s) => typeof s === 'string') : [];
  if (!Array.isArray(pannes)) return { message: null, dites: avant };
  const boite = pannes.filter((p) => p && p.cle === 'boite' && p.code === 'geste' && typeof p.signature === 'string');
  const encore = new Set(boite.map((p) => p.signature));
  const gardees = avant.filter((s) => encore.has(s));         // un incident fini est oublié
  const neuve = boite.find((p) => !gardees.includes(p.signature));
  if (!neuve || estNuit(heure)) return { message: null, dites: gardees };
  return { message: { signature: neuve.signature, cle: CLE_MESSAGE_BOITE }, dites: gardees.concat(neuve.signature).slice(-20) };
}
