// ═══════════════════════════════════════════════════════════════════════════
// « MODIFIER » À L'ORDINATEUR — UN ARTICLE DANS LE TIROIR DE DROITE (26 déc., refonte de l'ordinateur)
// ═══════════════════════════════════════════════════════════════════════════
// Présentation seule : les valeurs, les gardes et l'envoi restent dans ModifierAnnonces.jsx. Les photos en grille (la première en
// grand), puis une ligne par champ — libellé à gauche, champ à droite. Un champ que VRM ne sait pas écrire sur Vinted (catégorie,
// marque, état ; taille ou couleur dont la liste n'est pas lue) est du TEXTE, jamais une case. Une photo ne se retire que si son
// identifiant est lu, une à la fois, jamais la première (la règle de l'extension, `retirerPhotoEtiquette`).
// Le dessin : src/natif/refonte-modifier.css.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Glyphe } from '../natif/icones.jsx';
import { TITRE_MAX, DESCRIPTION_MAX } from '../modifierAnnonces.js';

const Ligne = ({ nom, pour, compte = '', children }) => (
  <div className="vmo-ligne" data-vmo-ligne="">
    {pour ? <label className="vmo-nom" htmlFor={pour}>{nom}</label> : <span className="vmo-nom">{nom}</span>}
    <div className="vmo-champ">{children}{compte ? <span className="vmo-compte" aria-hidden="true">{compte}</span> : null}</div>
  </div>
);
const Lu = ({ children, quoi }) => <span className="vmo-lu" data-vmo-lu={quoi}>{children || tr('modif.pasLu')}</span>;

export function ArticleTiroir({ a, ini, cur, grille, plus, couleurs, chemin, fige, retraitSu, descInconnue, poser, enfants }) {
  const id = React.useId();
  const photos = plus && plus.photos.length ? plus.photos : a.photo ? [{ url: a.photo, id: null }] : [];
  const zone = React.useRef(null);
  // La description à sa hauteur (jamais une petite fenêtre à défiler), 420 px au plus.
  React.useLayoutEffect(() => { const z = zone.current; if (!z) return; z.style.height = 'auto'; z.style.height = Math.max(96, Math.min(420, z.scrollHeight + 2)) + 'px'; }, [cur.description]);
  const niveaux = chemin ? chemin.split(' > ') : [];
  const coul = Array.isArray(cur.couleurs) ? cur.couleurs : [];
  const couleurSue = couleurs && Array.isArray(ini.couleurs) && ini.couleurs.length > 0 && ini.couleurs.every((x) => couleurs.some((c) => c.id === x));
  const poserCouleur = (rang, v) => { const l = coul.slice(); if (v) l[rang] = Number(v); else l.splice(rang, 1); poser('couleurs', [...new Set(l.filter(Boolean))].slice(0, 2)); };
  return <>
    {photos.length ? <section className="vmo-photos" aria-label={tr('modif.photos')} data-vmo-photos={photos.length}>
      <h3 className="vmo-h">{tr('modif.photos')}</h3>
      <div className="vmo-grille">
        {photos.map((p, i) => { const sortie = p.id && String(cur.retirer || '') === p.id;
          const possible = retraitSu && !fige && i > 0 && !!p.id;
          return <figure key={p.url + i} className={'vmo-photo' + (sortie ? ' is-sortie' : '')} data-vmo-photo={i + 1}>
            <img src={p.url} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}/>
            {possible ? <button type="button" className="vmo-croix" disabled={!sortie && cur.retirer != null} title={!sortie && cur.retirer != null ? tr('modif.photoUne') : undefined}
              aria-label={tr(sortie ? 'modif.photoGarder' : 'modif.photoRetirer', { n: i + 1 })} aria-pressed={!!sortie} onClick={() => poser('retirer', sortie ? null : p.id)} data-vmo-retirer={i + 1}><Glyphe nom={sortie ? 'back' : 'close'} taille={12}/></button> : null}
          </figure>; })}
      </div>
    </section> : null}
    <Ligne nom={tr('modif.champ.titre')} pour={id + 't'} compte={`${String(cur.titre || '').length}/${TITRE_MAX}`}>
      <input id={id + 't'} type="text" value={cur.titre || ''} maxLength={TITRE_MAX} disabled={fige} onChange={(e) => poser('titre', e.target.value)} data-modif-titre={a.id}/>
    </Ligne>
    <Ligne nom={tr('modif.champ.description')} pour={id + 'd'} compte={`${String(cur.description || '').length}/${DESCRIPTION_MAX}`}>
      <textarea id={id + 'd'} ref={zone} value={cur.description || ''} maxLength={DESCRIPTION_MAX} rows={4} disabled={fige} placeholder={descInconnue ? tr('modif.descInconnue') : ''} onChange={(e) => poser('description', e.target.value)} data-modif-description={a.id}/>
    </Ligne>
    <Ligne nom={tr('modif.champ.prix')} pour={id + 'p'}>
      <span className="vmo-unite" data-unite="€"><input id={id + 'p'} type="text" value={cur.prix || ''} inputMode="decimal" disabled={fige || !(Number(a.prix) > 0)} onChange={(e) => poser('prix', e.target.value.replace(/[^\d,.]/g, '').slice(0, 9))} data-modif-prix={a.id}/></span>
    </Ligne>
    <hr className="vmo-filet"/>
    <Ligne nom={tr('modif.taille')} pour={grille && grille.length ? id + 's' : ''}>
      {grille && grille.length ? <select id={id + 's'} value={cur.taille || ''} disabled={fige} onChange={(e) => poser('taille', e.target.value)} data-modif-taille={a.id}>
        {!ini.taille ? <option value="">{tr('modif.taille')}</option> : null}
        {grille.map((o) => <option key={o.id} value={String(o.id)}>{o.t}</option>)}
      </select> : <span className="vmo-lu" data-modif-taille-absente={a.id} title={tr('modif.tailleInconnue')}>{a.tailleTexte || tr('modif.tailleInconnue')}</span>}
    </Ligne>
    {couleurSue ? <Ligne nom={tr('modif.couleur')} pour={id + 'c'}>
      <span className="vmo-deux">
        <select id={id + 'c'} value={String(coul[0] || '')} disabled={fige} onChange={(e) => poserCouleur(0, e.target.value)} data-vmo-couleur="1">{couleurs.map((c) => <option key={c.id} value={c.id} disabled={c.id === coul[1]}>{c.t}</option>)}</select>
        <select value={String(coul[1] || '')} disabled={fige} aria-label={tr('modif.couleur2')} onChange={(e) => poserCouleur(1, e.target.value)} data-vmo-couleur="2"><option value="">{tr('modif.aucune')}</option>{couleurs.map((c) => <option key={c.id} value={c.id} disabled={c.id === coul[0]}>{c.t}</option>)}</select>
      </span>
    </Ligne> : null}
    <section className="vmo-ailleurs" data-vmo-ailleurs="">
      <div className="vmo-ailleurs-tete"><h3 className="vmo-h">{tr('modif.surVinted')}</h3><a className="vmo-lien" href={`https://www.vinted.fr/items/${encodeURIComponent(a.id)}/edit`} target="_blank" rel="noopener noreferrer">{tr('modif.ouvrir')}</a></div>
      <Ligne nom={tr('modif.categorie')}><Lu quoi="categorie">{niveaux.length ? <span title={chemin}>{niveaux.slice(0, -1).map((n) => n + ' › ').join('')}<b>{niveaux[niveaux.length - 1]}</b></span> : ''}</Lu></Ligne>
      <Ligne nom={tr('modif.marque')}><Lu quoi="marque">{a.marque}</Lu></Ligne>
      <Ligne nom={tr('modif.etat')}><Lu quoi="etat">{a.etat}</Lu></Ligne>
      {!couleurSue ? <Ligne nom={tr('modif.couleur')}><Lu quoi="couleur">{(plus && plus.couleurTexte) || a.couleurTexte}</Lu></Ligne> : null}
    </section>
    {enfants}
  </>;
}
