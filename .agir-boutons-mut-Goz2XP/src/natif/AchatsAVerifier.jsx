// ── src/natif/AchatsAVerifier.jsx — « À vérifier avant la date limite » (29 nov., lot achats-plus) ─────────────────────
// Les achats LIVRÉS dont le délai pour signaler un problème court (règle : src/achatsAVerifier.js — livré prouvé par SON
// suivi Vinted + 48 h, mesuré). Un groupe natif en tête d'Achats ; une rangée par achat, la date en AMBRE (un geste à faire) ;
// « Signaler un problème » = un LIEN vers la conversation Vinted de CET achat (aucune écriture depuis VRM). Rien ⇒ rien
// (aucune carte vide, aucune alerte « jamais arrivé » — refusée le 11 oct.).
// Props : liste [{ o, tx, limite }] · photo(o) → url · Icon.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Groupe } from './Groupe.jsx';
import { Rangee, Vignette } from './Rangee.jsx';
import { lienSignaler } from '../achatsAVerifier.js';

const quand = (ms) => {
  try { return new Date(ms).toLocaleString(localeCourante(), { timeZone: 'Europe/Paris', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; }
};

export default function AchatsAVerifier({ liste, photo = null }) {
  if (!Array.isArray(liste) || !liste.length) return null;
  return (
    <Groupe titre={tr('ap.verif.titre')} pied={tr('ap.verif.pied')} className="vrm-achats-a-verifier" attrs={{ 'data-achats-a-verifier': String(liste.length) }}>
      {liste.map(({ o, tx, limite }) => (
        <Rangee key={tx} titre={String((o && o.title) || '—')} sousTitre={tr('ap.verif.avant', { date: quand(limite) })} ton="ambre"
          vignette={<Vignette src={photo ? photo(o) : ''} alt="" taille={44}/>}
          attrs={{ 'data-achat-a-verifier': tx, 'data-limite': String(limite) }}
          pied={<a className="sb-lien vrm-signaler" data-signaler={tx} href={lienSignaler(o)} target="_blank" rel="noreferrer"
            style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>{tr('ap.verif.signaler')}</a>}/>
      ))}
    </Groupe>
  );
}
