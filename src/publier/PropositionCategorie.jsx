// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// « PROPOSÉ » — LA CATÉGORIE COMPLÈTE (ET MARQUE, TAILLE, ÉTAT) À VALIDER D'UN TOUCHER (22 déc., ia-categories).
// La règle : src/publier/categoriePropose.js. Ici, l'écran :
//   · les règles d'abord (instantané), puis, si la porte unique (src/publier/moteurIA.js) donne un moteur (Chrome PRÊT, ou
//     l'IA en ligne de SON abonnement, téléphone compris), sa proposition remplace celle des règles ; jamais de téléchargement lancé sans lui ;
//   · une rangée par candidate (au plus 3) : le toucher la CHOISIT (SON geste) ; rien n'est posé en silence ;
//   · « Pourquoi ? » dit d'où vient la proposition (le seul endroit où « IA de Chrome » s'écrit).
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { Glyphe } from '../natif/icones.jsx';
import { proposerParRegles, proposerCategorie, proposerAttributsRegles, proposerAttributsIA } from './categoriePropose.js';
import { choixFeuille } from './arbres.js';

// (22 déc., revue) LA porte unique (src/publier/moteurIA.js) : Chrome PRÊT, ou l'IA en ligne de SON abonnement (téléphone
// compris) ; sinon null : les règles. Jamais de téléchargement lancé sans lui.
async function modelePret(article) {
  try { const { moteurIA } = await import('./moteurIA.js'); const m = await moteurIA({ sorte: 'categorie', numero: article && article.numero, annonce: article && article.annonce }); return m.api && !m.telecharger ? { api: m.api, image: m.image } : null; }
  catch (_) { return null; }
}
async function blobDe(url) { try { const r = await fetch(url); return r.ok ? await r.blob() : null; } catch (_) { return null; } }

const cleArticle = (a) => [a && a.titre, a && a.marque, a && a.modele, a && a.description, a && a.taille, a && a.etat].map((x) => String(x || '').trim()).join('|');

// { par: ''|'ia'|'regles', candidates, travail } pour un arbre et un article ; `actif` faux ⇒ rien.
export function usePropositionCategorie({ site, arbre, at = '', article, actif = true }) {
  const cle = cleArticle(article);
  const regles = React.useMemo(() => {
    if (!actif || !arbre) return [];
    const texte = [article && article.titre, article && article.marque, article && article.modele, article && article.description].filter(Boolean).join(' ');
    return proposerParRegles(arbre, texte).map((x) => choixFeuille(arbre, x.id, at)).filter(Boolean);
  }, [actif, arbre, at, cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [ia, setIa] = React.useState({ cle: '', c: null, travail: false });
  React.useEffect(() => {
    if (!actif || !arbre || !cle.replace(/\|/g, '').trim()) return undefined;
    let vivant = true;
    // (22 déc., revue) Chaque nouvelle saisie, et l'écran fermé, ARRÊTENT la descente d'avant (une à la fois, par site).
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    // Il tape encore : on attend qu'il s'arrête (1,2 s) avant de déranger le modèle.
    const t = setTimeout(async () => {
      const m = await modelePret(article);
      if (!vivant || !m || !m.api) return;
      setIa({ cle, c: null, travail: true });
      const images = m.image && article && article.photo ? [await blobDe(article.photo)].filter(Boolean) : [];
      if (!vivant) return;
      const r = await proposerCategorie({ site, arbre, at, article, api: m.api, image: m.image, images, signal: ctl ? ctl.signal : null });
      if (vivant) setIa({ cle, c: r.par === 'ia' ? r.candidates[0] : null, travail: false });
    }, 1200);
    return () => { vivant = false; clearTimeout(t); try { ctl && ctl.abort(); } catch (_) {} };
  }, [actif, arbre, site, cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  const iaIci = ia.cle === cle ? ia : { c: null, travail: false };
  if (iaIci.c) return { par: 'ia', candidates: [iaIci.c], travail: false };
  return { par: regles.length ? 'regles' : '', candidates: regles, travail: !!iaIci.travail };
}

function Pourquoi({ par, quoi }) {
  const [ouvert, setOuvert] = React.useState(false);
  return (
    <>
      <button type="button" className="atvp-lien fs-propose-pourquoi" onClick={() => setOuvert((v) => !v)} aria-expanded={ouvert ? 'true' : 'false'} data-fs-propose-pourquoi={quoi}>{tr('rec.pourquoi')}</button>
      {ouvert ? <p className="atv-sous fs-propose-texte" data-fs-propose-raison={par}>{tr(par === 'ia' ? 'fs.propose.parIa' : 'fs.propose.parRegles')}</p> : null}
    </>);
}

// LA CATÉGORIE PROPOSÉE : une rangée par candidate, le toucher la choisit. `onChoisir(choix)` reçoit la forme de `choixFeuille`.
export function PropositionCategorie({ site, proposition, onChoisir }) {
  const p = proposition || {};
  if (!p.candidates || !p.candidates.length) {
    return p.travail ? <p className="atv-note atv-note-gauche fs-note" aria-busy="true" data-fs-propose={site} data-fs-propose-par="travail">{tr('fs.propose.cherche')}</p> : null;
  }
  return (
    <div className="fs-propose" data-fs-propose={site} data-fs-propose-par={p.par} data-fs-propose-n={String(p.candidates.length)}>
      <h4 className="fs-propose-titre" id={'fs-propose-' + site}>{p.candidates.length > 1 ? tr('fs.propose.titreN') : tr('fs.propose.titre')}</h4>
      <div className="atv-liste fs-liste fs-propose-liste" role="group" aria-labelledby={'fs-propose-' + site}>
        {p.candidates.map((c) => (
          <button key={c.id} type="button" className="atv-ligne atv-ligne-bouton fs-ligne fs-propose-ligne" onClick={() => onChoisir(c)} data-fs-propose-id={c.id} data-fs-propose-chemin={c.ids.join('/')}
            aria-label={tr('fs.propose.choisirAria', { chemin: c.noms.join(' › ') })}>
            <span className="atv-ligne-txt"><b>{c.noms[c.noms.length - 1]}</b><small className="fs-chemin">{c.noms.slice(0, -1).join(' › ')}</small></span>
            <span className="fs-propose-geste"><Glyphe nom="check" taille={16}/>{tr('fs.propose.valider')}</span>
          </button>))}
      </div>
      <Pourquoi par={p.par} quoi={site + ':categorie'}/>
    </div>);
}

// MARQUE, TAILLE, ÉTAT proposés dans les valeurs du site : { cle: valeur } pour les champs encore vides.
export function useAttributsProposes({ site, champs, article, poses, actif = true }) {
  const cle = cleArticle(article) + '#' + (Array.isArray(champs) ? champs.map((c) => c.cle).join(',') : '') + '#' + JSON.stringify(poses || {});
  const regles = React.useMemo(() => (actif && Array.isArray(champs) ? proposerAttributsRegles(champs, article || {}, poses || {}) : {}), [actif, cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [ia, setIa] = React.useState({ cle: '', v: {} });
  React.useEffect(() => {
    if (!actif || !Array.isArray(champs) || !champs.length) return undefined;
    let vivant = true;
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    (async () => {
      const m = await modelePret(article);
      if (!vivant || !m || !m.api) return;
      const v = await proposerAttributsIA({ api: m.api, site, champs, article: article || {}, dejaPoses: { ...(poses || {}), ...regles }, signal: ctl ? ctl.signal : null });
      if (vivant) setIa({ cle, v });
    })();
    return () => { vivant = false; try { ctl && ctl.abort(); } catch (_) {} };
  }, [actif, cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  const iaV = ia.cle === cle ? ia.v : {};
  const out = {}; const par = {};
  for (const [k, x] of Object.entries(regles)) { out[k] = x; par[k] = 'regles'; }
  for (const [k, x] of Object.entries(iaV)) if (!out[k]) { out[k] = x; par[k] = 'ia'; }
  return { valeurs: out, par: Object.values(par).includes('ia') ? 'ia' : 'regles' };
}

// UNE rangée : « Marque : Nike · Pointure : 42 · État : Très bon état » — un toucher pose le tout (SON geste).
export function AttributsProposes({ site, champs, proposition, onValider }) {
  const v = (proposition && proposition.valeurs) || {};
  const l = (Array.isArray(champs) ? champs : []).filter((c) => v[c.cle]);
  if (!l.length) return null;
  const texte = l.map((c) => c.nom + ' : ' + v[c.cle]).join(' · ');
  return (
    <div className="fs-propose" data-fs-propose-attributs={site} data-fs-propose-par={proposition.par} data-fs-propose-cles={l.map((c) => c.cle).join(',')}>
      <h4 className="fs-propose-titre" id={'fs-propose-attr-' + site}>{tr('fs.propose.titre')}</h4>
      <div className="atv-liste fs-liste fs-propose-liste" role="group" aria-labelledby={'fs-propose-attr-' + site}>
        <button type="button" className="atv-ligne atv-ligne-bouton fs-ligne fs-propose-ligne" onClick={() => onValider(v)} data-fs-propose-valider="attributs" aria-label={tr('fs.propose.choisirAria', { chemin: texte })}>
          <span className="atv-ligne-txt"><b className="fs-propose-attr">{texte}</b></span>
          <span className="fs-propose-geste"><Glyphe nom="check" taille={16}/>{tr('fs.propose.valider')}</span>
        </button>
      </div>
      <Pourquoi par={proposition.par} quoi={site + ':attributs'}/>
    </div>);
}
