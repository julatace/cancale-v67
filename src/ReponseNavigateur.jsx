// La puce « Proposer » (IA de ton navigateur) à côté de SES réponses rapides — src/reponseNavigateur.js (28 nov., ia-sans-cle).
// Visible seulement quand le modèle intégré au navigateur est PRÊT sur l'appareil et que le dernier message est de
// l'acheteur ; le texte validé REMPLIT le champ (rien ne part). Aucune clé, aucun réseau.
import { Glyphe } from './natif/index.js';   // (3 déc., messages-beaux 2) la même rangée que les réponses rapides : icône + mot
import React from 'react';
import { tr, langueCourante } from './i18n/index.js';
import { etatModele, ouvrirSession, demanderJSON, fermerSession, marquerSession } from './iaNavigateur.js';
import { iaHorsOffreIci, raisonIaHorsOffre, offreIa } from './abonnement/IaHorsOffre.jsx';   // (23 déc.) l'IA hors offre : visible, éteinte, la raison
import { consigneReponse, SCHEMA_REPONSE_MESSAGE, messageReponse, aRepondre, lireReponse } from './reponseNavigateur.js';

export default function ReponseNavigateur({ messages = [], vars = {}, sur, onChoisir }) {
  const [modele, setModele] = React.useState(undefined);
  const [etat, setEtat] = React.useState('idle');   // idle | charge | ko | pose (le texte est dans la case, rien n'est parti ; la puce devient la flèche « Refaire »)
  const dernier = React.useRef('');
  React.useEffect(() => { let vivant = true; etatModele({ langue: langueCourante() }).then((e) => { if (vivant) setModele(e); }); return () => { vivant = false; }; }, []);
  // (23 déc., parcours 9,99 €) L'offre ferme l'IA (à l'ordinateur) : la puce reste, éteinte, avec l'offre qui l'ouvre.
  if (modele !== undefined && modele !== 'disponible' && onChoisir && aRepondre(messages) && iaHorsOffreIci()) {
    const raison = raisonIaHorsOffre();
    return (
      <button type="button" className="vrm-mp-rr" data-ia-hors-offre="messages" data-n-famille="second" disabled aria-disabled="true" title={raison}>
        <Glyphe nom="spark" taille={15}/><span>{tr('iaNav.rep.b')}</span><small data-ia-hors-offre-raison={offreIa()}>{' · ' + raison}</small>
      </button>);
  }
  if (modele !== 'disponible' || !onChoisir || !aRepondre(messages)) return null;
  const proposer = async () => {
    if (etat === 'charge') return;
    setEtat('charge');
    const s = await ouvrirSession({ systeme: consigneReponse(langueCourante()), langue: langueCourante() });
    marquerSession(s, { sorte: 'reponse' });   // (27 déc.) le journal de l'IA
    const j = s ? await demanderJSON(s, messageReponse({ messages, vars }) + (dernier.current ? '\nDo NOT reuse this wording: ' + JSON.stringify(dernier.current.slice(0, 300)) : ''), SCHEMA_REPONSE_MESSAGE) : { ok: false };
    fermerSession(s);
    const t = j.ok ? lireReponse(j.objet, { sur }) : null;
    if (t) { dernier.current = t; setEtat('pose'); onChoisir(t); } else setEtat('ko');
  };
  // (27 déc., « qu'on soit au courant de tout ») une fois écrit : la flèche refait CE texte, et il est dit que rien n'est parti.
  return (<>
    <button type="button" className="vrm-mp-rr" data-rr-ia-navigateur={etat} data-n-famille="second" onClick={proposer} disabled={etat === 'charge'}
      title={etat === 'ko' ? tr('iaNav.rep.ko') : etat === 'pose' ? tr('iaC.refaire') : [tr('iaC.l.proposer.fera'), tr('iaC.l.proposer.jamais'), tr('iaC.moteur.chrome')].join(' ')}>
      <Glyphe nom={etat === 'pose' ? 'sync' : 'spark'} taille={15}/><span>{etat === 'pose' ? tr('iaC.refaire') : etat === 'charge' ? tr('iaNav.rep.charge') : etat === 'ko' ? tr('iaNav.rep.koCourt') : tr('iaNav.rep.b')}</span>
    </button>
    {etat === 'pose' ? <small role="status" data-rr-ia-pose="" style={{ alignSelf: 'center', flex: 'none', fontSize: 13, color: 'var(--n-encre-2, var(--n-gris))' }}>{tr('iaC.pose')}</small> : null}
  </>);
}
