// ════════════════════════════════════════════════════════════════════════════
//  COMMUNAUTÉ → GROUPES, VERSION « PRO » (1er déc. 2026, migration 051)
//  Pour des accompagnements de plusieurs milliers de membres : la liste de mes
//  groupes, la page d'un groupe (chiffres clés · Membres · Classement · Analyses ·
//  Règles), la liste des membres PAGINÉE PAR LA BASE (recherche, filtres, tri, 50 par
//  page), la fiche d'un membre (ce qu'il partage, sa courbe, ses gestes), l'adhésion
//  côté membre (son partage, ce qu'il montre aux autres, les règles).
//  Tant que la 051 n'est pas appliquée (`non-installe`), l'onglet garde l'ancien
//  parcours (Accompagnement.jsx, 025) : rien n'est promis qui ne marche pas.
//  Garanties (dans la base) : propriétaire / coach / membre ; partage RIEN par défaut ;
//  rien d'un membre n'est montré aux autres sans SON interrupteur ; « — » jamais 0.
// ════════════════════════════════════════════════════════════════════════════
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Interrupteur as InterrupteurVRM } from '../natif/Interrupteur.jsx';
import { tr, date as dateLoc, dateRelative, monnaie, nombre } from '../i18n/index.js';
import { confirmer } from '../confirmer.js';   // (31 déc.) la feuille de VRM, jamais la boîte du navigateur
import { useLangue } from '../i18n/react.js';
import { EtatPanne } from '../composants/EtatPanne.jsx';
import Pourquoi from '../composants/PourquoiReplie.jsx';
import CreerGroupePro, { Logo, Invitation, NoteCommission, useMonParrainage } from './CreerGroupePro.jsx';
import { lienGroupe } from './lienGroupe.js';
import Annuaire, { ReglerFiche, SommeGroupe, LienCreateur, Banniere, useFiche } from './Annuaire.jsx';
import './annuaire.css';
import { ClassementGroupe, AnalysesGroupe, Courbe, Pastille, formatValeur } from './ClassementPro.jsx';
import { VueMembre } from './Accompagnement.jsx';
import { codeTape, CODE_RE, noterNiveau, publierPartage } from './accompagnement.js';
import { coucousLus } from './coucou.js';
import { erreurChamp, noterAnalysesPro, publierPro, clesCourbe, pointsCourbe, debutCle, periodeDe } from './groupesPro.js';

const NIVEAUX = ['rien', 'chiffres', 'detail'];
const pasSu = () => tr('gp.pasSu');
const ilYa = (x) => {
  const t = Date.parse(x || ''); if (!Number.isFinite(t)) return '';
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 60) return dateRelative(-Math.max(1, m), 'minute');
  if (m < 48 * 60) return dateRelative(-Math.round(m / 60), 'hour');
  return dateRelative(-Math.round(m / 1440), 'day');
};
const Chevron = () => <svg className="gp-chevron" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Retour = ({ onClick, libelle }) => <button type="button" className="gp-retour" onClick={onClick} data-gp-retour-liste>
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M10 3.5L5.5 8 10 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>{libelle}</button>;
const PuceRole = ({ role }) => <span className={'gp-puce-role ' + role} data-gp-role={role}>{tr('gp.role.' + role)}</span>;

function Feuille({ titre, sous, onFerme, FermeAuRetour, children, pied, data, large }) {
  return <div className="gp-voile" onClick={(e) => { if (e.target === e.currentTarget) onFerme(); }}>
    {FermeAuRetour ? <FermeAuRetour fermer={onFerme} /> : null}
    <div className={'gp-feuille' + (large ? ' gp-feuille-large' : '')} role="dialog" aria-modal="true" aria-label={titre} {...data}>
      <header className="gp-feuille-tete"><div>{sous ? <p className="gp-surtitre">{sous}</p> : null}<h2>{titre}</h2></div>
        <button type="button" className="gp-rond" onClick={onFerme} aria-label={tr('gp.fermer')}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg></button></header>
      <div className="gp-feuille-corps">{children}</div>
      {pied ? <footer className="gp-feuille-pied">{pied}</footer> : null}
    </div>
  </div>;
}

// ── LE CHOIX DU PARTAGE (texte de la 051 : « le propriétaire et les coachs ») ─
export function ChoixPartagePro({ valeur, onChange, desactive }) {
  return <fieldset className="gp-choix" data-gp-partage-choix={valeur}>
    <legend className="gp-champ-libelle">{tr('gp.partage.legende')}</legend>
    {NIVEAUX.map((k) => <label key={k} className={'gp-choix-carte' + (valeur === k ? ' pris' : '')}>
      <input type="radio" name="gp-partage" value={k} checked={valeur === k} disabled={desactive} onChange={() => onChange(k)} data-gp-niveau={k} />
      <span className="gp-choix-texte"><b>{tr('gp.partage.' + k + '.t')}</b><small>{tr('gp.partage.' + k + '.d')}</small></span>
    </label>)}
  </fieldset>;
}
function Interrupteur({ coche, onChange, titre, aide, desactive, data }) {
  return <label className="gp-bascule" {...data}>
    <span><b>{titre}</b><small>{aide}</small></span>
    <InterrupteurVRM actif={!!coche} disabled={desactive} onChange={(oui) => onChange(oui)} />
  </label>;
}

// ── LES MEMBRES (paginés par la base) ────────────────────────────────────────
const FILTRES = ['tous', 'attente', 'accepte', 'coachs', 'partagent', 'silencieux'];
const TAILLE = 50;
function Membres({ api, g, version, onMembre, onFait }) {
  useLangue();
  const [q, setQ] = useState(''), [qDiffere, setQDiffere] = useState('');
  const [filtre, setFiltre] = useState(g.attente > 0 ? 'attente' : 'tous'), [tri, setTri] = useState('recent'), [page, setPage] = useState(0);
  const [lu, setLu] = useState(undefined), [msg, setMsg] = useState(''), [occupe, setOccupe] = useState('');
  useEffect(() => { const t = setTimeout(() => { setQDiffere(q.trim()); setPage(0); }, 220); return () => clearTimeout(t); }, [q]);
  const lire = useCallback(async () => {
    const r = await api({ action: 'pro-membres', groupe: g.id, recherche: qDiffere, filtre, tri, page, taille: TAILLE });
    if (r.ok) { setLu(r); setMsg(''); } else { setLu((x) => (x ? x : null)); setMsg(r.message || pasSu()); }
  }, [api, g.id, qDiffere, filtre, tri, page]);
  useEffect(() => { lire(); }, [lire, version]);
  const decider = async (m, oui) => {
    setOccupe(m.id);
    const r = await api({ action: 'pro-decider', membre: m.id, oui });
    setOccupe('');
    onFait(r.ok ? tr(oui ? 'gp.m.accepteFait' : 'gp.m.refuseFait', { nom: m.nom }) : (r.message || pasSu()));
  };
  const compte = lu && lu.compte ? lu.compte : { accepte: g.membres, attente: g.attente, coachs: g.coachs, partagent: g.partagent };
  const nb = (k) => (k === 'tous' ? compte.accepte + compte.attente : k === 'accepte' ? compte.accepte : k === 'attente' ? compte.attente : k === 'coachs' ? compte.coachs : k === 'partagent' ? compte.partagent : Math.max(0, compte.accepte - compte.partagent));
  const de = lu ? lu.page * lu.taille + (lu.lignes.length ? 1 : 0) : 0, a = lu ? lu.page * lu.taille + lu.lignes.length : 0;
  return <div className="gp-membres" data-gp-membres={lu ? lu.total : ''}>
    <div className="gp-outils-liste">
      <label className="gp-recherche"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M13 13l4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        <span className="gp-sr">{tr('gp.m.chercher')}</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('gp.m.chercher')} maxLength={40} autoComplete="off" data-gp-chercher /></label>
      <label className="gp-tri-choix"><span className="gp-sr">{tr('gp.m.tri')}</span>
        <select value={tri} onChange={(e) => { setTri(e.target.value); setPage(0); }} data-gp-tri-membres>
          {['recent', 'nom', 'actif'].map((k) => <option key={k} value={k}>{tr('gp.m.tri.' + k)}</option>)}</select></label>
    </div>
    <div className="gp-puces" role="radiogroup" aria-label={tr('gp.m.filtre')}>
      {FILTRES.map((k) => <button key={k} type="button" role="radio" aria-checked={filtre === k} className={'gp-puce' + (filtre === k ? ' pris' : '')} onClick={() => { setFiltre(k); setPage(0); }} data-gp-filtre={k}>
        {tr('gp.m.f.' + k)}<span className="gp-puce-n">{nombre(nb(k))}</span></button>)}
    </div>
    {msg && <p className="gp-erreur gp-erreur-bloc" role="alert">{msg} <button type="button" className="gp-btn gp-btn-3 gp-petit" onClick={lire}>{tr('gp.reessayer')}</button></p>}
    {lu === undefined ? <div className="gp-squelette" role="status" aria-label={tr('gp.lecture')}><span /><span /><span /><span /></div>
      : lu === null ? null
      : lu.lignes.length === 0 ? <div className="gp-vide-bloc" data-gp-membres-vide><b>{qDiffere ? tr('gp.m.aucunTrouve', { q: qDiffere }) : tr('gp.m.aucun.' + filtre)}</b>{!qDiffere && filtre === 'tous' ? <p>{tr('gp.m.aucunAide')}</p> : null}</div>
      : <ul className="gp-liste" aria-label={tr('gp.m.liste')}>{lu.lignes.map((m) => <li key={m.id} className="gp-membre" data-gp-membre={m.id} data-gp-statut={m.statut} data-gp-partage={m.partage}>
        <button type="button" className="gp-rangee" onClick={() => onMembre(m)} aria-label={tr('gp.m.ouvrir', { nom: m.nom })} data-gp-membre-ouvrir>
          <Pastille nom={m.nom} />
          <span className="gp-rangee-texte"><b>{m.nom}</b>
            <small>{m.statut === 'attente' ? tr('gp.m.demandeIlYa', { quand: ilYa(m.demande_le) }) : <>
              {tr('gp.m.partage.' + m.partage)}{m.actif_le ? ' · ' + tr('gp.m.aJour', { quand: ilYa(m.actif_le) }) : ''}</>}</small></span>
          {m.role === 'coach' && m.statut === 'accepte' ? <PuceRole role="coach" /> : null}
          {m.statut === 'accepte' ? <Chevron /> : null}
        </button>
        {m.statut === 'attente' && <span className="gp-rangee-gestes">
          <button type="button" className="gp-btn gp-btn-2 gp-petit" disabled={occupe === m.id} onClick={() => decider(m, true)} data-gp-accepter>{tr('gp.m.accepter')}</button>
          <button type="button" className="gp-btn gp-btn-3 gp-petit" disabled={occupe === m.id} onClick={() => decider(m, false)} data-gp-refuser>{tr('gp.m.refuser')}</button>
        </span>}
      </li>)}</ul>}
    {lu && lu.total > TAILLE && <nav className="gp-pagination" aria-label={tr('gp.m.pagination')} data-gp-pagination={`${lu.page}/${lu.total}`}>
      <button type="button" className="gp-btn gp-btn-2 gp-petit" disabled={lu.page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))} data-gp-page-avant>{tr('gp.m.precedent')}</button>
      <span className="gp-num">{tr('gp.m.plage', { de: nombre(de), a: nombre(a), total: nombre(lu.total) })}</span>
      <button type="button" className="gp-btn gp-btn-2 gp-petit" disabled={a >= lu.total} onClick={() => setPage((p) => p + 1)} data-gp-page-apres>{tr('gp.m.suivant')}</button>
    </nav>}
  </div>;
}

// ── LA FICHE D'UN MEMBRE (vue de l'équipe) ───────────────────────────────────
function PerfResume({ vue }) {
  const P = periodeDe('mois');
  const p = vue && vue.perf && vue.perf.mois ? vue.perf.mois[P.cle] : null;
  if (!vue || !('perf' in vue)) return null;
  if (!vue.perf) return <p className="gp-aide" data-gp-perf="pas-publie">{tr('gp.fiche.perfPasPublie')}</p>;
  const benef = p && p[0] > 0 ? (p[1] - p[2]) / 100 : null, delai = p && p[3] >= 3 ? p[4] / 10 : null;
  return <dl className="gp-tuiles" data-gp-perf="lu">
    <div><dt>{tr('gp.fiche.benefMois')}</dt><dd className="gp-num">{benef == null ? '—' : monnaie(benef, 'EUR', { maximumFractionDigits: 0 })}</dd>
      <small>{p && p[0] > 0 ? tr('gp.fiche.surVentesConnues', { n: p[0] }) : tr('gp.cl.raison.cout')}</small></div>
    <div><dt>{tr('gp.fiche.delaiMois')}</dt><dd className="gp-num">{delai == null ? '—' : formatValeur('vitesse', delai)}</dd>
      <small>{p && p[3] >= 3 ? tr('gp.cl.ventesDatees', { n: p[3] }) : tr('gp.cl.raison.peu')}</small></div>
  </dl>;
}
function FicheMembre({ api, g, m, onFerme, onFait, FermeAuRetour }) {
  useLangue();
  const [vue, setVue] = useState(undefined), [msg, setMsg] = useState(''), [courbe, setCourbe] = useState(undefined), [occupe, setOccupe] = useState(false);
  const cles = useMemo(() => clesCourbe('mois'), []);
  useEffect(() => {
    api({ action: 'pro-vue', membre: m.id }).then((r) => { if (r.ok) setVue(r.vue); else { setVue(null); setMsg(r.message || pasSu()); } });
    if (m.statut === 'accepte' && m.partage !== 'rien') api({ action: 'pro-courbes', groupe: g.id, cles, membres: [m.id] }).then((r) => setCourbe(r.ok ? r.courbes : null));
    else setCourbe(null);
  }, [m.id]);
  const faire = async (corps, ok, ferme) => { setOccupe(true); const r = await api(corps); setOccupe(false); onFait(r.ok ? ok : (r.message || pasSu()), ferme && r.ok); };
  const proprio = g.role === 'proprietaire';
  const role = vue && vue.role ? vue.role : m.role;
  const serie = courbe && courbe.series[0] ? [{ id: m.id, nom: m.nom, points: pointsCourbe(courbe.series[0], cles, 'ventes', debutCle) }] : [];
  const med = courbe && courbe.mediane ? cles.map((cle, i) => ({ cle, v: courbe.mediane[i] ? courbe.mediane[i][0] : null })) : null;
  return <Feuille titre={m.nom} sous={tr('gp.fiche.sous', { groupe: g.nom })} onFerme={onFerme} FermeAuRetour={FermeAuRetour} large data={{ 'data-gp-fiche': m.id }}
    pied={<>
      {m.statut === 'attente' ? <>
        <button type="button" className="gp-btn gp-btn-3" disabled={occupe} onClick={() => faire({ action: 'pro-decider', membre: m.id, oui: false }, tr('gp.m.refuseFait', { nom: m.nom }), true)} data-gp-fiche-refuser>{tr('gp.m.refuser')}</button>
        <button type="button" className="gp-btn gp-btn-1" disabled={occupe} onClick={() => faire({ action: 'pro-decider', membre: m.id, oui: true }, tr('gp.m.accepteFait', { nom: m.nom }), true)} data-gp-fiche-accepter>{tr('gp.m.accepter')}</button>
      </> : <>
        {(proprio || role !== 'coach') && <button type="button" className="gp-btn gp-btn-danger" disabled={occupe}
          onClick={async () => { if ((await confirmer(tr('gp.fiche.retirerConfirmer', { nom: m.nom }), { ok: tr('gp.fiche.retirer'), danger: true }))) faire({ action: 'pro-retirer', membre: m.id }, tr('gp.fiche.retireFait', { nom: m.nom }), true); }} data-gp-fiche-retirer>{tr('gp.fiche.retirer')}</button>}
        {proprio && <button type="button" className="gp-btn gp-btn-2" disabled={occupe}
          onClick={() => faire({ action: 'pro-role', membre: m.id, role: role === 'coach' ? 'membre' : 'coach' }, tr(role === 'coach' ? 'gp.fiche.plusCoachFait' : 'gp.fiche.coachFait', { nom: m.nom }), true)} data-gp-fiche-role={role === 'coach' ? 'membre' : 'coach'}>
          {tr(role === 'coach' ? 'gp.fiche.retirerCoach' : 'gp.fiche.nommerCoach')}</button>}
      </>}
    </>}>
    <div className="gp-fiche-tete"><Pastille nom={m.nom} /><div><PuceRole role={m.statut === 'attente' ? 'attente' : role} />
      <small>{m.statut === 'attente' ? tr('gp.m.demandeIlYa', { quand: ilYa(m.demande_le) }) : tr('gp.fiche.membreDepuis', { date: dateLoc(Date.parse(m.decide_le || m.demande_le), { day: 'numeric', month: 'long', year: 'numeric' }) })}</small></div></div>
    {vue === undefined ? <div className="gp-squelette" role="status" aria-label={tr('gp.lecture')}><span /><span /></div>
      : vue === null ? <p className="gp-erreur gp-erreur-bloc" role="alert">{msg}</p>
      : <>
        <PerfResume vue={vue} />
        {serie.length > 0 && <Courbe cles={cles} series={serie} mediane={med} metrique="ventes" titre={tr('gp.cl.courbeVentes', { pas: tr('gp.cl.parSemaine') })} data={{ 'data-gp-fiche-courbe': '' }} />}
        <VueMembre vue={vue} pour="createur" />
      </>}
  </Feuille>;
}

// ── LES RÉGLAGES D'UN GROUPE (propriétaire) ──────────────────────────────────
function Reglages({ api, g, onFerme, onFait, FermeAuRetour }) {
  useLangue();
  const [v, setV] = useState({ nom: g.nom, description: g.description || '', visibilite: g.visibilite, regles: g.regles || '' });
  const [msg, setMsg] = useState(''), [occupe, setOccupe] = useState(false), [vu, setVu] = useState(false);
  const err = (c) => erreurChamp(c, v[c]);
  const ko = ['nom', 'description', 'regles'].find((c) => err(c));
  const enregistrer = async () => {
    setVu(true); if (ko) return;
    setOccupe(true); setMsg('');
    const r = await api({ action: 'pro-reglages', groupe: g.id, ...v });
    setOccupe(false);
    if (!r.ok) { setMsg(r.message || pasSu()); return; }
    onFait(tr('gp.reg.enregistre'), true);
  };
  const autre = async (action, question, fait, ok, danger = false) => { if (!(await confirmer(question, { ok, danger }))) return; const r = await api({ action, groupe: g.id }); onFait(r.ok ? fait : (r.message || pasSu()), r.ok); };
  const champ = (c, lib, max, multi, lignes) => <div className={'gp-champ' + (vu && err(c) ? ' gp-champ-ko' : '')}>
    <div className="gp-champ-tete"><label htmlFor={'gp-reg-' + c}>{lib}</label><span className="gp-compteur" aria-hidden="true">{Array.from(v[c]).length}/{max}</span></div>
    {multi ? <textarea id={'gp-reg-' + c} rows={lignes} value={v[c]} onChange={(e) => setV({ ...v, [c]: e.target.value })} aria-invalid={vu && err(c) ? 'true' : undefined} data-gp-reg={c} />
      : <input id={'gp-reg-' + c} value={v[c]} onChange={(e) => setV({ ...v, [c]: e.target.value })} aria-invalid={vu && err(c) ? 'true' : undefined} data-gp-reg={c} />}
    {vu && err(c) ? <p className="gp-erreur" role="alert">{tr('gp.err.' + err(c), { min: c === 'nom' ? 2 : 0, max })}</p> : null}
  </div>;
  return <Feuille titre={tr('gp.reg.titre')} sous={g.nom} onFerme={onFerme} FermeAuRetour={FermeAuRetour} large data={{ 'data-gp-reglages': g.id }}
    pied={<><button type="button" className="gp-btn gp-btn-3" onClick={onFerme}>{tr('gp.annuler')}</button>
      <button type="button" className="gp-btn gp-btn-1" disabled={occupe} onClick={enregistrer} data-gp-reg-enregistrer>{occupe ? tr('gp.unInstant') : tr('gp.enregistrer')}</button></>}>
    {champ('nom', tr('gp.creer.nom'), 60)}
    {champ('description', tr('gp.creer.description'), 500, true, 3)}
    <fieldset className="gp-choix"><legend className="gp-champ-libelle">{tr('gp.creer.acces')}</legend>
      {['invitation', 'public'].map((k) => <label key={k} className={'gp-choix-carte' + (v.visibilite === k ? ' pris' : '')}>
        <input type="radio" name="gp-reg-vis" checked={v.visibilite === k} onChange={() => setV({ ...v, visibilite: k })} data-gp-reg-acces={k} />
        <span className="gp-choix-texte"><b>{tr('gp.acces.' + k + '.t')}</b><small>{tr('gp.acces.' + k + '.d')}</small></span></label>)}
    </fieldset>
    {champ('regles', tr('gp.creer.regles'), 2000, true, 6)}
    {msg && <p className="gp-erreur gp-erreur-bloc" role="alert">{msg}</p>}
    <section className="gp-zone-danger" aria-labelledby="gp-danger-t"><h3 id="gp-danger-t" className="gp-champ-libelle">{tr('gp.reg.avance')}</h3>
      <div className="gp-danger-ligne"><div><b>{tr('gp.reg.nouveauCode')}</b><small>{tr('gp.reg.nouveauCodeAide')}</small></div>
        <button type="button" className="gp-btn gp-btn-2 gp-petit" onClick={() => autre('accomp-code', tr('gp.reg.nouveauCodeConfirmer'), tr('gp.reg.nouveauCodeFait'), tr('gp.reg.changer'))} data-gp-nouveau-code>{tr('gp.reg.changer')}</button></div>
      <div className="gp-danger-ligne"><div><b>{tr('gp.reg.fermer')}</b><small>{tr('gp.reg.fermerAide')}</small></div>
        <button type="button" className="gp-btn gp-btn-danger gp-petit" onClick={() => autre('accomp-fermer', tr('gp.reg.fermerConfirmer', { nom: g.nom }), tr('gp.reg.fermeFait', { nom: g.nom }), tr('gp.reg.fermerBouton'), true)} data-gp-fermer-groupe>{tr('gp.reg.fermerBouton')}</button></div>
    </section>
  </Feuille>;
}

// ── LA PAGE D'UN GROUPE (propriétaire ou coach) ──────────────────────────────
const ONGLETS_EQUIPE = ['membres', 'classement', 'analyses', 'regles'];
// Le lien d'invitation, encadré sur la page du groupe à l'ordinateur (au téléphone : « Inviter », comme avant).
function LienDuGroupe({ g, headers, createur, onToast }) {
  const p = useMonParrainage(headers, createur);
  const lien = lienGroupe(g.code, p ? p.code : '');
  const copier = async () => { let ok = true; try { await navigator.clipboard.writeText(lien); } catch (_) { ok = false; } onToast(ok ? tr('gp.inv.lienCopie') : lien); };
  return <section className="rc-lien" aria-label={tr('gp.inv.lien')} data-gp-lien-page={g.id}>
    <div className="rc-lien-ligne"><span className="rc-lien-titre">{tr(createur ? 'rc.lien.titre' : 'gp.inv.lien')}</span><output className="rc-lien-adresse" data-gp-lien-adresse="">{p === undefined ? '…' : lien.replace(/^https?:\/\//, '')}</output>
      <button type="button" className="gp-btn gp-btn-2" disabled={p === undefined} onClick={copier} aria-label={tr('rc.lien.copier')} data-gp-lien-page-copier>{tr('gp.copier')}</button></div>
    <NoteCommission p={p} />
  </section>;
}
function PageGroupe({ api, headers, onToast, g, photo, onRetour, onFeuille, version }) {
  useLangue();
  const [onglet, setOnglet] = useState('membres');
  const proprio = g.role === 'proprietaire';
  const [f] = useFiche(api, g.id, version);   // (26 déc.) la fiche (081) ; 'non-installe' ⇒ la page d'avant, rien de promis
  const fiche = f && typeof f === 'object' ? f : null;
  return <article className="gp-page" data-gp-page={g.id} data-gp-role-moi={g.role}>
    <Retour onClick={onRetour} libelle={tr('cs.o.groupes')} />
    <header className="gp-page-tete">
      <Logo photo={(fiche && fiche.photo) || photo} nom={g.nom} taille="l" />
      <div className="gp-page-titre">
        <p className="gp-surtitre" data-cm-portee-titre="groupe">{tr('cs.ceGroupe')}</p>
        <h2>{g.nom}</h2>
        <p><span data-gp-acces-page={g.visibilite}>{tr('gp.acces.' + g.visibilite + '.t')}</span><PuceRole role={g.role} /></p>
      </div>
      <div className="gp-page-actions">
        <button type="button" className="gp-btn gp-btn-2" onClick={() => onFeuille({ type: 'inviter', g })} data-gp-inviter>{tr('gp.inv.bouton')}</button>
        {proprio && fiche ? <button type="button" className="gp-btn gp-btn-2" onClick={() => onFeuille({ type: 'fiche', g, fiche })} data-gp-fiche-regler>{tr('ra.regler')}</button> : null}
        {proprio && <button type="button" className="gp-rond" onClick={() => onFeuille({ type: 'reglages', g })} aria-label={tr('gp.reg.titre')} data-gp-reglages-ouvrir>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="5" cy="12" r="1.6" fill="currentColor" /><circle cx="12" cy="12" r="1.6" fill="currentColor" /><circle cx="19" cy="12" r="1.6" fill="currentColor" /></svg></button>}
      </div>
    </header>
    {fiche && fiche.banniere ? <img className="ra-banniere ra-banniere-seule" src={fiche.banniere} alt="" /> : null}
    {g.description ? <p className="gp-page-description">{g.description}</p> : null}
    {fiche ? <LienCreateur lien={fiche.lien} partenaire={fiche.partenaire} /> : null}
    <dl className="gp-kpi" data-gp-kpi>
      <div><dt>{tr('gp.kpi.membres')}</dt><dd className="gp-num" data-gp-kpi-membres={g.membres}>{nombre(g.membres)}</dd><small>{tr('gp.kpi.plafond', { n: nombre(g.plafond) })}</small></div>
      <div><dt>{tr('gp.kpi.partagent')}</dt><dd className="gp-num">{nombre(g.partagent)}</dd><small>{g.membres ? tr('gp.kpi.pct', { n: Math.round((g.partagent / g.membres) * 100) }) : '—'}</small></div>
      <div className={g.attente ? 'gp-kpi-geste' : ''}><dt>{tr('gp.kpi.attente')}</dt><dd className="gp-num" data-gp-kpi-attente={g.attente}>{nombre(g.attente)}</dd>
        {/* (19 déc., doublons) Plus de « Traiter » : il menait à l'onglet Membres, juste en dessous (deux chemins vers le même endroit). */}
        <small>{g.attente ? tr('cs.aTraiter') : tr('gp.kpi.rienAttente')}</small></div>
      <div><dt>{tr('gp.kpi.coachs')}</dt><dd className="gp-num">{nombre(g.coachs)}</dd><small>{proprio ? tr('gp.kpi.coachsAide') : ' '}</small></div>
    </dl>
    <LienDuGroupe g={g} headers={headers} createur={proprio} onToast={onToast} />
    {fiche ? <SommeGroupe somme={fiche.somme} membres={fiche.membres} /> : null}
    <div className="gp-onglets" role="tablist" aria-label={g.nom}>
      {ONGLETS_EQUIPE.map((k) => <button key={k} type="button" role="tab" id={'gp-t-' + k} aria-selected={onglet === k} aria-controls={'gp-p-' + k} className={'gp-onglet' + (onglet === k ? ' pris' : '')} onClick={() => setOnglet(k)} data-gp-onglet={k}>{tr('gp.onglet.' + k)}</button>)}
    </div>
    <section role="tabpanel" id={'gp-p-' + onglet} aria-labelledby={'gp-t-' + onglet} className="gp-panneau">
      {onglet === 'membres' && <Membres api={api} g={g} version={version} onMembre={(m) => onFeuille({ type: 'membre', g, m })} onFait={(t) => onFeuille({ type: 'fait', t })} />}
      {onglet === 'classement' && <ClassementGroupe api={api} groupe={g.id} role={g.role} />}
      {onglet === 'analyses' && <AnalysesGroupe api={api} groupe={g.id} />}
      {onglet === 'regles' && <Regles texte={g.regles} proprio={proprio} />}
    </section>
  </article>;
}
function Regles({ texte, proprio }) {
  return <div className="gp-regles" data-gp-regles={texte ? 'oui' : 'non'}>
    {texte ? <div className="gp-regles-texte">{texte}</div> : <div className="gp-vide-bloc"><b>{tr('gp.regles.aucune')}</b>{proprio ? <p>{tr('gp.regles.aucuneAide')}</p> : null}</div>}
    {/* (19 déc., doublons) Plus de « Modifier les règles » ici : le « ⋯ » du groupe (Réglages) les modifie déjà. */}
  </div>;
}

// ── MON ADHÉSION (côté membre) ───────────────────────────────────────────────
function PageAdhesion({ api, a, photo, onRetour, onFait, version = 0 }) {
  useLangue();
  const [f, relireFiche] = useFiche(api, a.groupe, version);
  const fiche = f && typeof f === 'object' ? f : null;
  // (26 déc.) « Visible pour tout le monde » : SA réponse, à part de « dans mon groupe ». Elle a besoin de ses chiffres partagés : dit et demandé d'abord.
  const pourTous = async (oui) => {
    if (oui && a.partage === 'rien') { if (!(await confirmer(tr('ra.acc.partageAussi'), { ok: tr('pm.partager') }))) return; const p = await api({ action: 'accomp-partage', adhesion: a.id, partage: 'chiffres' }); if (!p.ok) { onFait(p.message || pasSu()); return; } onFait('', p.niveau); }
    setOccupe(true); const r = await api({ action: 'ann-accord', adhesion: a.id, tous: oui }); setOccupe(false);
    onFait(r.ok ? tr(oui ? 'ra.acc.ouiFait' : 'ra.acc.nonFait') : (r.message || pasSu())); relireFiche();
  };
  const accepte = a.statut === 'accepte' && !a.ferme;
  const [onglet, setOnglet] = useState(accepte ? 'classement' : 'partage');
  const [occupe, setOccupe] = useState(false);
  const changer = async (p) => { if (p === a.partage) return; setOccupe(true); const r = await api({ action: 'accomp-partage', adhesion: a.id, partage: p }); setOccupe(false);
    onFait(r.ok ? tr(p === 'rien' ? 'gp.a.partageRienFait' : 'gp.a.partageFait') : (r.message || pasSu()), r.ok ? r.niveau : undefined); };
  const vitrine = async (cl, an) => { setOccupe(true); const r = await api({ action: 'pro-vitrine', adhesion: a.id, classement: cl, analyses: an }); setOccupe(false);
    onFait(r.ok ? tr('gp.a.vitrineFait') : (r.message || pasSu())); };
  const quitter = async () => { if (!(await confirmer(tr('gp.a.quitterConfirmer', { nom: a.nom }), { ok: tr('gp.a.quitter'), danger: true }))) return; const r = await api({ action: 'accomp-quitter', adhesion: a.id }); onFait(r.ok ? tr('gp.a.quitteFait', { nom: a.nom }) : (r.message || pasSu()), undefined, true); };
  const onglets = accepte ? ['classement', 'analyses', 'partage', 'regles'] : ['partage', 'regles'];
  return <article className="gp-page" data-gp-adhesion={a.id} data-gp-statut={a.ferme ? 'ferme' : a.statut}>
    <Retour onClick={onRetour} libelle={tr('cs.o.groupes')} />
    <header className="gp-page-tete">
      <Logo photo={(fiche && fiche.photo) || photo} nom={a.nom} taille="l" />
      <div className="gp-page-titre"><p className="gp-surtitre" data-cm-portee-titre="groupe">{tr('cs.ceGroupe')}</p><h2>{a.nom}</h2>
        <p>{tr('gp.a.par', { nom: a.createur })} · {tr('gp.a.membres', { n: a.membres })} · <PuceRole role={a.ferme ? 'ferme' : a.statut === 'attente' ? 'attente' : a.role} /></p></div>
    </header>
    {fiche && fiche.banniere ? <img className="ra-banniere ra-banniere-seule" src={fiche.banniere} alt="" /> : null}
    {fiche && accepte ? <><LienCreateur lien={fiche.lien} partenaire={fiche.partenaire} /><SommeGroupe somme={fiche.somme} membres={fiche.membres} /></> : null}
    {a.statut === 'attente' && <p className="gp-bandeau" role="status" data-gp-attente>{tr('gp.a.attente', { nom: a.createur })}</p>}
    <div className="gp-onglets" role="tablist" aria-label={a.nom}>
      {onglets.map((k) => <button key={k} type="button" role="tab" id={'gp-ta-' + k} aria-selected={onglet === k} aria-controls={'gp-pa-' + k} className={'gp-onglet' + (onglet === k ? ' pris' : '')} onClick={() => setOnglet(k)} data-gp-onglet={k}>{tr('gp.onglet.' + k)}</button>)}
    </div>
    <section role="tabpanel" id={'gp-pa-' + onglet} aria-labelledby={'gp-ta-' + onglet} className="gp-panneau">
      {onglet === 'classement' && <ClassementGroupe api={api} groupe={a.groupe} role="membre" />}
      {onglet === 'analyses' && <AnalysesGroupe api={api} groupe={a.groupe} />}
      {onglet === 'regles' && <Regles texte={a.regles} />}
      {onglet === 'partage' && <div className="gp-partage">
        <ChoixPartagePro valeur={a.partage} onChange={changer} desactive={occupe || a.ferme} />
        {accepte && <div className="gp-carte-bloc">
          <h3 className="gp-champ-libelle">{tr('gp.a.vitrineTitre')}</h3>
          <Interrupteur coche={a.classement} desactive={occupe} onChange={(x) => vitrine(x, a.analyses)} titre={tr(fiche ? 'ra.acc.groupe.t' : 'gp.a.vitrineClassement')} aide={tr(fiche ? 'ra.acc.groupe.d' : 'gp.a.vitrineClassementAide')} data={{ 'data-gp-vitrine-classement': a.classement ? 'oui' : 'non' }} />
          {fiche ? <Interrupteur coche={fiche.accord_tous} desactive={occupe} onChange={pourTous} titre={tr('ra.acc.tous.t')} aide={tr('ra.acc.tous.d')} data={{ 'data-ann-accord': fiche.accord_tous ? 'oui' : 'non' }} /> : null}
          <Interrupteur coche={a.analyses} desactive={occupe} onChange={(x) => vitrine(a.classement, x)} titre={tr('gp.a.vitrineAnalyses')} aide={tr('gp.a.vitrineAnalysesAide')} data={{ 'data-gp-vitrine-analyses': a.analyses ? 'oui' : 'non' }} />
          {a.classement && a.partage === 'rien' ? <p className="gp-aide" data-gp-vitrine-sans-partage>{tr('gp.a.vitrineSansPartage')}</p> : null}
        </div>}
        <div className="gp-rangee-btn gp-fin">
          <button type="button" className="gp-btn gp-btn-danger" onClick={quitter} data-gp-quitter>{tr(a.statut === 'attente' ? 'gp.a.annulerDemande' : 'gp.a.quitter')}</button>
        </div>
      </div>}
    </section>
  </article>;
}

// ── REJOINDRE (code ou lien) ─────────────────────────────────────────────────
function Rejoindre({ api, prenom, codeInitial = '', parraine = false, onFait, onFerme, FermeAuRetour }) {
  useLangue();
  const [code, setCode] = useState(codeInitial), [apercu, setApercu] = useState(null);
  const [nom, setNom] = useState(String(prenom || '').slice(0, 40)), [partage, setPartage] = useState('rien');
  const [msg, setMsg] = useState(''), [occupe, setOccupe] = useState(false), [vu, setVu] = useState(false);
  const voir = async (c) => {
    const t = codeTape(c); if (!CODE_RE.test(t)) { setMsg(tr('gp.rej.codeForme')); return; }
    setOccupe(true); setMsg('');
    const r = await api({ action: 'pro-apercu', code: t });
    setOccupe(false);
    if (!r.ok) { setMsg(r.message || pasSu()); return; }
    setApercu({ ...r, code: t });
  };
  useEffect(() => { if (codeInitial) voir(codeInitial); }, []);
  const errNom = erreurChamp('moi', nom);
  const demander = async () => {
    setVu(true); if (errNom) return;
    setOccupe(true); setMsg('');
    const r = await api({ action: 'pro-demander', code: apercu.code, nom: nom.trim(), partage });
    setOccupe(false);
    if (!r.ok) { setMsg(r.message || pasSu()); return; }
    onFait(r);
  };
  const deja = apercu && (apercu.createur_moi || apercu.statut === 'attente' || apercu.statut === 'accepte');
  return <Feuille titre={apercu ? apercu.nom : tr('gp.rej.titre')} sous={apercu ? tr('gp.rej.sous', { nom: apercu.createur, n: apercu.membres }) : ''} onFerme={onFerme} FermeAuRetour={FermeAuRetour} data={{ 'data-gp-rejoindre': apercu ? apercu.code : '' }}
    pied={!apercu ? <button type="button" className="gp-btn gp-btn-1" disabled={occupe || !code.trim()} onClick={() => voir(code)} data-gp-rej-voir>{occupe ? tr('gp.unInstant') : tr('gp.continuer')}</button>
      : deja ? <button type="button" className="gp-btn gp-btn-2" onClick={onFerme}>{tr('gp.fermer')}</button>
      : <button type="button" className="gp-btn gp-btn-1" disabled={occupe} onClick={demander} data-gp-rej-demander>{occupe ? tr('gp.unInstant') : tr(apercu.visibilite === 'public' ? 'gp.rej.entrer' : 'gp.rej.demander')}</button>}>
    {!apercu ? <form onSubmit={(e) => { e.preventDefault(); voir(code); }}>
      <div className="gp-champ"><div className="gp-champ-tete"><label htmlFor="gp-rej-code">{tr('gp.rej.code')}</label></div>
        <input id="gp-rej-code" value={code} maxLength={12} autoCapitalize="characters" autoComplete="off" onChange={(e) => setCode(e.target.value)} placeholder="ABCD-2345" className="gp-mono" data-gp-rej-code />
        <p className="gp-aide">{tr('gp.rej.codeAide')}</p></div>
    </form> : <>
      {apercu.description ? <p className="gp-page-description">{apercu.description}</p> : null}
      <p className="gp-bandeau" data-gp-rej-acces={apercu.visibilite}>{tr('gp.rej.acces.' + (apercu.visibilite || 'invitation'))}</p>
      {/* (26 déc.) Dit clairement au nouveau : le lien du créateur porte aussi son parrainage. */}
      {parraine && !apercu.createur_moi ? <p className="gp-bandeau" data-gp-rej-commission="">{tr('rc.rej.commission', { nom: apercu.createur })}</p> : null}
      {apercu.regles ? <details className="gp-repli" open><summary>{tr('gp.rej.regles')}</summary><div className="gp-regles-texte">{apercu.regles}</div></details> : null}
      {apercu.createur_moi ? <p className="gp-bandeau">{tr('gp.rej.soi')}</p> : deja ? <p className="gp-bandeau">{tr(apercu.statut === 'attente' ? 'gp.rej.dejaDemande' : 'gp.rej.dejaMembre')}</p> : <>
        <div className={'gp-champ' + (vu && errNom ? ' gp-champ-ko' : '')}><div className="gp-champ-tete"><label htmlFor="gp-rej-nom">{tr('gp.creer.moi')}<span className="gp-requis" aria-hidden="true"> *</span></label></div>
          <input id="gp-rej-nom" value={nom} maxLength={40} onChange={(e) => setNom(e.target.value)} aria-invalid={vu && errNom ? 'true' : undefined} data-gp-rej-nom />
          {vu && errNom ? <p className="gp-erreur" role="alert">{tr('gp.err.' + errNom, { min: 2, max: 40 })}</p> : <p className="gp-aide">{tr('gp.rej.nomAide')}</p>}</div>
        <ChoixPartagePro valeur={partage} onChange={setPartage} />
      </>}
    </>}
    {msg && <p className="gp-erreur gp-erreur-bloc" role="alert" data-gp-msg>{msg}</p>}
  </Feuille>;
}

// ── L'ONGLET ─────────────────────────────────────────────────────────────────
// (19 déc.) `autres` : les groupes à code (020) déjà là, rangés SOUS la liste (jamais sous la page d'un groupe).
export default function GroupesPro({ api, headers, prenom = '', codeLien = '', portail, FermeAuRetour, onToast, repli, autres = null, nAutres = 0, onPage, parraine = false, onLienTraite = null }) {
  useLangue();
  const [etat, setEtat] = useState('charge'), [msg, setMsg] = useState('');
  const [d, setD] = useState(null), [cc, setCc] = useState(undefined);
  const [vue, setVue] = useState(null);         // null · { type: 'groupe' | 'adhesion', id }
  const [feuille, setFeuille] = useState(codeLien ? { type: 'rejoindre', code: codeLien } : null);
  const [version, setVersion] = useState(0);
  const vivant = useRef(true);
  const lire = useCallback(async (discret) => {
    const r = await api({ action: 'pro-lire' });
    if (!vivant.current) return;
    if (r.ok && r.pro) {
      setD(r.pro); setEtat('lu');
      noterNiveau(r.pro.niveau); noterAnalysesPro(r.pro.analyses);
      if (r.pro.niveau >= 1) publierPartage(headers, { publie: r.pro.publie || null });
      if (r.pro.niveau >= 1 || r.pro.analyses) publierPro(headers, { publie: r.pro.publie || null });
      return;
    }
    if (discret && d) { setMsg(r.message || pasSu()); return; }
    setEtat(r.erreur === 'non-installe' ? 'non-installe' : r.erreur === 'abonnement' ? 'abonnement' : 'pas-su'); setMsg(r.message || pasSu());
  }, [api, headers, d]);
  const lireHabillage = useCallback(async () => {
    const r = await api({ action: 'accomp-coucou-lire' });
    if (!vivant.current) return;
    const lu = r.ok ? coucousLus(r.coucou) : null;
    setCc(lu || (r.erreur === 'non-installe' ? 'non-installe' : 'pas-su'));
  }, [api]);
  useEffect(() => { vivant.current = true; lire(); lireHabillage(); return () => { vivant.current = false; }; }, []);
  const fait = (t, niveau, retour) => { if (t) onToast(t); if (niveau !== undefined) noterNiveau(niveau); if (retour) setVue(null); setVersion((x) => x + 1); lire(true); lireHabillage(); };
  const photoDe = (gid) => (cc && typeof cc === 'object' ? ((cc.groupes || []).find((x) => x.groupe === gid) || {}).photo || '' : '');
  const fermer = () => setFeuille(null);
  const surFeuille = (f) => { if (f.type === 'fait') { fait(f.t); return; } setFeuille(f); };

  // (19 déc.) La page d'un groupe le dit à l'écran : le choix « Revendeurs · Mes groupes » s'efface (le retour suffit).
  const surPage = !!(vue && d && (vue.type === 'groupe' ? (d.equipe || []).some((x) => x.id === vue.id) : (d.rejoints || []).some((x) => x.id === vue.id)));
  useEffect(() => { if (onPage) onPage(surPage); }, [surPage]);
  useEffect(() => () => { if (onPage) onPage(false); }, []);
  if (etat === 'non-installe') return repli;
  if (etat === 'charge') return <div className="gp-squelette" role="status" aria-label={tr('gp.lecture')} data-gp="charge"><span /><span /><span /></div>;
  if (etat === 'pas-su') return <EtatPanne data-gp={etat} quoi={tr('gp.tesGroupes')} raison={msg || pasSu()} onReessayer={() => lire()} />;
  if (etat === 'abonnement') return <div className="gp-vide-bloc" data-gp={etat}><b>{tr('gp.abonnement')}</b><p>{tr('gp.abonnementAide')}</p></div>;

  const groupe = vue && vue.type === 'groupe' ? d.equipe.find((x) => x.id === vue.id) : null;
  const adhesion = vue && vue.type === 'adhesion' ? d.rejoints.find((x) => x.id === vue.id) : null;
  const feuilles = <>
    {feuille && feuille.type === 'creer' && portail(<CreerGroupePro api={api} headers={headers} prenom={prenom} photoPossible={!!(cc && typeof cc === 'object')} FermeAuRetour={FermeAuRetour} onToast={onToast}
      onFerme={fermer} onCree={() => { lire(true); lireHabillage(); }} onOuvrir={(id) => setVue({ type: 'groupe', id })} />)}
    {feuille && feuille.type === 'inviter' && portail(<Feuille titre={tr('gp.inv.titre')} sous={feuille.g.nom} onFerme={fermer} FermeAuRetour={FermeAuRetour} data={{ 'data-gp-feuille': 'inviter' }}>
      <Invitation g={feuille.g} onToast={onToast} headers={headers} createur={feuille.g.role === 'proprietaire'} /></Feuille>)}
    {feuille && feuille.type === 'fiche' && portail(<Feuille titre={tr('ra.regler')} sous={feuille.g.nom} onFerme={fermer} FermeAuRetour={FermeAuRetour} large data={{ 'data-gp-feuille': 'fiche' }}>
      <ReglerFiche api={api} g={feuille.g} fiche={feuille.fiche} onFait={(t) => { fermer(); fait(t); }} /></Feuille>)}
    {feuille && feuille.type === 'reglages' && portail(<Reglages api={api} g={feuille.g} FermeAuRetour={FermeAuRetour} onFerme={fermer} onFait={(t, ok) => { if (ok) fermer(); fait(t); }} />)}
    {feuille && feuille.type === 'membre' && portail(<FicheMembre api={api} g={feuille.g} m={feuille.m} FermeAuRetour={FermeAuRetour} onFerme={fermer} onFait={(t, ferme) => { if (ferme) fermer(); fait(t); }} />)}
    {feuille && feuille.type === 'rejoindre' && portail(<Rejoindre api={api} prenom={prenom} codeInitial={feuille.code} parraine={parraine && feuille.code === codeLien} FermeAuRetour={FermeAuRetour} onFerme={() => { if (feuille.code && onLienTraite) onLienTraite(); fermer(); }}
      onFait={(r) => { if (onLienTraite) onLienTraite(); fermer(); fait(r.deja ? tr('gp.rej.dejaDedans') : r.statut === 'accepte' ? tr('gp.rej.entreFait', { nom: r.nom }) : tr('gp.rej.demandeFaite', { nom: r.nom })); }} />)}
  </>;
  if (groupe) return <div className="gp" data-gp="lu">
    <PageGroupe api={api} headers={headers} onToast={onToast} g={groupe} photo={photoDe(groupe.id)} version={version} onRetour={() => setVue(null)} onFeuille={surFeuille} />{feuilles}</div>;
  if (adhesion) return <div className="gp" data-gp="lu">
    <PageAdhesion api={api} version={version} a={adhesion} photo={photoDe(adhesion.groupe)} onRetour={() => setVue(null)} onFait={fait} />{feuilles}</div>;

  if (vue && vue.type === 'annuaire') return <div className="gp" data-gp="annuaire"><Annuaire api={api} prenom={prenom} onRetour={() => setVue(null)} onToast={onToast} onDemande={() => lire(true)} />{feuilles}</div>;

  const aucun = d.equipe.length === 0 && d.rejoints.length === 0 && !nAutres;
  const aValider = d.equipe.reduce((s, g) => s + (Number(g.attente) || 0), 0);
  return <div className="gp" data-gp="lu" data-gp-equipe={d.equipe.length} data-gp-rejoints={d.rejoints.length}>
    <div className="gp-accueil-tete">
      <div><p className="gp-aide gp-sous-ecran">{aucun ? tr('gp.sousVide') : aValider ? tr('gp.sousAValider', { n: aValider }) : tr('gp.sous')}</p></div>
      <div className="gp-rangee-btn">
        <button type="button" className="gp-btn gp-btn-2" onClick={() => setVue({ type: 'annuaire' })} data-gp-annuaire>{tr('ra.ouvrir')}</button>
        <button type="button" className="gp-btn gp-btn-2" onClick={() => setFeuille({ type: 'rejoindre', code: '' })} data-gp-rejoindre>{tr('gp.rejoindre')}</button>
        <button type="button" className="gp-btn gp-btn-1" onClick={() => setFeuille({ type: 'creer' })} data-gp-creer>{tr('gp.creer')}</button>
      </div>
    </div>
    {msg && <p className="gp-erreur gp-erreur-bloc" role="status">{msg}</p>}
    {aucun ? <div className="gp-vide-bloc gp-vide-grand" data-gp-vide>
      <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true"><circle cx="17" cy="18" r="6" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="33" cy="20" r="5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M6 38c1.5-6 6-9 11-9s9.5 3 11 9M28 37c1-4.5 4-7 7.5-7S42 32.5 43 37" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      <b>{tr('gp.vide.titre')}</b><p>{tr('gp.vide.texte')}</p></div> : null}
    {d.equipe.length > 0 && <section className="gp-section" aria-labelledby="gp-anime-t">
      <h3 id="gp-anime-t" className="gp-section-titre">{tr('gp.anime')}</h3>
      <ul className="gp-liste">{d.equipe.map((g) => <li key={g.id} data-gp-groupe={g.id}>
        <button type="button" className="gp-rangee" onClick={() => setVue({ type: 'groupe', id: g.id })} data-gp-groupe-ouvrir>
          <Logo photo={photoDe(g.id)} nom={g.nom} taille="m" />
          <span className="gp-rangee-texte"><b>{g.nom}</b><small>{tr('gp.ligneGroupe', { n: g.membres })} · {tr('gp.acces.' + g.visibilite + '.t')}</small></span>
          {g.attente > 0 ? <span className="gp-compte-geste" data-gp-a-valider={g.attente}>{tr('gp.aValider', { n: g.attente })}</span> : <PuceRole role={g.role} />}
          <Chevron />
        </button></li>)}</ul>
    </section>}
    {d.rejoints.length > 0 && <section className="gp-section" aria-labelledby="gp-rejoints-t">
      <h3 id="gp-rejoints-t" className="gp-section-titre">{tr('gp.rejoints')}</h3>
      <ul className="gp-liste">{d.rejoints.map((a) => <li key={a.id} data-gp-rejoint={a.id}>
        <button type="button" className="gp-rangee" onClick={() => setVue({ type: 'adhesion', id: a.id })} data-gp-rejoint-ouvrir>
          <Logo photo={photoDe(a.groupe)} nom={a.nom} taille="m" />
          <span className="gp-rangee-texte"><b>{a.nom}</b><small>{tr('gp.a.par', { nom: a.createur })} · {tr('gp.a.partageCourt.' + a.partage)}</small></span>
          <PuceRole role={a.ferme ? 'ferme' : a.statut === 'attente' ? 'attente' : a.role} />
          <Chevron />
        </button></li>)}</ul>
    </section>}
    {autres}
    <p className="gp-aide gp-pied-note">{tr('gp.piedNote')} <Pourquoi>{tr('gp.piedPourquoi')}</Pourquoi></p>
    {feuilles}
  </div>;
}
