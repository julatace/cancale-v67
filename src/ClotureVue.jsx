// ══════════════════════════════════════════════════════════════════════════════
//  « CLÔTURER L'ANNÉE » — LA VUE SIMPLE (1er déc., lot cloture-simple)
//  Julien : « Imagine un débutant : ce n'est pas du tout visuel, c'est atroce. »
//  La FORME seulement, sur `K` = `clotureAnnee(…)` (src/clotureAnnee.js, qui RANGE les
//  règles des propriétaires) : aucun chiffre recalculé, aucune somme, aucune écriture.
//   · en haut, UN compte juste : l'anneau et « N étapes sur K.sur faites » — K.sur compte
//     les étapes VÉRIFIABLES (ni « sans objet », ni l'export, que VRM ne peut pas cocher) ;
//     ce sont EXACTEMENT les étapes rendues avec `data-cloture-comptee`
//     (scripts/audit-cloture-simple.cjs) ; l'export vit à part, sous « Pour finir » ;
//   · quatre groupes dans l'ordre d'un débutant : ce que VRM lit, ce que TU fais, tes
//     résultats, l'export ;
//   · chaque étape : une icône, un titre court, UN chiffre, une étiquette d'état (vert =
//     fait, gris = attente ou pas su, « à faire » = gras + accent ; jamais orange ni rouge),
//     un bouton verbe ; tout le détail sous « Pourquoi ? », replié ;
//   · le CA : douze barres datées au VERSEMENT, « au moins » et la couverture nommée À CÔTÉ
//     du chiffre (§5) ; un mois pas lu reste « — », jamais une barre à 0.
// ══════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, date as dateLangue } from './i18n/index.js';
import { montant as fmtMontant } from './format.js';
import { NOTICE_LUE } from './clotureAnnee.js';
import { ligneDatesVersement } from './versementRaisons.js';
import { Pourquoi } from './natif/Actions.jsx';

const eur = (v) => fmtMontant(v);
export const GROUPES_CLOTURE = [
  ['vrm', 'clo.groupeVrm', ['adater']],
  ['toi', 'clo.groupeToi', ['prix', 'inventaire']],
  ['resultats', 'clo.groupeResultats', ['ca', 'urssaf', 'revenus', 'seuils']],
  ['fin', 'clo.groupeFin', ['export']],
];
const ICONES = { adater: 'clock', prix: 'tag', inventaire: 'box', ca: 'chart', urssaf: 'receipt', revenus: 'doc', seuils: 'balance', export: 'save' };
const NOMS = { adater: 'clo.nAdater', prix: 'clo.nPrix', inventaire: 'clo.nInventaire', ca: 'clo.nCa', urssaf: 'clo.nUrssaf', revenus: 'clo.nRevenus', seuils: 'clo.nSeuils', export: 'clo.nExport' };
const VERBES = { prix: 'clo.vSaisir', inventaire: 'clo.vVoir', ca: 'clo.vVoir', urssaf: 'clo.vDeclarer', revenus: 'clo.vVoir', seuils: 'clo.vVoir', export: 'clo.vExporter' };
const RAISONS = {
  publication: 'clo.rPublication', ancien: 'clo.rAncien', statut: 'clo.rStatut', 'statut-societe': 'clo.rSociete', 'statut-marge': 'clo.rMarge',
  partiel: 'clo.rPartiel', 'seuils-annee': 'clo.rSeuilsAnnee', 'inventaire-publication': 'clo.rInvPublication', 'seuils-partiel': 'clo.rSeuilsPartiel',
};
const ETAT_SEUIL = { ok: 'clo.eOk', proche: 'clo.eProche', base_depasse: 'clo.eDepasse', majore_depasse: 'clo.eMajore', due_depuis_janvier: 'clo.eTvaJanvier', depasse: 'clo.eDepasse', sortie: 'clo.eSortie' };
const VERDICT = { atteint: 'clo.eAtteint', atteintSi: 'clo.eAtteintSi', sous: 'clo.eOk' };
const raison = (r) => tr(RAISONS[r] || 'clo.rPasSu');

// Compte = une étape VÉRIFIABLE (la même définition que `K.sur`, src/clotureAnnee.js).
export const estComptee = (e) => !!e && e.etat !== 'na' && e.etat !== 'geste';

// L'étiquette d'état : [ton, clé]. Ton : fait (vert) · afaire (gras + accent) · attente (gris) · passu (gris).
export function etiquette(e) {
  if (!e || e.etat === 'geste' || e.etat === 'na') return null;
  if (e.etat === 'ok') return ['fait', 'clo.etFait'];
  if (e.etat === 'encours') return ['attente', 'clo.etLecture'];
  if (e.etat === 'passu') return ['passu', 'clo.etPasSu'];
  if (e.cle === 'adater') return ['attente', 'clo.etVrmLit'];
  if (e.etat === 'attente') return ['afaire', 'clo.etLe31'];
  if (e.cle === 'seuils') return ['afaire', 'clo.etARegarder'];
  if (e.cle === 'ca' || (e.cle === 'revenus' && e.raison !== 'liberatoire')) return ['afaire', 'clo.etAVerifier'];
  return ['afaire', 'clo.etAFaire'];
}

const paires = (n) => tr('clo.paires', { n: Number(n) || 0 });
const valInventaire = (e) => (e.v && e.v.centimes != null
  ? tr(e.v.nSans > 0 || e.partiel ? 'clo.invValMin' : 'clo.invVal', { montant: eur(e.v.centimes / 100), nombre: paires(e.v.n) }) : '');

// Le contenu d'une étape : { chiffre, sous, couv (la couverture, VISIBLE), pourquoi (replié) }.
export function contenu(e, K) {
  const annee = String(K.annee);
  const vide = { chiffre: null, sous: '', couv: [], pourquoi: [] };
  if (e.etat === 'encours') return { ...vide, chiffre: '…' };
  if (e.etat === 'passu' && e.cle !== 'inventaire' && e.cle !== 'seuils') return { ...vide, chiffre: '—', sous: raison(e.raison) };
  switch (e.cle) {
    case 'adater': {
      if (!(e.n > 0)) return { ...vide, chiffre: '0', sous: tr('clo.adaterToutes') };
      const pq = [];
      const ca = (K.etapes || []).find((x) => x.cle === 'ca');
      const sur = ca && ca.aDaterSur && ca.aDaterSur.n > 0 ? ca.aDaterSur.n : 0;
      if (sur > 0 && sur <= e.n) {
        pq.push(tr('clo.adaterDont', { n: sur, annee }));
        if (e.n - sur > 0) pq.push(tr('clo.adaterReste', { n: e.n - sur, annee }));
      }
      pq.push(tr('clo.adaterExt'));
      const L = ligneDatesVersement({ n: e.n, raisons: e.raisons });
      if (L && L.heures > 0) pq.push(tr('clo.adaterHeures', { h: L.heures }));
      return { ...vide, chiffre: tr('clo.ventes', { n: e.n }), sous: tr('clo.adaterSous'), pourquoi: pq };
    }
    case 'prix':
      return e.n > 0
        ? { ...vide, chiffre: tr('clo.ventes', { n: e.n }), sous: `${tr('clo.prixManque')} · ${tr('clo.prixSous', { sur: e.sur, annee })}`, pourquoi: [tr('clo.prixPourquoi')] }
        : { ...vide, chiffre: tr('clo.ventes', { n: e.sur }), sous: tr('clo.prixToutes', { annee }) };
    case 'inventaire': {
      const val = valInventaire(e);
      const pq = [tr('clo.invPourquoi')];
      // (12 déc., argent-ecrans) La date est déjà l'étiquette « Le 31 déc. » : plus de grand « 31 déc. » en double (§7).
      if (e.etat === 'attente') return { ...vide, sous: val ? tr('clo.invAujourdhui', { val }) : '', pourquoi: pq };
      if (e.etat === 'passu') {
        const s = e.raison === 'pas-ce-jour' && e.lue ? tr('clo.invPasCeJour', { jour: e.lue.split('-').reverse().join('/') }) : raison(e.raison === 'publication' ? 'inventaire-publication' : e.raison);
        return { ...vide, chiffre: '—', sous: s, pourquoi: pq };
      }
      if (e.etat === 'manque') return { ...vide, chiffre: paires(e.n), sous: `${tr('clo.invSansPrix')}${val ? ' · ' + val : ''}`, pourquoi: pq };
      return { ...vide, chiffre: e.v && e.v.centimes != null ? eur(e.v.centimes / 100) : '—', sous: e.v ? paires(e.v.n) : tr('clo.invLu31'), pourquoi: pq };
    }
    case 'ca': {
      const m = e.manques || {};
      const couv = [];
      if (m.sansDate > 0) couv.push(tr('clo.caPasDatees', { n: m.sansDate }));
      if (m.nonComptees > 0) couv.push(tr('clo.caNonComptees', { n: m.nonComptees }));
      if (Array.isArray(m.pasLus) && m.pasLus.length) couv.push(tr('clo.caPasLus', { sites: m.pasLus.join(', ') }));
      if (m.illisibles > 0) couv.push(tr('clo.caIllisibles', { n: m.illisibles }));
      if (e.avantFin) couv.push(tr('clo.caAvantFin'));
      // Une publication d'avant `manques` : les phrases du propriétaire, telles quelles.
      if (!e.manques && Array.isArray(e.raisons)) couv.push(...e.raisons);
      const pq = [tr('clo.caPourquoi')];
      if (e.aDaterSur && e.aDaterSur.ca > 0) pq.push(tr('clo.caDont', { montant: eur(e.aDaterSur.ca), annee }));
      return { ...vide, chiffre: e.partiel ? tr('clo.caAuMoins', { montant: eur(e.ca) }) : eur(e.ca), couv, pourquoi: pq };
    }
    case 'urssaf': {
      const sous = tr(e.freq === 'mensuel' ? 'clo.urssafSousMois' : 'clo.urssafSousTrim');
      const couv = e.n ? [e.reste == null ? tr('clo.urssafReste', { montant: '—' }) : tr(e.restePartiel ? 'clo.urssafResteMin' : 'clo.urssafReste', { montant: eur(e.reste) })] : [];
      return { ...vide, chiffre: `${e.faites}/${e.sur}`, sous, couv, pourquoi: [tr('clo.urssafPourquoi')] };
    }
    case 'revenus': {
      const chiffre = e.partiel ? tr('clo.caAuMoins', { montant: eur(e.ca) }) : eur(e.ca);
      const source = [tr('clo.revSource', NOTICE_LUE)];
      if (e.aReverifier) source.push(tr('clo.revReverifier', { annee }));
      if (e.raison === 'liberatoire') return { ...vide, chiffre, sous: tr('clo.revLib'), pourquoi: [tr('clo.revLibPourquoi')], source };
      return { ...vide, chiffre, sous: tr('clo.revCase', { cases: (e.cases || []).join(', ') }), source };
    }
    case 'seuils': {
      // (14 déc., chiffres-coherents — audit visuel #7 : « Sous les seuils » juste au-dessus de « DAC7 Vinted : seuil atteint ») DEUX
      // notions, jamais mêlées : les seuils de la MICRO-ENTREPRISE (TVA, plafond de CA : ceux qui changent ton régime) et le seuil
      // de DÉCLARATION DAC7 de chaque plateforme (30 ventes ou 2 000 € : la plateforme transmet tes ventes au fisc, rien ne change
      // pour toi). « Sous les seuils » ne se dit que des seuils de la micro, et seulement s'ils sont calculés.
      const micro = [];
      if (e.tva) micro.push(tr('clo.seuilTva', { etat: tr(ETAT_SEUIL[e.tva] || 'clo.rPasSu') }));
      if (e.plafond) micro.push(tr('clo.seuilMicro', { etat: tr(ETAT_SEUIL[e.plafond] || 'clo.rPasSu') }));
      const dac = [];
      for (const d of e.dac7 || []) dac.push(d.etat !== 'passu' && d.verdict === 'atteint' ? tr('clo.dac7Transmis', { site: d.plateforme })
        : tr('clo.seuilDac7', { site: d.plateforme, etat: tr(d.etat === 'passu' ? 'clo.ePasLu' : VERDICT[d.verdict] || 'clo.rPasSu') }));
      const morceaux = [...micro, ...dac];
      const pq = [...morceaux];
      if (dac.length) pq.push(tr('clo.dac7Pourquoi'));
      if (e.seuils) pq.push(tr('clo.seuilsLus', { verifie: e.seuils.verifie, tva: eur(e.seuils.tvaBase), majore: eur(e.seuils.tvaMajore), micro: eur(e.seuils.plafondVente) }));
      // Statut pas choisi : la micro n'est pas calculée (dit une fois en tête : « Choisis ton statut… ») ; le DAC7, lui, est lu et dit.
      // (revue du coordinateur) La pastille « Pas su » le dit déjà : aucun « — » seul sur sa ligne sous le titre.
      if (e.etat === 'passu' && e.raison === 'statut' && dac.length) return { ...vide, chiffre: null, sous: dac[0], pourquoi: pq };
      if (e.etat === 'passu') return { ...vide, chiffre: null, sous: raison(e.raison === 'partiel' ? 'seuils-partiel' : e.raison === 'seuils-annee' ? 'seuils-annee' : e.raison), pourquoi: pq };
      if (e.etat === 'alerte') return { ...vide, chiffre: tr('clo.seuilsAlerte'), sous: morceaux[0] || '', pourquoi: pq };
      if (!morceaux.length) return { ...vide, chiffre: tr('clo.seuilsAucun'), sous: '', pourquoi: pq };
      // Pas de micro (statut sans seuil micro) : la phrase DAC7 seule, jamais « Sous les seuils ».
      if (!micro.length) return { ...vide, chiffre: dac[0], sous: dac[1] || '', pourquoi: pq };
      const chiffre = micro.length === 2 ? tr('clo.seuilsMicroOk') : micro[0];
      return { ...vide, chiffre, sous: dac[0] || (micro.length === 2 ? micro[0] : ''), pourquoi: pq };
    }
    case 'export': return { ...vide, sous: tr('clo.exportSous', { annee }), pourquoi: [tr('clo.exportPourquoi')] };
    default: return vide;
  }
}

// L'anneau du haut : `faites` sur `sur`, jamais plein sur un compte inconnu. Aucun nombre dedans (le même nombre ne
// s'écrit pas deux fois, §7 : la phrase à côté le dit) ; une coche quand tout est fait.
function AnneauCloture({ faites, sur }) {
  const t = 64, ep = 7, r = (t - ep) / 2, c = 2 * Math.PI * r;
  const part = sur > 0 ? Math.max(0, Math.min(1, faites / sur)) : 0;
  return (
    <span className="vrm-cl-anneau" aria-hidden="true" data-cloture-anneau={`${faites}/${sur}`}>
      <svg width={t} height={t} viewBox={`0 0 ${t} ${t}`}>
        <circle className="vrm-cl-anneau-fond" cx={t / 2} cy={t / 2} r={r} strokeWidth={ep} fill="none"/>
        {part > 0 ? <circle className="vrm-cl-anneau-plein" cx={t / 2} cy={t / 2} r={r} strokeWidth={ep} fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - part)} transform={`rotate(-90 ${t / 2} ${t / 2})`}/> : null}
      </svg>
      {part >= 1 ? <span className="vrm-cl-anneau-centre"><svg width="24" height="24" viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/></svg></span> : null}
    </span>
  );
}

// Toutes les ventes de l'année sont datées et lues : le seul cas où un mois peut être dit « le meilleur ».
export const anneeComplete = (e) => !!e && !e.partiel && !(e.aDaterSur && Number(e.aDaterSur.n) > 0);
// Douze barres, datées au versement. Un mois pas lu : pointillé et « — », jamais 0.
function GrapheMois({ mois, annee, complet }) {
  const sus = mois.filter((m) => m.ca != null).map((m) => m.ca);
  const max = sus.length ? Math.max(...sus) : 0;
  const iMax = max > 0 ? mois.findIndex((m) => m.ca === max) : -1;
  const nomMois = (i, f) => dateLangue(new Date(Number(annee), i, 1), { month: f });
  const lib = (m, i) => (m.ca == null ? tr('clo.caMoisPasLu', { mois: nomMois(i, 'long') }) : tr('clo.caMoisVal', { mois: nomMois(i, 'long'), montant: eur(m.ca) }));
  return (
    <div className="vrm-cl-ca">
      <div className="vrm-cl-graphe" role="img" aria-label={`${tr('clo.caGraphe', { annee })} — ${mois.map(lib).join(' · ')}`} data-cloture-mois="">
        {mois.map((m, i) => {
          const h = m.ca == null ? 0 : max > 0 ? Math.max(2, Math.round((m.ca / max) * 100)) : 2;
          return (
            <div key={m.ym} className="vrm-cl-col" data-cloture-ym={m.ym} data-cts={m.ca == null ? '' : String(Math.round(m.ca * 100))} data-max={i === iMax ? '' : undefined} aria-hidden="true">
              <span className="vrm-cl-val">{m.ca == null ? '\u00a0' : eur(m.ca)}</span>
              <span className={'vrm-cl-piste' + (m.ca == null ? ' is-passu' : '')}>
                {m.ca == null ? <span className="vrm-cl-tiret">—</span> : <span className="vrm-cl-barre" style={{ height: h + '%' }}/>}
              </span>
              <span className="vrm-cl-mois"><span className="vrm-cl-mois-court">{nomMois(i, 'short')}</span><span className="vrm-cl-mois-lettre">{nomMois(i, 'narrow')}</span></span>
            </div>
          );
        })}
      </div>
      {/* (27 déc.) Des ventes de l'année pas encore datées : aucun mois ne peut être dit « le meilleur ». */}
      {iMax >= 0 && complet ? <p className="vrm-cl-meilleur">{tr('clo.caMeilleur', { mois: nomMois(iMax, 'long'), montant: eur(max) })}</p> : null}
      <Pourquoi libelle={tr('clo.caDouzeMois')} attrs={{ 'data-cloture-douze': '' }}>
        <ol className="vrm-cl-douze">
          {mois.map((m, i) => <li key={m.ym}><span>{nomMois(i, 'long')}</span><b>{m.ca == null ? '—' : eur(m.ca)}</b></li>)}
        </ol>
      </Pourquoi>
    </div>
  );
}

function Etape({ e, K, portes, Icon, communs = null }) {
  const C0 = contenu(e, K);
  // (12 déc., argent-ecrans) Une raison « pas su » partagée par plusieurs étapes est dite UNE fois, en tête (`communs`) :
  // l'étape ne répète ni « Pas su », ni « — », ni la phrase (§7 : la même phrase sur chaque ligne est une phrase).
  const tue = !!(communs && e.etat === 'passu' && C0.sous && communs.has(C0.sous));
  const et = tue ? null : etiquette(e);
  const C = tue ? { ...C0, chiffre: null, sous: '' } : C0;
  const nom = e.cle === 'ca' ? tr(NOMS.ca, { annee: String(K.annee) }) : tr(NOMS[e.cle]);
  const action = typeof portes[e.cle] === 'function' && e.etat !== 'encours';
  const etatAria = et ? tr(et[1]) : '';
  const pq = [...(C.pourquoi || [])];
  return (
    <li className={'vrm-cl-etape' + (tue ? ' is-passu' : et ? ' is-' + et[0] : ' is-geste')} data-cloture-etape={e.cle} data-cloture-etape-etat={e.etat}
      data-n={e.n == null ? '' : String(e.n)} data-cloture-comptee={estComptee(e) ? '' : undefined} data-cloture-ton={tue ? 'passu' : et ? et[0] : 'geste'} data-cloture-tue={tue ? '' : undefined}>
      <div className="vrm-cl-ligne">
        <span className="vrm-cl-med" aria-hidden="true">{Icon ? <Icon name={ICONES[e.cle]} size={20}/> : null}</span>
        <div className="vrm-cl-corps">
          <div className="vrm-cl-haut">
            <h5 className="vrm-cl-nom">{nom}</h5>
            {et ? <span className="vrm-cl-etiquette" data-ton={et[0]}>{tr(et[1])}</span> : null}
          </div>
          {C.chiffre != null ? <p className="vrm-cl-chiffre" data-cloture-chiffre="">{C.chiffre}</p> : null}
          {C.sous ? <p className="vrm-cl-sous">{C.sous}</p> : null}
          {C.couv && C.couv.length ? <ul className="vrm-cl-couv" data-cloture-couverture="">{C.couv.map((x) => <li key={x}>{x}</li>)}</ul> : null}
        </div>
        {action ? <button type="button" className="vrm-cl-verbe" data-cloture-porte={e.cle} aria-label={tr('clo.etapeAria', { nom, etat: tr(VERBES[e.cle]) })}
          onClick={() => portes[e.cle](K.annee)}>{tr(VERBES[e.cle])}</button> : null}
      </div>
      {e.cle === 'ca' && Array.isArray(e.mois) && e.etat !== 'passu' ? <GrapheMois mois={e.mois} annee={String(K.annee)} complet={anneeComplete(e)}/> : null}
      {pq.length || C.source ? (
        <Pourquoi attrs={{ 'data-cloture-pourquoi': e.cle, 'aria-label': etatAria ? tr('clo.etapeAria', { nom, etat: etatAria }) : undefined }}>
          {pq.map((x) => <p key={x}>{x}</p>)}
          {C.source ? <p data-cloture-source="">{C.source.join(' ')}</p> : null}
        </Pourquoi>
      ) : null}
    </li>
  );
}

export function phraseCloture(K, rendues) {
  const toi = rendues.filter((e) => estComptee(e) && (etiquette(e) || [])[0] === 'afaire').length;
  if (K.etat === 'encours') return tr('clo.phraseLecture');
  if (toi > 0) return tr('clo.phraseAttend', { n: toi });
  if (rendues.some((e) => e.cle === 'adater' && e.etat === 'manque')) return tr('clo.phraseVrm');
  if (K.passu > 0) return tr('clo.phrasePasSu', { n: K.passu });
  return tr('clo.phrasePret');
}

// K : `clotureAnnee(…)` ; portes : { cle: (annee) => … } ; Icon : le dessin des icônes de l'app.
export default function ClotureVue({ K, portes = {}, Icon = null, onFinir = null, onRouvrir = null, sectionRef = null }) {
  if (!K) return null;
  const rendues = K.etapes.filter((e) => e.etat !== 'na');
  const comptees = rendues.filter(estComptee);
  const sansObjet = [...new Set(K.etapes.filter((e) => e.etat === 'na' && RAISONS[e.raison]).map((e) => e.raison))];
  const ca = K.etapes.find((e) => e.cle === 'ca');
  const rev = K.etapes.find((e) => e.cle === 'revenus');
  // (12 déc., argent-ecrans) Les raisons « pas su » portées par DEUX étapes ou plus : dites une fois sous le titre.
  const parRaison = new Map();
  for (const e of rendues) { if (e.etat !== 'passu') continue; const s = contenu(e, K).sous; if (!s) continue; const x = parRaison.get(s) || { n: 0, raison: e.raison }; x.n += 1; parRaison.set(s, x); }
  const communs = new Map([...parRaison].filter(([, x]) => x.n >= 2));
  const pasLus = Array.isArray(portes.pasLus) ? portes.pasLus : [];   // (1er janv. 2027) un compte pas lu bloque le calcul : le nommer, « ouvre Ventes » n'y change rien
  const phraseCommune = (s, x) => (x.raison === 'publication' ? (pasLus.length ? tr('dg.comptes.titre', { n: pasLus.length, comptes: pasLus.join(', ') }) : tr('clo.communPublication')) : x.raison === 'statut' ? tr('clo.communStatut') : s.charAt(0).toLocaleUpperCase() + s.slice(1));
  return (
    <section ref={sectionRef} className="vrm-mb vrm-ca-cloture vrm-cl" id="compta-cloture" data-cloture-annee={K.annee} data-cloture-etat={K.etat}
      data-cloture-faites={K.faites} data-cloture-sur={K.sur} aria-label={tr('clo.titre', { annee: String(K.annee) })} style={{ scrollMarginTop: 72 }}>
      {K.etat === 'cloturee' ? (<>
        <h3 className="vrm-mb-titre">{tr('clo.titre', { annee: String(K.annee) })}</h3>
        <div className="vrm-mb-etat is-pret" role="status">
          <b className="vrm-mb-titre-etat" data-cloture-faite="">{tr('clo.faite', { annee: String(K.annee), date: dateLangue(K.clotureeLe) })}</b>
          <button type="button" className="vrm-ca-rouvrir" data-cloture-rouvrir="" onClick={onRouvrir}>{tr('clo.rouvrir')}</button>
        </div>
      </>) : (<>
        <div className="vrm-cl-tete">
          <AnneauCloture faites={K.faites} sur={comptees.length}/>
          <div className="vrm-cl-tete-txt">
            <h3 className="vrm-mb-titre">{tr('clo.titre', { annee: String(K.annee) })}</h3>
            <p className="vrm-cl-progres" data-cloture-progression="" data-faites={K.faites} data-sur={comptees.length}>{tr('clo.progres', { n: K.faites, sur: comptees.length })}</p>
            <p className="vrm-cl-phrase" data-cloture-phrase="">{phraseCloture(K, rendues)}</p>
          </div>
        </div>
        {communs.size ? (
          <ul className="vrm-cl-communs" data-cloture-communs={communs.size}>
            {[...communs].map(([s, x]) => (
              <li key={s} className="vrm-cl-commun" data-cloture-commun={x.raison || ''} data-n={x.n}>
                <span>{phraseCommune(s, x)}</span>
                {x.raison === 'publication' && pasLus.length ? <a className="vrm-cl-verbe" data-cloture-porte="vinted" href="https://www.vinted.fr" target="_blank" rel="noopener noreferrer">{tr('dg.g.ouvrirVinted')}</a> : x.raison === 'publication' && typeof portes.ventes === 'function' ? <button type="button" className="vrm-cl-verbe" data-cloture-porte="ventes" onClick={() => portes.ventes()}>{tr('clo.communOuvrir')}</button> : null}
              </li>
            ))}
          </ul>
        ) : null}
        {GROUPES_CLOTURE.map(([cle, titre, cles]) => {
          const es = rendues.filter((e) => cles.includes(e.cle));
          if (!es.length) return null;
          return (
            <div key={cle} className="vrm-cl-groupe" data-cloture-groupe={cle}>
              <h4 className="vrm-cl-groupe-titre">{tr(titre)}</h4>
              <ul className="vrm-cl-liste">{es.map((e) => <Etape key={e.cle} e={e} K={K} portes={portes} Icon={Icon} communs={communs}/>)}</ul>
            </div>
          );
        })}
        {sansObjet.map((r) => <p key={r} className="vrm-cl-na" data-cloture-na={r}>{raison(r)}</p>)}
        <div className="vrm-ca-pied">
          <button type="button" className="vrm-ca-fini" data-cloture-fini="" disabled={K.etat === 'encours'} onClick={onFinir}>{tr('clo.fini')}</button>
        </div>
      </>)}
      <span hidden data-cloture-ca={ca && ca.ca != null ? String(Math.round(ca.ca * 100)) : ''} data-cloture-revenus={rev && rev.ca != null ? String(Math.round(rev.ca * 100)) : ''} data-cloture-cases={rev && rev.cases ? rev.cases.join(',') : ''} />
    </section>
  );
}
