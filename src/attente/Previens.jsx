// ════════════════════════════════════════════════════════════════════════════
//  « PRÉVIENS-MOI QUAND LEBONCOIN / VESTIAIRE OUVRE » (24 déc., lot arrivee-client — 78, validé par Julien)
// ════════════════════════════════════════════════════════════════════════════
// Un toucher ⇒ inscrit (serveur seul : /api/compte?mode=lettre, ligne `vrm_lettre_choix`). Le jour où le site s'ouvre à
// tous, UN e-mail (api/_lib/arrivee-mails.js), soumis à la limite par personne. Trois états, jamais deviné :
// undefined (en cours) · null (pas su : le bouton reste, rien n'est affirmé) · { leboncoin, vestiaire } (lu).
// Un seul GET par session, partagé par l'écran « Bientôt » et la liste de Mes sites.
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Bouton } from '../natif/Bouton.jsx';
import { enTeteSession } from '../App.jsx';

// La même liste que le serveur (api/_lib/lettre-choix.js `SITES_ATTENTE` : ce module-là emporte node:crypto, pas importable ici).
export const SITES_ATTENTE = Object.freeze(['leboncoin', 'vestiaire']);
export const siteAvecAttente = (site) => SITES_ATTENTE.includes(site);
const ETAT = { v: undefined, enCours: null };
const ecoutes = new Set();
const poser = (v) => { ETAT.v = v; [...ecoutes].forEach((f) => { try { f(); } catch (_) {} }); };
async function lireAttente() {
  if (ETAT.enCours) return ETAT.enCours;
  ETAT.enCours = (async () => {
    try {
      const r = await fetch('/api/compte?mode=lettre', { headers: enTeteSession(), cache: 'no-store' });
      const j = r.ok ? await r.json() : null;
      poser(j && j.ok && j.attente && typeof j.attente === 'object' ? j.attente : null);
    } catch (_) { poser(null); }
  })();
  return ETAT.enCours;
}
export function useAttente() {
  const [, maj] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => { ecoutes.add(maj); if (ETAT.v === undefined) lireAttente(); return () => { ecoutes.delete(maj); }; }, []);
  return ETAT.v;
}
// Rend le texte du résultat (le bouton le montre) ou lève (la raison est dite sous le bouton).
export async function demanderAttente(site, oui) {
  const r = await fetch('/api/compte?mode=lettre', { method: 'POST', headers: { ...enTeteSession(), 'Content-Type': 'application/json' }, body: JSON.stringify({ attente: { [site]: !!oui } }) });
  const j = r.ok ? await r.json().catch(() => null) : null;
  if (!j || !j.ok || !j.attente) throw new Error(tr('att.rate'));
  poser(j.attente);
  return oui ? tr('att.fait') : '';
}

// L'écran « Bientôt » : le bouton plein, puis « Ne plus me prévenir » en lien.
export function PreviensMoi({ site, nom }) {
  useLangue();
  const a = useAttente();
  if (!siteAvecAttente(site)) return null;
  const inscrit = !!(a && a[site]);
  return (
    <div className="n-previens" data-previens={site} data-previens-etat={a === undefined ? 'encours' : a === null ? 'passu' : inscrit ? 'inscrit' : 'libre'}>
      {inscrit
        ? <><p data-previens-fait="">{tr('att.fait')}</p><button type="button" className="sb-lien" onClick={() => demanderAttente(site, false).catch(() => {})} data-previens-annuler="">{tr('att.annuler')}</button></>
        : <Bouton variante="plein" onClick={() => demanderAttente(site, true)} attrs={{ 'data-previens-bouton': site }}>{tr('att.bouton', { site: nom })}</Bouton>}
    </div>
  );
}
// La rangée de Mes sites : un bouton court (« Préviens-moi » / « Noté »), un toucher bascule.
export function PreviensCourt({ site }) {
  useLangue();
  const a = useAttente();
  const [occupe, setOccupe] = React.useState(false);
  if (!siteAvecAttente(site)) return null;
  const inscrit = !!(a && a[site]);
  const basculer = async () => { if (occupe) return; setOccupe(true); try { await demanderAttente(site, !inscrit); } catch (_) { /* l'état lu reste */ } setOccupe(false); };
  return (
    <button type="button" className="sb-touche" aria-pressed={inscrit} aria-busy={occupe ? 'true' : undefined} onClick={basculer}
      data-previens-court={site} data-previens-etat={inscrit ? 'inscrit' : 'libre'}>{tr(inscrit ? 'att.courtFait' : 'att.court')}</button>
  );
}
