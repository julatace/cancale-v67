// (14 nov., Studio bleu clair) La BANDE du studio (`sb-bande`) : chiffres Urbanist 300, sur le fond, sans carte. Un chiffre
// qui se touche est le chiffre lui-même (`data-sb-forme="chiffre"`), jamais un bouton dessiné à côté.
// ── src/ui/BandeChiffres.jsx — la bande de chiffres d'un écran de LISTE ─────────
// Julien (AJOUT 3) : pas de carte sombre pour un chiffre sur un écran de liste — une
// BANDE compacte (≤ 72 px), 2 à 4 chiffres côte à côte (28/700, libellé 13), posée sur
// le fond de la page, sans carte. Un chiffre PAS SU (`n == null`) n'est pas montré
// (jamais une case pour « — ») sauf `garderVide` (il s'écrit alors « — », à la taille
// du texte, avec sa raison dans `titre`). Les valeurs viennent de l'écran, qui les tient
// de SA règle (§5) : la bande n'en calcule aucune.
//   <BandeChiffres items={[{ cle:'enligne', n:36, l:'en ligne' }, { cle:'vendu', n:'1 471 €', l:'vendu · mois', onClick }]}/>
import React from 'react';
import './ui.css';

// (3 déc., style île — Julien : « une ligne de résumé, pas des cases de compteurs ») `phrase` : les MÊMES chiffres en UNE ligne
// calme (« 36+ en ligne · 0 à ranger · 2 à écrire ») — le chiffre en gras, son mot en gris, chaque nombre écrit une fois. Un
// chiffre qui se touche reste un bouton (44 px de haut, la ligne entière de son mot). Les data-* de chaque chiffre sont gardés.
function PhraseChiffres({ vus, className, attrs }) {
  return (
    <p className={'vrm-ui-phrase' + (className ? ' ' + className : '')} data-ui-bande={vus.length} data-ui-phrase="" {...attrs}>
      {vus.map((x, i) => {
        const { className: _c, ...a } = x.attrs || {};
        const corps = <><b className={'vrm-ui-phrase-n' + (x.n == null ? ' is-vide' : '')}>{x.n == null ? '—' : x.n}</b>{' '}<span className="vrm-ui-phrase-l">{x.l}</span></>;
        const el = x.onClick
          ? <button type="button" className="vrm-ui-phrase-item" data-sb-forme="chiffre" data-ui-bande-item={x.cle} title={x.titre} onClick={x.onClick} {...a}>{corps}</button>
          : <span className="vrm-ui-phrase-item" data-ui-bande-item={x.cle} title={x.titre} {...a}>{corps}</span>;
        return <React.Fragment key={x.cle}>{i ? <span className="vrm-ui-phrase-sep" aria-hidden="true"> · </span> : null}{el}</React.Fragment>;
      })}
    </p>
  );
}

export function BandeChiffres({ items = [], className = '', phrase = false, ...attrs }) {
  const vus = (items || []).filter((x) => x && (x.n != null || x.garderVide)).slice(0, 4);
  if (!vus.length) return null;
  if (phrase) return <PhraseChiffres vus={vus} className={className} attrs={attrs}/>;
  return (
    <div className={'vrm-ui-bande sb-bande' + (className ? ' ' + className : '')} data-ui-bande={vus.length} {...attrs}>
      {vus.map((x) => {
        const corps = <><span className={'vrm-ui-bande-n' + (x.n == null ? ' is-vide' : '')}>{x.n == null ? '—' : x.n}</span><span className="vrm-ui-bande-l">{x.l}</span></>;
        return x.onClick
          ? <button key={x.cle} type="button" className="vrm-ui-bande-item" data-sb-forme="chiffre" data-ui-bande-item={x.cle} title={x.titre} onClick={x.onClick} {...(x.attrs || {})}>{corps}</button>
          : <div key={x.cle} className="vrm-ui-bande-item" data-ui-bande-item={x.cle} title={x.titre} {...(x.attrs || {})}>{corps}</div>;
      })}
    </div>
  );
}
export default BandeChiffres;
