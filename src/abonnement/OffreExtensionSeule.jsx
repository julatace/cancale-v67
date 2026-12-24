// ═══════════════════════════════════════════════════════════════════════════
// 9,99 € : L'ÎLE « PASSER À 19,99 € » ET LA CARTE DE REPLI (24 déc. 2026 ; règle : ./porteApp.js → api/_lib/plan-regle.js)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « juste en petit pop-up, petit pop-up Dynamic Island ». Un onglet fermé touché ⇒ l'onglet NE S'OUVRE PAS (rien monté,
// rien lu) et l'île s'ouvre en haut (la file unique src/natif/ile.js, fond de carte du thème) : « Ton VRM est dans l'extension ·
// Passer à 19,99 € » ; un toucher ouvre la montée d'offre (Réglages → Abonnement, l'offre 19,99 € au centre) ; elle part seule
// ou d'un geste ; la même clé ⇒ jamais deux îles empilées.
// La CARTE (repli) : un écran fermé atteint par un lien direct, et l'accueil d'un abonné 9,99 € Vinted. Icône, titre court,
// 3 avantages LUS dans la règle (`AVANTAGES_APP`), UN bouton plein, un lien discret « Ouvrir l'extension ».
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { montrerIle, dureeIle } from '../natif/ile.js';
import { ouvrirOffres } from './ouvrirOffres.js';
import { lienPanneau } from '../ouvrirPanneau.js';
import { PRIX_PRO_CENTIMES } from '../../api/_lib/plan-regle.js';
import { OFFRE_CIBLE_APP, AVANTAGES_APP, PORTEE_EBAY } from './porteApp.js';
import { tr, localeCourante } from '../i18n/index.js';

export const CLE_ILE_OFFRE = 'offre-app-19';
export const prixCible = () => (PRIX_PRO_CENTIMES / 100).toLocaleString(localeCourante(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0€';

// L'île : UNE clé ⇒ un second toucher remplace (ou rafraîchit) la même île, jamais une pile.
export function montrerIleOffreApp(portee, ecran = '') {
  const prix = prixCible();
  return montrerIle({
    cle: CLE_ILE_OFFRE,
    t0: tr(portee === PORTEE_EBAY ? 'esx.ile.t0Ebay' : 'esx.ile.t0'),
    t1: tr('esx.ile.t1', { prix }),
    icone: 'spark',
    duree: dureeIle(tr('esx.ile.t1', { prix }), { action: true }),
    ouvrir: () => { ouvrirOffres(OFFRE_CIBLE_APP); },
    attrs: { 'data-ile-offre-app': portee, 'data-ile-offre-ecran': String(ecran || '') },
  });
}

const ICONE = (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M10 3.5h4a1.5 1.5 0 0 1 1.5 1.5v1.5H17a2 2 0 0 1 2 2V11h-1.5a1.5 1.5 0 0 0 0 3H19v3.5a2 2 0 0 1-2 2h-3.5V18a1.5 1.5 0 0 0-3 0v1.5H7a2 2 0 0 1-2-2V14h1.5a1.5 1.5 0 0 0 0-3H5V8.5a2 2 0 0 1 2-2h1.5V5A1.5 1.5 0 0 1 10 3.5Z"/>
  </svg>
);
const COCHE = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>
);

export function EcranOffreExtension({ ecran = '', portee = 'extension' }) {
  const prix = prixCible();
  const ebay = portee === PORTEE_EBAY;
  return (
    <section className="vrm-offre-ext n-page" data-offre-app-ferme={ecran} data-offre-app-portee={portee}>
      <style>{`
        .vrm-offre-ext{min-height:calc(100vh - 160px);display:flex;align-items:center;justify-content:center;padding:32px 16px}
        .vrm-offre-ext-carte{width:100%;max-width:400px;background:var(--n-carte);border:1px solid var(--n-bord);border-radius:22px;padding:32px 24px 22px;text-align:center;box-shadow:0 1px 2px rgba(0,0,0,.04),0 12px 32px rgba(0,0,0,.06)}
        .vrm-offre-ext-ic{width:60px;height:60px;margin:0 auto 18px;border-radius:18px;display:flex;align-items:center;justify-content:center;background:var(--n-carte-2);color:var(--n-encre)}
        .vrm-offre-ext h1{margin:0;font-size:22px;line-height:1.25;letter-spacing:-.4px;font-weight:700;color:var(--n-encre)}
        .vrm-offre-ext-p{margin:8px 0 0;font-size:15px;line-height:1.45;color:var(--n-encre-2)}
        .vrm-offre-ext ul{list-style:none;margin:22px 0 24px;padding:0;text-align:left;display:grid;gap:12px}
        .vrm-offre-ext li{display:flex;align-items:center;gap:12px;font-size:15px;line-height:1.35;color:var(--n-encre)}
        .vrm-offre-ext li span:first-child{flex:none;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--n-carte-2);color:var(--n-accent)}
        .vrm-offre-ext-btn{width:100%;min-height:50px;border:0;border-radius:14px;background:var(--n-accent);color:var(--n-sur-plein);font:600 16px/1 inherit;font-family:inherit;cursor:pointer}
        .vrm-offre-ext-btn:focus-visible,.vrm-offre-ext-lien:focus-visible{outline:2px solid var(--n-accent);outline-offset:3px}
        .vrm-offre-ext-lien{display:inline-flex;align-items:center;justify-content:center;min-height:44px;margin-top:8px;padding:0 12px;font-size:14px;color:var(--n-encre-2);text-decoration:none;border-radius:10px}
        .vrm-offre-ext-lien:hover{color:var(--n-encre)}
      `}</style>
      <div className="vrm-offre-ext-carte">
        <div className="vrm-offre-ext-ic">{ICONE}</div>
        <h1>{tr(ebay ? 'esx.carte.titreEbay' : 'esx.carte.titre')}</h1>
        <p className="vrm-offre-ext-p">{tr(ebay ? 'esx.carte.phraseEbay' : 'esx.carte.phrase')}</p>
        <ul data-offre-app-avantages={AVANTAGES_APP.join(',')}>
          {AVANTAGES_APP.map((k) => <li key={k} data-avantage={k}><span>{COCHE}</span><span>{tr('esx.avantage.' + k)}</span></li>)}
        </ul>
        <button type="button" className="vrm-offre-ext-btn" data-offre-app-monter="" onClick={() => ouvrirOffres(OFFRE_CIBLE_APP)}>{tr('esx.carte.bouton', { prix })}</button>
        {!ebay ? <a className="vrm-offre-ext-lien" data-offre-app-extension="" href={lienPanneau({ site: 'vinted' })} target="_blank" rel="noopener noreferrer">{tr('esx.carte.lien')}</a> : null}
      </div>
    </section>
  );
}
