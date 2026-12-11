// (8 déc., budget-vitesse Messages) Les offres Vestiaire en tête de Messages, sorties de Vestiaire.jsx : Messages ne charge plus
// tout l'écran Vestiaire pour elles (le morceau `OffresVestiaire` reste à la demande, seulement s'il y a des offres). Code inchangé.
import React, { useState } from 'react';
import { SUPABASE_URL, lireBaseRelue, cleNum, extSait, vmrCmd, load, urlPhotoVc, aLaDemande } from '../App.jsx';
import { offresVestiaire } from '../offresVestiaire.js';
import { plancherOffreVc } from '../offresVestiairePlancher.js';
const OffresVcALaDemande = aLaDemande(() => import('../OffresVestiaire.jsx'));
// (4 nov., 5.319) La photo d'un article dans une offre Vestiaire (adresse images.vestiairecollective.com vérifiée).
export function PhotoOffreVc({ src, className }) {
  const [ko, setKo] = useState(false);
  const url = urlPhotoVc(src);
  return url && !ko ? <img src={url} className={className} alt="" loading="lazy" data-vrm-vignette="" onError={() => setKo(true)}/> : <span className={className} aria-hidden="true"/>;
}
// (30 nov., ext. 5.467 `vcaccepteroffre`) LES OFFRES VESTIAIRE DANS « MESSAGES » (tous les sites). Depuis le 20 nov. soir, Messages
// montre toujours tous ses sites (`rendreTache`) : l'écran Messages · Vestiaire — et ses offres — n'était plus joignable (le
// lien de Ma journée `?tab=messages&site=vestiaire` menait à la liste commune, sans offre). Les offres REÇUES (et envoyées)
// s'affichent donc ici, en tête de Messages, seulement s'il y en a ; rien lu ⇒ rien (jamais « 0 offre »).
export function OffresVestiaireMessages() {
  const [d, setD] = React.useState(undefined);
  const relire = React.useCallback(async () => {
    const [jo, jr, jl, ju] = await Promise.all([
      lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_offres&select=offres:data->offres,lecture:data->lecture,capturedAt:data->>capturedAt`),
      lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_offres_recette&select=accepter:data->accepter,refuser:data->refuser,contre:data->contre`),
      lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_listings&select=liens:data->liens`),
      lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_offres_ui&select=c:data->contre->appris`).catch(() => null),   // 5.472
    ]);
    if (!Array.isArray(jo)) { setD(null); return; }
    setD({ offres: jo[0] || {}, recettes: Array.isArray(jr) ? (jr[0] || {}) : null, apprisContre: Array.isArray(ju) ? (ju[0] ? ju[0].c === true : false) : null, liens: (Array.isArray(jl) && jl[0] && jl[0].liens) || {} });
  }, []);
  React.useEffect(() => { relire(); }, [relire]);
  React.useEffect(() => {
    const f = (e) => { const x = e && e.detail; if (x && x.type === 'maj' && x.quoi === 'vestiaire') relire(); };
    window.addEventListener('vrm:ext', f); return () => window.removeEventListener('vrm:ext', f);
  }, [relire]);
  if (!d) return null;
  const etat = offresVestiaire(d.offres);
  if (etat.etat !== 'lu' || (!etat.aTrancher.length && !etat.enAttente.length)) return null;
  const numDe = (pid) => cleNum((pid && d.liens[pid]) || '');
  return (
    <div className="vrm-msg-offres-vc" data-msg-offres-vc={etat.aTrancher.length} style={{ padding: '12px 16px 0' }}>
      <OffresVcALaDemande etat={etat} recettes={d.recettes} apprisContre={d.apprisContre} cap={extSait('vcoffrerepondre')} numDe={numDe} Photo={PhotoOffreVc}
        envoyer={async (m) => { const r = await vmrCmd(m, 45000); relire(); return r; }}
        plancherDe={(pid) => plancherOffreVc(numDe(pid), load('vinted_annonce_numeros', {}) || {}, load('vinted_buyprice_by_num', {}) || {})}/>
    </div>
  );
}
