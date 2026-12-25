// ── Onglet « Vue d'ensemble » (22 déc., Julien : « améliore les statistiques de l'admin… améliore tout ») ─────────────────
// Piloter VRM d'un coup d'œil, des chiffres LUS seulement : revenus (MRR, ARR, par offre, mensuel / annuel, remises), la
// comparaison au mois d'avant, la courbe sur 12 mois, l'entonnoir, la fidélité (churn, cohortes, durée de vie, valeur
// d'un client), l'usage, les coûts et la marge, la santé. Calculs : src/admin/fondateurRegles.js (serveur, `quoi=stats`
// bloc `fondateur`) ; le reste vient des routes déjà lues (p = pilotage, t = technique, s = stats). « — » quand ce n'est
// pas su, jamais 0. Une place pour « Partenaires : rentabilité » (un autre lot, composant à part, monté s'il existe).
import React from 'react';
import { lazySur } from '../../chargementSur.js';
import { tr, nombre, date as dateLoc } from '../../i18n/index.js';
import { GrandChiffre, DuoCases, Lab, ListeChiffres } from '../../natif/v4.jsx';
import { PasSu, nb, pct, euros, Barres, Batons } from './commun.jsx';
import { champ, raisonDe } from './sources.js';
import { calculerBilan } from './Bilan.jsx';
import { comparer, entonnoirFondateur } from '../fondateurRegles.js';

// La section « Partenaires : rentabilité » vit dans un composant à part (un autre lot) : montée ici si le fichier existe.
const PARTENAIRES = Object.values(import.meta.glob('../PartenairesRentabilite.jsx'))[0] || null;
const Partenaires = PARTENAIRES ? lazySur(PARTENAIRES) : null;   // jamais un React.lazy nu (audit-ouverture)

const moisCourt = (ym) => dateLoc(ym + '-15T12:00:00Z', { month: 'short' });
const moisLong = (ym) => dateLoc(ym + '-15T12:00:00Z', { month: 'long', year: 'numeric' });
// L'écart au mois d'avant, en mots : « +12 % vs novembre » ; une baisse n'est jamais en couleur (vert = hausse seule).
export function texteEcart(c, avantYm, { enPoints = false, euro = false, inverse = false } = {}) {
  if (!c) return null;
  const signe = c.delta > 0 ? '+' : c.delta < 0 ? '−' : '±';
  const v = enPoints ? tr('adst.vue.points', { v: nombre(Math.abs(c.delta), { maximumFractionDigits: 1 }) })
    : c.pct != null ? nombre(Math.abs(c.pct), { maximumFractionDigits: 1 }) + ' %'
      : euro ? euros(Math.abs(c.delta)) : nombre(Math.abs(c.delta));
  return { texte: signe + v, suite: tr('adst.vue.vs', { mois: avantYm ? dateLoc(avantYm + '-15T12:00:00Z', { month: 'long' }) : '' }), bon: inverse ? c.delta < 0 : c.delta > 0 };
}
const ecartCourt = (e) => (e ? e.texte + ' ' + e.suite : '');

export default function OngletVue({ src, magasin }) {
  const f = champ(src.s, 'fondateur');
  const ins = champ(src.p, 'inscrits'), act = champ(src.p, 'actifs'), ess = champ(src.p, 'essais'), inc = champ(src.p, 'incidents'), plp = champ(src.p, 'plantages');
  const comptes = champ(src.t, 'comptes'), activite = champ(src.t, 'activite'), emails = champ(src.t, 'emails'), ext = champ(src.t, 'extension');
  const h = f ? f.historique : null;
  const ce = h ? h[h.length - 1] : null, avant = h ? h[h.length - 2] : null;
  const rv = f ? f.revenus : f;
  const borne = rv && rv.borne ? tr('adst.vue.borne.' + rv.borne) : '';
  const euroBorne = (c) => (c == null ? null : (rv && rv.borne === 'auMoins' ? tr('adst.auMoins', { v: euros(c) }) : euros(c)));

  // Les vendeurs (le propriétaire écarté) : extension installée, plateformes reliées.
  const vendeurs = Array.isArray(comptes) ? comptes.filter((c) => !c.proprietaire) : comptes;
  const extInstallee = Array.isArray(vendeurs) && vendeurs.every((c) => c.extension !== null) ? vendeurs.filter((c) => c.extension && c.extension !== false).length : null;
  const sites = ['vinted', 'ebay', 'lbc', 'vc'].map((k) => {
    if (!Array.isArray(vendeurs)) return { cle: k, n: null };
    const lus = vendeurs.every((c) => c.sites && c.sites[k] !== null && c.sites[k] !== undefined);
    return { cle: k, n: lus ? vendeurs.filter((c) => !!c.sites[k]).length : null };
  });
  // Inscriptions du mois et du mois d'avant (les dates des comptes, heure de Paris).
  const insMois = (ym) => (Array.isArray(vendeurs) ? vendeurs.filter((c) => c.cree && new Date(c.cree).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }).slice(0, 7) === ym).length : null);
  const insCe = ce ? insMois(ce.ym) : null, insAvant = avant ? insMois(avant.ym) : null;
  const dau = Array.isArray(activite) && activite.length ? activite[activite.length - 1].vendeurs : null;

  const ent = entonnoirFondateur({
    inscrits: ins ? ins.total : null, extension: extInstallee,
    essais: f && f.essais ? f.essais.total : null, essaisPayants: f && f.essais ? f.essais.payants : null,
    payants: rv ? rv.payants : null,
  });
  const bilan = calculerBilan({ src, couts: magasin && magasin.etat ? magasin.etat.couts : undefined });
  const marge = bilan && bilan.rec.centimes != null && bilan.rec.centimes > 0 && bilan.res.centimes != null ? Math.round((bilan.res.centimes / bilan.rec.centimes) * 1000) / 10 : null;
  const plantages30 = Array.isArray(champ(src.t, 'plantages')) ? champ(src.t, 'plantages').reduce((s, j) => s + (j.n || 0), 0) : null;
  const emailsErreurs = Array.isArray(emails) ? emails.reduce((s, e) => s + (e.erreurs || 0), 0) : null;
  const emailsRecus = Array.isArray(emails) ? emails.reduce((s, e) => s + (e.recus || 0), 0) : null;
  const versions = ext && Array.isArray(ext.versions) ? ext.versions.filter((v) => v.version !== 'aucune') : null;

  const avantYm = avant ? avant.ym : null;
  const eMrr = f ? texteEcart(f.comparaison.mrr, avantYm, { euro: true }) : null;
  return (
    <div data-adst-onglet-contenu="vue">
      {/* 1. LE REVENU */}
      <GrandChiffre libelle={tr('adst.vue.mrr')} valeur={f === undefined ? undefined : rv && rv.mrrCentimes != null ? euroBorne(rv.mrrCentimes) : null}
        sous={rv && rv.arrCentimes != null ? tr('adst.vue.arr', { v: euros(rv.arrCentimes) }) : ''} ecart={eMrr}
        attrs={{ 'data-adst-heros': rv && rv.mrrCentimes != null ? rv.mrrCentimes : '', 'data-adst-vue': 'mrr', 'data-borne': rv && rv.borne ? rv.borne : '' }}/>
      {f === null ? <PasSu raison={raisonDe(src.s, 'fondateur')}/> : null}
      {borne ? <p className="n-adst-note" data-adst-borne={rv.borne}>{borne}</p> : null}
      {f && f.modeTest ? <p className="n-adst-note" data-adst-mode-test="">{tr('adst.vue.modeTest')}</p> : null}
      <DuoCases attrs={{ 'data-adst-vue': 'kpi' }} cases={[
        { cle: 'payants', libelle: tr('adst.vue.payants'), valeur: f === undefined ? undefined : rv ? nb(rv.payants) : null, sous: f ? ecartCourt(texteEcart(f.comparaison.payants, avantYm)) : '', attrs: { 'data-adst-case': 'payants', 'data-n': rv ? rv.payants : '' } },
        { cle: 'arpu', libelle: tr('adst.vue.arpu'), valeur: f === undefined ? undefined : rv && rv.arpuCentimes != null ? euros(rv.arpuCentimes) : null, sous: tr('adst.vue.parMois'), attrs: { 'data-adst-case': 'arpu', 'data-n': rv && rv.arpuCentimes != null ? rv.arpuCentimes : '' } },
        { cle: 'nouveaux', libelle: tr('adst.vue.nouveaux'), valeur: f === undefined ? undefined : ce ? nb(ce.nouveaux) : null, sous: f ? ecartCourt(texteEcart(f.comparaison.nouveaux, avantYm)) : '', attrs: { 'data-adst-case': 'nouveaux', 'data-n': ce ? ce.nouveaux : '' } },
        { cle: 'churn', libelle: tr('adst.vue.churn'), valeur: f === undefined ? undefined : ce && ce.churn != null ? pct(ce.churn) : null, sous: f ? ecartCourt(texteEcart(f.comparaison.churn, avantYm, { enPoints: true, inverse: true })) || tr('adst.vue.departs', { n: nb(ce ? ce.departs : 0) }) : '', attrs: { 'data-adst-case': 'churn', 'data-n': ce && ce.churn != null ? ce.churn : '' } },
        { cle: 'inscrits', libelle: tr('adst.vue.inscritsMois'), valeur: src.t === undefined ? undefined : insCe != null ? nb(insCe) : null, sous: ecartCourt(texteEcart(comparer(insCe, insAvant), avantYm)), attrs: { 'data-adst-case': 'inscrits-mois', 'data-n': insCe == null ? '' : insCe } },
        { cle: 'marge', libelle: tr('adst.vue.marge'), valeur: bilan === undefined ? undefined : bilan && bilan.res.centimes != null ? euros(bilan.res.centimes) : null, sous: marge != null ? tr('adst.vue.margePct', { p: pct(marge) }) : '', attrs: { 'data-adst-case': 'marge', 'data-n': bilan && bilan.res.centimes != null ? bilan.res.centimes : '' } },
      ]}/>

      {/* 2. LA COURBE SUR 12 MOIS */}
      {h ? <Batons attrs={{ 'data-adst-vue': 'courbe-mrr', 'data-points': h.length }} titre={tr('adst.vue.courbeMrr')} etiquette={(x) => moisCourt(x.cle)}
        serie={h.map((m) => ({ cle: m.ym, n: Math.round(m.mrrCentimes / 100) }))}/> : null}
      {h ? <p className="n-adst-note">{tr('adst.vue.refaite')}</p> : null}

      {/* 3. PAR OFFRE, PAR PÉRIODE, REMISES */}
      <Lab>{tr('adst.vue.parOffre')}</Lab>
      {rv ? <Barres attrs={{ 'data-adst-liste': 'offres' }} vide={tr('adst.vue.aucunPayant')} lignes={rv.parOffre.map((o) => ({ cle: o.offre, libelle: tr('adst.vue.offre.' + o.offre) + ' · ' + nb(o.n), n: o.mrr, valeur: euros(o.mrr) }))}/> : f === null ? <PasSu raison={raisonDe(src.s, 'fondateur')}/> : null}
      {rv && rv.parPeriode.length ? <Barres attrs={{ 'data-adst-liste': 'periodes' }} lignes={rv.parPeriode.map((p) => ({ cle: p.periode, libelle: tr('adst.vue.periode.' + p.periode) + ' · ' + nb(p.n), n: p.mrr, valeur: euros(p.mrr) }))}/> : null}
      {rv ? (
        <ListeChiffres attrs={{ 'data-adst-liste': 'remises' }} lignes={[
          ...rv.remises.map((r) => ({ cle: r.cle, libelle: (r.pct != null ? '−' + nombre(r.pct) + ' %' : '−' + euros(r.offCentimes)) + (r.nom ? ' · ' + r.nom : '') + ' · ' + tr('adst.vue.abonnes', { n: nb(r.n) }), valeur: '−' + euros(r.perteMois), attrs: { 'data-adst-remise': r.cle, 'data-n': r.n } })),
          { cle: 'total', libelle: tr('adst.vue.remisesTotal'), valeur: rv.remiseMoisCentimes ? '−' + euros(rv.remiseMoisCentimes) : euros(0), attrs: { 'data-adst-remise': 'total', 'data-n': rv.remiseMoisCentimes } },
        ]}/>
      ) : null}

      {/* 4. MOIS PAR MOIS (6 derniers) */}
      <Lab>{tr('adst.vue.moisParMois')}</Lab>
      {h ? (
        <div className="n-adst-sim n-adst-mpm" role="table" aria-label={tr('adst.vue.moisParMois')} data-adst-vue="mois">
          <div role="row" className="n-adst-sim-tete"><span role="columnheader">{tr('adst.vue.c.mois')}</span><span role="columnheader">{tr('adst.vue.c.nouveaux')}</span><span role="columnheader">{tr('adst.vue.c.departs')}</span><span role="columnheader">{tr('adst.vue.c.churn')}</span><span role="columnheader">{tr('adst.vue.c.mrr')}</span></div>
          {h.slice(-6).reverse().map((m) => (
            <div role="row" key={m.ym} data-adst-mois-ligne={m.ym} data-churn={m.churn == null ? '' : m.churn}>
              <b role="cell">{moisCourt(m.ym)}</b><span role="cell">{nb(m.nouveaux)}</span><span role="cell">{nb(m.departs)}</span><span role="cell">{m.churn == null ? '—' : pct(m.churn)}</span><span role="cell">{euros(m.mrrCentimes)}</span>
            </div>
          ))}
        </div>
      ) : f === null ? <PasSu raison={raisonDe(src.s, 'fondateur')}/> : null}

      {/* 5. L'ENTONNOIR */}
      <Lab>{tr('adst.vue.entonnoir')}</Lab>
      <ol className="n-adst-entonnoir" data-adst-vue="entonnoir">
        {ent.etapes.map((e) => (
          <li key={e.cle} className="n-adst-etape" data-adst-etape={e.cle} data-n={e.n == null ? '' : e.n}>
            <span className="n-adst-etape-l">{tr('adst.vue.f.' + e.cle)}</span>
            <span className="n-adst-etape-t" aria-hidden="true"><i style={{ width: (e.n == null || !ent.etapes[0].n ? 0 : Math.max(e.n > 0 ? 2 : 0, Math.min(100, (e.n / ent.etapes[0].n) * 100))) + '%' }}/></span>
            <b className="n-adst-etape-v">{e.n == null ? '—' : nb(e.n)}</b>
            <small className="n-adst-etape-s">{e.taux == null ? '\u00a0' : tr('adst.f.passent', { p: pct(e.taux) })}</small>
          </li>
        ))}
      </ol>
      <p className="n-adst-note" data-adst-essai-payant={ent.essaiPayant == null ? '' : ent.essaiPayant}>{tr('adst.vue.essaiPayant', { p: ent.essaiPayant == null ? '—' : pct(ent.essaiPayant) })}</p>

      {/* 6. LA FIDÉLITÉ */}
      <Lab>{tr('adst.vue.fidelite')}</Lab>
      <DuoCases attrs={{ 'data-adst-vue': 'fidelite' }} cases={[
        { cle: 'duree', libelle: tr('adst.vue.dureeEstimee'), valeur: f === undefined ? undefined : f && f.duree.estimeeMois != null ? tr('adst.vue.moisN', { n: nombre(f.duree.estimeeMois, { maximumFractionDigits: 1 }) }) : null, sous: f && f.duree.churnMoyen != null ? tr('adst.vue.churnMoyen', { p: pct(f.duree.churnMoyen) }) : '', attrs: { 'data-adst-case': 'duree-estimee' } },
        { cle: 'mesuree', libelle: tr('adst.vue.dureeMesuree'), valeur: f === undefined ? undefined : f && f.duree.mesureeMois != null ? tr('adst.vue.moisN', { n: nombre(f.duree.mesureeMois, { maximumFractionDigits: 1 }) }) : null, sous: f ? tr('adst.vue.surDeparts', { n: nb(f.duree.departsMesures) }) : '', attrs: { 'data-adst-case': 'duree-mesuree' } },
        { cle: 'ltv', libelle: tr('adst.vue.valeurClient'), valeur: f === undefined ? undefined : f && f.duree.valeurClientCentimes != null ? euros(f.duree.valeurClientCentimes) : null, sous: tr('adst.vue.estime'), attrs: { 'data-adst-case': 'valeur-client', 'data-n': f && f.duree.valeurClientCentimes != null ? f.duree.valeurClientCentimes : '' } },
        { cle: 'essais', libelle: tr('adst.vue.essaisEnCours'), valeur: f === undefined ? undefined : f ? nb(f.essais.enCours) : ess ? nb(ess.enCours) : null, sous: '', attrs: { 'data-adst-case': 'essais-en-cours' } },
      ]}/>
      <Lab>{tr('adst.vue.cohortes')}</Lab>
      {f && f.cohortes ? (
        <div className="n-adst-sim n-adst-coh" role="table" aria-label={tr('adst.vue.cohortes')} data-adst-vue="cohortes">
          <div role="row" className="n-adst-sim-tete"><span role="columnheader">{tr('adst.vue.c.inscription')}</span><span role="columnheader">{tr('adst.vue.c.inscrits')}</span><span role="columnheader">{tr('adst.vue.c.payants')}</span><span role="columnheader">{tr('adst.vue.c.gardes')}</span></div>
          {f.cohortes.slice().reverse().map((c) => (
            <div role="row" key={c.ym} data-adst-cohorte={c.ym} data-taux={c.tauxPayant == null ? '' : c.tauxPayant}>
              <b role="cell">{moisCourt(c.ym)}</b><span role="cell">{nb(c.inscrits)}</span><span role="cell">{c.tauxPayant == null ? '—' : pct(c.tauxPayant)}</span><span role="cell">{c.tauxGarde == null ? '—' : pct(c.tauxGarde)}</span>
            </div>
          ))}
        </div>
      ) : f === undefined ? null : <PasSu raison={f ? raisonDe(src.s, 'fondateurCohortes') : raisonDe(src.s, 'fondateur')}/>}

      {/* 7. L'USAGE */}
      <Lab>{tr('adst.vue.usage')}</Lab>
      <DuoCases attrs={{ 'data-adst-vue': 'usage' }} cases={[
        { cle: 'dau', libelle: tr('adst.vue.dau'), valeur: src.t === undefined ? undefined : dau != null ? nb(dau) : null, attrs: { 'data-adst-case': 'dau' } },
        { cle: 'wau', libelle: tr('adst.vue.wau'), valeur: act === undefined ? undefined : act ? nb(act.j7) : null, attrs: { 'data-adst-case': 'wau' } },
        { cle: 'mau', libelle: tr('adst.vue.mau'), valeur: act === undefined ? undefined : act ? nb(act.j30) : null, sous: act && ins && ins.total ? tr('adst.vue.surInscrits', { p: pct(Math.round((act.j30 / ins.total) * 1000) / 10) }) : '', attrs: { 'data-adst-case': 'mau' } },
      ]}/>
      {Array.isArray(vendeurs) ? <Barres attrs={{ 'data-adst-liste': 'plateformes' }} lignes={sites.map((s) => ({ cle: s.cle, libelle: tr('adst.vue.site.' + s.cle), n: s.n || 0, valeur: s.n == null ? '—' : nb(s.n) }))}/> : src.t === undefined ? null : <PasSu raison={raisonDe(src.t, 'comptes')}/>}

      {/* 8. LES COÛTS ET LA MARGE */}
      <Lab>{tr('adst.vue.couts')}</Lab>
      {bilan ? (
        <ListeChiffres attrs={{ 'data-adst-vue': 'couts' }} lignes={[
          { cle: 'rec', libelle: tr('adst.vue.recettes', { mois: moisLong(bilan.b.mois) }), valeur: bilan.rec.centimes == null ? '—' : euros(bilan.rec.centimes), attrs: { 'data-adst-ligne': 'recettes' } },
          { cle: 'cou', libelle: tr('adst.vue.coutsConnus'), valeur: bilan.cou.centimes == null ? '—' : '−' + euros(bilan.cou.centimes), attrs: { 'data-adst-ligne': 'couts' } },
          { cle: 'res', libelle: tr('adst.vue.resultat'), valeur: bilan.res.centimes == null ? '—' : euros(bilan.res.centimes), attrs: { 'data-adst-ligne': 'resultat' } },
        ]}/>
      ) : bilan === null ? <PasSu raison={raisonDe(src.s, 'bilan')}/> : null}
      {bilan ? <p className="n-adst-note">{tr('adst.vue.coutsNote')}</p> : null}

      {/* 9. LA SANTÉ */}
      <Lab>{tr('adst.vue.sante')}</Lab>
      <ListeChiffres attrs={{ 'data-adst-vue': 'sante' }} lignes={[
        { cle: 'inc', libelle: tr('adst.vue.incidents'), valeur: inc === undefined ? '\u00a0' : inc ? nb(inc.ouverts.length) : '—', attrs: { 'data-adst-sante': 'incidents' } },
        { cle: 'pl', libelle: tr('adst.vue.plantages'), valeur: src.t === undefined ? '\u00a0' : plantages30 != null ? nb(plantages30) : plp ? nb(plp.n) : '—', attrs: { 'data-adst-sante': 'plantages' } },
        { cle: 'em', libelle: tr('adst.vue.emailsErreurs'), valeur: src.t === undefined ? '\u00a0' : emailsErreurs != null ? tr('adst.vue.surRecus', { n: nb(emailsErreurs), r: nb(emailsRecus) }) : '—', attrs: { 'data-adst-sante': 'emails' } },
      ]}/>
      {versions ? <Barres attrs={{ 'data-adst-liste': 'versions' }} vide={tr('adst.vue.aucuneExtension')} lignes={versions.slice(0, 6).map((v) => ({ cle: v.version, libelle: v.version === 'inconnue' ? tr('adst.vue.versionInconnue') : v.version, n: v.comptes }))}/> : null}

      {/* 10. PARTENAIRES : RENTABILITÉ — un autre lot, un composant à part : sa place est ici. */}
      <div data-adst-place="partenaires">
        {Partenaires ? <React.Suspense fallback={null}><Partenaires src={src}/></React.Suspense> : null}
      </div>
    </div>
  );
}
