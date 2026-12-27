// ── « BRAVO, TON COMPTE VINTED EST UN COMPTE PRO » — À L'ÉCRAN (16 déc.) ─────────────────
// La règle : src/compteProSiret.js (pure). Ce fichier se charge À LA DEMANDE (App.jsx, après
// l'ouverture) : il lit les profils Vinted (projection, jamais `select=data`), et pour un compte
// PROUVÉ Pro jamais félicité, monte UNE feuille :
//   1. « Bravo » (+ le SIRET s'il est lu dans le profil Pro) · « Renseigner mon entreprise » / « Non merci » (20 déc. : UNE fois, pour de bon) ;
//   2. son SIRET (14 chiffres, clé de Luhn ; La Poste à part) ⇒ « Chercher au registre officiel » ;
//   3. « Voici ce que le registre officiel dit de ton entreprise » + « Source : registre officiel
//      (INSEE/SIRENE), lu le … » ; ce qui sera écrit (champs VIDES seulement, modifiables), les
//      questions que le registre ne tranche pas (statut, TVA, avec « Je ne sais pas »), la
//      suggestion URSSAF, « Tout renseigner » (complet / manque, un toucher chacun) ;
//   4. « C'est bien moi » : la fiche RELUE juste avant (lecture ratée ⇒ rien écrit), seuls ses
//      champs vides reçoivent une valeur ; puis statut, taux, activité s'ils n'étaient pas posés.
// Les `data-cps-*` sont ce que lisent les bancs (jamais un libellé, §6.4).
import { doitAttendre } from './feuillesSeules.js';   // (22 déc.) attendre qu'aucune autre feuille ne soit ouverte
import React from 'react';
import { tr, date as dateFmt, heure as heureFmt } from './i18n/index.js';
import { Feuille, Groupe, Rangee, Bouton, Champ, TuileRadio } from './natif/index.js';
import './compte-pro-siret.css';
import './design/debut.css';   // (27 déc.) le style commun des moments du début
import {
  siretSaisi, revueRegistre, ecritureCestMoi, toutRenseigner, comptesProAFeliciter,
  CLE_BRAVO_LIGNE, bravoAMontrer, proDejaDit, etatFerme, etatFait, CLE_BRAVO_ATTENTE, attenteValide, etatDepuisAttente,
} from './compteProSiret.js';
import { natureEnMots } from './entrepriseRecherche.js';
import { REGIMES_TVA } from './facturePro/regleFiche.js';   // (24 déc., vitesse) la part légère : sans le gabarit des e-mails
import { CLE_PAYS, horsFrance } from './pays.js';

const ID_FICHE = 'vrm_pro_facture';
import { lireProfilsComptes } from './lectureProfils.js';   // (20 déc.) LA lecture partagée avec le robot
const groupeSiret = (ch) => String(ch || '').replace(/^(\d{3})(\d{3})(\d{3})(\d{5})$/, '$1 $2 $3 $4');
const DELAI_LECTURE_MS = 4000;

// (19 déc., bug de Julien : la feuille revenait à chaque ouverture) Tout se lit et s'écrit dans SON compte
// (src/compteProSiret.js §9) : « Ma facture » avec un SIRET valide ⇒ plus jamais ; « C'est bien moi » réussi ⇒ plus jamais ;
// (20 déc.) « Ma facture » entamée ⇒ plus jamais ; « Plus tard » ou la croix ⇒ plus jamais, pour aucun compte (src/compteProSiret.js §9).
// L'ancien drapeau du navigateur (avant le 19 déc.) est seulement LU. Une lecture ratée ⇒ la feuille se tait.
// (22 déc., §10) Son choix part dans SON compte, retenté 3 fois ; s'il n'y arrive pas (réseau coupé), il est gardé EN ATTENTE
// sur cet appareil (`vrm_pro_bravo_attente`, jamais à la place du compte) : la feuille se tait et l'ouverture suivante le renvoie.
const ANCIEN_DRAPEAU = 'vrm_pro_bravo_vu';
const ESSAIS_MS = [0, 2000, 8000];
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const ecrireUneFois = async (deps, f) => {
  try {
    const avant = await deps.lireReglage(CLE_BRAVO_LIGNE);
    if (avant === null || avant === undefined) return false;           // relue ratée : rien écrit
    return !!(await deps.ecrireReglage(CLE_BRAVO_LIGNE, f(avant), avant));
  } catch (_) { return false; }
};
const poserAttente = (deps, a) => { try { if (deps.save) deps.save(CLE_BRAVO_ATTENTE, a); } catch (_) {} };
const marquerBravo = async (deps, f, attente) => {
  for (const ms of ESSAIS_MS) {
    if (ms) await pause(ms);
    if (await ecrireUneFois(deps, f)) { if (attente) poserAttente(deps, null); return true; }
  }
  if (attente) poserAttente(deps, attente);   // gardé ici, renvoyé à la prochaine ouverture
  return false;
};

export default function CompteProSiretHote({ deps, retenu = false, autresFeuilles = 0 }) {
  // (22 déc., finitions — train 5) Elle s'ouvre SEULE : tant qu'une autre feuille est ouverte (la Déclaration d'Argent…), elle attend ;
  // une fois montrée, sa propre feuille compte dans `autresFeuilles` : le verrou `montree` la garde ouverte.
  const [montree, setMontree] = React.useState(false);
  const [liste, setListe] = React.useState(null);     // null : pas encore lu (ou lecture ratée : on se tait)
  const [ferme, setFerme] = React.useState(false);
  React.useEffect(() => {
    let mort = false;
    const t = setTimeout(() => {
      // Les profils d'abord : aucun compte PROUVÉ Pro ⇒ rien d'autre n'est lu (ni Ma facture, ni la ligne du « Plus tard »).
      // Le nuage pas encore lu (ou pas su) ⇒ rien : les anciennes clés de `main` et l'attente se lisent APRÈS lui.
      if (typeof deps.isCloudReady === 'function' && !deps.isCloudReady()) { setListe([]); return; }
      // (le pays se lit APRÈS le nuage : avant, `vrm_pays` n'est pas encore arrivé et vaudrait la France)
      // (22 déc., international-22dec) Hors de France, pas de SIRET : ses numéros se remplissent dans « Ma facture » (une seule fiche).
      try { if (horsFrance(typeof deps.pays === 'function' ? deps.pays() : deps.load ? deps.load(CLE_PAYS, null) : 'FR')) { setListe([]); return; } } catch (_) {}
      let attente = null; try { attente = deps.load ? deps.load(CLE_BRAVO_ATTENTE, null) : null; } catch (_) { attente = null; }
      // Un choix resté en attente sur cet appareil : renvoyé dans SON compte, et la feuille se tait.
      if (attenteValide(attente)) { const a = attente; marquerBravo(deps, (e) => etatDepuisAttente(e, a) || etatFerme(e), a); setListe([]); return; }
      lireProfilsComptes(deps.lireTout).then(async (rows) => {
        if (mort || !Array.isArray(rows)) return;
        const pros = comptesProAFeliciter(rows, deps.typeCompteVinted, null);
        if (!pros.length) { setListe([]); return; }
        const [fiche, etat] = await Promise.all([
          // La lecture AU MONTAGE partagée (une requête pour toutes les cartes qui lisent Ma facture : budget-vitesse).
          Promise.resolve().then(() => (deps.lireReglageMontage || deps.lireReglage)(ID_FICHE)).catch(() => null),
          Promise.resolve().then(() => deps.lireReglage(CLE_BRAVO_LIGNE)).catch(() => null),
        ]);
        if (mort) return;
        let vuLocal = null; try { vuLocal = deps.load ? deps.load(ANCIEN_DRAPEAU, null) : null; } catch (_) { vuLocal = null; }
        // (22 déc.) Son entreprise sous une ANCIENNE clé (réglages de reçu d'avant « Ma facture », ligne `main`) compte aussi.
        let anciennes = null; try { anciennes = deps.load ? { invoiceSettings: deps.load('vinted_invoice_settings', null), entreprises: deps.load('vinted_entreprises', null) } : null; } catch (_) { anciennes = null; }
        // UNE invitation par vendeur : le premier compte Pro seulement, jamais un deuxième après qu'il a fermé la première.
        // (27 déc.) … ni après « Compte pro détecté » ou le robot : le sujet est dit UNE fois, par une seule voix.
        let dejaDit = false; try { dejaDit = !!(deps.load && proDejaDit({ registre: deps.load('vrm_comptes_pro', null), questions: deps.load('vrm_questions_posees', null), robot: deps.load('vrm_robot_guide', null) })); } catch (_) { dejaDit = false; }
        setListe(bravoAMontrer({ fiche, etat, vuLocal, anciennes, dejaDit }) ? pros.slice(0, 1) : []);
      }).catch(() => {});
    }, DELAI_LECTURE_MS);
    return () => { mort = true; clearTimeout(t); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const compte = Array.isArray(liste) && liste.length ? liste[0] : null;
  const attend = doitAttendre({ retenu, autres: autresFeuilles, montree });
  React.useEffect(() => { if (compte && !ferme && !attend && !montree) setMontree(true); }, [compte, ferme, attend, montree]);
  // (27 déc., « c'est une fois ») Retenu dès qu'elle est VUE : page rechargée ou téléphone verrouillé sans la fermer ⇒ elle ne revient pas.
  const vue = !!(compte && !ferme && !retenu && montree), uidVu = compte ? String(compte.uid) : '';
  React.useEffect(() => {
    if (!vue) return;
    if (typeof deps.noterQuestion === 'function') { try { deps.noterQuestion('comptePro:vinted:' + uidVu, 'vu'); } catch (_) {} }
    marquerBravo(deps, (e) => etatFerme(e), { at: new Date().toISOString(), quoi: 'fermee' });
  }, [vue, uidVu]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!compte || ferme) return null;
  const suivant = () => { setListe((l) => (Array.isArray(l) ? l.slice(1) : l)); };
  return <FeuilleComptePro key={compte.uid} compte={compte} deps={deps} ouverte={!retenu && montree}
    onFait={() => { const a = { at: new Date().toISOString(), quoi: 'fait', uid: String(compte.uid) }; marquerBravo(deps, (e) => etatFait(e, compte.uid), a); }}
    onFermer={(fait) => { if (!fait) marquerBravo(deps, (e) => etatFerme(e), { at: new Date().toISOString(), quoi: 'fermee' }); suivant(); setFerme(true); }}/>;
}

function Ligne({ cle, titre, valeur }) {
  return <Rangee titre={titre} sousTitre={valeur} sousLignes={2} attrs={{ 'data-cps-montre': cle }}/>;
}

export function FeuilleComptePro({ compte, deps, ouverte = true, onFermer: onFermerHote, onFait }) {
  const [etape, setEtape] = React.useState('bravo');          // bravo · siret · cherche · revue · fait
  const [siret, setSiret] = React.useState(compte.siretLu ? compte.siretLu.siret : '');
  const [fiche, setFiche] = React.useState(undefined);         // undefined lecture · null pas su · objet
  const [rep, setRep] = React.useState(null);
  const [luLe, setLuLe] = React.useState('');
  const [corr, setCorr] = React.useState({});
  const [rep2, setRep2] = React.useState({ regime: '', tvaRegime: '', taux: true, email: '' });
  const [occupe, setOccupe] = React.useState(false);
  const [erreur, setErreur] = React.useState('');
  const [manque, setManque] = React.useState(null);
  const faitRef = React.useRef(false);
  const onFermer = () => { if (onFermerHote) onFermerHote(faitRef.current); };
  const refQuestions = React.useRef(null), refEmail = React.useRef(null);
  const actuels = () => ({ regime: deps.load('vinted_regime', null), taux: deps.load('vinted_urssaf_taux', null), microOptions: deps.load('vrm_micro_options', null) });

  React.useEffect(() => {
    let mort = false;
    Promise.resolve().then(() => (deps.lireReglageMontage || deps.lireReglage)(ID_FICHE)).then((d) => {
      if (mort) return;
      const f = d === null || d === undefined ? null : { ...(d || {}) };
      setFiche(f);
      if (f && f.siret && !compte.siretLu) setSiret(String(f.siret));
    }).catch(() => { if (!mort) setFiche(null); });
    return () => { mort = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const s = siretSaisi(siret);
  const chercher = async () => {
    if (s.etat !== 'ok') return;
    setEtape('cherche'); setErreur('');
    let j = null;
    try { j = await deps.chercherEntreprise(s.ch); } catch (_) { j = null; }
    setRep(j && typeof j === 'object' ? j : { etat: 'passu' });
    setLuLe(new Date().toISOString());
    setCorr({});
    setEtape('revue');
  };
  const a = actuels();
  const revue = rep ? revueRegistre(rep, { fiche: fiche || {}, nomsVinted: compte.noms, saisi: s.ch }) : null;
  const prevu = revue ? ecritureCestMoi(revue, { corrections: corr, reponses: rep2, actuels: { ...a, fiche: fiche || {} } }) : null;
  const ficheApres = { ...(fiche || {}), ...((prevu && prevu.fiche) || {}) };
  const regimeApres = a.regime || (prevu && prevu.regime) || null;
  const liste = revue && revue.etat === 'trouve' ? toutRenseigner(ficheApres, regimeApres) : [];

  const confirmer = async () => {
    if (!revue || revue.etat !== 'trouve' || occupe) return;
    setOccupe(true); setErreur('');
    try {
      // Lire-fusionner-réécrire : la fiche RELUE (une saisie faite ailleurs entre-temps reste la sienne).
      const frais = await deps.lireReglage(ID_FICHE);
      if (frais === null || frais === undefined) { setErreur(tr('cps.erreur.lecture')); return; }
      const w = ecritureCestMoi(revue, { corrections: corr, reponses: rep2, actuels: { ...actuels(), fiche: frais } });
      if (!w) return;
      if (Object.keys(w.fiche).length) {
        const fusion = { ...frais, ...w.fiche };
        const ok = await deps.ecrireReglage(ID_FICHE, fusion, frais);
        if (!ok) { setErreur(tr('cps.erreur.ecriture')); return; }
        setFiche(fusion);
        try { window.dispatchEvent(new CustomEvent('vrm:fiche-facturation', { detail: fusion })); } catch (_) {}
      }
      const poser = (k, v) => new Promise((res) => deps.save(k, v, (ok) => res(ok !== false)));
      if (w.regime) await poser('vinted_regime', w.regime);
      if (w.microOptions) await poser('vrm_micro_options', w.microOptions);
      if (w.taux != null) await poser('vinted_urssaf_taux', w.taux);
      faitRef.current = true;
      if (onFait) await onFait();
      setManque(toutRenseigner({ ...frais, ...w.fiche }, actuels().regime || w.regime || null));
      setEtape('fait');
    } finally { setOccupe(false); }
  };

  const geste = (g) => {
    if (g === 'facture') { onFermer && onFermer(); deps.ouvrirFactures && deps.ouvrirFactures(); return; }
    const el = g === 'email' ? refEmail.current : refQuestions.current;
    if (el) { try { el.scrollIntoView({ block: g === 'email' ? 'center' : 'start', behavior: 'smooth' }); const i = el.querySelector('input,button'); if (i) i.focus({ preventScroll: true }); } catch (_) {} }
  };

  let titre = tr('cps.titre.bravo'), corps = null, pied = null;
  if (etape === 'bravo') {
    corps = (
      <div className="vrm-cps" data-cps-etape="bravo">
        <p className="vrm-cps-grand">{tr('cps.bravo.texte', { compte: compte.login || compte.uid })}</p>
        {compte.siretLu ? <p className="vrm-cps-note" data-cps-siret-lu={compte.siretLu.cle}>{tr('cps.bravo.siretLu', { siret: groupeSiret(compte.siretLu.siret) })}</p>
          : <p className="vrm-cps-note" data-cps-siret-lu="">{tr('cps.bravo.siretPasLu')}</p>}
        <div className="vrm-cps-gestes">
          <Bouton variante="plein" large attrs={{ 'data-cps-renseigner': '' }} onClick={() => setEtape('siret')}>{tr('cps.bravo.renseigner')}</Bouton>
          <Bouton variante="texte" attrs={{ 'data-cps-plus-tard': '' }} onClick={onFermer}>{tr('cps.bravo.nonMerci')}</Bouton>
        </div>
        <p className="vrm-cps-note" data-cps-une-fois="">{tr('cps.bravo.uneFois')}</p>
      </div>
    );
  } else if (etape === 'siret' || etape === 'cherche') {
    titre = tr('cps.titre.siret');
    corps = (
      <div className="vrm-cps" data-cps-etape={etape}>
        <Champ libelle={tr('cps.siret.libelle')} valeur={siret} inputMode="numeric" placeholder={tr('cps.siret.exemple')} onChange={setSiret}
          attrs={{ 'data-cps-siret': '', onKeyDown: (e) => { if (e.key === 'Enter') { e.preventDefault(); chercher(); } } }}/>
        <p className="vrm-cps-note" data-cps-siret-etat={s.etat} role="status">
          {s.etat === 'ok' ? tr('cps.siret.ok') : s.etat === 'court' ? tr('cps.siret.court', { n: s.ch.length }) : s.etat === 'cle' ? tr('cps.siret.cle') : tr('cps.siret.aide')}
        </p>
        <p className="vrm-cps-note">{tr('cps.siret.source')}</p>
      </div>
    );
    pied = <Bouton variante="plein" large chargement={etape === 'cherche'} indisponible={s.etat !== 'ok' || etape === 'cherche'} raison={tr('cps.siret.aide')}
      attrs={{ 'data-cps-chercher': '' }} onClick={chercher}>{tr('cps.siret.chercher')}</Bouton>;
  } else if (etape === 'revue' && revue) {
    titre = tr('cps.titre.revue');
    const refus = revue.etat !== 'trouve';
    const libRegime = (v) => (REGIMES_TVA.find((x) => x.v === v) || {}).l || v;
    corps = (
      <div className="vrm-cps" data-cps-etape="revue" data-cps-etat={revue.etat}>
        {refus ? (
          <div className="vrm-cps-refus" role="alert" data-cps-refus={revue.etat}>
            <p className="vrm-cps-grand">{tr('cps.refus.' + revue.etat, { nom: revue.etat === 'nom-different' ? revue.nom : revue.nom ? `(${revue.nom})` : '' })}</p>
            {revue.etat === 'nom-different' ? <p className="vrm-cps-note">{tr('cps.refus.nomsVinted', { noms: compte.noms.join(' · ') })}</p> : null}
          </div>
        ) : null}
        {revue.montre.length ? (
          <Groupe titre={tr('cps.revue.dit')} niveau={3} pied={tr('cps.revue.source', { date: dateFmt(luLe, { day: 'numeric', month: 'long', year: 'numeric' }), heure: heureFmt(luLe) })}>
            {revue.montre.map((m) => <Ligne key={m.cle} cle={m.cle} titre={tr('cps.champ.' + m.cle)}
              valeur={m.cle === 'forme' ? natureEnMots(m.valeur) : m.cle === 'creation' ? dateFmt(m.valeur + 'T12:00:00', { day: 'numeric', month: 'long', year: 'numeric' })
                : m.cle === 'etat' ? tr('cps.etat.' + m.valeur) : m.cle === 'ei' ? tr('cps.ei.' + m.valeur) : m.cle === 'siret' ? groupeSiret(m.valeur) : m.valeur}/>)}
            {revue.tva ? <Rangee titre={tr('cps.champ.tvaCalcule')} sousTitre={`${revue.tva.numero} · ${tr(revue.tva.auRegistre ? 'cps.tva.auRegistre' : 'cps.tva.aConfirmer')}`} sousLignes={2}
              attrs={{ 'data-cps-montre': 'tva', 'data-cps-tva': revue.tva.numero, 'data-cps-tva-registre': revue.tva.auRegistre ? '1' : '0' }}/> : null}
          </Groupe>
        ) : null}
        {refus ? null : (
          <>
            <Groupe titre={tr('cps.revue.ecrit')} niveau={3} pied={tr('cps.revue.ecritPied')}>
              {revue.champs.map((l) => l.cas === 'vide'
                ? <div key={l.champ} className="vrm-cps-champ" data-cps-champ={l.champ} data-cps-cas="vide">
                    <Champ libelle={tr('cps.champ.' + l.champ)} valeur={Object.prototype.hasOwnProperty.call(corr, l.champ) ? corr[l.champ] : l.valeur}
                      onChange={(v) => setCorr((c) => ({ ...c, [l.champ]: v }))}/>
                  </div>
                : <Rangee key={l.champ} titre={tr('cps.champ.' + l.champ)} sousTitre={l.cas === 'egal' ? tr('cps.cas.egal') : tr('cps.cas.garde', { valeur: l.actuel })}
                    sousLignes={2} attrs={{ 'data-cps-champ': l.champ, 'data-cps-cas': l.cas }}/>)}
            </Groupe>
            <div ref={refQuestions} className="vrm-cps-questions">
              {!a.regime ? (
                <fieldset className="vrm-cps-q" data-cps-question="regime">
                  <legend>{tr('cps.q.regime')}</legend>
                  <div className="vrm-cps-choix" role="radiogroup">
                    {['micro', 'societe', 'jsp'].map((v) => <TuileRadio key={v} choisi={rep2.regime === v} className="vrm-cps-tuile" attrs={{ 'data-cps-regime': v }}
                      onChoisir={() => setRep2((x) => ({ ...x, regime: v }))}>{tr('cps.q.regime.' + v)}</TuileRadio>)}
                  </div>
                  {rep2.regime === 'jsp' ? <p className="vrm-cps-note" data-cps-aide="regime">{tr('cps.q.regime.aide')}</p> : null}
                </fieldset>
              ) : null}
              {!(fiche && fiche.tva_regime) ? (
                <fieldset className="vrm-cps-q" data-cps-question="tva">
                  <legend>{tr('cps.q.tva')}</legend>
                  <div className="vrm-cps-choix" role="radiogroup">
                    {[...REGIMES_TVA.map((x) => x.v), 'jsp'].map((v) => <TuileRadio key={v} choisi={rep2.tvaRegime === v} className="vrm-cps-tuile" attrs={{ 'data-cps-tvaregime': v }}
                      onChoisir={() => setRep2((x) => ({ ...x, tvaRegime: v }))}>{v === 'jsp' ? tr('cps.q.jsp') : libRegime(v)}</TuileRadio>)}
                  </div>
                  {rep2.tvaRegime === 'jsp' ? <p className="vrm-cps-note" data-cps-aide="tva">{tr('cps.q.tva.aide')}</p> : null}
                </fieldset>
              ) : null}
              {revue.suggestion && (a.regime === 'micro' || rep2.regime === 'micro') && (a.taux == null || a.taux === '') ? (
                <label className="vrm-cps-suggestion" data-cps-suggestion={revue.suggestion.taux}>
                  <input type="checkbox" checked={!!rep2.taux} onChange={(e) => setRep2((x) => ({ ...x, taux: e.target.checked }))} data-cps-taux=""/>
                  <span>{tr('cps.suggestion', { taux: String(revue.suggestion.taux).replace('.', ',') })}</span>
                </label>
              ) : null}
              <p className="vrm-cps-note" data-cps-impots="">{tr('cps.impots')}</p>
            </div>
            <Groupe titre={tr('cps.tout.titre')} niveau={3}>
              {liste.map((l) => (
                <div key={l.cle} className="vrm-cps-tout" data-cps-tout={l.cle} data-cps-ok={l.ok ? '1' : '0'}>
                  <span className="vrm-cps-coche" aria-hidden="true">{l.ok ? '✓' : '·'}</span>
                  <span className="vrm-cps-tout-t">{tr('cps.tout.' + l.cle)}<small>{tr(l.ok ? 'cps.tout.complet' : 'cps.tout.manque')}</small></span>
                  {!l.ok && l.cle !== 'email' ? <Bouton variante="texte" attrs={{ 'data-cps-geste': l.geste }} onClick={() => geste(l.geste)}>{tr('cps.tout.geste.' + l.geste)}</Bouton> : null}
                </div>
              ))}
              {!(fiche && fiche.email) ? (
                <div ref={refEmail} className="vrm-cps-champ" data-cps-champ="email">
                  <Champ libelle={tr('cps.champ.email')} valeur={rep2.email} inputMode="email" placeholder={tr('cps.champ.emailExemple')} onChange={(v) => setRep2((x) => ({ ...x, email: v }))}/>
                </div>
              ) : null}
            </Groupe>
          </>
        )}
      </div>
    );
    pied = refus
      ? <Bouton variante="plein" large attrs={{ 'data-cps-autre': '' }} onClick={() => { setRep(null); setEtape('siret'); }}>{tr(revue.etat === 'passu' ? 'cps.reessayer' : 'cps.autreSiret')}</Bouton>
      : <Bouton variante="plein" large chargement={occupe} indisponible={fiche === undefined || fiche === null} raison={tr('cps.erreur.lecture')}
          attrs={{ 'data-cps-cestmoi': '' }} onClick={confirmer}>{tr('cps.cestMoi')}</Bouton>;
    // (19 déc.) Un enregistrement raté se dit AU-DESSUS du bouton, toujours visible : en bas de la revue, il passait inaperçu
    // (Julien croyait sa facture enregistrée). Jamais « C'est fait » sans l'écriture acceptée.
    if (erreur) pied = <div className="vrm-cps-pied"><p className="vrm-cps-refus" role="alert" data-cps-erreur="">{erreur}</p>{pied}</div>;
  } else if (etape === 'fait') {
    titre = tr('cps.titre.fait');
    corps = (
      <div className="vrm-cps" data-cps-etape="fait">
        <p className="vrm-cps-grand">{tr('cps.fait.texte')}</p>
        <Groupe titre={tr('cps.tout.titre')} niveau={3}>
          {(manque || []).map((l) => (
            <div key={l.cle} className="vrm-cps-tout" data-cps-tout={l.cle} data-cps-ok={l.ok ? '1' : '0'}>
              <span className="vrm-cps-coche" aria-hidden="true">{l.ok ? '✓' : '·'}</span>
              <span className="vrm-cps-tout-t">{tr('cps.tout.' + l.cle)}<small>{tr(l.ok ? 'cps.tout.complet' : 'cps.tout.manque')}</small></span>
            </div>
          ))}
        </Groupe>
      </div>
    );
    pied = <Bouton variante="plein" large attrs={{ 'data-cps-ouvrir-facture': '' }} onClick={() => geste('facture')}>{tr('cps.fait.ouvrir')}</Bouton>;
  }
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={titre} detente={etape === 'revue' ? 'pleine' : 'auto'} pied={pied} attrs={{ 'data-cps-feuille': compte.uid }} z={deps.z || null}>
      {corps}
    </Feuille>
  );
}
