// ── src/admin/parcoursClient/EcranParcoursClient.jsx — ADMINISTRATION → « PARCOURS CLIENT » (28 déc. 2026) ────────────────────────────
// Julien : « le parcours d'un nouveau client, je veux le voir en onglet, dans l'administration, sur mon compte administrateur ».
// Une ligne par étape, dans l'ordre (./etapes.js) : son nom, son état (« OK » ou le défaut vu par le banc), « Voir » rouvre le VRAI
// écran dans le lecteur des animations (cadre bac à sable : rien n'est écrit ni envoyé). « Tout voir à la suite » enchaîne le parcours.
// Rien ne se charge tant qu'il n'a pas touché « Voir ». Derrière la porte du propriétaire (../EcranAdministration.jsx), chargé à la demande.
import React from 'react';
import { tr, date as dateI18n } from '../../i18n/index.js';
import { useLangue } from '../../i18n/react.js';
import { Lecteur } from '../animations/EcranAnimations.jsx';
import { ETAPES_CLIENT, VERIFIE_LE, adresseEtape } from './etapes.js';
import '../animations/animations.css';
import './parcours-client.css';

export const nomEtapeClient = (e) => tr('pcl.n.' + e.id);

export default function EcranParcoursClient() {
  useLangue();
  const [ouvert, poserOuvert] = React.useState(null);   // { liste, depart, suite }
  const retour = React.useRef(null);
  const ouvrir = (o) => { retour.current = document.activeElement; poserOuvert(o); };
  const fermer = React.useCallback(() => { poserOuvert(null); try { retour.current && retour.current.focus({ preventScroll: true }); } catch (_) {} }, []);
  const defauts = ETAPES_CLIENT.filter((e) => e.etat !== 'ok').length;
  return (
    <div className="an pc" data-parcours-client={ETAPES_CLIENT.length} data-pc-defauts={defauts}>
      <div className="an-tete">
        <p>{tr('pcl.intro', { date: dateI18n(VERIFIE_LE + 'T12:00:00Z', { day: 'numeric', month: 'long' }) })}</p>
        <button type="button" className="an-b an-b-vif" onClick={() => ouvrir({ liste: ETAPES_CLIENT, depart: 0, suite: true })} data-pc-tout="">{tr('anim.tout', { n: ETAPES_CLIENT.length })}</button>
      </div>
      <p className="pc-bilan" data-pc-bilan={defauts ? 'defauts' : 'ok'}>{defauts ? tr('pcl.bilan.defauts', { n: defauts }) : tr('pcl.bilan.ok')}</p>
      <ol className="an-grille pc-liste">
        {ETAPES_CLIENT.map((e, i) => (
          <li key={e.id} data-pc-etape={e.id} data-pc-etat={e.etat}>
            <b><i>{i + 1}</i>{nomEtapeClient(e)}</b>
            <p className={'pc-etat' + (e.etat === 'ok' ? '' : ' is-defaut')}>
              <span className="pc-diode" aria-hidden="true"/>
              {e.etat === 'ok' ? tr('pcl.ok') : tr('pcl.d.aReprendre') + ' · ' + tr('pcl.d.' + e.id)}
            </p>
            <button type="button" className="an-b" onClick={() => ouvrir({ liste: [e], depart: 0, suite: false })} aria-label={tr('anim.voirQuoi', { quoi: nomEtapeClient(e) })} data-pc-voir={e.id}>{tr('anim.voir')}</button>
          </li>
        ))}
      </ol>
      {ouvert ? <Lecteur {...ouvert} onFermer={fermer} nommer={nomEtapeClient} adresse={adresseEtape} attrs={{ 'data-pc-lecteur': '' }}/> : null}
    </div>
  );
}
