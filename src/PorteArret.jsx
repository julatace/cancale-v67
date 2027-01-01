// LA PORTE « TOUT ARRÊTER » (1er janv. 2027) — la même aux trois endroits où on la cherche (Discrétion, Mode vacances,
// Rythme des comptes) : le même état en grand, le même mot, le même « Reprendre ». Règle : src/arretTout.js.
import React from 'react';
import { Bouton } from './App.jsx';
import { tr, heure } from './i18n/index.js';
import { Pourquoi } from './natif/Actions.jsx';
import { useArretTout } from './useArretTout.jsx';

const quand = (at) => heure(Number(at), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });

export function PorteArret({ porte, vacances = false, detail = null, apres = null, attrsBouton = {} }) {
  const [e, poser] = useArretTout();
  const agir = async () => { await poser(!e.on, { vacances: vacances && !e.on }); if (apres) apres(); };
  const a = typeof attrsBouton === 'function' ? attrsBouton(e.on) : attrsBouton;
  return (
    <section className="vrm-porte-arret" data-porte-arret={porte} data-arret={e.on ? 'arrete' : 'marche'} data-arret-vacances={e.vacances ? '1' : '0'}>
      <div className="vrm-porte-arret-tete">
        <div className="vrm-porte-arret-texte" role="status">
          <b data-arret-titre="">{tr(e.on ? (e.vacances ? 'arr.vacances' : 'arr.arrete') : 'arr.marche')}</b>
          <span data-arret-ligne="">{e.on ? tr('arr.depuis', { d: quand(e.at) }) : tr('arr.quoi')}</span>
        </div>
        <Bouton variante={e.on ? 'primaire' : 'secondaire'} {...a} data-arret-bouton={e.on ? 'reprendre' : 'arreter'} onClick={agir}>{tr(e.on ? 'disc.tout.reprendre' : 'securite.toutArreter')}</Bouton>
      </div>
      {e.on ? detail : null}
      <Pourquoi attrs={{ 'data-arret-pourquoi': '' }}>{tr(vacances ? 'pvac.pourquoi' : 'arret.pourquoi')}</Pourquoi>
    </section>
  );
}
