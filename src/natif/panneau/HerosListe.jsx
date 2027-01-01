// ── src/natif/panneau/HerosListe.jsx — LE GRAND CHIFFRE d'un écran de liste, à l'ordinateur (31 déc.) ──
// Julien : « ça doit ressembler plus à l'onglet Ma journée sur iPhone ; beaucoup plus visuel ; tout simplifié ; des boutons simples à
// comprendre ». Une ligne grise, LE chiffre de l'écran, une ligne de détail, et UN geste à droite. Une vue : le chiffre vient de l'écran.
//   valeur : undefined = en lecture (la place est tenue) · null = pas su (« — ») · un nombre
import React from 'react';
import { nombre } from '../../i18n/index.js';

export default function HerosListe({ surtitre = '', valeur, plancher = '', unite = '', sous = null, geste = null, attrs = null }) {
  const lu = typeof valeur === 'number' && Number.isFinite(valeur);
  return (
    <div className="px-heros" data-px-heros={lu ? String(valeur) : valeur === null ? 'pas-su' : 'lecture'} {...(attrs || {})}>
      <div className="px-heros-t">
        <p className="px-heros-sur">{surtitre || '\u00a0'}</p>
        <p className="px-heros-n">{plancher && lu ? <small className="px-heros-p">{plancher} </small> : null}<b>{lu ? nombre(valeur) : valeur === null ? '—' : <span className="n-os px-heros-os" aria-hidden="true"/>}</b> <span>{unite}</span></p>
        <p className="px-heros-sous">{sous || '\u00a0'}</p>
      </div>
      {geste ? <div className="px-heros-g">{geste}</div> : null}
    </div>
  );
}
