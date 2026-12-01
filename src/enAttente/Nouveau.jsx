// ── LE « + » : UNE FEUILLE D'ACTIONS (1er déc., lot rafale-plus) ──────────────────────────────────────────────────────────
// Julien : « Je n'aime pas trop le bouton + pour publier. Enlève-le de Ma journée. Fusionne tout avec le bouton + du milieu,
// mais fais un truc plus beau. » Le « + » du milieu de la barre (téléphone) et « Nouveau » en tête de la barre latérale
// (ordinateur) ouvrent CETTE feuille : de grandes tuiles d'icônes, la plus utilisée d'abord (Photos, en grand), puis Préparer une
// annonce, Publier (le geste qu'avait Ma journée : `vrm:publier-ailleurs`), Scanner, Relier. La feuille se ferme, PUIS le geste
// part (jamais deux feuilles l'une sur l'autre). Entrée en cascade courte (15 ms par tuile, 120 ms au plus) ; mouvement réduit :
// la feuille seule, en fondu. Les gestes sont fournis par la coque (src/App.jsx `HoteNouveau`) : rien n'est décidé ici.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Feuille } from '../natif/Feuille.jsx';
import './en-attente.css';

// actions : [{ cle, libelle, sous, icone, onChoisir, principal }]
export default function Nouveau({ ouverte, onFermer, actions = [] }) {
  const choisir = (a) => () => { onFermer(); setTimeout(() => { try { a.onChoisir(); } catch (_) {} }, 0); };
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('nv.titre')} className="nv-feuille" attrs={{ 'data-nv-feuille': String(actions.length) }}>
      <div className="nv-grille" role="list">
        {actions.map((a, i) => (
          <div key={a.cle} role="listitem" className={a.principal ? 'nv-place is-principal' : 'nv-place'}>
            <button type="button" className={a.principal ? 'nv-tuile is-principal' : 'nv-tuile'} style={{ '--i': i }} onClick={choisir(a)}
              aria-label={a.sous ? `${a.libelle} — ${a.sous}` : a.libelle} data-nv-action={a.cle} {...(a.attrs || {})}>
              <span className="nv-tuile-icone" aria-hidden="true">{a.icone}</span>
              <span className="nv-tuile-textes" aria-hidden="true">
                <span className="nv-tuile-titre">{a.libelle}</span>
                {a.sous ? <span className="nv-tuile-sous">{a.sous}</span> : null}
              </span>
            </button>
          </div>
        ))}
      </div>
    </Feuille>
  );
}
