// ── src/admin/RappelGrowthCheck.jsx — le rappel « Application Growth Check » d'eBay (24 déc., propriétaire seul) ──────────
// Une carte en tête de l'Administration : la route `/api/compte?mode=pilotage&quoi=growthcheck` décide (seuils lus au serveur :
// 20 comptes eBay reliés, ou 50 % du quota global trois jours d'affilée — api/_lib/ebay-growth-check.js) et refuse tout
// autre compte (403). « C'est fait » ⇒ la carte disparaît pour toujours. Rien à dire, refus ou panne ⇒ rien n'est affiché
// (ce n'est pas une alerte à inventer) ; le « C'est fait » raté le dit.
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Groupe, Rangee } from '../natif/index.js';

export const ROUTE_GC = '/api/compte?mode=pilotage&quoi=growthcheck';

export default function RappelGrowthCheck({ entetes, fetcher = (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null) }) {
  useLangue();
  const [lu, setLu] = React.useState(undefined);
  const [envoi, setEnvoi] = React.useState('');
  React.useEffect(() => {
    let mort = false;
    (async () => {
      let j = null;
      try { const r = await fetcher(ROUTE_GC, { headers: entetes ? entetes() : {}, cache: 'no-store' }); j = r.ok ? await r.json().catch(() => null) : null; } catch (_) { j = null; }
      if (!mort) setLu(j && j.ok === true ? j : null);
    })();
    return () => { mort = true; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!lu || lu.afficher !== true) return null;
  const fait = async () => {
    setEnvoi('envoi');
    let ok = false;
    try { const r = await fetcher(ROUTE_GC, { method: 'POST', headers: { ...(entetes ? entetes() : {}), 'Content-Type': 'application/json' }, body: JSON.stringify({ fait: true }) }); ok = r.ok; } catch (_) { ok = false; }
    if (ok) setLu({ ok: true, afficher: false }); else setEnvoi('rate');
  };
  const raison = lu.raison === 'comptes' ? tr('gc.raison.comptes', { n: lu.comptes == null ? '—' : lu.comptes }) : tr('gc.raison.quota', { n: lu.jours == null ? '—' : lu.jours });
  return (
    <Groupe titre={tr('gc.titre')} attrs={{ 'data-growth-check': lu.raison || '' }}>
      <Rangee titre={raison} lignes={2} sousTitre={tr('gc.chemin', { chemin: lu.chemin || '' })} sousLignes={3} ton="ambre" attrs={{ 'data-growth-check-raison': '' }}/>
      <Rangee titre={envoi === 'envoi' ? tr('gc.envoi') : tr('gc.fait')} sousTitre={envoi === 'rate' ? tr('gc.rate') : ''} onClick={envoi === 'envoi' ? null : fait}
        valeur={tr('gc.fait.valeur')} valeurForte attrs={{ 'data-growth-check-fait': '' }}/>
    </Groupe>
  );
}
