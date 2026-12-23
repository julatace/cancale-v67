// ════════════════════════════════════════════════════════════════════════════
// eBAY · ANALYSE (9 déc., lot ebay-analyse) — trois blocs de l'espace eBay, en LECTURE par l'API
// officielle de SON compte (route `/api/ebay`, actions `entonnoir`, `niveauvendeur`, `aspectsannonces`) :
//   · PourquoiNeVendPas  — l'entonnoir sur 30 jours et LE geste utile de chaque annonce (jamais un prix) ;
//   · NiveauVendeur      — le niveau d'eBay, chaque critère sourcé et daté, ce qu'il faut pour monter ;
//   · AnnoncePlusVisible — les caractéristiques que la catégorie demande ; le CERTAIN de la fiche VRM part
//                          sur SON toucher (« Compléter N annonces », confirmé, une annonce après l'autre,
//                          arrêt sur un résultat incertain), le reste est proposé un par un.
//   · AnalyseEbay        — les trois ensemble ; un droit eBay manquant se dit UNE fois (« Reconnecte eBay »).
// Trois états partout : en cours (squelette) · pas su (« — » + raison) · valeur. Règles : src/ebay/analyse.js.
// La fiche d'une annonce = celle de SON N° (SKU `VRM-{n°}`, `numDe`), donnée par `ficheDe(num)` —
// jamais par le titre (§5) ; deux fiches sous un N° ⇒ `null` (rien de certain).
// ════════════════════════════════════════════════════════════════════════════
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { tr, nombre, date as dateTr, heure as heureTr } from '../i18n/index.js';
import { appelerEbay } from '../ebayRequetes.js';
import { Feuille } from '../ui/Feuille.jsx';
import { Pourquoi } from '../natif/Actions.jsx';
import { classerEntonnoir, totauxEntonnoir, pourMonter, remplissage, serieCertaine, NIVEAUX_VENDEUR } from './analyse.js';
import './espace-ebay.css';

const avecCompte = (p, compte) => ({ ...p, ...(compte && compte !== 'principal' ? { compte } : {}) });
const ecrire = (action, payload, compte, headers) => appelerEbay(action, avecCompte(payload, compte), headers, { write: true });
const pct = (x) => (x == null ? '—' : nombre(x * 100, { maximumFractionDigits: x < 0.1 ? 1 : 0 }) + ' %');
const nb = (x) => (x == null ? '—' : nombre(x));
const jourCourt = (iso) => (iso ? dateTr(iso, { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const RAISONS = ['scope', 'injoignable', 'illisible', 'pas-lu', 'not-connected', 'reconnecter'];
const raisonDe = (x) => { const r = (x && ((x.ko && x.ko.raison) || x.reason || x.raison)) || 'pas-su'; return RAISONS.includes(r) ? r : 'pas-su'; };

// Une lecture (gardée 3 minutes par compte et par action : changer de section ne relit pas eBay).
const CACHE = new Map();
function useLecture(action, compte, headers, payload = null, inactif = false) {
  const cle = action + ':' + (compte || 'principal') + ':' + JSON.stringify(payload || {});
  const [etat, setEtat] = useState(() => { const c = CACHE.get(cle); return c && Date.now() - c.at < 180000 ? c : { data: undefined, at: 0 }; });
  const lire = useCallback(async (force) => {
    const c = CACHE.get(cle);
    if (!force && c && Date.now() - c.at < 180000) { setEtat(c); return; }
    setEtat((e) => ({ ...e, lecture: true }));
    let data;
    try { data = await appelerEbay(action, avecCompte(payload || {}, compte), headers); }
    catch (e) { data = { ok: false, reason: e.reason || 'pas-su', error: e.message }; }
    const n = { data, at: Date.now() };
    if (data && data.ok !== false) CACHE.set(cle, n);
    setEtat(n);
  }, [cle, action, compte, headers]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!inactif) lire(false); }, [lire, inactif]);
  return [etat.data, () => lire(true), etat.at, !!etat.lecture];
}

const Chevron = () => <svg className="ebt-chevron" width="8" height="13" viewBox="0 0 8 13" aria-hidden="true"><path d="m1.5 1.5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
// `ligneGeste` : le geste sous le nom (à 390 px, une valeur à droite coupait le titre en « N°12 · N… »).
function Rangee({ nom, detail, valeur, geste, gris, photo, onClick, href, libre, ligneGeste, attrs = {} }) {
  const corps = <>
    {photo !== undefined ? (photo ? <img className="ebt-photo" src={photo} alt="" loading="lazy" decoding="async" width={44} height={44}/> : <span className="ebt-photo" aria-hidden="true"/>) : null}
    <span className="ebt-textes"><span className="ebt-nom">{nom}</span>{ligneGeste ? <span className="ebt-detail eban-geste eban-geste-ligne">{ligneGeste}</span> : null}{detail ? <span className={'ebt-detail' + (libre ? ' is-libre' : '')}>{detail}</span> : null}</span>
    {valeur != null && valeur !== '' ? <span className={'ebt-valeur' + (gris ? ' is-gris' : '') + (geste ? ' eban-geste' : '')}>{valeur}</span> : null}
    {(onClick || href) ? <Chevron/> : null}
  </>;
  const cls = 'ebt-rangee' + (photo !== undefined ? ' a-photo' : '');
  if (href) return <a className={cls} href={href} target="_blank" rel="noopener noreferrer" {...attrs}>{corps}</a>;
  if (onClick) return <button type="button" className={cls} onClick={onClick} {...attrs}>{corps}</button>;
  return <div className={cls} {...attrs}>{corps}</div>;
}
function Groupe({ titre, n, children, pied, attrs = {} }) {
  return (
    <section className="ebt-groupe ebt-large" {...attrs}>
      <h3 className="ebt-titre"><span>{titre}</span>{n != null ? <span className="ebt-titre-n">· {nombre(n)}</span> : null}</h3>
      <div className="ebt-carte">{children}</div>
      {pied ? <div className="ebt-pied">{pied}</div> : null}
    </section>
  );
}
const Squelette = ({ n = 3 }) => <div aria-busy="true" style={{ padding: '8px 0' }}>{Array.from({ length: n }, (_, i) => <div key={'s' + i} className="ebt-squelette"/>)}</div>;
// Pas su : « — » et la raison ; le geste « Reconnecte eBay » n'est montré qu'UNE fois (par AnalyseEbay).
function PasSu({ x, onReconnecter, onReessayer, sansReco }) {
  const r = raisonDe(x);
  return (
    <div className="ebt-panne" data-eban-pas-su={r}>
      <span className="ebt-panne-texte"><b className="eban-tiret">—</b> {tr('eban.pasSu.' + r)}</span>
      {r === 'scope' || r === 'reconnecter' || r === 'not-connected'
        ? (!sansReco && onReconnecter ? <button type="button" className="ebt-lien" onClick={onReconnecter} data-eban-reconnecter="">{tr('eban.reconnecter')}</button> : null)
        : onReessayer ? <button type="button" className="ebt-lien" onClick={onReessayer}>{tr('eban.reessayer')}</button> : null}
    </div>
  );
}
const Source = ({ texte, at, lecture, onRelire }) => <div className="ebt-pied" data-eban-source={at || ''}>{texte}{at ? ' · ' + tr('eban.luA', { h: heureTr(at) }) : ''}{onRelire ? <> · <button type="button" className="ebt-lien" disabled={lecture} onClick={onRelire}>{tr(lecture ? 'eban.lecture' : 'eban.actualiser')}</button></> : null}</div>;

// ══ 1. POURQUOI ÇA NE VEND PAS ════════════════════════════════════════════════
const GESTES_VISIBLES = ['aspects', 'titre', 'photo', 'prix'];
function Entonnoir({ t }) {
  const etapes = [
    { cle: 'affichages', n: t.affichages, l: tr('eban.ent.affichees') },
    { cle: 'clics', n: t.clics, l: tr('eban.ent.cliquees'), taux: t.clic, lt: tr('eban.ent.tauxClic') },
    { cle: 'vues', n: t.vues, l: tr('eban.ent.vues') },
    { cle: 'ventes', n: t.ventes, l: tr('eban.ent.vendues'), taux: t.achat, lt: tr('eban.ent.tauxAchat') },
  ];
  const max = Math.max(1, t.affichages || 0);
  const largeur = (n) => (n > 0 ? Math.max(6, Math.round((Math.log10(n + 1) / Math.log10(max + 1)) * 100)) : 2);
  return (
    <ol className="eban-entonnoir" data-eban-entonnoir="" aria-label={tr('eban.ent.aria')}>
      {etapes.map((e) => (
        <li key={e.cle} className="eban-etape" data-eban-etape={e.cle} data-n={e.n ?? 'pas-su'}>
          <span className="eban-etape-n">{nb(e.n)}</span>
          <span className="eban-etape-l">{e.l}{e.taux !== undefined ? <span className="eban-etape-taux" data-eban-taux={e.taux ?? 'pas-su'}> · {pct(e.taux)} {e.lt}</span> : null}</span>
          <span className="eban-barre" aria-hidden="true"><i style={{ width: largeur(e.n || 0) + '%' }}/></span>
        </li>
      ))}
    </ol>
  );
}
export function PourquoiNeVendPas({ compte, headers, domaine = 'www.ebay.fr', numDe, manquantsDe, onAspects, onReconnecter, sansReco, maintenant = Date.now(), donnees }) {
  const [lu, relireLu, atLu, lectureLu] = useLecture('entonnoir', compte, headers, null, donnees !== undefined);
  const d = donnees !== undefined ? donnees.data : lu;
  const relire = donnees !== undefined ? donnees.relire : relireLu, at = donnees !== undefined ? donnees.at : atLu, lecture = donnees !== undefined ? donnees.lecture : lectureLu;
  const [tout, setTout] = useState(false);
  const c = useMemo(() => (d && d.ok !== false ? classerEntonnoir(d.annonces, { manquantsDe: manquantsDe || (() => null), maintenant }) : null), [d, manquantsDe, maintenant]);
  const t = c ? totauxEntonnoir(c.annonces) : null;
  const aAgir = c ? c.annonces.filter((a) => GESTES_VISIBLES.includes(a.geste.cle)) : [];
  const vus = tout ? aAgir : aAgir.slice(0, 40);
  const lien = (id) => `https://${domaine}/itm/${id}`;
  const gesteDe = (a) => {
    const g = a.geste;
    if (g.cle === 'aspects') return { valeur: g.n ? tr('eban.geste.aspectsN', { n: nombre(g.n) }) : tr('eban.geste.aspects'), onClick: onAspects ? () => onAspects(a.itemId) : undefined, href: onAspects ? undefined : lien(a.itemId) };
    return { valeur: tr('eban.geste.' + g.cle), href: lien(a.itemId) };
  };
  return (
    <div className="ebt eban" data-eban="pourquoi" data-eban-etat={d === undefined ? 'en-cours' : d && d.ok !== false ? 'lu' : 'pas-su'}>
      <Groupe titre={tr('eban.pourquoi.titre')} attrs={{ 'data-eban-groupe': 'entonnoir' }}>
        {d === undefined ? <Squelette n={4}/> : !c ? <PasSu x={d} onReconnecter={onReconnecter} onReessayer={relire} sansReco={sansReco}/> : t ? <Entonnoir t={t}/> : <div className="ebt-vide">{tr('eban.pourquoi.aucun')}</div>}
      </Groupe>
      {c ? <Groupe titre={tr('eban.pourquoi.aRevoir')} n={aAgir.length} attrs={{ 'data-eban-groupe': 'a-revoir', 'data-n': aAgir.length }}
        pied={<>{tr('eban.pourquoi.pied')} <Pourquoi>{tr('eban.pourquoi.regle')}</Pourquoi></>}>
        {!aAgir.length ? <div className="ebt-vide" data-eban-rien="">{tr('eban.pourquoi.rien')}</div> : vus.map((a) => {
          const g = gesteDe(a);
          const num = numDe ? numDe(a) : '';
          return <Rangee key={a.itemId} photo={a.photo || ''} nom={(num ? tr('eban.num', { n: num }) + ' · ' : '') + (a.titre || a.itemId)}
            detail={[tr('eban.det.affichages', { n: nb(a.affichages) }), a.clic != null ? tr('eban.det.clic', { p: pct(a.clic) }) : null, tr('eban.det.vues', { n: nb(a.vues) })].filter(Boolean).join(' · ')}
            ligneGeste={g.valeur} onClick={g.onClick} href={g.href} attrs={{ 'data-eban-annonce': a.itemId, 'data-eban-geste': a.geste.cle }}/>;
        })}
        {!tout && aAgir.length > 40 ? <div className="ebt-plus"><button type="button" className="ebt-lien" onClick={() => setTout(true)} data-eban-tout="">{tr('eban.toutAfficher', { n: nombre(aAgir.length) })}</button></div> : null}
      </Groupe> : null}
      {c ? <div className="ebt-large"><Source texte={tr('eban.pourquoi.source', { debut: jourCourt(d.debut), fin: jourCourt(d.fin), n: nombre(c.annonces.length) }) + (Array.isArray(d.absentes) && d.absentes.length ? ' · ' + tr('eban.pourquoi.absentes', { n: nombre(d.absentes.length) }) : '')} at={at} lecture={lecture} onRelire={relire}/></div> : null}
    </div>
  );
}

// ══ 2. TON NIVEAU VENDEUR ═════════════════════════════════════════════════════
const valeurCritere = (c) => (c.type === 'RATE' ? (c.num != null && c.den != null ? tr('eban.niv.fraction', { n: nombre(c.num), d: nombre(c.den), p: pct(c.valeur) }) : pct(c.valeur)) : nb(c.valeur));
const seuilCritere = (c) => (c.type === 'RATE' && c.seuilHaut != null ? tr('eban.niv.seuilMax', { p: pct(c.seuilHaut) }) : c.seuilBas != null ? tr('eban.niv.seuilMin', { n: nombre(c.seuilBas) }) : '');
const periode = (c) => (c.debut && c.fin ? tr('eban.niv.periode', { debut: jourCourt(c.debut), fin: jourCourt(c.fin) }) : '');
export function NiveauVendeur({ compte, headers, onReconnecter, sansReco, donnees }) {
  const [lu, relireLu, atLu, lectureLu] = useLecture('niveauvendeur', compte, headers, null, donnees !== undefined);
  const d = donnees !== undefined ? donnees.data : lu;
  const relire = donnees !== undefined ? donnees.relire : relireLu, at = donnees !== undefined ? donnees.at : atLu, lecture = donnees !== undefined ? donnees.lecture : lectureLu;
  const n = d && d.ok !== false ? d.niveau : null;
  const actuel = n && !n.ko ? n.actuel : undefined;
  const p = actuel ? pourMonter(actuel) : null;
  const rang = actuel ? NIVEAUX_VENDEUR.indexOf(actuel.niveau) : -1;
  return (
    <div className="ebt eban" data-eban="niveau" data-eban-etat={d === undefined ? 'en-cours' : actuel ? 'lu' : actuel === null ? 'sans-niveau' : 'pas-su'}>
      <Groupe titre={tr('eban.niv.titre')} attrs={{ 'data-eban-groupe': 'niveau' }}>
        {d === undefined ? <Squelette n={2}/> : d.ok === false || !n || n.ko ? <PasSu x={d.ok === false ? d : n} onReconnecter={onReconnecter} onReessayer={relire} sansReco={sansReco}/>
          : actuel === null ? <div className="ebt-vide" data-eban-sans-niveau="">{tr('eban.niv.pasEvalue')}</div>
          : <div className="eban-niveau" data-eban-niveau={actuel.niveau}>
              <div className="eban-paliers" aria-hidden="true">{NIVEAUX_VENDEUR.map((x, i) => <span key={x} className={'eban-palier' + (i <= rang ? ' is-atteint' : '') + (i === rang ? ' is-ici' : '')}/>)}</div>
              <div className="eban-niveau-nom">{tr('eban.niveau.' + actuel.niveau)}</div>
              <div className="eban-niveau-sous">{[actuel.evalueLe ? tr('eban.niv.evalue', { date: jourCourt(actuel.evalueLe) }) : '', n.prevu ? tr('eban.niv.prevu', { niveau: tr('eban.niveau.' + n.prevu.niveau) }) : ''].filter(Boolean).join(' · ')}</div>
            </div>}
      </Groupe>
      {p ? <Groupe titre={p.vise ? tr('eban.niv.pourMonter', { niveau: tr('eban.niveau.' + p.vise) }) : tr('eban.niv.garder')} n={p.vise ? p.bloquants.length : null} attrs={{ 'data-eban-groupe': 'monter', 'data-n': p.bloquants.length }}
        pied={<>{tr('eban.niv.pied')} <Pourquoi>{tr('eban.niv.regle')}</Pourquoi></>}>
        {(p.vise ? p.bloquants : p.tous).length ? (p.vise ? p.bloquants : p.tous).map((c) => (
          <Rangee key={c.cle} nom={tr('eban.crit.' + c.famille) + (c.famille === 'autre' && c.nom ? ' · ' + c.nom : '')}
            detail={[valeurCritere(c), seuilCritere(c), periode(c)].filter(Boolean).join(' · ')} libre
            valeur={c.trop > 0 ? tr('eban.niv.trop.' + c.famille, { n: nombre(c.trop) }) : c.manque > 0 ? tr('eban.niv.manque.' + c.famille, { n: nombre(c.manque) }) : p.vise ? tr('eban.geste.crit.' + c.famille) : tr('eban.niv.ok')}
            geste={!!p.vise} attrs={{ 'data-eban-critere': c.cle, 'data-trop': c.trop ?? '', 'data-manque': c.manque ?? '' }}/>
        )) : <div className="ebt-vide" data-eban-rien-bloque="">{tr('eban.niv.rienBloque')}</div>}
      </Groupe> : null}
      {p && p.vise ? <Groupe titre={tr('eban.niv.tous')} n={p.tous.length} attrs={{ 'data-eban-groupe': 'criteres' }}>
        {p.tous.map((c) => <Rangee key={c.cle} nom={tr('eban.crit.' + c.famille) + (c.famille === 'autre' && c.nom ? ' · ' + c.nom : '')} detail={[seuilCritere(c), periode(c)].filter(Boolean).join(' · ')} valeur={valeurCritere(c)} gris attrs={{ 'data-eban-tous': c.cle }}/>)}
      </Groupe> : null}
      {d && d.ok !== false ? <Groupe titre={tr('eban.niv.reclamations')} attrs={{ 'data-eban-groupe': 'reclamations' }}>
        {[['nonConforme', d.nonConforme], ['nonRecu', d.nonRecu]].map(([k, x]) => (!x || x.ko
          ? <Rangee key={k} nom={tr('eban.recl.' + k)} detail={tr('eban.pasSu.' + raisonDe(x))} valeur="—" gris attrs={{ 'data-eban-recl': k, 'data-note': 'pas-su' }}/>
          : <Rangee key={k} nom={tr('eban.recl.' + k)} libre detail={[x.lignes[0] && x.lignes[0].valeur != null ? tr('eban.recl.taux', { p: pct(x.lignes[0].valeur), m: pct(x.lignes[0].moyenne) }) : '', x.debut && x.fin ? tr('eban.niv.periode', { debut: jourCourt(x.debut), fin: jourCourt(x.fin) }) : ''].filter(Boolean).join(' · ')}
              valeur={x.note ? tr('eban.note.' + x.note) : tr('eban.note.aucune')} geste={x.note === 'HIGH' || x.note === 'VERY_HIGH'} gris={!(x.note === 'HIGH' || x.note === 'VERY_HIGH')} attrs={{ 'data-eban-recl': k, 'data-note': x.note || 'aucune' }}/>))}
      </Groupe> : null}
      {d && d.ok !== false ? <div className="ebt-large"><Source texte={tr('eban.niv.source')} at={at} lecture={lecture} onRelire={relire}/></div> : null}
    </div>
  );
}

// ══ 3. ANNONCE PLUS VISIBLE ═══════════════════════════════════════════════════
const texteAspects = (o) => Object.entries(o || {}).map(([n, v]) => `${n} ${v}`).join(', ');
export function AnnoncePlusVisible({ compte, headers, confirm, domaine = 'www.ebay.fr', numDe, ficheDe, onReconnecter, sansReco, onAnalyse, ouvrir, onOuvert }) {
  const [lots, setLots] = useState(undefined);       // [{ data }] — chaque lecture de 10
  const [lecture, setLecture] = useState(false);
  const [serie, setSerie] = useState(null);
  const [feuille, setFeuille] = useState(null);
  const lireLot = useCallback(async (depuis, remplacer) => {
    setLecture(true);
    let data;
    try { data = await appelerEbay('aspectsannonces', avecCompte({ depuis }, compte), headers); }
    catch (e) { data = { ok: false, reason: e.reason || 'pas-su', error: e.message }; }
    setLots((l) => (remplacer || !Array.isArray(l) ? [data] : [...l, data]));
    setLecture(false);
  }, [compte, headers]);
  useEffect(() => { lireLot(0, true); }, [lireLot]);
  const premier = Array.isArray(lots) ? lots[0] : undefined;
  const dernier = Array.isArray(lots) ? lots[lots.length - 1] : undefined;
  const analyses = useMemo(() => {
    if (!Array.isArray(lots)) return null;
    const out = [];
    for (const l of lots) for (const a of (l && l.ok !== false && Array.isArray(l.annonces) ? l.annonces : [])) {
      if (a.ko || !Array.isArray(a.attributs)) { out.push({ ...a, remplissage: null }); continue; }
      const num = numDe ? numDe({ sku: a.sku, itemId: a.itemId }) : '';
      const fiche = num && ficheDe ? ficheDe(num) : null;
      out.push({ ...a, num, fiche: !!fiche, remplissage: a.variantes ? null : remplissage(a.attributs, a.specs, fiche) });
    }
    return out;
  }, [lots, numDe, ficheDe]);
  useEffect(() => { if (onAnalyse && analyses) onAnalyse(new Map(analyses.filter((a) => a.remplissage).map((a) => [a.itemId, a.remplissage.n]))); }, [analyses, onAnalyse]);
  useEffect(() => { if (ouvrir && analyses) { const a = analyses.find((x) => x.itemId === ouvrir); if (a) setFeuille(a.itemId); if (onOuvert) onOuvert(); } }, [ouvrir, analyses, onOuvert]);
  const aCompleter = analyses ? analyses.filter((a) => a.remplissage && (a.remplissage.n > 0 || a.remplissage.faux.length)) : [];
  const liste = serieCertaine(analyses || []);
  const lancer = async () => {
    if (!liste.length || (serie && serie.en)) return;
    const desc = liste.slice(0, 12).map((x) => `${x.titre || x.itemId} : ${texteAspects(x.aspects)}`).join('\n') + (liste.length > 12 ? '\n…' : '');
    if (!(await confirm({ title: tr(liste.length === 1 ? 'eban.vis.serie.titre1' : 'eban.vis.serie.titre', { n: nombre(liste.length) }), desc: desc + '\n\n' + tr('eban.vis.serie.desc'), ok: tr('eban.vis.serie.ok'), cancel: tr('eban.annuler') }))) return;
    const res = [];
    setSerie({ en: true, res });
    for (const x of liste) {
      try { await ecrire('completeraspects', { itemId: x.itemId, ajouts: x.aspects, confirme: true }, compte, headers); res.push({ itemId: x.itemId, etat: 'fait' }); }
      catch (e) { res.push({ itemId: x.itemId, etat: e.reason === 'incertain' ? 'incertain' : 'refus', texte: e.message }); if (e.reason === 'incertain') break; }
      setSerie({ en: true, res: [...res] });
    }
    setSerie({ en: false, res: [...res] });
    lireLot(0, true);
  };
  const faits = serie && serie.res ? serie.res.filter((r) => r.etat === 'fait').length : 0;
  const echec = premier && premier.ok === false ? premier : null;
  const total = premier && premier.ok !== false ? premier.total : null;
  const examinees = analyses ? analyses.length : 0;
  const aFeuille = feuille && analyses ? analyses.find((a) => a.itemId === feuille) : null;
  return (
    <div className="ebt eban" data-eban="visible" data-eban-etat={lots === undefined ? 'en-cours' : echec ? 'pas-su' : 'lu'}>
      <Groupe titre={tr('eban.vis.titre')} n={analyses && !echec ? aCompleter.length : null} attrs={{ 'data-eban-groupe': 'visible', 'data-n': analyses && !echec ? aCompleter.length : 'pas-su' }}
        pied={analyses && !echec ? <>{tr('eban.vis.pied', { n: nombre(examinees), total: total != null ? nombre(total) : '—' })} <Pourquoi>{tr('eban.vis.regle')}</Pourquoi></> : null}>
        {lots === undefined ? <Squelette n={3}/> : echec ? <PasSu x={echec} onReconnecter={onReconnecter} onReessayer={() => lireLot(0, true)} sansReco={sansReco}/> : <>
          {liste.length ? <Rangee nom={serie && serie.en ? tr('eban.vis.serie.enCours', { n: nombre(faits), total: nombre(liste.length) }) : tr(liste.length === 1 ? 'eban.vis.serie.bouton1' : 'eban.vis.serie.bouton', { n: nombre(liste.length) })}
            detail={tr('eban.vis.serie.detail', { n: nombre(liste.reduce((s, x) => s + Object.keys(x.aspects).length, 0)) })} valeur={tr('eban.vis.serie.geste')} geste
            onClick={serie && serie.en ? undefined : lancer} attrs={{ 'data-eban-serie': liste.length, 'aria-busy': serie && serie.en ? 'true' : undefined }}/> : null}
          {serie && !serie.en && serie.res.length ? <Rangee nom={tr('eban.vis.serie.resultat', { n: nombre(faits), total: nombre(liste.length || serie.res.length) })} libre detail={serie.res.filter((r) => r.etat !== 'fait').map((r) => r.itemId + ' : ' + (r.texte || r.etat)).join(' · ')} attrs={{ 'data-eban-serie-faits': faits, role: 'status' }}/> : null}
          {!aCompleter.length ? <div className="ebt-vide" data-eban-rien="">{tr('eban.vis.rien')}</div> : aCompleter.map((a) => {
            const r = a.remplissage;
            const manque = [...r.requis, ...r.conseilles];
            return <Rangee key={a.itemId} photo={a.photo || ''} nom={(a.num ? tr('eban.num', { n: a.num }) + ' · ' : '') + (a.titre || a.itemId)}
              detail={[manque.length ? tr('eban.vis.manque', { liste: manque.slice(0, 4).join(', ') + (manque.length > 4 ? '…' : '') }) : '', r.faux.length ? tr('eban.vis.faux', { n: nombre(r.faux.length) }) : ''].filter(Boolean).join(' · ')}
              valeur={r.nCertain ? tr('eban.vis.certainN', { n: nombre(r.nCertain) }) : tr('eban.vis.voir')} geste={r.nCertain > 0} gris={!r.nCertain}
              onClick={() => setFeuille(a.itemId)} attrs={{ 'data-eban-aspects': a.itemId, 'data-certain': r.nCertain, 'data-requis': r.requis.length }}/>;
          })}
          {dernier && dernier.ok !== false && dernier.suite != null ? <div className="ebt-plus"><button type="button" className="ebt-lien" disabled={lecture} onClick={() => lireLot(dernier.suite, false)} data-eban-suite={dernier.suite}>{tr(lecture ? 'eban.lecture' : 'eban.vis.suite')}</button></div> : null}
        </>}
      </Groupe>
      {aFeuille ? <FeuilleAspects a={aFeuille} compte={compte} headers={headers} confirm={confirm} domaine={domaine} onClose={() => setFeuille(null)} onFait={() => lireLot(0, true)}/> : null}
    </div>
  );
}
// Une annonce : le certain (un toucher pour lui seul), le proposé (un par un), le faux (avant → après), le reste sur eBay.
function FeuilleAspects({ a, compte, headers, confirm, domaine, onClose, onFait }) {
  const r = a.remplissage;
  const [issue, setIssue] = useState(null);
  const [occupe, setOccupe] = useState(false);
  const envoyer = async (payload, dialogue) => {
    if (occupe) return;
    if (!(await confirm(dialogue))) return;
    setOccupe(true); setIssue(null);
    try { await ecrire('completeraspects', { itemId: a.itemId, ...payload, confirme: true }, compte, headers); setIssue({ etat: 'fait', texte: tr('eban.vis.fait') }); if (onFait) onFait(); }
    catch (e) { setIssue({ etat: e.reason === 'incertain' ? 'incertain' : 'refus', texte: e.message || tr('eban.vis.refus') }); }
    finally { setOccupe(false); }
  };
  const titre = a.titre || a.itemId;
  return (
    <Feuille titre={tr('eban.vis.feuille')} onClose={onClose} data-ebt-diagnostic={a.itemId} data-eban-feuille={a.itemId}>
      <div className="ebt eban" style={{ padding: '0 0 12px' }}>
        <div className="ebt-pied ebt-large">{(a.num ? tr('eban.num', { n: a.num }) + ' · ' : '') + titre}</div>
        {r.nCertain ? <Groupe titre={tr('eban.vis.certain')} n={r.nCertain} attrs={{ 'data-eban-feuille-groupe': 'certain' }} pied={tr('eban.vis.certain.pied')}>
          {Object.entries(r.certain).map(([n, v]) => <Rangee key={n} nom={n} valeur={v} gris attrs={{ 'data-eban-certain': n }}/>)}
          <Rangee nom={tr('eban.vis.ajouterTout', { n: nombre(r.nCertain) })} valeur={tr('eban.vis.serie.geste')} geste onClick={occupe ? undefined : () => envoyer({ ajouts: r.certain }, { title: tr('eban.vis.ajouterTout', { n: nombre(r.nCertain) }), desc: texteAspects(r.certain) + '\n\n' + tr('eban.vis.serie.desc'), ok: tr('eban.vis.serie.ok'), cancel: tr('eban.annuler') })} attrs={{ 'data-eban-geste-certain': '' }}/>
        </Groupe> : null}
        {Object.keys(r.propose).length ? <Groupe titre={tr('eban.vis.propose')} attrs={{ 'data-eban-feuille-groupe': 'propose' }} pied={tr('eban.vis.propose.pied')}>
          {Object.entries(r.propose).map(([n, v]) => <Rangee key={n} nom={tr('eban.vis.ajouter', { nom: n, valeur: v })} onClick={occupe ? undefined : () => envoyer({ ajouts: { [n]: v } }, { title: tr('eban.vis.ajouter', { nom: n, valeur: v }), desc: tr('eban.vis.propose.desc', { titre }), ok: tr('eban.vis.serie.ok'), cancel: tr('eban.annuler') })} attrs={{ 'data-eban-propose': n }}/>)}
        </Groupe> : null}
        {Object.keys(r.corriger).length ? <Groupe titre={tr('eban.vis.corriger')} attrs={{ 'data-eban-feuille-groupe': 'corriger' }}>
          {Object.entries(r.corriger).map(([n, x]) => <Rangee key={n} nom={tr('eban.vis.corrigerUn', { nom: n, avant: x.avant.join(', '), apres: x.valeur })} libre onClick={occupe ? undefined : () => envoyer({ remplacements: { [n]: x } }, { title: tr('eban.vis.corrigerUn', { nom: n, avant: x.avant.join(', '), apres: x.valeur }), desc: tr('eban.vis.corriger.desc'), ok: tr('eban.vis.corriger.ok'), cancel: tr('eban.annuler') })} attrs={{ 'data-eban-corriger': n }}/>)}
        </Groupe> : null}
        {r.aRemplir.length || r.faux.some((p) => !r.corriger[p.nom]) ? <Groupe titre={tr('eban.vis.surEbay')} attrs={{ 'data-eban-feuille-groupe': 'ebay' }} pied={a.fiche ? '' : tr('eban.vis.sansFiche')}>
          {r.aRemplir.map((n) => <Rangee key={'r' + n} nom={n} detail={tr(r.requis.includes(n) ? 'eban.vis.obligatoire' : 'eban.vis.conseillee')} href={`https://${domaine}/itm/${a.itemId}`} attrs={{ 'data-eban-a-remplir': n }}/>)}
          {r.faux.filter((p) => !r.corriger[p.nom]).map((p) => <Rangee key={'f' + p.nom} nom={p.nom} detail={tr('eban.vis.fauxUn', { valeur: p.valeur || '' })} href={`https://${domaine}/itm/${a.itemId}`} attrs={{ 'data-eban-faux': p.nom }}/>)}
        </Groupe> : null}
        {issue ? <div className="ebt-large"><div className="ebt-panne" role="status" data-eban-issue={issue.etat}><span className="ebt-panne-texte">{issue.texte}</span></div></div> : null}
      </div>
    </Feuille>
  );
}

// ══ LES TROIS ENSEMBLE ════════════════════════════════════════════════════════
// Un droit manquant (jeton accordé avant `sell.analytics.readonly`) se dit UNE fois, en tête.
export function AnalyseEbay({ compte, headers, confirm, domaine, numDe, ficheDe, onReconnecter, maintenant, parties = ['pourquoi', 'niveau', 'visible'] }) {
  const [ent, relireEnt, atEnt, lecEnt] = useLecture('entonnoir', compte, headers);
  const [niv, relireNiv, atNiv, lecNiv] = useLecture('niveauvendeur', compte, headers);
  const [manquants, setManquants] = useState(null);
  const [ouvrir, setOuvrir] = useState(null);
  const manquantsDe = useCallback((id) => (manquants && manquants.has(id) ? manquants.get(id) : null), [manquants]);
  const scope = [ent, niv, niv && niv.niveau].some((x) => raisonDe(x) === 'scope' && x && (x.ok === false || x.ko));
  const allerAspects = useCallback((id) => { setOuvrir(id); const el = typeof document !== 'undefined' && document.querySelector('[data-eban="visible"]'); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, []);
  return (
    <div className="eban-tout" data-eban-tout="">
      {scope ? <div className="ebt" style={{ paddingBottom: 0 }}><div className="ebt-carte ebt-large" data-eban-reconnecte="">
        <Rangee nom={tr('eban.scope.titre')} detail={tr('eban.scope.detail')} libre onClick={onReconnecter} attrs={{ 'data-eban-reconnecter': '' }}/>
      </div></div> : null}
      {parties.includes('pourquoi') ? <PourquoiNeVendPas compte={compte} headers={headers} domaine={domaine} numDe={numDe} manquantsDe={manquantsDe} onAspects={parties.includes('visible') ? allerAspects : null} onReconnecter={onReconnecter} sansReco={scope} maintenant={maintenant} donnees={{ data: ent, relire: relireEnt, at: atEnt, lecture: lecEnt }}/> : null}
      {parties.includes('niveau') ? <NiveauVendeur compte={compte} headers={headers} onReconnecter={onReconnecter} sansReco={scope} donnees={{ data: niv, relire: relireNiv, at: atNiv, lecture: lecNiv }}/> : null}
      {parties.includes('visible') ? <AnnoncePlusVisible compte={compte} headers={headers} confirm={confirm} domaine={domaine} numDe={numDe} ficheDe={ficheDe} onReconnecter={onReconnecter} sansReco={scope} onAnalyse={setManquants} ouvrir={ouvrir} onOuvert={() => setOuvrir(null)}/> : null}
    </div>
  );
}
export default AnalyseEbay;
