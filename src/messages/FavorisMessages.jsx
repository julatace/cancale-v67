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
import { QuandRelatif } from './QuandRelatif.jsx';
import { MarqueNouveau, useNouveautes } from '../vu/Nouveaute.jsx';   // (21 déc., nouveautes-21dec) un favori capté pas encore vu : teinte + diode
import { sectionsFavoris, PROGRAMME_MAX } from './favorisMessages.js';
import { useOrdinateur } from '../natif/Coque.jsx';
import { Glyphe } from '../natif/icones.jsx';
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

function Rangee({ x, coche, onBasculer, porteOk, programme, reserve = false }) {
  const etatTag = programme ? 'programme' : x.etat;
  const tag = etatTag === 'choisir' ? null
    : etatTag === 'envoye' ? tr('mf.etat.envoye', { heure: heure(x.heure) || '—' })
    : tr('mf.etat.' + etatTag);
  const ton = etatTag === 'envoye' ? 'vert' : etatTag === 'programme' || etatTag === 'cours' || etatTag === 'attente' ? 'teal' : etatTag === 'pas' || etatTag === 'verifier' ? 'ambre' : 'gris';
  const cochable = x.cochable === true && !programme;
  const corps = <>
    <Vignette src={x.photo} taille={48} alt=""/>
    <span className="vmf-texte">
      <span className="vmf-l1">{x.etat === 'choisir' ? <MarqueNouveau genre="favoris" id={x.cle} t={x.recu} hote="[data-vmf-rangee]"/> : x.etat === 'envoye' && x.heure ? <MarqueNouveau genre="favenvois" id={x.cle} t={x.heure} hote="[data-vmf-rangee]"/> : null}<b className="vmf-pseudo vrm-sensible" data-stream-type="acheteur">{x.pseudo || tr('mf.quelquun')}</b>{x.recu ? <span className="vmf-quand"><QuandRelatif at={x.recu}/></span> : null}</span>
      <span className="vmf-l2"><span className="vmf-titre">{x.titre || '—'}</span>{x.prix != null ? <span className="vmf-prix">{euros(x.prix)}</span> : null}{x.num ? <span className="vmf-num">N°{x.num}</span> : null}</span>
    </span>
    {tag ? <span className={'vmf-tag vmf-ton-' + ton} data-vmf-tag={etatTag}>{tag}</span> : null}
  </>;
  if (!cochable) return <div className="vmf-rangee" data-vmf-rangee={x.id} data-vmf-etat={etatTag}>{reserve ? <span className="vmf-case-place" aria-hidden="true"/> : null}{corps}</div>;
  return <label className={'vmf-rangee vmf-cochable' + (coche ? ' is-coche' : '') } data-vmf-rangee={x.id} data-vmf-etat={etatTag} data-vmf-coche={coche ? 'oui' : 'non'}>
    <input type="checkbox" className="vmf-case-in" checked={coche} onChange={onBasculer} aria-label={tr('mf.cocher', { p: x.pseudo || tr('mf.quelquun') })}/>
    <span className="vmf-case" aria-hidden="true"><svg viewBox="0 0 16 16" width="14" height="14"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
    {corps}
  </label>;
}

// ── À L'ORDINATEUR (26 déc., refonte) : LE TABLEAU ─ case · vignette · « X a ajouté ton article Y à ses favoris » · statut · reçue le · ⋯
// Les mêmes personnes, le même choix, les mêmes états ; le téléphone garde ses rangées. Dessin : src/natif/refonte-modifier.css.
const PERIODES = [['tout', 0], ['h24', 1], ['j3', 3], ['j7', 7], ['j30', 30]];
const jourHeure = (ms) => { if (!(Number(ms) > 0)) return '—'; const d = new Date(Number(ms)); return d.toLocaleDateString(localeCourante(), { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }); };
function LigneTableau({ x, coche, onBasculer, programme, onSeul }) {
  const etatTag = programme ? 'programme' : x.etat;
  const cochable = x.cochable === true && !programme;
  const nom = x.pseudo || tr('mf.quelquun');
  const statut = etatTag === 'choisir' ? tr('fc.f.e.non') : etatTag === 'envoye' ? tr('mf.etat.envoye', { heure: heure(x.heure) || '—' }) : tr('mf.etat.' + etatTag);
  const [avant, milieu, apres] = tr('mf.phrase', { p: '\u0001', t: '\u0001' }).split('\u0001');
  const Boite = cochable ? 'label' : 'div';
  const menu = React.useRef(null);
  const fermer = () => { if (menu.current) menu.current.open = false; };
  return <div className="vmf-entree vft-entree">
    <Boite className={'vmf-rangee vft-rangee' + (cochable ? ' vmf-cochable' : '') + (coche ? ' is-coche' : '')} data-vmf-rangee={x.id} data-vmf-etat={etatTag} data-vmf-coche={cochable ? (coche ? 'oui' : 'non') : undefined}>
      {cochable ? <><input type="checkbox" className="vmf-case-in" checked={coche} onChange={onBasculer} aria-label={tr('mf.cocher', { p: nom })}/>
        <span className="vmf-case" aria-hidden="true"><svg viewBox="0 0 16 16" width="12" height="12"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg></span></> : <span className="vmf-case-place" aria-hidden="true"/>}
      <Vignette src={x.photo} taille={40} alt=""/>
      <span className="vft-quoi">
        {x.etat === 'choisir' ? <MarqueNouveau genre="favoris" id={x.cle} t={x.recu} hote="[data-vmf-rangee]"/> : x.etat === 'envoye' && x.heure ? <MarqueNouveau genre="favenvois" id={x.cle} t={x.heure} hote="[data-vmf-rangee]"/> : null}
        <span className="vft-phrase">{avant}<b className="vmf-pseudo vrm-sensible" data-stream-type="acheteur">{nom}</b>{milieu}<span className="vmf-titre">{x.titre || '—'}</span>{apres}</span>
        <span className="vft-sous">{x.num ? <span className="vmf-num">N°{x.num}</span> : null}{x.prix != null ? <span className="vmf-prix">{euros(x.prix)}</span> : null}</span>
      </span>
      <span className="vft-statut" data-vmf-tag={etatTag === 'choisir' ? undefined : etatTag} data-vft-statut={etatTag}>{statut}</span>
      <span className="vft-quand">{jourHeure(x.recu)}</span>
      <span aria-hidden="true"/>
    </Boite>
    {x.itemId || (cochable && onSeul) ? <details className="vft-menu" ref={menu} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false; }} onKeyDown={(e) => { if (e.key === 'Escape' && menu.current && menu.current.open) { e.stopPropagation(); fermer(); } }}>
      <summary aria-label={tr('mf.actions', { p: nom })} data-vft-plus={x.id}><Glyphe nom="more" taille={16}/></summary>
      <div className="vft-menu-liste">
        {cochable && onSeul ? <button type="button" onClick={() => { fermer(); onSeul(); }} data-vft-seul={x.id}>{tr('mf.unSeul')}</button> : null}
        {x.itemId ? <a href={`https://www.vinted.fr/items/${encodeURIComponent(x.itemId)}`} target="_blank" rel="noopener noreferrer" onClick={fermer}>{tr('mf.voir')}</a> : null}
      </div>
    </details> : null}
  </div>;
}

export default function FavorisMessages({ comptes = [], uid = '', setUid, personnes = [], lecture = false, pasSu = false, porte = '', choix, poserChoix,
  onEcrire, envoi = null, programme = null, onProgrammer, onAnnulerProgramme, issue = null, onToutVoir, Icon }) {
  const S = React.useMemo(() => sectionsFavoris(personnes), [personnes]);
  // (23 déc.) Le nombre « Nouveau » du menu (src/vu/Nouveaute.jsx) : les favoris à choisir, et les messages aux favoris ENVOYÉS
  // (relus, `envoye`, avec leur heure) — « 10 messages partis » se voit en surbrillance sur l'autre appareil. Lecture ⇒ pas su.
  const pers = Array.isArray(personnes) && !lecture && !pasSu ? personnes : null;
  useNouveautes('favoris', React.useMemo(() => (pers ? pers.filter((x) => x && x.etat === 'choisir').map((x) => ({ id: x.cle, t: x.recu })) : null), [pers]));
  useNouveautes('favenvois', React.useMemo(() => (pers ? pers.filter((x) => x && x.etat === 'envoye' && x.heure).map((x) => ({ id: x.cle, t: x.heure })) : null), [pers]));
  const programmes = new Set(programme && Array.isArray(programme.cibles) ? programme.cibles.map((c) => c.id) : []);
  const choisis = S.nouveaux.filter((x) => x.cochable && choix && choix.has(x.cle) && !programmes.has(x.id));
  const n = choisis.length;
  const porteOk = !porte;
  const basculer = (x) => { const s = new Set(choix || []); if (s.has(x.cle)) s.delete(x.cle); else if (n < PROGRAMME_MAX) s.add(x.cle); poserChoix(s); };
  const cochables = S.nouveaux.filter((x) => x.cochable && !programmes.has(x.id));
  const toutCoche = cochables.length > 0 && cochables.slice(0, PROGRAMME_MAX).every((x) => choix && choix.has(x.cle));
  // ── « Envoyé » relu : le nombre d'envoyés relus monte pendant que l'écran est ouvert ⇒ l'avion part du bouton.
  const nEnvoyes = S.envoyes.length;
  // Les envois RELUS (`envoye` de la file) ; un identifiant qui y entre pendant que l'écran est ouvert ⇒ l'avion.
  const relus = S.envoyes.filter((x) => x.etat === 'envoye').map((x) => x.id).sort().join(',');
  const avantN = React.useRef(null);
  const refBouton = React.useRef(null);
  const [vol, setVol] = React.useState(null);
  const [envoyeIci, setEnvoyeIci] = React.useState(false);
  React.useEffect(() => {
    // Le premier compte LU sert de base (jamais d'« Envoyé » à l'ouverture de l'écran) ; une lecture en cours ne compte pas.
    if (lecture) return undefined;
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

  // (26 déc.) L'ordinateur : recherche, période et statut ; ils cachent des rangées, jamais le choix déjà fait.
  const ordinateur = useOrdinateur();
  const [cherche, setCherche] = React.useState(''), [periode, setPeriode] = React.useState('tout'), [statut, setStatut] = React.useState('tous');
  const q = cherche.trim().toLowerCase(), jours = (PERIODES.find((p) => p[0] === periode) || [])[1];
  const garde = (x) => (!q || [x.pseudo, x.titre].some((v) => String(v || '').toLowerCase().includes(q)) || String(x.num || '').toLowerCase() === q) && (!jours || Number(x.recu) >= Date.now() - jours * 864e5);
  const nouveauxVus = statut === 'oui' ? [] : S.nouveaux.filter(garde), envoyesVus = statut === 'non' ? [] : S.envoyes.filter(garde);
  const cochablesVus = nouveauxVus.filter((x) => x.cochable && !programmes.has(x.id)).slice(0, PROGRAMME_MAX);
  const toutVuCoche = cochablesVus.length > 0 && cochablesVus.every((x) => choix && choix.has(x.cle));
  const filtre = !!(q || jours || statut !== 'tous');

  const compteNoeud = comptes.length > 1 ? (
    <div className="vmf-comptes" role="radiogroup" aria-label={tr('fp.comptes')} data-vmf-comptes="">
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

      {ordinateur ? <>
        <div className="vft-outils" data-vft-outils="">
          <input type="search" className="vft-cherche" value={cherche} onChange={(e) => setCherche(e.target.value)} placeholder={tr('fc.chercher')} aria-label={tr('fc.chercher')} data-vft-cherche=""/>
          <label className="vft-choix"><span>{tr('fc.f.depuis')}</span><select value={periode} onChange={(e) => setPeriode(e.target.value)} data-vft-periode="">{PERIODES.map(([k]) => <option key={k} value={k}>{tr(k === 'j3' ? 'mf.j3' : 'fc.f.d.' + k)}</option>)}</select></label>
          <label className="vft-choix"><span>{tr('mf.col.statut')}</span><select value={statut} onChange={(e) => setStatut(e.target.value)} data-vft-statut-choix="">{['tous', 'non', 'oui'].map((k) => <option key={k} value={k}>{tr('fc.f.e.' + k)}</option>)}</select></label>
          {filtre ? <button type="button" className="vft-lien" onClick={() => { setCherche(''); setPeriode('tout'); setStatut('tous'); }} data-vft-raz="">{tr('fc.f.raz')}</button> : null}
          {onToutVoir ? <button type="button" className="vft-bouton vmf-tout-voir" data-vmf-tout-voir="" onClick={onToutVoir}>{tr('mf.toutVoir')}</button> : null}
        </div>
        <div className="vft" data-vft="" data-vft-n={nouveauxVus.length + envoyesVus.length}>
          <div className="vft-tete">
            {cochablesVus.length ? <button type="button" role="checkbox" aria-checked={toutVuCoche ? 'true' : cochablesVus.some((x) => choix && choix.has(x.cle)) ? 'mixed' : 'false'} className="vft-tout" aria-label={tr(toutVuCoche ? 'mf.rienCocher' : 'mf.toutCocher')} title={tr(toutVuCoche ? 'mf.rienCocher' : 'mf.toutCocher')} data-vmf-tout-cocher={toutVuCoche ? 'non' : 'oui'}
              onClick={() => poserChoix(toutVuCoche ? new Set() : new Set(cochablesVus.map((x) => x.cle)))}><span className="vmf-case" aria-hidden="true"/></button> : <span/>}
            <span className="vft-col-quoi">{tr('mf.col.quoi')}</span><span>{tr('mf.col.statut')}</span><span>{tr('mf.col.quand')}</span><span/>
          </div>
          <div data-vmf-section="nouveaux">
            <div className="vft-groupe"><b>{tr('mf.nouveaux')}</b><span>{S.cochables || ''}</span></div>
            {lecture && !S.nouveaux.length ? <p className="vmf-vide" role="status">{tr('fc.site.lecture')}</p>
              : !nouveauxVus.length ? <p className="vmf-vide" data-vmf-passu={pasSu && !S.nouveaux.length ? '' : undefined} data-vmf-vide={pasSu ? undefined : 'nouveaux'}>{tr(S.nouveaux.length ? 'fc.videFiltre' : pasSu ? 'mf.pasSu' : 'mf.vide.nouveaux')}</p>
              : nouveauxVus.map((x) => <LigneTableau key={x.cle} x={x} coche={!!(choix && choix.has(x.cle))} onBasculer={() => basculer(x)} programme={programmes.has(x.id)} onSeul={porteOk ? () => { poserChoix(new Set([x.cle])); onEcrire(); } : null}/>)}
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
        {cochables.length > 1 ? <button type="button" className="sb-lien vmf-tout" data-vmf-tout-cocher={toutCoche ? 'non' : 'oui'}
          onClick={() => { if (toutCoche) poserChoix(new Set()); else poserChoix(new Set(cochables.slice(0, PROGRAMME_MAX).map((x) => x.cle))); }}>{tr(toutCoche ? 'mf.rienCocher' : 'mf.toutCocher')}</button> : null}
      </div>
      <div className="vmf-groupe" data-vmf-section="nouveaux">
        {lecture && !S.nouveaux.length ? [0, 1, 2].map((i) => <div key={i} className="vmf-rangee vmf-squelette" aria-hidden="true"><span className="vmf-sq-v"/><span className="vmf-texte"><span className="vmf-sq-l"/><span className="vmf-sq-l vmf-sq-court"/></span></div>)
          : pasSu && !S.nouveaux.length ? <p className="vmf-vide" data-vmf-passu="">{tr('mf.pasSu')}</p>
          : !S.nouveaux.length ? <p className="vmf-vide" data-vmf-vide="nouveaux">{tr('mf.vide.nouveaux')}</p>
          : S.nouveaux.map((x, i) => <div key={x.cle} className="vmf-entree" style={i < 12 ? { '--i': i } : undefined}><Rangee x={x} coche={!!(choix && choix.has(x.cle))} onBasculer={() => basculer(x)} porteOk={porteOk} programme={programmes.has(x.id)} reserve/></div>)}
      </div>
      {S.indispo ? <p className="vmf-note" data-vmf-indispo={S.indispo}>{tr('mf.indispo', { n: S.indispo })}</p> : null}

      <div className="vmf-section-tete">
        <h3 className="vmf-h">{tr('mf.envoyes')}<span className="vmf-h-n vmf-h-roule"><Roule n={nEnvoyes}/></span></h3>
      </div>
      <div className="vmf-groupe" data-vmf-section="envoyes">
        {!S.envoyes.length ? <p className="vmf-vide" data-vmf-vide="envoyes">{lecture ? '…' : tr('mf.vide.envoyes')}</p>
          : S.envoyes.map((x) => <Rangee key={x.cle} x={x} coche={false} onBasculer={() => {}} porteOk={false} programme={false}/>)}
      </div>
      {onToutVoir ? <button type="button" className="sb-lien vmf-tout-voir" data-vmf-tout-voir="" onClick={onToutVoir}>{tr('mf.toutVoir')}</button> : null}
      </>}

      {/* La barre du bas, au pouce : UN plein (« Envoyer à N personnes »), « Programmer » à côté. Fermée ⇒ visibles, éteints. */}
      <div className="vmf-barre" data-vmf-barre="" data-vmf-n={String(n)} data-vft-flotte={ordinateur ? (n || etatBouton !== 'pret' ? 'oui' : 'non') : undefined}>
        <span className="vmf-barre-sel" aria-live="polite">{ordinateur && n ? tr('mf.selCourt', { n }) + (n >= PROGRAMME_MAX ? ' · ' + tr('fc.sel.plein', { n: PROGRAMME_MAX }) : '') : n ? tr('mf.sel', { n }) : tr('mf.choisir')}</span>
        <Bouton variante="teinte" ajuste indisponible={!n} onClick={() => setProgOuvert(true)} attrs={{ 'data-vmf-programmer': String(n), 'data-vmf-permis': n ? 'oui' : 'non' }}>{n ? tr('mf.programmerN', { n }) : tr('mf.programmer')}</Bouton>
        <span ref={refBouton} className={'vmf-envoyer is-' + etatBouton} data-vmf-etat-bouton={etatBouton}>
          <Bouton variante="plein" ajuste indisponible={!porteOk || etatBouton === 'depot' || (!n && etatBouton !== 'envoye')} onClick={n ? onEcrire : () => {}} attrs={{ 'data-vmf-envoyer': String(n), 'data-vmf-permis': porteOk && n ? 'oui' : 'non' }}>
            <span className="vmf-env-lab" key={etatBouton}>
              {etatBouton === 'depot' ? <><span className="vmf-roue" aria-hidden="true"/>{tr('mf.depot')}</>
                : etatBouton === 'envoye' ? <><svg className="vmf-coche" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" pathLength="1"/></svg>{tr('mf.envoye')}</>
                : etatBouton === 'file' && !n ? tr('mf.enFile', { fait: envoi.fait, n: envoi.total })
                : n ? tr('mf.envoyerN', { n }) : tr('mf.envoyer')}
            </span>
          </Bouton>
        </span>
        {ordinateur && n ? <Bouton variante="texte" ajuste onClick={() => poserChoix(new Set())} attrs={{ 'data-vft-desel': '' }}>{tr('mf.desel')}</Bouton> : null}
      </div>
      {vol ? <Avion key={vol.k} depart={vol} onFin={finVol}/> : null}

      <Feuille ouverte={progOuvert} onFermer={() => setProgOuvert(false)} titre={tr('mf.prog.titre', { n })} attrs={{ 'data-vmf-feuille-programme': '' }}>
        <div className="vmf-prog">
          <p className="vmf-prog-regle">{tr('mf.prog.regle')}</p>
          <label className="vmf-prog-label" htmlFor="vmf-prog-texte">{tr('mf.prog.texte')}</label>
          <textarea id="vmf-prog-texte" className="vmf-prog-zone" rows={4} maxLength={2000} value={texte} onChange={(e) => setTexte(e.target.value)} placeholder={tr('mf.prog.modeles')} data-vmf-prog-texte=""/>
          <div className="vmf-prog-qui">{choisis.slice(0, 6).map((x) => <span key={x.cle} className="vmf-prog-p vrm-sensible">{x.pseudo || '—'}</span>)}{choisis.length > 6 ? <span className="vmf-prog-p">+{choisis.length - 6}</span> : null}</div>
          <Bouton variante="plein" indisponible={!n || progEnCours} onClick={async () => { setProgEnCours(true); try { const ok = await onProgrammer({ choisis, texte }); if (ok) { setProgOuvert(false); setTexte(''); } } finally { setProgEnCours(false); } }}
            attrs={{ 'data-vmf-prog-confirmer': String(n) }}>{tr('mf.prog.confirmer', { n })}</Bouton>
        </div>
      </Feuille>
    </section>
  );
}
