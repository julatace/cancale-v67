// ═══════════════════════════════════════════════════════════════════════════
// « ACTIONS GROUPÉES » — LA BARRE DU BAS ET LA FEUILLE (17 déc., lot actions-groupees)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (17 déc.) : « Sélectionner », comme Photos sur iPhone. Il coche des articles (ou « Tout sélectionner » dans le
// filtre en cours) ; une barre en bas dit combien et propose quatre gestes :
//   · Baisser — −x % ou −x €, le PLANCHER jamais franchi (prix mini, sinon ta règle générale ; ni l'un ni l'autre ⇒ sauté, dit) ;
//   · Republier — l'atelier existant (le choix extension / à la main, son ordre, ses règles) : rien de refait ici ;
//   · Masquer / Démasquer — Vinted, par la file ;
//   · Modifier — la feuille « Éditer les annonces » existante (le chemin Vintex `modifier`).
// AUCUNE suppression en série (§3 : son toucher, une annonce à la fois).
// Chaque article passe la porte (`peutAgir`, la file `cmd_dist_*`) au nom du compte de SON annonce ; un compte qui n'est
// ouvert dans aucun onglet est DIT et sauté. Avant de lancer : le résumé (« 12 annonces · −10 % · plancher respecté ») et
// SON toucher « Lancer ». Après : la liste suit chaque article — « fait » SEULEMENT relu par l'extension (`IssueOuSuivi`).
import React from 'react';
import { tr, monnaie } from '../i18n/index.js';
import { Feuille, Groupe, Rangee, Bouton, Segmente } from '../natif/index.js';
import { useFaitsAgir, agirMaintenant, envoyerSerie } from './porte.js';
import { texteRaison, IssueOuSuivi } from './Agir.jsx';
import { bilanSerie } from './issueSerie.js';
import { planBaisse, planMasquer, commandesBaisse, commandesMasquer, resumePlan, lireReglage, attentePlafond } from './groupees.js';
import { cadenceDe } from '../reglagesAutoLigne.js';
// (train ext 16) Pas d'import d'App.jsx ici : ce composant est aussi monté par le banc de priorités (outils/prio-recherche),
//    qui n'embarque pas l'app entière. Même lecture que gardeApp.js : localStorage.getItem (suivi des clés lues), sinon null.
const lireCadence = () => { try { const v = typeof localStorage !== 'undefined' ? localStorage.getItem('vinted_cadence') : null; return v == null ? null : JSON.parse(v); } catch (_) { return null; } };
import { ouvrirCompleter } from '../completer/porte.js';
import { IcoV4 } from '../natif/ecrans/AnnoncesV4.jsx';
import { regleGeneraleApp, PRIX_REF_LIGNE } from '../plancherPrix.js';   // (23 déc.) règle générale, prix de référence
import { lireLigneVeille } from '../veilleLigne.js';
import './agir.css';

const eurC = (c) => (c == null || !Number.isFinite(Number(c)) ? '—' : monnaie(Number(c) / 100, 'EUR', { minimumFractionDigits: Number(c) % 100 ? 2 : 0 }));
// Le suivi relu n'est demandé que pour les premiers articles (chacun relit sa commande) : au-delà, « en file » reste
// « en file » ici — jamais « fait » sans lecture.
export const SUIVI_MAX = 30;
const AFFICHE_MAX = 200;
const NOMS_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };

// ── LA BARRE DU BAS ──────────────────────────────────────────────────────────
// `n` : le nombre coché ; `gestes` : [{ cle, juger() → { ok, raison } }] ; `onGeste(cle)`.
export function BarreGroupee({ n = 0, gestes = [], onGeste, attrs = null }) {
  const [dit, setDit] = React.useState('');
  React.useEffect(() => { setDit(''); }, [n]);
  const ICONES = { baisser: 'baisse', republier: 'repub', masquer: 'masquer', modifier: 'crayon' };
  return (
    <div className="vrm-ag-barre" role="toolbar" aria-label={tr('ag.barre', { n })} data-ag-barre={String(n)} {...(attrs || {})}>
      {dit ? <p className="vrm-ag-dit" role="status" data-ag-dit="">{dit}</p> : null}
      <div className="vrm-ag-barre-rang">
        <span className="vrm-ag-n" data-ag-n={String(n)} role="status" aria-label={n ? tr('ag.n', { n }) : tr('ag.aucun')} title={n ? tr('ag.n', { n }) : tr('ag.aucun')}>{n}</span>
        <div className="vrm-ag-gestes">
          {gestes.map((g) => (
            <Bouton key={g.cle} variante="texte" className="vrm-ag-geste" indisponible={!n} raison=""
              icone={<IcoV4 nom={ICONES[g.cle] || 'check'} taille={22}/>}
              onClick={() => { if (!n) return; const j = g.juger ? g.juger() : { ok: true }; if (j && j.ok) { setDit(''); onGeste(g.cle); } else setDit((j && j.raison) || tr('ag.aucun')); }}
              attrs={{ 'data-ag-geste': g.cle, 'aria-label': tr('ag.geste.' + g.cle) + (n ? ' · ' + n : '') }}>{tr('ag.geste.' + g.cle)}</Bouton>
          ))}
        </div>
      </div>
    </div>
  );
}

// La phrase d'une annonce sautée.
function texteSaute(l, voulu) {
  if (l.raison === 'porte') return texteRaison(l.verdict) || tr('agir.raison.lecture');
  if (l.raison === 'deja') return tr(voulu ? 'ag.raison.dejaMasquee' : 'ag.raison.dejaVisible');
  return tr('ag.raison.' + l.raison);
}

// ── LA FEUILLE (Baisser · Masquer) ───────────────────────────────────────────
// `action` : 'baisser' | 'masquer' ; `articles` : les articles cochés (forme `construireArticles`).
export default function FeuilleGroupee({ action = 'baisser', articles = [], onFermer }) {
  useFaitsAgir();
  const masquer = action === 'masquer';
  const toutesMasquees = masquer && articles.length > 0 && articles.every((a) => (a.annonces || []).some((x) => x.site === 'vinted' && x.etat === 'masquee') && !(a.annonces || []).some((x) => x.site === 'vinted' && x.etat === 'enligne'));
  const [mode, setMode] = React.useState('pct');
  const [valeur, setValeur] = React.useState('10');
  const [voulu, setVoulu] = React.useState(!toutesMasquees);
  const [phase, setPhase] = React.useState('regler');   // regler → resume → suivi
  const [issue, setIssue] = React.useState(null);
  const [vues, setVues] = React.useState({});
  const juger = (site, compte, geste) => agirMaintenant(site, compte, geste, 'file');
  // (23 déc.) sans prix mini, SA règle générale sur le prix de référence (ligne synchronisée `vrm_prix_ref`).
  const [prixRefs, setPrixRefs] = React.useState(null);
  React.useEffect(() => { let vivant = true; lireLigneVeille(PRIX_REF_LIGNE).then((d) => { if (vivant && d && d.refs) setPrixRefs(d.refs); }).catch(() => {}); return () => { vivant = false; }; }, []);
  const plan = masquer ? planMasquer(articles, voulu, juger) : planBaisse(articles, { mode, valeur }, juger, { regle: regleGeneraleApp(), prixRefs });
  const r = resumePlan(plan);
  const reglage = lireReglage({ mode, valeur });
  const cmds = masquer ? commandesMasquer(plan) : commandesBaisse(plan);
  // 23 déc. (idée 6) : combien attendront l'heure suivante (SA cadence par compte, réserve 5) — dit avant le lancement.
  const plafondAg = attentePlafond(cmds, (uid) => { try { return cadenceDe(lireCadence(), uid).actionsHeure; } catch (_) { return null; } });
  const lancer = async () => {
    if (!cmds.length) return;
    setPhase('suivi');
    const res = masquer ? await envoyerSerie('masquer', voulu ? 'masquer' : 'afficher', cmds) : await envoyerSerie('baisser', 'prix', cmds);
    setIssue(res);
  };
  const reduction = masquer ? '' : reglage.ok ? (mode === 'pct' ? '−' + String(reglage.v).replace('.', ',') + ' %' : '−' + eurC(reglage.v)) : '—';
  const phraseResume = masquer
    ? tr(voulu ? 'ag.resume.masquer' : 'ag.resume.demasquer', { n: r.part })
    : tr('ag.resume.baisser', { n: r.part, reduction });
  const sous = (l) => [l.numero ? 'N° ' + l.numero : '', NOMS_SITE[l.site] || '', l.pseudo].filter(Boolean).join(' · ');
  const parts = plan.filter((l) => l.etat === 'part');
  const sautes = plan.filter((l) => l.etat !== 'part');
  const suivis = issue && issue.parArticle ? issue.parArticle : null;
  const b = suivis ? bilanSerie(suivis, vues) : null;
  const ligne = (l, i) => {
    const d = suivis ? suivis.find((x) => x.cle === l.cle) : null;
    const k = l.cle;
    return <Rangee key={k} titre={l.titre || '—'} sousTitre={l.etat === 'part' ? sous(l) : texteSaute(l, voulu)} sousLignes={2}
      valeur={masquer ? null : l.etat === 'part' ? eurC(l.avantC) + ' → ' + eurC(l.versC) : eurC(l.avantC)}
      attrs={{ 'data-ag-ligne': k, 'data-ag-etat': l.etat, 'data-ag-raison': l.raison || undefined, 'data-ag-vers': l.versC != null ? String(l.versC) : undefined, 'data-ag-remonte': l.remonte ? '1' : undefined }}
      pied={l.etat === 'part' && l.remonte && phase !== 'suivi' ? <p className="vrm-ag-note" data-ag-note-plancher="">{tr(l.plancher && l.plancher.de === 'mini' ? 'ag.remonteMini' : 'ag.remonteAchat')}</p>
        : d ? (i < SUIVI_MAX || !d.ok ? <div data-rh-article={k}><IssueOuSuivi issue={d} onVue={(vu) => setVues((o) => (o[k] === vu ? o : { ...o, [k]: vu }))}/></div>
          : <p className="vrm-agir-issue" data-ag-file="">{tr('ag.enFile')}</p>) : null}/>;
  };
  const titre = masquer ? tr(voulu ? 'ag.titre.masquer' : 'ag.titre.demasquer') : tr('ag.titre.baisser');
  const pied = phase === 'regler'
    ? <Bouton variante="plein" indisponible={!r.part} raison={!r.part ? (masquer || reglage.ok ? tr('ag.rien') : tr('ag.montant')) : ''} onClick={() => setPhase('resume')} attrs={{ 'data-ag-continuer': String(r.part) }}>{tr('ag.continuer', { n: r.part })}</Bouton>
    : phase === 'resume'
      ? <Bouton variante="plein" indisponible={!cmds.length} onClick={lancer} attrs={{ 'data-ag-lancer': String(cmds.length) }}>{tr('ag.lancer', { n: cmds.length })}</Bouton>
      : <Bouton variante="plein" onClick={onFermer} attrs={{ 'data-ag-fini': '' }}>{tr('ag.fini')}</Bouton>;
  return (
    <Feuille ouverte onFermer={onFermer} titre={titre} pied={pied} attrs={{ 'data-ag-feuille': action, 'data-ag-phase': phase, 'data-ag-part': String(r.part), 'data-ag-saute': String(r.saute) }}>
      {phase === 'regler' ? (
        <div className="vrm-ag-reglage" data-ag-reglage="">
          {masquer ? <Segmente forme="pilules" libelle={tr('ag.titre.masquer')} valeur={voulu ? 'm' : 'd'} onChange={(v) => setVoulu(v === 'm')}
              options={[{ cle: 'm', libelle: tr('ag.geste.masquer'), attrs: { 'data-ag-voulu': 'masquer' } }, { cle: 'd', libelle: tr('ag.demasquer'), attrs: { 'data-ag-voulu': 'demasquer' } }]}/>
            : <>
              <Segmente forme="pilules" libelle={tr('ag.mode')} valeur={mode} onChange={setMode}
                options={[{ cle: 'pct', libelle: '%', attrs: { 'data-ag-mode': 'pct', 'aria-label': tr('ag.mode.pct') } }, { cle: 'eur', libelle: '€', attrs: { 'data-ag-mode': 'eur', 'aria-label': tr('ag.mode.eur') } }]}/>
              <label className="vrm-ag-champ">
                <span className="vrm-ag-champ-moins" aria-hidden="true">−</span>
                <input inputMode="decimal" value={valeur} onChange={(e) => setValeur(e.target.value.replace(/[^\d,.]/g, '').slice(0, 6))} aria-label={tr(mode === 'pct' ? 'ag.mode.pct' : 'ag.mode.eur')} data-ag-valeur=""/>
                <span className="vrm-ag-champ-unite" aria-hidden="true">{mode === 'pct' ? '%' : '€'}</span>
              </label>
              <p className="vrm-ag-note" data-ag-regle-plancher="">{tr('ag.plancher')}</p>
            </>}
        </div>
      ) : null}
      {phase !== 'regler' ? (
        <div className="vrm-ag-resume" data-ag-resume="" role="status">
          <p className="vrm-ag-resume-t" data-ag-resume-n={String(r.part)}>{phraseResume}</p>
          <p className="vrm-ag-resume-s">{[masquer ? '' : tr('ag.plancherRespecte'), r.comptes > 1 ? tr('ag.comptes', { n: r.comptes }) : '', r.saute ? tr('ag.sautes', { n: r.saute }) : ''].filter(Boolean).join(' · ')}</p>
          {b ? <p className="vrm-ag-resume-s" aria-live="polite" data-rh-bilan="" data-rh-fait={b.fait} data-rh-refuse={b.refuse} data-rh-attente={b.attente} data-rh-passu={b.passu}>
            {tr('rhs.serie.bilan', { fait: String(b.fait), refuse: String(b.refuse), attente: String(b.attente + b.passu) })}</p> : null}
          {phase === 'suivi' && !issue ? <p className="vrm-ag-resume-s" data-ag-envoi="">{tr('ag.envoi')}</p> : null}
          {phase === 'resume' ? <p className="vrm-ag-note">{tr('ag.rythme')}</p> : null}
          {phase !== 'regler' && plafondAg.attendent > 0 ? <p className="vrm-ag-note" data-ag-plafond={String(plafondAg.attendent)} data-ag-plafond-max={String(plafondAg.max)}>{tr('ag.plafond', { n: plafondAg.attendent, max: plafondAg.max })}</p> : null}
        </div>
      ) : null}
      {phase === 'regler' && r.part ? <p className="vrm-ag-resume-t vrm-ag-apercu" data-ag-apercu="">{phraseResume}</p> : null}
      {parts.length ? <Groupe titre={tr('ag.partent', { n: parts.length })} attrs={{ 'data-ag-groupe': 'part' }}>{parts.slice(0, AFFICHE_MAX).map(ligne)}</Groupe> : null}
      {parts.length > AFFICHE_MAX ? <p className="vrm-ag-note">{tr('ag.etAutres', { n: parts.length - AFFICHE_MAX })}</p> : null}
      {sautes.length ? <Groupe titre={tr('ag.sautesTitre', { n: sautes.length })} attrs={{ 'data-ag-groupe': 'saute' }}
          pied={r.raisons['sans-plancher'] ? <Bouton variante="texte" onClick={() => { onFermer && onFermer(); ouvrirCompleter({ sujet: 'mini', serie: true }); }} attrs={{ 'data-ag-poser-mini': String(r.raisons['sans-plancher']) }}>{tr('ag.poserMini')}</Bouton> : null}>
          {sautes.slice(0, AFFICHE_MAX).map(ligne)}</Groupe> : null}
    </Feuille>
  );
}
