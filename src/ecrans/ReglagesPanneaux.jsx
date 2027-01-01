// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { CLE_PLATEFORMES, lirePlateformes, plateformesAffichees } from '../plateformesAffichage.js';
import { motsVendeur } from '../profilVendeur.js';
import { souvenir, retenir } from '../memoireEcrans.js';
import React from 'react';
import { VerificationInstallation } from '../GuideDemarrage.jsx';
import { verifierInstallation } from '../guideDemarrage.js';
import { useAppareils } from '../brancher/useBrancher.js';
import { lusCompteVinted } from '../brancher/compteLu.js';
import { mobileIci, ouExtensionIci } from '../navigateurExtension.js';
import { carteNumerosVc } from '../numerosVestiaire.js';
import { CLE_STOCK_IMPORTE, CLE_VENTES_IMPORTEES, CLE_IMPORTS, annulerImport, refVente, poserCompletes } from '../importStock.js';
import { lireEnVol } from '../lectureEnVol.js';
import { CLE_CORBEILLE, joursRestants, nomType } from '../corbeille.js';
import { combiner as combinerIssues } from '../gesteAnnulable.js';
import { idPoint, instantaneValide, lirePoints, pointSuivant, apercu as apercuRestauration, texteResume, morceauxChoisis, morceauxAnnulation, ecrireRestauration, instantaneFichier, CATEGORIES as CATEGORIES_RESTAURATION, RAISONS as RAISONS_POINT, MAX_POINTS as MAX_POINTS_RESTAURATION } from '../restauration.js';
import { useReceptionEmails } from '../App.jsx';   // (2 déc.) resté dans App.jsx (son banc scripts/tests/guide-reception-isolation.cjs le lit là)
import { cmpVersion, EXT_ATTENDUE, AUTH, Bouton, CLES_ECRITURE_NUMEROS, Icon, NUM_OK, SUPABASE_URL, Segmente, _acctCache, _pointsAbonnes, _saveTimers, aLaDemande, archiveNumeros, askConfirm, cleNum, ecrireCleCorbeille, ecrirePointServeur, emettreClesRelues, emettrePoints, entreePool, extEnRetard, extractBrand, fetchVintedAccounts, filtreProprio, isCloudReady, lienInstallerIci, lireBaseRelue, lireCapturesDetail, lireCleRestauration, lireListeCle, lireListeCorbeille, lireStockImporte, lireVentesImportees, listerPointsServeur, load, noterJournalNumeros, numeroExterne, numerosReserves, numerotationPermise, onCloudReady, ouvrirEmailsRelier, poserPoint, purgerCorbeille, restaurerCorbeille, save, sbAuth, sonderPonts, toast, triPool, useEtapePont, useProfilVendeur, useSansSouris, useStateCle, vcCarte, versionNumerotation, vmrExtVersion } from '../App.jsx';

// ⟦← App.jsx #1⟧
// ⟦→ ecrans/Comptabilite.jsx #1⟧
import ChoixPlateformes from '../ChoixPlateformes.jsx';
import { tr, localeCourante } from '../i18n/index.js';
import '../styles-restauration.css';   // (1er janv. 2027) sa feuille, avec lui : elle n'est plus dans celle de l'app
import '../styles-corbeille.css';   // (1er janv. 2027) sa feuille, avec lui : elle n'est plus dans celle de l'app

// ⟦← App.jsx #2⟧   // (16 nov., lot ecrans-restes) le stock importé, montré
// (17 nov., fiabilité-vitesse) à la demande, hors du morceau App : { ImportStockReglage } (était importé en statique)
const ImportStockReglage = aLaDemande(() => import('../composants/ImportStock.jsx').then((m) => ({ default: m.ImportStockReglage })));
// ⟦← App.jsx #3⟧
const dateCorbeille = (iso) => { try { return new Date(iso).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }); } catch (_) { return ''; } };
// Paramètres → Corbeille : la plus récente en haut, la date, « Restaurer ».
function CorbeilleSetting() {
  const [liste, setListe] = useStateCle(CLE_CORBEILLE, lireListeCorbeille);
  React.useEffect(() => {
    const relire = () => setListe(lireListeCorbeille());
    const offNuage = onCloudReady(relire);
    const surSave = (e) => { if (e && e.detail && e.detail.k === CLE_CORBEILLE) relire(); };
    window.addEventListener('vrm:save', surSave);
    purgerCorbeille().then((n) => { if (n) relire(); }).catch(() => {});
    return () => { if (typeof offNuage === 'function') offNuage(); window.removeEventListener('vrm:save', surSave); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!liste.length) return <div className="vrm-corbeille is-vide" data-corbeille="0"><Icon name="trash" size={22}/><p>{tr('rg17.corb.vide')}</p></div>;
  return (
    <div className="vrm-corbeille" data-corbeille={liste.length}>
      <p className="vrm-corbeille-tete">{tr('rg17.corb.tete')}</p>
      <ul className="vrm-corbeille-liste">
        {liste.map((e) => { const j = joursRestants(e); return (
          <li key={e.id} className="vrm-corbeille-ligne" data-corbeille-ligne={e.id} data-corbeille-type={e.type} data-corbeille-num={e.numero || ''} data-corbeille-jours={j}>
            <span className="vrm-corbeille-quoi">
              <b>{e.numero ? `N°${e.numero} · ` : ''}{e.libelle || nomType(e.type)}</b>
              <small>{tr('rg17.corb.ligne', { type: nomType(e.type), date: dateCorbeille(e.at), reste: j > 1 ? tr('rg17.corb.encore', { j: String(j) }) : tr('rg17.corb.dernier') })}</small>
            </span>
            <Bouton variante="secondaire" className="vrm-corbeille-restaurer" data-corbeille-restaurer={e.id} onClick={() => { if (restaurerCorbeille(e)) setListe((l) => l.filter((x) => x.id !== e.id)); }}>{tr('rg17.corb.restaurer')}</Bouton>
          </li>); })}
      </ul>
    </div>);
}
// ⟦← App.jsx #4⟧
// UN point entier (sa ligne) — `null` = pas su.
const lirePointServeur = async (slot) => {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?select=data&id=eq.${idPoint(slot)}${filtreProprio()}`, { headers: sbAuth(), cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    const d = Array.isArray(j) && j.length === 1 ? j[0].data : null;
    return d && typeof d === 'object' && instantaneValide(d.snap) ? d : null;
  } catch (_) { return null; }
};
// ⟦← App.jsx #5⟧
// Les N° portés hors des fiches et des ventes : un N° rendu ne doit être porté par AUCUNE autre paire.
const numerosPortesAilleurs = () => {
  const out = [];
  try { for (const n of Object.values(load('vrm_lbc_liens', {}) || {})) if (n) out.push(n); } catch (_) {}
  try { for (const x of Object.values(load('vrm_vc_numeros', {}) || {})) { const n = x && typeof x === 'object' ? x.numero : x; if (n) out.push(n); } } catch (_) {}
  return out;
};
// Restaurer : poser d'abord le point qui porte l'inverse (sans lui, rien ne s'écrit : on ne
// pourrait pas annuler), puis les morceaux conditionnels.
const restaurerMorceaux = async (ms, source) => {
  if (!ms || !ms.length) return { ok: true, ecrit: false, ignores: 0 };
  const pt = await poserPoint('restauration', source, { annulation: morceauxAnnulation(ms), force: true });
  if (!pt.ok) return { ok: false, raison: 'point', detail: pt.raison };
  const r = await ecrireRestauration({ morceaux: ms, lire: lireCleRestauration, ecrire: ecrireCleCorbeille, combiner: combinerIssues });
  return { ...r, slot: pt.slot };
};
// Annuler une restauration : son point porte l'inverse ; un point est posé avant ; un N° rendu reste.
const annulerRestauration = async (p) => {
  const d = await lirePointServeur(p.slot);
  if (!d || !Array.isArray(d.annulation) || !d.annulation.length) return { ok: false, raison: 'base' };
  if (d.annulee) return { ok: true, ecrit: false, ignores: 0, deja: true };
  const pt = await poserPoint('annulation', p.libelle || '', { force: true });
  if (!pt.ok) return { ok: false, raison: 'point', detail: pt.raison };
  const r = await ecrireRestauration({ morceaux: d.annulation, lire: lireCleRestauration, ecrire: ecrireCleCorbeille, combiner: combinerIssues });
  if (r.ok !== false) {
    const nd = { ...d, rev: (Number.isSafeInteger(d.rev) ? d.rev : 0) + 1, annulee: new Date().toISOString(), annulable: false };
    await ecrirePointServeur(idPoint(p.slot), nd, { existe: true, rev: Number.isSafeInteger(d.rev) ? d.rev : null });
    emettrePoints();
  }
  return r;
};
const dateHeurePoint = (iso) => { try { return new Date(iso).toLocaleString(localeCourante(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
const euroPoint = (v) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) ? `${n.toLocaleString(localeCourante(), { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })} €` : String(v); };
// Ce qu'une ligne d'aperçu montre (maintenant → au moment choisi).
const valeurAffichee = (cat, v) => {
  if (v === null || v === undefined || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)) return '—';
  if (cat === 'prix') return typeof v === 'object' ? (v.buyPrice != null ? euroPoint(v.buyPrice) : '—') : euroPoint(v);
  if (cat === 'liens') return v.buyFromId || v.buyFrom || v.buyGros ? 'relié' : '—';
  if (cat === 'notes') { const t = typeof v === 'object' ? v.t : v; return t ? `« ${String(t).slice(0, 40)}${String(t).length > 40 ? '…' : ''} »` : '—'; }
  if (cat === 'numeros') return `N°${v}`;
  if (cat === 'depenses') return v.montant != null ? euroPoint(v.montant) : v.prix != null ? euroPoint(v.prix) : 'présente';
  if (cat === 'reglages') return typeof v === 'boolean' ? (v ? 'oui' : 'non') : typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, 30) : 'réglé';
  return 'réglé';
};
const RAISONS_LIGNE = {
  'ajoute-depuis': 'ajouté depuis ce moment', 'retouche': 'retouché après un point plus récent', 'retire-depuis': 'retiré depuis',
  'attribue-depuis': 'attribué depuis, il reste', 'change-depuis': 'changé depuis, le N° actuel reste', get 'numero-pris'() { return `porté par ${motsVendeur().autre}, pas rendu`; },
  'fiche-absente': 'la fiche n’existe plus (voir la Corbeille)', 'pose-depuis': 'posé depuis : il reste', 'trop-gros': 'trop gros pour un point : il reste',
  'numero-garde': 'seul le N° diffère : il reste', 'rendu': 'N° rendu (porté par aucune autre)',
};
const MOTS_ECHEC = { point: 'Le point de restauration n’a pas pu être posé (la base n’a pas répondu) : rien n’a changé. Réessaie dans un instant.', lecture: 'Une donnée n’a pas pu être lue : rien n’a changé. Réessaie dans un instant.', conflits: 'Réponds d’abord pour les valeurs plus récentes.' };
const issueTexte = (r) => (r.ok === true ? 'Enregistré.' : r.ok === null ? 'Gardé sur cet appareil : l’envoi au nuage part dès que la base répond.' : MOTS_ECHEC[r.raison] || 'La base a refusé : réessaie.');

function RevenirEnArriere() {
  const [rows, setRows] = React.useState(undefined);          // undefined en cours · null pas su · liste
  const [ouvert, setOuvert] = React.useState(null);           // { p?, fichier?, snap, suivant, at }
  const [ap, setAp] = React.useState(null);
  const [choix, setChoix] = React.useState({});
  const [conflits, setConflits] = React.useState(null);       // null = pas répondu · 'garder' · 'remettre'
  const [etat, setEtat] = React.useState('');                 // '' · 'lecture' · 'envoi'
  const [fait, setFait] = React.useState(null);
  const [deplie, setDeplie] = React.useState({});
  const relire = React.useCallback(() => { listerPointsServeur().then(setRows); }, []);
  // (20 nov., chasse-bugs-2) Nuage déjà prêt : `onCloudReady` rappelle TOUT DE SUITE — la liste partait deux fois à chaque ouverture.
  React.useEffect(() => { if (!isCloudReady()) relire(); _pointsAbonnes.add(relire); const off = onCloudReady(relire); return () => { _pointsAbonnes.delete(relire); if (typeof off === 'function') off(); }; }, [relire]);
  const points = Array.isArray(rows) ? lirePoints(rows) : [];
  const calculer = (snap, suivant) => {
    const a = apercuRestauration({ point: snap, actuel: lireCleRestauration, plusRecent: suivant, cleNum, numerosAilleurs: numerosPortesAilleurs() });
    setAp(a); setConflits(null); setFait(null); setDeplie({});
    const c = {}; if (a.ok) for (const cat of CATEGORIES_RESTAURATION) { const p = a.parCat[cat.id]; c[cat.id] = p.remis + p.conflit > 0; }
    setChoix(c);
  };
  const ouvrirPoint = async (p) => {
    setEtat('lecture'); setFait(null);
    const suiv = pointSuivant(points, p);
    const [d, ds] = await Promise.all([lirePointServeur(p.slot), suiv ? lirePointServeur(suiv.slot) : Promise.resolve(null)]);
    setEtat('');
    if (!d) { toast(tr('td.pointNPasPu')); return; }
    setOuvert({ p, snap: d.snap, suivant: ds ? ds.snap : null, at: p.at, source: `${RAISONS_POINT[p.raison] || 'Point'} du ${dateHeurePoint(p.at)}` });
    calculer(d.snap, ds ? ds.snap : null);
  };
  const ouvrirFichier = () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = async (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      let data; try { data = JSON.parse(await f.text()); } catch (_) { toast(tr('td.fichierSauvegardeIllisible')); return; }
      const r = instantaneFichier(data, versionNumerotation());
      if (!r.ok) { toast(tr('td.fichierNPasSauvegarde')); return; }
      setOuvert({ fichier: f.name, snap: r.snap, suivant: null, at: r.at, numerosFermes: r.numerosFermes, source: `Sauvegarde complète${r.at ? ` du ${dateHeurePoint(r.at)}` : ''}` });
      calculer(r.snap, null);
    };
    inp.click();
  };
  const fermer = () => { setOuvert(null); setAp(null); setFait(null); };
  const lignesChoisies = ap && ap.ok ? ap.lignes.filter((l) => choix[l.cat]) : [];
  const nConflits = lignesChoisies.filter((l) => l.etat === 'conflit').length;
  const ms = ap && ap.ok ? morceauxChoisis(ap, choix, nConflits ? conflits : 'garder') : null;
  const resumeTxt = ap && ap.ok ? texteResume(ap, choix, conflits || 'garder') : '';
  const confirmer = async () => {
    if (!ms || !ms.length) return;
    if (!(await askConfirm({ title: 'Revenir à ce moment ?', desc: `${resumeTxt}.${nConflits ? (conflits === 'remettre' ? ` Les ${nConflits} valeurs plus récentes sont remises aussi.` : ` Les ${nConflits} valeurs plus récentes sont gardées.`) : ''} Un point est posé avant : tu pourras annuler.`, ok: 'Revenir en arrière', cancel: 'Pas maintenant' }))) return;
    setEtat('envoi');
    const r = await restaurerMorceaux(ms, ouvert.source);
    setEtat('');
    setFait({ ...r, resume: resumeTxt, gardes: nConflits && conflits === 'garder' ? nConflits : 0 });
    if (r.ok !== false) relire();
  };
  const annuler = async (p) => {
    if (!(await askConfirm({ title: 'Annuler cette restauration ?', desc: 'Ce qu’elle a remis revient comme avant elle (sauf ce que tu as changé depuis). Un N° rendu reste : un N° ne recule jamais.', ok: 'Annuler la restauration', cancel: 'Garder' }))) return;
    setEtat('envoi');
    const r = await annulerRestauration(p);
    setEtat('');
    toast(r.ok === false ? (MOTS_ECHEC[r.raison] || tr('td.rienChangeReessaie')) : r.deja ? tr('td.restau.dejaAnnulee') : tr('td.restau.annulee') + (r.ignores ? ' ' + tr('td.restau.ignores', { n: r.ignores }) : ''));
    setFait(null); relire();
  };
  // ── L'aperçu d'un moment ──
  if (ouvert && ap) {
    if (!ap.ok) return (<div className="vrm-retour" data-retour-apercu="pas-su"><p className="vrm-retour-tete">{ap.raison === 'lecture' ? 'Tes données ne sont pas encore chargées : réessaie dans un instant.' : 'Ce point est abîmé : il ne peut pas servir.'}</p><Bouton variante="secondaire" onClick={fermer}>Retour</Bouton></div>);
    if (fait) {
      const pFait = fait.slot != null ? points.find((x) => x.slot === fait.slot) || { slot: fait.slot, at: new Date().toISOString(), libelle: ouvert.source, annulable: true } : null;
      return (
        <div className="vrm-retour" data-retour-fait={fait.ok === false ? 'echec' : fait.ok === true ? 'ok' : 'garde'} data-retour-ignores={fait.ignores || 0}>
          <p className="vrm-retour-titre">{fait.ok === false ? 'Rien n’a changé' : 'Retour en arrière fait'}</p>
          {fait.ok !== false && <p className="vrm-retour-resume" data-retour-resume="">{fait.resume}</p>}
          {fait.ok !== false && fait.gardes > 0 && <p className="vrm-retour-tete" data-retour-gardes={fait.gardes}>{fait.gardes} valeur{fait.gardes > 1 ? 's' : ''} plus récente{fait.gardes > 1 ? 's' : ''} gardée{fait.gardes > 1 ? 's' : ''}, comme tu l’as choisi.</p>}
          <p className="vrm-retour-tete">{issueTexte(fait)}{fait.ignores ? ` ${fait.ignores} valeur${fait.ignores > 1 ? 's' : ''} changée${fait.ignores > 1 ? 's' : ''} entre-temps : gardée${fait.ignores > 1 ? 's' : ''}.` : ''}</p>
          <div className="vrm-retour-actions">
            {fait.ok !== false && pFait && <Bouton variante="secondaire" icone="restore" data-retour-annuler-fait="" disabled={etat === 'envoi'} onClick={() => annuler(pFait)}>Annuler la restauration</Bouton>}
            {fait.ok === false && <Bouton variante="secondaire" data-retour-reessayer="" onClick={() => setFait(null)}>Réessayer</Bouton>}
            <Bouton variante="discret" onClick={fermer}>Terminé</Bouton>
          </div>
        </div>);
    }
    return (
      <div className="vrm-retour" data-retour-apercu={ouvert.p ? ouvert.p.slot : 'fichier'} data-retour-conflits={nConflits}>
        <p className="vrm-retour-titre">{ouvert.source}</p>
        <p className="vrm-retour-tete">Ce qui changera si tu reviens à ce moment. Rien n’est écrit avant ta confirmation.</p>
        {ouvert.numerosFermes && <p className="vrm-retour-tete" data-retour-numeros-fermes="">Ce fichier date d’avant la remise à zéro des numéros : ses N° ne sont pas repris.</p>}
        <p className="vrm-retour-resume" data-retour-resume="">{resumeTxt || 'Rien de coché.'}</p>
        <ul className="vrm-retour-cats">
          {CATEGORIES_RESTAURATION.map((cat) => {
            const p = ap.parCat[cat.id]; const L = ap.lignes.filter((l) => l.cat === cat.id);
            const n = p.remis + p.conflit;
            const voir = deplie[cat.id] ? L : L.slice(0, 8);
            return (
              <li key={cat.id} className="vrm-retour-cat" data-retour-cat={cat.id} data-retour-remis={p.remis} data-retour-conflit={p.conflit} data-retour-garde={p.garde} data-retour-refus={p.refus}>
                <label className="vrm-retour-case">
                  <input type="checkbox" checked={!!choix[cat.id]} disabled={!n} onChange={(e) => { const v = e.target.checked; setChoix((c) => ({ ...c, [cat.id]: v })); }} data-retour-choix={cat.id}/>
                  <span><b>{cat.lib}</b><small>{n ? `${p.remis} à remettre${p.conflit ? ` · ${p.conflit} plus récent${p.conflit > 1 ? 's' : ''}` : ''}` : 'rien à remettre'}{p.garde ? ` · ${p.garde} gardé${p.garde > 1 ? 's' : ''}` : ''}{p.refus ? ` · ${p.refus} impossible${p.refus > 1 ? 's' : ''}` : ''}</small></span>
                </label>
                {L.length > 0 && <ul className="vrm-retour-lignes">
                  {voir.map((l, i) => (
                    <li key={l.cat + l.id + i} className={`vrm-retour-ligne is-${l.etat}`} data-retour-ligne={l.etat} data-retour-id={l.id}>
                      <span className="vrm-retour-lib">{l.libelle}</span>
                      <span className="vrm-retour-val">{l.etat === 'garde' || l.etat === 'refus' ? `${l.cat === 'numeros' ? `N°${l.maintenant != null ? l.maintenant : l.avant} : ` : ''}${RAISONS_LIGNE[l.raison] || ''}` : <>{valeurAffichee(l.cat, l.maintenant)} → {valeurAffichee(l.cat, l.avant)}{l.raison && RAISONS_LIGNE[l.raison] && l.etat === 'conflit' ? <small> · {RAISONS_LIGNE[l.raison]}</small> : null}</>}</span>
                    </li>))}
                  {L.length > voir.length && <li className="vrm-retour-plus"><Bouton variante="discret" taille="petit" data-retour-plus={cat.id} onClick={() => setDeplie((d) => ({ ...d, [cat.id]: true }))}>Voir les {L.length - voir.length} autres</Bouton></li>}
                </ul>}
              </li>);
          })}
        </ul>
        {nConflits > 0 && (
          <div className="vrm-retour-conflits" data-retour-question="">
            <p><b>{nConflits} valeur{nConflits > 1 ? 's' : ''} plus récente{nConflits > 1 ? 's' : ''} que ce moment</b> (ajoutée{nConflits > 1 ? 's' : ''} depuis, ou retouchée{nConflits > 1 ? 's' : ''} après un point plus récent). Revenir en arrière les effacerait : que faire ?</p>
            <ul className="vrm-retour-lignes is-conflits">
              {lignesChoisies.filter((l) => l.etat === 'conflit').slice(0, deplie._conflits ? 500 : 6).map((l, i) => (
                <li key={'c' + l.cat + l.id + i} className="vrm-retour-ligne is-conflit" data-retour-conflit-ligne={l.id}>
                  <span className="vrm-retour-lib">{l.libelle}</span>
                  <span className="vrm-retour-val">{valeurAffichee(l.cat, l.maintenant)} → {valeurAffichee(l.cat, l.avant)}</span>
                </li>))}
              {nConflits > 6 && !deplie._conflits && <li className="vrm-retour-plus"><Bouton variante="discret" taille="petit" onClick={() => setDeplie((d) => ({ ...d, _conflits: true }))}>Voir les {nConflits - 6} autres</Bouton></li>}
            </ul>
            <Segmente label={tr('td.valeursPlusRecentes')} value={conflits || ''} onChange={setConflits} options={[{ v: 'garder', l: tr('rg17.ret.garder'), data: { 'data-retour-conflits-choix': 'garder' } }, { v: 'remettre', l: tr('rg17.ret.remettre'), data: { 'data-retour-conflits-choix': 'remettre' } }]}/>
          </div>)}
        <div className="vrm-retour-actions">
          <Bouton variante="primaire" icone="undo" data-retour-confirmer="" occupe={etat === 'envoi'} disabled={!ms || !ms.length} onClick={confirmer}>{tr('rg17.ret.revenir')}</Bouton>
          <Bouton variante="discret" onClick={fermer}>{tr('rg17.ret.retour')}</Bouton>
        </div>
        {!ms && nConflits > 0 && <p className="vrm-retour-tete" data-retour-attend="">{tr('rg17.ret.dAbord')}</p>}
      </div>);
  }
  // ── La liste des moments ──
  return (
    <div className="vrm-retour" data-retour-liste={rows === undefined ? 'en-cours' : rows === null ? 'pas-su' : points.length}>
      <p className="vrm-retour-tete">{tr('rg17.ret.tete', { max: String(MAX_POINTS_RESTAURATION) })}</p>
      {rows === null && <p className="vrm-retour-tete" data-retour-pas-su="">{tr('rg17.ret.pasLu')} <button type="button" className="vrm-lien-action" onClick={relire}>{tr('rg17.reessayer')}</button></p>}
      {rows === undefined && <p className="vrm-retour-tete">{tr('rg17.ret.lecture')}</p>}
      {Array.isArray(rows) && !points.length && <p className="vrm-retour-tete" data-retour-vide="">{tr('rg17.ret.vide')}</p>}
      {points.length > 0 && <ul className="vrm-corbeille-liste">
        {points.map((p) => (
          <li key={p.slot} className="vrm-corbeille-ligne" data-retour-point={p.slot} data-retour-raison={p.raison}>
            <div className="vrm-corbeille-quoi"><b>{dateHeurePoint(p.at)}</b><small>{RAISONS_POINT[p.raison] || tr('rg17.ret.point')}{p.libelle ? ` · ${p.libelle}` : ''}{p.annulee ? tr('rg17.ret.annulee') : ''}</small></div>
            {p.annulable && !p.annulee && <Bouton variante="discret" className="vrm-corbeille-restaurer" data-retour-annuler={p.slot} disabled={etat !== ''} onClick={() => annuler(p)}>{tr('rg17.ret.annulerResto')}</Bouton>}
            <Bouton variante="secondaire" className="vrm-corbeille-restaurer" data-retour-voir={p.slot} disabled={etat !== ''} onClick={() => ouvrirPoint(p)}>{tr('rg17.ret.voir')}</Bouton>
          </li>))}
      </ul>}
      <div className="vrm-retour-actions">
        <Bouton variante="secondaire" icone="archive" data-retour-fichier="" onClick={ouvrirFichier}>{tr('rg17.ret.fichier')}</Bouton>
        <Bouton variante="discret" data-retour-poser="" disabled={etat !== ''} onClick={() => { poserPoint('main', '', { force: true }).then((r) => toast(r.ok ? tr('td.pointPose') : tr('td.pointPasPose'))); }}>{tr('rg17.ret.poser')}</Bouton>
      </div>
    </div>);
}
// ⟦← App.jsx #6⟧
const numeroDImport = (v, ms) => {
  const k = cleNum(v); if (!k || !NUM_OK.test(k)) return '';
  if (archiveNumeros() && /^\d+$/.test(k) && !(ms != null && isFinite(ms))) return null;
  return numeroExterne(k, null, null, ms);
};
// Les N° déjà servis : cleNum ⇒ la raison dite sur la ligne en conflit. `null` = pas su.
async function numerosServisImport() {
  if (!isCloudReady()) return null;
  const jr = await lireEnVol('panel_num_reserves', () => lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.panel_num_reserves&select=data`));
  if (!Array.isArray(jr)) return null;
  const pris = new Map();
  const add = (v, raison) => { const c = cleNum(v); if (c && !pris.has(c)) pris.set(c, raison); };
  Object.values(load('vinted_annonce_numeros', {}) || {}).forEach((e) => add(e && e.numero, 'est déjà sur une annonce'));
  Object.values(load('vinted_sale_overrides', {}) || {}).forEach((e) => add(e && e.numero, 'est déjà sur une vente'));
  Object.values(load('vrm_lbc_liens', {}) || {}).forEach((v) => add(v, 'est déjà relié sur Leboncoin'));
  try { Object.values(carteNumerosVc(vcCarte('vrm_vc_numeros'))).forEach((v) => add(v, 'est déjà sur Vestiaire')); } catch (_) {}
  numerosReserves(jr[0] ? jr[0].data : null).cles.forEach((v) => add(v, 'est réservé pour une annonce en cours'));
  lireStockImporte().forEach((x) => add(x && x.numero, 'est déjà importé'));
  (load('vinted_used_numeros', []) || []).forEach((v) => add(v, 'a déjà servi dans VRM (il ne se redonne jamais)'));
  return pris;
}
// (1er déc., lot import-autre-outil-2) LES ANNONCES QUE VRM CONNAÎT DÉJÀ, par identité (src/importStock.js
// `identitesLigne`) : une ligne du fichier qui en désigne une est « déjà là », jamais importée deux fois.
// Jamais un titre. Clé ⇒ la raison dite sur la ligne.
const identitesPrisesImport = () => {
  const m = new Map();
  const add = (k, raison) => { if (k && !m.has(k)) m.set(k, raison); };
  try { for (const x of ((_acctCache.listings && _acctCache.listings.items) || [])) if (x && x.id != null) { add('vinted:' + x.id, 'annonce Vinted'); add('id:' + x.id, 'annonce Vinted'); } } catch (_) {}
  Object.keys(load('vinted_annonce_numeros', {}) || {}).forEach((id) => { if (/^\d{5,}$/.test(id)) { add('vinted:' + id, 'annonce Vinted numérotée'); add('id:' + id, 'annonce Vinted numérotée'); } });
  Object.keys(load('vrm_lbc_liens', {}) || {}).forEach((id) => { if (/^\d{6,}$/.test(id)) { add('lbc:' + id, 'annonce Leboncoin reliée'); add('id:' + id, 'annonce Leboncoin reliée'); } });
  lireStockImporte().forEach((x) => (Array.isArray(x && x.identites) ? x.identites : []).forEach((k) => add(k, 'déjà importée')));
  return m;
};
// (24 déc., lot comptes-confiance) L'ARTICLE que désigne une identité (lien ou n° d'annonce — jamais un titre) : la fiche
// Vinted de VRM (clé = l'identifiant de l'annonce) et son prix d'achat (fiche, sinon celui du N°). Un n° seul (« id: ») qui
// désigne aussi une annonce Leboncoin est AMBIGU : aucune fiche (mieux vaut un blanc qu'un faux, §5).
// Les fiches, LUES seulement (l'écriture de l'import ne les réécrit jamais : audit-import-autre-outil).
const fichesLuesImport = () => load('vinted_annonce_numeros', {}) || {};
const fichesPrisesImport = () => {
  const fiches = load('vinted_annonce_numeros', {}) || {}, couts = load('vinted_buyprice_by_num', {}) || {};
  const lbc = new Set(Object.keys(load('vrm_lbc_liens', {}) || {}));
  const m = new Map();
  for (const [id, f] of Object.entries(fiches)) {
    if (!/^\d{5,}$/.test(id) || !f || typeof f !== 'object') continue;
    const n = String(f.numero == null ? '' : f.numero).trim();
    const prix = String(f.buyPrice == null ? '' : f.buyPrice).trim() || (n ? String(couts[n] == null ? '' : couts[n]).trim() : '');
    const x = { cle: id, numero: n, prixAchat: prix };
    m.set('vinted:' + id, x);
    if (!lbc.has(id)) m.set('id:' + id, x);
  }
  return (k) => m.get(k) || null;
};
// Le premier N° NEUF d'un import : le plus haut N° NUMÉRIQUE servi + 1 (§5 : on part du plus haut, jamais
// d'un trou ; l'archive « B… » n'est pas une série de nouveaux N°). `pris` : les N° servis (cleNum ⇒ raison).
const departNeuf = (pris) => {
  let haut = 0;
  for (const k of pris.keys()) { const n = Number(k); if (/^\d+$/.test(String(k)) && Number.isFinite(n) && n > haut) haut = n; }
  return haut + 1;
};
// Les ventes déjà lues par VRM, par identité (`plateforme:n°`), sur cet appareil. Le vrai
// garde-fou est dans `ventesDeclarables`/`ventesFaites` : une vente importée dont le n°
// est lu n'y compte pas (une lecture arrivée APRÈS l'import ne compte pas deux fois).
const ventesLuesImport = () => {
  const s = new Set();
  try { for (const o of ((_acctCache.sold && _acctCache.sold.items) || [])) if (o && o.transaction_id != null) s.add('vinted:' + o.transaction_id); } catch (_) {}
  return s;
};
const ecoutesImport = new Set();
const signalerImport = (cles) => { emettreClesRelues(cles); for (const f of ecoutesImport) { try { f(); } catch (_) {} } };
const outilsImport = {
  toast: (t) => toast(t),
  marqueDe: (t) => extractBrand(t) || '',
  lireEtat: () => ({ stock: lireStockImporte(), ventes: lireVentesImportees(), imports: lireListeCle(CLE_IMPORTS) }),
  ecouter: (f) => {
    ecoutesImport.add(f);
    const s = (e) => { const k = e && e.detail && e.detail.k; if ([CLE_STOCK_IMPORTE, CLE_VENTES_IMPORTEES, CLE_IMPORTS, 'vinted_annonce_numeros'].includes(k)) f(); };
    window.addEventListener('vrm:save', s);
    const off = onCloudReady(f);
    return () => { ecoutesImport.delete(f); window.removeEventListener('vrm:save', s); if (typeof off === 'function') off(); };
  },
  coutExiste: (n) => { const m = load('vinted_buyprice_by_num', {}) || {}; return m[String(n)] != null && String(m[String(n)]).trim() !== ''; },
  contexte: async (mode) => {
    if (mode === 'ventes') {
      if (!isCloudReady()) return null;
      const refsImportees = new Set(lireVentesImportees().filter((x) => x && x.ref).map((x) => (x.plateforme || '') + '|' + refVente(x.ref)));
      return { refsLues: ventesLuesImport(), refsImportees };
    }
    const pris = await numerosServisImport();
    if (!pris) return null;
    return { numeroDe: numeroDImport, numeroPris: (n) => pris.get(cleNum(n)) || '', archive: archiveNumeros(), identitesPrises: identitesPrisesImport(), fichePrise: fichesPrisesImport(), numerosNeufs: true, depart: departNeuf(pris) };
  },
  ecrire: async (mode, w) => {
    if (!isCloudReady()) return { ok: false, raison: 'Tes données ne sont pas encore chargées : réessaie dans un instant.' };
    if (mode !== 'ventes') {
      if (!numerotationPermise()) return { ok: false, raison: 'La numérotation se vérifie : réessaie dans quelques secondes.' };
      if (CLES_ECRITURE_NUMEROS.some((k) => _saveTimers[k])) return { ok: false, raison: 'Une écriture de N° est en cours : réessaie dans un instant.' };
      // Relu au moment d'écrire : un N° servi entre l'aperçu et le clic ⇒ rien n'est écrit.
      const pris = await numerosServisImport();
      if (!pris) return { ok: false, raison: 'Je n’ai pas pu relire tes N° déjà servis : rien n’a été écrit.' };
      const pris2 = w.items.filter((x) => pris.has(cleNum(x.numero)));
      if (pris2.length) return { ok: false, raison: `N°${pris2[0].numero} vient d’être servi ailleurs : rien n’a été écrit, relis l’aperçu.` };
      // (24 déc.) Les articles RECONNUS (lien ou n° d'annonce) : leur prix d'achat, seulement s'il est toujours vide, relu ICI.
      // Rangé AU N° de l'article (les fiches ne sont jamais réécrites) ; noté dans les coûts du journal : « Annuler » le retire.
      let posesCompletes = {};
      if (w.completes && w.completes.length) {
        const r = poserCompletes(w.completes, { fiches: fichesLuesImport(), couts: load('vinted_buyprice_by_num', {}) || {} });
        posesCompletes = r.poses;
        if (Object.keys(r.poses).length) save('vinted_buyprice_by_num', r.couts);
      }
      const nCompletes = Object.keys(posesCompletes).length;
      if (!w.items.length) {
        save(CLE_IMPORTS, [...lireListeCle(CLE_IMPORTS), { ...w.journal, n: nCompletes, couts: posesCompletes }]);
        signalerImport(['vinted_buyprice_by_num', CLE_IMPORTS]);
        return { ok: true, poses: nCompletes };
      }
      const pool = (load('vinted_used_numeros', []) || []).slice();
      const dejaK = new Set(pool.map(cleNum));
      for (const n of w.numeros) { const ep = entreePool(n); if (ep != null && !dejaK.has(cleNum(ep))) { pool.push(ep); dejaK.add(cleNum(ep)); } }
      save('vinted_used_numeros', pool.sort(triPool));
      save(CLE_STOCK_IMPORTE, [...w.items, ...lireStockImporte()]);
      const couts = { ...(load('vinted_buyprice_by_num', {}) || {}) }, poses = {};
      for (const [n, p] of Object.entries(w.couts || {})) if (couts[n] == null || String(couts[n]).trim() === '') { couts[n] = p; poses[n] = p; }
      if (Object.keys(poses).length) save('vinted_buyprice_by_num', couts);
      save(CLE_IMPORTS, [...lireListeCle(CLE_IMPORTS), { ...w.journal, couts: { ...posesCompletes, ...poses } }]);
      signalerImport(['vinted_used_numeros', 'vinted_buyprice_by_num', CLE_STOCK_IMPORTE, CLE_IMPORTS]);
      return { ok: true, poses: nCompletes };
    }
    save(CLE_VENTES_IMPORTEES, [...w.items, ...lireVentesImportees()]);
    save(CLE_IMPORTS, [...lireListeCle(CLE_IMPORTS), w.journal]);
    signalerImport([CLE_VENTES_IMPORTEES, CLE_IMPORTS]);
    return { ok: true };
  },
  annuler: async (imp) => {
    if (!isCloudReady()) return { ok: false, raison: 'Tes données ne sont pas encore chargées : réessaie dans un instant.' };
    const r = annulerImport(imp, { stock: lireStockImporte(), ventes: lireVentesImportees(), couts: load('vinted_buyprice_by_num', {}) || {}, imports: lireListeCle(CLE_IMPORTS) });
    if (!r) return { ok: false };
    if (imp.type === 'ventes') save(CLE_VENTES_IMPORTEES, r.ventes); else save(CLE_STOCK_IMPORTE, r.stock);
    if (r.coutsRetires) save('vinted_buyprice_by_num', r.couts);
    save(CLE_IMPORTS, r.imports);
    signalerImport([CLE_STOCK_IMPORTE, CLE_VENTES_IMPORTEES, CLE_IMPORTS, 'vinted_buyprice_by_num']);
    // (24 déc.) Un import qui n'a fait que compléter des prix d'achat : ce qu'il retire, ce sont ces prix.
    return { ok: true, retires: r.retires + (Array.isArray(imp.ids) && imp.ids.length ? 0 : (Number(r.coutsRetires) || 0)) };
  },
  // Les annonces Vinted lues dans CET onglet (le cache des comptes) ; `null` = pas lues.
  annonces: () => {
    const c = _acctCache.listings;
    if (!c || !Array.isArray(c.items)) return null;
    const fiches = load('vinted_annonce_numeros', {}) || {};
    return c.items.filter((x) => x && x.id != null).map((x) => ({ id: String(x.id), titre: String(x.title || ''), numero: (fiches[String(x.id)] && fiches[String(x.id)].numero) || '' }));
  },
  // SON clic relie : l'annonce (sans N°) prend le N° de la paire importée. Rien d'autre.
  relier: async (it, a) => {
    if (!numerotationPermise()) return { ok: false, raison: 'La numérotation se vérifie : réessaie dans quelques secondes.' };
    if (CLES_ECRITURE_NUMEROS.some((k) => _saveTimers[k])) return { ok: false, raison: 'Une écriture de N° est en cours : réessaie dans un instant.' };
    const fiches = load('vinted_annonce_numeros', {}) || {};
    const f = fiches[a.id];
    if (f && String(f.numero || '').trim()) return { ok: false, raison: `Cette annonce porte déjà le N°${f.numero} : rien n’est changé.` };
    const k = cleNum(it.numero);
    if (Object.values(fiches).some((e) => e && cleNum(e.numero) === k)) return { ok: false, raison: `Le N°${it.numero} est déjà sur une autre annonce : rien n’est changé.` };
    const apres = { ...fiches, [a.id]: { ...(f || {}), numero: String(it.numero), manuelAt: new Date().toISOString(), importId: it.importId } };
    noterJournalNumeros(fiches, apres);
    save('vinted_annonce_numeros', apres);
    save(CLE_STOCK_IMPORTE, lireStockImporte().map((x) => (x && x.id === it.id ? { ...x, annonce: a.id } : x)));
    signalerImport(['vinted_annonce_numeros', CLE_STOCK_IMPORTE]);
    return { ok: true };
  },
};
function ImporterSetting() {
  return <ImportStockReglage outils={outilsImport} Bouton={Bouton} Segmente={Segmente}/>;
}
// ⟦← App.jsx #8⟧
// ⟦→ ecrans/Feuilles.jsx #14⟧
// Préférences synchronisées et cloisonnées par le stockage du compte VRM.
function PlateformesSetting({ initial = false }) {
  const p = useProfilVendeur();
  const [, maj] = React.useReducer(n => n + 1, 0);
  React.useEffect(() => {
    const f = e => { if (!e?.detail?.k || e.detail.k === CLE_PLATEFORMES) maj(); };
    window.addEventListener('vrm:save', f);
    const off = onCloudReady(maj);
    return () => { window.removeEventListener('vrm:save', f); if (typeof off === 'function') off(); };
  }, []);
  const pret = isCloudReady();
  const r = pret ? lirePlateformes(load(CLE_PLATEFORMES, null)) : null;
  if (initial && (!pret || r)) return null;
  return <ChoixPlateformes key={initial ? 'depart' : 'reglages'} initial={initial} pret={pret}
    valeur={plateformesAffichees(r, p.relies)} relies={p.relies}
    onChoix={sites => new Promise((resolve, reject) => { save(CLE_PLATEFORMES, { sites, at: new Date().toISOString() }, ok => { if (!ok) { reject(new Error('stockage')); return; } maj(); toast(tr('td.choixConserveAppareilSynchronisation')); resolve(); }); })}/>;
}
// ⟦← App.jsx #9⟧

// ── « VÉRIFIER MON INSTALLATION » (8 nov.) ───────────────────────────────────
// Un bouton, des sondes qui EXISTENT déjà (aucune nouvelle lecture lourde) :
//   · l'extension ici : le pont (`useEtapePont`), sa version (`vmrExtVersion`,
//     `extEnRetard`), le compte VRM sous lequel elle écrit (CE compte ?) ;
//   · les comptes Vinted : la liste de la coque, sinon `fetchVintedAccounts` ;
//   · la boîte e-mail : la même lecture que le guide (`email_reception_*`, `select=id`) ;
//   · la dernière relecture : `lireCapturesDetail` (scalaires projetés, par compte).
// La règle et les mots : `verifierInstallation` (src/guideDemarrage.js). Chaque ligne
// lue a son état ; « pas su » n'est jamais « OK ». Dans le guide ET dans Paramètres → Aide.
// (Quand la page « Tout va bien ? » de la branche garde-fous arrivera, elle détaille
// chaque appareil ; ceci reste le contrôle en un geste des premières minutes.)
function VerifierInstallationApp({ comptes: comptesCoque, onNav, onFermer = null, seule = false }) {
  const { pont, etape, relire } = useEtapePont();
  const sansSouris = useSansSouris();
  const [tour, setTour] = React.useState(0);
  const emails = useReceptionEmails(true, tour);
  const [comptesLus, setComptesLus] = React.useState(undefined);
  const [relu, setRelu] = React.useState(undefined);
  const aLaCoque = Array.isArray(comptesCoque) && tour === 0;
  React.useEffect(() => {
    let stop = false;
    setRelu(undefined);
    if (!aLaCoque) setComptesLus(undefined);
    (async () => {
      const [c, caps] = await Promise.all([aLaCoque ? Promise.resolve(comptesCoque) : fetchVintedAccounts(), lireCapturesDetail({ force: !aLaCoque })]);
      if (stop) return;
      setComptesLus(Array.isArray(c) ? c : null);
      setRelu(caps ? lusCompteVinted(caps) : null);   // (30 déc.) la règle unique « compte lu » (annonces, ventes, achats)
    })();
    return () => { stop = true; };
  }, [tour]); // eslint-disable-line react-hooks/exhaustive-deps
  const comptes = aLaCoque ? comptesCoque : comptesLus;
  const v = pont.v || vmrExtVersion();
  // (30 déc., revue onboarding) Au téléphone sans extension ici : l'extension de l'ordinateur est-elle VIVANTE (24 h) et À JOUR ?
  const ici = ['ios-orion', 'firefox-android'].includes(mobileIci());
  const appareils = useAppareils(!!sansSouris && !ici);
  const ailleurs = !Array.isArray(appareils) ? undefined : appareils.some((a) => Date.now() - Number(a.atMs) < 24 * 3600e3 && !!a.ver && cmpVersion(a.ver, EXT_ATTENDUE) >= 0);
  const verif = verifierInstallation({ pont: { etape: pont.on ? etape : 'absente', version: v, enRetard: !!v && extEnRetard(v), telephone: sansSouris, ici, ou: ouExtensionIci(), ailleurs }, comptes, emails, relu });
  const lienGeste = (cle) => cle === 'installer' ? lienInstallerIci(sansSouris) : cle === 'maj' ? (lienInstallerIci(sansSouris) || '/VRM-extension.zip') : (cle === 'vinted' || cle === 'relire') ? 'https://www.vinted.fr' : '';
  const onGeste = (cle) => {
    if (cle === 'emails') { ouvrirEmailsRelier(); if (onNav) onNav('emails'); return; }   // (1er janv.) sans l'écran E-mails, le bouton ne faisait rien depuis Paramètres
    if (cle === 'installer') { onNav && onNav('journee'); return; }
    if (cle === 'reessayer') { setTour((t) => t + 1); relire(); sonderPonts(); }
  };
  return (
    <div className={seule ? 'vrm-verif-cadre' : undefined}>
      <VerificationInstallation verif={verif} lienGeste={lienGeste} onGeste={onGeste} onFermer={onFermer}/>
      {seule ? <Bouton variante="secondaire"  data-verif-relancer="" onClick={() => onGeste('reessayer')}>Vérifier à nouveau</Bouton> : null}
    </div>
  );
}
export { RevenirEnArriere, ImporterSetting, CorbeilleSetting, VerifierInstallationApp, PlateformesSetting };
