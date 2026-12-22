// Les trois choix à la fin de « Nouvel article » (22 déc., annonce-complete) — la règle : src/publier/finPublication.js.
// « Dès que mon ordinateur est connecté » et « Programmer » écrivent UNE tâche dans la file EXISTANTE (`vrm_aussi_file`, par
// `demandesFile` de l'atelier : jamais deux pour ce N°), au nom du compte choisi ; « Publier à la main » ouvre la feuille.
import React from 'react';
import { Groupe, Rangee, Glyphe, Pourquoi } from '../natif/index.js';
import { tr } from '../i18n/index.js';
import { useFileAussi } from '../enAttente/fileAussiApp.js';
import { etatAnnonceFile, idsLusDe, choixParDefaut } from './finPublication.js';

export default function FinPublication({ M, fiche, compte, onMain }) {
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
      const r = await mettre(dem); setDit(r && r.ok ? '' : tr('fp.fileRatee')); if (r && r.ok) setProg(false);
    } catch (_) { setDit(tr('fp.fileRatee')); }
  };
  const defaut = choixParDefaut({ extConnectee: mode === 'ok' });
  const quand = (ms) => { try { return new Date(ms).toLocaleString(undefined, { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
  const libelle = e.etat === 'aucune' ? '' : tr('fp.etat.' + e.etat, { h: e.a ? quand(e.a) : '', r: e.raison || tr('fp.raisonInconnue') });
  const t = Date.parse(heure); const heureOk = Number.isFinite(t) && t > Date.now() + 60000 && t < Date.now() + 7 * 86400000;
  return (
    <Groupe titre={tr('fp.titre')} attrs={{ 'data-fp': '', 'data-fp-etat': e.etat, 'data-fp-defaut': defaut }}>
      {libelle ? <p className="pm-pq fp-etat" role="status" data-fp-libelle={e.etat}>{libelle}</p> : null}
      {e.etat === 'aucune' || e.etat === 'annulee' ? (<>
        <Rangee icone={<Glyphe nom="send" taille={20}/>} titre={tr('fp.connecte')} sousTitre={tr('fp.connecteSous')} fin={defaut === 'connecte' ? 'coche' : 'chevron'} onClick={() => enfiler(null)} attrs={{ 'data-fp-choix': 'connecte' }}/>
        <Rangee icone={<Glyphe nom="calendar" taille={20}/>} titre={tr('fp.programmer')} sousTitre={tr('fp.programmerSous')} fin="chevron" onClick={() => setProg((x) => !x)} attrs={{ 'data-fp-choix': 'programmer' }}/>
        {prog ? <div className="fp-prog"><input type="datetime-local" className="fp-heure" value={heure} onChange={(x) => setHeure(x.target.value)} aria-label={tr('fp.programmer')} data-fp-heure=""/>
          <button type="button" className="na-prop-modifier" disabled={!heureOk} onClick={() => enfiler(t)} data-fp-valider=""><Glyphe nom="check" taille={16}/><span>{tr('fp.valider')}</span></button></div> : null}
      </>) : null}
      <Rangee icone={<Glyphe nom="link" taille={20}/>} titre={tr('fp.main')} sousTitre={tr('pm.ouvrirSous')} fin="chevron" onClick={onMain} attrs={{ 'data-fp-choix': 'main', 'data-pm-ouvrir': String(fiche && fiche.numero) }}/>
      {dit ? <p className="ea-raison" role="status">{dit}</p> : null}
      <Pourquoi>{tr('fp.pourquoi')}</Pourquoi>
    </Groupe>
  );
}
