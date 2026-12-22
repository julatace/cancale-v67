// ═══════════════════════════════════════════════════════════════════════════
// LES COMPTEURS DU GRATUIT EN UNE LIGNE (22 déc. 2026, parametres-clairs, défaut D8)
// ═══════════════════════════════════════════════════════════════════════════
// « 3/5 republications ce mois · 1/2 offres aujourd’hui · 4/10 favoris cette semaine » (chaque compteur entier, jamais coupé ;
// la ligne passe à la suivante entre deux compteurs), visible sans toucher « Pourquoi ? » : sur la rangée de
// l'offre Gratuit (Abonnement) et dans « Connexions ». Les nombres viennent du serveur (`lignesQuotas`, offresApp.js) ;
// un compteur pas su s'écrit « — » (jamais 0). Hors Gratuit (aucun quota rendu) : rien.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { lignesQuotas } from './offresApp.js';

// Un compteur : « 3/5 republications ce mois » — la période vient du serveur (`periode`), jamais supposée.
const unQuota = (q) => `${tr(`lq.${q.action}`, { n: q.utilise == null ? '—' : q.utilise, max: q.plafond })} ${tr(`lq.p.${q.periode}`)}`;
export function texteQuotas(x) {
  const l = lignesQuotas(x);
  if (!l.length) return '';
  return l.map(unQuota).join(' · ');
}
export function LigneQuotas({ x, className = '' }) {
  const l = lignesQuotas(x);
  if (!l.length) return null;
  return (
    <div className={'vrm-lq' + (className ? ' ' + className : '')} data-ligne-quotas="" style={{ fontSize: 13, lineHeight: '18px', fontVariantNumeric: 'tabular-nums', marginTop: 4 }}>
      {l.map((q, i) => (
        <React.Fragment key={q.action}>{i ? ' · ' : ''}<span data-quota-ligne={q.action} data-quota-utilise={q.utilise == null ? 'pas-su' : q.utilise} data-quota-plein={q.plein ? '' : undefined}
          style={{ whiteSpace: 'nowrap', fontWeight: q.plein ? 600 : undefined }}>{unQuota(q)}</span></React.Fragment>
      ))}
    </div>
  );
}
export default LigneQuotas;
