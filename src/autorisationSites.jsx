// (23 déc., train ext 18, 5.793 `lbcvcoptionnel`) LEBONCOIN ET VESTIAIRE, ACCÈS FACULTATIFS DE L'EXTENSION — l'extension
// s'installe sans droit sur ces sites (`optional_host_permissions`, background.js <sites-facultatifs-regle>) : sans l'accès,
// rien n'y est lu ni fait, et chaque geste de l'app répond `autorisation-leboncoin` / `autorisation-vestiaire`. L'app lit
// l'accès dans l'état de l'extension (`autorisations.leboncoin`, `.vestiaire`), éteint le geste, dit pourquoi et propose
// « Autoriser » : la carte de l'extension s'ouvre (Chrome n'accepte la demande que là, dans SON toucher).
// Trois états, jamais deux : 'ok' (accordé, ou extension d'avant 5.793 qui l'avait au manifeste) · 'absente' · 'pas-su'.
import React from 'react';
import { tr } from './i18n/index.js';
export const CODES_AUTORISATION_SITE = { leboncoin: 'autorisation-leboncoin', vestiaire: 'autorisation-vestiaire' };
export const siteDuCodeAutorisation = (code) => Object.keys(CODES_AUTORISATION_SITE).find((s) => CODES_AUTORISATION_SITE[s] === code) || null;
export function etatAutorisationSite({ sait, etat, site }) {
  if (sait === 'retard') return 'ok';          // une extension d'avant 5.793 a Leboncoin et Vestiaire au manifeste
  if (sait !== 'ok') return 'pas-su';
  const v = etat && etat.autorisations ? etat.autorisations[site] : undefined;
  return v === true ? 'ok' : v === false ? 'absente' : 'pas-su';
}
// Le geste « Autoriser » : l'extension ouvre SA carte ; rien d'autre ne part.
export async function demanderAutorisationSites(vmrCmd, site) {
  let r = null;
  try { r = await vmrCmd({ cmd: 'autoriserSites', site: site || 'sites' }, 8000); } catch (_) { r = null; }
  return r && r.accepte === true ? (r.etape === 'deja' ? 'deja' : 'ouvert') : 'muette';
}
// Le bouton, à côté du geste éteint (44 px, contour : le geste plein reste celui de l'écran).
export function BoutonAutoriserSite({ site, vmrCmd, couleur = 'currentColor', onFait }) {
  const [dit, setDit] = React.useState(null);
  return (
    <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
      <button type="button" data-autoriser-site={site}
        onClick={async () => { const e = await demanderAutorisationSites(vmrCmd, site); if (e === 'deja') { setDit(null); if (onFait) onFait(); return; } setDit(tr(e === 'muette' ? 'siteAut.muette' : 'siteAut.ouvert')); }}
        style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 12px', borderRadius: 12, border: `1px solid ${couleur}`, background: 'transparent', color: couleur, fontFamily: 'inherit', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
        {tr(site === 'vestiaire' ? 'siteAut.boutonVc' : 'siteAut.boutonLbc')}
      </button>
      {dit ? <span data-autoriser-site-dit="" style={{ fontSize: 12, lineHeight: 1.35 }}>{dit}</span> : null}
    </span>
  );
}
