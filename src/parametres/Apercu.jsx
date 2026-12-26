// ── src/parametres/Apercu.jsx — LA PAGE D'ACCUEIL DE PARAMÈTRES (26 déc. 2026) ──────────────────────────────────────────
// Julien : « un design nouveau sur tous les onglets », « pas beaucoup de phrases », « sobre, magnifique, minimaliste ».
// L'ÉTAT d'abord (l'offre, les comptes, les automatismes, la sauvegarde, ce qui reste à régler : des valeurs déjà connues de
// Reglages.jsx, « — » quand ce n'est pas lu), puis une carte par catégorie avec ses réglages les plus utilisés — les MÊMES rangées
// (`ligne(it)` : même id, même geste, même panneau). Aucune lecture, aucune règle ici.
import React from 'react';

// Une case d'état : un nom, une valeur, un geste.
export function Etats({ cases, attrs = null }) {
  return (
    <div className="pr-etats" data-pr-etats={cases.length} {...(attrs || {})}>
      {cases.map((c) => (
        <button key={c.cle} type="button" className="pr-etat" data-pr-etat={c.cle} data-pr-vif={c.vif ? '1' : undefined} onClick={c.onClick}>
          <span className="pr-etat-nom">{c.nom}</span>
          <b className={'pr-etat-val' + (/^[\d\s]*$/.test(String(c.valeur ?? '')) ? '' : ' is-texte')}>{c.valeur == null || c.valeur === '' ? '—' : c.valeur}</b>
        </button>
      ))}
    </div>
  );
}

// Une carte : la catégorie en tête (elle s'ouvre), ses réglages dessous.
export function CarteCategorie({ id, nom, icone, valeur, chevron, onOuvrir, children, contient = '' }) {
  return (
    <section className="pr-carte" data-pr-carte={id}>
      <button type="button" className="pr-carte-tete" data-pr-ouvrir={id} data-pr-contient={contient} onClick={onOuvrir}>
        <span className="pr-carte-ic" aria-hidden="true">{icone}</span>
        <b className="pr-carte-nom">{nom}</b>
        {valeur ? <span className="pr-carte-val">{valeur}</span> : null}
        {chevron}
      </button>
      {children ? <div className="pr-carte-corps vrm-set-liste">{children}</div> : null}
    </section>
  );
}

// Le « ? » d'une page : un toucher montre toutes ses phrases, un autre les range (au téléphone il s'écrit « Pourquoi ? », en bas).
export function BoutonAide({ ouvert, nom, mot, onClick }) {
  return <button type="button" className="pr-aide" data-pr-aide="" data-pr-mot={mot} aria-pressed={ouvert} aria-label={nom} title={nom} onClick={onClick}>?</button>;
}
