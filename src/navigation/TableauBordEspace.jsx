// ── src/navigation/TableauBordEspace.jsx — LE TABLEAU DE BORD EN TÊTE D'UN ESPACE DE SITE (MAQUETTE 24 déc. 2026) ──────────────
// Julien, 24 déc. : « surtout les sites montrent absolument tout en détail ». En tête de l'espace Vinted (et eBay), sous le bandeau,
// une grille de cases qui montre, d'un coup d'œil, les VRAIS nombres du site — en ligne · ventes en cours · à envoyer · à retirer ·
// argent en attente · messages non lus · retours/litiges · offres — chacune cliquable vers son onglet.
//
// Composant PRÉSENTATIONNEL (NATIF-composants.md) : il ne lit ni ne compte rien. L'écran lui passe `cases`, déjà construites par le
// propriétaire de chaque nombre (src/ecrans/espaceNombres.js `nombresEspace`, pur). Trois états (§5) : `undefined` ⇒ une brique
// d'attente (rien ne bouge à la lecture) · `null` ⇒ « — » et sa raison sous « Pourquoi ? » · le nombre. Un seul accent (l'encre) sur
// la case qui porte un geste (à envoyer, à retirer…) ; jamais de rouge ni d'orange. Cibles 44 px. Textes déjà passés par `tr()`.
import React from 'react';
import './espaces.css';

const FINE = '\u202f';
const texteNombre = (n) => String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, FINE);

// `cases` : [{ cle, lib, n (undefined|null|number), unite?, sous?, action? }]. `onOuvrir(cle)` ouvre l'onglet. `Icone` facultative.
export function TableauBordEspace({ site, cases = [], onOuvrir, titre = '', Icone = null }) {
  return (
    <section className="vrm-esp-tb" data-esp-tb={site} aria-label={titre || undefined}>
      {titre ? <p className="vrm-esp-tb-titre">{titre}</p> : null}
      <div className="vrm-esp-tb-grille" data-esp-tb-n={cases.length}>
        {cases.map((c) => {
          const lecture = c.n === undefined;
          const passu = c.n === null;
          const Tag = onOuvrir ? 'button' : 'div';
          return (
            <Tag key={c.cle} type={onOuvrir ? 'button' : undefined} className="vrm-esp-tb-case" data-esp-tb-case={c.cle}
              data-esp-tb-action={c.action ? '' : undefined} data-esp-tb-etat={lecture ? 'lecture' : passu ? 'passu' : 'lu'}
              onClick={onOuvrir ? () => onOuvrir(c.cle) : undefined}
              aria-label={c.lib + (lecture ? '' : passu ? ' : —' : ' : ' + texteNombre(c.n) + (c.unite ? ' ' + c.unite : ''))}>
              <span className="vrm-esp-tb-haut">
                <span className="vrm-esp-tb-n" data-esp-tb-val={passu ? '' : undefined}>
                  {lecture ? <span className="vrm-esp-tb-os" aria-hidden="true"/> : passu ? '—' : texteNombre(c.n)}
                  {!lecture && !passu && c.unite ? <small className="vrm-esp-tb-u">{c.unite}</small> : null}
                </span>
                {Icone && c.icone ? <span className="vrm-esp-tb-ic" aria-hidden="true"><Icone name={c.icone} size={18}/></span> : null}
              </span>
              <span className="vrm-esp-tb-lib">{c.lib}</span>
              {c.sous ? <span className="vrm-esp-tb-sous">{c.sous}</span> : null}
            </Tag>
          );
        })}
      </div>
    </section>
  );
}

export default TableauBordEspace;
