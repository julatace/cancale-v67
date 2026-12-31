// ═══════════════════════════════════════════════════════════════════════════
// LA TOUCHE « GÉNÉRER » DE LA RANGÉE D'UNE VENTE (30 déc., lot genbord — la règle : ./genererRegle.js)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « à côté des ventes où les bordereaux ne sont pas encore générés, je voudrais un bouton où on peut générer le
// bordereau ». La même place que « Imprimer » (la touche compacte de la rangée, 44 px au doigt, `.n-vn-il`) : quand le PDF
// arrive, « Imprimer » la remplace. Ce qu'elle montre vient de `decisionGenerer` (jamais deux demandes, la porte d'abord) :
//   pret     « Générer »        — un toucher = une commande pour CETTE vente ;
//   encours  « En file » → « Chez Vinted » → « PDF… »  — la roue sur l'icône, une barre fine qui avance d'un pas ;
//   fait     « Prêt »           — la coche se dessine (le PDF relu, « Imprimer » prend la place) ;
//   echec    « Réessayer »      — la raison au survol, et dite au toucher ;
//   grise    « Générer » + cadenas — éteint, visible ; le toucher dit pourquoi (la phrase de la porte) et ne fait rien.
// Mouvement : 160–220 ms, courbe douce, rien en boucle sauf la roue et la barre d'attente ; `prefers-reduced-motion` les coupe.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Bouton } from '../natif/Bouton.jsx';
import './genererLigne.css';

const trait = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' };
// Lucide 0.460 (ISC) : file-plus · check · lock · rotate-ccw — la famille des icônes de VRM (grille 24, trait fin).
const ICONES = {
  generer: <><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M9 15h6"/><path d="M12 18v-6"/></>,
  fait: <path className="n-gb-coche" d="M20 6 9 17l-5-5"/>,
  grise: <><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></>,
  echec: <><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></>,
};
const icone = (k) => <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...trait}>{ICONES[k] || ICONES.generer}</svg>;

const LIBELLES = { pret: 'genbord.generer', grise: 'genbord.generer', fait: 'genbord.pret', echec: 'genbord.reessayer' };
const PAS = { file: 'genbord.pas.file', vinted: 'genbord.pas.vinted', pdf: 'genbord.pas.pdf', fait: 'genbord.pret' };
// La barre d'avancement : un pas connu ⇒ sa part (jamais un faux pourcentage qui monte seul).
const PART = { file: 0.28, vinted: 0.62, pdf: 0.86, fait: 1 };

export function libelleGenerer(d) {
  if (!d) return '';
  if (d.etat === 'encours') return tr(PAS[d.pas] || PAS.file);
  return tr(LIBELLES[d.etat] || 'genbord.generer');
}

// `d` : la décision (`decisionGenerer`) · `titre` : celui de l'article (lu à voix haute) · `raison` : la phrase d'un refus
// (porte, extension) · `onGenerer` : le toucher (rend une promesse) · `onRefus` : un toucher sur la touche éteinte.
export function BoutonGenererLigne({ d, cle = '', tx = '', titre = '', raison = '', onGenerer, onRefus }) {
  if (!d || !d.montrer) return null;
  const k = d.etat;
  const iconeK = k === 'encours' ? 'generer' : k === 'pret' ? 'generer' : k;
  const libelle = libelleGenerer(d);
  const occupe = k === 'encours';
  const titreAttr = raison || (k === 'pret' ? tr('genbord.titrePret') : k === 'encours' ? tr('genbord.titreEnCours') : k === 'fait' ? tr('genbord.titreFait') : '');
  const toucher = (ev) => {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (k === 'grise' || k === 'fait' || occupe) { if (k === 'grise' && onRefus) onRefus(); return undefined; }
    return onGenerer ? onGenerer(ev) : undefined;
  };
  return (
    <span className="n-vn-il-bloc n-gb-bloc" data-genbord={k} data-genbord-pas={d.pas || undefined} data-genbord-voie={d.voie || undefined}
      style={d.pas && PART[d.pas] != null ? { '--n-gb-part': String(PART[d.pas]) } : undefined}>
      <Bouton variante="teinte" ajuste className={'n-vn-il n-gb is-' + k} icone={icone(iconeK)} chargement={occupe} onClick={toucher}
        attrs={{ 'data-vn-generer-ligne': cle, 'data-tx': tx, 'aria-disabled': k === 'grise' || occupe || k === 'fait' ? 'true' : undefined,
          'aria-live': 'polite', title: titreAttr || undefined,
          'aria-label': tr(k === 'grise' ? 'genbord.ariaGrise' : k === 'encours' ? 'genbord.ariaEnCours' : k === 'fait' ? 'genbord.ariaFait' : k === 'echec' ? 'genbord.ariaEchec' : 'genbord.aria', { titre, etape: libelle, raison: raison || '' }) }}>
        <span className="n-gb-mot" key={libelle}>{libelle}</span>
        {occupe ? <span className="n-gb-barre" aria-hidden="true"><span className="n-gb-barre-plein"/></span> : null}
      </Bouton>
    </span>
  );
}
