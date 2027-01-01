// ── src/achats/PucesAchats.jsx — les puces sous le titre d'Achats (8 déc. — Julien : « vas-y applique ça ») ─────────────────
// « ● Vinted lu à 13:52 » · « Données du 23 nov. ? ». Rien de neuf n'est calculé :
//   · l'heure = la dernière lecture de Vinted (src/heureDonnees.js, la capture des achats) ;
//     pas encore de réponse ⇒ la puce se tait ;
//   · la date = LA règle « données du » (src/DonneesDu.jsx `dateDonneesDu`, flux « achats ») : la puce n'existe que si les
//     achats ne sont plus lus ; « ? » ouvre la raison (les mots de la ligne d'hier) et le geste (« Tout va bien ? »).
// Au téléphone la rangée garde sa hauteur même vide (rien ne bouge quand l'heure arrive) ; à l'ordinateur elle est sur la ligne
// du titre. L'en-tête dit l'heure : la pastille flottante « Mis à jour à » se tait sur cet écran (`data-tete-lu`, comme Aujourd'hui).
import React from 'react';
import { tr, date as dateLangue } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Feuille } from '../natif/Feuille.jsx';
import { Groupe, Rangee } from '../natif/index.js';
import { useHeureDonnees, quandLu, vintedPeutDireLu } from '../heureDonnees.js';
import { useIncidentsFraicheur } from '../DonneesDu.jsx';
import { dateDonneesDu } from '../fraicheurIncidents.js';
import { jourParis } from '../dateParis.js';

export default function PucesAchats({ ordi = false }) {
  useLangue();
  const lue = useHeureDonnees('achats');   // (31 déc., v19-vrai) l'heure où Vinted a été LU (sa capture), jamais celle où l'app a relu la base
  const [ouverte, setOuverte] = React.useState(false);
  React.useEffect(() => {
    if (!lue) return undefined;
    try { document.documentElement.setAttribute('data-tete-lu', '1'); } catch (_) { /* rien */ }
    return () => { try { document.documentElement.removeAttribute('data-tete-lu'); } catch (_) { /* rien */ } };
  }, [lue]);
  const l = useIncidentsFraicheur();
  const t = dateDonneesDu(l, ['achats']);
  const jour = t == null ? '' : dateLangue(t, { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' });
  const heure = lue ? quandLu(lue) : '';
  return (
    <div className={'av3-puces' + (ordi ? ' av3-puces-ordi' : '')} data-av3-puces="" data-av3-puces-n={String((heure ? 1 : 0) + (jour ? 1 : 0))}>
      {heure ? <span className="av3-puce" data-av3-a-jour={String(lue)}><span className="av3-puce-point" aria-hidden="true"/>{tr('hd.vinted', { quand: heure })}</span>
        /* (1er janv.) À l'ordinateur, la pastille « Comptes » se pose après cette phrase : pas encore lue, elle tient sa place, invisible (« Comptes » glissait de 128 px). */
        : ordi && !jour && vintedPeutDireLu() ? <span className="av3-puce" aria-hidden="true" data-av3-place="" style={{ visibility: 'hidden' }}><span className="av3-puce-point"/>{tr('hd.vinted', { quand: quandLu(Date.now()) })}</span> : null}
      {jour ? (
        <button type="button" className="av3-puce av3-puce-forte" data-donnees-du={jourParis(t)} aria-haspopup="dialog" aria-expanded={ouverte ? 'true' : 'false'}
          aria-label={tr('av3.donneesDu.pourquoi', { date: jour })} onClick={() => setOuverte(true)}>
          {tr('av3.donneesDu', { date: jour })}<span className="av3-puce-q" aria-hidden="true">?</span>
        </button>
      ) : null}
      {jour ? (
        <Feuille ouverte={ouverte} onFermer={() => setOuverte(false)} titre={tr('av3.donneesDu', { date: jour })} attrs={{ 'data-av3-donnees-du-feuille': '' }}>
          <p className="av3-puce-pourquoi">{tr('fraich.donneesDu.pourquoi')}</p>
          <Groupe>
            <Rangee titre={tr('av3.toutVaBien')} fin="chevron" onClick={() => { setOuverte(false);
              try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=settings&section=toutvabien' })); } catch (_) { /* rien */ } }}
              attrs={{ 'data-av3-tout-va-bien': '' }}/>
          </Groupe>
        </Feuille>
      ) : null}
    </div>
  );
}
