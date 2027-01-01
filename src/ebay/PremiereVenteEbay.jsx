// ── src/ebay/PremiereVenteEbay.jsx — LA RÉUSSITE À LA PREMIÈRE VENTE eBAY (9 déc. 2026, lot ebay-import-reussite) ──
// UNE CARTE dans Aujourd'hui, jamais une feuille qui s'ouvre seule (4 déc., Julien : « arrêter les pop-up » — banc
// sans-feuille-seule) : une coche qui se dessine, ce qu'eBay lui laisse (`montantRecuEbay`, la ligne de `ventesFaites` ;
// pas lu ⇒ « — »), et LE geste suivant : « Imprimer l'étiquette eBay » (l'étiquette PRÉPAYÉE d'eBay — §2.8 : VRM n'en
// achète jamais). Le geste mène à Ventes, où la vente eBay porte son bordereau.
// Mouvement : la coche se dessine et le cercle s'ouvre (≤ 600 ms, transform/opacité/trait seulement) ; sous
// `prefers-reduced-motion`, tout est là d'emblée (styles dans ./espace-ebay.css).
// `onVue` (1er janv. 2027) : appelé UNE fois, quand la carte est vraiment à l'écran (au moins la moitié, page au premier plan).
// C'est lui qui pose le marqueur « vue » : une carte décidée mais jamais affichée reste à montrer.
import React from 'react';
import { tr, monnaie } from '../i18n/index.js';
import { Bouton } from '../natif/Bouton.jsx';
import './espace-ebay.css';

export default function PremiereVenteEbay({ montant = null, onEtiquette, onFermer, onVue, Icon }) {
  const carte = React.useRef(null), vueRef = React.useRef(onVue); vueRef.current = onVue;
  React.useEffect(() => {
    const e = carte.current; if (!e) return undefined;
    let dedans = false, dit = false;
    const juger = () => { if (!dit && dedans && document.visibilityState === 'visible') { dit = true; if (vueRef.current) vueRef.current(); } };
    if (typeof IntersectionObserver !== 'function') { dedans = e.getClientRects().length > 0; juger(); }
    const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver((l) => { dedans = l.some((x) => x.isIntersecting && x.intersectionRatio >= .5); juger(); }, { threshold: [0, .5, 1] }) : null;
    if (io) io.observe(e);
    document.addEventListener('visibilitychange', juger);
    return () => { if (io) io.disconnect(); document.removeEventListener('visibilitychange', juger); };
  }, []);
  const m = Number.isFinite(montant) && montant > 0 ? monnaie(montant, 'EUR') : '—';
  return (
    <section ref={carte} className="efete efete-carte" role="status" aria-label={tr('eimp.fete.titre')} data-ebay-premiere-vente=""
      data-ebay-fete-montant={Number.isFinite(montant) && montant > 0 ? String(Math.round(montant * 100)) : ''}>
      <svg className="efete-coche" width="64" height="64" viewBox="0 0 88 88" aria-hidden="true">
        <circle className="efete-cercle" cx="44" cy="44" r="40" fill="none" strokeWidth="5"/>
        <path className="efete-trait" d="M27 45.5 39 57.5 62 33" fill="none" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      <h2 className="efete-titre">{tr('eimp.fete.titre')}</h2>
      <p className="efete-montant" data-ebay-fete-valeur={m}>{m}</p>
      <p className="efete-sous">{tr('eimp.fete.recu')}</p>
      <div className="efete-actions">
        <Bouton variante="plein" icone={Icon ? <Icon name="printer" size={18}/> : null} onClick={onEtiquette} attrs={{ 'data-ebay-fete-etiquette': '' }}>{tr('eimp.fete.etiquette')}</Bouton>
        <button type="button" className="sb-lien efete-plus-tard" data-ebay-fete-fermer="" onClick={onFermer}>{tr('eimp.fete.plusTard')}</button>
      </div>
      <p className="efete-note">{tr('eimp.fete.port')}</p>
    </section>
  );
}
