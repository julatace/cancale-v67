// ── src/kops/LigneKops.jsx — KOPS, EN UNE LIGNE (27 déc. 2026) ───────────────────────────────────────────────────────────
// Julien : relier un achat ⇒ « Tu achètes sur Kops ? VRM peut lire tes achats. », discrète, vers la mise en route existante (Comptes) ; et Kops
// dans « Comptes à relier », sobre, relié ou pas relié. Aucune écriture, aucune relance : l'état vient de `etatSuiviOutil` (src/outilSuivi.js), lu une
// fois ; pas su ⇒ la ligne le dit (« — »), jamais « pas relié ».
import React from 'react';
import { tr } from '../i18n/index.js';
import { lireSuiviTiers } from '../App.jsx';
import { etatSuiviOutil } from '../outilSuivi.js';

export const allerKops = () => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=vintedaccounts' })); } catch (_) { /* rien */ } };
// undefined : en lecture · null : pas su · true / false.
export const kopsRelie = (e) => (e === undefined ? undefined : !e ? null : e.relie === true);
export function useKopsRelie() {
  const [v, setV] = React.useState(undefined);
  React.useEffect(() => { let mort = false; Promise.resolve(lireSuiviTiers()).then((s) => { if (!mort) setV(s ? etatSuiviOutil({ suivi: s, code: 't3' }) : null); }, () => { if (!mort) setV(null); }); return () => { mort = true; }; }, []);
  return kopsRelie(v);
}
// La ligne discrète sous « Relier un achat » : seulement quand Kops n'est PAS relié (su).
export function InviteKops({ relie, onOuvrir = allerKops }) {
  if (relie !== false) return null;
  return <button type="button" className="n-fr-lien lk-invite" data-kops-invite="" onClick={onOuvrir}>{tr('lk.invite')}</button>;
}
