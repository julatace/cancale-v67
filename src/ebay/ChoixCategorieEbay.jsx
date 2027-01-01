// ── LA CATÉGORIE eBAY D'UN ARTICLE (1er janv. 2027, v22-vers-ebay) ─────────────────────────────────────────────────────────
// Julien : « on doit pouvoir bien publier un article de Vinted à eBay, même si les catégories ne sont pas exactement les mêmes ».
// La meilleure catégorie d'eBay est déjà CHOISIE et dite « à vérifier » ; les autres sont à un toucher ; une recherche libre dessous.
// Jamais un écran sans proposition : eBay muet ⇒ c'est dit, avec « Réessayer ». SON toucher (et lui seul) est retenu pour cette
// catégorie Vinted. Règle et lectures : ./versEbay.js, ./versEbayApp.js.
import React from 'react';
import { tr } from '../i18n/index.js';
import { proposerCategorieEbay, chercherCategoriesEbay, retenirCategorieEbay } from './versEbayApp.js';
import './choixCategorieEbay.css';

// `valeur` : { id, nom, chemin?, aVerifier? } ou null. `onChoisir(c)` : c.aVerifier true quand c'est VRM qui propose, false sur SON toucher.
export default function ChoixCategorieEbay({ M, catalogId = '', chemin = '', titre = '', valeur = null, onChoisir, disabled = false, montrerDepart = true }) {
  const [etat, setEtat] = React.useState({ phase: 'lecture', liste: [] });      // 'lecture' · 'passu' · 'lu'
  const [texte, setTexte] = React.useState('');
  const [rech, setRech] = React.useState(null);                                 // null · { phase, liste }
  const [tic, setTic] = React.useState(0);
  const premier = React.useRef(true);
  const refV = React.useRef(valeur); refV.current = valeur;
  const refC = React.useRef(onChoisir); refC.current = onChoisir;
  const refT = React.useRef(titre); refT.current = titre;
  const cle = (catalogId || '') + '|' + (chemin || '') + '|' + (chemin || catalogId ? '' : titre ? 't' : '');
  const poserAuto = (c) => { const v = refV.current; if (c && (!v || !v.id || v.aVerifier) && !(v && String(v.id) === String(c.id) && v.chemin)) refC.current({ id: c.id, nom: c.nom, chemin: c.chemin || '', aVerifier: c.aVerifier !== false }); };
  React.useEffect(() => {
    let vivant = true;
    if (!chemin && !catalogId && !String(refT.current || '').trim()) { setEtat({ phase: 'titre', liste: [] }); return undefined; }
    setEtat({ phase: 'lecture', liste: [] });
    // La 1re lecture part tout de suite ; ensuite (il tape sa catégorie Vinted) VRM attend qu'il ait fini d'écrire.
    const attente = premier.current ? 0 : 700; premier.current = false;
    const t = setTimeout(() => proposerCategorieEbay(M, { catalogId, chemin, titre: refT.current }).then((r) => {
      if (!vivant) return;
      const liste = [r.choix, ...(r.candidats || [])].filter(Boolean).slice(0, 8);
      if (r.choix) poserAuto({ ...r.choix, aVerifier: r.aVerifier });
      setEtat({ phase: r.etat === 'passu' || (!liste.length && r.incomplet) ? 'passu' : 'lu', liste, incomplet: !!r.incomplet });
    }, () => { if (vivant) setEtat({ phase: 'passu', liste: [] }); }), attente);
    return () => { vivant = false; clearTimeout(t); };
  }, [cle, tic]); // eslint-disable-line react-hooks/exhaustive-deps
  const chercher = async (e) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    const q = texte.trim(); if (!q) return;
    setRech({ phase: 'lecture', liste: [] });
    const l = await chercherCategoriesEbay(M, q);
    setRech({ phase: l === null ? 'passu' : 'lu', liste: (l || []).slice(0, 8) });
  };
  const choisir = (c) => { const retenu = retenirCategorieEbay(M, catalogId, c); onChoisir({ id: String(c.id), nom: c.nom || '', chemin: c.chemin || '', aVerifier: false }, retenu); setRech(null); };
  const base = rech && rech.phase === 'lu' && rech.liste.length ? rech.liste : etat.liste;
  const liste = valeur && valeur.id && !base.some((c) => String(c.id) === String(valeur.id)) ? [valeur, ...base] : base;
  const fleche = (s) => String(s || '').replace(/\s*[>›]\s*/g, ' › ');
  return (
    <div className="cve" data-cve={etat.phase} data-cve-choisie={(valeur && valeur.id) || ''} data-cve-verifier={valeur && valeur.aVerifier ? '1' : '0'}>
      {montrerDepart && chemin ? <p className="cve-note" data-cve-depart="">{tr('cve.depuis', { c: fleche(chemin) })}</p> : null}
      {etat.phase === 'lecture' ? <p className="cve-note" aria-busy="true" role="status">{tr('cve.lecture')}</p> : null}
      {etat.phase === 'titre' ? <p className="cve-note">{tr('cve.titreDabord')}</p> : null}
      {etat.phase === 'passu' || etat.incomplet ? <div className="cve-dit" role="status"><span>{tr('cve.passu')}</span><button type="button" className="cve-lien" disabled={disabled} onClick={() => setTic((n) => n + 1)} data-cve-reessayer="">{tr('cve.reessayer')}</button></div> : null}
      {etat.phase === 'lu' && !liste.length ? <p className="cve-note" data-cve-vide="">{tr('cve.vide')}</p> : null}
      {liste.length ? (
        <div className="cve-liste" role="radiogroup" aria-label={tr('cve.titre')}>
          {liste.map((c) => { const choisie = !!valeur && String(valeur.id) === String(c.id); const aV = choisie && valeur.aVerifier; return (
            <button key={c.id} type="button" role="radio" aria-checked={choisie} className="cve-cat" disabled={disabled} data-cve-cat={c.id} onClick={() => choisir(c)}>
              <span className="cve-txt"><b>{c.nom || c.id}</b>{c.chemin ? <small>{fleche(c.chemin)}</small> : null}</span>
              {aV ? <span className="cve-verifier" data-cve-marque="">{tr('cve.aVerifier')}</span> : choisie ? <svg className="cve-coche" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.4l3 3 6-6.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg> : null}
            </button>); })}
        </div>) : null}
      {valeur && valeur.aVerifier ? <p className="cve-note" data-cve-geste="">{tr('cve.geste')}</p> : null}
      <div className="cve-cherche" role="search">
        <input value={texte} disabled={disabled} onChange={(e) => setTexte(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') chercher(e); }} placeholder={tr('cve.chercherEx')} aria-label={tr('cve.chercher')} enterKeyHint="search" autoComplete="off" data-cve-saisie=""/>
        <button type="button" className="cve-lien" disabled={disabled || !texte.trim() || (rech && rech.phase === 'lecture')} onClick={chercher} data-cve-chercher="">{tr('cve.chercherBtn')}</button>
      </div>
      {rech && rech.phase === 'lecture' ? <p className="cve-note" aria-busy="true" role="status">{tr('cve.lecture')}</p> : null}
      {rech && rech.phase === 'passu' ? <p className="cve-note" role="status" data-cve-recherche="passu">{tr('cve.passu')}</p> : null}
      {rech && rech.phase === 'lu' && !rech.liste.length ? <p className="cve-note" role="status" data-cve-recherche="vide">{tr('cve.rechercheVide')}</p> : null}
    </div>
  );
}
