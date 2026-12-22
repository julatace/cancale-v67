// ── src/messages/SegmentMessages.jsx — « Conversations · Favoris » (21 déc., lot messages-favoris-21dec) ─────────────────────
// Le choix de la zone de Messages : deux TUILES, la choisie enfoncée avec sa diode de 6 px — jamais une pilule (vrm-design :
// « actif = enfoncé + diode »). Un nombre à côté quand il est LU (non lus, nouveaux favoris) ; « pas su » ⇒ rien.
import React from 'react';
import './messages-21dec.css';

export function SegmentMessages({ valeur, onChange, options = [], label = '', attrs = null }) {
  return (
    <div className="vms-seg" role="tablist" aria-label={label} {...(attrs || {})}>
      {options.map((o) => { const on = o.v === valeur;
        return <button key={o.v} type="button" role="tab" aria-selected={on} aria-pressed={on} className={'vms-tuile' + (on ? ' is-actif' : '')} data-msg-seg={o.v} onClick={() => onChange(o.v)}>
          <span className="vms-diode" aria-hidden="true"/>
          <span className="vms-lib">{o.l}</span>
          {Number.isFinite(o.n) && o.n > 0 ? <span className="vms-n">{o.n > 99 ? '99+' : o.n}</span> : null}
        </button>; })}
    </div>
  );
}
export default SegmentMessages;
