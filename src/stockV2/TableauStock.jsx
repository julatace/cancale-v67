// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LE TABLEAU DU STOCK (26 déc. — Julien : « que des statistiques, que des graphiques, que des données », « sobre, minimaliste »)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Trois cadres, aucun mot de trop : les ARTICLES (leurs statuts, qui filtrent), les MEUBLES (ce qu'ils contiennent, un toucher
// ouvre le meuble) et les TAILLES (une colonne par taille LUE, un toucher la filtre). Une VUE : chaque nombre vient de l'appelant
// (`compteMeuble`, `compterStatuts`, `groupesPointures`), rien n'est calculé autrement ni écrit ici. Pas de meuble, ou aucune taille
// lue ⇒ pas de cadre : jamais un graphique vide.
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { cx } from '../natif/outils.js';
import { INCONNUE } from '../idees29/tailles.js';
import { parSection, enLigneSeule } from '../famillesTaille.js';
import { nomFamille, nomValeur, titreTaille } from '../famillesTailleNoms.js';
import '../natif/refonte-onglets.css';

// (28 déc., v18-visuel2 — Julien : « ça bouge dans tous les sens ») La PLACE du tableau pendant la lecture du stock, à l'ordinateur :
// sa hauteur et son nombre de cadres la dernière fois sur cet appareil (une commodité d'affichage, jamais un chiffre), 210 px et
// deux cadres sinon. Avant, rien n'était posé pendant la lecture et « Meubles · Articles », la recherche, la liste descendaient
// de 232 px à l'arrivée (banc boutons-stables-partout S2, Stock 1512).
const CLE_PLACE = 'vrm_stock_tableau_place';
const placeVue = () => { try { const v = JSON.parse(localStorage.getItem(CLE_PLACE) || 'null'); return v && Number.isFinite(v.h) && v.h >= 0 ? { h: v.h, n: Math.max(1, Math.min(3, v.n | 0)) } : null; } catch (_) { return null; } };
const noterPlace = (el) => {
  if (!el || typeof ResizeObserver !== 'function') return;
  const ecrire = () => { try { const h = Math.round(el.getBoundingClientRect().height); if (h > 0) localStorage.setItem(CLE_PLACE, JSON.stringify({ h, n: el.children.length })); } catch (_) { /* rien */ } };
  try { new ResizeObserver(ecrire).observe(el); } catch (_) { /* rien */ }
};
export function PlaceTableauStock() {
  const v = placeVue() || { h: 210, n: 2 };
  if (!v.h) return null;
  return (
    <div className="ro-ts" data-ro-stock-attente="" aria-hidden="true" style={{ height: v.h }}>
      {Array.from({ length: v.n }, (_, i) => <section key={`os-${i}`} className="ro-c" style={{ height: v.h }}><span className="n-os" style={{ display: 'block', width: 90, height: 14 }}/></section>)}
    </div>);
}

const MEUBLES_MONTRES = 5;
const pc = (n, t) => (t > 0 ? Math.min(100, (n / t) * 100) : 0).toFixed(2) + '%';

export function TableauStock({ statuts = [], n = {}, statut = 'tout', setStatut = null, meubles = [], ouvrirMeuble, tailles = [], taille = '', setTaille = null, tete = null, attendTailles = false }) {
  const [tousMeubles, setTousMeubles] = React.useState(false);   // (v20-stock) à l'ordinateur : cinq meubles, puis « Voir les N autres »
  const court = meubles.length > MEUBLES_MONTRES + 1 && !tousMeubles;
  const total = Number(n.tout) || 0;
  const parts = statuts.filter((k) => k !== 'tout' && Number(n[k]) > 0);
  const pleines = meubles.reduce((s, m) => s + m.n, 0), places = meubles.reduce((s, m) => s + m.t, 0);
  const connues = tailles.filter((g) => g.cle !== INCONNUE), inconnue = tailles.find((g) => g.cle === INCONNUE);
  const S = parSection(connues), titreT = titreTaille(S.map((s) => s.sec));   // (31 déc.) une famille, une rangée de colonnes ; un livre : sa catégorie, en barres
  const nLues = connues.reduce((s, g) => s + g.n, 0);
  return (
    <div className="ro-ts" data-ro-stock="" ref={noterPlace}>
      {tete || (total ? (
        <section className="ro-c ro-ts-art" aria-label={tr('ro.stock.articles')}>
          <h2 className="ro-c-nom">{tr('ro.stock.articles')}</h2>
          <button type="button" className="ro-val" aria-pressed={statut === 'tout'} onClick={() => setStatut && setStatut('tout')} data-et-statut-filtre="tout" data-et-n={String(total)} aria-label={tr('et.statut.tout') + ' · ' + nombre(total)}>{nombre(total)}</button>
          {parts.length ? <span className="ro-pile" aria-hidden="true">{parts.map((k) => <i key={k} data-ton={k} style={{ width: pc(n[k], total) }}/>)}</span> : null}
          {parts.length > 1 || (parts.length === 1 && Number(n[parts[0]]) !== total) ? <div className="ro-legende" role="toolbar" aria-label={tr('et.statuts.libelle')} data-et-statuts={statut}>
            {parts.map((k) => <button key={k} type="button" className="ro-leg" aria-pressed={statut === k} onClick={() => setStatut && setStatut(statut === k ? 'tout' : k)} data-et-statut-filtre={k} data-et-n={String(n[k])}>
              <i data-ton={k} aria-hidden="true"/><span>{tr('et.statut.' + k)}</span><b>{nombre(n[k])}</b></button>)}
          </div> : null}
        </section>) : null)}
      {meubles.length ? (
        <section className="ro-c ro-ts-meu" aria-label={tr('sm.seg.meubles')}>
          <h2 className="ro-c-nom">{tr('ro.stock.libres')}</h2>
          <p className="ro-val">{nombre(Math.max(0, places - pleines))}<small>/ {nombre(places)}</small></p>
          {/* (29 déc., revue Stock n° 13) UNE notion par carte : le titre dit les places LIBRES, chaque barre aussi (libres / places). */}
          <div className="ro-barres" data-ro-court={court ? '' : undefined}>
            {meubles.map((m) => <button key={m.id} type="button" className="ro-barre" onClick={() => ouvrirMeuble(m.id)} data-ro-meuble={m.id} data-v4st-titre={m.id} data-v4st-libres={String(Math.max(0, m.t - m.n))} aria-label={tr('v4st.ouvrir', { nom: m.nom }) + ' · ' + nombre(m.n) + ' / ' + nombre(m.t)}>
              <span className="ro-barre-nom">{m.nom}</span><span className="ro-barre-fond" aria-hidden="true"><i style={{ width: pc(Math.max(0, m.t - m.n), m.t) }}/></span><b data-ro-barre-libres={String(Math.max(0, m.t - m.n))}>{nombre(Math.max(0, m.t - m.n))}<small>/{nombre(m.t)}</small></b></button>)}
          </div>
          {meubles.length > MEUBLES_MONTRES + 1 ? <button type="button" className="ro-suite ro-ts-suite" aria-expanded={tousMeubles} onClick={() => setTousMeubles((v) => !v)} data-ro-meubles-suite="">{tousMeubles ? tr('ro.replier') : tr('ro.voirAutres', { n: nombre(meubles.length - MEUBLES_MONTRES) })}</button> : null}
        </section>) : null}
      {connues.length > 1 ? (
        <section className="ro-c ro-ts-tai" data-ro-fams={S.length > 1 ? String(S.length) : undefined} aria-label={titreT}>
          <h2 className="ro-c-nom">{S.every((s) => s.categorie) ? titreT : tr('ro.stock.tailles')}{inconnue ? <small title={tr('ro.stock.passu')}>{nombre(nLues)} / {nombre(nLues + inconnue.n)}</small> : null}</h2>
          {S.map((sec) => { const cols = sec.l.filter((g) => !enLigneSeule(g)), cats = sec.l.filter(enLigneSeule), max = Math.max(1, ...sec.l.map((g) => g.n)); const geste = (g) => ({ 'aria-pressed': taille === g.cle, onClick: () => setTaille && setTaille(taille === g.cle ? '' : g.cle), 'data-ro-taille': g.cle, 'aria-label': tr('ro.stock.graphe', { nom: nomValeur(g), n: nombre(g.n) }) });
            return <div key={sec.sec} className="ro-fam" data-ro-fam={sec.sec}>
              {S.length > 1 ? <p className="ro-fam-t">{nomFamille(sec.sec)}<b>{nombre(sec.l.reduce((t, g) => t + g.n, 0))}</b></p> : null}
              {cols.length ? <div className="ro-cols" style={{ '--ro-n': cols.length }}>
                {cols.map((g) => <button key={g.cle} type="button" className={cx('ro-col', g.n === max && 'is-max')} {...geste(g)}><b>{nombre(g.n)}</b><i style={{ height: pc(g.n, max) }} aria-hidden="true"/><span title={g.libelle}>{String(nomValeur(g)).split('/')[0].trim() || g.libelle}</span></button>)}
              </div> : null}
              {cats.length ? <div className="ro-barres">{cats.map((g) => <button key={g.cle} type="button" className="ro-barre" {...geste(g)}><span className="ro-barre-nom">{nomValeur(g)}</span><span className="ro-barre-fond" aria-hidden="true"><i style={{ width: pc(g.n, max) }}/></span><b>{nombre(g.n)}</b></button>)}</div> : null}
            </div>; })}
        </section>)
        // (1er janv. 2027, banc cases-fixes) Les tailles se lisent encore : leur cadre tient sa place, sinon « Articles » prenait toute la largeur puis se rétrécissait.
        : attendTailles ? <section key="place" className="ro-c ro-ts-place" data-ro-tailles-attente="" aria-hidden="true"><span className="n-os" style={{ display: 'block', width: 64, height: 14 }}/></section> : null}
    </div>
  );
}
