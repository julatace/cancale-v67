// (7 déc., ext. 5.569 `kopscapte`) LE TABLEAU « Kops : N comptes, N achats lus, N à relier » — Mes comptes.
// Les nombres viennent des lignes que l'extension a rangées (src/kopsCapte.js `resumeTiers`) ; « à relier » = les rangées
// vues SANS identité (« ouvre la commande pour la relier ») ; pas su ⇒ « — ». « Tout lire » se lance sur l'outil (la
// pastille VRM y est posée par l'extension allumée) : ce bouton l'ouvre, rien d'autre.
import React from 'react';
import { tr, date as dateLoc, heure as heureLoc } from '../i18n/index.js';
import { Groupe, Rangee } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';

export function KopsResume({ resume, Icon }) {
  if (resume === undefined) return null;
  if (resume && !resume.lignes && !resume.comptes) return null;
  const n = (v) => (resume == null ? '—' : String(v));
  return (
    <Groupe titre={tr('kops.titre')} attrs={{ 'data-kops-resume': resume == null ? 'passu' : 'lu', 'data-kops-comptes': resume ? String(resume.comptes) : '', 'data-kops-achats': resume ? String(resume.achats) : '', 'data-kops-relier': resume ? String(resume.aRelier) : '' }}>
      <div className="n-kops-chiffres" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, padding: '8px 16px' }}>
        {[['comptes', resume && resume.comptes], ['achats', resume && resume.achats], ['relier', resume && resume.aRelier]].map(([k, v]) => (
          <div key={k} data-kops-chiffre={k} style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
            <b style={{ fontSize: 22, fontVariantNumeric: 'tabular-nums' }}>{n(v)}</b>
            <small style={{ opacity: 0.75 }}>{tr('kops.n.' + k)}</small>
          </div>))}
      </div>
      {resume && resume.maj ? <Rangee titre={tr('kops.maj', { quand: dateLoc(resume.maj, { day: 'numeric', month: 'long' }) + ' ' + heureLoc(resume.maj) })} attrs={{ 'data-kops-maj': '' }}/> : null}
      <Rangee icone={Icon ? <Icon name="link" size={20}/> : null} titre={tr('kops.ouvrir')} fin="chevron"
        onClick={() => { try { window.open('https://kops.gg/purchases', '_blank', 'noopener'); } catch (_) {} }} attrs={{ 'data-kops-ouvrir': '' }}/>
      <Pourquoi attrs={{ 'data-kops-pourquoi': '' }}><p>{tr('kops.pourquoi1')}</p><p>{tr('kops.pourquoi2')}</p></Pourquoi>
    </Groupe>
  );
}
export default KopsResume;
