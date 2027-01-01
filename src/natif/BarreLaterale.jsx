// ── src/natif/BarreLaterale.jsx — la barre latérale de l'ordinateur (≥ 1024, 240 px) ─────
// Fond --n-fond ; l'entrée active = une pastille --n-teinte + texte --n-sur-teinte (l'accent, tenu à 4,5:1).
// Props :
//   tete       nœud en haut (la marque, le compte)
//   groupes    [{ titre, entrees: [{ cle, libelle, icone, pastille, libellePastille, attrs }] }]
//              icone : nœud (icône de l'app, taille 20)
//              sansPage : vrai ⇒ l'entrée ouvre une feuille, un panneau ou un autre onglet (Publications, Scanner, Automatisations…),
//              jamais un écran : elle ne s'allume pas au toucher (29 déc., coutures-coque — « Automatisations » restait allumé 4 s
//              sur Aujourd'hui, l'entrée disait « page » pour un écran qui n'était pas le sien).
//   actif      la `cle` de l'entrée courante
//   onChoisir  (cle) => …
//   pied       nœud en bas (le compte, l'aide)
//   libelle    le nom de la navigation
//   reduite / onReduire(v)  (19 nov. soir) la barre réduite aux icônes (72 px) ; le bouton « Réduire / Déplier » en tête.
//              Les libellés restent lus par le lecteur d'écran (et en bulle au survol). La tête reste rendue (14 déc.) :
//              la feuille de style tait la marque et garde le geste « Nouveau » en rond.
// Clavier : ↑ ↓ passent d'une entrée à l'autre.
// Exemple :
//   <BarreLaterale actif={tab} onChoisir={setTab} groupes={[
//     { entrees: [{ cle: 'aujourdhui', libelle: "Aujourd'hui", icone: <Icon name="home" size={20}/> }] },
//     { titre: 'Plus', entrees: [{ cle: 'stock', libelle: 'Stock', icone: <Icon name="box" size={20}/> }] } ]}/>
import React from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../i18n/index.js';
import { cx } from './outils.js';
import { Pastille } from './Pastille.jsx';
import { MQ_ORDINATEUR } from '../coque.js';

// (10 déc., v4 à l'ordinateur) La feuille de la v4 des écrans larges (src/natif/v4-ordinateur.css, ≥ 760 px) : demandée dès que ce
// module est lu, SEULEMENT si l'écran est large (ou le devient) — le téléphone ne la télécharge jamais (budget-vitesse à 390).
// (27 déc., vitesse) Les huit feuilles de la refonte partaient l'une APRÈS l'autre : un seul fichier (refonte-large.css), avec celle-ci.
(() => {
  try {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    // (17 déc., audit tablette T12) LA règle de coque (src/coque.js) : sous « 760 px » seule, l'iPad mini en portrait (744 px, coque
    // d'ordinateur) ne recevait jamais cette feuille ; un iPhone couché (coque téléphone) la téléchargeait.
    const mq = window.matchMedia(MQ_ORDINATEUR);
    let fait = false;
    const charger = () => { if (fait || !mq.matches) return; fait = true; Promise.all([import('./v4-ordinateur.css'), import('./refonte-large.css')]).catch(() => { fait = false; }); };
    charger();
    if (!fait) { if (mq.addEventListener) mq.addEventListener('change', charger); else if (mq.addListener) mq.addListener(charger); }
  } catch (_) {}
})();

// (14 déc., barre-laterale) LA BULLE DE LA COLONNE RÉDUITE : au survol ou au clavier, le nom de l'entrée (ou `data-bulle`, ou le
// nom accessible) dans une bulle d'encre à droite — tout de suite (l'infobulle du navigateur attendait une seconde). Un portail :
// la liste défile (overflow) et rognait toute bulle posée dedans. Dépliée, seul « Réduire » (icône sans mot) a la sienne.
const CIBLES_BULLE = '.n-laterale-entree, .n-laterale-reduire, .n-laterale-plus, .n-laterale-compte, [data-bulle]';
const nomBulle = (el) => {
  if (!el) return '';
  const l = el.querySelector && el.querySelector('.n-laterale-libelle');
  return ((el.getAttribute('data-bulle') || (l && l.textContent) || el.getAttribute('aria-label') || '') + '').trim();
};
function useBulleReduite(reduite) {
  const [bulle, poserBulle] = React.useState(null);
  React.useEffect(() => { poserBulle(null); }, [reduite]);
  const montrer = (e) => {
    const el = e.target && e.target.closest ? e.target.closest(CIBLES_BULLE) : null;
    // Dépliée, seuls « Réduire » et « Nouveau » (deux icônes sans mot depuis le 21 déc.) ont leur bulle.
    if (!el || !e.currentTarget.contains(el) || (!reduite && !el.classList.contains('n-laterale-reduire') && !el.classList.contains('n-laterale-plus'))) { poserBulle(null); return; }
    const texte = nomBulle(el); if (!texte) { poserBulle(null); return; }
    const r = el.getBoundingClientRect();
    poserBulle({ texte, top: Math.round(r.top + r.height / 2), left: Math.round(r.right + 10) });
  };
  const cacher = () => poserBulle(null);
  const rendu = bulle && typeof document !== 'undefined'
    ? createPortal(<div className="n-laterale-bulle" role="presentation" aria-hidden="true" data-n-bulle="" style={{ top: bulle.top, left: bulle.left }}>{bulle.texte}</div>, document.body)
    : null;
  return { montrer, cacher, rendu };
}

export function BarreLaterale({ tete = null, groupes = [], actif = '', onChoisir, pied = null, libelle = '', className = '', attrs = null, reduite = false, onReduire = null, icone = null }) {
  const bulle = useBulleReduite(reduite);
  // (27 déc., fluidité) L'entrée touchée s'allume tout de suite ; son écran arrive juste après (App.jsx `demanderEcran`). Rien au bout de 4 s ⇒ éteinte.
  const [visee, viser] = React.useState('');
  React.useEffect(() => { viser(''); }, [actif]);
  React.useEffect(() => { if (!visee) return undefined; const t = setTimeout(() => viser(''), 4000); return () => clearTimeout(t); }, [visee]);
  const allumee = visee || actif;
  const clavier = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const toutes = [...e.currentTarget.querySelectorAll('.n-laterale-entree')];
    const k = toutes.indexOf(document.activeElement); if (k < 0) return;
    const s = toutes[k + (e.key === 'ArrowDown' ? 1 : -1)];
    if (s) { e.preventDefault(); s.focus(); }
  };
  return (
    <nav className={cx('n-laterale', className)} aria-label={libelle || tr('natif.nav.nom')} data-n-laterale="" data-n-reduite={reduite ? '1' : undefined} onKeyDown={clavier}
      onMouseOver={bulle.montrer} onMouseLeave={bulle.cacher} onFocus={bulle.montrer} onBlur={bulle.cacher} onClick={bulle.cacher} {...(attrs || {})}>
      {/* (14 déc., barre-laterale) La tête reste rendue réduite : « Nouveau » y devient un rond « + » (le geste global ne disparaît
          plus quand la colonne se replie) ; la marque se tait à 72 px (v4-ordinateur.css §7). */}
      {tete || onReduire ? <div className="n-laterale-tete">{tete}
        {onReduire ? <button type="button" className="n-laterale-reduire" data-n-reduire={reduite ? '1' : '0'} aria-pressed={reduite ? 'true' : 'false'}
          aria-label={reduite ? tr('natif.nav.deplier') : tr('natif.nav.reduire')} data-bulle={reduite ? tr('natif.nav.deplier') : tr('natif.nav.reduire')} onClick={() => onReduire(!reduite)}>{icone}</button> : null}
      </div> : null}
      <div className="n-laterale-liste">
        {groupes.map((g, i) => (
          // (28 nov., boutons-donnees — audit a11y P8) Le nom d'un groupe de la barre n'est PAS un titre de la page (il passait
          // avant le h1 de l'écran) : un libellé qui nomme son groupe (role=group + aria-labelledby).
          // (20 déc., train 4 — navigation-tache J « à 900 px, toute la colonne sans défiler ») Le groupe « Sites » (onglets-sites) est
          // UNE rangée de logos (44 px, le nom dans `aria-label` et la bulle) : quatre sites n'ajoutent qu'une ligne à la colonne.
          <div className="n-laterale-groupe" key={g.cle || g.titre || i} data-lat-cle={g.cle || undefined} role={g.titre ? 'group' : undefined} aria-labelledby={g.titre ? `n-lat-g-${i}` : undefined} data-n-rangee={g.rangee ? '' : undefined}>
            {/* (26 déc., refonte de l'ordinateur) Un groupe de site se replie : son nom est alors le bouton (aria-expanded). */}
            {g.titre && g.pli ? <div className="n-laterale-pli-rang"><button type="button" className="n-laterale-titre n-laterale-pli" id={`n-lat-g-${i}`} aria-expanded={g.pli.ouvert ? 'true' : 'false'} data-lat-pli={g.site || ''} onClick={g.pli.basculer}><span>{g.titre}</span><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
              {g.fin ? <button type="button" className="n-laterale-fin" aria-label={g.fin.libelle} title={g.fin.libelle} data-lat-reglages={g.site || ''} onClick={g.fin.onChoisir}>{g.fin.icone}</button> : null}</div>
              : g.titre ? <p className="n-laterale-titre" id={`n-lat-g-${i}`}>{g.titre}</p> : null}
            {/* Replié : ses entrées restent dans la page, cachées (un groupe n'est jamais vide). */}
            {(() => { const lignes = g.entrees.map((o) => (
              <button
                key={o.cle}
                type="button"
                className="n-laterale-entree"
                data-n-entree={o.cle}
                data-n-sans-page={o.sansPage ? '' : undefined}
                aria-current={o.cle === allumee ? 'page' : undefined}
                onClick={() => { if (!o.sansPage) viser(o.cle); if (o.onChoisir) o.onChoisir(o.cle); else if (onChoisir) onChoisir(o.cle); }}
                {...(g.rangee ? { 'aria-label': o.libelle, 'data-bulle': o.libelle } : {})}
                {...(o.attrs || {})}
              >
                {o.icone ? <span className="n-laterale-icone" aria-hidden="true">{o.icone}</span> : null}
                <span className="n-laterale-libelle">{o.libelle}</span>
                {o.nouveaux || null}
                {o.pastille === true ? <span className="n-laterale-point" aria-hidden="true"/> : o.pastille ? <Pastille ton="ambre-plein" libelle={o.libellePastille || ''}>{o.pastille}</Pastille> : null}
              </button>
            )); return g.pli && !g.pli.ouvert ? <div hidden style={{ display: 'none' }} data-lat-plie={g.site || ''}>{lignes}</div> : lignes; })()}
          </div>
        ))}
      </div>
      {pied ? <div className="n-laterale-pied">{pied}</div> : null}
      {bulle.rendu}
    </nav>
  );
}

export default BarreLaterale;
