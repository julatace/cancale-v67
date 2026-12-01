// ── LE « + » : UNE FEUILLE D'ACTIONS (1er déc., lot rafale-plus) ──────────────────────────────────────────────────────────
// Julien : « Je n'aime pas trop le bouton + pour publier. Enlève-le de Ma journée. Fusionne tout avec le bouton + du milieu,
// mais fais un truc plus beau. » Le « + » du milieu de la barre (téléphone) et « Nouveau » en tête de la barre latérale
// (ordinateur) ouvrent CETTE feuille : de grandes tuiles d'icônes, la plus utilisée d'abord (Photos = l'appareil en rafale, en grand),
// puis Depuis mes photos (la galerie s'ouvre du geste), Publier (le geste qu'avait Ma journée : `vrm:publier-ailleurs`), Scanner,
// Relier ; dessous « Mes N° en attente · N » (le dossier En attente, ouvert au-dessus de l'écran courant). La feuille se ferme, PUIS le geste
// part (jamais deux feuilles l'une sur l'autre). Entrée en cascade courte (15 ms par tuile, 120 ms au plus) ; mouvement réduit :
// la feuille seule, en fondu. Les gestes sont fournis par la coque (src/App.jsx `HoteNouveau`) : rien n'est décidé ici.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Feuille } from '../natif/Feuille.jsx';
import { Groupe } from '../natif/Groupe.jsx';
import { Rangee } from '../natif/Rangee.jsx';
import { Glyphe } from '../natif/icones.jsx';
import { compterEnAttente } from './EnAttente.jsx';
import './en-attente.css';

// actions : [{ cle, libelle, sous, icone, onChoisir, principal, fichiers }]
//   fichiers : vrai ⇒ la tuile EST le choix de photos (une entrée fichier, plusieurs d'un coup) : la galerie s'ouvre au toucher
//              même sur iPhone (le choix part du geste) ; `onChoisir(liste)` reçoit les photos choisies.
// load : la lecture de l'app ⇒ « Mes N° en attente · N » (la même règle que la rangée du dossier) ; onEnAttente : l'ouvre.
export default function Nouveau({ ouverte, onFermer, actions = [], load = null, onEnAttente = null }) {
  const choisir = (a) => () => { onFermer(); setTimeout(() => { try { a.onChoisir(); } catch (_) {} }, 0); };
  const choisirFichiers = (a) => (e) => { const l = [...((e.target && e.target.files) || [])]; e.target.value = ''; if (!l.length) return; onFermer(); setTimeout(() => { try { a.onChoisir(l); } catch (_) {} }, 0); };
  let nAttente = null; try { nAttente = load && ouverte ? compterEnAttente(load) : null; } catch (_) { nAttente = null; }
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('nv.titre')} className="nv-feuille" attrs={{ 'data-nv-feuille': String(actions.length) }}>
      <div className="nv-grille" role="list">
        {actions.map((a, i) => (
          <div key={a.cle} role="listitem" className={a.principal ? 'nv-place is-principal' : 'nv-place'}>
            {a.fichiers ? (
              <label className="nv-tuile" style={{ '--i': i }} data-nv-action={a.cle} {...(a.attrs || {})}>
                <span className="nv-tuile-icone" aria-hidden="true">{a.icone}</span>
                <span className="nv-tuile-textes" aria-hidden="true"><span className="nv-tuile-titre">{a.libelle}</span>{a.sous ? <span className="nv-tuile-sous">{a.sous}</span> : null}</span>
                <input type="file" accept="image/*" multiple className="nv-fichier" aria-label={a.sous ? `${a.libelle} — ${a.sous}` : a.libelle} onChange={choisirFichiers(a)} data-nv-fichiers=""/>
              </label>
            ) : (
            <button type="button" className={a.principal ? 'nv-tuile is-principal' : 'nv-tuile'} style={{ '--i': i }} onClick={choisir(a)}
              aria-label={a.sous ? `${a.libelle} — ${a.sous}` : a.libelle} data-nv-action={a.cle} {...(a.attrs || {})}>
              <span className="nv-tuile-icone" aria-hidden="true">{a.icone}</span>
              <span className="nv-tuile-textes" aria-hidden="true">
                <span className="nv-tuile-titre">{a.libelle}</span>
                {a.sous ? <span className="nv-tuile-sous">{a.sous}</span> : null}
              </span>
            </button>)}
          </div>
        ))}
      </div>
      {onEnAttente ? (
        <Groupe attrs={{ 'data-nv-en-attente': nAttente == null ? '' : String(nAttente) }}>
          <Rangee titre={tr('nv.enAttente')} sousTitre={nAttente ? tr('nv.enAttenteSous') : tr('nv.enAttenteVide')} icone={<Glyphe nom="box" taille={22}/>}
            valeur={nAttente ? String(nAttente) : null} fin="chevron" onClick={() => { onFermer(); setTimeout(onEnAttente, 0); }} attrs={{ 'data-nv-action': 'en-attente' }}/>
        </Groupe>
      ) : null}
    </Feuille>
  );
}
