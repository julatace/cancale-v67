// (19 déc., app intelligente) Réglages → Le robot : couper ses conseils (ce qui ne va pas reste dit), voir ce qu'il a dit
// à chacun de ses messages, ce qu'il a appris (les écrans les plus ouverts), tout remettre à zéro. Une seule mémoire
// (`src/robot/memoire.js`), la même que celle du robot : rien ne se réécrit par-dessus.
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Groupe } from '../natif/Groupe.jsx';
import { Rangee } from '../natif/Rangee.jsx';
import { Bouton } from '../natif/Bouton.jsx';
import { etatsCatalogue, remettreAZero } from './guide.js';
import { memo, poserMemo, abonnerMemoire } from './memoire.js';
import { onCloudReady, isCloudReady } from '../App.jsx';
import { reglerLundi } from './conseils/jour.js';
import { memoireJour, poserMemoireJour, abonnerMemoireJour } from './conseils/memoireJour.js';

const ETATS = ['jamais', 'dit', 'plustard', 'non', 'fait', 'ignore'];
const nomEcran = (id) => { const v = tr('nav.' + id); return v === 'nav.' + id ? null : v; };

export default function ReglagesRobot({ toast = null }) {
  useLangue();
  const [m, setM] = React.useState(() => (isCloudReady() ? memo() : null));
  React.useEffect(() => { const off = abonnerMemoire(setM); if (!isCloudReady()) onCloudReady(() => setM(memo())); return off; }, []);
  // (22 déc., robot-ia) Le bilan du lundi : allumé par défaut, SON interrupteur (mémoire synchronisée du conseil du jour).
  const [mj, setMj] = React.useState(() => memoireJour());
  React.useEffect(() => abonnerMemoireJour(setMj), []);
  if (!m) return <p className="vrm-cf-doux" data-robot-reglage="attente" style={{ margin: 0 }}>—</p>;
  const ecrans = Object.entries(m.u.f).map(([id, n]) => [nomEcran(id), n]).filter(([nom]) => nom).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const messages = etatsCatalogue(m).filter((x) => x.sorte !== 'anomalie');
  return (
    <div data-robot-reglage="" style={{ display: 'grid', gap: 16 }}>
      <Groupe niveau={3}>
        <Rangee titre={tr('rg.reglage.coupe')} sousTitre={tr('rg.reglage.coupeSous')}
          interrupteur={{ actif: !m.coupe, libelle: tr('rg.reglage.coupe'), onChange: (on) => poserMemo({ ...m, coupe: !on }, true), attrs: { 'data-robot-coupe': m.coupe ? 'off' : 'on' } }}/>
        {mj !== undefined ? <Rangee titre={tr('rbia.reglage.lundi')} sousTitre={tr('rbia.reglage.lundiSous')}
          interrupteur={{ actif: !(mj.reglages && mj.reglages.lundi === false), libelle: tr('rbia.reglage.lundi'), onChange: (on) => poserMemoireJour(reglerLundi(mj, on)),
            attrs: { 'data-robot-ia-lundi-reglage': mj.reglages && mj.reglages.lundi === false ? 'off' : 'on' } }}/> : null}
      </Groupe>
      <Groupe titre={tr('rg.titre')} niveau={3}>
        {messages.map((x) => (
          <Rangee key={x.id} titre={tr('rg.nom.' + x.id)} valeur={tr('rg.etat.' + (ETATS.includes(x.etat) ? x.etat : 'jamais'))}
            attrs={{ 'data-robot-message': x.id, 'data-robot-etat': x.etat }}/>
        ))}
      </Groupe>
      <Groupe titre={tr('rg.reglage.appris')} niveau={3} pied={ecrans.length ? tr('rg.reglage.ecrans') : ''}>
        {ecrans.length
          ? ecrans.map(([nom, n]) => <Rangee key={nom} titre={nom} valeur={String(n)} attrs={{ 'data-robot-ecran': '' }}/>)
          : <Rangee titre={tr('rg.reglage.rien')} attrs={{ 'data-robot-ecran': 'rien' }}/>}
      </Groupe>
      <Bouton variante="teinte" attrs={{ 'data-robot-zero': '' }}
        onClick={() => { poserMemo(remettreAZero(m), true); if (toast) toast(tr('rg.reglage.zeroFait')); }}>{tr('rg.reglage.zero')}</Bouton>
    </div>
  );
}
