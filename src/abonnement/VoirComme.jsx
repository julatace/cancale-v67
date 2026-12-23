// « VOIR COMME » — le sélecteur (Administration, Paramètres → avancés, propriétaire seul) et la bande fixe affichée sur
// chaque écran pendant la vue (23 déc., src/abonnement/voirComme.js ; le serveur décide : api/_lib/voir-comme.js).
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Groupe, Rangee } from '../natif/index.js';
import { VUES_VOIR_COMME, vueVoirComme, poserVoirComme, quitterVoirComme } from './voirComme.js';

export const libelleVue = (vue) => tr('vc.vue.' + vue);

// Le choix : une rangée par vue ; toucher ⇒ VRM repart vu comme ce client (rien n'est écrit, ni Stripe ni abonnement).
export function ChoixVoirComme({ ecran = 'admin' }) {
  useLangue();
  const active = vueVoirComme();
  return (
    <Groupe titre={tr('vc.titre')} pied={tr('vc.pied')} attrs={{ 'data-voir-comme-choix': ecran }}>
      {VUES_VOIR_COMME.map((v) => (
        <Rangee key={v} titre={libelleVue(v)} fin={active === v ? 'coche' : 'chevron'} selectionnee={active === v}
          onClick={() => poserVoirComme(v)} attrs={{ 'data-voir-comme': v }}/>
      ))}
    </Groupe>
  );
}

// La bande : fixe, en haut, sur chaque écran tant que la vue dure. « Revenir à mon compte » l'arrête.
export function BandeVoirComme() {
  useLangue();
  const vue = vueVoirComme();
  React.useEffect(() => {
    if (!vue) return undefined;
    try { document.documentElement.setAttribute('data-vrm-voir-comme', vue); } catch (_) {}
    return () => { try { document.documentElement.removeAttribute('data-vrm-voir-comme'); } catch (_) {} };
  }, [vue]);
  if (!vue) return null;
  return (
    <div role="status" data-voir-comme-bande={vue} style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 2147483000, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12,
      padding: 'calc(env(safe-area-inset-top, 0px) + 4px) 12px 4px', minHeight: 36, background: '#3D4B5B', color: '#fff', fontSize: 13, fontWeight: 600,
      boxShadow: '0 1px 0 rgba(0,0,0,.25)',
    }}>
      <span>{tr('vc.bande', { vue: libelleVue(vue) })}</span>
      <button type="button" onClick={() => quitterVoirComme()} data-voir-comme-quitter=""
        style={{ minHeight: 32, padding: '0 12px', borderRadius: 16, border: '1px solid rgba(255,255,255,.6)', background: 'transparent', color: '#fff', font: 'inherit', cursor: 'pointer' }}>
        {tr('vc.revenir')}
      </button>
    </div>
  );
}
export default BandeVoirComme;
