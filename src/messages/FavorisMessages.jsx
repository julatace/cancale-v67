// ── src/messages/FavorisMessages.jsx — LES FAVORIS DANS MESSAGES (21 déc., lot messages-favoris-21dec) ─────────────────────────
// Julien : « voir sur l'ordinateur et sur le téléphone les derniers favoris, pour chaque compte Vinted, puis ceux où les messages
// ont déjà été envoyés, puis pouvoir sélectionner ceux qui n'ont pas encore été envoyés pour les envoyer […] et dire "la prochaine
// fois, tu envoies ce message si la personne n'a pas déjà envoyé de message entre-temps". »
// AFFICHAGE SEUL. Les données, la porte et les gestes viennent de PiloteFavoris (la MÊME lecture que le centre : aperçu + file du
// serveur ; le MÊME dépôt : `deposer('favoris', …, confirme)`, la porte `peutAgir`, l'extension et TOUTES ses gardes — 15/h, 50/h,
// rythme au hasard 20–60 s, pause 429/403, captcha, quotas de l'offre côté serveur). La règle : ./favorisMessages.js.
// « Envoyé » n'est dit QUE relu (l'état `envoye` de la file, écrit par l'extension après la réponse de Vinted) : l'avion en papier
// (référence 7 validée le 21 déc., « c'est d'art ») part à ce moment-là, jamais au toucher.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Bouton } from '../natif/Bouton.jsx';
import { Vignette } from '../natif/Rangee.jsx';
import { Feuille } from '../natif/Feuille.jsx';
import { Pourquoi } from '../natif/Actions.jsx';
import { QuandRelatif } from './QuandRelatif.jsx';
import { MarqueNouveau, useNouveautes } from '../vu/Nouveaute.jsx';   // (21 déc., nouveautes-21dec) un favori capté pas encore vu : teinte + diode
import { sectionsFavoris, PROGRAMME_MAX, groupesParArticle } from './favorisMessages.js';
import { marquerAge, cochablesParDefaut } from '../favorisAge.js';
import { useOrdinateur } from '../natif/Coque.jsx';
import { FavorisChiffres } from './FavorisChiffres.jsx';   // (26 déc.) à écrire, par jour, les plus aimés
import { LigneTableau, PERIODES } from './FavorisTableau.jsx';   // (26 déc.) à l'ordinateur : le tableau
import './favoris-messages.css';

const euros = (n) => (Number(n) > 0 ? `${Number(n).toLocaleString(localeCourante(), { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })} €` : '');
const heure = (ms) => { if (!(Number(ms) > 0)) return ''; const d = new Date(Number(ms)); return d.toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }); };
const reduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

// Le compteur qui roule (le chiffre sortant monte, l'entrant arrive du bas) — chiffres seulement, largeur réservée (aucun saut).
function Roule({ n }) {
  const [vu, setVu] = React.useState(n);
  const [avant, setAvant] = React.useState(null);
  React.useEffect(() => { if (n === vu) return undefined; setAvant(vu); setVu(n); const t = setTimeout(() => setAvant(null), 520); return () => clearTimeout(t); }, [n]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <span className="vmf-roule" data-vmf-roule={String(n)} aria-hidden="true">
    {avant != null ? <span className="vmf-roule-sort">{avant}</span> : null}
    <span className={avant != null ? 'vmf-roule-entre' : undefined}>{vu}</span>
  </span>;
}

// L'avion en papier : la feuille se plie, recule, s'envole le long d'une courbe, sa traînée s'efface (≈ 1,6 s). Couche fixe, au-dessus
// de tout, `pointer-events: none` : rien ne bouge dans la page (aucun CLS). Mouvement réduit ⇒ rien (le bouton dit « Envoyé »).
function Avion({ depart, onFin }) {
  React.useEffect(() => { const t = setTimeout(onFin, 1700); return () => clearTimeout(t); }, [onFin]);
  if (!depart) return null;
  const { x, y } = depart;
  const d = `M${x},${y} C${x + 60},${y - 10} ${x + 110},${y - 90} ${x + 50},${y - 150} C${x},${y - 200} ${x + 50},${y - 290} ${x + 140},${y - 300} C${x + 200},${y - 306} ${x + 240},${y - 360} ${x + 300},${y - 420}`;
  return <svg className="vmf-avion-couche" aria-hidden="true" data-vmf-avion="" width="100%" height="100%">
    <path className="vmf-avion-trainee" d={d} pathLength="100"/>
    <g className="vmf-avion" style={{ offsetPath: `path('${d}')` }}>
      <g className="vmf-avion-pli">
        <path d="M14,0 L-11,-9 L-4,1 L-9,9 Z" className="vmf-avion-aile"/>
        <path d="M14,0 L-4,1 L-7,5 Z" className="vmf-avion-quille"/>
      </g>
    </g>
  </svg>;
}

// (28 déc., favoris-tel) La rangée des comptes qui glisse LE MONTRE : un fondu du côté où il reste des comptes (`data-vmf-deborde`),
// l'arrêt sur un compte entier (scroll-snap), et le compte choisi amené dans la vue. Une rangée qui tient n'a aucun fondu.
function useDebord(ref, cle) {
  const [d, setD] = React.useState('');
  React.useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const mesurer = () => { const g = el.scrollLeft > 2, r = el.scrollLeft + el.clientWidth < el.scrollWidth - 2; setD(g && r ? 'deux' : g ? 'gauche' : r ? 'droite' : ''); };
    const actif = el.querySelector('[aria-checked="true"]');
    if (actif && (actif.offsetLeft + actif.offsetWidth > el.scrollLeft + el.clientWidth || actif.offsetLeft < el.scrollLeft)) el.scrollLeft = Math.max(0, actif.offsetLeft - 16);
    mesurer();
    el.addEventListener('scroll', mesurer, { passive: true });
    let ro = null; try { ro = new ResizeObserver(mesurer); ro.observe(el); } catch (_) { window.addEventListener('resize', mesurer); }
    return () => { el.removeEventListener('scroll', mesurer); if (ro) ro.disconnect(); else window.removeEventListener('resize', mesurer); };
  }, [ref, cle]);
  return d;
}

// (28 déc., favoris-tel) Ce que fait l'envoi en file, en clair — tiré des sources publiées (la présence du navigateur qui MÈNE l'envoi
// de CE compte, l'état de la file), jamais deviné : présences pas lues ⇒ « pas lu », aucun navigateur qui mène ⇒ « en attente de
// l'ordinateur » (rien ne peut partir), « en cours » SEULEMENT quand le navigateur le dit. La phrase dessous dit pourquoi.
export function etatEnvoiFile(envoi) {
  if (!envoi) return { cle: 'passu', pourquoi: 'passu' };
  if (!envoi.lu) return { cle: 'passu', pourquoi: 'passu' };
  if (!envoi.mene) return { cle: 'ordinateur', pourquoi: envoi.porte ? 'porte' : 'ordinateur' };
  if (['pause', 'pauseApres', 'vinted', 'verification'].includes(envoi.etat)) return { cle: 'pause', pourquoi: envoi.etat };
  if (envoi.etat === 'cours') return { cle: 'cours', pourquoi: '' };
  if (envoi.etat === 'prochain' && envoi.dans) return { cle: 'prochain', pourquoi: 'rythme' };
  return { cle: 'prepare', pourquoi: '' };
}

// 29 déc. (capture de Julien : le même article répété rangée après rangée, la photo collée au bord, la case au bout) — UN ARTICLE,
// SES PERSONNES. L'en-tête : la photo (44, arrondie, en retrait), le titre, la plaque du N°, le prix, « 4 personnes ». Dessous, une
// rangée légère par personne : la case à gauche (cible 44), le pseudo, ce qui est su (« plus de 3 semaines », « en ligne ? à confirmer »,
// l'état du message), la date. Les MÊMES données et les MÊMES gestes que les rangées d'avant (data-vmf-rangee, data-vmf-coche).
function tonDe(etatTag) { return etatTag === 'envoye' ? 'encre' : etatTag === 'programme' || etatTag === 'cours' || etatTag === 'attente' ? 'teal' : etatTag === 'pas' || etatTag === 'verifier' ? 'ambre' : 'gris'; }
const jourCourt = (ms) => (Number(ms) > 0 ? new Date(Number(ms)).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }) : '—');
function Personne({ x, coche, onBasculer, programme, aConfTous }) {
  const etatTag = programme ? 'programme' : x.etat;
  const tag = etatTag === 'choisir' ? null : etatTag === 'envoye' ? tr('mf.etat.envoye', { heure: heure(x.heure) || '—' }) : tr('mf.etat.' + etatTag);
  const cochable = x.cochable === true && !programme;
  const nom = x.pseudo || tr('mf.quelquun');
  const marques = [x.ancien ? <span key="a" className="vmf-tag vmf-ton-gris" data-vmf-ancien="">{tr('mf.ancien')}</span> : null,
    x.aConfirmer && !aConfTous ? <span key="c" className="vmf-tag vmf-ton-gris" data-vmf-aconfirmer="">{tr('mf.aConfirmer')}</span> : null,
    tag ? <span key="e" className={'vmf-tag vmf-ton-' + tonDe(etatTag)} data-vmf-tag={etatTag}>{tag}</span> : null].filter(Boolean);
  const corps = <>
    <span className="vmf-pers-texte">
      <span className="vmf-pers-l1">{x.etat === 'choisir' ? <MarqueNouveau genre="favoris" id={x.cle} t={x.recu} hote="[data-vmf-rangee]"/> : x.etat === 'envoye' && x.heure ? <MarqueNouveau genre="favenvois" id={x.cle} t={x.heure} hote="[data-vmf-rangee]"/> : null}
        <b className="vmf-pseudo vrm-sensible" data-stream-type="acheteur">{nom}</b><span className="vmf-quand" data-vmf-date={x.recu ? '' : 'inconnue'}>{x.recu ? jourCourt(x.recu) : '—'}</span></span>
      {marques.length ? <span className="vmf-pers-l2">{marques}</span> : null}
    </span>
  </>;
  const attrs = { 'data-vmf-rangee': x.id, 'data-vmf-etat': etatTag, 'data-vmf-age': x.ancien ? 'ancien' : x.dateInconnue ? 'inconnu' : 'recent' };
  if (!cochable) return <li className="vmf-pers" {...attrs}><span className="vmf-case-place" aria-hidden="true"/>{corps}</li>;
  return <li className="vmf-pers-li"><label className={'vmf-pers vmf-cochable' + (coche ? ' is-coche' : '')} {...attrs} data-vmf-coche={coche ? 'oui' : 'non'}>
    <input type="checkbox" className="vmf-case-in" checked={coche} onChange={onBasculer} aria-label={tr('mf.cocher', { p: nom })}/>
    <span className="vmf-case" aria-hidden="true"><svg viewBox="0 0 16 16" width="14" height="14"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
    {corps}
  </label></li>;
}
function GroupeArticle({ g, i = 0, choix, basculer, programmes, aConfTous }) {
  const n = g.personnes.length;
  return <section className="vmf-art vmf-entree" style={i < 12 ? { '--i': i } : undefined} data-vmf-article={g.itemId || g.cle} data-vmf-n={String(n)} aria-label={g.titre || '—'}>
    <div className="vmf-art-tete">
      <Vignette src={g.photo} taille={44} alt=""/>
      <span className="vmf-art-noms">
        <span className="vmf-art-titre">{g.titre || '—'}</span>
        <span className="vmf-art-sous">{g.num ? <span className="sb-plaque vmf-plaque" data-vmf-num={g.num}>N°{g.num}</span> : null}{g.prix != null ? <span className="vmf-prix">{euros(g.prix)}</span> : null}<span className="vmf-art-n">{n === 1 ? tr('mf.pers1') : tr('mf.persN', { n })}</span></span>
      </span>
    </div>
    <ul className="vmf-pers-liste">{g.personnes.map((x) => <Personne key={x.cle} x={x} coche={!!(choix && choix.has(x.cle))} onBasculer={() => basculer(x)} programme={programmes.has(x.id)} aConfTous={aConfTous}/>)}</ul>
  </section>;
}

export default function FavorisMessages({ comptes = [], uid = '', setUid, personnes = [], lecture = false, pasSu = false, porte = '', choix, poserChoix,
  onEcrire, onEcrireSeul = null, envoi = null, programme = null, onProgrammer, onAnnulerProgramme, issue = null, onToutVoir, Icon }) {
  const S = React.useMemo(() => sectionsFavoris(marquerAge(personnes, Date.now())), [personnes]);
  const groupesNouveaux = React.useMemo(() => groupesParArticle(S.nouveaux), [S]);
  const groupesEnvoyes = React.useMemo(() => groupesParArticle(S.envoyes), [S]);
  // Toutes les annonces « à confirmer » (dernière lecture de plus de 24 h) : UNE phrase en tête, pas une étiquette sur chaque rangée.
  const aConfNouveaux = S.nouveaux.length > 1 && S.nouveaux.every((x) => x.aConfirmer === true);
  // (23 déc.) Le nombre « Nouveau » du menu (src/vu/Nouveaute.jsx) : les favoris à choisir, et les messages aux favoris ENVOYÉS
  // (relus, `envoye`, avec leur heure) — « 10 messages partis » se voit en surbrillance sur l'autre appareil. Lecture ⇒ pas su.
  const pers = Array.isArray(personnes) && !lecture && !pasSu ? personnes : null;
  useNouveautes('favoris', React.useMemo(() => (pers ? pers.filter((x) => x && x.etat === 'choisir').map((x) => ({ id: x.cle, t: x.recu })) : null), [pers]));
  useNouveautes('favenvois', React.useMemo(() => (pers ? pers.filter((x) => x && x.etat === 'envoye' && x.heure).map((x) => ({ id: x.cle, t: x.heure })) : null), [pers]));
  const programmes = new Set(programme && Array.isArray(programme.cibles) ? programme.cibles.map((c) => c.id) : []);
  const choisis = S.nouveaux.filter((x) => x.cochable && choix && choix.has(x.cle) && !programmes.has(x.id));
  const n = choisis.length;
  const porteOk = !porte;
  // (28 déc., v18) La 16e case ne se coche pas : la limite, dite à côté du nombre (au téléphone aussi), s'affiche en gras.
  const [refusee, setRefusee] = React.useState(false);
  const basculer = (x) => { const s = new Set(choix || []); if (s.has(x.cle)) s.delete(x.cle); else if (n < PROGRAMME_MAX) s.add(x.cle); else { setRefusee(true); return; } setRefusee(false); poserChoix(s); };
  // 29 déc. : « Tout cocher » ne prend que les favoris de moins de 3 semaines dont l'annonce est sûre (`cochablesParDefaut`) ; les autres, par SON toucher.
  const cochables = cochablesParDefaut(S.nouveaux, Date.now()).filter((x) => !programmes.has(x.id));
  const toutCoche = cochables.length > 0 && cochables.slice(0, PROGRAMME_MAX).every((x) => choix && choix.has(x.cle));
  // ── « Envoyé » relu : le nombre d'envoyés relus monte pendant que l'écran est ouvert ⇒ l'avion part du bouton.
  const nEnvoyes = S.envoyes.length;
  // (29 déc., revue messages) « Écrits » = les envois PROUVÉS (relus `envoye`) ; « déjà en conversation » et « à vérifier » restent listés, pas comptés.
  const nRelus = S.envoyes.filter((x) => x.etat === 'envoye').length;
  // Les envois RELUS (`envoye` de la file) ; un identifiant qui y entre pendant que l'écran est ouvert ⇒ l'avion.
  const relus = S.envoyes.filter((x) => x.etat === 'envoye').map((x) => x.id).sort().join(',');
  const avantN = React.useRef(null);
  const refBouton = React.useRef(null);
  const [vol, setVol] = React.useState(null);
  const [envoyeIci, setEnvoyeIci] = React.useState(false);
  React.useEffect(() => {
    // Le premier compte LU sert de base (jamais d'« Envoyé » à l'ouverture de l'écran) ; une lecture en cours ne compte pas.
    // (29 déc., revue messages) une lecture (changement de compte) remet la base à zéro : les envois d'un AUTRE compte ne font pas l'avion.
    if (lecture) { avantN.current = null; return undefined; }
    const a = avantN.current; avantN.current = relus;
    if (a == null) return undefined;
    const vus = new Set(a ? a.split(',') : []);
    if (!(relus ? relus.split(',') : []).some((id) => !vus.has(id))) return undefined;
    setEnvoyeIci(true);
    const t = setTimeout(() => setEnvoyeIci(false), 2400);
    if (!reduit() && refBouton.current) { const r = refBouton.current.getBoundingClientRect(); setVol({ x: r.left + r.width / 2, y: r.top, k: Date.now() }); }
    return () => clearTimeout(t);
  }, [relus, lecture]);
  const finVol = React.useCallback(() => setVol(null), []);
  const [progOuvert, setProgOuvert] = React.useState(false);
  const [texte, setTexte] = React.useState('');
  const [progEnCours, setProgEnCours] = React.useState(false);
  const enFile = !!(envoi && envoi.total > 0 && envoi.actif);
  const etatBouton = envoyeIci ? 'envoye' : envoi && envoi.depot ? 'depot' : enFile ? 'file' : 'pret';
  const run = etatBouton === 'file' ? etatEnvoiFile(envoi) : null;
  const runPourquoi = !run || !run.pourquoi ? '' : run.pourquoi === 'porte' ? tr('fp.raison.' + envoi.porte) : tr('mf.run.pq.' + run.pourquoi);
  // Rien de choisi et un envoi en file : la barre DIT l'envoi (ce qu'il fait, pourquoi rien ne part) au lieu de deux boutons éteints.
  const barreEtat = !n && etatBouton === 'file';

  // (26 déc.) L'ordinateur : recherche, période et statut ; ils cachent des rangées, jamais le choix déjà fait.
  const ordinateur = useOrdinateur();
  const [cherche, setCherche] = React.useState(''), [periode, setPeriode] = React.useState('tout'), [statut, setStatut] = React.useState('tous');
  // 29 déc. (revue favoris, §5) « Les plus aimés » filtre par IDENTIFIANT d'annonce, jamais par le titre (deux annonces au même titre).
  const [article, setArticle] = React.useState('');
  const q = cherche.trim().toLowerCase(), jours = (PERIODES.find((p) => p[0] === periode) || [])[1];
  const garde = (x) => (!article || String(x.itemId || '') === article) && (!q || [x.pseudo, x.titre].some((v) => String(v || '').toLowerCase().includes(q)) || String(x.num || '').toLowerCase() === q) && (!jours || Number(x.recu) >= Date.now() - jours * 864e5);
  const nouveauxVus = statut === 'oui' ? [] : S.nouveaux.filter(garde), envoyesVus = statut === 'non' ? [] : S.envoyes.filter(garde);
  const cochablesVus = cochablesParDefaut(nouveauxVus, Date.now()).filter((x) => !programmes.has(x.id)).slice(0, PROGRAMME_MAX);
  const toutVuCoche = cochablesVus.length > 0 && cochablesVus.every((x) => choix && choix.has(x.cle));
  const filtre = !!(q || jours || statut !== 'tous' || article);
  const articleTitre = article ? ((S.nouveaux.concat(S.envoyes).find((x) => String(x.itemId || '') === article) || {}).titre || '—') : '';
  // Les chiffres comptent les personnes MONTRÉES (hors indisponibles) : le nombre d'un « plus aimé » = les rangées qu'il ouvre.
  const montrees = React.useMemo(() => S.nouveaux.concat(S.envoyes), [S]);

  const refComptes = React.useRef(null);
  const deborde = useDebord(refComptes, comptes.map((c) => c.uid).join(',') + '|' + uid);
  const compteNoeud = comptes.length > 1 ? (
    <div className="vmf-comptes" ref={refComptes} role="radiogroup" aria-label={tr('fp.comptes')} data-vmf-comptes="" data-vmf-deborde={deborde || undefined}>
      {comptes.map((c) => { const on = String(c.uid) === String(uid);
        return <button key={c.uid} type="button" role="radio" aria-checked={on} className={'vmf-compte' + (on ? ' is-actif' : '')} data-vmf-compte={c.uid} onClick={() => setUid(String(c.uid))}>
          <span className="vmf-diode" aria-hidden="true"/><span className="vmf-compte-nom vrm-sensible" data-stream-type="compte">{c.nom || c.uid}</span>
        </button>; })}
    </div>) : null;

  return (
    <section className="vmf" data-vmf={uid} data-vmf-lecture={lecture ? 'oui' : 'non'} data-vmf-porte={porte || 'ok'} aria-busy={lecture ? 'true' : undefined}>
      {compteNoeud}
      {porte ? <p className="vmf-porte" role="status" data-vmf-raison={porte}>{Icon ? <Icon name="lock" size={14}/> : null}<span>{tr('fp.raison.' + porte)} · {tr('mf.lectureSeule')}</span></p> : null}
      {(Array.isArray(issue) ? issue : issue ? [issue] : []).length ? <div className="vmf-issue" role="status" data-vmf-issue={(Array.isArray(issue) ? issue : [issue]).map((x) => x.cle).join(' ')}>
        {(Array.isArray(issue) ? issue : [issue]).map((x) => <p key={x.cle} data-vmf-issue-ligne={x.cle}>{tr('mf.issue.' + x.cle, { n: x.n || 0 })}</p>)}</div> : null}
      {programme && programme.cibles && programme.cibles.length ? (
        <div className="vmf-programme" data-vmf-programme={String(programme.cibles.length)}>
          <span className="vmf-programme-ic" aria-hidden="true">{Icon ? <Icon name="clock" size={18}/> : null}</span>
          <span className="vmf-texte"><b>{tr('mf.programme.titre')}</b><span className="vmf-programme-sous">{tr('mf.programme.sous', { n: programme.cibles.length })}</span></span>
          <Bouton variante="texte" onClick={onAnnulerProgramme} attrs={{ 'data-vmf-annuler-programme': '' }}>{tr('mf.programme.annuler')}</Bouton>
        </div>) : null}

      {lecture || pasSu ? null : <FavorisChiffres nJours={ordinateur ? 14 : 7} personnes={montrees} aEcrire={S.cochables || 0} ecrits={nRelus} onArticle={ordinateur ? (a) => { setStatut('tous'); setPeriode('tout'); setCherche(''); setArticle(String(a.itemId || '')); } : null}/>}
      {ordinateur ? <>
        <div className="vft-outils" data-vft-outils="">
          <input type="search" className="vft-cherche" value={cherche} onChange={(e) => setCherche(e.target.value)} placeholder={tr('fc.chercher')} aria-label={tr('fc.chercher')} data-vft-cherche=""/>
          <label className="vft-choix"><span>{tr('fc.f.depuis')}</span><select value={periode} onChange={(e) => setPeriode(e.target.value)} data-vft-periode="">{PERIODES.map(([k]) => <option key={k} value={k}>{tr(k === 'j3' ? 'mf.j3' : 'fc.f.d.' + k)}</option>)}</select></label>
          <label className="vft-choix"><span>{tr('mf.col.statut')}</span><select value={statut} onChange={(e) => setStatut(e.target.value)} data-vft-statut-choix="">{['tous', 'non', 'oui'].map((k) => <option key={k} value={k}>{tr('fc.f.e.' + k)}</option>)}</select></label>
          {article ? <span className="vft-article" data-vft-article={article}>{articleTitre}</span> : null}
          {filtre ? <button type="button" className="vft-lien" onClick={() => { setCherche(''); setPeriode('tout'); setStatut('tous'); setArticle(''); }} data-vft-raz="">{tr('fc.f.raz')}</button> : null}
          {onToutVoir ? <button type="button" className="vft-bouton vmf-tout-voir" data-vmf-tout-voir="" onClick={onToutVoir}>{tr('mf.toutVoir')}</button> : null}
        </div>
        <div className="vft" data-vft="" data-vft-n={nouveauxVus.length + envoyesVus.length}>
          <div className="vft-tete">
            {cochablesVus.length ? <button type="button" role="checkbox" aria-checked={toutVuCoche ? 'true' : cochablesVus.some((x) => choix && choix.has(x.cle)) ? 'mixed' : 'false'} className="vft-tout" aria-label={tr(toutVuCoche ? 'mf.rienCocher' : 'mf.toutCocher')} title={tr(toutVuCoche ? 'mf.rienCocher' : 'mf.toutCocher')} data-vmf-tout-cocher={toutVuCoche ? 'non' : 'oui'}
              onClick={() => { // 29 déc. (revue favoris) les filtres cachent des rangées, jamais le choix déjà fait : on AJOUTE les visibles
                // (15 au plus en tout) ou on RETIRE les seules visibles.
                const s = new Set(choix || []);
                if (toutVuCoche) for (const x of cochablesVus) s.delete(x.cle); else for (const x of cochablesVus) { if (s.size >= PROGRAMME_MAX) break; s.add(x.cle); }
                poserChoix(s); }}><span className="vmf-case" aria-hidden="true"/></button> : <span/>}
            <span className="vft-col-quoi">{tr('mf.col.quoi')}</span><span>{tr('mf.col.statut')}</span><span>{tr('mf.col.quand')}</span><span/>
          </div>
          <div data-vmf-section="nouveaux">
            <div className="vft-groupe"><b>{tr('mf.nouveaux')}</b><span>{S.cochables || ''}</span></div>
            {lecture && !S.nouveaux.length ? <p className="vmf-vide" role="status">{tr('fc.site.lecture')}</p>
              : !nouveauxVus.length ? <p className="vmf-vide" data-vmf-passu={pasSu && !S.nouveaux.length ? '' : undefined} data-vmf-vide={pasSu ? undefined : 'nouveaux'}>{tr(S.nouveaux.length ? 'fc.videFiltre' : pasSu ? 'mf.pasSu' : 'mf.vide.nouveaux')}</p>
              : nouveauxVus.map((x) => <LigneTableau key={x.cle} x={x} coche={!!(choix && choix.has(x.cle))} onBasculer={() => basculer(x)} programme={programmes.has(x.id)} onSeul={porteOk ? () => { if (onEcrireSeul) onEcrireSeul(x.cle); else { poserChoix(new Set([x.cle])); onEcrire(); } } : null}/>)}
          </div>
          <div data-vmf-section="envoyes">
            <div className="vft-groupe"><b>{tr('mf.envoyes')}</b><span><Roule n={nEnvoyes}/></span></div>
            {!envoyesVus.length ? <p className="vmf-vide" data-vmf-vide="envoyes">{lecture ? '…' : tr(S.envoyes.length ? 'fc.videFiltre' : 'mf.vide.envoyes')}</p>
              : envoyesVus.map((x) => <LigneTableau key={x.cle} x={x} coche={false} programme={false}/>)}
          </div>
          {S.indispo ? <p className="vft-pied" data-vmf-indispo={S.indispo}>{tr('mf.indispo', { n: S.indispo })}</p> : null}
        </div>
      </> : <>
      <div className="vmf-section-tete">
        <h3 className="vmf-h">{tr('mf.nouveaux')}{S.cochables ? <span className="vmf-h-n">{S.cochables}</span> : null}</h3>
        {cochables.length > 0 ? <button type="button" className="sb-lien vmf-tout" data-vmf-tout-cocher={toutCoche ? 'non' : 'oui'}
          onClick={() => { if (toutCoche) poserChoix(new Set()); else poserChoix(new Set(cochables.slice(0, PROGRAMME_MAX).map((x) => x.cle))); }}>{tr(toutCoche ? 'mf.rienCocher' : 'mf.toutCocher')}</button> : null}
      </div>
      <div className={S.nouveaux.length ? 'vmf-vide-place' : 'vmf-groupe'} data-vmf-section={S.nouveaux.length ? undefined : 'nouveaux'}>
        {lecture && !S.nouveaux.length ? [0, 1, 2].map((i) => <div key={i} className="vmf-rangee vmf-squelette" aria-hidden="true"><span className="vmf-sq-v"/><span className="vmf-texte"><span className="vmf-sq-l"/><span className="vmf-sq-l vmf-sq-court"/></span></div>)
          : pasSu && !S.nouveaux.length ? <p className="vmf-vide" data-vmf-passu="">{tr('mf.pasSu')}</p>
          : !S.nouveaux.length ? <p className="vmf-vide" data-vmf-vide="nouveaux">{tr('mf.vide.nouveaux')}</p>
          : null}
      </div>
      {!(lecture && !S.nouveaux.length) && S.nouveaux.length ? <div className="vmf-arts" data-vmf-section="nouveaux" data-vmf-groupes="article">
        {aConfNouveaux ? <p className="vmf-note vmf-note-tete" data-vmf-aconfirmer-tous="">{tr('mf.aConfirmerTous')}</p> : null}
        {groupesNouveaux.map((g, i) => <GroupeArticle key={g.cle} g={g} i={i} choix={choix} basculer={basculer} programmes={programmes} aConfTous={aConfNouveaux}/>)}
      </div> : null}
      {S.indispo ? <p className="vmf-note" data-vmf-indispo={S.indispo}>{tr('mf.indispo', { n: S.indispo })}</p> : null}

      <div className="vmf-section-tete">
        <h3 className="vmf-h">{tr('mf.envoyes')}{nEnvoyes ? <span className="vmf-h-n vmf-h-roule"><Roule n={nEnvoyes}/></span> : null}</h3>
      </div>
      {!S.envoyes.length ? <div className="vmf-groupe" data-vmf-section="envoyes"><p className="vmf-vide" data-vmf-vide="envoyes">{lecture ? '…' : tr('mf.vide.envoyes')}</p></div>
        : <div className="vmf-arts" data-vmf-section="envoyes" data-vmf-groupes="article">{groupesEnvoyes.map((g) => <GroupeArticle key={g.cle} g={g} choix={null} basculer={() => {}} programmes={new Set()} aConfTous={aConfNouveaux}/>)}</div>}
      {onToutVoir ? <button type="button" className="sb-lien vmf-tout-voir" data-vmf-tout-voir="" onClick={onToutVoir}>{tr('mf.toutVoir')}</button> : null}
      </>}

      {/* La barre du bas, au pouce : UN plein (« Envoyer à N personnes »), « Programmer » à côté. Fermée ⇒ visibles, éteints. */}
      <div className="vmf-barre" data-vmf-barre="" data-vmf-n={String(n)} data-vft-flotte={n || etatBouton !== 'pret' ? 'oui' : 'non'}>
        <span className="vmf-barre-sel" aria-live="polite" data-vmf-plein={refusee ? 'refusee' : n >= PROGRAMME_MAX ? 'oui' : undefined} style={refusee ? { fontWeight: 700 } : undefined}>{/* (29 déc., revue messages) le nombre choisi est dit UNE fois, dans « Envoyer à N » ; ici, la limite atteinte seulement */}{n && n >= PROGRAMME_MAX ? tr('fc.sel.plein', { n: PROGRAMME_MAX }) : n || barreEtat ? '' : tr('mf.choisir')}</span>
        {barreEtat || !n ? null : <Bouton variante="teinte" ajuste indisponible={!n} onClick={() => setProgOuvert(true)} attrs={{ 'data-vmf-programmer': String(n), 'data-vmf-permis': n ? 'oui' : 'non' }}>{tr('mf.programmer')}</Bouton>}
        <span ref={refBouton} className={'vmf-envoyer is-' + etatBouton + (barreEtat ? ' is-etat' : '')} data-vmf-etat-bouton={etatBouton} data-vmf-run={run ? run.cle : undefined}>
          {barreEtat ? <span className="vmf-barre-etat" role="status" aria-live="polite" data-vmf-run-etat={run.cle} data-vmf-run-pourquoi={run.pourquoi || undefined}>
            <b>{run.cle === 'cours' || run.cle === 'prepare' ? <span className="vmf-roue" aria-hidden="true"/> : null}{tr('mf.run.' + run.cle, { fait: envoi.fait, n: envoi.total, d: envoi.dans || '' })}</b>
            {runPourquoi ? <small>{runPourquoi}</small> : null}
          </span> : <Bouton variante="plein" ajuste indisponible={!porteOk || etatBouton === 'depot' || !n} onClick={n ? onEcrire : () => {}} attrs={{ 'data-vmf-envoyer': String(n), 'data-vmf-permis': porteOk && n ? 'oui' : 'non' }}>
            <span className="vmf-env-lab" key={etatBouton}>
              {etatBouton === 'depot' ? <><span className="vmf-roue" aria-hidden="true"/>{tr('mf.depot')}</>
                : etatBouton === 'envoye' ? <><svg className="vmf-coche" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" pathLength="1"/></svg>{tr('mf.envoye')}</>
                : n ? tr('mf.envoyerN', { n }) : tr('mf.envoyer')}
            </span>
          </Bouton>}
        </span>
        {ordinateur && n ? <Bouton variante="texte" ajuste onClick={() => poserChoix(new Set())} attrs={{ 'data-vft-desel': '' }}>{tr('mf.desel')}</Bouton> : null}
      </div>
      {vol ? <Avion key={vol.k} depart={vol} onFin={finVol}/> : null}

      <Feuille ouverte={progOuvert} onFermer={() => setProgOuvert(false)} titre={tr('mf.prog.titre', { n })} attrs={{ 'data-vmf-feuille-programme': '' }}>
        <div className="vmf-prog">
          {/* 29 déc. (revue favoris, §7) une phrase visible courte ; la règle entière sous « Pourquoi ? » */}
          <p className="vmf-prog-regle" data-vmf-prog-regle="">{tr('mf.prog.regleCourt')}</p>
          <Pourquoi attrs={{ 'data-vmf-prog-pourquoi': '' }}>{tr('mf.prog.regle')}</Pourquoi>
          <label className="vmf-prog-label" htmlFor="vmf-prog-texte">{tr('mf.prog.texte')}</label>
          <textarea id="vmf-prog-texte" className="vmf-prog-zone" rows={4} maxLength={2000} value={texte} onChange={(e) => setTexte(e.target.value)} placeholder={tr('mf.prog.modeles')} data-vmf-prog-texte=""/>
          <div className="vmf-prog-qui">{choisis.slice(0, 6).map((x) => <span key={x.cle} className="vmf-prog-p vrm-sensible">{x.pseudo || '—'}</span>)}{choisis.length > 6 ? <span className="vmf-prog-p">+{choisis.length - 6}</span> : null}</div>
          <Bouton variante="plein" indisponible={!n || progEnCours} onClick={async () => { setProgEnCours(true); try { const ok = await onProgrammer({ choisis, texte }); if (ok) { setProgOuvert(false); setTexte(''); } } finally { setProgEnCours(false); } }}
            attrs={{ 'data-vmf-prog-confirmer': String(n) }}>{tr('mf.programmer')}</Bouton>
        </div>
      </Feuille>
    </section>
  );
}
