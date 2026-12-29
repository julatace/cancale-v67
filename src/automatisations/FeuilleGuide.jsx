// ── src/automatisations/FeuilleGuide.jsx — la feuille qui ACCOMPAGNE un automatisme (17 déc., automatismes-clairs-17dec) ─────
// Ouverte en allumant (l'interrupteur) ou en touchant la rangée. Quatre blocs courts, comme une fiche d'iOS :
//   1. Ce qu'il fait (une phrase) ;
//   2. Maintenant : ce qu'il ferait AVEC TES DONNÉES (la règle du moteur : `apercuOffres`, `baissesPrevues` + `resumeBaisse`),
//      et un exemple réel (« N° 12 : 80 € → 72 €, le 20 déc. ») ; « aucune sous le plancher » est un CHIFFRE vérifié, pas un slogan ;
//   3. Ses garde-fous (trois au plus, une ligne chacune) ;
//   4. Ses réglages (les comptes, le % et les jours de la baisse), puis « Allumer » — le seul bouton plein — ou l'interrupteur.
// Le reste sous « Pourquoi ? ». Rien n'est écrit sans SON toucher ; allumer passe le `confirme` que la règle exige.
import React from 'react';
import { Feuille, Groupe, Rangee, Segmente, Bouton, Pourquoi } from '../natif/index.js';
import { IaClair } from '../ia/IaClair.jsx';   // (27 déc.) ce que l'IA fait, dit partout pareil
import { tr, nombre, localeCourante } from '../i18n/index.js';
import { BoutonExtension } from '../BoutonExtension.jsx';
import { regleDuCompte, PALIERS_PCT, PALIERS_JOURS, REGLE_CLE } from '../reglesAuto.js';
import { apercuOffres, baissesPrevues, resumeBaisse, effetAutomatisme, actifDuCompte, EDITION } from './regle.js';
import { avecRisques } from '../abonnement/risques.jsx';
import ReglagesRegle from './ReglagesRegle.jsx';
import ReglagesReponses from './ReglagesReponses.jsx';   // (22 déc.) répondre aux acheteurs : essai, profils, négociation, ce que l'IA a appris

const euros = (c) => (Number.isInteger(c) ? `${(c / 100).toLocaleString(localeCourante(), { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })} €` : '—');
const GARDES = { favorisAuto: 3, offres: 3, refus: 2, paliers: 3, relanceOffres: 2, offreAcceptee: 3, repondreAcheteurs: 3, baisse: 3, masquer: 3, retirerLbc: 3, retirerVc: 2, retirerEbay: 3, lotFavoris: 3, bordereau: 2, msgVente: 2, msgEvaluation: 2, eval5: 2 };

const effetPhrase = (ef) => { const v = { n: Number(ef.n) || 0, nb: nombre(ef.n) }; if (ef.pasSu) return tr('ac.f.effet.pasSu'); return ef.k === 'mini' ? tr('ac.f.effet.mini', v) : ef.k === 'plancher' ? tr('ac.f.effet.plancher', v) : ef.k === 'refus' ? tr('ac.f.effet.refus', v) : tr('ac.f.effet.liste', v); };

// L'aperçu de la baisse, compte par compte : lu à l'ouverture (le dressing de chaque compte, `lireDressing(uid)`), calculé ici.
function ApercuBaisse({ uids, regle, load, lireDressing }) {
  const [res, setRes] = React.useState(undefined);
  React.useEffect(() => {
    let vif = true; setRes(undefined);
    if (typeof lireDressing !== 'function' || !uids.length) { setRes(null); return undefined; }
    const fiches = load('vinted_annonce_numeros', {}) || {}, achats = load('vinted_buyprice_by_num', {}) || {};
    Promise.all(uids.map((u) => Promise.resolve(lireDressing(u)).then((items) => (Array.isArray(items) ? baissesPrevues({ items, fiches, achatParNum: achats, cmds: [], regle, uid: u, maintenant: Date.now(), nePasToucher: load('vrm_ne_pas_toucher', null) }) : null), () => null)))
      .then((ls) => { if (!vif) return; const ok = ls.filter(Array.isArray); setRes(ok.length ? resumeBaisse(ok.flat()) : null); });
    return () => { vif = false; };
  }, [uids.join(','), regle.pct, regle.jours]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (res === undefined) return <Rangee titre={tr('ac.f.lecture')} attrs={{ 'data-auto-apercu': 'lecture' }}/>;
  if (res === null) return <Rangee titre={tr('ac.f.passu')} sousTitre={tr('ac.f.passuSous')} lignes={2} attrs={{ 'data-auto-apercu': 'passu' }}/>;
  const ex = res.exemple;
  return (
    <>
      <Rangee lignes={2} titre={res.prevues ? tr('ac.f.baisse.prevues', { n: Number(res.prevues) || 0, nb: nombre(res.prevues), j: nombre(regle.jours) }) : tr('ac.f.baisse.aucune', { j: nombre(regle.jours) })}
        attrs={{ 'data-auto-apercu': 'ok', 'data-auto-apercu-n': String(res.prevues), 'data-auto-sous-plancher': String(res.sousPlancher) }}/>
      {res.maintenant ? <Rangee lignes={2} titre={tr('ac.f.baisse.maintenant', { n: Number(res.maintenant) || 0, nb: nombre(res.maintenant) })} attrs={{ 'data-auto-maintenant': String(res.maintenant) }}/> : null}
      {ex ? <Rangee titre={tr('ac.f.exemple')} sousTitre={tr('ac.f.baisse.ex', { num: ex.num || '—', de: euros(ex.prixC), vers: euros(ex.vouluC), plancher: euros(ex.plancherC) })} lignes={2} attrs={{ 'data-auto-exemple': '' }}/> : null}
      <Rangee titre={tr('ac.f.sousPlancher', { n: Number(res.sousPlancher) || 0, nb: nombre(res.sousPlancher) })} attrs={{ 'data-auto-plancher': String(res.sousPlancher) }}/>
      {res.sansPlancher ? <Rangee titre={tr('ac.f.sansPlancher', { n: Number(res.sansPlancher) || 0, nb: nombre(res.sansPlancher) })} attrs={{ 'data-auto-sans-plancher': String(res.sansPlancher) }}/> : null}
    </>
  );
}

// (26 déc., refonte de l'ordinateur) À l'ordinateur, la fiche tient à DROITE de la liste (deux volets) au lieu de s'ouvrir par-dessus :
// le même contenu, les mêmes gestes, le même pied.
function VoletGuide({ titre = '', pied = null, attrs = null, children }) {
  return (
    <section className="n-auto-volet" aria-label={titre} {...(attrs || {})}>
      <header className="n-auto-volet-tete"><h2>{titre}</h2></header>
      <div className="n-auto-volet-corps">{children}</div>
      {pied ? <footer className="n-auto-volet-pied">{pied}</footer> : null}
    </section>
  );
}

export default function FeuilleGuide({ enVolet = false, parDefaut = false, a, allumer = false, etat, load, save = null, uids = [], nomDe = (u) => u, owner = '', entetes = null, lireAEviter = null, lireMesMessages = null, lireDressing = null, lireOffresAcceptees = null, Icon = null, trace = null, onJournal = null, onFermer, onConfirmer, onEteindre }) {
  const parCompte = a.sorte === 'compte' || a.sorte === 'motif';
  const [choisis, setChoisis] = React.useState(() => new Set(uids));
  const regle0 = a.reglage === REGLE_CLE ? regleDuCompte(load(REGLE_CLE, null), uids[0] || '') : null;
  const [regle, setRegle] = React.useState(regle0 ? { pct: regle0.pct, jours: regle0.jours } : null);
  const [envoi, setEnvoi] = React.useState('');
  const on = etat && etat.actif === true;
  const fiches = load('vinted_annonce_numeros', {}) || {};
  const ef = effetAutomatisme(a, { load });
  const of = a.cle === 'offres' || a.cle === 'refus' ? apercuOffres(fiches) : null;
  const serveur = a.sorte === 'serveur';
  const reglable = a.sorte === 'simple' || a.sorte === 'site' || (parCompte && uids.length > 0);
  const cibles = parCompte ? uids.filter((u) => choisis.has(u)) : [];
  // (27 déc.) Avant le PREMIER automatisme allumé : le risque lié aux plateformes, accepté une fois (src/abonnement/risques.jsx).
  const confirmer = async () => { if (!await avecRisques(entetes)) return; setEnvoi('envoi'); const ok = onConfirmer({ uids: cibles, regle }); setEnvoi(ok ? 'ok' : ''); };
  const nGardes = GARDES[a.cle] || 0;
  // La baisse ALLUMÉE : un nouveau % ou un nouveau délai s'applique tout de suite aux comptes allumés (le moteur le relit).
  const changerRegle = (maj) => {
    const n = { ...regle, ...maj }; setRegle(n);
    if (!on) return;
    const allumes = uids.filter((u) => regleDuCompte(load(REGLE_CLE, null), u).actif === true);
    if (allumes.length) onConfirmer({ uids: allumes, regle: n, rester: true });
  };
  const Cadre = enVolet ? VoletGuide : Feuille;
  return (
    <Cadre {...(enVolet ? {} : { ouverte: true, onFermer, detente: 'pleine' })} titre={tr('ac.a.' + a.cle + '.t')} attrs={parDefaut ? { 'data-auto-volet': a.cle } : { 'data-auto-feuille': a.cle, 'data-auto-feuille-mode': allumer ? 'allumer' : 'voir' }}
      pied={serveur && !on ? <BoutonExtension action="automatisations" ids={['favoris']} attrs={{ 'data-auto-allumer-ext': a.cle }}/> : reglable && !on ? (
        <Bouton variante="plein" large icone={Icon ? <Icon name="check" size={18}/> : null} indisponible={parCompte && !cibles.length} chargement={envoi === 'envoi'}
          onClick={confirmer} attrs={{ 'data-auto-allumer': a.cle }}>{tr('ac.f.allumer')}</Bouton>) : null}>
      <p className="n-auto-fait" data-auto-fait-texte="">{tr('ac.a.' + a.cle + '.fait')}</p>
      {a.cle !== 'offreAcceptee' ? <Groupe titre={tr('ac.f.maintenantTitre')} attrs={{ 'data-auto-bloc': 'maintenant' }}>
        {a.cle === 'offres' && of ? <>
          <Rangee titre={tr('ac.f.offres.acceptent', { n: Number(of.acceptent) || 0, nb: nombre(of.acceptent) })} attrs={{ 'data-auto-apercu': 'ok', 'data-auto-apercu-n': String(of.acceptent) }}/>
          {of.exemple ? <Rangee titre={tr('ac.f.exemple')} sousTitre={tr('ac.f.offres.ex', { num: of.exemple.num || '—', mini: euros(of.exemple.miniC) })} lignes={2} attrs={{ 'data-auto-exemple': '' }}/> : null}
          <Rangee titre={tr('ac.f.offres.sans', { n: Number(of.sans) || 0, nb: nombre(of.sans) })}/>
        </> : null}
        {a.cle === 'refus' && of ? <Rangee titre={tr('ac.f.refus.n', { n: Number(of.refusent) || 0, nb: nombre(of.refusent) })} attrs={{ 'data-auto-apercu': 'ok', 'data-auto-apercu-n': String(of.refusent) }}/> : null}
        {a.cle === 'baisse' && regle ? <ApercuBaisse uids={cibles.length ? cibles : uids} regle={regle} load={load} lireDressing={lireDressing}/> : null}
        {!['offres', 'refus', 'baisse'].includes(a.cle) ? <Rangee titre={ef && ef.n != null ? effetPhrase(ef) : tr('ac.a.' + a.cle + '.court')} attrs={{ 'data-auto-apercu': ef ? 'ok' : 'texte' }}/> : null}
      </Groupe> : null}
      {nGardes ? (
        <Groupe titre={tr('ac.f.gardes')} attrs={{ 'data-auto-bloc': 'gardes' }}>
          {Array.from({ length: nGardes }, (_, i) => <Rangee key={a.cle + '.g' + (i + 1)} icone={Icon ? <Icon name="shield" size={18}/> : null} titre={tr('ac.a.' + a.cle + '.g' + (i + 1))} lignes={2} attrs={{ 'data-auto-garde': String(i + 1) }}/>)}
        </Groupe>
      ) : null}
      {a.cle === 'baisse' && regle ? (
        <>
          <Groupe titre={tr('ac.f.pct')} nu attrs={{ 'data-auto-bloc': 'reglage' }}>
            <Segmente libelle={tr('ac.f.pct')} valeur={String(regle.pct)} onChange={(v) => changerRegle({ pct: Number(v) })}
              options={PALIERS_PCT.map((p) => ({ cle: String(p), libelle: '−' + p + ' %', attrs: { 'data-auto-pct': String(p) } }))}/>
          </Groupe>
          <Groupe titre={tr('ac.f.jours')} nu attrs={{ 'data-auto-bloc': 'reglage-jours' }}>
            <Segmente libelle={tr('ac.f.jours')} valeur={String(regle.jours)} onChange={(v) => changerRegle({ jours: Number(v) })}
              options={PALIERS_JOURS.map((j) => ({ cle: String(j), libelle: tr('ac.f.joursN', { n: j }), attrs: { 'data-auto-jours': String(j) } }))}/>
          </Groupe>
        </>
      ) : null}
      {parCompte && uids.length ? (
        <Groupe titre={tr('ac.f.comptes')} attrs={{ 'data-auto-bloc': 'comptes' }}>
          {uids.map((u) => {
            const actifU = actifDuCompte(a, load(a.reglage, null), u);
            return <Rangee key={u} titre={nomDe(u)}
              interrupteur={on ? { actif: actifU, onChange: async (v) => (v ? (await avecRisques(entetes)) && onConfirmer({ uids: [u], regle, rester: true }) : onEteindre({ uids: [u] })), libelle: nomDe(u), attrs: { 'data-auto-compte': u } }
                : { actif: choisis.has(u), onChange: (v) => setChoisis((s) => { const n = new Set(s); if (v) n.add(u); else n.delete(u); return n; }), libelle: nomDe(u), attrs: { 'data-auto-compte': u } }}/>;
          })}
        </Groupe>
      ) : null}
      {/* (21 déc.) SES réglages, ici, compte par compte : délai, messages, conditions, « Ce qui partira ». */}
      {a.cle === 'repondreAcheteurs' && uids.length && typeof save === 'function' ? <ReglagesReponses entetes={entetes} lireAEviter={lireAEviter} lireMesMessages={lireMesMessages} load={load} save={save} uids={uids} nomDe={nomDe} owner={owner}/> : null}
      {a.cle === 'offreAcceptee' ? <Groupe attrs={{ 'data-ia-clair': '' }}><div style={{ padding: '4px 16px' }}><IaClair lieu="relances" actif={!!on}/></div></Groupe> : null}
      {EDITION[a.cle] && uids.length && typeof save === 'function' ? <ReglagesRegle a={a} load={load} save={save} uids={uids} nomDe={nomDe} lireOffresAcceptees={lireOffresAcceptees}/> : null}
      {serveur && !on ? <p className="n-auto-fait" data-auto-serveur-ext="">{tr('ac.f.serveur.allumer')}</p> : null}
      {(reglable || serveur) && on ? (
        <Groupe attrs={{ 'data-auto-bloc': 'etat' }}>
          <Rangee titre={tr('ac.f.allume')} interrupteur={{ actif: true, onChange: (v) => { if (!v) { onEteindre({}); onFermer(); } }, libelle: tr('ac.a.' + a.cle + '.t'), attrs: { 'data-auto-feuille-switch': a.cle } }}/>
        </Groupe>
      ) : null}
      {/* (17 déc., fusion avec #2066) La trace : son dernier geste (ou son arrêt) lu dans le journal du serveur, par SA clé ; toucher ⇒ LE journal filtré. */}
      {trace && typeof onJournal === 'function' ? (
        <Groupe titre={tr('autoT.journal')} attrs={{ 'data-auto-bloc': 'trace' }}>
          <Rangee titre={trace.ligne || tr(trace.r.dernier === undefined ? 'autoT.lecture' : 'autoT.passu')} lignes={2} fin="chevron" onClick={() => onJournal(trace.cle)}
            attrs={{ 'data-auto-trace-ligne': trace.cle }}/>
        </Groupe>
      ) : null}
      <Pourquoi attrs={{ 'data-auto-feuille-pourquoi': '' }}>{serveur && etat && etat.actif === null ? <p data-auto-serveur-passu="">{tr('ac.f.serveur.passu')}</p> : null}<p>{tr('ac.a.' + a.cle + '.pq')}</p>{EDITION[a.cle] ? <p>{tr('acr.pq')}</p> : null}{a.cle === 'offreAcceptee' ? <p>{tr('acr.pq.offre')}</p> : null}{a.cle === 'bordereau' ? <p>{tr('acr.pq.bord')}</p> : null}</Pourquoi>
    </Cadre>
  );
}
