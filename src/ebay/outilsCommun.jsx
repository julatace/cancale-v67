// ── src/ebay/outilsCommun.jsx — ce que les Outils eBay et la section Dropshipping partagent (22 déc., dropshipping-ecrans) ──
// La lecture gardée 3 minutes (`useLu`), l'écriture (`ecrireEbay` : `write: true`, SA confirmation est demandée par l'écran),
// les rangées « … » (en cours) et « — » (pas su, Réessayer), le choix d'un fichier (lu dans le navigateur, rien n'est envoyé).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { tr } from '../i18n/index.js';
import { appelerEbay } from '../ebayRequetes.js';
import { Rangee, Bouton } from '../natif/index.js';
export { DS_VISIBLE, poserDsVisible } from './dsVisible.js';

const avecCompte = (p, compte) => ({ ...(p || {}), ...(compte && compte !== 'principal' ? { compte } : {}) });
export const lireEbay = (action, payload, compte, headers) => appelerEbay(action, avecCompte(payload, compte), headers).catch((e) => ({ ok: false, reason: (e && e.reason) || 'pas-su', error: e && e.message }));
export const ecrireEbay = (action, payload, compte, headers) => appelerEbay(action, avecCompte(payload, compte), headers, { write: true }).catch((e) => ({ ok: false, reason: (e && e.reason) || 'pas-su', error: e && e.message }));

// Une lecture (gardée 3 minutes par compte, action et charge) : undefined en cours · réponse (ok:false = pas su).
const CACHE = new Map();
export function useLu(action, compte, headers, payload = null, inactif = false) {
  const cle = action + ':' + (compte || 'principal') + ':' + JSON.stringify(payload || {});
  const [lu, setLu] = useState(() => { const c = CACHE.get(cle); return c && Date.now() - c.at < 180000 ? c.data : undefined; });
  const lire = useCallback(async (force) => {
    const c = CACHE.get(cle);
    if (!force && c && Date.now() - c.at < 180000) { setLu(c.data); return; }
    setLu(undefined);
    const data = await lireEbay(action, payload, compte, headers);
    if (data && data.ok !== false) CACHE.set(cle, { data, at: Date.now() });
    setLu(data);
  }, [cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!inactif) lire(false); }, [lire, inactif]);
  return [lu, () => lire(true), (data) => { CACHE.set(cle, { data, at: Date.now() }); setLu(data); }];
}
export function LignePasSu({ onReessayer, attrs = null }) {
  return <Rangee titre={tr('edso.pasSu')} valeur="—" fin={onReessayer ? 'chevron' : null} onClick={onReessayer || null} attrs={{ 'data-edso-pas-su': '', ...(attrs || {}) }}/>;
}
export const LigneEnCours = () => <Rangee titre={tr('edso.lecture')} valeur="…" attrs={{ 'data-edso-en-cours': '' }}/>;

// Lire un fichier choisi (ou collé) : le texte, rien d'autre (aucun envoi).
export function ChoixFichier({ onTexte, libelle, attrs = null }) {
  const ref = useRef(null);
  return (
    <>
      <input ref={ref} type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" hidden onChange={async (e) => { const f = e.target.files && e.target.files[0]; if (f) onTexte(await f.text(), f.name); e.target.value = ''; }}/>
      <Bouton variante="teinte" onClick={() => ref.current && ref.current.click()} attrs={{ 'data-edso-fichier': '', ...(attrs || {}) }}>{libelle || tr('edso.lot.choisir')}</Bouton>
    </>
  );
}

export const FAMILLES_NIV = ['defauts', 'cas', 'retard', 'suivi', 'ventes', 'montant', 'autre', 'prevu', 'nonRecu', 'nonConforme', 'retardColis', 'jourColis'];
