// ════════════════════════════════════════════════════════════════════════════
//  « MON STYLE » — L'ÉCRAN (30 déc. 2026, lot creation-parfaite)
//  Julien : « qu'on puisse envoyer des exemples pour que l'IA puisse apprendre ». Deux sources, aucune à coller d'office :
//   · SES annonces déjà lues (src/monStyle/candidats.js), les meilleures cochées d'avance (3 à 10) ;
//   · ce qu'il colle ou tape (un titre, une description).
//  Puis « Voici ton style » : SES articles réécrits par la règle (la preuve qu'elle a compris), et la forme apprise. RIEN ne sert
//  tant qu'il n'a pas touché « C'est mon style » (`valide`). Rangé dans `vrm_mon_style` (synchronisé avec SON compte, SYNC_KEYS :
//  lire-fusionner-réécrire, une lecture ratée n'écrit rien). Tout texte par tr().
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { Feuille, Groupe, Bouton, Glyphe, Pourquoi } from '../natif/index.js';
import { tr } from '../i18n/index.js';
import { rangerStyle, ecrireDansSonStyle, modeleDe, MAX_EXEMPLES, styleValide } from './regles.js';
import { candidatsDeSesAnnonces } from './candidats.js';
import './mon-style.css';

export const CLE_MON_STYLE = 'vrm_mon_style';
export const EVT_MON_STYLE = 'vrm:mon-style';
export function ouvrirMonStyle() { try { window.dispatchEvent(new Event(EVT_MON_STYLE)); } catch (_) {} }
const s = (v) => String(v == null ? '' : v).trim();
const AUTO = 5;   // la 1re fois : ses 5 meilleures cochées d'avance

export default function MonStyle({ M, ouverte, onFermer, marques = [] }) {
  const range = (M && M.load && M.load(CLE_MON_STYLE, null)) || null;
  const [vue, setVue] = React.useState('choisir');          // 'choisir' · 'voici'
  const [cands, setCands] = React.useState(undefined);       // undefined en cours · null pas su · [] aucune
  const [coches, setCoches] = React.useState(() => new Set((range && range.exemples || []).filter((e) => e.id).map((e) => e.id)));
  const [colles, setColles] = React.useState(() => (range && range.exemples || []).filter((e) => e.source === 'saisi'));
  const [t, setT] = React.useState(''), [d, setD] = React.useState('');
  const [dit, setDit] = React.useState('');
  React.useEffect(() => {
    if (!ouverte) return undefined; let vivant = true; setCands(undefined); setDit('');
    const deps = { load: M && M.load, fetchVintedListings: M && M.fetchVintedListings, lireFichesPage: M && M.lireFichesPage };
    const lire = M && typeof M.lireAnnoncesPourStyle === 'function' ? M.lireAnnoncesPourStyle() : candidatsDeSesAnnonces(deps);
    Promise.resolve(lire).then((l) => { if (!vivant) return; setCands(l);
      // La 1re fois (rien de rangé) : VRM apprend tout seul sur ses meilleures, puis montre « Voici ton style ».
      if (Array.isArray(l) && l.length && !(range && range.exemples && range.exemples.length)) { setCoches(new Set(l.slice(0, AUTO).map((x) => x.id))); setVue('voici'); }
      else setVue(range && range.exemples && range.exemples.length ? 'voici' : 'choisir'); }, () => { if (vivant) setCands(null); });
    return () => { vivant = false; };
  }, [ouverte]); // eslint-disable-line react-hooks/exhaustive-deps
  const choisis = [...(Array.isArray(cands) ? cands.filter((c) => coches.has(c.id)) : (range && range.exemples || []).filter((e) => e.source === 'annonce')), ...colles].slice(0, MAX_EXEMPLES);
  const brouillon = React.useMemo(() => rangerStyle(choisis, { marques }), [choisis.map((x) => x.id || x.titre).join('|'), marques]); // eslint-disable-line react-hooks/exhaustive-deps
  const basculer = (id) => setCoches((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else if (choisis.length < MAX_EXEMPLES) n.add(id); return n; });
  const ajouter = () => { if (!s(t) && !s(d)) return; setColles((o) => [...o, { titre: s(t), description: s(d), source: 'saisi' }].slice(0, MAX_EXEMPLES)); setT(''); setD(''); setDit(tr('mst.ajoute')); };
  const valider = () => { const x = rangerStyle(choisis, { marques, valide: true }); if (!x.style) return; M.save(CLE_MON_STYLE, x); try { window.dispatchEvent(new Event(EVT_MON_STYLE + '-fini')); } catch (_) {} setDit(tr('mst.valide')); setTimeout(() => onFermer && onFermer(), 450); };
  const oublier = () => { M.save(CLE_MON_STYLE, { v: 1, exemples: [], style: null, valide: false, at: new Date().toISOString() }); setColles([]); setCoches(new Set()); setVue('choisir'); setDit(tr('mst.oublie')); };
  // « Voici ton style » : SES articles réécrits par la règle, avec SES faits (marque, taille, état lus), jamais un autre.
  // Les faits de CET exemple : ceux que Vinted a lus, complétés par ceux que la règle a trouvés dans SON texte (modèle, couleur).
  const essais = choisis.slice(0, 2).map((e) => { const lu = modeleDe(e, { marques }).faits || {}; const f = { ...Object.fromEntries(Object.entries(lu).filter(([k]) => !k.startsWith('min_'))), ...Object.fromEntries(Object.entries(e.faits || {}).filter(([, x]) => x)) };
    return { e, r: f.marque || f.modele ? ecrireDansSonStyle(f, brouillon.style) : null }; }).filter((x) => x.r);
  const nbOk = choisis.length;
  const pied = vue === 'voici'
    ? <Bouton variante="plein" large indisponible={!brouillon.style} onClick={valider} icone={<Glyphe nom="check" taille={18}/>} attrs={{ 'data-ms-valider': String(nbOk) }}>{tr('mst.cestMonStyle')}</Bouton>
    : <Bouton variante="plein" large indisponible={!nbOk} raison={tr('mst.choisisUn')} onClick={() => setVue('voici')} attrs={{ 'data-ms-voir': String(nbOk) }}>{tr('mst.voir', { n: nbOk })}</Bouton>;
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('mst.titre')} detente="pleine" pied={pied} attrs={{ 'data-ms': vue, 'data-ms-valide': styleValide(range) ? '1' : '0' }}>
      <div className="ms-flux">
        <p className="ms-phrase" role="status" aria-live="polite">{dit || (vue === 'voici' ? tr('mst.phraseVoici') : tr('mst.phrase'))}</p>
        {vue === 'voici' ? (<>
          <Groupe titre={tr('mst.voici')} attrs={{ 'data-ms-voici': brouillon.style ? '1' : '0' }}>
            {brouillon.style ? <div className="ms-forme">
              {brouillon.style.titre ? <p className="ms-forme-l"><small>{tr('mst.formeTitre')}</small><code data-ms-forme="titre">{lisible(brouillon.style.titre)}</code></p> : null}
              {brouillon.style.description ? <p className="ms-forme-l"><small>{tr('mst.formeDesc')}</small><code data-ms-forme="description">{lisible(brouillon.style.description)}</code></p> : null}
            </div> : <p className="ms-vide">{tr('mst.rienAppris')}</p>}
          </Groupe>
          {essais.length ? <Groupe titre={tr('mst.essais')} attrs={{ 'data-ms-essais': String(essais.length) }}>
            {essais.map(({ e, r }, i) => <div key={'essai-' + (e && e.id != null ? e.id : r.titre)} className="ms-essai" data-ms-essai={String(i)}><b>{r.titre}</b><span>{r.description}</span></div>)}
          </Groupe> : null}
          <div className="ms-gestes">
            <button type="button" className="ms-lien" onClick={() => setVue('choisir')} data-ms-modifier=""><Glyphe nom="pencil" taille={16}/><span>{tr('mst.modifier')}</span></button>
            {range && range.exemples && range.exemples.length ? <button type="button" className="ms-lien" onClick={oublier} data-ms-oublier=""><Glyphe nom="restore" taille={16}/><span>{tr('mst.oublier')}</span></button> : null}
          </div>
          <Pourquoi>{tr('mst.pourquoi')}</Pourquoi>
        </>) : (<>
          <Groupe titre={tr('mst.sesAnnonces')} pied={Array.isArray(cands) && cands.length ? tr('mst.coche', { n: coches.size, max: MAX_EXEMPLES }) : ''} attrs={{ 'data-ms-candidats': Array.isArray(cands) ? String(cands.length) : cands === null ? 'pas-su' : 'lecture' }}>
            {cands === undefined ? <p className="ms-vide">{tr('mst.lecture')}</p> : cands === null ? <p className="ms-vide">{tr('mst.pasLu')}</p> : !cands.length ? <p className="ms-vide">{tr('mst.aucune')}</p>
              : cands.map((c) => { const oui = coches.has(c.id); return (
                <button key={c.id} type="button" role="checkbox" aria-checked={oui} className={'ms-cand' + (oui ? ' is-oui' : '')} onClick={() => basculer(c.id)} data-ms-cand={c.id}>
                  <span className="ms-case" aria-hidden="true">{oui ? <Glyphe nom="check" taille={14}/> : null}</span>
                  {c.photo ? <img className="ms-vig" src={c.photo} alt="" loading="lazy"/> : null}
                  <span className="ms-cand-t"><b>{c.titre}</b><small>{c.description.split('\n')[0].slice(0, 90)}</small></span>
                </button>); })}
          </Groupe>
          <Groupe titre={tr('mst.coller')} attrs={{ 'data-ms-colles': String(colles.length) }}>
            <div className="ms-coller">
              <input className="ms-saisie" value={t} onChange={(e) => setT(e.target.value)} placeholder={tr('mst.phTitre')} aria-label={tr('mst.phTitre')} data-ms-saisie="titre"/>
              <textarea className="ms-saisie" rows={4} value={d} onChange={(e) => setD(e.target.value)} placeholder={tr('mst.phDesc')} aria-label={tr('mst.phDesc')} data-ms-saisie="description"/>
              <button type="button" className="ms-ajouter" onClick={ajouter} disabled={!s(t) && !s(d)} data-ms-ajouter=""><Glyphe nom="plus" taille={16}/><span>{tr('mst.ajouter')}</span></button>
              {colles.map((c, i) => <p key={[c.titre, c.description, colles.slice(0, i).filter((x) => x.titre === c.titre && x.description === c.description).length].join('|')} className="ms-colle" data-ms-colle={String(i)}><span>{c.titre || c.description.slice(0, 60)}</span>
                <button type="button" className="ms-retirer" onClick={() => setColles((o) => o.filter((_, k) => k !== i))} aria-label={tr('mst.retirer')} data-ms-colle-retirer={String(i)}><Glyphe nom="close" taille={14}/></button></p>)}
            </div>
          </Groupe>
        </>)}
      </div>
    </Feuille>
  );
}
// La forme apprise, lisible par lui : les cases en mots (« [marque] »), jamais des accolades.
function lisible(t) { return String(t || '').replace(/\{#?(marque|modele|taille|couleur|etat|matiere)\}/g, (m, c) => (m.includes('#') ? '#' : '') + '[' + tr('na.champ.' + c) + ']'); }

// ── DANS « CRÉER UNE NOUVELLE ANNONCE » (étape 2) : le titre et la description écrits comme LUI ────────────────────────────
// Le texte proposé se modifie ; « Garder » le pose (SA saisie : jamais réécrite ensuite) ; « Régénérer » en propose un autre.
// Sans style validé : une ligne « Écrire comme mes annonces » qui ouvre « Mon style ».
export function EcrireCommeMoi({ M, v, poser, marques = [], ia = null, attendre = false }) {
  const [rang, setRang] = React.useState(() => (M && M.load ? M.load(CLE_MON_STYLE, null) : null));
  React.useEffect(() => { const f = () => setTimeout(() => setRang(M && M.load ? M.load(CLE_MON_STYLE, null) : null), 50); window.addEventListener(EVT_MON_STYLE + '-fini', f); return () => window.removeEventListener(EVT_MON_STYLE + '-fini', f); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [prop, setProp] = React.useState(null);            // { titre, description, manque, par }
  const [enCours, setEnCours] = React.useState(false);
  const [variante, setVariante] = React.useState(0);
  const [garde, setGarde] = React.useState(false);
  const valide = !!styleValide(rang);
  const cle = ['marque', 'modele', 'taille', 'couleur', 'etat', 'matiere', 'defauts'].map((k) => String((v && v[k]) || '')).join('|');
  const generer = async (n) => {
    setEnCours(true); setGarde(false);
    try { const { ecrireCommeLui } = await import('./ecrire.js'); const r = await ecrireCommeLui({ v, rangement: rang, marques, variante: n, ia }); setProp(r ? { ...r } : null); }
    catch (_) { setProp(null); } finally { setEnCours(false); }
  };
  // Écrit quand SES faits changent (jamais quand il pose le texte : titre et description ne sont pas des faits), et pas pendant
  // que VRM lit ses photos (`attendre`) : la proposition suivrait chaque champ en train de s'écrire.
  const dernier = React.useRef('');
  React.useEffect(() => { if (!valide || attendre || !(v.marque || v.modele) || dernier.current === cle) return; dernier.current = cle; generer(variante); }, [valide, cle, attendre]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!valide) return (
    <button type="button" className="ms-entree" onClick={ouvrirMonStyle} data-ms-entree="apprendre"><Glyphe nom="spark" taille={16}/><span className="ms-entree-t">{tr('mst.entree')}</span><Glyphe nom="chevron" taille={14}/></button>);
  if (!(v.marque || v.modele)) return <p className="ms-entree is-note" data-ms-entree="attend"><Glyphe nom="spark" taille={16}/><span className="ms-entree-t">{tr('mst.attendMarque')}</span></p>;
  const regenerer = () => { const n = variante + 1; setVariante(n); generer(n); return ''; };
  const garder = () => { if (!prop) return ''; if (prop.titre) poser('titre', prop.titre); if (prop.description) poser('description', prop.description); setGarde(true); return ''; };
  return (
    <div className="na-carte ms-carte" data-ms-carte={enCours ? 'encours' : prop ? prop.par : 'rien'} data-ms-garde={garde ? '1' : '0'}>
      <p className="ms-carte-tete"><Glyphe nom="spark" taille={14}/><span className="ms-carte-tete-t">{tr('mst.commeToi')}</span>
        <button type="button" className="ms-lien" onClick={ouvrirMonStyle} data-ms-ouvrir=""><span>{tr('mst.titre')}</span></button></p>
      {prop ? <>
        <input className="na-saisie" value={prop.titre} onChange={(e) => setProp({ ...prop, titre: e.target.value })} aria-label={tr('na.champ.titre')} data-ms-prop="titre"/>
        <textarea className="na-saisie na-saisie-long" rows={6} value={prop.description} onChange={(e) => setProp({ ...prop, description: e.target.value })} aria-label={tr('na.champ.description')} data-ms-prop="description"/>
        {prop.manque && prop.manque.length ? <p className="ms-manque" role="status" data-ms-manque={prop.manque.join(',')}><Glyphe nom="info" taille={14}/><span>{tr('mst.manque', { champs: prop.manque.map((c) => tr('na.champ.' + c)).join(', ') })}</span></p> : null}
      </> : <p className="ms-vide">{enCours ? tr('mst.ecrit') : tr('mst.rien')}</p>}
      <div className="ms-carte-gestes">
        <button type="button" className="ms-geste" onClick={regenerer} disabled={enCours} data-ms-regenerer=""><Glyphe nom="sync" taille={16}/><span>{tr('mst.regenerer')}</span></button>
        <button type="button" className="ms-geste is-garder" onClick={garder} disabled={enCours || !prop} data-ms-garder=""><Glyphe nom="check" taille={16}/><span>{garde ? tr('mst.garde') : tr('mst.garder')}</span></button>
      </div>
    </div>
  );
}
