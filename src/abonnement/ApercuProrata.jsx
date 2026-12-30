// ── CE QUE TU PAIES EN CHANGEANT D'OFFRE (26 déc. 2026) ─────────────────────────────────────────────────────────────────
// Posé dans la confirmation (askConfirm `contenu`) : « Tu paies 6,43 € aujourd'hui, puis 19,99 € le 14 janvier. », puis le détail
// (la nouvelle offre, le temps non utilisé, l'avoir). Les montants : ceux de Stripe, lus par le serveur (apercuProrata.js).
import React from 'react';
import { tr, localeCourante, date as dateLangue } from '../i18n/index.js';
import { phraseApercu, lignesApercu, resteAvoir } from './apercuProrata.js';
import { MentionTva } from './MentionTva.jsx';
import './apercuProrata.css';

export const eurosApercu = (centimes) => (centimes / 100).toLocaleString(localeCourante(), { style: 'currency', currency: 'EUR' });
export const textePhrase = (a) => {
  const p = phraseApercu(a);
  if (!p) return '';
  const v = p.v, e = (n) => (n == null ? '' : eurosApercu(n));
  return tr(p.cle, { du: e(v.du), puis: e(v.puis), date: v.date ? dateLangue(v.date, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }) : ''   /* (29 déc.) l'heure de Paris, comme le reste de l'écran */, nom: v.plan ? tr('offres.nom.' + v.plan) : '' });
};

export function ApercuProrata({ a, x = null, note = '' }) {
  const phrase = textePhrase(a);
  if (!phrase) return null;
  const lignes = lignesApercu(a), reste = resteAvoir(a), remise = a.prochain && Number(a.prochain.remise) > 0 ? Number(a.prochain.remise) : 0;
  return (
    <div className="ap" data-apercu-prorata={a.sens} data-apercu-aujourdhui={a.aujourdhui} data-apercu-puis={a.prochain ? a.prochain.centimes : undefined}>
      {note ? <p className="ap-note" role="status" data-apercu-note={note}>{tr(note === 'montant-change' ? 'prorata.note.change' : 'prorata.note.perime')}</p> : null}
      <p className="ap-phrase" data-apercu-phrase="">{phrase} <MentionTva x={x}/></p>
      {lignes.length ? (
        <dl className="ap-detail">
          {lignes.map((l) => <div key={l.cle} data-apercu-ligne={l.cle.split('.').pop()} data-centimes={l.centimes}><dt>{tr(l.cle)}</dt><dd>{(l.centimes < 0 ? '−' : '') + eurosApercu(Math.abs(l.centimes))}</dd></div>)}
          <div className="ap-total" data-apercu-ligne="total" data-centimes={a.aujourdhui}><dt>{tr('prorata.l.total')}</dt><dd>{eurosApercu(a.aujourdhui)}</dd></div>
        </dl>
      ) : null}
      {reste ? <p className="ap-petit" data-apercu-avoir={reste}>{tr('prorata.avoir', { n: eurosApercu(reste) })}</p> : null}
      {remise ? <p className="ap-petit" data-apercu-remise={remise}>{tr('prorata.remise', { n: remise })}</p> : null}
      {a.prixGaranti === true ? <p className="ap-petit" data-apercu-garanti="">{tr('prixGaranti.phrase')}</p> : null}
    </div>
  );
}
export default ApercuProrata;
