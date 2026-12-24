// src/emails/ChoixEmails.jsx
// ────────────────────────────────────────────────────────────────────────────
// (24 déc., proposition 251 — Julien : « les gens reçoivent des mails constamment ») L'ÉCRAN « TES E-MAILS », sur le modèle de
// « Tes notifications » : chaque e-mail que VRM peut envoyer, son aperçu (le sujet tel qu'il arrive dans sa boîte, tiré des
// VRAIS textes, api/_lib/mail-textes.js, chargé à la demande) et, pour les facultatifs, l'interrupteur de toujours
// (`rendreReglage`, les composants de Réglages qui écrivent par les routes du serveur). Les e-mails toujours envoyés disent
// pourquoi, sans interrupteur. La règle « un facultatif par jour » vit au serveur (api/_lib/mails-jour.js).
// Ouvert depuis Réglages → Notifications → « Par e-mail » (« Tes e-mails ») : sur SON geste seulement.
// ────────────────────────────────────────────────────────────────────────────
import React from 'react';
import { tr, langueCourante } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Feuille } from '../natif/Feuille.jsx';
import { sortesDuGroupe, sujetDe } from './sortesEmails.js';
import './choix-emails.css';

function ApercuBoite({ sujet, attrs = null }) {
  return (
    <div className="vrm-ce-boite" {...(attrs || {})}>
      <span className="vrm-ce-pastille" aria-hidden="true">V</span>
      <span className="vrm-ce-txt">
        <span className="vrm-ce-tete"><b>VRM</b><span className="vrm-ce-quand">{tr('notifChoix.maintenant')}</span></span>
        <span className="vrm-ce-sujet">{sujet}</span>
      </span>
    </div>
  );
}

export function ChoixEmails({ tm, rendreReglage = null }) {
  useLangue();
  const langue = langueCourante();
  const sujet = (s) => (s.sujet ? (tm ? sujetDe(s, tm, langue) : '…') : tr('p251.mails.secu.ex'));
  return (
    <div className="vrm-ce" data-ce-liste="">
      <p className="vrm-ce-intro">{tr('p251.mails.intro')}</p>
      <p className="vrm-ce-note" data-ce-plafond="1">{tr('p251.mails.plafond')}</p>
      <section className="vrm-ce-groupe" data-ce-groupe="choix">
        <h3 className="vrm-ce-groupe-titre">{tr('p251.mails.g.choix')}</h3>
        <div className="vrm-ce-carte">
          {sortesDuGroupe('choix').map((s) => (
            <div key={s.id} className="vrm-ce-rangee" data-ce-sorte={s.id}>
              {rendreReglage ? rendreReglage(s.reglage) : <b className="vrm-ce-nom">{tr('p251.mails.n.' + s.id)}</b>}
              <ApercuBoite sujet={sujet(s)} attrs={{ 'data-ce-apercu': s.id }}/>
            </div>
          ))}
        </div>
      </section>
      <section className="vrm-ce-groupe" data-ce-groupe="toujours">
        <h3 className="vrm-ce-groupe-titre">{tr('p251.mails.g.toujours')}</h3>
        <div className="vrm-ce-carte">
          {sortesDuGroupe('toujours').map((s) => (
            <div key={s.id} className="vrm-ce-rangee" data-ce-sorte={s.id} data-ce-toujours="">
              <span className="vrm-ce-nom"><b>{tr('p251.mails.n.' + s.id)}</b><small>{tr('p251.mails.p.' + s.id)}</small></span>
              <ApercuBoite sujet={sujet(s)} attrs={{ 'data-ce-apercu': s.id }}/>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

// La feuille : les textes des e-mails se chargent à sa PREMIÈRE ouverture (un morceau à part, jamais au démarrage).
export function FeuilleChoixEmails({ ouverte, onFermer, rendreReglage }) {
  useLangue();
  const [tm, setTm] = React.useState(null);
  React.useEffect(() => {
    if (!ouverte || tm) return undefined;
    let mort = false;
    import('../../api/_lib/mail-textes.js').then((m) => { if (!mort && m && typeof m.tm === 'function') setTm(() => m.tm); }).catch(() => {});
    return () => { mort = true; };
  }, [ouverte]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Feuille ouverte={!!ouverte} onFermer={onFermer} titre={tr('p251.mails.titre')} detente="pleine" terminer={tr('notifChoix.ok')} attrs={{ 'data-ce-feuille': ouverte ? '1' : '' }}>
      {ouverte ? <ChoixEmails tm={tm} rendreReglage={rendreReglage}/> : null}
    </Feuille>
  );
}
