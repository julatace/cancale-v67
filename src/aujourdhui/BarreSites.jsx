// ═══════════════════════════════════════════════════════════════════════════
// LA BARRE DES SITES, SOUS L'ÎLE D'AUJOURD'HUI (3 déc., Julien : « la pastille ça doit être beau »)
// ═══════════════════════════════════════════════════════════════════════════
// Quatre pilules noires (style « pilules »), Vinted · Leboncoin · Vestiaire · eBay : le monogramme du site (argent,
// jamais un logo de marque), le point d'état, un mot court. La règle : src/aujourdhui/sitesEtat.js, sur la fraîcheur
// PUBLIÉE par la ligne de la coque (rien n'est relu ici). Aucun vert (le vert = l'argent gagné), aucune couleur :
// frais = point plein doux · ancien = point d'encre + âge en gras · pas connecté = point creux · en cours = point
// qui respire · pas su = « — ». Chaque pilule fait 44 px au doigt.
// Toucher : ancien / pas connecté ⇒ le site à relire (le même geste que la ligne de fraîcheur, `PAGE_RELIRE`) ;
// eBay ⇒ Mes comptes (« Relire » y vit) ; aucun compte nulle part ⇒ « Brancher VRM » ; frais ⇒ Mes comptes.
import React from 'react';
import { tr } from '../i18n/index.js';
import { fraicheurPubliee, suivreFraicheur } from '../fraicheur.js';
import { PAGE_RELIRE } from '../EtatComptes.jsx';
import { etatsSites } from './sitesEtat.js';

// (3 déc.) Le monogramme est dessiné par la CSS (`::before`, attr(data-mono)) : ce n'est pas un texte du bouton, et le nom lu
// (aria-label) contient le mot visible — axe label-content-name-mismatch ; aucun « Vinted » dans le texte de la page.
const MONO = { vinted: 'V', leboncoin: 'Lb', vestiaire: 'Vc', ebay: 'eB' };

const libelleAge = (a) => (!a ? '' : a.u === 'instant' ? tr('sites.instant') : tr('sites.' + a.u, { n: String(a.n) }));

export default function BarreSites({ onNav = null }) {
  const [f, setF] = React.useState(() => fraicheurPubliee());
  const [, tic] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => suivreFraicheur(setF), []);
  React.useEffect(() => { const t = setInterval(() => { if (document.visibilityState !== 'hidden') tic(); }, 60000); return () => clearInterval(t); }, []);
  // Banc `sites-barre` : une fraîcheur de la MÊME forme que la publiée (lignes de `lignesFraicheur`), posée avant le
  // chargement — jamais écrite par l'app (comme `vrm_banc_retrait_variante`).
  const banc = typeof window !== 'undefined' ? window.__vrmBancFraicheur : undefined;
  const sites = etatsSites(banc !== undefined ? banc : f, Date.now());
  if (!sites || !sites.length) return null;
  const aller = (s) => {
    if (s.aucunCompte) { if (onNav) onNav('extension'); return; }
    if ((s.etat === 'ancien' || s.etat === 'pas-connecte') && PAGE_RELIRE[s.site]) { try { window.open(PAGE_RELIRE[s.site], '_blank', 'noopener'); } catch (_) {} return; }
    if (onNav) onNav('vintedaccounts');
  };
  return (
    <nav className="n-sites" aria-label={tr('sites.aria')} data-sites-barre={sites.map((s) => s.site + ':' + s.etat).join(',')}>
      {sites.map((s) => {
        const age = libelleAge(s.age);
        const mot = s.etat === 'encours' ? tr('sites.encours') : s.etat === 'passu' ? tr('sites.passu') : s.etat === 'pas-connecte' ? tr('sites.pasConnecte') : age || tr('sites.passu');
        const aria = s.etat === 'encours' ? tr('sites.a.encours', { site: s.nom }) : s.etat === 'passu' ? tr('sites.a.passu', { site: s.nom })
          : s.etat === 'pas-connecte' ? tr(s.aucunCompte ? 'sites.a.brancher' : 'sites.a.pasConnecte', { site: s.nom })
          : s.etat === 'ancien' ? (age ? tr('sites.a.ancien', { site: s.nom, age }) : tr('sites.a.ancienSans', { site: s.nom }))
          : tr('sites.a.frais', { site: s.nom, age });
        const geste = s.etat === 'ancien' || s.etat === 'pas-connecte';
        return (
          <button key={s.site} type="button" className="n-site" onClick={() => aller(s)} aria-label={aria} title={aria}
            data-site={s.site} data-site-etat={s.etat} data-site-lu={s.lu != null ? String(s.lu) : undefined} data-site-n={String(s.n)}
            data-site-geste={geste ? '1' : '0'} data-site-age={s.age ? `${s.age.n}${s.age.u}` : undefined} data-site-aucun={s.aucunCompte ? '1' : undefined}>
            <span className="n-site-mono" data-mono={MONO[s.site]} aria-hidden="true"/>
            <span className="n-site-point" data-ton={s.etat} aria-hidden="true"/>
            <span className="n-site-mot" aria-hidden="true">{mot}</span>
          </button>
        );
      })}
    </nav>
  );
}
