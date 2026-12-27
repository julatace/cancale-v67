// ════════════════════════════════════════════════════════════════════════════
//  CRÉER UN GROUPE — le parcours « pro » (1er déc. 2026, migration 051)
//  Julien : « je n'aime pas du tout le design de la création du groupe […] ça doit
//  être parfait, irréprochable ». Quatre étapes nommées, une feuille :
//    1. Identité  : logo (facultatif), nom, description ;
//    2. Accès     : sur invitation / public, ton nom, les trois rôles expliqués ;
//    3. Règles    : le texte du groupe (un modèle à insérer, jamais imposé) ;
//    4. Vérifier  : tout relu, chaque bloc « Modifier » ; puis « Créer le groupe ».
//  Ensuite : le lien, le code, le QR, « Partager ». Validation champ par champ (la
//  même que la base, `erreurChamp`), dite sous le champ, au premier « Continuer » ou
//  en quittant le champ ; le focus va au premier champ en erreur.
//  Le partage des membres n'est PAS réglable ici : c'est le membre qui choisit, rien
//  par défaut (règle de la 025) — la feuille le dit.
// ════════════════════════════════════════════════════════════════════════════
import React, { useEffect, useMemo, useRef, useState } from 'react';
import qrcode from 'qrcode-generator';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { erreurChamp, LIMITES } from './groupesPro.js';
import { codeLisible } from './accompagnement.js';
import { lienGroupe } from './lienGroupe.js';
import { photoCarree } from './coucou.js';

const ETAPES = ['identite', 'acces', 'regles', 'verifier'];
const copier = async (t) => { try { await navigator.clipboard.writeText(t); return true; } catch (_) { return false; } };
const partagePossible = () => typeof navigator !== 'undefined' && typeof navigator.share === 'function';

// Les dix éclats de la célébration, nommés par leur direction (la clé est le nom, jamais la position).
const ECLATS = ['n', 'nne', 'ne', 'e', 'se', 's', 'so', 'o', 'no', 'nno'];
export function Logo({ photo, nom, taille = 'm' }) {
  const mots = String(nom || '').trim().split(/[\s\-—–_.]+/).map((m) => Array.from(m).filter((c) => /[\p{L}\p{N}]/u.test(c))).filter((m) => m.length);
  const init = (mots.length >= 2 ? mots[0][0] + mots[1][0] : mots.length ? mots[0].slice(0, 2).join('') : '').toLocaleUpperCase();
  return <span className={'gp-logo gp-logo-' + taille} aria-hidden="true">{photo ? <img src={photo} alt="" /> : init ? <span>{init}</span>
    : <svg viewBox="0 0 24 24" width="40%" height="40%"><rect x="3.5" y="4.5" width="17" height="15" rx="3" fill="none" stroke="currentColor" strokeWidth="1.5" /><circle cx="9" cy="10" r="1.8" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M4 17l5-4.5 3.5 3 3-2.5L20 17" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>}</span>;
}

export function Qr({ texte }) {
  const d = useMemo(() => {
    try {
      const q = qrcode(0, 'M'); q.addData(texte, 'Byte'); q.make();
      const n = q.getModuleCount(); let p = '';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) p += `M${x} ${y}h1v1h-1z`;
      return { n, p };
    } catch (_) { return null; }
  }, [texte]);
  if (!d) return null;
  return <div className="gp-qr" data-gp-qr={texte}>
    <svg viewBox={`-2 -2 ${d.n + 4} ${d.n + 4}`} role="img" aria-label={tr('gp.inv.qrAria')} shapeRendering="crispEdges">
      <rect x="-2" y="-2" width={d.n + 4} height={d.n + 4} fill="#fff" /><path d={d.p} fill="#000" />
    </svg>
  </div>;
}

// ── UN CHAMP : libellé, aide, compteur, erreur reliée (aria-describedby) ─────
function Champ({ id, libelle, requis, aide, valeur, max, erreur, multi, lignes = 3, onChange, onBlur, entree, placeholder }) {
  const idAide = id + '-aide', idErr = id + '-err';
  const desc = [aide ? idAide : '', erreur ? idErr : ''].filter(Boolean).join(' ') || undefined;
  const P = { id, value: valeur, onChange: (e) => onChange(e.target.value), onBlur, placeholder, 'aria-invalid': erreur ? 'true' : undefined,
    'aria-describedby': desc, 'aria-required': requis ? 'true' : undefined, ref: entree, 'data-gp-champ': id };
  const n = Array.from(String(valeur || '')).length;
  return <div className={'gp-champ' + (erreur ? ' gp-champ-ko' : '')}>
    <div className="gp-champ-tete">
      <label htmlFor={id}>{libelle}{requis ? <span className="gp-requis" aria-hidden="true"> *</span> : <span className="gp-facultatif"> · {tr('gp.facultatif')}</span>}</label>
      {max ? <span className={'gp-compteur' + (n > max ? ' ko' : '')} aria-hidden="true">{n}/{max}</span> : null}
    </div>
    {multi ? <textarea rows={lignes} {...P} /> : <input type="text" autoComplete="off" {...P} />}
    {erreur ? <p className="gp-erreur" id={idErr} role="alert">{erreur}</p> : aide ? <p className="gp-aide" id={idAide}>{aide}</p> : null}
  </div>;
}
const texteErreur = (champ, code) => (code ? tr('gp.err.' + code, { min: (LIMITES[champ] || [])[0], max: (LIMITES[champ] || [])[1] }) : '');

// ── L'INVITATION (après la création, et depuis la page du groupe) ───────────
// (26 déc., Julien : « quand le mec crée un groupe, il peut avoir directement son lien de parrainage ») SON code de parrainage
// EXISTANT, lu une fois : undefined en cours · null pas su · { code, pct } ('' : parrainage fermé ou pas installé).
let MON_PARRAINAGE;   // gardé pour la session de la page, par jeton (jamais celui d'un autre compte)
export function useMonParrainage(headers, actif) {
  const cle = actif && headers ? String((headers() || {}).Authorization || '') : '';
  const [p, setP] = useState(() => (MON_PARRAINAGE && MON_PARRAINAGE.cle === cle ? MON_PARRAINAGE.p : undefined));
  useEffect(() => {
    if (!actif || !headers || p) return undefined;
    let vivant = true;
    fetch('/api/compte?mode=parrainage', { headers: headers(), cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (!vivant) return;
      if (!j || j.ok !== true) { setP(null); return; }
      const x = { code: j.installe === true && j.ouvert === true ? String(j.code || '') : '', pct: j.regle && Number.isFinite(j.regle.pourcent) ? j.regle.pourcent : null };
      MON_PARRAINAGE = { cle, p: x }; setP(x);
    }).catch(() => { if (vivant) setP(null); });
    return () => { vivant = false; };
  }, [actif, cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  return actif ? p : { code: '', pct: null };
}
// Ce que le lien rapporte, en une phrase : jamais une promesse quand le code n'est pas lu.
export function NoteCommission({ p }) {
  if (p === undefined) return null;
  if (p === null) return <p className="gp-aide" data-gp-commission="pas-su">{tr('rc.lien.pasSu')}</p>;
  if (!p.code) return null;
  return <p className="gp-aide" data-gp-commission="oui">{p.pct == null ? tr('rc.lien.filleul') : tr('rc.lien.commission', { pct: p.pct })}</p>;
}

export function Invitation({ g, onToast, headers = null, createur = false }) {
  useLangue();
  const parrainage = useMonParrainage(headers, createur);
  const lien = lienGroupe(g.code, parrainage ? parrainage.code : '');
  const attendre = parrainage === undefined;   // le lien ne se copie pas tant que son code de parrainage n'est pas lu
  const [dit, setDit] = useState('');
  const copie = async (t, ok) => setDit((await copier(t)) ? ok : t);
  const partager = async () => {
    // (3 déc.) Safari < 12.2 et Chrome de bureau n'ont pas de partage : le lien se copie.
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return copie(lien, tr('gp.inv.lienCopie'));
    try { await navigator.share({ title: g.nom, text: tr('gp.inv.texte', { nom: g.nom }), url: lien }); }
    catch (e) { if (!(e && e.name === 'AbortError')) copie(lien, tr('gp.inv.lienCopie')); }
  };
  useEffect(() => { if (dit && onToast) onToast(dit); }, [dit]);
  return <div className="gp-invitation" data-gp-invitation={g.id}>
    <div className="gp-inv-grille">
      <Qr texte={lien} />
      <div className="gp-inv-champs">
        <div className="gp-inv-ligne">
          <span className="gp-inv-libelle" id={'gp-lien-' + g.id}>{tr('gp.inv.lien')}</span>
          <div className="gp-inv-valeur"><output aria-labelledby={'gp-lien-' + g.id} className="gp-mono" data-gp-lien>{lien}</output>
            <button type="button" className="gp-btn gp-btn-2" disabled={attendre} onClick={() => copie(lien, tr('gp.inv.lienCopie'))} data-gp-copier-lien>{tr('gp.copier')}</button></div>
        </div>
        <div className="gp-inv-ligne">
          <span className="gp-inv-libelle" id={'gp-code-' + g.id}>{tr('gp.inv.code')}</span>
          <div className="gp-inv-valeur"><output aria-labelledby={'gp-code-' + g.id} className="gp-code" data-gp-code={g.code}>{codeLisible(g.code)}</output>
            <button type="button" className="gp-btn gp-btn-2" onClick={() => copie(codeLisible(g.code), tr('gp.inv.codeCopie'))} data-gp-copier-code>{tr('gp.copier')}</button></div>
        </div>
        {partagePossible() && <button type="button" className="gp-btn gp-btn-2 gp-btn-large" disabled={attendre} onClick={partager} data-gp-partager>{tr('gp.inv.partager')}</button>}
      </div>
    </div>
    <NoteCommission p={parrainage} />
    <p className="gp-aide">{g.visibilite === 'public' ? tr('gp.inv.notePublic') : tr('gp.inv.noteInvitation')}</p>
  </div>;
}

// ── LE PARCOURS ──────────────────────────────────────────────────────────────
export default function CreerGroupePro({ api, prenom = '', photoPossible = false, onCree, onFerme, onToast, FermeAuRetour, onOuvrir, headers = null }) {
  useLangue();
  const [etape, setEtape] = useState(0);
  const [v, setV] = useState({ nom: '', description: '', visibilite: 'invitation', moi: String(prenom || '').slice(0, 40), regles: '' });
  const [photo, setPhoto] = useState(''), [photoMsg, setPhotoMsg] = useState('');
  const [vus, setVus] = useState({});            // champs touchés : l'erreur se dit après un premier passage
  const [tente, setTente] = useState({});        // étapes où « Continuer » a été pressé
  const [occupe, setOccupe] = useState(false), [msg, setMsg] = useState('');
  const [cree, setCree] = useState(null);
  const refs = { nom: useRef(null), description: useRef(null), moi: useRef(null), regles: useRef(null) };
  const fichier = useRef(null), titre = useRef(null);
  const champsEtape = [['nom', 'description'], ['moi'], ['regles'], []];
  const err = (c) => erreurChamp(c, v[c]);
  const montrer = (c, i) => (vus[c] || tente[i]) && err(c);
  const poser = (c) => (x) => setV((o) => ({ ...o, [c]: x }));
  useEffect(() => { if (titre.current) titre.current.focus(); }, [etape, !!cree]);

  const continuer = () => {
    const ko = champsEtape[etape].filter((c) => err(c));
    setTente((t) => ({ ...t, [etape]: true }));
    if (ko.length) { const r = refs[ko[0]]; if (r && r.current) r.current.focus(); return; }
    setEtape((e) => Math.min(e + 1, ETAPES.length - 1));
  };
  const choisirPhoto = async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f) return;
    const p = await photoCarree(f);
    if (p) { setPhoto(p); setPhotoMsg(''); } else setPhotoMsg(tr('gp.creer.logoKo'));
  };
  const creer = async () => {
    const ko = ['nom', 'description', 'moi', 'regles'].find((c) => err(c));
    if (ko) { setEtape(champsEtape.findIndex((x) => x.includes(ko))); setTente({ 0: true, 1: true, 2: true }); return; }
    setOccupe(true); setMsg('');
    const r = await api({ action: 'pro-creer', nom: v.nom.trim(), description: v.description.trim(), createur: v.moi.trim(), visibilite: v.visibilite, regles: v.regles.trim() });
    if (!r.ok) { setOccupe(false); setMsg(r.message || tr('gp.pasSu')); return; }
    let logo = '';
    if (photo && photoPossible) { const h = await api({ action: 'accomp-habiller', groupe: r.id, discord: '', photo }); if (h.ok) logo = photo; }
    setOccupe(false);
    setCree({ id: r.id, code: r.code, nom: r.nom || v.nom.trim(), visibilite: v.visibilite, photo: logo });
    onCree && onCree(r.id);
  };

  const libEtape = (k) => tr('gp.creer.etape.' + k);
  const ferme = <button type="button" className="gp-rond" onClick={onFerme} aria-label={tr('gp.fermer')} data-gp-fermer>
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg></button>;

  return <div className="gp-voile" onClick={(e) => { if (e.target === e.currentTarget && !occupe) onFerme(); }}>
    {FermeAuRetour ? <FermeAuRetour fermer={onFerme} /> : null}
    <div className="gp-feuille gp-assistant" role="dialog" aria-modal="true" aria-labelledby="gp-creer-titre" data-gp-assistant={cree ? 'fait' : ETAPES[etape]}>
      <header className="gp-feuille-tete">
        <div>
          <p className="gp-surtitre">{cree ? tr('gp.creer.surtitreFait') : tr('gp.creer.surtitre', { n: etape + 1, total: ETAPES.length })}</p>
          <h2 id="gp-creer-titre" tabIndex={-1} ref={titre}>{cree ? tr('gp.creer.titreFait') : tr('gp.creer.titre.' + ETAPES[etape])}</h2>
        </div>
        {ferme}
      </header>
      {!cree && <ol className="gp-etapes" aria-label={tr('gp.creer.etapes')}>
        {ETAPES.map((k, i) => <li key={k} className={i < etape ? 'fait' : i === etape ? 'actif' : ''} aria-current={i === etape ? 'step' : undefined}>
          <span className="gp-etape-n" aria-hidden="true">{i < etape ? <svg viewBox="0 0 16 16" width="12" height="12"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg> : i + 1}</span>
          <span className="gp-etape-t">{libEtape(k)}</span>
        </li>)}
      </ol>}

      <div className="gp-feuille-corps">
        {!cree && etape === 0 && <>
          <div className="gp-logo-choix">
            <Logo photo={photo} nom={v.nom} taille="xl" />
            <div>
              <p className="gp-champ-libelle">{tr('gp.creer.logo')} <span className="gp-facultatif">· {tr('gp.facultatif')}</span></p>
              {photoPossible ? <div className="gp-rangee-btn">
                <button type="button" className="gp-btn gp-btn-2" onClick={() => fichier.current && fichier.current.click()} data-gp-logo-choisir>{photo ? tr('gp.creer.logoChanger') : tr('gp.creer.logoAjouter')}</button>
                {photo && <button type="button" className="gp-btn gp-btn-3" onClick={() => setPhoto('')} data-gp-logo-retirer>{tr('gp.retirer')}</button>}
                <input ref={fichier} type="file" accept="image/*" hidden onChange={choisirPhoto} data-gp-logo />
              </div> : <p className="gp-aide" data-gp-logo-bientot>{tr('gp.creer.logoBientot')}</p>}
              {photoMsg ? <p className="gp-erreur" role="alert">{photoMsg}</p> : photoPossible ? <p className="gp-aide">{tr('gp.creer.logoAide')}</p> : null}
            </div>
          </div>
          <Champ id="gp-nom" libelle={tr('gp.creer.nom')} requis valeur={v.nom} max={60} entree={refs.nom} onChange={poser('nom')} onBlur={() => setVus((o) => ({ ...o, nom: true }))}
            placeholder={tr('gp.creer.nomExemple')} aide={tr('gp.creer.nomAide')} erreur={texteErreur('nom', montrer('nom', 0))} />
          <Champ id="gp-description" libelle={tr('gp.creer.description')} multi lignes={3} valeur={v.description} max={500} entree={refs.description} onChange={poser('description')}
            onBlur={() => setVus((o) => ({ ...o, description: true }))} placeholder={tr('gp.creer.descriptionExemple')} aide={tr('gp.creer.descriptionAide')} erreur={texteErreur('description', montrer('description', 0))} />
        </>}

        {!cree && etape === 1 && <>
          <fieldset className="gp-choix" data-gp-visibilite={v.visibilite}>
            <legend className="gp-champ-libelle">{tr('gp.creer.acces')}</legend>
            {['invitation', 'public'].map((k) => <label key={k} className={'gp-choix-carte' + (v.visibilite === k ? ' pris' : '')}>
              <input type="radio" name="gp-visibilite" value={k} checked={v.visibilite === k} onChange={() => poser('visibilite')(k)} data-gp-acces={k} />
              <span className="gp-choix-texte"><b>{tr('gp.acces.' + k + '.t')}</b><small>{tr('gp.acces.' + k + '.d')}</small></span>
            </label>)}
          </fieldset>
          <Champ id="gp-moi" libelle={tr('gp.creer.moi')} requis valeur={v.moi} max={40} entree={refs.moi} onChange={poser('moi')} onBlur={() => setVus((o) => ({ ...o, moi: true }))}
            placeholder={tr('gp.creer.moiExemple')} aide={tr('gp.creer.moiAide')} erreur={texteErreur('moi', montrer('moi', 1))} />
          <section className="gp-roles" aria-labelledby="gp-roles-t">
            <h3 id="gp-roles-t" className="gp-champ-libelle">{tr('gp.roles.titre')}</h3>
            <dl>
              {['proprietaire', 'coach', 'membre'].map((k) => <div key={k} className="gp-role-ligne" data-gp-role-def={k}>
                <dt><span className={'gp-puce-role ' + k}>{tr('gp.role.' + k)}</span></dt>
                <dd>{tr('gp.roles.' + k)}</dd>
              </div>)}
            </dl>
            <p className="gp-aide">{tr('gp.roles.note')}</p>
          </section>
        </>}

        {!cree && etape === 2 && <>
          <Champ id="gp-regles" libelle={tr('gp.creer.regles')} multi lignes={8} valeur={v.regles} max={2000} entree={refs.regles} onChange={poser('regles')}
            onBlur={() => setVus((o) => ({ ...o, regles: true }))} placeholder={tr('gp.creer.reglesExemple')} aide={tr('gp.creer.reglesAide')} erreur={texteErreur('regles', montrer('regles', 2))} />
          {!v.regles.trim() && <button type="button" className="gp-btn gp-btn-2" onClick={() => poser('regles')(tr('gp.creer.modele'))} data-gp-modele>{tr('gp.creer.insererModele')}</button>}
          <div className="gp-garantie" data-gp-garantie="rien">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><path d="M8.8 12.2l2.2 2.2 4.2-4.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <div><b>{tr('gp.garantie.t')}</b><p>{tr('gp.garantie.d')}</p></div>
          </div>
        </>}

        {!cree && etape === 3 && <dl className="gp-recap" data-gp-recap>
          <div className="gp-recap-bloc">
            <dt>{tr('gp.creer.etape.identite')}</dt>
            <dd><div className="gp-recap-identite"><Logo photo={photo} nom={v.nom} taille="m" /><div><b data-gp-recap-nom>{v.nom.trim()}</b>
              <p>{v.description.trim() || <span className="gp-vide">{tr('gp.recap.sansDescription')}</span>}</p></div></div></dd>
            <button type="button" className="gp-btn gp-btn-3" onClick={() => setEtape(0)} data-gp-modifier="identite">{tr('gp.modifier')}</button>
          </div>
          <div className="gp-recap-bloc">
            <dt>{tr('gp.creer.etape.acces')}</dt>
            <dd><b data-gp-recap-acces={v.visibilite}>{tr('gp.acces.' + v.visibilite + '.t')}</b><p>{tr('gp.recap.toi', { nom: v.moi.trim() })}</p></dd>
            <button type="button" className="gp-btn gp-btn-3" onClick={() => setEtape(1)} data-gp-modifier="acces">{tr('gp.modifier')}</button>
          </div>
          <div className="gp-recap-bloc">
            <dt>{tr('gp.creer.etape.regles')}</dt>
            <dd>{v.regles.trim() ? <p className="gp-recap-regles" data-gp-recap-regles>{v.regles.trim()}</p> : <p className="gp-vide">{tr('gp.recap.sansRegles')}</p>}</dd>
            <button type="button" className="gp-btn gp-btn-3" onClick={() => setEtape(2)} data-gp-modifier="regles">{tr('gp.modifier')}</button>
          </div>
          <div className="gp-recap-bloc gp-recap-ensuite">
            <dt>{tr('gp.recap.ensuite')}</dt>
            <dd><ul><li>{tr('gp.recap.ensuite1')}</li><li>{tr('gp.recap.ensuite2')}</li><li>{tr('gp.recap.ensuite3')}</li></ul></dd>
          </div>
        </dl>}

        {cree && <div data-gp-cree={cree.id}>
          <div className="gp-succes">
            {/* (19 déc.) La célébration du 18 déc. (badge qui naît, éclat une fois) vit ici : c'est la SEULE création de groupe. */}
            <span className="vrm-gc-cree-scene" data-gc-cree-scene="" aria-hidden="true">
              <span className="vrm-gc-cree-eclat">{ECLATS.map((n, rang) => <i key={n} style={{ '--i': rang }} />)}</span>
              <span className="vrm-gc-cree-badge"><Logo photo={cree.photo} nom={cree.nom} taille="l" /></span>
            </span>
            <div><b>{cree.nom}</b><p>{tr('gp.acces.' + cree.visibilite + '.t')}</p></div>
          </div>
          <Invitation g={cree} onToast={onToast} headers={headers} createur />
        </div>}
        {msg && <p className="gp-erreur gp-erreur-bloc" role="alert" data-gp-msg>{msg}</p>}
      </div>

      <footer className="gp-feuille-pied">
        {cree ? <>
          <button type="button" className="gp-btn gp-btn-3" onClick={onFerme} data-gp-termine>{tr('gp.creer.plusTard')}</button>
          <button type="button" className="gp-btn gp-btn-1" onClick={() => { onFerme(); onOuvrir && onOuvrir(cree.id); }} data-gp-ouvrir>{tr('gp.creer.ouvrir')}</button>
        </> : <>
          {etape > 0 ? <button type="button" className="gp-btn gp-btn-3" onClick={() => setEtape((e) => e - 1)} data-gp-retour>{tr('gp.retour')}</button>
            /* (26 déc., « création simple ») Un nom suffit : sur invitation, sans règles ; tout se change ensuite dans « ⋯ ». */
            : <button type="button" className="gp-btn gp-btn-2" onClick={creer} disabled={occupe} data-gp-creer-direct>{occupe ? tr('gp.unInstant') : tr('rc.creerDirect')}</button>}
          {etape < ETAPES.length - 1
            ? <button type="button" className="gp-btn gp-btn-1" onClick={continuer} data-gp-continuer>{tr('gp.continuer')}</button>
            : <button type="button" className="gp-btn gp-btn-1" onClick={creer} disabled={occupe} aria-busy={occupe ? 'true' : undefined} data-gp-valider>{occupe ? tr('gp.unInstant') : tr('gp.creer.creer')}</button>}
        </>}
      </footer>
    </div>
  </div>;
}
