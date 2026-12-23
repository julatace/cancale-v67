// ── src/plateformes/SelecteurPlateformes.jsx — LE CHOIX DE PLATEFORME, LE MÊME PARTOUT (22 déc. 2026) ─────────────────────────
// Julien (22 déc.) : « un seul jeu d'onglets avec un choix de plateforme » ; « il faut vraiment que ça soit bien expliqué, bien
// montré, très visuel… avec les filtres et tout ça c'est un peu bordel » ; « on ne sait pas ce qui est posté uniquement sur
// eBay, uniquement sur Leboncoin ». Contrat : docs/design/architecture-multi-sites.md §5.
//   · UNE rangée de grandes TUILES (la touche de §7, `.sb-touche`) : « Tout » d'abord, puis le VRAI logo de chaque site et SON
//     nombre (« — » quand le site n'est pas lu, jamais 0). Un toucher choisit ; la tuile choisie est ENFONCÉE, avec sa DIODE.
//   · Un site sans compte relié : « Connecter » (propriétaire seul) ; Leboncoin et Vestiaire « Bientôt » pour un client.
//   · Dessous, UNE ligne : le résumé du filtre (« eBay · 2 comptes »), qui se touche pour tout remettre ; « Filtres » (la feuille
//     de l'écran, ses autres filtres) ; « Pourquoi ? ». Un filtre égal au défaut n'est jamais compté.
//   · « Où sont mes articles » (`RepartitionSites`) : « Seulement Vinted · 12 », « Vinted + eBay · 4 », « Partout · 1 » — chaque
//     case ouvre la liste filtrée ; un site pas relu ⇒ « — » partout.
// Les règles : src/plateformes/presence.js (pur). Ici seulement le dessin ; aucun nombre n'est recompté.
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { LogoSite } from '../natif/LogoSite.jsx';
import { nomSitePresence, clePresence } from './presence.js';
import './selecteur.css';

const nb = (n) => (Number.isFinite(n) ? nombre(n) : '—');

// La pile de « Tout » : les marques des sites, serrées l'une sur l'autre (la promesse : tout, ensemble).
function Pile({ sites = [], taille = 14 }) {
  const l = sites.slice(0, 4);
  return <span className="vps-pile" aria-hidden="true" data-vps-pile={l.length}>
    {l.map((s) => <span key={s} className="vps-pile-un"><LogoSite site={s} taille={taille} serree/></span>)}
  </span>;
}

function Tuile({ t, choisi, onChoisir, onConnecter }) {
  const nom = t.site === 'tous' ? tr('pv.tout') : nomSitePresence(t.site);
  if (t.etat === 'bientot') {
    return <span className="sb-touche vps-tuile is-bientot" role="note" aria-label={nom + ' · ' + tr('pv.bientot')} data-vps-site={t.site} data-vps-etat="bientot">
      <span className="vps-tuile-logo"><LogoSite site={t.site} taille={20} serree/></span>
      <span className="vps-tuile-n vps-tuile-mot">{tr('pv.bientot')}</span>
      <span className="vps-tuile-nom">{nom}</span>
    </span>;
  }
  if (t.etat === 'connecter') {
    return <button type="button" className="sb-touche vps-tuile is-connecter" onClick={() => onConnecter && onConnecter(t.site)}
      aria-label={tr('pv.connecterSite', { site: nom })} data-vps-site={t.site} data-vps-etat="connecter" data-vps-connecter={t.site}>
      <span className="vps-tuile-logo"><LogoSite site={t.site} taille={20} serree/></span>
      <span className="vps-tuile-n vps-tuile-mot">{tr('pv.connecter')}</span>
      <span className="vps-tuile-nom">{nom}</span>
    </button>;
  }
  const n = t.pasLu ? null : t.n;
  return <button type="button" className={'sb-touche vps-tuile' + (choisi ? ' is-actif' : '')} role="radio" aria-checked={choisi ? 'true' : 'false'} aria-pressed={choisi ? 'true' : 'false'}
    onClick={() => { if (!choisi) onChoisir(t.site); }}
    aria-label={nom + ' · ' + (t.pasLu ? tr('pv.pasLu') : n === undefined ? tr('pv.lecture') : nb(n))}
    data-vps-site={t.site} data-vps-outil={t.outil ? '1' : undefined} data-vps-etat={t.pasLu ? 'pas-lu' : 'actif'} data-vps-n={Number.isFinite(n) ? String(n) : t.pasLu ? '—' : ''}
    data-fsc-site={t.site === 'tous' ? undefined : t.site} data-fp-site={t.site === 'tous' ? 'toutes' : t.site} data-fsc-choix={t.site === 'tous' ? 'toutes' : undefined}
    data-fsc-n={Number.isFinite(n) ? String(n) : undefined} data-fp-n={Number.isFinite(n) ? String(n) : undefined}>
    <span className="vps-tuile-logo">{t.site === 'tous' ? <Pile sites={t.sites || []}/> : <LogoSite site={t.site} taille={20} serree/>}</span>
    <span className="vps-tuile-n" data-vps-chiffre="">{n === undefined ? <span className="vps-os"/> : nb(n)}</span>
    <span className="vps-tuile-nom">{nom}</span>
  </button>;
}

// `tuiles` : [{ site, etat: 'actif'|'connecter'|'bientot', n (nombre | null pas su | undefined en lecture), pasLu }]
// `choix` : 'tous' ou la clé d'un site. `morceaux` : le résumé (src/plateformes/presence.js `morceauxFiltre`, déjà traduits :
// [{ cle, texte }]). `onEffacer` : tout remettre au défaut. `onFiltres`/`nFiltres` : la feuille de l'écran.
export function SelecteurPlateformes({ ecran, tuiles = [], total, choix = 'tous', onChoix, onConnecter = null, morceaux = [], onEffacer = null,
  onFiltres = null, nFiltres = 0, libelleFiltres = null, pourquoi = null, repartition = null, className = '' }) {
  // Un OUTIL (Kops dans Achats) n'est pas un site : hors de la pile de « Tout » (ses achats y sont déjà, sous Vinted).
  const actifs = tuiles.filter((t) => t.etat === 'actif' && !t.outil);
  // Un seul site, rien d'autre à montrer : pas de sélecteur (l'app est globale, §3 « Onglets de site »).
  const seul = tuiles.length <= 1;
  const resume = morceaux.map((m) => m.texte).filter(Boolean).join(' · ');
  // Sans « Où sont mes articles », « Pourquoi ? » prend la place du résumé quand il est vide (une rangée de moins, 22 déc.).
  const pq = pourquoi ? <details className="n-pourquoi vps-pourquoi" data-n-pourquoi="" data-vps-pourquoi=""><summary>{tr('natif.pourquoi')}</summary><div className="n-pourquoi-texte">{pourquoi}</div></details> : null;
  const ligne = !!(resume || onFiltres);
  const pqDansLigne = !!pq && !repartition && ligne && !resume;
  return (
    <section className={'vps' + (className ? ' ' + className : '')} aria-label={tr('pv.libelle')} data-vps={ecran} data-fsc={ecran} data-fp={ecran}
      data-fp-choix={choix === 'tous' ? 'toutes' : choix} data-vps-choix={choix} data-vps-actifs={String(morceaux.length)}>
      {seul ? null : <div className="vps-tuiles" role="radiogroup" aria-label={tr('pv.libelle')}>
        <Tuile t={{ site: 'tous', etat: 'actif', n: total, sites: actifs.map((t) => t.site) }} choisi={choix === 'tous'} onChoisir={() => onChoix('tous')}/>
        {tuiles.map((t) => <Tuile key={t.site} t={t} choisi={choix === t.site} onChoisir={onChoix} onConnecter={onConnecter}/>)}
      </div>}
      {ligne ? <div className="vps-ligne">
        {resume
          ? <button type="button" className="sb-lien vps-resume" onClick={onEffacer || undefined} aria-label={tr('pv.effacerTout') + ' : ' + resume} data-vps-resume={String(morceaux.length)}>
              <span className="vps-resume-t">{resume}</span><span className="vps-resume-x" aria-hidden="true">×</span></button>
          : <span className="vps-resume-vide" data-vps-resume="0">{pqDansLigne ? pq : null}</span>}
        {onFiltres ? <button type="button" className="sb-touche vps-filtres" onClick={onFiltres} aria-haspopup="dialog" aria-pressed={nFiltres ? 'true' : 'false'}
          aria-label={nFiltres ? (libelleFiltres || tr('pv.filtres')) + ' · ' + nFiltres : (libelleFiltres || tr('pv.filtres'))} data-vps-filtres={String(nFiltres || 0)} data-fsc-ouvrir={libelleFiltres ? 'comptes' : undefined}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M4 6h16M7 12h10M10 18h4"/></svg>
          <span>{libelleFiltres || tr('pv.filtres')}</span>{nFiltres ? <b className="vps-filtres-n" aria-hidden="true">{nombre(nFiltres)}</b> : null}
        </button> : null}
      </div> : null}
      {repartition && pourquoi ? React.cloneElement(repartition, { pourquoi }) : repartition}
      {pq && !repartition && !pqDansLigne ? pq : null}
    </section>
  );
}

// ── « OÙ SONT MES ARTICLES » ── les cases de `repartitionSites` (src/plateformes/presence.js). `rep` : son résultat ;
// `choisi` : la case ouverte ('' aucune) ; `onCase(cle)` : la liste filtrée (le même toucher la referme).
// `pourquoi` : le texte de « Pourquoi ? », posé sur la ligne du titre (une rangée de moins avant la liste, 22 déc.).
const titreOu = (pourquoi) => <div className="vps-ou-tete"><span className="vps-ou-titre">{tr('pv.ou.titre')}</span>
  {pourquoi ? <details className="n-pourquoi vps-pourquoi" data-n-pourquoi="" data-vps-pourquoi=""><summary>{tr('natif.pourquoi')}</summary><div className="n-pourquoi-texte">{pourquoi}</div></details> : null}</div>;
// `raccourcis` : [{ cle, libelle, n, actif, onToucher }] — une case de plus au bout de la rangée (« Dorment », 22 déc.).
const caseRaccourci = (r) => <button key={'r:' + r.cle} type="button" className={'sb-touche vps-ou-case vps-ou-raccourci' + (r.actif ? ' is-actif' : '')} aria-pressed={r.actif ? 'true' : 'false'}
  onClick={r.onToucher} aria-label={r.libelle + ' · ' + nombre(r.n)} data-vps-raccourci={r.cle} data-vps-case-n={String(r.n)}>
  <span className="vps-ou-lib">{r.libelle}</span><b className="vps-ou-n">{nombre(r.n)}</b></button>;
export function RepartitionSites({ rep, choisi = '', onCase, pourquoi = null, raccourcis = null }) {
  const rac = Array.isArray(raccourcis) ? raccourcis.filter((r) => r && r.n > 0) : [];
  const seulsRac = rac.length ? <div className="vps-ou" role="group" aria-label={tr('pv.ou.titre')} data-vps-ou="raccourcis">{titreOu(pourquoi)}<div className="vps-ou-cases">{rac.map(caseRaccourci)}</div></div> : null;
  const seulPourquoi = pourquoi ? <details className="n-pourquoi vps-pourquoi" data-n-pourquoi="" data-vps-pourquoi=""><summary>{tr('natif.pourquoi')}</summary><div className="n-pourquoi-texte">{pourquoi}</div></details> : null;
  if (!rep) return seulsRac || seulPourquoi;
  if (rep.pasSu) {
    if (rep.raison !== 'pas-lu') return seulsRac || seulPourquoi;
    return <div className="vps-ou" role="group" aria-label={tr('pv.ou.titre')} data-vps-ou="pas-su" data-vps-ou-manque={rep.sites.join(',')}>
      {titreOu(pourquoi)}
      <span className="vps-ou-passu">{tr('pv.ou.pasLu', { sites: rep.sites.map(nomSitePresence).join(', ') })}</span>
    </div>;
  }
  const cases = rep.cases.filter((c) => c.n > 0 || c.seul);
  if (cases.length < 2) return seulsRac || seulPourquoi;
  return (
    <div className="vps-ou" role="group" aria-label={tr('pv.ou.titre')} data-vps-ou="lu" data-vps-ou-total={String(rep.total)}>
      {titreOu(pourquoi)}
      <div className="vps-ou-cases">
        {cases.map((c) => {
          const on = choisi === c.cle;
          const lib = c.partout ? tr('pv.ou.partout') : c.seul ? tr('pv.ou.seul', { site: nomSitePresence(c.sites[0]) }) : c.sites.map(nomSitePresence).join(' + ');
          return <button key={c.cle} type="button" className={'sb-touche vps-ou-case' + (on ? ' is-actif' : '')} aria-pressed={on ? 'true' : 'false'} disabled={!c.n && !on}
            onClick={() => onCase(on ? '' : c.cle)} aria-label={lib + ' · ' + nombre(c.n)} data-vps-case={c.cle} data-vps-case-n={String(c.n)}
            data-vps-case-sorte={c.partout ? 'partout' : c.seul ? 'seul' : 'combo'}>
            <span className="vps-ou-logos" aria-hidden="true">{c.sites.map((s) => <span key={s} className="vps-ou-logo"><LogoSite site={s} taille={14} serree/></span>)}</span>
            <span className="vps-ou-lib">{lib}</span>
            <b className="vps-ou-n">{nombre(c.n)}</b>
          </button>;
        })}
        {rac.map(caseRaccourci)}
      </div>
    </div>
  );
}

export { clePresence };
export default SelecteurPlateformes;
