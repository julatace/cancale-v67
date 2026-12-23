// ════════════════════════════════════════════════════════════════════════════
//  LES RANGÉES FINES ET LA SÉLECTION, AU TÉLÉPHONE (23 déc. soir, Julien : « utiliser un peu le même design que sur ordi :
//  en longueur, assez fin, avec des informations clés, et la possibilité de sélectionner pour faire des actions, par exemple
//  sur les annonces… beau, minimaliste, sobre, fonctionnel »).
//  PROPOSITION (pas encore branchée) : une liste dense comme celle de l'ordinateur — une rangée de 64 px (la rangée entière se
//  touche), photo 44, N° gravé, titre sur une ligne, taille · site · favoris dessous, prix et état à droite. « Sélectionner »
//  (comme Mail et Photos d'iOS) ou un appui long ouvre la sélection : un rond à gauche, « 3 sélectionnés » en tête avec
//  « Tout sélectionner » et « OK », et la barre d'actions remplace la barre d'onglets en bas.
//  Les actions viennent de l'écran (celles qui existent déjà et que l'offre permet : `actions` = [{ cle, icone, libelle,
//  teinte?, eligible(item) → true | false }]) ; ce composant ne décide rien, il montre. Un article non éligible n'éteint pas le
//  geste : le bouton compte les éligibles (« Republier 2 »), une ligne dit qui est laissé de côté ; éteint seulement à 0.
//  Couleur : la palette « touches » (src/natif/touches-couleur.css) — la pastille d'état et le rond d'une action, rien d'autre.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, ajouterTextes } from '../i18n/index.js';
import fr from '../i18n/langues/fr/rangeesFines.js';
import en from '../i18n/langues/en/rangeesFines.js';
import es from '../i18n/langues/es/rangeesFines.js';
import it from '../i18n/langues/it/rangeesFines.js';
import de from '../i18n/langues/de/rangeesFines.js';
import { Glyphe } from './icones.jsx';
import { LogoSite } from './LogoSite.jsx';
import './rangees-fines.css';

ajouterTextes({ fr, en, es, it, de });

export function RangeeFine({ item, selection, choisi, basculer, ouvrir }) {
  const appui = React.useRef(null);
  const debut = () => { appui.current = setTimeout(() => { appui.current = 'long'; basculer(item.id, true); }, 450); };
  const fin = () => { if (appui.current && appui.current !== 'long') clearTimeout(appui.current); };
  const clic = () => { if (appui.current === 'long') { appui.current = null; return; } if (selection) basculer(item.id); else if (ouvrir) ouvrir(item.id); };
  return (
    <li className="rf-r" data-rf-id={item.id} data-choisi={choisi ? '' : undefined}>
      <button type="button" className="rf-b" aria-pressed={selection ? choisi : undefined} onClick={clic} onTouchStart={debut} onTouchEnd={fin} onTouchMove={fin}>
        {selection ? <span className="rf-coche" aria-hidden="true">{choisi ? <Glyphe nom="check" taille={14}/> : null}</span> : null}
        <span className="rf-ph">{item.photo ? <img src={item.photo} alt="" loading="lazy" decoding="async" width="44" height="44"/> : null}</span>
        <span className="rf-c">
          <span className="rf-titre">{item.titre}</span>
          <span className="rf-m">{item.num ? <span className="rf-num">{item.num}</span> : null}{item.sites && item.sites.length ? <span className="rf-mi rf-sites">{item.sites.map((x) => <LogoSite key={x.site} site={x.site} taille={14} nom={x.nom}/>)}</span> : null}{item.meta.map((m, i) => <span key={typeof m === 'string' ? m : 'meta-' + (i + 1)} className="rf-mi">{m}</span>)}</span>
        </span>
        <span className="rf-d">
          <b className="rf-prix">{item.prix}</b>
          {item.etat ? <span className="rf-etat" data-teinte={item.etat.teinte || undefined}><i/>{item.etat.texte}</span> : null}
        </span>
      </button>
    </li>
  );
}

export default function RangeesFines({ titre, items, actions = [], filtres = null, ouvrir = null, selectionInitiale = null }) {
  const [selection, setSelection] = React.useState(!!selectionInitiale);
  const [choisis, setChoisis] = React.useState(() => new Set(selectionInitiale || []));
  const basculer = (id, forcer) => {
    setSelection(true);
    setChoisis((s) => { const n = new Set(s); if (forcer) n.add(id); else if (n.has(id)) n.delete(id); else n.add(id); return n; });
  };
  const sortir = () => { setSelection(false); setChoisis(new Set()); };
  const tout = choisis.size === items.length;
  const sel = items.filter((x) => choisis.has(x.id));
  return (
    <section className="rf" data-rangees-fines="" data-selection={selection ? '' : undefined}>
      <header className="rf-tete">
        {selection ? (<>
          <button type="button" className="rf-lien" onClick={() => setChoisis(tout ? new Set() : new Set(items.map((x) => x.id)))}>{tout ? tr('rf.aucun') : tr('rf.tout')}</button>
          <b className="rf-compte" aria-live="polite">{choisis.size ? tr('rf.n', { n: choisis.size }) : tr('rf.choisir')}</b>
          <button type="button" className="rf-lien rf-ok" onClick={sortir}>{tr('rf.ok')}</button>
        </>) : (<>
          <h1 className="rf-h1">{titre}</h1>
          <button type="button" className="rf-lien" onClick={() => setSelection(true)}>{tr('rf.selectionner')}</button>
        </>)}
      </header>
      {filtres}
      <ul className="rf-liste">{items.map((it) => <RangeeFine key={it.id} item={it} selection={selection} choisi={choisis.has(it.id)} basculer={basculer} ouvrir={ouvrir}/>)}</ul>
      {selection ? (
        <nav className="rf-barre" aria-label={tr('rf.actions')}>
          {actions.filter((a) => a.eligible).map((a) => { const laisses = sel.filter((it) => !a.eligible(it)); return laisses.length && laisses.length < sel.length
            ? <p key={a.cle} className="rf-raison" role="status"><b>{a.libelle}</b>{' · ' + tr('rf.laisses', { n: laisses.length, noms: laisses.map((it) => it.nomCourt || it.num || it.titre).join(', ') })}</p> : null; }).find(Boolean) || null}
          {actions.map((a) => { const n = a.eligible ? sel.filter(a.eligible).length : sel.length; return (
            <button key={a.cle} type="button" className="rf-act" disabled={n === 0} data-action={a.cle} data-n={n}>
              <span className="rf-act-ic" data-teinte={a.teinte || undefined}><Glyphe nom={a.icone} taille={20}/></span><span>{n > 0 && n < sel.length ? a.libelle + ' ' + n : a.libelle}</span>
            </button>); })}
        </nav>
      ) : null}
    </section>
  );
}
