// ════════════════════════════════════════════════════════════════════════════
//  GROUPES → « TU AUTORISES VRM À PARTAGER TES VENTES ET TES ACHATS AVEC LE
//  PROPRIÉTAIRE ? » (19 déc. 2026, brouillon 070)
//  · `FeuilleConsentement` : à l'entrée dans un groupe (code ou lien) et quand le
//    propriétaire a changé — le propriétaire NOMMÉ, ce qui part, ce qui ne part
//    JAMAIS, les réglages (liste ou chiffres seulement, informations et marques
//    cachées) avec leurs valeurs par défaut dites AVANT, deux choix égaux ;
//  · `CartePartage` : sur la page du groupe du membre — l'état, « Réglages »,
//    « Arrêter le partage » (coupé tout de suite par la base) ;
//  · `SuiviMembres` : l'onglet « Suivi » du propriétaire — une rangée par membre
//    (ses chiffres clés, la flèche de tendance) ; « Ne partage pas » dit tel quel ;
//  · `Progression` / `MaProgression` : le bloc « l'évolution », la règle de
//    « Mes chiffres » (src/communaute/partageGroupe.js → src/statsVendeur.js).
//  Aucune règle ici ; chaque valeur porte un data-* pour le banc.
// ════════════════════════════════════════════════════════════════════════════
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { tr, nombre, date as dateLoc } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { montant } from '../format.js';
import Pourquoi from '../composants/PourquoiReplie.jsx';
import { CHAMPS, DEFAUT, PARTAGE_OUI, PARTAGE_JAMAIS, VERSION_TEXTE, MARQUE_RE, normMarque, progression, appliquerMasques,
  mesVentes, mesAchats, noterPartageActif, publierPartageGroupe, CLE_RELEVE_PROGRESSION } from './partageGroupe.js';
import './groupes.css';

const eur = (v) => (v == null ? '—' : montant(v, { centimes: Math.abs(v) >= 100 ? 'jamais' : 'auto' }));
const initiales = (s) => String(s || '?').trim().split(/\s+/).slice(0, 2).map((x) => x[0] || '').join('').toUpperCase() || '?';
const jours = (j) => (j == null ? '—' : tr('gpp.jours', { n: nombre(Math.round(j * 10) / 10, { maximumFractionDigits: 1 }) }));

// ── Les petites pièces ───────────────────────────────────────────────────────
function Icone({ nom }) {
  const d = {
    oui: 'M5 12.5l4.2 4.2L19 7', non: 'M7 11V8a5 5 0 0110 0v3M6 11h12v9H6z', fleche: 'M7 17L17 7M9 7h8v8',
    bas: 'M7 7l10 10M17 9v8H9', plat: 'M5 12h14', fermer: 'M6 6l12 12M18 6L6 18', reglages: 'M4 7h10M18 7h2M4 17h4M12 17h8M14 5v4M8 15v4',
  }[nom];
  return <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className={'pgp-ic pgp-ic-' + nom}><path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
// La tendance : flèche + pourcentage ; hausse seule en vert (palette), baisse neutre, « — » si pas comparable.
export function Tendance({ v, data }) {
  if (v == null) return <span className="pgp-tend is-nul" data-pgp-tendance="—" {...data}>—</span>;
  const k = v > 0 ? 'haut' : v < 0 ? 'bas' : 'plat';
  return <span className={'pgp-tend is-' + k} data-pgp-tendance={v} {...data} aria-label={tr('gpp.tend.aria', { n: (v > 0 ? '+' : '') + v })}>
    <Icone nom={k === 'haut' ? 'fleche' : k === 'bas' ? 'bas' : 'plat'} />{(v > 0 ? '+' : '') + nombre(v)}&nbsp;%</span>;
}
function Feuille({ titre, onFerme, FermeAuRetour, children, pied, data }) {
  const h = useRef(null);
  useEffect(() => { try { h.current && h.current.focus(); } catch (_) {} }, []);
  return <div className="gp-voile pgp-voile" onClick={(e) => { if (e.target === e.currentTarget) onFerme(); }}>
    {FermeAuRetour ? <FermeAuRetour fermer={onFerme} /> : null}
    <div className="gp-feuille pgp-feuille" role="dialog" aria-modal="true" aria-label={titre} {...data}>
      <header className="pgp-feuille-tete"><h2 ref={h} tabIndex={-1}>{titre}</h2>
        <button type="button" className="gp-rond" onClick={onFerme} aria-label={tr('gpp.fermer')}><Icone nom="fermer" /></button></header>
      <div className="gp-feuille-corps pgp-corps">{children}</div>
      {pied ? <footer className="gp-feuille-pied pgp-pied">{pied}</footer> : null}
    </div>
  </div>;
}

// ── LES RÉGLAGES DU MEMBRE (feuille d'entrée et « Réglages ») ────────────────
function Reglages({ r, setR, marquesConnues }) {
  useLangue();
  const [saisie, setSaisie] = useState('');
  const ajouter = (m) => { const k = normMarque(m); if (!k || !MARQUE_RE.test(k) || r.marques.includes(k) || r.marques.length >= 50) return; setR({ ...r, marques: [...r.marques, k] }); setSaisie(''); };
  const basculerMarque = (k) => setR({ ...r, marques: r.marques.includes(k) ? r.marques.filter((x) => x !== k) : [...r.marques, k] });
  const basculerChamp = (c) => setR({ ...r, champs: r.champs.includes(c) ? r.champs.filter((x) => x !== c) : [...r.champs, c] });
  const proposees = [...new Set([...(marquesConnues || []), ...r.marques])].slice(0, 16);
  return <div className="pgp-reglages" data-pgp-reglages>
    <div className="pgp-groupe-ctl">
      <p className="pgp-lab">{tr('gpp.reg.portee')}</p>
      <div className="pgp-segments" role="radiogroup" aria-label={tr('gpp.reg.portee')}>
        {['liste', 'totaux'].map((p) => <button key={p} type="button" role="radio" aria-checked={r.portee === p} className={'pgp-seg' + (r.portee === p ? ' is-pris' : '')}
          onClick={() => setR({ ...r, portee: p })} data-pgp-portee={p}><b>{tr('gpp.portee.' + p)}</b><small>{tr('gpp.portee.' + p + '.d')}</small></button>)}
      </div>
    </div>
    <div className="pgp-groupe-ctl">
      <p className="pgp-lab">{tr('gpp.reg.cacher')}</p>
      <div className="pgp-puces">
        {CHAMPS.map((c) => <button key={c} type="button" aria-pressed={r.champs.includes(c)} className={'pgp-puce' + (r.champs.includes(c) ? ' is-pris' : '')}
          onClick={() => basculerChamp(c)} data-pgp-champ={c}>{r.champs.includes(c) ? <Icone nom="non" /> : null}{tr('gpp.champ.' + c)}</button>)}
      </div>
    </div>
    <div className="pgp-groupe-ctl">
      <p className="pgp-lab">{tr('gpp.reg.marques')}</p>
      <div className="pgp-puces" data-pgp-marques={r.marques.length}>
        {proposees.map((k) => <button key={k} type="button" aria-pressed={r.marques.includes(k)} className={'pgp-puce' + (r.marques.includes(k) ? ' is-pris' : '')}
          onClick={() => basculerMarque(k)} data-pgp-marque={k}>{r.marques.includes(k) ? <Icone nom="non" /> : null}<span className="pgp-cap">{k}</span></button>)}
      </div>
      <form className="pgp-ajout" onSubmit={(e) => { e.preventDefault(); ajouter(saisie); }}>
        <input value={saisie} maxLength={40} onChange={(e) => setSaisie(e.target.value)} placeholder={tr('gpp.reg.marqueAutre')} aria-label={tr('gpp.reg.marqueAutre')} data-pgp-marque-saisie />
        <button type="submit" className="gp-btn gp-btn-2" disabled={!saisie.trim()} data-pgp-marque-ajouter>{tr('gpp.reg.ajouter')}</button>
      </form>
    </div>
  </div>;
}
const resumeReglages = (r) => [tr('gpp.portee.' + r.portee),
  r.champs.length ? tr('gpp.res.champs', { n: r.champs.length }) : tr('gpp.res.rienCache'),
  r.marques.length ? tr('gpp.res.marques', { n: r.marques.length }) : null].filter(Boolean).join(' · ');
const marquesDe = (ventes) => {
  const m = new Map(); for (const l of ventes || []) { const k = normMarque(l.m); if (k) m.set(k, (m.get(k) || 0) + 1); }
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k).slice(0, 12);
};

// ── LA FEUILLE DU CONSENTEMENT ───────────────────────────────────────────────
export function FeuilleConsentement({ api, headers, groupe, etat, onFerme, onFait, FermeAuRetour, lireVentes = mesVentes, lireAchats = mesAchats }) {
  useLangue();
  const c = etat && etat.consentement && etat.consentement.decision === 'autorise' ? etat.consentement : null;
  const [r, setR] = useState(() => (c ? { portee: c.portee, marques: c.marques, champs: c.champs } : { ...DEFAUT, marques: [], champs: [] }));
  const [ouvert, setOuvert] = useState(false), [occupe, setOccupe] = useState(''), [msg, setMsg] = useState('');
  const ventes = useMemo(() => lireVentes(), []), achats = useMemo(() => lireAchats(), []);
  const apercu = useMemo(() => progression(appliquerMasques(ventes, r), appliquerMasques(achats, r, true), 'mois'), [ventes, achats, r]);
  const nom = (etat && etat.proprietaireNom) || tr('gpp.leProprietaire');
  const decider = async (oui) => {
    setOccupe(oui ? 'oui' : 'non'); setMsg('');
    const x = await api({ action: 'partage-decider', groupe, autorise: oui, portee: r.portee, marques: r.marques, champs: r.champs, version: (etat && etat.version) || VERSION_TEXTE });
    setOccupe('');
    if (!x.ok) { setMsg(x.message || tr('gpp.pasSu')); return; }
    if (oui) noterPartageActif(true);
    if (oui && headers) publierPartageGroupe(headers, { force: true });
    onFait(tr(oui ? 'gpp.fait.oui' : 'gpp.fait.non', { nom }), oui);
  };
  return <Feuille titre={tr('gpp.titre', { nom })} onFerme={onFerme} FermeAuRetour={FermeAuRetour} data={{ 'data-pgp-feuille': 'consentement', 'data-pgp-version': (etat && etat.version) || VERSION_TEXTE }}
    pied={<div className="pgp-deux">
      <button type="button" className="gp-btn pgp-choix" disabled={!!occupe} onClick={() => decider(false)} data-pgp-decider="non">{occupe === 'non' ? tr('gpp.unInstant') : tr('gpp.nePasPartager')}</button>
      <button type="button" className="gp-btn pgp-choix" disabled={!!occupe} onClick={() => decider(true)} data-pgp-decider="oui"><Icone nom="oui" />{occupe === 'oui' ? tr('gpp.unInstant') : tr('gpp.autoriser')}</button>
    </div>}>
    <div className="pgp-heros" data-pgp-proprietaire={nom}>
      <div className="pgp-duo" aria-hidden="true"><span className="pgp-avatar is-moi">{tr('gpp.toi')}</span><span className="pgp-lien-duo" /><span className="pgp-avatar">{initiales(nom)}</span></div>
      <p className="pgp-heros-sur">{tr('gpp.surtitre', { nom })}</p>
      <p className="pgp-question">{tr('gpp.question')}</p>
    </div>
    <div className="pgp-colonnes">
      <section className="pgp-bloc is-oui" aria-labelledby="pgp-oui-t" data-pgp-partage="oui">
        <h3 id="pgp-oui-t" className="pgp-lab">{tr('gpp.voit')}</h3>
        <ul className="pgp-liste-faits">{PARTAGE_OUI.map((k) => <li key={k} data-pgp-oui={k}><Icone nom="oui" />{tr('gpp.oui.' + k)}</li>)}</ul>
      </section>
      <section className="pgp-bloc is-non" aria-labelledby="pgp-non-t" data-pgp-partage="jamais">
        <h3 id="pgp-non-t" className="pgp-lab">{tr('gpp.jamais')}</h3>
        <ul className="pgp-liste-faits">{PARTAGE_JAMAIS.map((k) => <li key={k} data-pgp-jamais={k}><Icone nom="non" />{tr('gpp.non.' + k)}</li>)}</ul>
      </section>
    </div>
    <section className="pgp-bloc pgp-bloc-reglages" data-pgp-ouvert={ouvert ? 'oui' : 'non'}>
      <button type="button" className="pgp-rangee" aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)} data-pgp-personnaliser>
        <span className="pgp-rangee-ic"><Icone nom="reglages" /></span>
        <span className="pgp-rangee-texte"><b>{tr('gpp.personnaliser')}</b><small data-pgp-resume data-pgp-defaut={r.portee === DEFAUT.portee && !r.champs.length && !r.marques.length ? 'oui' : 'non'}>{resumeReglages(r)}</small></span>
        <span className="pgp-rangee-fin">{tr(ouvert ? 'gpp.replier' : 'gpp.modifier')}</span>
      </button>
      {ouvert ? <Reglages r={r} setR={setR} marquesConnues={marquesDe(ventes)} /> : null}
    </section>
    {apercu && apercu.ventes ? <p className="pgp-apercu" data-pgp-apercu={apercu.ventes.n}>
      {tr('gpp.apercu', { nom, n: nombre(apercu.ventes.n), ca: apercu.ventes.ca.valeur == null ? '—' : (apercu.ventes.ca.partiel ? tr('gpp.auMoins') + ' ' : '') + eur(apercu.ventes.ca.valeur) })}</p> : null}
    <p className="pgp-note">{tr('gpp.revocable')} <Pourquoi>{tr('gpp.pourquoi')}</Pourquoi></p>
    {msg ? <p className="gp-erreur gp-erreur-bloc" role="alert" data-pgp-msg>{msg}</p> : null}
  </Feuille>;
}

// ── LA CARTE SUR LA PAGE DU GROUPE (membre) ──────────────────────────────────
export function CartePartage({ api, headers, groupe, portail, FermeAuRetour, onToast, auto = true }) {
  useLangue();
  const [etat, setEtat] = useState(undefined), [feuille, setFeuille] = useState(false), [occupe, setOccupe] = useState(false);
  const deja = useRef(false);
  const lire = async () => {
    const x = await api({ action: 'partage-etat', groupe });
    if (x.ok) { setEtat(x); if (x.actif) noterPartageActif(true); if (auto && x.aDemander && !deja.current) { deja.current = true; setFeuille(true); } }
    else setEtat(x.erreur === 'non-installe' ? 'non-installe' : null);
  };
  useEffect(() => { lire(); }, [groupe]);
  if (etat === undefined) return <div className="pgp-carte is-lecture" aria-busy="true" data-pgp-carte="lecture"><span className="pgp-os" /></div>;
  if (etat === 'non-installe' || (etat && etat.proprietaire)) return null;
  if (etat === null) return <div className="pgp-carte" data-pgp-carte="pas-su"><p className="pgp-note">{tr('gpp.pasSu')}</p></div>;
  const c = etat.consentement, actif = etat.actif === true && c && c.decision === 'autorise';
  const arreter = async () => {
    setOccupe(true); const x = await api({ action: 'partage-arreter', groupe }); setOccupe(false);
    if (x.ok) { onToast && onToast(tr('gpp.fait.arrete', { nom: etat.proprietaireNom })); lire(); } else onToast && onToast(x.message || tr('gpp.pasSu'));
  };
  return <section className={'pgp-carte' + (actif ? ' is-actif' : '')} data-pgp-carte={actif ? 'partage' : 'pas'} aria-labelledby="pgp-carte-t">
    <div className="pgp-carte-tete">
      <span className="pgp-avatar is-petit" aria-hidden="true">{initiales(etat.proprietaireNom)}</span>
      <div className="pgp-carte-texte"><h3 id="pgp-carte-t">{tr('gpp.carte.titre', { nom: etat.proprietaireNom })}</h3>
        <p>{actif ? resumeReglages(c) : tr(etat.aDemander ? 'gpp.carte.aChoisir' : 'gpp.carte.pas')}</p></div>
      <span className={'pgp-etat' + (actif ? ' is-oui' : '')} data-pgp-etat={actif ? 'oui' : 'non'}><i aria-hidden="true" />{tr(actif ? 'gpp.etat.oui' : 'gpp.etat.non')}</span>
    </div>
    <div className="pgp-carte-gestes">
      <button type="button" className="gp-btn gp-btn-2" onClick={() => setFeuille(true)} data-pgp-reglages-ouvrir>{tr(actif ? 'gpp.reglages' : 'gpp.choisir')}</button>
      {actif ? <button type="button" className="gp-btn gp-btn-2" disabled={occupe} onClick={arreter} data-pgp-arreter>{tr('gpp.arreter')}</button> : null}
    </div>
    {feuille && portail(<FeuilleConsentement api={api} headers={headers} groupe={groupe} etat={etat} FermeAuRetour={FermeAuRetour}
      onFerme={() => setFeuille(false)} onFait={(t) => { setFeuille(false); onToast && onToast(t); lire(); }} />)}
  </section>;
}

// ── LE BLOC « PROGRESSION » ──────────────────────────────────────────────────
function Barres({ serie }) {
  const max = Math.max(1, ...serie.map((s) => (s.ca == null ? 0 : s.ca)));
  return <div className="pgp-barres" role="img" aria-label={tr('gpp.prog.barres')} data-pgp-barres={serie.length}>
    {serie.map((s) => <div key={s.de} className={'pgp-barre' + (s.enCours ? ' is-cours' : '') + (s.ca == null ? ' is-nul' : '')} data-pgp-barre={s.ca == null ? '—' : s.ca}>
      <i style={{ height: s.ca == null ? 3 : Math.max(3, Math.round((s.ca / max) * 64)) }} />
      <span>{dateLoc(new Date(s.de), serie.length > 6 ? { day: 'numeric', month: 'numeric' } : { month: 'short' }).replace(/\.$/, '')}</span></div>)}
  </div>;
}
function Case({ k, lib, val, sous, tend }) {
  return <div className="pgp-case" data-pgp-case={k} data-pgp-val={val}>
    <span className="pgp-case-lib">{lib}</span>
    <span className={'pgp-case-val' + (val === '—' ? ' is-nul' : '')}>{val}</span>
    <span className="pgp-case-bas"><small>{sous || '\u00a0'}</small>{tend !== undefined ? <Tendance v={tend} /> : null}</span>
  </div>;
}
export function Progression({ p, marquesMasquees = 0, champs = [], titre }) {
  useLangue();
  if (p === undefined) return <div className="pgp-prog is-lecture" aria-busy="true" data-pgp-prog="lecture"><span className="pgp-os pgp-os-grand" /><span className="pgp-os" /></div>;
  if (!p) return <div className="pgp-prog is-vide" data-pgp-prog="pas-su"><p className="pgp-note">{tr('gpp.prog.pasSu')}</p></div>;
  const v = p.ventes, a = p.achats;
  const ca = v ? v.ca : null;
  const caTxt = !ca || ca.valeur == null ? '—' : eur(ca.valeur);
  const b = v ? v.benefice : null;
  return <div className="pgp-prog" data-pgp-prog={p.pas}>
    {titre ? <p className="pgp-lab">{titre}</p> : null}
    <div className="pgp-prog-heros">
      <div>
        <p className="pgp-prog-lib">{tr('gpp.prog.vendu.' + p.pas)}</p>
        <p className="pgp-prog-chiffre" data-pgp-ca={ca && ca.valeur != null ? ca.valeur : '—'}>{ca && ca.partiel ? <small className="pgp-au-moins">{tr('gpp.auMoins')}</small> : null}{caTxt}</p>
        <p className="pgp-prog-sous"><Tendance v={p.tendance.ca} data={{ 'data-pgp-tend-ca': p.tendance.ca == null ? '—' : p.tendance.ca }} /><span>{tr(p.enCours ? 'gpp.prog.dateEgale.' + p.pas : 'gpp.prog.avant.' + p.pas)}</span></p>
      </div>
      <Barres serie={p.serie} />
    </div>
    <div className="pgp-cases">
      <Case k="ventes" lib={tr('gpp.prog.ventes')} val={v ? nombre(v.n) : '—'} tend={p.tendance.ventes} />
      <Case k="panier" lib={tr('gpp.prog.panier')} val={v && v.panier.valeur != null ? eur(v.panier.valeur) : '—'} sous={v && v.panier.k < v.n ? tr('gpp.prog.surN', { k: v.panier.k, n: v.n }) : ''} tend={p.tendance.panier} />
      <Case k="delai" lib={tr('gpp.prog.delai')} val={v ? jours(v.delai.mediane) : '—'} sous={v && v.delai.k < v.n ? tr('gpp.prog.surN', { k: v.delai.k, n: v.n }) : ''} />
      <Case k="marge" lib={tr('gpp.prog.marge')} val={b && b.brut != null ? eur(b.brut) : '—'}
        sous={champs.includes('prix_achat') ? tr('gpp.prog.masque') : b ? tr('gpp.prog.surN', { k: b.k, n: v.n }) : ''} />
      <Case k="achats" lib={tr('gpp.prog.achats')} val={a ? nombre(a.n) : '—'} tend={p.tendance.achats} />
      <Case k="depense" lib={tr('gpp.prog.depense')} val={a && a.depense.valeur != null ? (a.depense.partiel ? tr('gpp.auMoins') + ' ' : '') + eur(a.depense.valeur) : '—'}
        sous={champs.includes('prix_achat') ? tr('gpp.prog.masque') : ''} tend={champs.includes('prix_achat') ? undefined : p.tendance.depense} />
    </div>
    {marquesMasquees > 0 ? <p className="pgp-note" data-pgp-hors-marques={marquesMasquees}>{tr('gpp.prog.horsMarques', { n: marquesMasquees })}</p> : null}
  </div>;
}
function ChoixPas({ pas, setPas }) {
  return <div className="pgp-segments is-petit" role="radiogroup" aria-label={tr('gpp.prog.periode')}>
    {['semaine', 'mois'].map((k) => <button key={k} type="button" role="radio" aria-checked={pas === k} className={'pgp-seg' + (pas === k ? ' is-pris' : '')} onClick={() => setPas(k)} data-pgp-pas={k}><b>{tr('gpp.pas.' + k)}</b></button>)}
  </div>;
}
// « Ma progression » (Statistiques) : MES ventes et MES achats, sur cet appareil, la même règle.
export function MaProgression({ lireVentes = mesVentes, lireAchats = mesAchats, maintenant }) {
  useLangue();
  const [pas, setPas] = useState('mois'), [tour, setTour] = useState(0);
  useEffect(() => { const f = (e) => { const k = e && e.detail && e.detail.k; if (k === CLE_RELEVE_PROGRESSION || k === 'vrm_achats_releve') setTour((t) => t + 1); };
    window.addEventListener('vrm:save', f); return () => window.removeEventListener('vrm:save', f); }, []);
  const v = useMemo(() => lireVentes(), [tour]), a = useMemo(() => lireAchats(), [tour]);
  const p = useMemo(() => progression(v, a, pas, maintenant || Date.now()), [v, a, pas]);
  return <section className="vrm-communaute pgp-ma" data-pgp-ma-progression aria-labelledby="pgp-ma-t">
    <div className="pgp-ma-tete"><h3 id="pgp-ma-t">{tr('gpp.ma.titre')}</h3><ChoixPas pas={pas} setPas={setPas} /></div>
    <Progression p={p} />
  </section>;
}

// ── L'ONGLET « SUIVI » DU PROPRIÉTAIRE ───────────────────────────────────────
function Lignes({ titre, L, achat, k }) {
  if (!Array.isArray(L)) return null;
  return <section className="pgp-section" data-pgp-lignes={k}>
    <p className="pgp-lab">{titre} <span className="pgp-compte">{nombre(L.length)}</span></p>
    {L.length === 0 ? <p className="pgp-note">{tr('gpp.suivi.aucune')}</p> : <ul className="pgp-liste">
      {L.slice(0, 50).map((l, i) => <li key={l.t + ':' + i} className="pgp-ligne" data-pgp-ligne={k}>
        <span className="pgp-ligne-texte"><b>{'a' in l ? (l.a || tr('gpp.suivi.sansTitre')) : tr('gpp.suivi.titreMasque')}</b>
          <small>{[dateLoc(new Date(l.t), { day: 'numeric', month: 'short' }), 's' in l ? l.s : null, l.m || null].filter(Boolean).join(' · ')}</small></span>
        <span className="pgp-ligne-val">{'p' in l ? eur(l.p) : '—'}{!achat && 'c' in l ? <small>{tr('gpp.suivi.achete', { p: eur(l.c) })}</small> : null}</span>
      </li>)}
    </ul>}
  </section>;
}
function FicheMembre({ m, pas, setPas, onFerme, FermeAuRetour }) {
  useLangue();
  return <Feuille titre={m.nom} onFerme={onFerme} FermeAuRetour={FermeAuRetour} data={{ 'data-pgp-feuille': 'membre', 'data-pgp-portee': m.portee }}>
    <div className="pgp-fiche-tete"><span className="pgp-avatar">{initiales(m.nom)}</span>
      <p>{tr('gpp.suivi.depuis', { d: m.depuis ? dateLoc(new Date(m.depuis), { day: 'numeric', month: 'long' }) : '—' })}</p><ChoixPas pas={pas} setPas={setPas} /></div>
    <Progression p={m.progression ? m.progression[pas] : null} marquesMasquees={m.marquesMasquees} champs={m.champs} />
    {m.champs && m.champs.length ? <p className="pgp-note" data-pgp-champs-masques={m.champs.join(',')}>{tr('gpp.suivi.champsMasques', { l: m.champs.map((c) => tr('gpp.champ.' + c)).join(', ') })}</p> : null}
    {m.portee === 'liste' ? <>
      <Lignes titre={tr('gpp.suivi.ventes')} L={m.ventes} k="vente" />
      <Lignes titre={tr('gpp.suivi.achats')} L={m.achats} achat k="achat" />
    </> : <p className="pgp-note" data-pgp-totaux-seuls>{tr('gpp.suivi.totauxSeuls')}</p>}
  </Feuille>;
}
export function SuiviMembres({ api, groupe, portail, FermeAuRetour }) {
  useLangue();
  const [d, setD] = useState(undefined), [pas, setPas] = useState('mois'), [ouvert, setOuvert] = useState(null), [page, setPage] = useState(0);
  useEffect(() => { let vivant = true; setD(undefined);
    api({ action: 'partage-membres', groupe, page }).then((x) => { if (vivant) setD(x.ok ? x : (x.erreur === 'non-installe' ? 'non-installe' : { erreur: x.message || tr('gpp.pasSu') })); });
    return () => { vivant = false; }; }, [groupe, page]);
  if (d === undefined) return <div className="pgp-suivi is-lecture" aria-busy="true" data-pgp-suivi="lecture"><span className="pgp-os pgp-os-grand" /><span className="pgp-os" /><span className="pgp-os" /></div>;
  if (d === 'non-installe') return <div className="gp-vide-bloc" data-pgp-suivi="non-installe"><b>{tr('gpp.suivi.bientot')}</b><p>{tr('gpp.suivi.bientotAide')}</p></div>;
  if (d.erreur) return <div className="gp-vide-bloc" data-pgp-suivi="pas-su"><b>{d.erreur}</b></div>;
  const part = d.membres.filter((m) => m.partage), pas2 = d.membres.filter((m) => !m.partage);
  const tot = part.reduce((s, m) => { const p = m.progression && m.progression[pas]; const v = p && p.ventes; if (v) { s.n += v.n; if (v.ca.valeur != null) s.ca += v.ca.valeur; if (v.ca.partiel || v.ca.valeur == null) s.partiel = true; } else s.partiel = true; return s; }, { n: 0, ca: 0, partiel: false });
  return <div className="pgp-suivi" data-pgp-suivi="lu" data-pgp-partagent={d.partagent} data-pgp-n={d.n}>
    <div className="pgp-suivi-bande">
      <div className="pgp-kpi" data-pgp-kpi="partagent"><span>{tr('gpp.suivi.partagent')}</span><b>{nombre(d.partagent)}<small> / {nombre(d.n)}</small></b></div>
      <div className="pgp-kpi" data-pgp-kpi="ventes"><span>{tr('gpp.suivi.ventesGroupe.' + pas)}</span><b>{part.length ? nombre(tot.n) : '—'}</b></div>
      <div className="pgp-kpi" data-pgp-kpi="ca"><span>{tr('gpp.suivi.venduGroupe')}</span><b>{part.length ? (tot.partiel ? <small className="pgp-au-moins">{tr('gpp.auMoins')}</small> : null) : null}{part.length ? eur(tot.ca) : '—'}</b></div>
    </div>
    <div className="pgp-suivi-tete"><p className="pgp-lab">{tr('gpp.suivi.membres')}</p><ChoixPas pas={pas} setPas={setPas} /></div>
    {d.membres.length === 0 ? <div className="gp-vide-bloc" data-pgp-suivi-vide><b>{tr('gpp.suivi.vide')}</b></div> : <ul className="pgp-liste pgp-membres">
      {part.map((m) => { const p = m.progression && m.progression[pas]; const v = p && p.ventes;
        return <li key={m.id} data-pgp-membre={m.id} data-pgp-membre-partage="oui">
          <button type="button" className="pgp-rangee" onClick={() => setOuvert(m)} data-pgp-membre-ouvrir>
            <span className="pgp-avatar is-petit" aria-hidden="true">{initiales(m.nom)}</span>
            <span className="pgp-rangee-texte"><b>{m.nom}</b>
              <small>{v ? tr('gpp.suivi.ligne', { n: nombre(v.n), ca: v.ca.valeur == null ? '—' : (v.ca.partiel ? tr('gpp.auMoins') + ' ' : '') + eur(v.ca.valeur) }) : tr('gpp.suivi.rienPublie')}
                {m.portee === 'totaux' ? ' · ' + tr('gpp.portee.totaux') : ''}</small></span>
            <Tendance v={p ? p.tendance.ca : null} />
            <svg className="gp-chevron" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button></li>; })}
      {pas2.map((m) => <li key={m.id} className="pgp-pas" data-pgp-membre={m.id} data-pgp-membre-partage="non">
        <span className="pgp-avatar is-petit is-eteint" aria-hidden="true">{initiales(m.nom)}</span>
        <span className="pgp-rangee-texte"><b>{m.nom}</b><small>{tr('gpp.suivi.nePartagePas')}</small></span>
      </li>)}
    </ul>}
    {d.n > (page + 1) * 25 || page > 0 ? <div className="pgp-pages">
      <button type="button" className="gp-btn gp-btn-2" disabled={page === 0} onClick={() => setPage(page - 1)}>{tr('gpp.suivi.avant')}</button>
      <button type="button" className="gp-btn gp-btn-2" disabled={d.n <= (page + 1) * 25} onClick={() => setPage(page + 1)}>{tr('gpp.suivi.suite')}</button></div> : null}
    <p className="pgp-note">{tr('gpp.suivi.note')} <Pourquoi>{tr('gpp.suivi.pourquoi')}</Pourquoi></p>
    {ouvert && portail(<FicheMembre m={ouvert} pas={pas} setPas={setPas} FermeAuRetour={FermeAuRetour} onFerme={() => setOuvert(null)} />)}
  </div>;
}
