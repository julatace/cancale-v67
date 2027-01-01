// Les trois choix à la fin de « Nouvel article » (22 déc., annonce-complete) — la règle : src/publier/finPublication.js.
// « Dès que mon ordinateur est connecté » et « Programmer » écrivent UNE tâche dans la file EXISTANTE (`vrm_aussi_file`, par
// `demandesFile` de l'atelier : jamais deux pour ce N°), au nom du compte choisi ; « Publier à la main » ouvre la feuille.
import React from 'react';
import { Groupe, Rangee, Glyphe, Pourquoi, Actions } from '../natif/index.js';
import { tr, date as dateLocale } from '../i18n/index.js';
import { useFileAussi } from '../enAttente/fileAussiApp.js';
import { etatAnnonceFile, idsLusDe, choixParDefaut } from './finPublication.js';

// (22 déc. soir, « Publier tout seul ») `auto` : la décision de src/publier/publierSeul.js était « publier » — la tâche est mise dans
// la file UNE fois, sans toucher (l'extension la fait dans ses plafonds) ; « Annuler » la retire en un toucher tant qu'elle n'est pas
// partie, « Modifier » rouvre la fiche. `onAuto(r)` : prévenu une fois (le journal).
export default function FinPublication({ M, fiche, compte, onMain, auto = false, onAuto = null, onModifier = null }) {
  const { taches, mettre } = useFileAussi(M);
  const [mode, setMode] = React.useState(undefined);   // 'ok' (extension ici) · 'plustard' · null (porte fermée)
  const [heure, setHeure] = React.useState('');
  const [prog, setProg] = React.useState(false);
  const [dit, setDit] = React.useState('');
  const cle = M.cleNum || ((v) => String(v == null ? '' : v).trim().toUpperCase());
  React.useEffect(() => { (async () => { try { const { agirMaintenant } = await import('../agir/porte.js'); const { modeCompte } = await import('../atelier/publier.js'); setMode(modeCompte('vinted', agirMaintenant('vinted', compte, 'publierfile', ''))); } catch (_) { setMode(null); } })(); }, [compte]);
  const job = taches && fiche && fiche.numero != null ? taches['vinted:' + cle(fiche.numero)] : null;
  let ids = new Set(); try { ids = idsLusDe(M.load('vinted_annonce_numeros', {})); } catch (_) {}
  const e = etatAnnonceFile(job, ids);
  const enfiler = async (pl = null) => {
    if (!compte) { setDit(tr('se.pasDeCompte')); return; }
    try {
      const { demandesFile } = await import('../atelier/publier.js');
      const dem = demandesFile({ fiche, choix: { vinted: compte }, taches: taches || {}, avant: {}, cle, attendre: {} });   // SON choix « dès que connecté » VAUT son accord : jamais « attendre » (src/enAttente/fileAussi.js faProchaine)
      if (pl) { const { progDemande } = await import('../serie/programme.js'); for (const d of dem) d.prog = progDemande(pl, 0, 0, 'p' + Date.now().toString(36)); }
      if (!dem.length) return;
      const r = await mettre(dem); setDit(r && r.ok ? '' : tr('apv.fileRatee')); if (r && r.ok) setProg(false);
    } catch (_) { setDit(tr('apv.fileRatee')); }
  };
  const refAuto = React.useRef(false);
  const [annule, setAnnule] = React.useState(false);
  React.useEffect(() => {
    if (!auto || refAuto.current || taches === undefined || !compte || !fiche || fiche.numero == null) return;
    if (job) { refAuto.current = true; return; }   // déjà en file : jamais deux
    refAuto.current = true;
    (async () => { await enfiler(null); if (onAuto) onAuto(); })();
  }, [auto, taches, compte]); // eslint-disable-line react-hooks/exhaustive-deps
  const annulerAuto = async () => {
    try { const { annulerFileAussi } = await import('../enAttente/fileAussiApp.js'); const r = await annulerFileAussi(M, ['vinted:' + cle(fiche.numero)]);
      if (r && r.ok) { setAnnule(true); return tr('na.seul.annule'); } return r && r.raison === 'trop-tard' ? tr('apv.etat.en-cours') : tr('apv.fileRatee'); } catch (_) { return tr('apv.fileRatee'); }
  };
  const defaut = choixParDefaut({ extConnectee: mode === 'ok' });
  const quand = (ms) => { try { return dateLocale(new Date(ms), { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
  const libelle = e.etat === 'aucune' ? '' : tr('apv.etat.' + e.etat, { h: e.a ? quand(e.a) : '', r: e.raison || tr('apv.raisonInconnue') });
  const t = Date.parse(heure); const heureOk = Number.isFinite(t) && t > Date.now() + 60000 && t < Date.now() + 7 * 86400000;
  return (
    <Groupe titre={tr('apv.titre')} attrs={{ 'data-fp': '', 'data-fp-etat': e.etat, 'data-fp-defaut': defaut }}>
      {auto && !annule && e.etat !== 'aucune' && e.etat !== 'annulee' ? (
        <div className="fp-seul" data-fp-seul={e.etat}>
          <p className="pm-pq fp-etat" role="status" data-na-seul="publie">{tr('na.seul.publie')}</p>
          <Actions elements={[
            ...(e.etat === 'attente' || e.etat === 'programmee' ? [{ cle: 'annuler', icone: <Glyphe nom="close" taille={18}/>, libelle: tr('na.seul.annuler'), onClick: annulerAuto, attrs: { 'data-na-seul-annuler': '' } }] : []),
            ...(onModifier ? [{ cle: 'modifier', icone: <Glyphe nom="pencil" taille={18}/>, libelle: tr('na.seul.modifier'), onClick: () => { onModifier(); return ''; }, attrs: { 'data-na-seul-modifier': '' } }] : []),
          ]}/>
          <Pourquoi>{tr('na.seul.pourquoi')}</Pourquoi>
        </div>) : null}
      {annule ? <p className="pm-pq fp-etat" role="status" data-na-seul="annule">{tr('na.seul.annule')}</p> : null}
      {libelle ? <p className="pm-pq fp-etat" role="status" data-fp-libelle={e.etat}>{libelle}</p> : null}
      {e.etat === 'aucune' || e.etat === 'annulee' ? (<>
        <Rangee icone={<Glyphe nom="send" taille={20}/>} titre={tr('apv.connecte')} lignes={2} sousTitre={tr('apv.connecteSous')} sousLignes={2} fin={defaut === 'connecte' ? 'coche' : 'chevron'} onClick={() => enfiler(null)} attrs={{ 'data-fp-choix': 'connecte' }}/>
        <Rangee icone={<Glyphe nom="calendar" taille={20}/>} titre={tr('apv.programmer')} sousTitre={tr('apv.programmerSous')} fin="chevron" onClick={() => setProg((x) => !x)} attrs={{ 'data-fp-choix': 'programmer' }}/>
        {prog ? <div className="fp-prog"><input type="datetime-local" className="fp-heure" value={heure} onChange={(x) => setHeure(x.target.value)} aria-label={tr('apv.programmer')} data-fp-heure=""/>
          <button type="button" className="na-prop-modifier" disabled={!heureOk} onClick={() => enfiler(t)} data-fp-valider=""><Glyphe nom="check" taille={16}/><span>{tr('apv.valider')}</span></button></div> : null}
      </>) : null}
      <Rangee icone={<Glyphe nom="link" taille={20}/>} titre={tr('apv.main')} sousTitre={tr('apm.ouvrirSous')} fin="chevron" onClick={onMain} attrs={{ 'data-fp-choix': 'main', 'data-pm-ouvrir': String(fiche && fiche.numero) }}/>
      {dit ? <p className="ea-raison" role="status">{dit}</p> : null}
      <Pourquoi>{tr('apv.pourquoi')}</Pourquoi>
    </Groupe>
  );
}
