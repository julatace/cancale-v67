// ── src/natif/ileArrivees.js — UNE île par arrivée (20 déc. 2026, demos-anim) ─────────────────────────────────────────────
// Julien (20 déc.) : « plus de pop-up comme le Dynamic Island de l'iPhone ». Une seule façon de dire une arrivée dans l'île
// (src/natif/ile.js) : « Vente arrivée », « Bordereau prêt », « 3 achats captés », « Message envoyé ». Une à la fois, calme,
// jamais bloquante (elle attend qu'une feuille se ferme), et la MÊME clé par événement : un même événement annoncé deux fois
// rafraîchit l'île au lieu d'en empiler une seconde (« un message par événement, jamais deux »).
// ⚠️ Qui l'appelle : seulement ce qui CONSTATE l'événement. Les ventes et les bordereaux poussés par le serveur passent déjà par
// src/natif/PopEvenements.jsx, les captures de l'extension par src/capteNotif/CapteNotif.jsx : ne pas les ré-annoncer ici.
// Aujourd'hui : la galerie du propriétaire (Réglages → Espace démo) et les démos. Mouvement réduit : celui de l'île (Ile.jsx).
import { tr } from '../i18n/index.js';
import { montrerIle } from './ile.js';

export const SORTES_ARRIVEE = Object.freeze({
  vente: { icone: 'cash', t0: 'ile.arrivee.venteT0', t1: 'ile.arrivee.vente' },
  bordereau: { icone: 'box', t0: 'ile.arrivee.bordereauT0', t1: 'ile.arrivee.bordereau' },
  achats: { icone: 'bag', t0: 'ile.arrivee.achatsT0', t1: 'ile.arrivee.achats' },
  envoye: { icone: 'send', t0: 'ile.arrivee.envoyeT0', t1: 'ile.arrivee.envoye' },
});

// `id` : l'identité de l'événement (n° de transaction, de commande…) — la clé de l'île. `droite` : un montant (vente seulement).
export function annoncerArrivee({ sorte, id = '', n = 1, photo = null, droite = '', ouvrir = null, attrs = null } = {}) {
  const s = SORTES_ARRIVEE[sorte];
  if (!s) return null;
  return montrerIle({
    cle: `arrivee-${sorte}-${id || 'x'}`, t0: tr(s.t0), t1: tr(s.t1, { n }), photo: photo || undefined, icone: s.icone,
    droite: droite || undefined, vert: sorte === 'vente' && !!droite, ouvrir: ouvrir || undefined, attendre: true,
    attrs: { 'data-ile-arrivee': sorte, ...(attrs || {}) },
  });
}
