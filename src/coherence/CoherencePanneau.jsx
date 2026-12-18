// ══════════════════════════════════════════════════════════════════════════════
//  RÉGLAGES → SÉCURITÉ DES DONNÉES : « COHÉRENCE DES DONNÉES » (11 déc., lot coherence-donnees)
//  La liste lisible des invariants (src/coherence/invariants.js) : chacun, son état
//  sur CET appareil (le journal de la garde) — « ok », « N à vérifier » avec ses n°,
//  ou « pas encore vérifié » (pas su ≠ ok). Le contrôle de la nuit (serveur) a sa
//  propre ligne dans « Tout va bien ? » (`coherence-donnees`). Textes par tr().
// ══════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { INVARIANTS } from './invariants.js';
import { useJournalCoherence } from './LigneAVerifier.jsx';

const heure = (ms) => { try { return new Date(ms).toLocaleString(localeCourante(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };

export default function CoherencePanneau() {
  const j = useJournalCoherence();
  const r = (j && j.resultat) || {};
  const enDefaut = INVARIANTS.filter((I) => r[I.cle] && Number.isInteger(r[I.cle].n) && r[I.cle].n > 0);
  return (
    <div className="vrm-coherence-panneau" style={{ border: '1px solid var(--n-bord)', background: 'var(--n-carte)', borderRadius: 12, padding: '12px 14px', marginTop: 10 }} data-coherence-panneau="" data-coherence-defauts={String(enDefaut.length)}>
      <div className="vrm-titre-panneau vrm-coherence-titre" style={{ fontSize: 13, fontWeight: 600, color: 'var(--n-encre)' }}>{tr('coherence.panneau.titre')}</div>
      <p className="vrm-coherence-sous" style={{ fontSize: 12, color: 'var(--n-encre-2)', margin: '2px 0 6px' }}>{j && j.at ? tr('coherence.panneau.at', { quand: heure(j.at) }) : tr('coherence.panneau.jamais')}</p>
      <ul className="vrm-coherence-liste" style={{ listStyle: 'none', margin: 0, padding: 0, fontSize: 12, color: 'var(--n-encre-2)', lineHeight: 1.6 }}>
        {INVARIANTS.map((I) => {
          const x = r[I.cle];
          const etat = !x ? 'passu' : x.n === null ? 'passu' : x.n > 0 ? 'defaut' : 'ok';
          return (
            <li key={I.cle} data-coherence-inv={I.cle} data-coherence-etat={etat}>
              <b style={{ color: 'var(--n-encre)', fontWeight: etat === 'defaut' ? 700 : 500 }}>{tr(`coherence.nom.${I.cle}`)}</b>
              <span> · {etat === 'ok' ? tr('coherence.etat.ok') : etat === 'passu' ? tr('coherence.etat.passu') : tr(`coherence.r.${I.cle}`, { n: x.n })}</span>
              {etat === 'defaut' && x.ids && x.ids.length ? <span className="vrm-coherence-ids"> ({x.ids.slice(0, 5).join(', ')}{x.ids.length > 5 ? '…' : ''})</span> : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
