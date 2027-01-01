// ── (30 déc. 2026, décision de Julien) « TES DONNÉES SERONT EFFACÉES LE … » ─────────────────────────────────────────────
// Une ligne calme (teal, jamais rouge : rien n'est perdu tant qu'il peut tout télécharger) + « Tout télécharger ».
// La DATE vient du serveur seulement (api/compte.js `mode=abonnement` → `effacement`, règle de api/_lib/clients-partis.js) :
// sans elle (accès offert, SMTP pas prêt, accès pas su, propriétaire), ce composant ne rend RIEN — jamais une date devinée.
// `telecharger` : la vraie action (src/toutTelecharger.js `telechargerTout`), qui rend { ok, nom } ou { ok:false }.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Pourquoi } from '../natif/Actions.jsx';

export function EffacementPrevu({ effacement, telecharger, attrs = null }) {
  const [etat, setEtat] = React.useState({ q: 'repos' });
  if (!effacement || !effacement.leTexte) return null;
  const lancer = async () => {
    if (etat.q === 'occupe') return;
    setEtat({ q: 'occupe' });
    let r = null;
    try { r = await telecharger(); } catch (_) { r = null; }
    setEtat(r && r.ok ? { q: 'fait', nom: r.nom || '' } : { q: 'rate' });
  };
  return (
    <div className="vrm-effacement" data-effacement-prevu="" data-effacement-le={effacement.le} {...(attrs || {})}
      style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12, padding: '10px 12px', borderRadius: 12, background: 'var(--n-teal-fond, #DAF0F0)', border: '1px solid var(--n-teal-bord, #BCE3E3)', color: 'var(--n-teal, #0D6A6B)', textAlign: 'left' }}>
      <p style={{ margin: 0, fontWeight: 600, fontSize: 14, lineHeight: 1.35 }} data-effacement-ligne="">{tr('purge.ligne', { date: effacement.leTexte })}</p>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <button type="button" className="sb-touche" data-apercu-garde="" data-tout-telecharger="" disabled={etat.q === 'occupe'} aria-busy={etat.q === 'occupe' || undefined}
          onClick={lancer} style={{ minHeight: 44, color: 'var(--n-teal, #0D6A6B)', fontWeight: 600 }}>
          {etat.q === 'occupe' ? tr('purge.prepare') : tr('purge.telecharger')}
        </button>
        {etat.q === 'fait' ? <span role="status" data-tout-telecharger-fait="" style={{ fontSize: 13 }}>{tr('purge.fait', { nom: etat.nom })}</span> : null}
        {etat.q === 'rate' ? <span role="alert" data-tout-telecharger-rate="" style={{ fontSize: 13 }}>{tr('purge.rate')}</span> : null}
      </div>
      <Pourquoi attrs={{ 'data-apercu-garde': '' }}>{tr('purge.pourquoi')}</Pourquoi>
    </div>
  );
}
export default EffacementPrevu;
