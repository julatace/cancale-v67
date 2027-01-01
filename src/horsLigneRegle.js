// ════════════════════════════════════════════════════════════════════════════
//  LE MODE HORS LIGNE — LA RÈGLE, EN UN SEUL ENDROIT (31 déc. 2026, v19)
//  Julien : « le mode hors ligne doit être parfait et doit vraiment montrer les dernières données […] il doit avoir une vraie
//  structure parce que là il bouge dans tous les sens, on a l'impression d'avoir un peu n'importe quoi ».
//
//  Filmé avant (banc v19-hors-ligne) : quatre mécanismes se relayaient sans se parler — blocs gris du démarrage, copie figée (« Vu à
//  18:13 »), écran vrai ouvert à moitié lu au bout de 2,5 s (pastilles vides, puis pleines), badge flottant posé sur les codes.
//
//  1. UN ÉTAT. « Hors ligne » = l'appareil se dit coupé, OU rien ne répond, OU la base ne répond plus (5xx). Il se lit avec
//     `horsLigneMaintenant` / `useHorsLigneEtat` (src/horsLigneEtat.js) ; la porte l'entre et le quitte (src/PorteConfidentialite.jsx),
//     jamais un écran. LENT n'est pas hors ligne.
//  2. UNE SOURCE DE DONNÉES. Hors ligne, chaque lecture reçoit SA dernière réponse gardée sur l'appareil (src/memoireLectures.js, par
//     vendeur). Jamais gardée ⇒ « pas su » (« — »), jamais 0. Aucune écriture ne part : la garde (src/porteHorsLigne.js) refuse, les
//     gestes attendent dans leur registre (src/gestesHorsLigne.js) et partent seuls, une fois, au retour.
//  3. UN SEUL REMPLACEMENT. Ce qui est peint d'abord (la copie de l'écran, src/copieEcran.js ; à défaut sa forme) RESTE jusqu'à ce que
//     l'écran vrai soit POSÉ : plus aucune lecture en vol et plus rien qui change dedans depuis `CALME_MS` (`quandCalme`, lu par
//     src/AttenteEcran.jsx). Alors il prend la place, une fois, complet. Jamais une donnée remplacée par du gris.
//  4. UNE MENTION. `LigneReseau` (src/LigneReseau.jsx) : « Hors ligne · données de 14:32 », toujours à la même place, hors de la page
//     (rien ne bouge quand elle arrive ou part). La copie se tait alors, comme tout « à jour ». L'envoi des gestes au retour se dit LÀ,
//     comme la file d'envoi et la base lente : une seule phrase à la fois, par priorité (src/ligneReseauRegle.js).
//  5. LE RETOUR SE FAIT EN PLACE. `EVT_RETOUR` : la coque relit ce qu'elle porte et la veille ce qui a changé ; l'écran n'est pas remonté.
//  6. AUTRE COMPTE OU DÉCONNEXION : tout ce qui précède est effacé (`wipeLocalData`), et une réponse encore en route n'est plus gardée.
// ════════════════════════════════════════════════════════════════════════════

export const CALME_MS = 450;            // rien n'a bougé dans l'écran, et rien n'est en lecture, depuis ce temps
export const PLAFOND_CALME_MS = 8000;   // un écran qui ne se calme jamais (une horloge, une animation) s'ouvre quand même
export const EVT_RETOUR = 'vrm:retour-reseau';

// ── Les lectures en vol (comptées par la garde, src/porteHorsLigne.js) ──────
let enVol = 0;
const ecoutes = new Set();
export const lecturesEnVol = () => enVol;
export function lectureCommence() {
  enVol++; let fini = false;
  return () => { if (fini) return; fini = true; enVol = Math.max(0, enVol - 1); if (!enVol) for (const f of [...ecoutes]) { try { f(); } catch (_) {} } };
}

// Appelle `fait` UNE fois, quand `el` est montrable, qu'aucune lecture n'est en vol et que rien n'y a changé depuis CALME_MS.
// `pret(el)` : l'écran a-t-il quelque chose à montrer, sans brique grise ? Au plafond, `fait` est appelé quand même. Rend l'arrêt.
export function quandCalme(el, fait, { pret = () => true, calmeMs = CALME_MS, plafondMs = PLAFOND_CALME_MS, Observateur = (typeof MutationObserver !== 'undefined' ? MutationObserver : null) } = {}) {
  let fini = false, t = 0, obs = null, n = 0;
  const arreter = () => { fini = true; clearTimeout(t); clearTimeout(borne); ecoutes.delete(bouge); try { if (obs) obs.disconnect(); } catch (_) {} };
  const conclure = () => { if (fini) return; arreter(); fait(); };
  const occupe = () => enVol > 0 || !pret(el);
  // Calme ET le fil libre : un calcul en tranches (React) laisse des trous plus longs que `calmeMs` sur un téléphone lent.
  const auRepos = (f) => { try { if (typeof requestIdleCallback === 'function') { requestIdleCallback(f); return; } } catch (_) {} f(); };
  const voir = () => { if (fini) return; if (occupe()) { t = setTimeout(voir, calmeMs); return; } const n0 = n; auRepos(() => { if (!fini && n === n0) { if (occupe()) bouge(); else conclure(); } }); };
  const bouge = () => { if (fini) return; n++; clearTimeout(t); t = setTimeout(voir, calmeMs); };
  const borne = setTimeout(conclure, plafondMs);
  ecoutes.add(bouge);
  try { if (Observateur && el) { obs = new Observateur(bouge); obs.observe(el, { subtree: true, childList: true, characterData: true }); } } catch (_) {}
  bouge();
  return arreter;
}

// ── De quand datent les données (la plus ANCIENNE des deux captures connues : jamais une heure trop fraîche) ──
export const CLE_VU_NUAGE = 'vrm_vu_nuage';
export function vuHorsLigne(uid, ls = (typeof localStorage !== 'undefined' ? localStorage : null), maintenant = Date.now()) {
  const ts = [];
  for (const k of [CLE_VU_NUAGE, 'vrm_copies_vu']) { try { const o = JSON.parse(ls.getItem(k) || 'null'); if (o && o.uid === uid && Number.isFinite(o.at) && o.at > 0 && o.at <= maintenant + 60000) ts.push(o.at); } catch (_) {} }
  if (!uid || !ts.length) return null;
  const at = Math.min(...ts), a = new Date(at), b = new Date(maintenant);
  return { at, aujourdhui: a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate() };
}
