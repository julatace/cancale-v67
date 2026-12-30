// ════════════════════════════════════════════════════════════════════════════
//  LA BARRE DU DÉLAI POUR RETIRER UN COLIS (8 nov.)
//  Julien : « mets une barre d'évolution avec le délai pour retirer ».
//  Règle pure (aucune lecture) : le temps ÉCOULÉ entre l'arrivée au point (date
//  LUE : e-mail, transporteur, conversation Vinted) et la date limite (LUE ; à
//  défaut, la garde du transporteur — dite « estimée »).
//   · Pas de date d'arrivée, ou pas de limite ⇒ null : pas de barre (« pas su »
//     ne vaut pas 0 %, §5).
//   · La limite est la FIN de son jour (à Paris), ou l'heure que le
//     transporteur donne (`limiteAt`, Vinted Go) quand elle tombe ce jour-là.
//   · Texte : « encore N j » · « dernier jour » · « délai dépassé ».
//   · AMBRE (un geste à faire, §7) dans les dernières 24 h et au-delà ; jamais rouge.
//  Les codes (`code`) sont ceux de la puce d'échéance de la ligne : depasse ·
//  dernier · demain · date.
// ════════════════════════════════════════════════════════════════════════════
import { jourParis } from './dateParis.js';
import { finDuJourParis } from '../api/_lib/limite-envoi.js';   // (30 déc.) la fin du jour limite À PARIS (une règle)
import { localeCourante, trOu } from './i18n/index.js';   // (29 déc., revue colis) 5 langues ; le français reste dit hors de l'app
const H24 = 24 * 3600e3;
const jourValide = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '').slice(0, 10)) ? String(s).slice(0, 10) : '';
const msIso = (v) => { if (v == null || v === '') return null; const t = typeof v === 'number' ? v : Date.parse(String(v)); return Number.isFinite(t) ? t : null; };
// (30 déc., revue colis n° 2) La fin du jour limite et le jour d'une heure lue sont ceux de PARIS, comme les jours restants (un fuseau).
const finDuJour = (jour) => { const t = finDuJourParis(jour); return Number.isFinite(t) ? t : null; };
const ecartJours = (a, b) => Math.round((new Date(`${a}T12:00:00`).getTime() - new Date(`${b}T12:00:00`).getTime()) / 864e5);
// (16 nov., lot achats-qr — Julien : la ligne disait « encore 3 j », la feuille du QR « encore 4 j » pour le MÊME
// colis) UNE règle pour « encore N j » : des JOURS CIVILS de Paris, de la date limite ('AAAA-MM-JJ') à aujourd'hui
// (Europe/Paris). Jamais un arrondi d'instants (`Math.ceil((limite 23:59 − maintenant) / 24 h)` donnait un jour de
// plus l'après-midi). La ligne (`delaiRetrait`) ET la feuille du QR (App.jsx) lisent cette fonction. Illisible ⇒ null.
export function joursRestantsRetrait(jour, maintenant = Date.now()) {
  const j = jourValide(jour); const auj = jourParis(maintenant);
  if (!j || !auj) return null;
  const n = ecartJours(j, auj);
  return Number.isFinite(n) ? n : null;
}

// (30 déc., revue colis n° 2) LA FIN d'une limite de retrait, UNE règle (cette barre et le tableau des achats, src/achatsKops.js) :
// l'heure LUE (`limiteAt`) quand elle tombe le jour limite (à Paris), sinon la fin de ce jour à Paris. Illisible ⇒ null.
export function finLimiteRetraitMs(jour, limiteAt = null) {
  const j = jourValide(jour); const at = msIso(limiteAt);
  if (!j) return at;
  return at != null && jourParis(at) === j ? at : finDuJour(j);
}

// { arriveeMs, limite: 'AAAA-MM-JJ', limiteAt?: ISO, estimee?: bool } → barre ou null.
export function delaiRetrait({ arriveeMs = null, limite = null, limiteAt = null, estimee = false } = {}, maintenant = Date.now()) {
  const arr = msIso(arriveeMs);
  if (arr == null || arr <= 0) return null;
  const at = msIso(limiteAt);
  let jour = jourValide(limite);
  if (!jour && at != null) jour = jourParis(at);
  if (!jour) return null;
  const fin = finLimiteRetraitMs(jour, at);
  if (fin == null || fin <= arr) return null;   // une limite avant l'arrivée : incohérent, rien n'est dessiné
  const total = fin - arr;
  const ecoule = Math.min(Math.max(maintenant - arr, 0), total);
  const pct = Math.round((ecoule / total) * 100);
  const restantMs = fin - maintenant;
  const jours = joursRestantsRetrait(jour, maintenant);
  const depasse = restantMs < 0;
  const code = depasse ? 'depasse' : jours <= 0 ? 'dernier' : jours === 1 ? 'demain' : 'date';
  const texte = depasse ? trOu('dlr.depasse', 'délai dépassé') : jours <= 0 ? trOu('dlr.dernier', 'dernier jour') : trOu('dlr.encore', 'encore {n} j', { n: jours });
  const dateTxt = new Date(`${jour}T12:00:00`).toLocaleDateString(localeCourante(), { day: '2-digit', month: '2-digit' });
  const totalJ = Math.max(1, ecartJours(jour, jourParis(arr)) + 1);
  const valeur = depasse ? trOu('dlr.val.depasse', 'Délai dépassé (limite le {date})', { date: dateTxt }) : jours <= 0 ? trOu('dlr.val.dernier', 'Dernier jour pour retirer (limite le {date})', { date: dateTxt })
    : trOu('dlr.val.encore', `Encore {n} jour${jours > 1 ? 's' : ''} pour retirer, sur {total} (limite le {date})`, { n: jours, total: totalJ, date: dateTxt });
  return {
    pct, restantMs, jours, code, texte, estimee: !!estimee, jour, finMs: fin, arriveeMs: arr,
    ambre: restantMs <= H24,
    valeurTexte: valeur + (estimee ? trOu('dlr.estimee', ', date estimée') : ''),
    cle: `${jourParis(arr)}|${fin}|${estimee ? 1 : 0}`,
  };
}
