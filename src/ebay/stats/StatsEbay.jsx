// ════════════════════════════════════════════════════════════════════════════
// eBAY › STATISTIQUES (22 déc. 2026, lot ebay-stats ; étude docs/etudes/stats-ebay.md ; règles src/ebay/stats/regles.js)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « des statistiques de ouf sur eBay », puis « pareil, mais en mieux ». Huit vues, LECTURE SEULE :
// Ensemble · Trafic · Ventes · Argent · Stock · Acheteurs · Service · Offres.
// ⚠️ (31 déc., Julien : « eBay ne montre que de l'eBay », « les mêmes statistiques et les mêmes graphiques que Vinted ») L'Ensemble est LE mur de
// Statistiques (src/graphes/Graphes.jsx, `seulSite: 'eBay'`), sur les ventes eBay seules ; la vue « Vinted et eBay » est retirée (Argent les compare).
// Ce qui les rend MEILLEURES que les outils du marché (étude §2) :
//   · chaque chiffre a SA phrase, tirée de la même règle, et son toucher mène AU geste (Annonces, Analyse, Promotion…) ;
//   · la couverture est dite à côté (« sur 12 commandes ») ; « — » et sa raison, jamais un 0 qui veut dire « pas su » ;
//   · le bénéfice VRAI : reçu − pub de CETTE commande − prix d'achat (par identité) ; remboursée ⇒ hors bénéfice ;
//   · une colonne à 390 px, gros chiffres, graphiques fins avec leur tableau (lecteur d'écran) ; export CSV.
// Données : les commandes rangées (`cmdTous`, App), `ventesDeclarables` (LE propriétaire du reçu, du CA et des frais),
// les lignes rangées `ebay_versements` (pub par commande, remboursements, frais hors vente) et `ebay_listings` (stock,
// mise en ligne), le relevé de Ventes (Vinted) ; et, côté serveur, `/api/ebay` : `stats` (trafic, offres — rangé 3 h),
// `pubrapport`, `retours`, `sante`, `evaluationsrecues`, `litiges` (les lectures qui existent déjà).
// PORTE DE PLAN : la réponse de la route `stats` (402 `offre` / `offre-plateforme`, la porte unique du serveur) ⇒
// l'Ensemble reste, le reste dit « à partir de 20 € » — aucune règle de plan n'est refaite ici.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, monnaie, nombre, date as dateTr, heure as heureTr, langueCourante } from '../../i18n/index.js';
import { useLangue } from '../../i18n/react.js';
import { PRIX_PRO_CENTIMES } from '../../../api/_lib/plan-offres.js';   // (24 déc., ebay-finitions2, point 42) le prix de l'offre, jamais écrit à la main
import { appelerEbay } from '../../ebayRequetes.js';
import { RangeePilules, Pilule, PiluleMenu } from '../../natif/v3.jsx';
import { Pourquoi } from '../../natif/Actions.jsx';
import { debutsEbay } from '../chiffres.js';
import SansVente, { PeriodeLue } from './SansVente.jsx';
import { PorteGraphes } from '../../graphes/Porte.jsx';   // (31 déc.) le mur de Statistiques, réduit à eBay
import {
  ventesDeclarables, ventesFaites, useExcluAutre, lireEbayParCompte, lireEbayTous, lireExtrasRepartition,
  telechargerFichier, load, nomCompteEbay, voirAbonnement, SEL_EBAY_ANNONCES,
} from '../../App.jsx';
import {
  PERIODES_STATS, MIN_TAUX, bornes, lignesStats, filtrer, resume, variation, serie, parAxe, grilleHeures, delaiAvantVente,
  stock as stockStats, acheteurs as acheteursStats, totalTrafic, sourcesTrafic, annoncesTrafic, sponsorisation, fraisHorsVente,
  retoursStats, offresStats, csvStats,
} from './regles.js';
import { symboleDevise } from '../justesse.js';   // (24 déc., ebay-p0) l'en-tête du CSV : la devise des chiffres (VRM compte en euros, §3)
import '../espace-ebay.css';
import './stats-ebay.css';

export const VUES = Object.freeze(['ensemble', 'trafic', 'ventes', 'argent', 'stock', 'acheteurs', 'service', 'offres']);
const SERVEUR_VUES = new Set(['trafic', 'ventes', 'argent', 'service', 'offres']);
const eurs = (x) => (x == null ? '—' : monnaie(x));
const nb = (x) => (x == null ? '—' : nombre(x));
const pct = (x) => (x == null ? '—' : nombre(x, { maximumFractionDigits: 1 }) + ' %');
const jourCourt = (t) => dateTr(new Date(t).toISOString(), { day: 'numeric', month: 'short' });
const CACHE = new Map();
// Les noms des codes d'eBay : une liste FERMÉE (le reste se dit « autre », jamais un code brut traduit au hasard).
const FRAIS = ['AD_FEE', 'FINAL_VALUE_FEE', 'INSERTION_FEE', 'BELOW_STANDARD_FEE', 'INTERNATIONAL_FEE'];
const MOTIFS = ['NOT_AS_DESCRIBED', 'DEFECTIVE_ITEM', 'ARRIVED_DAMAGED', 'WRONG_SIZE', 'DOES_NOT_FIT', 'NO_LONGER_NEED_ITEM', 'ORDERED_WRONG_ITEM', 'MISSING_PARTS', 'CHANGED_MIND'];
const SITES = ['EBAY_FR', 'EBAY_DE', 'EBAY_GB', 'EBAY_US', 'EBAY_IT', 'EBAY_ES', 'EBAY_BE', 'EBAY_NL', 'EBAY_AT', 'EBAY_CH', 'EBAY_IE', 'EBAY_CA', 'EBAY_AU'];
const nomFrais = (t) => tr('ebt.frais.' + (FRAIS.includes(t) ? t : 'AUTRE'));
const nomMotif = (m) => tr('ebst.motif.' + (MOTIFS.includes(m) ? m : 'AUTRE'));
const nomSite = (s) => (SITES.includes(s) ? tr('ebst.site', { s: nomPays(s.slice(5)) }) : s);
// Le pays par Intl (le navigateur le dit dans la langue de l'app) ; « GB » reste « GB » si Intl manque.
function nomPays(cc) { try { return new Intl.DisplayNames([langueCourante()], { type: 'region' }).of(cc) || cc; } catch (_) { return cc; } }

// Une lecture serveur, gardée 3 min par (action, compte, charge) : changer de vue ne relit pas eBay.
function useServeur(action, compte, headers, payload, actif) {
  const cle = action + ':' + (compte || 'principal') + ':' + JSON.stringify(payload || {});
  const [etat, setEtat] = React.useState(() => CACHE.get(cle) || { data: undefined });
  const lire = React.useCallback(async (force) => {
    const c = CACHE.get(cle);
    if (!force && c && Date.now() - c.at < 180000) { setEtat(c); return; }
    setEtat((e) => ({ ...e, lecture: true }));
    let data;
    const p = { ...(payload || {}), ...(compte && compte !== 'principal' ? { compte } : {}), ...(force ? { relire: true } : {}) };
    try { data = await appelerEbay(action, p, headers); } catch (e) { data = { ok: false, reason: e.reason || 'pas-su', status: e.status, error: e.message }; }
    const n = { data, at: Date.now() };
    if (data && data.ok !== false) CACHE.set(cle, n);
    setEtat(n);
  }, [cle]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (actif && headers) lire(false); else if (!actif) setEtat(CACHE.get(cle) || { data: undefined }); }, [lire, actif]); // eslint-disable-line react-hooks/exhaustive-deps
  return { data: etat.data, relire: () => lire(true), lecture: !!etat.lecture };
}
const horsOffre = (d) => !!(d && d.ok === false && (d.reason === 'offre' || d.reason === 'offre-plateforme'));
const RAISONS = ['scope', 'quota', 'injoignable', 'illisible', 'pas-su', 'not-connected'];
const raisonDe = (d) => { const r = (d && ((d.ko && d.ko.raison) || d.reason)) || 'pas-su'; return RAISONS.includes(r) ? r : 'pas-su'; };

// ── PIÈCES ───────────────────────────────────────────────────────────────────
// Une tuile : LE chiffre, son libellé, sa couverture, sa variation (texte, jamais une couleur seule).
function Tuile({ cle, valeur, libelle, sous, vari, n }) {
  return (
    <div className="ebst-tuile" data-ebst-tuile={cle} data-n={n === undefined ? undefined : n === null ? 'pas-su' : String(n)}>
      <span className="ebst-tuile-v">{valeur}</span>
      <span className="ebst-tuile-l">{libelle}</span>
      {vari != null ? <span className="ebst-tuile-vari" data-ebst-vari={vari}>{(vari > 0 ? '+' : '') + nombre(vari, { maximumFractionDigits: 1 }) + ' % ' + tr('ebst.vsAvant')}</span> : null}
      {sous ? <span className="ebst-tuile-s">{sous}</span> : null}
    </div>
  );
}
const Tuiles = ({ children }) => <div className="ebst-tuiles">{children}</div>;
// LA phrase qui dit quoi faire ; son toucher mène au geste.
function Conseil({ texte, geste, onClick, cle }) {
  if (!texte) return null;
  return (
    <div className="ebst-conseil" data-ebst-conseil={cle || ''}>
      <span className="ebst-conseil-t">{texte}</span>
      {onClick ? <button type="button" className="ebt-lien ebst-conseil-g" onClick={onClick}>{geste} ›</button> : null}
    </div>
  );
}
function Bloc({ titre, pied, children, cle }) {
  return (
    <section className="ebt-groupe ebt-large ebst-bloc" data-ebst-bloc={cle || ''}>
      {titre ? <h3 className="ebt-titre"><span>{titre}</span></h3> : null}
      <div className="ebt-carte ebst-carte">{children}</div>
      {pied ? <div className="ebt-pied">{pied}</div> : null}
    </section>
  );
}
function PasSu({ d, onReconnecter, onRelire }) {
  const r = raisonDe(d);
  return (
    <div className="ebt-panne" data-ebst-pas-su={r}>
      <span className="ebt-panne-texte"><b>—</b> {tr('ebst.pasSu.' + r)}</span>
      {r === 'scope' || r === 'not-connected' ? (onReconnecter ? <button type="button" className="ebt-lien" onClick={onReconnecter}>{tr('ebst.reconnecter')}</button> : null)
        : onRelire ? <button type="button" className="ebt-lien" onClick={onRelire}>{tr('ebst.reessayer')}</button> : null}
    </div>
  );
}
const Attente = () => <div aria-busy="true" className="ebst-attente"><div className="ebt-squelette"/><div className="ebt-squelette"/></div>;

// Un histogramme fin (une série, une teinte) : barres à 2 px d'écart, bout arrondi, chaque barre a son nom
// accessible et son info-bulle ; « Voir le tableau » donne les valeurs. Une valeur null ⇒ piste vide.
function Histo({ points, format = nb, libelle, cle }) {
  const [tableau, setTableau] = React.useState(false);
  const [vue, setVue] = React.useState(-1);
  const max = Math.max(0, ...points.map((p) => (p.v > 0 ? p.v : 0)));
  const n = points.length, L = 100 / Math.max(1, n);
  if (!n) return null;
  return (
    <figure className="ebst-histo" data-ebst-histo={cle || ''} aria-label={libelle}>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="ebst-histo-svg" role="list" aria-label={libelle}>
        <line x1="0" x2="100" y1="39.75" y2="39.75" className="ebst-axe"/>
        {points.map((p, i) => {
          const h = p.v > 0 && max > 0 ? Math.max(1.2, (p.v / max) * 38) : 0;
          const lib = p.lib + ' · ' + (p.v == null ? '—' : format(p.v));
          return (
            <g key={p.cle || p.lib} role="listitem" aria-label={lib} tabIndex={0} onFocus={() => setVue(i)} onBlur={() => setVue(-1)} onMouseEnter={() => setVue(i)} onMouseLeave={() => setVue(-1)}>
              <rect x={i * L} y="0" width={L} height="40" className="ebst-cible"/>
              {h ? <rect x={i * L + Math.min(0.4, L * 0.1)} y={39.5 - h} width={Math.max(0.3, L - Math.min(0.8, L * 0.2))} height={h} rx={Math.min(1, L / 4)} className={'ebst-barre' + (i === vue ? ' is-vue' : '')}/> : null}
              <title>{lib}</title>
            </g>
          );
        })}
      </svg>
      <figcaption className="ebst-histo-leg">
        <span>{vue >= 0 ? points[vue].lib + ' · ' + (points[vue].v == null ? '—' : format(points[vue].v)) : points[0].lib + ' → ' + points[n - 1].lib}</span>
        <button type="button" className="ebt-lien" onClick={() => setTableau((x) => !x)} aria-expanded={tableau ? 'true' : 'false'}>{tableau ? tr('ebst.masquerTableau') : tr('ebst.voirTableau')}</button>
      </figcaption>
      {tableau ? <table className="ebst-table"><tbody>{points.map((p) => <tr key={p.cle || p.lib}><th scope="row">{p.lib}</th><td>{p.v == null ? '—' : format(p.v)}</td></tr>)}</tbody></table> : null}
    </figure>
  );
}
// Des barres horizontales pour un classement (catégorie, marque, pays, source) : le nom, la barre, la valeur en texte.
function Classement({ lignes, valeur = (l) => l.ca, format = eurs, nom = (l) => l.cle, detail = null, max: maxDonne, cle }) {
  if (!lignes || !lignes.length) return <p className="ebst-vide">{tr('ebst.rien')}</p>;
  const max = maxDonne || Math.max(0, ...lignes.map((l) => valeur(l) || 0));
  return (
    <ol className="ebst-classement" data-ebst-classement={cle || ''}>
      {lignes.map((l) => (
        <li key={String(l.cle != null ? l.cle : nom(l))} className="ebst-cl">
          <span className="ebst-cl-nom">{nom(l)}</span>
          <span className="ebst-cl-v">{format(valeur(l))}{detail ? <small> · {detail(l)}</small> : null}</span>
          <span className="ebst-cl-barre" aria-hidden="true"><i style={{ width: (max > 0 && valeur(l) > 0 ? Math.max(2, Math.round((valeur(l) / max) * 100)) : 0) + '%' }}/></span>
        </li>
      ))}
    </ol>
  );
}
// Les ventes par jour de la semaine, puis par tranche de trois heures : des barres (plus de cases plus ou moins foncées, Julien, 27 déc.).
function Barrettes({ L, cle }) {
  const max = Math.max(1, ...L.map((x) => x.v));
  return <div className="ebst-bar" role="list" data-ebst-barres={cle}>{L.map((x) => <span key={x.lib} role="listitem" aria-label={x.lib + ' · ' + x.v} title={x.lib + ' · ' + x.v}><b>{x.v || ''}</b><i style={{ height: x.v ? Math.max(3, Math.round((x.v / max) * 84)) : 1 }}/><small>{x.lib}</small></span>)}</div>;
}
function Chaleur({ g }) {
  const jours = ['ebst.j.1', 'ebst.j.2', 'ebst.j.3', 'ebst.j.4', 'ebst.j.5', 'ebst.j.6', 'ebst.j.0'].map((k) => tr(k));
  return <div data-ebst-chaleur={g.n}>
    <Barrettes cle="jours" L={g.grille.map((l, j) => ({ lib: jours[j], v: l.reduce((a, b) => a + b, 0) }))}/>
    <Barrettes cle="heures" L={Array.from({ length: 8 }, (_, k) => ({ lib: k * 3 + ' h', v: g.grille.reduce((t, l) => t + l[k * 3] + l[k * 3 + 1] + l[k * 3 + 2], 0) }))}/>
  </div>;
}

// ── L'ÉCRAN ──────────────────────────────────────────────────────────────────
export default function StatsEbay({ cmdTous, comptes = null, headers = null, achatDe = null, onAller = null, onReconnecter = null, owner = '', maintenant: maintenantDonne = null, donnees = null }) {
  useLangue();
  const excluAutre = useExcluAutre();
  const [vue, setVue] = React.useState('ensemble');
  const [jours, setJours] = React.useState(30);
  const [compte, setCompte] = React.useState('');
  const [site, setSite] = React.useState('');
  const [categorie, setCategorie] = React.useState('');
  const [pas, setPas] = React.useState('jour');
  const maintenant = maintenantDonne || Date.now();
  const B = React.useMemo(() => bornes(jours, maintenant), [jours, Math.floor(maintenant / 3600000)]); // eslint-disable-line react-hooks/exhaustive-deps

  // Les lignes rangées (projetées), une fois par montage.
  const [fin, setFin] = React.useState(donnees ? donnees.fin : undefined);
  const [annonces, setAnnonces] = React.useState(donnees ? donnees.annonces : undefined);
  const [extras, setExtras] = React.useState(donnees ? donnees.extras : undefined);
  const comptesCle = Array.isArray(comptes) ? comptes.map((c) => c && c.ref).join(',') : '';
  React.useEffect(() => {
    if (donnees) return undefined;
    let mort = false;
    lireEbayParCompte('ebay_versements', 'c:data->commandes,h:data->horsVente', cmdTous && cmdTous.comptes).then((r) => {
      if (mort) return;
      if (!r || r.lignes.some((x) => x.ligne === undefined)) { setFin(null); return; }
      const commandes = {}; let hors = {};
      for (const { ligne } of r.lignes) { if (ligne && ligne.c && typeof ligne.c === 'object') Object.assign(commandes, ligne.c); if (ligne && ligne.h && typeof ligne.h === 'object') for (const [dev, x] of Object.entries(ligne.h)) {
        // (29 déc., revue eBay) chaque type SOMMÉ d'un compte à l'autre (jamais écrasé) ; une autre devise gardée pour être nommée.
        if (!x || typeof x !== 'object') continue;
        const h0 = hors[dev] || { total: 0, types: {} }; const types = { ...h0.types };
        for (const [k, v] of Object.entries(x.types || {})) if (Number.isFinite(Number(v))) types[k] = Math.round(((types[k] || 0) + Number(v)) * 100) / 100;
        hors = { ...hors, [dev]: { total: Math.round((h0.total + (Number(x.total) || 0)) * 100) / 100, types } };
      } }
      setFin({ commandes, hors });
    }, () => { if (!mort) setFin(null); });
    lireEbayTous('ebay_listings', SEL_EBAY_ANNONCES, 'items', cmdTous && cmdTous.comptes).then((r) => { if (!mort) setAnnonces(r && !r.illisibles.length ? r.items : null); }, () => { if (!mort) setAnnonces(null); });
    lireExtrasRepartition().then((x) => { if (!mort) setExtras(x || null); }, () => { if (!mort) setExtras(null); });
    return () => { mort = true; };
  }, [comptesCle]); // eslint-disable-line react-hooks/exhaustive-deps

  const commandes = cmdTous === undefined ? undefined : cmdTous && Array.isArray(cmdTous.items) && !(cmdTous.illisibles || []).length ? cmdTous.items : null;
  const decl = React.useMemo(() => (commandes === undefined ? undefined : commandes === null ? null : ventesDeclarables({ ebay: commandes, excluAutre })), [commandes, excluAutre]);
  // (31 déc., v19-ebay) LE VENDU D'eBAY, par la règle commune (`ventesFaites`) sur SES commandes seules : avant, le mur attendait les ventes de
  // tous les sites et affichait « 0 vente » tant que Vinted n'était pas lu, alors que six commandes étaient sous les yeux.
  const vendu = React.useMemo(() => (commandes === undefined || commandes === null ? commandes : ventesFaites({ ebay: commandes, excluAutre })), [commandes, excluAutre]);
  const categories = React.useMemo(() => {
    const m = new Map();
    for (const a of (Array.isArray(annonces) ? annonces : [])) { const id = a && /^\d{1,10}$/.test(String(a.categorie || '')) ? String(a.categorie) : ''; if (id) m.set(String(a.itemId), { id, nom: String(a.categorieNom || '') }); }
    return m;
  }, [annonces]);
  const marqueDe = React.useMemo(() => {
    let liens = {}; try { liens = load('vrm_ebay_liens', {}) || {}; } catch (_) { liens = {}; }
    const items = extras && extras.items;
    return (itemId) => { const l = liens[itemId]; const it = l && l.pairId && items ? items[String(l.pairId)] : null; return it && it.brand ? String(it.brand) : ''; };
  }, [extras]);
  const tout = React.useMemo(() => lignesStats({ decl, commandes, finances: fin === undefined ? undefined : fin ? fin.commandes : null, achatDe, marqueDe, categorieDe: (id) => (categories.get(id) || {}).id || '' }), [decl, commandes, fin, achatDe, marqueDe, categories]);
  const L = React.useMemo(() => filtrer(tout, { compte, site, categorie }), [tout, compte, site, categorie]);
  const R = React.useMemo(() => resume(L, B.de, B.a, decl && decl.ecartees), [L, B, decl]);
  const Rp = React.useMemo(() => resume(L, B.dePrec, B.aPrec, []), [L, B]);

  // Le compte des lectures serveur : le compte choisi, sinon le premier relié (dit en pied de vue).
  const refs = Array.isArray(comptes) ? comptes.map((c) => c && c.ref).filter(Boolean) : [];
  const compteServeur = compte || refs[0] || 'principal';
  const nomServeur = (() => { const c = (comptes || []).find((x) => x && x.ref === compteServeur); try { return c ? nomCompteEbay(c) : ''; } catch (_) { return ''; } })();
  const serveurActif = SERVEUR_VUES.has(vue) || vue === 'ensemble';
  const S = useServeur('stats', compteServeur, headers, { jours: Math.min(90, jours) }, !donnees && serveurActif);
  const stats = donnees ? donnees.stats : S.data;
  const ferme = horsOffre(stats);
  const P = useServeur('pubrapport', compteServeur, headers, null, !donnees && !ferme && vue === 'argent');
  const RT = useServeur('retours', compteServeur, headers, null, !donnees && !ferme && vue === 'service');
  const SA = useServeur('sante', compteServeur, headers, null, !donnees && !ferme && vue === 'service');
  const EV = useServeur('evaluationsrecues', compteServeur, headers, null, !donnees && !ferme && vue === 'service');
  const LI = useServeur('litiges', compteServeur, headers, null, !donnees && !ferme && vue === 'service');
  const srv = (k, h) => (donnees ? donnees[k] : h.data);

  const sites = [...new Set((Array.isArray(tout) ? tout : []).map((l) => l.site).filter(Boolean))];
  const csv = () => telechargerFichier(csvStats(L, B.de, B.a, ['date', 'commande', 'compte', 'article', 'pays', 'vente', 'recu', 'frais', 'pub', 'achat', 'benefice', 'rembourse'].map((k) => tr('ebst.csv.' + k, { devise: symboleDevise('EUR') }))), `vrm-ebay-stats-${jours}j.csv`, 'text/csv;charset=utf-8');
  const aller = (x) => (onAller ? () => onAller(x) : null);

  // ── Les filtres : période, compte, site, catégorie ; l'export.
  const filtres = (
    <div className="ebst-filtres" data-ebst-filtres="">
      <RangeePilules defile libelle={tr('ebst.periode')}>
        {vue === 'ensemble' ? null : PERIODES_STATS.map((j) => <Pilule key={j} actif={j === jours} onClick={() => setJours(j)} attrs={{ 'data-ebst-periode': j }}>{tr('ebst.p.' + j)}</Pilule>)}
        {refs.length >= 2 ? <PiluleMenu libelle={compte ? (() => { const c = comptes.find((x) => x.ref === compte); try { return nomCompteEbay(c); } catch (_) { return compte; } })() : tr('ebst.tousComptes')} valeur={compte || '*'} onChoisir={(v) => setCompte(v === '*' ? '' : v)}
          options={[{ cle: '*', libelle: tr('ebst.tousComptes') }, ...comptes.map((c) => ({ cle: c.ref, libelle: (() => { try { return nomCompteEbay(c); } catch (_) { return c.ref; } })() }))]} attrs={{ 'data-ebst-filtre': 'compte' }}/> : null}
        {sites.length >= 2 ? <PiluleMenu libelle={site ? nomSite(site) : tr('ebst.tousSites')} valeur={site || '*'} onChoisir={(v) => setSite(v === '*' ? '' : v)}
          options={[{ cle: '*', libelle: tr('ebst.tousSites') }, ...sites.map((s) => ({ cle: s, libelle: nomSite(s) }))]} attrs={{ 'data-ebst-filtre': 'site' }}/> : null}
        {categories.size ? <PiluleMenu libelle={categorie ? nomCategorie(categorie, categories) : tr('ebst.toutesCategories')} valeur={categorie || '*'} onChoisir={(v) => setCategorie(v === '*' ? '' : v)}
          options={[{ cle: '*', libelle: tr('ebst.toutesCategories') }, ...[...new Set([...categories.values()].map((c) => c.id))].map((id) => ({ cle: id, libelle: nomCategorie(id, categories) }))]} attrs={{ 'data-ebst-filtre': 'categorie' }}/> : null}
        <Pilule onClick={csv} attrs={{ 'data-ebst-csv': '' }}>{tr('ebst.csv')}</Pilule>
      </RangeePilules>
      <RangeePilules defile libelle={tr('ebst.vues')}>
        {VUES.map((v) => <Pilule key={v} actif={v === vue} onClick={() => setVue(v)} attrs={{ 'data-ebst-vue': v }}>{tr('ebst.v.' + v)}</Pilule>)}
      </RangeePilules>
    </div>
  );

  let corps;
  if (tout === undefined) corps = <Attente/>;
  else if (tout === null) corps = <Bloc><PasSu d={{ reason: 'pas-su' }}/><p className="ebst-vide">{tr('ebst.commandesPasLues')}</p></Bloc>;
  // (31 déc.) Aucune vente eBay lue : ni graphique plat ni statistiques vides. Trafic, Stock, Service et Offres gardent leurs chiffres.
  else if (!tout.length && !(decl && (decl.ecartees || []).length) && ['ensemble', 'ventes', 'argent', 'acheteurs'].includes(vue)) corps = <><SansVente annonces={annonces}/>{ferme ? <BlocOffre onVoir={() => voirAbonnement()}/> : null}</>;
  else if (ferme && vue === 'argent') corps = <><ArgentDeLaPeriode R={R} Rp={Rp} aller={aller}/><BlocOffre onVoir={() => voirAbonnement()}/></>;
  else if (ferme && vue !== 'ensemble') corps = <BlocOffre onVoir={() => voirAbonnement()}/>;
  else if (vue === 'ensemble') corps = <VueEnsemble R={R} vendu={vendu ? vendu.lignes : vendu} partiel={!!(vendu && (vendu.nonComptees || []).length)} owner={owner} ferme={ferme} aller={aller}/>;
  else if (vue === 'trafic') corps = <VueTrafic stats={stats} S={S} onReconnecter={onReconnecter} aller={aller}/>;
  else if (vue === 'ventes') corps = <VueVentes L={L} B={B} pas={pas} setPas={setPas} annonces={annonces} stats={stats} categories={categories} aller={aller}/>;
  else if (vue === 'argent') corps = <VueArgent R={R} Rp={Rp} L={L} B={B} pub={srv('pub', P)} relirePub={P.relire} hors={fin === undefined ? undefined : fin ? fin.hors : null} onReconnecter={onReconnecter} aller={aller}/>;
  else if (vue === 'stock') corps = <VueStock annonces={annonces} L={L} B={B} achatDe={achatDe} maintenant={maintenant} aller={aller}/>;
  else if (vue === 'acheteurs') corps = <VueAcheteurs L={L} B={B} aller={aller}/>;
  else if (vue === 'service') corps = <VueService L={L} B={B} retours={srv('retours', RT)} sante={srv('sante', SA)} evaluations={srv('evaluations', EV)} litiges={srv('litiges', LI)} onReconnecter={onReconnecter} aller={aller}/>;
  else corps = <VueOffres stats={stats} L={L} B={B} onReconnecter={onReconnecter} aller={aller}/>;

  const source = stats && stats.ok !== false && stats.at ? tr('ebst.luA', { h: heureTr(stats.at) }) : '';
  return (
    <div className="ebst" data-ebst="" data-ebst-vue-active={vue} data-ebst-periode-active={jours}>
      {filtres}
      {corps}
      {serveurActif && SERVEUR_VUES.has(vue) && !ferme ? (
        <div className="ebt-pied ebst-source" data-ebst-source={stats && stats.at ? stats.at : ''}>
          {[nomServeur ? tr('ebst.compteLu', { c: nomServeur }) : '', source].filter(Boolean).join(' · ')}
          {S.relire && !donnees ? <> · <button type="button" className="ebt-lien" disabled={S.lecture} onClick={S.relire}>{tr('ebst.relire')}</button></> : null}
        </div>) : null}
    </div>
  );
}
const nomCategorie = (id, categories) => { for (const c of categories.values()) if (c.id === id && c.nom) return c.nom; return tr('ebst.categorie', { id }); };

function BlocOffre({ onVoir }) {
  return (
    <Bloc cle="offre">
      <div className="ebst-offre" data-ebst-offre="">
        <b>{tr('ebst.offre.titre', { prix: monnaie(PRIX_PRO_CENTIMES / 100, 'EUR') })}</b>
        <span>{tr('ebst.offre.phrase')}</span>
        <button type="button" className="ebt-lien" onClick={onVoir}>{tr('ebst.offre.voir')} ›</button>
      </div>
    </Bloc>
  );
}

// ── 1. ENSEMBLE ──────────────────────────────────────────────────────────────
// LE MUR DE STATISTIQUES (src/graphes/Graphes.jsx), réduit à eBay : la courbe, les périodes (mois, année, depuis le début, dates), les
// marques, tailles, prix, délais, pays… `vendu` : les lignes « vendu » de la coque (la source de Statistiques) ; `undefined` en lecture ·
// `null` pas su (« — ») · `[]` lu : aucune vente eBay ⇒ 0 €.
const GROUPES_EBAY = [['ventes', ['cumul', 'colonnes', 'comparer', 'semaine', 'chaleur', 'annees']], ['articles', ['marque', 'categorie', 'prix', 'delai', 'taille', 'entonnoir', 'cascade']], ['ou', ['pays', 'transporteurs']]];
const BLOCS_EBAY = GROUPES_EBAY.flatMap(([, l]) => l);
function VueEnsemble({ R, vendu, partiel, owner, ferme, aller }) {
  const V = React.useMemo(() => (Array.isArray(vendu) ? vendu.filter((l) => l && l.plateforme === 'eBay') : vendu), [vendu]);
  return (
    <>
      <div className="ebst-mur" data-ebst-mur={V === undefined ? 'lecture' : V === null ? 'pas-su' : String(V.length)}>
        <PorteGraphes place={900} V={V} partiel={partiel} owner={owner} seulSite="eBay" blocs={BLOCS_EBAY} groupes={GROUPES_EBAY} onPrix={aller('ventes')}/>
      </div>
      <PeriodeLue/>
      {R && R.ecartees ? <Conseil cle="ecartees" texte={tr('ebst.c.ecartees', { n: R.ecartees, r: R.raisons.join(', ') })}/> : null}
      {ferme ? <BlocOffre onVoir={() => voirAbonnement()}/> : null}
    </>
  );
}

// Vendu, reçu, bénéfice, commandes et panier de la période (les pilules), puis ce qui manque pour les compter.
function ArgentDeLaPeriode({ R, Rp, aller }) {
  if (!R) return <Attente/>;
  const sansAchat = R.n - R.benefice.k - R.rembourses;
  return (
    <>
      <Tuiles>
        <Tuile cle="ca" n={R.ca} valeur={eurs(R.n ? R.ca : 0)} libelle={tr('ebst.ca')} vari={Rp && Rp.n ? variation(R.ca, Rp.ca) : null} sous={tr('ebst.surCommandes', { n: R.n })}/>
        <Tuile cle="recu" n={R.recu} valeur={eurs(R.n ? R.recu : 0)} libelle={tr('ebst.recu')} sous={tr('ebst.recuSous')}/>
        <Tuile cle="benefice" n={R.benefice.v} valeur={eurs(R.benefice.v)} libelle={tr('ebst.benefice')} vari={Rp && Rp.benefice.v != null && R.benefice.v != null ? variation(R.benefice.v, Rp.benefice.v) : null} sous={R.benefice.v == null && !R.n ? '' : tr('ebst.surK', { k: R.benefice.k, n: R.n })}/>
        <Tuile cle="commandes" n={R.n} valeur={nb(R.n)} libelle={tr('ebst.commandes')} vari={Rp && Rp.n ? variation(R.n, Rp.n) : null}/>
        <Tuile cle="panier" n={R.panier} valeur={eurs(R.panier)} libelle={tr('ebst.panier')} vari={Rp && Rp.panier != null && R.panier != null ? variation(R.panier, Rp.panier) : null}/>
      </Tuiles>
      {sansAchat > 0 ? <Conseil cle="achat" texte={tr('ebst.c.achat', { n: sansAchat })} geste={tr('ebst.g.commandes')} onClick={aller('ventes')}/> : null}
      {R.benefice.v != null && R.pub.v > 0 ? <Conseil cle="pub" texte={tr('ebst.c.pubComptee', { v: eurs(R.pub.v) })}/> : null}
      {R.rembourses ? <Conseil cle="rembourse" texte={tr('ebst.c.rembourse', { n: R.rembourses })} geste={tr('ebst.g.retours')} onClick={aller('retours')}/> : null}
      {R.ecartees ? <Conseil cle="ecartees" texte={tr('ebst.c.ecartees', { n: R.ecartees, r: R.raisons.join(', ') })}/> : null}
      {R.pub.k < R.n && R.n ? <Conseil cle="versements" texte={tr('ebst.c.versements', { n: R.n - R.pub.k })} geste={tr('ebst.g.argent')} onClick={aller('argent')}/> : null}
    </>
  );
}

// ── 2. TRAFIC ────────────────────────────────────────────────────────────────
function VueTrafic({ stats, S, onReconnecter, aller }) {
  const [tri, setTri] = React.useState('impressions');
  if (stats === undefined) return <Attente/>;
  if (!stats || stats.ok === false) return <Bloc><PasSu d={stats} onReconnecter={onReconnecter} onRelire={S.relire}/></Bloc>;
  const t = totalTrafic(stats.trafic), tp = totalTrafic(stats.precedent);
  const an = annoncesTrafic(stats.annonces);
  if (!t) return <Bloc><PasSu d={stats.trafic} onReconnecter={onReconnecter} onRelire={S.relire}/></Bloc>;
  const v = (k) => (tp && !tp.partiel && !t.partiel ? variation(t[k], tp[k]) : null);
  const src = sourcesTrafic(t);
  const lignes = an ? [...an.lignes].sort((x, y) => (y[tri] ?? -1) - (x[tri] ?? -1)).slice(0, 50) : [];
  const pts = stats.trafic.lignes.map((l) => ({ cle: String(l.cle), lib: dateTr(l.cle + 'T12:00:00Z', { day: 'numeric', month: 'short' }), v: l.vues }));
  const au = t.partiel ? tr('ebst.auMoins') + ' ' : '';
  return (
    <>
      <Tuiles>
        <Tuile cle="impressions" n={t.impressions} valeur={au + nb(t.impressions)} libelle={tr('ebst.t.impressions')} vari={v('impressions')}/>
        <Tuile cle="vues" n={t.vues} valeur={au + nb(t.vues)} libelle={tr('ebst.t.vues')} vari={v('vues')}/>
        <Tuile cle="clic" n={t.tauxClic} valeur={pct(t.tauxClic)} libelle={tr('ebst.t.clic')} sous={tr('ebst.t.clicSous')}/>
        <Tuile cle="conversion" n={t.conversion} valeur={pct(t.conversion)} libelle={tr('ebst.t.conversion')} sous={tr('ebst.t.conversionSous')}/>
        <Tuile cle="ventes" n={t.ventes} valeur={au + nb(t.ventes)} libelle={tr('ebst.t.ventes')} vari={v('ventes')}/>
      </Tuiles>
      {an && an.sansVente ? <Conseil cle="sansvente" texte={tr('ebst.c.sansVente', { n: an.sansVente })} geste={tr('ebst.g.analyse')} onClick={aller('analyse')}/> : null}
      {an && an.jamaisVues ? <Conseil cle="jamaisvues" texte={tr('ebst.c.jamaisVues', { n: an.jamaisVues })} geste={tr('ebst.g.promo')} onClick={aller('promo')}/> : null}
      <Bloc titre={tr('ebst.t.parJour')} cle="trafic-jours"><Histo cle="vues" points={pts} libelle={tr('ebst.t.vues')}/></Bloc>
      <Bloc titre={tr('ebst.t.sources')} cle="sources" pied={<Pourquoi libelle={tr('ebst.pourquoi')}>{tr('ebst.pq.sources')}</Pourquoi>}>
        {src ? <Classement cle="sources" lignes={src} valeur={(l) => l.v || 0} format={nb} nom={(l) => tr('ebst.src.' + l.cle)} detail={(l) => pct(l.part)}/> : <p className="ebst-vide">{tr('ebst.rien')}</p>}
      </Bloc>
      <Bloc titre={tr('ebst.t.parAnnonce')} cle="annonces" pied={tr('ebst.t.top', { n: lignes.length, total: an ? an.lignes.length : 0 })}>
        <RangeePilules defile libelle={tr('ebst.trier')}>{['impressions', 'vues', 'tauxClic', 'conversion', 'ventes'].map((k) => <Pilule key={k} actif={tri === k} onClick={() => setTri(k)} attrs={{ 'data-ebst-tri': k }}>{tr('ebst.tri.' + k)}</Pilule>)}</RangeePilules>
        <div className="ebst-defile"><table className="ebst-table ebst-table-annonces">
          <thead><tr><th scope="col">{tr('ebst.annonce')}</th><th scope="col">{tr('ebst.tri.impressions')}</th><th scope="col">{tr('ebst.tri.vues')}</th><th scope="col">{tr('ebst.tri.tauxClic')}</th><th scope="col">{tr('ebst.tri.conversion')}</th><th scope="col">{tr('ebst.tri.ventes')}</th></tr></thead>
          <tbody>{lignes.map((l) => <tr key={l.itemId} data-ebst-annonce={l.itemId}><th scope="row">{l.titre || l.itemId}</th><td>{nb(l.impressions)}</td><td>{nb(l.vues)}</td><td>{pct(l.tauxClic)}</td><td>{pct(l.conversion)}</td><td>{nb(l.ventes)}</td></tr>)}</tbody>
        </table></div>
      </Bloc>
    </>
  );
}

// ── 3. VENTES ────────────────────────────────────────────────────────────────
function VueVentes({ L, B, pas, setPas, annonces, stats, categories, aller }) {
  const [axe, setAxe] = React.useState('categorie');
  const pts = (serie(L, B.de, B.a, B.jours > 90 ? 'mois' : pas, 'n') || []).map((c) => ({ cle: String(c.de), lib: jourCourt(c.de), v: c.v }));
  const groupes = (parAxe(L, axe, B.de, B.a) || []).slice(0, 10);
  const top = (parAxe(L, 'article', B.de, B.a) || []).filter((g) => g.cle).slice(0, 10);
  const g = grilleHeures(L, B.de, B.a);
  const debuts = React.useMemo(() => (Array.isArray(annonces) ? debutsEbay([{ items: annonces }]) : null), [annonces]);
  const d = delaiAvantVente(L, debuts, B.de, B.a);
  const st = stockStats(annonces, L, { de: B.de, a: B.a });
  const an = stats && stats.ok !== false ? annoncesTrafic(stats.annonces) : null;
  const nomG = (l) => (!l.cle ? tr('ebst.pasLu') : axe === 'pays' ? nomPays(l.cle) : axe === 'categorie' ? nomCategorie(l.cle, categories) : l.cle);
  return (
    <>
      <Tuiles>
        <Tuile cle="delai" n={d ? d.mediane : null} valeur={d && d.mediane != null ? tr('ebst.jours', { n: nombre(d.mediane, { maximumFractionDigits: 1 }) }) : '—'} libelle={tr('ebst.delai')} sous={d ? (d.mediane == null ? tr('ebst.peu', { k: d.nDelai, min: MIN_TAUX }) : tr('ebst.surK', { k: d.nDelai, n: d.n })) : tr('ebst.annoncesPasLues')}/>
        <Tuile cle="taux" n={st ? st.tauxVente : null} valeur={st ? pct(st.tauxVente) : '—'} libelle={tr('ebst.tauxVente')} sous={tr('ebst.tauxVenteSous')}/>
        <Tuile cle="sansvente" n={an ? an.sansVente : null} valeur={an ? nb(an.sansVente) : '—'} libelle={tr('ebst.sansVente')} sous={an ? '' : tr('ebst.traficPasLu')}/>
      </Tuiles>
      {an && an.sansVente ? <Conseil cle="sansvente2" texte={tr('ebst.c.sansVente', { n: an.sansVente })} geste={tr('ebst.g.analyse')} onClick={aller('analyse')}/> : null}
      <Bloc titre={tr('ebst.ventes.rythme')} cle="rythme">
        {B.jours <= 90 ? <RangeePilules libelle={tr('ebst.pas')}>{['jour', 'semaine', 'mois'].map((p) => <Pilule key={p} actif={p === pas} onClick={() => setPas(p)}>{tr('ebst.pas.' + p)}</Pilule>)}</RangeePilules> : null}
        <Histo cle="n" points={pts} libelle={tr('ebst.commandes')}/>
      </Bloc>
      <Bloc titre={tr('ebst.ventes.par')} cle="axes">
        <RangeePilules libelle={tr('ebst.ventes.par')}>{['categorie', 'marque', 'pays'].map((k) => <Pilule key={k} actif={axe === k} onClick={() => setAxe(k)} attrs={{ 'data-ebst-axe': k }}>{tr('ebst.axe.' + k)}</Pilule>)}</RangeePilules>
        <Classement cle={axe} lignes={groupes} nom={nomG} detail={(l) => tr('ebst.nCmd', { n: l.n })}/>
      </Bloc>
      <Bloc titre={tr('ebst.ventes.meilleures')} cle="meilleures"><Classement cle="top" lignes={top} nom={(l) => l.titre || l.cle} detail={(l) => tr('ebst.nCmd', { n: l.n })}/></Bloc>
      <Bloc titre={tr('ebst.ventes.chaleur')} cle="chaleur" pied={tr('ebst.ventes.chaleurPied')}>{g && g.n ? <Chaleur g={g}/> : <p className="ebst-vide">{tr('ebst.aucuneVente')}</p>}</Bloc>
    </>
  );
}

// ── 4. ARGENT ────────────────────────────────────────────────────────────────
function VueArgent({ R, Rp, L, B, pub, relirePub, hors, onReconnecter, aller }) {
  const sp = sponsorisation(pub, L);
  const fh = fraisHorsVente(hors);
  const parArt = (parAxe(L, 'article', B.de, B.a) || []).filter((g) => g.cle && g.benefice != null).sort((x, y) => y.benefice - x.benefice).slice(0, 10);
  const partFrais = R && R.ca > 0 ? Math.round((R.frais / R.ca) * 1000) / 10 : null;
  return (
    <>
      {R ? <ArgentDeLaPeriode R={R} Rp={Rp} aller={aller}/> : null}
      <Tuiles>
        <Tuile cle="frais" n={R ? R.frais : null} valeur={eurs(R ? R.frais : null)} libelle={tr('ebst.a.frais')} sous={partFrais != null ? tr('ebst.a.fraisPart', { p: pct(partFrais) }) : ''}/>
        <Tuile cle="pub" n={R ? R.pub.v : null} valeur={eurs(R ? R.pub.v : null)} libelle={tr('ebst.a.pubCmd')} sous={R ? tr('ebst.surK', { k: R.pub.k, n: R.n }) : ''}/>
        <Tuile cle="rembourse" n={R ? R.rembourses : null} valeur={nb(R ? R.rembourses : null)} libelle={tr('ebst.a.rembourses')}/>
      </Tuiles>
      <Bloc titre={tr('ebst.a.sponso')} cle="sponso" pied={<Pourquoi libelle={tr('ebst.pourquoi')}>{tr('ebst.pq.roas')}</Pourquoi>}>
        {pub === undefined ? <Attente/> : !sp ? <PasSu d={pub} onReconnecter={onReconnecter} onRelire={relirePub}/> : (
          <>
            <Tuiles>
              <Tuile cle="cout" n={sp.cout} valeur={eurs(sp.cout)} libelle={tr('ebst.a.cout')}/>
              <Tuile cle="generees" n={sp.ventes} valeur={(sp.partiel ? tr('ebst.auMoins') + ' ' : '') + eurs(sp.ventes)} libelle={tr('ebst.a.generees')} sous={tr('ebst.surK', { k: sp.lues, n: sp.commandes })}/>
              <Tuile cle="roas" n={sp.roas} valeur={sp.roas == null ? '—' : nombre(sp.roas, { maximumFractionDigits: 2 })} libelle={tr('ebst.a.roas')} sous={tr('ebst.a.roasSous')}/>
            </Tuiles>
            {sp.cout > 0 ? <Conseil cle="promo" texte={sp.roas != null && sp.roas < 5 ? tr('ebst.c.roasBas', { r: nombre(sp.roas, { maximumFractionDigits: 1 }) }) : tr('ebst.c.roas')} geste={tr('ebst.g.promo')} onClick={aller('promo')}/> : null}
          </>)}
      </Bloc>
      <Bloc titre={tr('ebst.a.hors')} cle="hors">
        {fh === undefined ? <Attente/> : !fh ? <PasSu d={{ reason: 'pas-su' }}/> : fh.types.length ? <Classement cle="hors" lignes={fh.types} valeur={(l) => l.v} nom={(l) => nomFrais(l.type)}/> : <p className="ebst-vide">{tr('ebst.rien')}</p>}
        {fh && fh.autres.length ? <p className="ebst-vide">{tr('ebst.autresDevises', { d: fh.autres.join(', ') })}</p> : null}
      </Bloc>
      <Bloc titre={tr('ebst.a.parArticle')} cle="parart" pied={tr('ebst.a.parArticlePied')}>
        <Classement cle="benef" lignes={parArt} valeur={(l) => l.benefice} nom={(l) => l.titre || l.cle}/>
      </Bloc>
      <Conseil cle="versements2" texte={tr('ebst.c.versementsVoir')} geste={tr('ebst.g.argent')} onClick={aller('argent')}/>
    </>
  );
}

// ── 5. STOCK ─────────────────────────────────────────────────────────────────
function VueStock({ annonces, L, B, achatDe, maintenant, aller }) {
  const st = stockStats(annonces, L, { de: B.de, a: B.a, maintenant, achatDe });
  if (st === undefined) return <Attente/>;
  if (!st) return <Bloc><PasSu d={{ reason: 'pas-su' }}/><p className="ebst-vide">{tr('ebst.annoncesPasLues')}</p></Bloc>;
  const s = st.dort.seuils;
  return (
    <>
      <Tuiles>
        <Tuile cle="enligne" n={st.enLigne} valeur={nb(st.enLigne)} libelle={tr('ebst.s.enLigne')}/>
        <Tuile cle="jours" n={st.joursStock} valeur={st.joursStock == null ? '—' : tr('ebst.jours', { n: st.joursStock })} libelle={tr('ebst.s.joursStock')} sous={st.joursStock == null ? tr('ebst.peu', { k: st.vendues, min: MIN_TAUX }) : tr('ebst.s.repere')}/>
        <Tuile cle="ruptures" n={st.ruptures.length} valeur={nb(st.ruptures.length)} libelle={tr('ebst.s.ruptures')}/>
        <Tuile cle="taux" n={st.tauxVente} valeur={pct(st.tauxVente)} libelle={tr('ebst.tauxVente')} sous={tr('ebst.tauxVenteSous')}/>
      </Tuiles>
      {s[90].n ? <Conseil cle="dort" texte={tr('ebst.c.dort', { n: s[90].n })} geste={tr('ebst.g.annonces')} onClick={aller('annonces')}/> : null}
      {st.ruptures.length ? <Conseil cle="rupture" texte={tr('ebst.c.rupture', { n: st.ruptures.length })} geste={tr('ebst.g.annonces')} onClick={aller('annonces')}/> : null}
      <Bloc titre={tr('ebst.s.dort')} cle="dort" pied={tr('ebst.s.dortPied', { k: st.dort.datesConnues, n: st.dort.total })}>
        <Classement cle="dort" lignes={[30, 60, 90].map((j) => ({ cle: j, n: s[j].n, valeur: s[j].valeur, nCout: s[j].nCout, cout: s[j].cout }))} valeur={(l) => l.n} format={nb}
          nom={(l) => tr('ebst.s.plusDe', { j: l.cle })} detail={(l) => tr('ebst.s.valeur', { v: eurs(l.valeur) }) + (l.nCout ? ' · ' + tr('ebst.s.cout', { v: eurs(l.cout), k: l.nCout }) : '')}/>
      </Bloc>
    </>
  );
}

// ── 6. ACHETEURS ─────────────────────────────────────────────────────────────
function VueAcheteurs({ L, B, aller }) {
  const a = acheteursStats(L, B.de, B.a);
  const pays = (parAxe(L, 'pays', B.de, B.a) || []).slice(0, 10);
  if (!a) return <Attente/>;
  return (
    <>
      <Tuiles>
        <Tuile cle="total" n={a.total} valeur={nb(a.total)} libelle={tr('ebst.b.total')} sous={a.sansId ? tr('ebst.b.sansId', { n: a.sansId }) : ''}/>
        <Tuile cle="nouveaux" n={a.nouveaux} valeur={nb(a.nouveaux)} libelle={tr('ebst.b.nouveaux')}/>
        <Tuile cle="revenus" n={a.revenus} valeur={nb(a.revenus)} libelle={tr('ebst.b.revenus')} sous={tr('ebst.b.revenusSous')}/>
        <Tuile cle="plusieurs" n={a.plusieurs} valeur={nb(a.plusieurs)} libelle={tr('ebst.b.plusieurs')}/>
      </Tuiles>
      <Conseil cle="fiches" texte={tr('ebst.c.fiches')} geste={tr('ebst.g.acheteurs')} onClick={aller('clients')}/>
      <Bloc titre={tr('ebst.b.pays')} cle="pays"><Classement cle="pays" lignes={pays} valeur={(l) => l.n} format={nb} nom={(l) => (l.cle ? nomPays(l.cle) : tr('ebst.pasLu'))} detail={(l) => eurs(l.ca)}/></Bloc>
    </>
  );
}

// ── 7. SERVICE ───────────────────────────────────────────────────────────────
const NIVEAU = { TOP_RATED: 'ebst.niv.top', ABOVE_STANDARD: 'ebst.niv.dessus', BELOW_STANDARD: 'ebst.niv.dessous' };
function VueService({ L, B, retours, sante, evaluations, litiges, onReconnecter, aller }) {
  const rs = retoursStats(retours && retours.ok !== false ? retours.retours : (retours === undefined ? undefined : null), L, B.de, B.a);
  const niv = sante && sante.ok !== false && sante.niveau && !sante.niveau.ko ? sante.niveau : null;
  const ev = evaluations && evaluations.ok !== false ? evaluations : null;
  const nLit = litiges && litiges.ok !== false && ['paiement', 'reclamations', 'cas'].every((k) => Array.isArray(litiges[k])) ? ['paiement', 'reclamations', 'cas'].reduce((s, k) => s + litiges[k].length, 0) : null;   // une partie pas lue ⇒ « — », jamais un compte partiel
  return (
    <>
      <Tuiles>
        <Tuile cle="niveau" n={niv ? niv.niveau : null} valeur={niv && niv.niveau ? tr(NIVEAU[niv.niveau] || 'ebst.niv.pas') : '—'} libelle={tr('ebst.sv.niveau')} sous={niv && niv.prevu && niv.prevu !== niv.niveau ? tr('ebst.sv.prevu', { n: tr(NIVEAU[niv.prevu] || 'ebst.niv.pas') }) : ''}/>
        <Tuile cle="retours" n={rs ? rs.taux : null} valeur={rs ? (rs.taux == null ? nb(rs.n) : pct(rs.taux)) : '—'} libelle={rs && rs.taux == null ? tr('ebst.sv.retoursN') : tr('ebst.sv.retours')} sous={rs ? tr('ebst.surCommandes', { n: rs.commandes }) : ''}/>
        <Tuile cle="litiges" n={nLit} valeur={nb(nLit)} libelle={tr('ebst.sv.litiges')}/>
        <Tuile cle="note" n={ev ? ev.pourcent : null} valeur={ev && ev.pourcent != null ? pct(ev.pourcent) : '—'} libelle={tr('ebst.sv.note')} sous={ev && ev.score != null ? tr('ebst.sv.score', { n: nombre(ev.score) }) : ''}/>
      </Tuiles>
      {niv && niv.niveau === 'BELOW_STANDARD' ? <Conseil cle="niveau" texte={tr('ebst.c.niveauBas')} geste={tr('ebst.g.analyse')} onClick={aller('analyse')}/> : niv ? <Conseil cle="niveau" texte={tr('ebst.c.niveau')} geste={tr('ebst.g.analyse')} onClick={aller('analyse')}/> : null}
      {nLit ? <Conseil cle="litiges" texte={tr('ebst.c.litiges', { n: nLit })} geste={tr('ebst.g.sante')} onClick={aller('sante')}/> : null}
      <Bloc titre={tr('ebst.sv.criteres')} cle="criteres" pied={niv && niv.evalueLe ? tr('ebst.sv.evalue', { d: dateTr(niv.evalueLe, { day: 'numeric', month: 'long' }) }) : tr('ebst.sv.envoiPied')}>
        {sante === undefined ? <Attente/> : !niv ? <PasSu d={sante && sante.niveau && sante.niveau.ko ? sante.niveau : sante} onReconnecter={onReconnecter}/> : niv.metriques.length ? (
          <ul className="ebst-criteres">{niv.metriques.map((m) => <li key={m.cle} data-ebst-critere={m.cle}><span>{m.nom || m.cle}</span><b>{m.valeur == null ? '—' : typeof m.valeur === 'number' ? nombre(m.valeur, { maximumFractionDigits: 2 }) : String(m.valeur)}</b>{m.seuil != null ? <small>{tr('ebst.sv.seuil', { s: typeof m.seuil === 'number' ? nombre(m.seuil, { maximumFractionDigits: 2 }) : String(m.seuil) })}</small> : null}</li>)}</ul>
        ) : <p className="ebst-vide">{tr('ebst.sv.pasEvalue')}</p>}
      </Bloc>
      <Bloc titre={tr('ebst.sv.motifs')} cle="motifs">
        {retours === undefined ? <Attente/> : !rs ? <PasSu d={retours} onReconnecter={onReconnecter}/> : <Classement cle="motifs" lignes={rs.motifs} valeur={(l) => l.n} format={nb} nom={(l) => (l.motif ? nomMotif(l.motif) : tr('ebst.pasLu'))}/>}
      </Bloc>
      <Bloc titre={tr('ebst.sv.evaluations')} cle="evaluations" pied={tr('ebst.sv.evalPied')}>
        {evaluations === undefined ? <Attente/> : !ev ? <PasSu d={evaluations} onReconnecter={onReconnecter}/> : (
          <Classement cle="eval" lignes={[['positives', ev.an.positives], ['neutres', ev.an.neutres], ['negatives', ev.an.negatives]].map(([k, v]) => ({ cle: k, v }))} valeur={(l) => l.v} format={nb} nom={(l) => tr('ebst.sv.' + l.cle)}/>)}
      </Bloc>
    </>
  );
}

// ── 8. OFFRES ────────────────────────────────────────────────────────────────
function VueOffres({ stats, L, B, onReconnecter, aller }) {
  if (stats === undefined) return <Attente/>;
  const o = offresStats(stats && stats.ok !== false ? stats.offres : null, L, B.de, B.a);
  return (
    <>
      <Tuiles>
        <Tuile cle="taux" n={o.taux} valeur={pct(o.taux)} libelle={tr('ebst.o.taux')} sous={o.lu ? (o.taux == null ? tr('ebst.peu', { k: o.tranchees, min: MIN_TAUX }) : tr('ebst.o.surTranchees', { k: o.acceptees, n: o.tranchees })) : ''}/>
        <Tuile cle="remise" n={o.remise} valeur={pct(o.remise)} libelle={tr('ebst.o.remise')} sous={o.kRemise ? tr('ebst.o.surAcceptees', { k: o.kRemise }) : ''}/>
        <Tuile cle="recues" n={o.recues} valeur={nb(o.recues)} libelle={tr('ebst.o.recues')} sous={o.complet === false ? tr('ebst.o.incomplet') : ''}/>
        <Tuile cle="parOffre" n={o.ventesParOffre} valeur={pct(o.ventesParOffre)} libelle={tr('ebst.o.ventesParOffre')} sous={o.ventesParOffre == null ? tr('ebst.peu', { k: o.lusOffre, min: MIN_TAUX }) : ''}/>
      </Tuiles>
      {!o.lu ? <Bloc><PasSu d={stats && stats.ok !== false ? stats.offres : stats} onReconnecter={onReconnecter}/></Bloc> : null}
      <Conseil cle="offres" texte={o.remise != null && o.remise > 15 ? tr('ebst.c.remiseHaute', { p: pct(o.remise) }) : tr('ebst.c.offres')} geste={tr('ebst.g.auto')} onClick={aller('auto')}/>
    </>
  );
}
