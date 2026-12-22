// ── src/automatisations/ReglagesReponses.jsx — RÉPONDRE AUX ACHETEURS : SES réglages, l'essai, l'IA de Chrome (22 déc.) ──────
// Julien (22 déc.) : « l'intelligence artificielle du navigateur doit pouvoir répondre aux acheteurs » ; « des profils… gentil, à
// l'écoute, qui pose des questions » ; « descendre petit à petit le prix… ce sera mon minimum » ; « je vais tester ça tout à
// l'heure ». Dans la feuille de l'automatisme, PAR COMPTE Vinted :
//   · Essai / Réel : l'essai (par défaut) fait tout le travail et N'ENVOIE RIEN (le journal de l'extension dit « J'aurais envoyé ») ;
//     passer en réel = SA confirmation (la règle refuse sans elle) ;
//   · le profil (cinq), avec trois exemples ; la négociation (style, tours, plancher = achat + %) et l'exemple des marches ;
//   · « Essayer sur un message » : il colle un message, choisit un article, voit la réponse et la marche — RIEN n'est envoyé ;
//   · l'IA de Chrome (prête, à télécharger sur SON toucher, indisponible + quoi faire), sous « Pourquoi ? ».
// Une écriture = UNE section d'UN compte par `reglageAutoNormalise` (la même règle que le panneau). Allumer reste la feuille guidée.
import React from 'react';
import { Groupe, Rangee, Segmente, Bouton, Pourquoi } from '../natif/index.js';
import { tr, langueCourante } from '../i18n/index.js';
import { bleamDe, reglageAutoNormalise } from '../reglagesAutoLigne.js';
import { RAC_PROFILS, RAC_STYLES, raReglage, raMarches, raModele, raFaits, raEuros } from '../reponseAcheteur.js';
import { etatModele, ouvrirSession, fermerSession } from '../iaNavigateur.js';
import { proposerReponse, plancherDe } from '../reponseAcheteurApp.js';

const TOURS = [2, 3, 4, 5];
const PCTS = [5, 10, 15, 20, 30];
// L'article des EXEMPLES (nommé « Exemple » à l'écran, jamais pris pour une vraie annonce).
const EX = { titre: 'Nike Air Max 90', taille: '42', etat: 'Très bon état', prix: 60 };

// L'IA DE CHROME : son état, le téléchargement sur SON toucher. « Pas su » ≠ « oui » (une exception vaut « absente »).
export function DiagnosticIA({ api = null }) {
  const [etat, setEtat] = React.useState(undefined);
  const [prog, setProg] = React.useState(null);
  const lire = React.useCallback(() => { setEtat(undefined); Promise.resolve((api && api.etatModele ? api.etatModele : etatModele)({ langue: langueCourante() })).then(setEtat, () => setEtat('absente')); }, [api]);
  React.useEffect(() => { lire(); }, [lire]);
  const telecharger = async () => {
    setEtat('telechargement'); setProg(0);
    let s = null;
    try { s = await (api && api.ouvrirSession ? api.ouvrirSession : ouvrirSession)({ langue: langueCourante(), surProgres: (p) => setProg(p) }); } catch (_) { s = null; }
    try { fermerSession(s); } catch (_) {}
    setProg(null); lire();
  };
  const k = etat === undefined ? 'lecture' : etat;
  return (
    <div className="n-rac-ia" data-rac-ia={k}>
      <p>{etat === undefined ? tr('rac.ia.lecture') : etat === 'disponible' ? tr('rac.ia.ok') : etat === 'telechargeable' ? tr('rac.ia.tel')
        : etat === 'telechargement' ? (prog != null ? tr('rac.ia.coursP', { p: Math.round(prog * 100) }) : tr('rac.ia.cours')) : tr('rac.ia.absente')}</p>
      {etat === 'absente' ? <p>{tr('rac.ia.quoi')}</p> : null}
      {etat === 'telechargeable' ? <Bouton variante="teinte" onClick={telecharger} attrs={{ 'data-rac-ia-telecharger': '' }}>{tr('rac.ia.telecharger')}</Bouton> : null}
    </div>
  );
}

// « ESSAYER SUR UN MESSAGE » : rien n'est envoyé, rien n'est écrit.
export function EssaiReponse({ load, R, ia = null }) {
  const fiches = React.useMemo(() => { try { const F = load('vinted_annonce_numeros', {}) || {}; return Object.entries(F).filter(([, f]) => f && typeof f === 'object' && String(f.title || '').trim()).slice(0, 200); } catch (_) { return []; } }, [load]);
  const [msg, setMsg] = React.useState('');
  const [art, setArt] = React.useState('');
  const [prix, setPrix] = React.useState('');
  const [res, setRes] = React.useState(null);
  const [vol, setVol] = React.useState(false);
  const fiche = art ? (fiches.find(([k]) => k === art) || [])[1] : null;
  const essayer = async () => {
    if (!msg.trim() || vol) return;
    setVol(true); setRes(null);
    let achats = {}; try { achats = load('vinted_buyprice_by_num', {}) || {}; } catch (_) {}
    const article = fiche ? { titre: fiche.title, taille: fiche.size || fiche.taille || '', etat: fiche.status || '', prix: prix || fiche.price || '' } : { titre: EX.titre, taille: EX.taille, etat: EX.etat, prix: prix || EX.prix };
    const plancherC = fiche ? plancherDe(fiche, achats, R.plancherPct) : Math.round(Number(article.prix) * 75);
    const r = await proposerReponse({ mode: 'manuel', conv: 'essai', messages: [{ deMoi: false, texte: msg }], article, pseudo: '', enLigne: true, plancherC, reglage: R, langueUi: langueCourante(), ia });
    setRes(r); setVol(false);
  };
  const a = res && res.plan && res.plan.action;
  return (
    <Groupe titre={tr('rac.essai.titre')} attrs={{ 'data-rac-bloc': 'essai' }}>
      <div className="n-acr-version">
        <textarea className="n-acr-texte" rows={3} maxLength={500} value={msg} onChange={(e) => setMsg(e.target.value)} aria-label={tr('rac.essai.message')} placeholder={tr('rac.essai.exemple')} data-rac-essai-message=""/>
      </div>
      <div className="n-acr-ligne">
        <label className="n-acr-libelle" htmlFor="rac-essai-article">{tr('rac.essai.article')}</label>
        <select id="rac-essai-article" className="n-rac-choix" value={art} onChange={(e) => setArt(e.target.value)} data-rac-essai-article="">
          <option value="">{tr('rac.essai.articleEx', { t: EX.titre })}</option>
          {fiches.map(([k, f]) => <option key={k} value={k}>{(f.numero != null ? 'N°' + f.numero + ' · ' : '') + String(f.title).slice(0, 60)}</option>)}
        </select>
        <label className="n-acr-libelle" htmlFor="rac-essai-prix">{tr('rac.essai.prix')}</label>
        <input id="rac-essai-prix" className="n-rac-choix" inputMode="decimal" value={prix} onChange={(e) => setPrix(e.target.value)} placeholder={String(fiche && fiche.price ? fiche.price : EX.prix)} data-rac-essai-prix=""/>
      </div>
      <div className="n-acr-ligne">
        <Bouton variante="teinte" onClick={essayer} indisponible={!msg.trim()} chargement={vol} attrs={{ 'data-rac-essayer': '' }}>{tr('rac.essai.lancer')}</Bouton>
      </div>
      {res ? (
        <Rangee lignes={4} titre={res.texte ? '« ' + res.texte + ' »' : tr('rac.essai.aToi')}
          sousTitre={[a && a.prixC ? tr(a.geste === 'dernier' ? 'rac.essai.dernier' : a.geste === 'offre' ? 'rac.essai.accepte' : 'rac.essai.palier', { m: raEuros(a.prixC) }) : '',
            res.source === 'ia' ? tr('rac.src.ia') : res.source === 'modele' ? tr('rac.src.modele') : tr('rac.raison.' + raisonCle(res.raison)), tr('rac.essai.rien')].filter(Boolean).join(' · ')}
          attrs={{ 'data-rac-essai-res': res.texte ? 'texte' : 'a-toi', 'data-rac-essai-source': res.source || '', 'data-rac-essai-offre': a && a.prixC ? String(a.prixC) : '', 'data-rac-essai-geste': res.plan ? res.plan.geste : '' }}/>
      ) : null}
    </Groupe>
  );
}
// Les raisons « à toi » en mots (un code inconnu ⇒ « autre »).
const RAISONS = ['lot', 'risque', 'info_absente', 'dispo_pas_prouvee', 'sans_plancher', 'prix_inconnu', 'paliers_epuises', 'dernier_prix_dit', 'photos', 'authenticite', 'vide'];
function raisonCle(r) { const s = String(r || ''); if (/^risque_/.test(s)) return 'risque'; if (/^hors_automatique/.test(s)) return 'autre'; return RAISONS.includes(s) ? s : 'autre'; }

export default function ReglagesReponses({ load, save, uids = [], nomDe = (u) => u, ia = null }) {
  const [uid, setUid] = React.useState(uids[0] || '');
  const [, setRev] = React.useState(0);
  const [refus, setRefus] = React.useState('');
  const [confReel, setConfReel] = React.useState(false);
  let bleam = null; try { bleam = load('vinted_bleam', null); } catch (_) { bleam = undefined; }
  const R = raReglage(bleamDe(bleam, uid).repondreAcheteurs);
  const ecrire = (maj, confirme = false) => {
    if (bleam === undefined || typeof save !== 'function') { setRefus(tr('ac.refus.forme')); return false; }
    const r = reglageAutoNormalise('vinted_bleam', { uid, section: 'repondreAcheteurs', valeur: { ...R, ...maj } }, bleam, confirme === true, Date.now());
    if (!r.ok) { setRefus(tr(r.code === 'confirmation' ? 'ac.refus.confirmation' : 'ac.refus.forme')); return false; }
    save('vinted_bleam', r.valeur); setRefus(''); setRev((n) => n + 1); return true;
  };
  const faits = raFaits(EX);
  const exemples = [
    { type: 'dispo', question: 'Toujours dispo ?' },
    { type: 'taille', question: 'Elle taille comment ?' },
    { type: 'nego', question: 'Vous faites un prix ?', action: { geste: 'contre', prixC: 5400 } },
  ].map((e) => raModele({ type: e.type, action: e.action, plan: e.action ? { action: e.action } : null, profil: R.profil, langue: langueCourante() === 'fr' ? 'fr' : langueCourante(), faits, pseudo: 'lea', question: e.question, hasard: () => 0.37 }));
  const marches = raMarches({ prixC: 6000, plancherC: 4500, style: R.style, tours: R.tours, signaux: {} });
  return (
    <div className="n-acr n-rac" data-rac="" data-rac-compte={uid} data-rac-essai={R.essai ? '1' : '0'} data-rac-profil={R.profil} data-rac-style={R.style} data-rac-tours={String(R.tours)}>
      {uids.length > 1 ? (
        <Groupe titre={tr('acr.compte')} nu attrs={{ 'data-rac-bloc': 'compte' }}>
          <Segmente libelle={tr('acr.compte')} valeur={uid} onChange={(u) => { setUid(u); setConfReel(false); }} options={uids.map((u) => ({ cle: u, libelle: nomDe(u), attrs: { 'data-rac-uid': u } }))}/>
        </Groupe>
      ) : null}
      <Groupe titre={tr('rac.mode')} nu attrs={{ 'data-rac-bloc': 'mode' }}>
        <Segmente libelle={tr('rac.mode')} valeur={R.essai ? 'essai' : 'reel'} onChange={(v) => { if (v === 'essai') { setConfReel(false); ecrire({ essai: true }); } else setConfReel(true); }}
          options={[{ cle: 'essai', libelle: tr('rac.mode.essai'), attrs: { 'data-rac-mode': 'essai' } }, { cle: 'reel', libelle: tr('rac.mode.reel'), attrs: { 'data-rac-mode': 'reel' } }]}/>
      </Groupe>
      <p className="n-auto-fait" data-rac-mode-texte="">{R.essai ? tr('rac.mode.essaiTexte') : tr('rac.mode.reelTexte')}</p>
      {confReel && R.essai ? (
        <Groupe attrs={{ 'data-rac-bloc': 'confirmer-reel' }}>
          <Rangee titre={tr('rac.reel.q')} sousTitre={tr('rac.reel.risque')} lignes={3}/>
          <div className="n-acr-ligne">
            <Bouton variante="teinte" onClick={() => { if (ecrire({ essai: false }, true)) setConfReel(false); }} attrs={{ 'data-rac-reel-oui': '' }}>{tr('rac.reel.oui')}</Bouton>
            <Bouton variante="texte" onClick={() => setConfReel(false)} attrs={{ 'data-rac-reel-non': '' }}>{tr('natif.annuler')}</Bouton>
          </div>
        </Groupe>
      ) : null}
      <Groupe titre={tr('rac.profil')} nu attrs={{ 'data-rac-bloc': 'profil' }}>
        <Segmente libelle={tr('rac.profil')} valeur={R.profil} onChange={(v) => ecrire({ profil: v })} options={RAC_PROFILS.map((p) => ({ cle: p, libelle: tr('rac.profil.' + p), attrs: { 'data-rac-profil-choix': p } }))}/>
      </Groupe>
      <Groupe titre={tr('rac.exemples')} attrs={{ 'data-rac-bloc': 'exemples' }}>
        {exemples.map((t, i) => <Rangee key={i} titre={t ? '« ' + t + ' »' : '—'} lignes={3} attrs={{ 'data-rac-exemple': String(i) }}/>)}
      </Groupe>
      <Groupe titre={tr('rac.nego')} nu attrs={{ 'data-rac-bloc': 'nego' }}>
        <Segmente libelle={tr('rac.style')} valeur={R.style} onChange={(v) => ecrire({ style: v })} options={RAC_STYLES.map((s) => ({ cle: s, libelle: tr('rac.style.' + s), attrs: { 'data-rac-style-choix': s } }))}/>
      </Groupe>
      <Groupe titre={tr('rac.tours')} nu attrs={{ 'data-rac-bloc': 'tours' }}>
        <Segmente libelle={tr('rac.tours')} valeur={String(R.tours)} onChange={(v) => ecrire({ tours: Number(v) })} options={TOURS.map((n) => ({ cle: String(n), libelle: String(n), attrs: { 'data-rac-tours-choix': String(n) } }))}/>
      </Groupe>
      <Groupe titre={tr('rac.plancher')} nu attrs={{ 'data-rac-bloc': 'plancher' }}>
        <Segmente libelle={tr('rac.plancher')} valeur={String(R.plancherPct)} onChange={(v) => ecrire({ plancherPct: Number(v) })} options={PCTS.map((n) => ({ cle: String(n), libelle: '+' + n + ' %', attrs: { 'data-rac-pct-choix': String(n) } }))}/>
      </Groupe>
      <Groupe attrs={{ 'data-rac-bloc': 'marches' }}>
        <Rangee titre={tr('rac.marches')} sousTitre={[6000, ...marches, 4500].map((c) => raEuros(c)).join(' → ')} lignes={2} attrs={{ 'data-rac-marches': [6000, ...marches, 4500].join(',') }}/>
      </Groupe>
      {refus ? <p className="n-auto-fait" role="status" data-rac-refus="">{refus}</p> : null}
      <EssaiReponse load={load} R={R} ia={ia}/>
      <Pourquoi attrs={{ 'data-rac-pourquoi': '' }}>
        <DiagnosticIA api={ia}/>
        <p>{tr('rac.pq.ia')}</p>
        <p>{tr('rac.pq.nego')}</p>
        <p>{tr('rac.pq.journal')}</p>
      </Pourquoi>
    </div>
  );
}
