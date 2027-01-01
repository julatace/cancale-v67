// « VOIR COMME » — le sélecteur (Administration, Paramètres → avancés, propriétaire seul) et la bande fixe affichée sur
// chaque écran pendant la vue (23 déc., src/abonnement/voirComme.js ; le serveur décide : api/_lib/voir-comme.js).
import React from 'react';
import { trOu } from '../i18n/index.js';
// La bande se dessine avant le dictionnaire de l'app : le français écrit ici fait foi (même texte que fr/voirComme.js).
const FR = {"vc.titre": "Voir comme un client", "vc.desc": "L’app comme un client de chaque offre", "vc.pied": "Rien n’est payé ni changé. Arrêt seul après 2 h.", "vc.bande": "Tu vois comme : {vue}", "vc.revenir": "Quitter", "vc.vue.gratuit": "Gratuit", "vc.vue.extension": "Starter", "vc.vue.pro": "Pro", "vc.vue.illimite": "Elite", "vc.vue.createur": "créateur partenaire", "vc.vue.ancien": "ancien abonné"};
const tr = (k, v) => trOu(k, FR[k] || k, v);
import { useLangue } from '../i18n/react.js';
import { Groupe, Rangee } from '../natif/index.js';
import { VUES_VOIR_COMME, vueVoirComme, poserVoirComme, quitterVoirComme } from './voirComme.js';

export const libelleVue = (vue) => tr('vc.vue.' + vue);

// Le choix : une rangée par vue ; toucher ⇒ VRM repart vu comme ce client (rien n'est écrit, ni Stripe ni abonnement).
export function ChoixVoirComme({ ecran = 'admin' }) {
  useLangue();
  const active = vueVoirComme();
  return (
    <Groupe titre={tr('vc.titre')} attrs={{ 'data-voir-comme-choix': ecran, title: tr('vc.pied') }}>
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
    // La bande pousse la page vers le bas : rien n'est caché dessous, et la coque perd la même hauteur (elle vaut l'écran
    // entier : sans cela la barre d'onglets sortait par le bas).
    let st = null;
    try { document.documentElement.setAttribute('data-vrm-voir-comme', vue); st = document.createElement('style'); st.textContent = 'html[data-vrm-voir-comme] body{box-sizing:border-box!important;padding-top:calc(env(safe-area-inset-top,0px) + 44px)!important} @layer vrm-ordi{html[data-vrm-voir-comme]:root:root:root .vrm-app-shell{height:calc((100dvh - env(safe-area-inset-top,0px) - 44px) / var(--vrm-zoom, 1))!important;min-height:0!important}}'; document.head.appendChild(st); } catch (_) {}
    return () => { try { document.documentElement.removeAttribute('data-vrm-voir-comme'); if (st) st.remove(); } catch (_) {} };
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
