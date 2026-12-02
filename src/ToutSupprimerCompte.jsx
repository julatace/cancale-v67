// ════════════════════════════════════════════════════════════════════════════
//  « TOUT SUPPRIMER » UN COMPTE VINTED — LA FEUILLE (1er déc. 2026)
//  Paramètres → Comptes liés → la carte du compte → Gérer → « Tout supprimer ».
//  La règle : src/compteToutSupprimer.js (exécutée par scripts/audit-compte-tout-supprimer.cjs).
//  Deux temps, sur SON toucher seulement (aucun chemin automatique) :
//    1. ce qui part (les nombres LUS, « — » si pas su) et ce qui reste (N°, déclarations,
//       factures ; ses ventes et achats gardés par défaut), « Télécharger une copie d'abord » ;
//    2. « C'est définitif » : il TAPE le nom du compte, puis « Tout supprimer ».
//  La fin dit ce qui a été fait — « Tout est supprimé » seulement si chaque étape a réussi
//  et que la relecture ne trouve plus rien ; sinon ce qui reste, et « Réessayer ».
//  Aucun import d'App.jsx : les lectures et écritures arrivent en props (`api`).
//  Pas de rouge (§7 : rouge = deux paires sous un N°) ; un seul bouton plein par étape.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from './i18n/index.js';
import { Feuille } from './natif/Feuille.jsx';
import { Groupe } from './natif/Groupe.jsx';
import { Rangee } from './natif/Rangee.jsx';
import { Bouton } from './natif/Bouton.jsx';
import { Glyphe } from './natif/icones.jsx';
import { inventaireCompte, nomConfirme, toutSupprimerCompte, FAMILLES_COMPTA } from './compteToutSupprimer.js';
import './tout-supprimer.css';

const nb = (n) => (n == null ? '—' : String(n));

export function ToutSupprimerCompte({ uid, login = '', nom, ouverte, onFermer, api, copie, onFini }) {
  const [etape, setEtape] = React.useState('lecture');   // lecture · choix · confirmer · encours · fin
  const [inv, setInv] = React.useState(undefined);         // undefined en cours · null pas su · {lignes, comptes}
  const [rallume, setRallume] = React.useState(undefined); // true · false · null (pas su)
  const [garder, setGarder] = React.useState(true);
  const [tape, setTape] = React.useState('');
  const [res, setRes] = React.useState(null);
  const [cp, setCp] = React.useState({ etat: 'repos' });

  const compter = React.useCallback(async () => {
    setEtape('lecture'); setInv(undefined); setRallume(undefined);
    const [i, r] = await Promise.all([
      inventaireCompte(uid, api.lire).catch(() => null),
      Promise.resolve(api.lireRallume ? api.lireRallume(uid) : false).catch(() => null),
    ]);
    setInv(i); setRallume(r); setEtape('choix');
  }, [uid, api]);
  React.useEffect(() => { if (ouverte) { setGarder(true); setTape(''); setRes(null); setCp({ etat: 'repos' }); compter(); } }, [ouverte, compter]);

  const fermer = () => { if (etape !== 'encours') onFermer(); };
  const lancer = async () => {
    setEtape('encours');
    let r;
    try { r = await toutSupprimerCompte({ uid, login, garderCompta: garder, api }); }
    catch (_) { r = { ok: false, etape: 'effacement', exclu: false, effacees: 0, gardees: 0, restantes: null }; }
    setRes(r); setEtape('fin');
    if (onFini) onFini(r, { garder });
  };
  const faireCopie = async () => {
    if (!copie || cp.etat === 'encours') return;
    setCp({ etat: 'encours' });
    try {
      const ids = new Set(((inv && inv.lignes) || []).map((l) => l.id));
      const z = await copie(ids);
      setCp(z && z.complet ? { etat: 'fini', nom: z.nom } : { etat: 'incomplet', manques: (z && z.manques) || [] });
    } catch (_) { setCp({ etat: 'echec' }); }
  };

  const c = inv && inv.comptes;
  const bloque = rallume === true ? tr('tsc.rallume') : rallume == null && etape === 'choix' ? tr('tsc.rallumePasSu') : !inv ? tr('tsc.lectureKO') : '';
  const nEfface = inv ? inv.lignes.filter((l) => !(garder && FAMILLES_COMPTA.includes(l.famille))).length : null;
  const ligne = (cle, n, attr) => <Rangee key={cle} titre={tr(cle)} valeur={nb(n)} attrs={{ 'data-tsc-ligne': attr, 'data-tsc-n': n == null ? '' : String(n) }}/>;

  let corps = null, pied = null;
  if (etape === 'lecture') {
    corps = <p className="tsc-attente" role="status" data-tsc-etape="lecture"><span className="n-roue" aria-hidden="true"/>{tr('tsc.lecture')}</p>;
  } else if (etape === 'choix') {
    corps = (
      <div data-tsc-etape="choix">
        {inv ? (
          <>
            <Groupe titre={tr('tsc.part')} niveau={3} pied={tr('tsc.lignes', { n: nb(nEfface) })} attrs={{ 'data-tsc-part': '' }}>
              {ligne('tsc.annonces', c.annonces, 'annonces')}
              {c.archivees ? ligne('tsc.archivees', c.archivees, 'archivees') : null}
              {c.brouillons ? ligne('tsc.brouillons', c.brouillons, 'brouillons') : null}
              {ligne('tsc.conversations', c.conversations, 'conversations')}
              {c.bordereaux ? ligne('tsc.bordereaux', c.bordereaux, 'bordereaux') : null}
              {!garder ? ligne('tsc.ventes', c.ventes, 'ventes') : null}
              {!garder ? ligne('tsc.achats', c.achats, 'achats') : null}
              {!garder && c.versements ? ligne('tsc.versements', c.versements, 'versements') : null}
              <Rangee titre={tr('tsc.reglages')} attrs={{ 'data-tsc-ligne': 'reglages' }}/>
            </Groupe>
            <Groupe titre={tr('tsc.reste')} niveau={3} attrs={{ 'data-tsc-reste': '' }}>
              <Rangee titre={tr('tsc.numeros')} sousTitre={tr('tsc.numeros.sous')} sousLignes={2} attrs={{ 'data-tsc-garde': 'numeros' }}/>
              <Rangee titre={tr('tsc.legal')} sousTitre={tr('tsc.legal.sous')} sousLignes={2} attrs={{ 'data-tsc-garde': 'legal' }}/>
              <Rangee titre={tr('tsc.compta')} sousTitre={garder ? tr('tsc.compta.oui') : tr('tsc.compta.non')} sousLignes={2}
                interrupteur={{ actif: garder, onChange: (v) => setGarder(!!v), attrs: { 'data-tsc-garder-bouton': '', 'aria-label': tr('tsc.compta') } }}
                attrs={{ 'data-tsc-garder-compta': garder ? 'oui' : 'non' }}/>
            </Groupe>
            <details className="tsc-pourquoi" data-tsc-pourquoi="">
              <summary>{tr('tsc.extension')}</summary>
              <p>{tr('tsc.pourquoi')}</p>
            </details>
            {copie ? (
              <div className="tsc-copie">
                <Bouton variante="teinte" icone={<Glyphe nom="archive"/>} chargement={cp.etat === 'encours'} onClick={faireCopie} attrs={{ 'data-tsc-copie': cp.etat }}>
                  {cp.etat === 'encours' ? tr('tsc.copie.encours') : tr('tsc.copie')}
                </Bouton>
                {cp.etat === 'fini' ? <p role="status" data-tsc-copie-fin="complet">{tr('tsc.copie.fini', { nom: cp.nom })}</p> : null}
                {cp.etat === 'incomplet' ? <p role="status" data-tsc-copie-fin="incomplet">{tr('tsc.copie.incomplet', { manques: cp.manques.join(' · ') })}</p> : null}
                {cp.etat === 'echec' ? <p role="alert" data-tsc-copie-fin="echec">{tr('tsc.copie.echec')}</p> : null}
              </div>
            ) : null}
          </>
        ) : (
          <div className="tsc-ko" data-tsc-lecture="ko">
            <p role="alert">{tr('tsc.lectureKO')}</p>
            <Bouton variante="teinte" onClick={compter} attrs={{ 'data-tsc-relire': '' }}>{tr('tsc.relire')}</Bouton>
          </div>
        )}
      </div>
    );
    pied = <Bouton variante="plein" indisponible={!!bloque} raison={bloque} onClick={() => { setTape(''); setEtape('confirmer'); }} attrs={{ 'data-tsc-continuer': '' }}>{tr('tsc.continuer')}</Bouton>;
  } else if (etape === 'confirmer') {
    const okNom = nomConfirme(tape, nom);
    corps = (
      <div className="tsc-confirmer" data-tsc-etape="confirmer">
        <p className="tsc-definitif">{tr('tsc.definitif')}</p>
        <label className="tsc-champ">
          <span>{tr('tsc.taper', { nom })}</span>
          <input type="text" value={tape} onChange={(e) => setTape(e.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false}
            aria-label={tr('tsc.champ')} data-tsc-nom="" placeholder={nom}/>
        </label>
        <Bouton variante="texte" onClick={() => setEtape('choix')} attrs={{ 'data-tsc-retour': '' }}>{tr('tsc.retour')}</Bouton>
      </div>
    );
    pied = <Bouton variante="plein" icone={<Glyphe nom="trash"/>} indisponible={!okNom} raison={okNom ? '' : tr('tsc.taper', { nom })} onClick={lancer} attrs={{ 'data-tsc-supprimer': okNom ? 'pret' : 'attend' }}>{tr('tsc.supprimer')}</Bouton>;
  } else if (etape === 'encours') {
    corps = <p className="tsc-attente" role="status" data-tsc-etape="encours"><span className="n-roue" aria-hidden="true"/>{tr('tsc.encours')}</p>;
  } else if (etape === 'fin' && res) {
    const raison = res.ok ? '' : res.etape === 'exclusion' ? tr('tsc.partiel.exclusion') : res.etape === 'lecture' ? tr('tsc.partiel.lecture')
      : res.etape === 'verification' ? tr('tsc.partiel.verif') : res.restantes > 0 ? tr('tsc.partiel.restent', { n: res.restantes })
      : res.etape === 'compte' ? tr('tsc.partiel.compte') : res.etape === 'cartes' ? tr('tsc.partiel.cartes') : tr('tsc.partiel.verif');
    corps = (
      <div className="tsc-fin" data-tsc-etape="fin" data-tsc-ok={res.ok ? 'oui' : 'non'} data-tsc-effacees={res.effacees} data-tsc-restantes={res.restantes == null ? '' : res.restantes} data-tsc-gardees={res.gardees}>
        <p className="tsc-fin-titre" role={res.ok ? 'status' : 'alert'}><Glyphe nom={res.ok ? 'check' : 'alert'}/>{res.ok ? tr('tsc.fini') : tr('tsc.partiel')}</p>
        {res.ok ? <p>{tr('tsc.fini.detail', { n: res.effacees })}{res.gardees ? ' ' + tr('tsc.fini.garde', { n: res.gardees }) : ''}</p> : <p>{raison}</p>}
      </div>
    );
    pied = res.ok
      ? <Bouton variante="plein" onClick={onFermer} attrs={{ 'data-tsc-fermer': '' }}>{tr('tsc.fermer')}</Bouton>
      : <Bouton variante="plein" onClick={lancer} attrs={{ 'data-tsc-reessayer': '' }}>{tr('tsc.reessayer')}</Bouton>;
  }

  return (
    <Feuille ouverte={ouverte} onFermer={fermer} titre={tr('tsc.titre')} pied={pied} detente="pleine" className="tsc-feuille" attrs={{ 'data-tout-supprimer': uid }}>
      <p className="tsc-sous" data-tsc-compte="">{tr('tsc.sous', { nom })}</p>
      {corps}
    </Feuille>
  );
}
export default ToutSupprimerCompte;
