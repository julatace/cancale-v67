// ── Onglet « Vue d'ensemble » (22 déc., Julien : « améliore les statistiques de l'admin… améliore tout ») ─────────────────
// Piloter VRM d'un coup d'œil, des chiffres LUS seulement : revenus (MRR, ARR, par offre, mensuel / annuel, remises), la
// comparaison au mois d'avant, la courbe sur 12 mois, l'entonnoir, la fidélité (churn, cohortes, durée de vie, valeur
// d'un client), l'usage, les coûts et la marge, la santé. Calculs : src/admin/fondateurRegles.js (serveur, `quoi=stats`
// bloc `fondateur`) ; le reste vient des routes déjà lues (p = pilotage, t = technique, s = stats). « — » quand ce n'est
// pas su, jamais 0. Une place pour « Partenaires : rentabilité » (un autre lot, composant à part, monté s'il existe).
import React from 'react';
import { lazySur } from '../../chargementSur.js';
import { tr, nombre, date as dateLoc } from '../../i18n/index.js';
import { Mur, Cadre, Chiffres, Serie, BarresH, Lignes, Table } from '../cadres.jsx';
import { PasSu, nb, pct, euros } from './commun.jsx';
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
  return { texte: signe + v, suite: tr('adst.vue.vs', { mois: avantYm ? moisCourt(avantYm) : '' }), bon: inverse ? c.delta < 0 : c.delta > 0 };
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
  const jourCle = (x) => dateLoc(x.cle + 'T12:00:00Z', { day: 'numeric', month: 'short' });
  const insJours = ins && Array.isArray(ins.courbe) ? ins.courbe.slice(-30).map((x, k, L) => ({ cle: x.jour, n: k === 0 ? 0 : Math.max(0, x.n - L[k - 1].n) })) : null;
  const passu = (r) => <PasSu raison={r}/>;
  return (
    <div data-adst-onglet-contenu="vue">
      <Mur>
        {/* 1. L'ESSENTIEL */}
        <Chiffres attrs={{ 'data-adst-vue': 'kpi' }} cases={[
          { cle: 'mrr', fort: true, libelle: tr('adst.vue.mrr'), valeur: f === undefined ? undefined : rv && rv.mrrCentimes != null ? euroBorne(rv.mrrCentimes) : null, sous: ecartCourt(eMrr),
            attrs: { 'data-adst-heros': rv && rv.mrrCentimes != null ? rv.mrrCentimes : '', 'data-adst-vue': 'mrr', 'data-borne': rv && rv.borne ? rv.borne : '' } },
          { cle: 'payants', libelle: tr('adst.vue.payants'), valeur: f === undefined ? undefined : rv ? nb(rv.payants) : null, sous: f ? ecartCourt(texteEcart(f.comparaison.payants, avantYm)) : '', attrs: { 'data-adst-case': 'payants', 'data-n': rv ? rv.payants : '' } },
          { cle: 'essais', libelle: tr('ad.v.essais'), valeur: f === undefined && ess === undefined ? undefined : f ? nb(f.essais.enCours) : ess ? nb(ess.enCours) : null, sous: ent.essaiPayant == null ? '' : tr('ad.v.payants', { p: pct(ent.essaiPayant) }), attrs: { 'data-adst-case': 'essais-en-cours', 'data-adst-essai-payant': ent.essaiPayant == null ? '' : ent.essaiPayant } },
          { cle: 'inscrits', libelle: tr('adst.vue.inscritsMois'), valeur: src.t === undefined ? undefined : insCe != null ? nb(insCe) : null, sous: ecartCourt(texteEcart(comparer(insCe, insAvant), avantYm)), attrs: { 'data-adst-case': 'inscrits-mois', 'data-n': insCe == null ? '' : insCe } },
          { cle: 'churn', libelle: tr('ad.v.departs'), valeur: f === undefined ? undefined : ce && ce.churn != null ? pct(ce.churn) : null, sous: f ? ecartCourt(texteEcart(f.comparaison.churn, avantYm, { enPoints: true, inverse: true })) || tr('adst.vue.departs', { n: nb(ce ? ce.departs : 0) }) : '', attrs: { 'data-adst-case': 'churn', 'data-n': ce && ce.churn != null ? ce.churn : '' } },
          { cle: 'marge', libelle: tr('adst.vue.marge'), valeur: bilan === undefined ? undefined : bilan && bilan.res.centimes != null ? euros(bilan.res.centimes) : null, sous: marge != null ? tr('adst.vue.margePct', { p: pct(marge) }) : '', attrs: { 'data-adst-case': 'marge', 'data-n': bilan && bilan.res.centimes != null ? bilan.res.centimes : '' } },
        ]}/>

        {/* 2. LE REVENU SUR DOUZE MOIS, ET D'OÙ IL VIENT */}
        <Cadre taille={2} titre={tr('ad.v.revenu')} valeur={rv && rv.arrCentimes != null ? euros(rv.arrCentimes) : f === undefined ? '' : null} couv={rv && rv.arrCentimes != null ? tr('ad.parAn') : ''}
          aide={[tr('adst.vue.refaite'), borne, f && f.modeTest ? tr('adst.vue.modeTest') : '']} attrs={{ 'data-adst-borne': rv && rv.borne ? rv.borne : '' }}>
          {h ? <Serie forme="aire" h={220} attrs={{ 'data-adst-vue': 'courbe-mrr', 'data-points': h.length }} titre={tr('adst.vue.courbeMrr')} etiquette={(x) => moisCourt(x.cle)} format={(v) => euros(v * 100)} serie={h.map((m) => ({ cle: m.ym, n: Math.round(m.mrrCentimes / 100) }))}/>
            : f === null ? passu(raisonDe(src.s, 'fondateur')) : null}
        </Cadre>
        <Cadre taille="petit" titre={tr('adst.vue.parOffre')}>
          {rv ? <BarresH attrs={{ 'data-adst-liste': 'offres' }} vide={tr('adst.vue.aucunPayant')} lignes={rv.parOffre.map((o) => ({ cle: o.offre, libelle: tr('adst.vue.offre.' + o.offre) + ' · ' + nb(o.n), n: o.mrr, valeur: euros(o.mrr) }))}/> : f === null ? passu(raisonDe(src.s, 'fondateur')) : null}
          {rv && rv.parPeriode.length ? <Lignes attrs={{ 'data-adst-liste': 'periodes' }} lignes={rv.parPeriode.map((p) => ({ cle: p.periode, libelle: tr('adst.vue.periode.' + p.periode) + ' · ' + nb(p.n), valeur: euros(p.mrr), attrs: { 'data-adst-barre': p.periode, 'data-n': p.mrr } }))}/> : null}
          {rv ? <Lignes attrs={{ 'data-adst-liste': 'remises' }} lignes={[
            { cle: 'arpu', libelle: tr('ad.v.parAbonne'), valeur: rv.arpuCentimes != null ? euros(rv.arpuCentimes) : null, attrs: { 'data-adst-case': 'arpu', 'data-n': rv.arpuCentimes != null ? rv.arpuCentimes : '' } },
            ...rv.remises.map((r) => ({ cle: r.cle, libelle: (r.pct != null ? '−' + nombre(r.pct) + ' %' : '−' + euros(r.offCentimes)) + (r.nom ? ' · ' + r.nom : '') + ' · ' + nb(r.n), valeur: '−' + euros(r.perteMois), attrs: { 'data-adst-remise': r.cle, 'data-n': r.n } })),
            ...(rv.remises.length > 1 ? [{ cle: 'total', total: true, libelle: tr('ad.v.remises'), valeur: '−' + euros(rv.remiseMoisCentimes) }] : []),
          ]}/> : null}
        </Cadre>

        {/* 3. LES OUVERTURES DE COMPTE ET LE CHEMIN JUSQU'AU PAIEMENT */}
        <Cadre titre={tr('ad.v.inscriptions')} valeur={ins === undefined ? '' : ins ? nb(ins.total) : null} couv={ins ? tr('ad.v.dont30', { n: nb(ins.nouveaux30) }) : ''}>
          {insJours ? <Serie serie={insJours} titre={tr('adst.u.inscriptions30')} etiquette={jourCle}/> : null}
        </Cadre>
        <Cadre titre={tr('adst.vue.entonnoir')} aide={tr('ad.v.entonnoirAide')}>
          <BarresH attrs={{ 'data-adst-vue': 'entonnoir' }} max={ent.etapes[0].n || null} lignes={ent.etapes.map((e) => ({ cle: e.cle, libelle: tr('adst.vue.f.' + e.cle), n: e.n || 0, valeur: (e.n == null ? '—' : nb(e.n)) + (e.taux == null || e.taux > 100 ? '' : ' · ' + pct(e.taux)), attrs: { 'data-adst-etape': e.cle, 'data-n': e.n == null ? '' : e.n } }))}/>
        </Cadre>

        {/* 4. L'USAGE */}
        <Cadre taille="petit" titre={tr('ad.v.actifs')} valeur={act === undefined ? '' : act ? nb(act.j30) : null} couv={act && ins && ins.total ? tr('adst.vue.surInscrits', { p: pct(Math.round((act.j30 / ins.total) * 1000) / 10) }) : ''} attrs={{ 'data-adst-vue': 'usage', 'data-adst-case': 'mau' }}>
          <Lignes lignes={[
            { cle: 'dau', libelle: tr('ad.v.jour'), valeur: dau != null ? nb(dau) : null, attrs: { 'data-adst-case': 'dau' } },
            { cle: 'wau', libelle: tr('ad.v.semaine'), valeur: act ? nb(act.j7) : null, attrs: { 'data-adst-case': 'wau' } },
            { cle: 'nv', libelle: tr('adst.u.nouveaux7'), valeur: ins ? nb(ins.j7) : null },
          ]}/>
          {Array.isArray(activite) && activite.length > 1 ? <Serie h={120} serie={activite.slice(-30).map((x) => ({ cle: x.jour, n: x.vendeurs }))} titre={tr('ad.v.actifs')} etiquette={jourCle}/> : null}
        </Cadre>
        <Cadre taille="petit" titre={tr('ad.v.plateformes')} valeur={src.t === undefined ? '' : extInstallee == null ? null : nb(extInstallee)} couv={tr('ad.v.extensions')}>
          {Array.isArray(vendeurs) ? <BarresH attrs={{ 'data-adst-liste': 'plateformes' }} lignes={sites.map((s) => ({ cle: s.cle, libelle: tr('adst.vue.site.' + s.cle), n: s.n || 0, valeur: s.n == null ? '—' : nb(s.n) }))}/> : src.t === undefined ? null : passu(raisonDe(src.t, 'comptes'))}
        </Cadre>

        <Cadre titre={tr('ad.v.versions')} taille="petit">
          {versions ? <BarresH limite={4} attrs={{ 'data-adst-liste': 'versions' }} vide={tr('adst.vue.aucuneExtension')} lignes={versions.slice(0, 6).map((v) => ({ cle: v.version, libelle: v.version === 'inconnue' ? tr('adst.vue.versionInconnue') : v.version, n: v.comptes }))}/> : src.t === undefined ? null : passu(raisonDe(src.t, 'comptes'))}
        </Cadre>

        {/* 5. LA FIDÉLITÉ */}
        <Cadre titre={tr('adst.vue.moisParMois')} taille={2}>
          {h ? <Table libelle={tr('adst.vue.moisParMois')} attrs={{ 'data-adst-vue': 'mois' }} tetes={['c.mois', 'c.nouveaux', 'c.departs', 'c.churn', 'c.mrr'].map((k) => tr('adst.vue.' + k))}
            lignes={h.slice(-6).reverse().map((m) => ({ cle: m.ym, attrs: { 'data-adst-mois-ligne': m.ym, 'data-churn': m.churn == null ? '' : m.churn }, c: [moisCourt(m.ym), nb(m.nouveaux), nb(m.departs), m.churn == null ? '—' : pct(m.churn), euros(m.mrrCentimes)] }))}/> : f === null ? passu(raisonDe(src.s, 'fondateur')) : null}
        </Cadre>
        <Cadre titre={tr('adst.vue.fidelite')} taille="petit" aide={f && f.duree.churnMoyen != null ? tr('adst.vue.churnMoyen', { p: pct(f.duree.churnMoyen) }) : null}>
          <Lignes attrs={{ 'data-adst-vue': 'fidelite' }} lignes={[
            { cle: 'duree', libelle: tr('ad.v.dureeEstimee'), valeur: f && f.duree.estimeeMois != null ? tr('adst.vue.moisN', { n: nombre(f.duree.estimeeMois, { maximumFractionDigits: 1 }) }) : null, attrs: { 'data-adst-case': 'duree-estimee' } },
            { cle: 'mesuree', libelle: tr('ad.v.dureeMesuree') + (f ? ' · ' + nb(f.duree.departsMesures) : ''), valeur: f && f.duree.mesureeMois != null ? tr('adst.vue.moisN', { n: nombre(f.duree.mesureeMois, { maximumFractionDigits: 1 }) }) : null, attrs: { 'data-adst-case': 'duree-mesuree' } },
            { cle: 'ltv', libelle: tr('adst.vue.valeurClient'), valeur: f && f.duree.valeurClientCentimes != null ? '≈ ' + euros(f.duree.valeurClientCentimes) : null, attrs: { 'data-adst-case': 'valeur-client', 'data-n': f && f.duree.valeurClientCentimes != null ? f.duree.valeurClientCentimes : '' } },
            { cle: 'departs', libelle: tr('adst.vue.c.departs'), valeur: ce ? nb(ce.departs) : null },
            { cle: 'nouveaux', libelle: tr('adst.vue.nouveaux'), valeur: ce ? nb(ce.nouveaux) : null, attrs: { 'data-adst-case': 'nouveaux', 'data-n': ce ? ce.nouveaux : '' } },
          ]}/>
        </Cadre>
        <Cadre titre={tr('adst.vue.cohortes')} taille={2}>
          {f && f.cohortes ? <Table libelle={tr('adst.vue.cohortes')} attrs={{ 'data-adst-vue': 'cohortes' }} tetes={['c.inscription', 'c.inscrits', 'c.payants', 'c.gardes'].map((k) => tr('adst.vue.' + k))}
            lignes={f.cohortes.slice().reverse().map((c) => ({ cle: c.ym, attrs: { 'data-adst-cohorte': c.ym, 'data-taux': c.tauxPayant == null ? '' : c.tauxPayant }, c: [moisCourt(c.ym), nb(c.inscrits), c.tauxPayant == null ? '—' : pct(c.tauxPayant), c.tauxGarde == null ? '—' : pct(c.tauxGarde)] }))}/>
            : f === undefined ? null : passu(f ? raisonDe(src.s, 'fondateurCohortes') : raisonDe(src.s, 'fondateur'))}
        </Cadre>

        {/* 6. LES COÛTS ET LA SANTÉ, l'un sous l'autre à côté des cohortes */}
        <div className="ad-pile">
        <Cadre titre={tr('adst.vue.couts')} taille="petit" aide={bilan ? tr('adst.vue.coutsNote') : null}>
          {bilan ? <Lignes attrs={{ 'data-adst-vue': 'couts' }} lignes={[
            { cle: 'rec', libelle: tr('ad.v.recettes'), valeur: bilan.rec.centimes == null ? '—' : euros(bilan.rec.centimes), attrs: { 'data-adst-ligne': 'recettes', title: moisLong(bilan.b.mois) } },
            { cle: 'cou', libelle: tr('adst.vue.coutsConnus'), valeur: bilan.cou.centimes == null ? '—' : '−' + euros(bilan.cou.centimes), attrs: { 'data-adst-ligne': 'couts' } },
            { cle: 'res', total: true, libelle: tr('adst.vue.resultat'), valeur: bilan.res.centimes == null ? '—' : euros(bilan.res.centimes), attrs: { 'data-adst-ligne': 'resultat' } },
          ]}/> : bilan === null ? passu(raisonDe(src.s, 'bilan')) : null}
        </Cadre>
        <Cadre titre={tr('adst.vue.sante')} taille="petit">
          <Lignes attrs={{ 'data-adst-vue': 'sante' }} lignes={[
            { cle: 'inc', libelle: tr('adst.vue.incidents'), valeur: inc ? nb(inc.ouverts.length) : '—', attrs: { 'data-adst-sante': 'incidents' } },
            { cle: 'pl', libelle: tr('adst.vue.plantages'), valeur: plantages30 != null ? nb(plantages30) : plp ? nb(plp.n) : '—', attrs: { 'data-adst-sante': 'plantages' } },
            { cle: 'em', libelle: tr('ad.v.emails'), valeur: emailsErreurs != null ? nb(emailsErreurs) + ' / ' + nb(emailsRecus) : '—', attrs: { 'data-adst-sante': 'emails' } },
          ]}/>
        </Cadre>
        </div>
      </Mur>

      {/* 7. PARTENAIRES : RENTABILITÉ — un autre lot, un composant à part : sa place est ici. */}
      <div data-adst-place="partenaires">
        {Partenaires ? <React.Suspense fallback={null}><Partenaires src={src}/></React.Suspense> : null}
      </div>
    </div>
  );
}
