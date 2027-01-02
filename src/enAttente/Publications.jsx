// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PUBLICATIONS EN ATTENTE » — LA LISTE (27 déc. 2026, lot publications)
//  Julien : « ça attend que ça soit connecté sur le compte […] et je veux voir en liste d'attente ce que j'ai. Et après je peux
//  modifier sur quel compte publier. Tout doit être manipulable. »
//  La file de l'extension (`vrm_aussi_file`) rangée PAR COMPTE, dans l'ordre où elle partira ; chaque article dit ce qu'il attend, en
//  quelques mots (règle : src/enAttente/publications.js, la même que le panneau de l'extension). « ⋯ » : son compte, son heure, son
//  prix, sa place, pause, publier, retirer ; « Sélectionner » : les mêmes gestes pour plusieurs. Dessous, « À mettre en attente » :
//  ses articles préparés qui ne sont dans aucune file.
//  Rien ne part d'ici : l'app écrit SON geste (comparer-et-échanger), l'extension publie quand CE compte est ouvert.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { phraseRefusFile } from '../filigranePhrase.js';   // (1er janv. 2027) un envoi arrêté par le filigrane se dit
import { Feuille, Glyphe, Bouton, CompteV4 } from '../natif/index.js';
import { tr, localeCourante, langueCourante } from '../i18n/index.js';
import { useFileAussi, gesteFileAussi, mettreEnFileAussi } from './fileAussiApp.js';
import { pbListe, pbGestesDe, pbPeutBouger, pbNombre } from './publications.js';
import { faCompte } from './fileAussi.js';
import { poserNbPublications } from './publicationsEntree.jsx';
import { lireVignettesStudio } from './vignettes.js';
import { articlesEnPreparation, portesDe } from '../atelier/enPreparation.js';
import { prEtat, prNPhotos } from '../publier/pretRobot.js';
import { useCategoriesVinted } from '../publier/categoriesVinted.js';
import { gardeCentimes, gardePlancher, gardePrixRegle } from '../gardePrix.js';
import { lireReglagesPublier, changerReglagePublier, CLE_PUBLIER_REGLAGES } from '../publier/reglagesPublier.js';
import { agirMaintenant } from '../agir/porte.js';
import { ouvrirAtelierVente } from '../atelier/ouvrir.js';
import { ouvrirPreparerPhotos } from './preparer.js';
import { mouvementReduit } from '../natif/outils.js';
import './publications.css';

const NOM_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay' };
const FORTS = ['compte', 'completer', 'complete', 'plage', 'accord', 'arret', 'pas-su', 'ecart', 'brouillon'];
const CHAMPS = ['photos', 'titre', 'description', 'categorie', 'marque', 'taille', 'etat', 'couleurs', 'colis', 'prix'];
const eur = (n) => (Number(n) > 0 ? new Intl.NumberFormat(localeCourante(), { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2 }).format(Number(n)) : '');
const deux = (x) => String(x).padStart(2, '0');
const champHeure = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}T${deux(d.getHours())}:${deux(d.getMinutes())}`; };
const heureDite = (ms) => { const d = new Date(ms), h = d.toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? tr('pubf.e.heure', { h }) : tr('pubf.e.jour', { h: d.toLocaleDateString(localeCourante(), { weekday: 'short', day: 'numeric' }) + ' · ' + h }); };
const champDit = (k) => tr('pubf.champ.' + (CHAMPS.includes(k) ? k : 'autre'));
// L'état d'un article, en quelques mots. La raison d'un refus est écrite par l'extension en français : ailleurs, la phrase courte seule.
export function etatDit(x, nom) {
  const e = x.etat || {}, site = NOM_SITE[x.job ? x.job.site : 'vinted'] || '';
  if (e.code === 'attend') return nom ? tr('pubf.e.attend', { c: nom }) : tr('pubf.e.attendSite', { s: site });
  if (e.code === 'heure') return heureDite(e.a);
  if (e.code === 'completer') return tr('pubf.e.completer', { l: champDit(e.champ) });
  if (e.code === 'arret') return tr('pubf.e.arret') + (langueCourante() === 'fr' && e.raison ? ' : ' + e.raison : '');
  if (e.code === 'pas-su') return tr('pubf.e.pasSu', { s: site });
  return tr('pubf.e.' + e.code);
}
const KO = { 'trop-tard': 'pubf.tropTard', compte: 'pubf.e.compte', heure: 'pubf.heureKo', 'file-pleine': 'pubf.pleine' };

function Gestes({ lignes, comptes, occupe, onGeste, onPrix, onModifier, bouger }) {
  const l = lignes, un = l.length === 1 ? l[0] : null;
  const peut = (g) => l.length > 0 && l.every((x) => x.gestes.includes(g));
  const memes = l.length && l.every((x) => faCompte(x.compte) === faCompte(l[0].compte)) ? faCompte(l[0].compte) : '';
  const vinted = l.every((x) => x.site === 'vinted');
  const [h, setH] = React.useState(() => champHeure(un && un.job && un.job.prog && un.job.prog.a > Date.now() ? un.job.prog.a : Date.now() + 3600000));
  const [prix, setPrix] = React.useState(un && un.prix ? String(un.prix).replace('.', ',') : '');
  const ref = React.useRef(null);
  React.useEffect(() => { try { ref.current.scrollIntoView({ block: 'nearest', behavior: mouvementReduit() ? 'auto' : 'smooth' }); } catch (_) {} }, []);   // les gestes d'une rangée du bas ne s'ouvrent pas hors de l'écran
  const b = (g, icone, t, f, off = false) => <button key={g} type="button" className="pubf-b" disabled={!!occupe || off} onClick={f} data-pub-geste={g}>{icone ? <Glyphe nom={icone} taille={16}/> : null}<span>{t}</span></button>;
  return (
    <div className="pubf-pan" ref={ref} data-pub-pan={l.map((x) => x.cle).join(' ')}>
      {vinted && peut('compte') ? <label className="pubf-champ"><span>{tr('pubf.compte')}</span>
        <select value={memes} disabled={!!occupe || !comptes} onChange={(e) => e.target.value && onGeste('compte', { compte: e.target.value })} data-pub-compte="">
          {comptes && comptes.some((c) => c.uid === memes) ? null : <option value={memes}>{tr(comptes ? 'pubf.choisir' : 'pubf.comptesPasLus')}</option>}
          {(comptes || []).map((c) => <option key={c.uid} value={c.uid}>{c.nom}</option>)}
        </select></label> : null}
      {peut('heure') ? <div className="pubf-champ is-heure"><span>{tr('pubf.heure')}</span><div className="pubf-duo">
        <input type="datetime-local" value={h} onChange={(e) => setH(e.target.value)} aria-label={tr('pubf.heure')} data-pub-heure=""/>
        {b('heure', '', tr('pubf.valider'), () => onGeste('heure', { a: new Date(h).getTime() }))}</div></div> : null}
      {un && onPrix ? <div className="pubf-champ"><span>{tr('pubf.prix')}</span><div className="pubf-duo">
        <input type="text" inputMode="decimal" value={prix} onChange={(e) => setPrix(e.target.value)} aria-label={tr('pubf.prix')} data-pub-prix=""/>
        {b('prix', '', tr('pubf.valider'), () => onPrix(un, prix))}</div></div> : null}
      <div className="pubf-boutons">
        {peut('maintenant') ? b('maintenant', 'send', tr('pubf.maintenant'), () => onGeste('maintenant')) : null}
        {l.some((x) => x.gestes.includes('ouverture')) && peut('heure') ? b('ouverture', 'clock', tr('pubf.ouverture'), () => onGeste('ouverture')) : null}
        {peut('pause') ? b('pause', '', tr('pubf.pause'), () => onGeste('pause')) : peut('reprendre') ? b('reprendre', 'play', tr('pubf.reprendre'), () => onGeste('reprendre')) : null}
        {bouger && (bouger.monter || bouger.descendre) ? <>{b('monter', '', '↑ ' + tr('pubf.monter'), () => onGeste('monter'), !bouger.monter)}{b('descendre', '', '↓ ' + tr('pubf.descendre'), () => onGeste('descendre'), !bouger.descendre)}</> : null}
        {un && un.fiche ? b('modifier', 'pencil', tr('pubf.modifier'), () => onModifier(un)) : null}
        {peut('retirer') ? b('retirer', 'close', tr('pubf.retirer'), () => onGeste('retirer')) : null}
      </div>
    </div>);
}

export default function Publications({ M, ouverte, onFermer }) {
  const FA = useFileAussi(M);
  const [, maj] = React.useReducer((x) => x + 1, 0);
  const [comptes, setComptes] = React.useState(undefined);   // undefined en cours · null pas su
  const [vig, setVig] = React.useState({});
  const [pan, setPan] = React.useState('');
  const [sel, setSel] = React.useState(null);
  const [dit, setDit] = React.useState('');
  const [occupe, setOccupe] = React.useState(false);
  const [confirmeC, setConfirmeC] = React.useState(null);
  const [t, setT] = React.useState(() => Date.now());
  React.useEffect(() => { const i = setInterval(() => { setT(Date.now()); FA.relire(); }, 30000); return () => clearInterval(i); }, [FA.relire]);
  React.useEffect(() => { let vivant = true; import('./sites.js').then((m) => m.lireComptesVintedEA(M)).then((l) => { if (vivant) setComptes(Array.isArray(l) ? l.map((c) => ({ uid: String(c.uid), nom: ((M.load('vinted_account_labels', {}) || {})[c.uid]) || c.nom })) : null); }, () => { if (vivant) setComptes(null); }); return () => { vivant = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const fiches = { ...(M.load('vrm_partout_fiches', {}) || {}), ...(M.load('vrm_fiches_neuves', {}) || {}) };
  const jobs = FA.taches || {};
  const enVie = (f) => (f && !f.retireeAt ? f : null);
  const CV = useCategoriesVinted(Object.values(jobs).map((j) => (enVie(fiches[j.brouillon]) || {}).categorie).filter(Boolean));
  const jugee = (f) => (f ? prEtat(f, prNPhotos(f), CV.grilleDe(f.categorie) || null).premier || '' : null);
  const ouvertDe = (site, compte) => { if (!compte) return null; let v = null; try { v = agirMaintenant(site, faCompte(compte), 'publierfile', ''); } catch (_) { v = null; } return !v || v.raison === 'lecture' ? null : v.ok === true; };   // « pas su » ne vaut ni ouvert ni fermé
  const nomDe = (site, c) => (!c ? '' : site === 'vinted' ? ((comptes || []).find((x) => x.uid === String(c)) || {}).nom || 'n° ' + c : (typeof M.nomCompteSite === 'function' && M.nomCompteSite(site, faCompte(c))) || '');
  const lignes = pbListe(jobs, { maintenant: t, ouvert: (j) => ouvertDe(j.site, j.compte), manqueDe: (j) => jugee(enVie(fiches[j.brouillon])) })
    .map((x) => { const f = enVie(fiches[x.job.brouillon]); return { ...x, site: x.job.site, compte: String(x.job.compte || ''), fiche: f, titre: (f && f.titre) || '', prix: f && Number(f.prix) > 0 ? Number(f.prix) : null, numero: x.job.numero, gestes: pbGestesDe(x.job), nom: nomDe(x.job.site, x.job.compte) }; });
  const dansFile = new Set(Object.values(jobs).filter((j) => j.etat !== 'annule').map((j) => String(j.brouillon)));
  const cle = M.cleNum;
  // Ses articles préparés qui ne sont dans aucune file : à mettre en attente sur un compte.
  const libres = FA.taches ? articlesEnPreparation(M.load('vrm_fiches_neuves', {}) || {}, { portes: portesDe(M.load, cle), cle }).filter((x) => !dansFile.has(String(x.fiche.id)))
    .map((x) => { const m = jugee(x.fiche); return { cle: 'f:' + x.fiche.id, neuf: true, site: 'vinted', compte: String(x.fiche.compte || ''), fiche: x.fiche, titre: x.fiche.titre || '', prix: Number(x.fiche.prix) > 0 ? Number(x.fiche.prix) : null, numero: x.fiche.numero, etat: m ? { code: 'completer', champ: m } : { code: 'prete' }, gestes: ['compte'], nom: nomDe('vinted', x.fiche.compte) }; }) : [];
  React.useEffect(() => { if (FA.taches) poserNbPublications(pbNombre(FA.taches)); }, [FA.taches]);
  const nums = [...lignes, ...libres].map((x) => x.numero).join(',');
  React.useEffect(() => { if (!nums) return undefined; let vivant = true; lireVignettesStudio(M.STUDIO_BASE, M.cleNum, nums.split(',')).then((v) => { if (vivant && v) setVig((o) => ({ ...o, ...v })); }, () => {}); return () => { vivant = false; }; }, [nums]); // eslint-disable-line react-hooks/exhaustive-deps

  const tout = [...lignes, ...libres];
  const choisies = sel ? tout.filter((x) => sel.has(x.cle)) : [];
  const finir = (r, n) => { setDit(r && r.raison === 'filigrane' ? phraseRefusFile(r, '') : r && r.ok ? (r.refuses ? tr('pubf.faitN', { n: r.n, r: r.refuses }) : tr('pubf.fait', { n: r.n || n })) : tr(KO[r && r.raison] || 'pubf.rate')); if (r && r.ok) { setSel(null); } };
  const geste = async (l, quoi, p = {}) => {
    if (occupe || !l.length) return;
    if (quoi === 'heure' && !(Number(p.a) > Date.now() + 60000 && Number(p.a) < Date.now() + 7 * 86400000)) { setDit(tr('pubf.heureKo')); return; }
    setOccupe(true); setDit('');
    try {
      const neufs = l.filter((x) => x.neuf), vieux = l.filter((x) => !x.neuf);
      let r = { ok: true, n: 0, refuses: 0 };
      if (neufs.length) {   // mis en attente : la file, sur le compte choisi — jamais celui de l'onglet
        const w = await mettreEnFileAussi(M, neufs.map((x) => ({ site: 'vinted', brouillon: String(x.fiche.id), numero: String(x.numero), compte: p.compte, attendre: true })));
        if (!w || !w.ok) { finir(w, 0); return; }
        for (const x of neufs) M.modifierArticleEnAttente(x.fiche.id, { compte: p.compte, site: 'vinted', atelierPub: { ...(x.fiche.atelierPub || {}), sites: { vinted: { compte: p.compte } }, avant: {}, lance: true, at: new Date().toISOString() } });
        r.n = neufs.length;
      }
      if (vieux.length) {
        // Plusieurs départs : jamais tout d'un coup, 1 à 2 min au hasard entre deux.
        const ecarts = vieux.map((_, i) => (i ? 60000 + Math.floor(Math.random() * 60000) : 0)); let a = Number(p.a); const heures = ecarts.map((e) => (a += e));
        const w = await gesteFileAussi(M, quoi, vieux.map((x) => x.cle), { ...p, ecarts, heures });
        if (!w || !w.ok) { finir(w, 0); return; }
        if (quoi === 'compte') for (const x of vieux) if (x.fiche && !String(x.fiche.id).startsWith('vp')) M.modifierArticleEnAttente(x.fiche.id, { compte: p.compte, ...(x.fiche.atelierPub ? { atelierPub: { ...x.fiche.atelierPub, sites: { ...(x.fiche.atelierPub.sites || {}), [x.site]: { compte: p.compte } } } } : {}) });
        r = { ok: true, n: r.n + (w.n || 0), refuses: w.refuses || 0 };
      }
      finir(r, l.length); if (quoi !== 'monter' && quoi !== 'descendre') setPan('');
    } finally { setOccupe(false); FA.relire(); maj(); }
  };
  // Le prix : la même garde que « Publier » (prix mini, règle générale) ; sous le plancher ⇒ SA confirmation du chiffre.
  const poserPrix = (x, texte) => {
    const c = gardeCentimes(String(texte).trim().replace(',', '.')); if (!Number.isInteger(c) || c <= 0) { setDit(tr('pubf.prixIllisible')); return; }
    const achat = gardeCentimes((M.load('vinted_buyprice_by_num', {}) || {})[cle(x.numero)]);
    const g = gardePrixRegle({ prixC: c, plancher: gardePlancher(gardeCentimes(x.fiche.min), achat), mode: 'main', confirmeC });
    if (!g.ok) { if (g.aConfirmer) { setConfirmeC(c); setDit(tr('pubf.prixSous', { p: eur(c / 100) })); } else setDit(tr('pubf.prixIllisible')); return; }
    M.modifierArticleEnAttente(x.fiche.id, { prix: c / 100, prixSousPlancherOk: g.confirme ? c : null }); setConfirmeC(null); setPan(''); setDit(tr('pubf.prixPose', { p: eur(c / 100) })); maj();
  };
  const modifier = (x) => { const champ = x.etat.code === 'completer' ? x.etat.champ : ''; onFermer(); setTimeout(() => ouvrirAtelierVente({ ficheId: String(x.fiche.id), vue: champ === 'prix' ? 'ou-vendre' : 'publier', champ }), 280); };
  const R = lireReglagesPublier(M.load(CLE_PUBLIER_REGLAGES, null));
  const poserOuverture = (v) => { M.save(CLE_PUBLIER_REGLAGES, changerReglagePublier(M.load(CLE_PUBLIER_REGLAGES, null), 'ouverture', v)); maj(); };

  const rangee = (x) => {
    const deplie = !sel && pan === x.cle, titre = x.titre || tr('pubf.sansTitre', { n: x.numero }), fini = x.rangee === 'finie', f = x.fiche;
    const corps = <>
      <span className="pubf-ph">{vig[cle(x.numero)] || (f && Array.isArray(f.photosOrigine) && f.photosOrigine[0]) ? <img src={vig[cle(x.numero)] || f.photosOrigine[0]} alt="" loading="lazy" referrerPolicy="no-referrer"/> : <Glyphe nom="box" taille={20}/>}</span>
      <span className="pubf-txt"><b>{titre}</b><small className={FORTS.includes(x.etat.code) || (x.neuf && x.etat.code === 'completer') ? 'is-fort' : ''} data-pub-etat={x.etat.code}>{etatDit(x, x.nom)}</small></span>
      {x.prix ? <span className="pubf-prix">{eur(x.prix)}</span> : null}</>;
    return (
      <li key={x.cle} className={'pubf-l' + (fini ? ' is-fini' : '')} data-pub-l={x.cle} data-pub-compte-l={x.compte}>
        {sel && x.gestes.length ? <label className="pubf-r"><input type="checkbox" className="pubf-case" checked={sel.has(x.cle)} onChange={() => setSel((o) => { const n = new Set(o); if (n.has(x.cle)) n.delete(x.cle); else n.add(x.cle); return n; })} aria-label={titre} data-pub-coche={x.cle}/>{corps}</label>
          : x.gestes.length ? <button type="button" className="pubf-r" aria-expanded={deplie} onClick={() => { setDit(''); setConfirmeC(null); setPan(deplie ? '' : x.cle); }} data-pub-ouvrir-l={x.cle}>{corps}<span className="pubf-plus" aria-hidden="true">⋯</span></button>
            : x.job && /^https:\/\//.test(String(x.job.lien || '')) ? <a className="pubf-r" href={x.job.lien} target="_blank" rel="noopener noreferrer" data-pub-lien={x.cle}>{corps}<span className="pubf-plus" aria-hidden="true">›</span></a>
              : <div className="pubf-r">{corps}<span className="pubf-plus"/></div>}
        {deplie ? <Gestes key={x.cle + ':' + (x.job ? x.job.maj : '')} lignes={[x]} comptes={comptes} occupe={occupe} onGeste={(q, p) => geste([x], q, p)} onPrix={f ? poserPrix : null} onModifier={modifier} bouger={x.neuf ? null : pbPeutBouger(jobs, x.cle)}/> : null}
      </li>);
  };
  // Un cadre par compte (le compte ouvert d'abord : l'ordre de `pbListe`), puis ce qui vient d'être publié.
  const groupes = [];
  for (const x of lignes.filter((y) => y.rangee !== 'finie')) { const k = x.site + ':' + faCompte(x.compte); let g = groupes.find((y) => y.k === k); if (!g) groupes.push(g = { k, site: x.site, compte: faCompte(x.compte), nom: x.nom, ouvert: ouvertDe(x.site, x.compte), l: [] }); g.l.push(x); }
  const finies = lignes.filter((x) => x.rangee === 'finie');
  const n = pbNombre(jobs), rien = FA.taches && !lignes.length && !libres.length;
  const pied = sel ? (choisies.length ? null : <p className="pubf-aide">{tr('pubf.coche')}</p>) : rien ? <Bouton variante="plein" large onClick={() => { onFermer(); setTimeout(() => ouvrirPreparerPhotos(), 280); }} attrs={{ 'data-pub-creer': '' }}>{tr('pubf.creer')}</Bouton> : null;
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('pubf.titre')} detente="pleine" pied={pied} attrs={{ 'data-pub-feuille': FA.taches === undefined ? 'lecture' : FA.taches === null ? 'pas-su' : String(n) }}>
      <div className="pubf">
        {FA.taches === undefined ? <p className="pubf-aide" role="status">{tr('pubf.lecture')}</p> : null}
        {FA.taches === null ? <div className="pubf-vide" role="status"><b>{tr('pubf.pasLue')}</b><button type="button" className="pubf-b" onClick={FA.relire}>{tr('pubf.reessayer')}</button></div> : null}
        {rien ? <div className="pubf-vide" data-pub-vide=""><Glyphe nom="send" taille={28}/><b>{tr('pubf.vide')}</b><p>{tr('pubf.videSous')}</p></div> : null}
        {FA.taches && !rien ? <>
          <section className="pubf-cadre pubf-reglage"><b>{tr('pubf.regle')}</b>
            <div className="pubf-choix" role="radiogroup" aria-label={tr('pubf.regle')} data-pub-ouverture={R.ouverture}>{['proposer', 'seule'].map((v) => <button key={v} type="button" role="radio" aria-checked={R.ouverture === v} onClick={() => poserOuverture(v)} data-pub-regle={v}>{tr('pubf.regle.' + v)}</button>)}</div></section>
          {tout.filter((x) => x.gestes.length).length > 1 ? <div className="pubf-tete"><span>{sel ? tr('pubf.nSel', { n: sel.size }) : ''}</span>
            {sel ? <button type="button" className="pubf-b" onClick={() => { const l = tout.filter((x) => x.gestes.length).map((x) => x.cle); setSel(sel.size === l.length ? new Set() : new Set(l)); }} data-pub-tout="">{tr('pubf.tout')}</button> : null}
            <button type="button" className="pubf-b" aria-pressed={!!sel} onClick={() => { setSel(sel ? null : new Set()); setPan(''); }} data-pub-select="">{tr(sel ? 'pubf.termine' : 'pubf.select')}</button></div> : null}
          {dit ? <p className="pubf-dit" role="status" data-pub-dit="">{dit}</p> : null}
          {sel && choisies.length ? <section className="pubf-cadre" data-pub-lot={String(choisies.length)}><Gestes key={[...sel].join()} lignes={choisies} comptes={comptes} occupe={occupe} onGeste={(q, p) => geste(choisies, q, p)} onPrix={null} onModifier={modifier} bouger={null}/></section> : null}
          {groupes.map((g) => <section key={g.k} className="pubf-cadre" data-pub-groupe={g.k}>
            <header className="pubf-qui">{g.compte ? <CompteV4 compte={{ uid: g.compte, login: g.nom || NOM_SITE[g.site], site: g.site }} taille={28}/> : <b>{g.site === 'vinted' ? tr('pubf.sansCompte') : NOM_SITE[g.site]}</b>}
              {g.compte ? <span className={'pubf-ouvert' + (g.ouvert ? ' is-ouvert' : '')} data-pub-ouvert={g.ouvert === true ? '1' : g.ouvert === false ? '0' : ''}>{g.ouvert === null ? '' : tr(g.ouvert ? 'pubf.ouvert' : 'pubf.ferme')}</span> : null}</header>
            <ul>{g.l.map(rangee)}</ul></section>)}
          {libres.length ? <section className="pubf-cadre" data-pub-libres={String(libres.length)}><header className="pubf-qui"><b>{tr('pubf.libres')}</b></header><ul>{libres.map(rangee)}</ul></section> : null}
          {finies.length ? <section className="pubf-cadre" data-pub-finies={String(finies.length)}><header className="pubf-qui"><b>{tr('pubf.recentes')}</b></header><ul>{finies.map(rangee)}</ul></section> : null}
        </> : null}
      </div>
    </Feuille>);
}
