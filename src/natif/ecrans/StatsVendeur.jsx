// ════════════════════════════════════════════════════════════════════════════
//  MES CHIFFRES (19 déc. 2026, lot stats-vendeur) — Argent → Statistiques → « Mes chiffres », téléphone et ordinateur.
//  Julien : « améliore tout ce qui est statistique chez l'utilisateur : paniers moyens, délai de vente, toutes les
//  statistiques intéressantes ; bien relier les achats ; de beaux filtres ; pareil sur iPhone et ordi ».
//  UNE page plein écran (portail, retour = geste « retour » du téléphone, Échap) :
//    · en haut, collés : la période (Jour · Semaine · Mois · Année · Dates) et les filtres en puces (Site, Compte, Marque,
//      Taille, Prix, Statut) — les puces et les feuilles des statuts d'Annonces, Ventes, Achats (`stc-*`, #2274) ;
//    · le grand chiffre (vendu, ventes finalisées), ses 12 mois en bâtons, puis des cases : chaque nombre se TOUCHE et
//      ouvre la liste des articles qui le font (§2.7 : un chiffre qu'on ne peut pas vérifier est invendable) ;
//    · ce qui marche (marque, taille, prix, site, compte), quand je vends, où je vends, offres, favoris, après un
//      message aux favoris, après une republication ou une baisse, messages, objectif du mois, puis les articles :
//      achat → vente → bénéfice → jours en ligne, « Relier » sur ceux qui ne le sont pas (SON toucher).
//  AUCUNE RÈGLE ICI : tout vient de src/statsVendeur.js (pur, audité) sur les lignes de leurs propriétaires.
//  Chaque valeur porte un data-* pour le banc (scripts/bancs/stats-vendeur.cjs).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { createPortal } from 'react-dom';
import { tr, nombre, localeCourante, date as dateLoc } from '../../i18n/index.js';
import { montant } from '../../format.js';
import { Pourquoi, Feuille } from '../index.js';
import { GrandChiffre, Lab } from '../v4.jsx';
import { LogoSite } from '../LogoSite.jsx';
import { IconeV3 } from '../v3.jsx';
import { portailNatif } from '../outils.js';
import { FermeAuRetourUi, retourDisponible } from '../../ui/retour.jsx';
import * as S from '../../statsVendeur.js';
import { TRANCHES_PRIX, tauxVenteMois } from '../../statsVentes.js';
import { venteParOffre } from '../../statsOffres.js';
import { lireOffresTxn, lireEnvoisFavoris, lireJournalGestes, evenementsRepublication, lireConversations } from '../../statsVendeurLecture.js';
import { statsAutomatismes, PERIODES_AUTO, cleCompteAuto } from '../../statsAutomatismes.js';
import { lireGestesAutomatismes, lireBaissesRegle, lireReponsesIA } from '../../statsVendeurLecture.js';
import { lireSaisieObjectif, objectifAEnregistrer, progressionObjectif, resteObjectif } from '../../objectifMois.js';
import { BilanPartage } from '../BilanPartage.jsx';   // (22 déc., bilan-vacances) « Partager mon mois »
import { demandeValide, CLE_BILAN_OUVRIR } from '../../bilanMoisPartage.js';   // (22 déc.) « une fois par mois » : la demande d'Aujourd'hui
import { BlocChaleur, BlocCascade, BlocDelai } from '../../graphes/Graphes.jsx';   // (26 déc.) les graphiques, sur les articles FILTRÉS
import '../v4-argent.css';

const Z_PAGE = 18000;
const CLE_FILTRES = 'vrm_svd_filtres';   // commodité de CET appareil : la période et les filtres retrouvés
const LOGO = { Vinted: 'vinted', Leboncoin: 'leboncoin', eBay: 'ebay', Vestiaire: 'vestiaire' };
const eur = (v) => (v == null ? '—' : montant(v, { centimes: Math.abs(v) >= 100 ? 'jamais' : 'auto' }));
const cts = (v) => (v == null || !Number.isFinite(Number(v)) ? '' : String(Math.round(Number(v) * 100)));
const separer = (t) => { const m = /^(.*?)[\s\u00a0\u202f]*€$/.exec(String(t)); return m ? [m[1], '€'] : [String(t), '']; };
const jours = (j) => (j == null ? '—' : tr('svd.jours', { n: nombre(j, { maximumFractionDigits: 1 }) }));
const pct = (p) => (p == null ? '—' : nombre(p, { maximumFractionDigits: 1 }) + '\u00a0%');
const duree = (min) => (min == null ? '—' : min < 60 ? tr('svd.min', { n: min }) : min < 48 * 60 ? tr('svd.h', { n: Math.round(min / 60) }) : jours(Math.round(min / 144) / 10));
const nomPays = (cc) => { try { const n = new Intl.DisplayNames([localeCourante()], { type: 'region' }).of(cc); return n && n !== cc ? n : cc; } catch (_) { return cc; } };
const nomCompte = (k) => { const [p, c] = String(k).split('|'); return c ? (p === 'Vinted' ? c : `${p} · ${c.length > 12 ? '…' + c.slice(-4) : c}`) : p; };
const lireFiltres = () => { try { const o = JSON.parse(localStorage.getItem(CLE_FILTRES) || 'null'); return o && typeof o === 'object' ? o : {}; } catch (_) { return {}; } };
const nomAxe = (axe, k) => (axe === 'compte' ? nomCompte(k) : axe === 'pays' ? nomPays(k) : axe === 'prix' ? libPrix(k) : k);
const libPrix = (k) => { const i = TRANCHES_PRIX.findIndex((t) => t[2] === k); return i < 0 ? k : tr('svd.prix.' + i); };
const JOURS_SEM = (i) => dateLoc(new Date(2024, 0, 1 + i), { weekday: 'short' }).replace(/\.$/, '') || String(i);   // le 1er janv. 2024 est un lundi : i = 0 lundi

// ── Une case : un nombre, son libellé, sa couverture ; toute la case se touche (≥ 96 px) et ouvre la liste. ──
function Case({ k, lib, val, sous = '', etat = 'lu', onClick = null, attrs = null, bon = false }) {
  const [c, u] = val == null ? ['—', ''] : separer(val);
  const Corps = (
    <>
      <span className="svd-case-lib">{lib}</span>
      <span className={'svd-case-val' + (val == null ? ' is-inconnu' : '') + (bon ? ' is-bon' : '')}>
        {etat === 'lecture' ? <span className="svd-os" aria-hidden="true"/> : <>{c}{u ? <small>{u}</small> : null}</>}
      </span>
      <span className="svd-case-sous">{etat === 'lecture' ? '' : sous || '\u00a0'}</span>
    </>
  );
  const a = { 'data-svd-case': k, 'data-svd-etat': etat, ...(attrs || {}) };
  return onClick ? <button type="button" className="svd-case" onClick={onClick} {...a}>{Corps}</button> : <div className="svd-case" {...a}>{Corps}</div>;
}

// ── Des bâtons verticaux (une série, une teinte ; le choisi à l'encre) ; toucher/survol = la valeur dans un emplacement fixe. ──
// La clé d'un bâton : son mois (de), son jour (i) ou son heure (h), jamais sa place.
const cleBaton = (b) => String(b.de ?? b.i ?? b.h ?? b.lettre);
function Batons({ k, serie, lib, valeur = (x) => x.v, titre = (x) => '', hachure = () => false, on = () => false, hauteur = 120, attrs = null }) {
  const [i, setI] = React.useState(null);
  const L = Array.isArray(serie) ? serie : [];
  const vals = L.map((x) => { const v = valeur(x); return v == null ? null : Number(v); });
  const max = Math.max(0, ...vals.filter((v) => v != null));
  const x = i != null ? L[i] : null;
  const ligne = x ? titre(x) : '';
  return (
    <div className="svd-batons" data-svd-batons={k} data-svd-valeurs={vals.map((v) => (v == null ? '' : String(Math.round(v * 100)))).join(',')} {...(attrs || {})}>
      <div className="svd-batons-ligne" aria-live="polite">{ligne || '\u00a0'}</div>
      <div className="svd-batons-zone" style={{ height: hauteur }} role="img" aria-label={lib} onPointerLeave={() => setI(null)}>
        {L.map((b, j) => {
          const v = vals[j];
          const h = v == null || !(max > 0) ? 0 : Math.max(v > 0 ? 3 : 0, Math.round((v / max) * (hauteur - 4)));
          return (
            <button key={cleBaton(b)} type="button" className={'svd-baton' + (on(b, j) ? ' on' : '') + (i === j ? ' is-touche' : '')} aria-label={titre(b)}
              onPointerEnter={() => setI(j)} onFocus={() => setI(j)} onBlur={() => setI(null)} onClick={() => setI(j)}>
              <i className={hachure(b) ? 'is-partiel' : ''} style={{ height: h }}/>
            </button>
          );
        })}
      </div>
      <div className="svd-batons-axe" aria-hidden="true">{L.map((b) => <span key={cleBaton(b)}>{b.lettre || ''}</span>)}</div>
    </div>
  );
}

// ── Des rangs : nom, valeur, piste fine (le premier à l'encre) ; une rangée se touche et ouvre SA liste. ──
function Rangs({ k, groupes, max, nom, val, sous = null, onRang = null, premier = null, logo = null }) {
  return (
    <div className="svd-rangs" data-svd-rangs={k}>
      {groupes.map((g, i) => {
        const p = max > 0 ? Math.max(2, Math.round((g.mesure / max) * 100)) : 0;
        const corps = (
          <>
            <span className="svd-rang-nom">{logo ? logo(g) : null}<span>{nom(g)}</span></span>
            <span className="svd-rang-val">{val(g)}</span>
            {sous ? <span className="svd-rang-sous">{sous(g)}</span> : null}
            <span className="svd-rang-piste" aria-hidden="true"><i style={{ width: p + '%' }}/></span>
          </>
        );
        const a = { 'data-svd-rang': g.k, 'data-svd-rang-n': String(g.n == null ? '' : g.n), 'data-svd-rang-v': g.ca == null ? '' : cts(g.ca) };
        const cls = 'svd-rang' + ((premier ? premier === g.k : i === 0) ? ' is-on' : '');
        return onRang ? <button key={g.k} type="button" className={cls} onClick={() => onRang(g)} {...a}>{corps}</button> : <div key={g.k} className={cls} {...a}>{corps}</div>;
      })}
    </div>
  );
}

// ── Une puce de filtre : « Marque » ou la valeur choisie ; ouvre la feuille des choix (une rangée chacun, son nombre). ──
function PuceFiltre({ k, lib, valeur, choix, onChange, nomDe = (x) => x }) {
  const [ouvert, setOuvert] = React.useState(false);
  const actif = !!valeur && valeur !== 'tous';
  const titre = actif ? nomDe(valeur) : lib;
  return (
    <>
      <button type="button" className="stc-puce svd-puce" role="radio" aria-checked={actif ? 'true' : 'false'} aria-haspopup="dialog"
        aria-label={lib + (actif ? ' : ' + titre : '')} onClick={() => setOuvert(true)} data-svd-filtre={k} data-svd-filtre-v={valeur || ''}>
        <span className="stc-puce-lib">{titre}</span>
        <svg className="svd-puce-chevron" width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </button>
      <Feuille ouverte={ouvert} onFermer={() => setOuvert(false)} titre={lib} detente="moitie" detentes={['moitie', 'pleine']} z={Z_PAGE + 1000} attrs={{ 'data-svd-feuille-filtre': k }}>
        <div className="stc-liste" role="radiogroup" aria-label={lib}>
          {[{ k: '', n: null, tous: true }, ...(choix || [])].map((o) => (
            <button key={o.k || '_'} type="button" role="radio" aria-checked={(valeur || '') === o.k ? 'true' : 'false'} className="stc-rangee"
              onClick={() => { setOuvert(false); onChange(o.k); }} data-svd-choix={o.k}>
              <span className="stc-rangee-lib">{o.tous ? tr('svd.tous') : nomDe(o.k)}</span>
              <span className="stc-rangee-n">{o.n == null ? '' : nombre(o.n)}</span>
              <span className="stc-rangee-coche" aria-hidden="true">{(valeur || '') === o.k ? <IconeV3 nom="coche" taille={18}/> : null}</span>
            </button>
          ))}
        </div>
      </Feuille>
    </>
  );
}

// ── Une section : son titre hors de la carte, une phrase (≤ 8 mots), le contenu, « Pourquoi ? » replié. ──
function Bloc({ k, titre, phrase = '', pourquoi = '', children, large = false, attrs = null }) {
  return (
    <section className={'svd-bloc' + (large ? ' is-large' : '')} data-svd-bloc={k} {...(attrs || {})}>
      <Lab>{titre}</Lab>
      <div className="svd-carte">
        {phrase ? <p className="svd-phrase">{phrase}</p> : null}
        {children}
        {pourquoi ? <div className="svd-pq"><Pourquoi>{pourquoi}</Pourquoi></div> : null}
      </div>
    </section>
  );
}

// Lit une source quand le bloc paraît (IntersectionObserver), une fois. `undefined` en cours · `null` pas su · la valeur.
function useQuandVisible(lire, actif = true) {
  const ref = React.useRef(null);
  const [v, setV] = React.useState(undefined);
  React.useEffect(() => {
    if (!actif) return undefined;
    let vivant = true, fait = false;
    const go = () => { if (fait) return; fait = true; Promise.resolve().then(lire).then((x) => { if (vivant) setV(x == null ? null : x); }, () => { if (vivant) setV(null); }); };
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { go(); return () => { vivant = false; }; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: '400px' });
    io.observe(el);
    return () => { vivant = false; io.disconnect(); };
  }, [actif]); // eslint-disable-line react-hooks/exhaustive-deps
  return [v, ref];
}

// ════════════════════════════════════════════════════════════════════════════
export function MesChiffres({ ouverte, onFermer, lignes, releve, extras, stock, benef, objectif = null, vitesse = null, outils = {}, onGo = null, maintenant: mFixe = null }) {
  const [monte, setMonte] = React.useState(!!ouverte);
  React.useEffect(() => { if (ouverte) setMonte(true); }, [ouverte]);
  if (!monte || !ouverte) return null;
  const cible = portailNatif(); if (!cible) return null;
  return createPortal(<PageMesChiffres onFermer={onFermer} lignes={lignes} releve={releve} extras={extras} stock={stock} benef={benef}
    objectif={objectif} vitesse={vitesse} outils={outils} onGo={onGo} mFixe={mFixe}/>, cible);
}

function PageMesChiffres({ onFermer, lignes, releve, extras, stock, benef, objectif, vitesse, outils, onGo, mFixe }) {
  const maintenant = React.useMemo(() => mFixe || Date.now(), [mFixe]);
  const ref = React.useRef(null);
  const f0 = React.useMemo(lireFiltres, []);
  // (22 déc., bilan-vacances) La demande posée par la rangée mensuelle d'Aujourd'hui (src/natif/RappelBilanMois.jsx) : la période
  // « Mois » et la feuille du MOIS DERNIER, une fois (la demande est retirée aussitôt lue).
  const [demBilan] = React.useState(() => { try { return demandeValide(JSON.parse(localStorage.getItem(CLE_BILAN_OUVRIR) || 'null')); } catch (_) { return null; } });
  React.useEffect(() => { if (demBilan) { try { localStorage.removeItem(CLE_BILAN_OUVRIR); } catch (_) {} } }, [demBilan]);
  const [periode, setPeriode] = React.useState(demBilan ? 'mois' : (S.PERIODES_SV.includes(f0.periode) && f0.periode !== 'perso' ? f0.periode : 'mois'));
  const [perso, setPerso] = React.useState(null);
  const [F, setF] = React.useState(() => ({ site: f0.site || '', compte: f0.compte || '', marque: '', taille: '', prix: '', statut: 'tous' }));
  const [axe, setAxe] = React.useState(S.AXES_SV.includes(f0.axe) ? f0.axe : 'marque');
  const [liste, setListe] = React.useState(null);   // { titre, lignes, k }
  const [feuilleDates, setFeuilleDates] = React.useState(false);
  const [plus, setPlus] = React.useState(30);
  const [partage, setPartage] = React.useState(!!demBilan);   // (22 déc.) la feuille « Mon mois avec VRM »
  React.useEffect(() => { try { localStorage.setItem(CLE_FILTRES, JSON.stringify({ periode, site: F.site, compte: F.compte, axe })); } catch (_) {} }, [periode, F.site, F.compte, axe]);
  React.useEffect(() => { const el = ref.current; if (el) { try { el.focus({ preventScroll: true }); } catch (_) {} } }, []);
  const clavier = (e) => { if (e.key === 'Escape' && !retourDisponible() && !liste) { e.stopPropagation(); onFermer(); } };

  // Les articles : `undefined` en lecture (relevé pas encore là), `null` pas su.
  const tous = React.useMemo(() => (lignes === undefined ? undefined : S.articlesVendus(lignes)), [lignes]);
  const b = React.useMemo(() => S.bornesSv(periode, maintenant, perso), [periode, maintenant, perso]);
  const offreTxn = useQuandVisibleSimple(() => (outils.lireTout ? lireOffresTxn(outils) : null));
  const offreDe = React.useCallback((a) => (offreTxn && a.plateforme === 'Vinted' ? offreDeTx(offreTxn, a.id) : null), [offreTxn]);
  const dansP = React.useMemo(() => (Array.isArray(tous) && b ? S.filtrer(tous, { de: b.de, a: b.a }) : tous == null ? tous : null), [tous, b]);
  const filtre = { ...F, de: b ? b.de : null, a: b ? b.a : null };
  const A = React.useMemo(() => (Array.isArray(tous) && b ? S.filtrer(tous, filtre, offreDe) : dansP), [tous, b, F, offreDe]); // eslint-disable-line react-hooks/exhaustive-deps
  const Aprec = React.useMemo(() => (Array.isArray(tous) && b ? S.filtrer(tous, { ...F, de: b.prevDe, a: b.prevA }, offreDe) : null), [tous, b, F, offreDe]);
  const choix = React.useMemo(() => (Array.isArray(dansP) ? S.choixFiltres(dansP) : null), [dansP]);
  const R = React.useMemo(() => (Array.isArray(A) ? S.resume(A) : A), [A]);
  const Rp = React.useMemo(() => (Array.isArray(Aprec) ? S.resume(Aprec) : null), [Aprec]);
  const mois = React.useMemo(() => (Array.isArray(tous) ? S.parMois(S.filtrer(tous, F, offreDe), maintenant, 12) : tous), [tous, F, offreDe, maintenant]);
  const C = React.useMemo(() => (Array.isArray(A) ? S.classement(A, axe) : A), [A, axe]);
  const Q = React.useMemo(() => (Array.isArray(A) ? S.quandJeVends(A) : A), [A]);
  const G = React.useMemo(() => (Array.isArray(A) ? S.geographie(A) : A), [A]);
  const Fv = React.useMemo(() => (Array.isArray(A) ? S.favorisEtVente(A) : A), [A]);
  const Ar = React.useMemo(() => (Array.isArray(A) ? S.lignesArticles(A) : A), [A]);
  const Off = React.useMemo(() => (Array.isArray(A) ? S.offresConverties(A, offreTxn || null) : A), [A, offreTxn]);
  const filtreArticle = !!(F.marque || F.taille || F.prix || (F.statut && F.statut !== 'tous') || F.compte);
  const Ret = React.useMemo(() => (Array.isArray(A) && b ? S.tauxRetours({ annulees: benef && benef.annulees, arts: A, b, filtreArticle, site: F.site }) : null), [A, b, benef, filtreArticle, F.site]);
  const Dep = React.useMemo(() => (vitesse && b && (!F.site || F.site === 'Vinted') && !F.compte && !F.marque && !F.taille && !F.prix && F.statut === 'tous' ? S.venteAuDepot(vitesse.lignes, { de: b.de, a: b.a }) : null), [vitesse, b, F]);
  const ecoul = React.useMemo(() => {
    if (!R || !b || filtreArticle || F.site || !(b.a > maintenant && b.de <= maintenant)) return null;
    const enLigne = stock && stock.dort && Number.isFinite(Number(stock.dort.total)) ? Number(stock.dort.total) : null;
    return enLigne == null ? null : tauxVenteMois(A.filter((a) => a.plateforme === 'Vinted').length, enLigne);
  }, [R, b, filtreArticle, F.site, stock, A, maintenant]);

  // Les lectures qui n'arrivent que quand leur bloc paraît.
  const [envois, refFav] = useQuandVisible(() => (outils.lireTout ? lireEnvoisFavoris(outils) : null), !!outils.lireTout);
  const [journal, refRepub] = useQuandVisible(() => (outils.lireTout ? lireJournalGestes(outils) : null), !!outils.lireTout);
  const repubVrm = outils.repub === undefined ? null : outils.repub;
  // Les conversations pèsent (tous leurs messages) : lues sur SON toucher seulement, une fois (10 min en mémoire).
  const [msgDemande, setMsgDemande] = React.useState(false);
  const [convs, refMsg] = useQuandVisible(() => (outils.lireTout ? lireConversations(outils) : null), !!outils.lireTout && msgDemande);
  const AF = React.useMemo(() => (Array.isArray(A) && envois !== undefined && b ? S.ventesApresFavoris({ envois, arts: A, de: b.de, a: b.a }) : envois === undefined ? undefined : null), [A, envois, b]);
  const evRepub = React.useMemo(() => (journal === undefined ? undefined : evenementsRepublication({ journal, repub: repubVrm, items: extras && extras.items })), [journal, repubVrm, extras]);
  // (28 déc., lot attribution) le délai depuis la PREMIÈRE mise en ligne (chaîne des republications, par identité), à côté.
  const DP = React.useMemo(() => (Array.isArray(A) && Array.isArray(evRepub) ? S.delaiDepuisPremiere(A, evRepub) : null), [A, evRepub]);
  const AR = React.useMemo(() => (Array.isArray(tous) && b && Array.isArray(evRepub) ? S.apresGeste({ evenements: evRepub, arts: S.filtrer(tous, { ...F }, offreDe), de: b.de, a: b.a, maintenant }) : evRepub === undefined ? undefined : null), [tous, b, evRepub, F, offreDe, maintenant]);
  const AB = React.useMemo(() => (Array.isArray(tous) && b && journal ? S.apresGeste({ evenements: journal.baisses, arts: S.filtrer(tous, { ...F }, offreDe), de: b.de, a: b.a, maintenant }) : journal === undefined ? undefined : null), [tous, b, journal, F, offreDe, maintenant]);
  const ventesTx = React.useMemo(() => (Array.isArray(tous) ? new Set(tous.filter((a) => a.plateforme === 'Vinted').map((a) => a.id)) : null), [tous]);
  const Msg = React.useMemo(() => (Array.isArray(convs) && b && ventesTx ? S.statsMessages(convs, { de: b.de, a: b.a, ventesTx }) : convs === undefined ? undefined : null), [convs, b, ventesTx]);

  const lecture = tous === undefined;
  const pasSu = tous === null;
  const ouvrirListe = (k, titre, ls) => setListe({ k, titre, lignes: ls });
  const listeDe = (arts) => (Array.isArray(arts) ? S.lignesArticles(arts) : []);
  const setFiltre = (cle) => (v) => setF((x) => ({ ...x, [cle]: v || (cle === 'statut' ? 'tous' : '') }));
  const effacer = () => setF({ site: '', compte: '', marque: '', taille: '', prix: '', statut: 'tous' });
  const nbFiltres = ['site', 'compte', 'marque', 'taille', 'prix'].filter((k) => F[k]).length + (F.statut !== 'tous' ? 1 : 0);
  const horsEuro = releve && Number(releve.ebayHorsEuro) > 0 ? Number(releve.ebayHorsEuro) : 0;

  // Le grand chiffre.
  const vCa = R ? R.ca : null;
  const [vChiffre, vUnite] = vCa && vCa.valeur != null ? separer(eur(vCa.valeur)) : [null, ''];
  const e = R && Rp ? S.ecart(vCa, Rp.ca) : null;
  const sousHeros = lecture ? '' : pasSu ? tr('svd.pasLu') : [tr('svd.ventes', { n: R.n }), vCa && vCa.partiel ? tr('svd.auMoinsSur', { k: vCa.k, n: vCa.n }) : ''].filter(Boolean).join(' · ');
  const ecartH = e == null ? null : { texte: (e > 0 ? '+' : '') + nombre(e) + '\u00a0%', bon: e > 0, suite: tr(b && b.enCours ? 'svd.vsAvantEgal' : 'svd.vsAvant') };

  const titrePeriode = !b ? '' : periode === 'jour' ? dateLoc(b.de, { weekday: 'long', day: 'numeric', month: 'long' })
    : periode === 'semaine' ? tr('svd.semaineDu', { d: dateLoc(b.de, { day: 'numeric', month: 'short' }) })
      : periode === 'annee' ? String(new Date(b.de).getFullYear())
        : periode === 'perso' ? `${dateLoc(b.de, { day: 'numeric', month: 'short' })} – ${dateLoc(b.a - 1, { day: 'numeric', month: 'short', year: 'numeric' })}`
          : dateLoc(b.de, { month: 'long', year: 'numeric' });

  const moisSerie = Array.isArray(mois) ? mois.map((m) => ({ ...m, v: m.ca, lettre: dateLoc(m.de, { month: 'narrow' }) })) : [];
  const etatR = lecture ? 'lecture' : 'lu';

  // Ce qui marche.
  const gC = C && C.groupes ? C.groupes.slice(0, 8).map((g) => ({ ...g, mesure: g.ca || 0 })) : [];
  const maxC = Math.max(0, ...gC.map((g) => g.mesure));
  const ouvrirGroupe = (axeX, g) => ouvrirListe('groupe', nomAxe(axeX, g.k), listeDe(A.filter((a) => String(S.CLES_AXE[axeX](a) || '') === g.k)));

  // Où je vends.
  const gP = G && G.pays ? G.pays.slice(0, 8).map((g) => ({ ...g, mesure: g.n })) : [];
  const maxP = Math.max(0, ...gP.map((g) => g.mesure));

  // Objectif du mois.
  const O = objectif && objectif.obj ? objectif.obj : null;
  const xO = O ? objectif.x : null;
  const progO = O ? progressionObjectif(O, xO || null) : null;
  const resteO = progO ? resteObjectif(progO, maintenant) : null;
  const [feuilleObj, setFeuilleObj] = React.useState(false);
  const [saisieO, setSaisieO] = React.useState('');
  const [typeO, setTypeO] = React.useState(O ? O.type : 'ca');

  // « Relier » : SON toucher ouvre la feuille de liaison de CETTE vente (par identité, jamais par ressemblance). La page se ferme
  // d'abord : la feuille vit dans l'écran des ventes, sous cette page.
  const relier = (a) => {
    const r = outils.relier ? outils.relier(a) : null;
    onFermer();
    if (typeof r === 'function') setTimeout(r, 0);
  };

  const tetePeriode = (
    <div className="n-v4-ind-seg svd-seg" role="radiogroup" aria-label={tr('svd.periode')}>
      {S.PERIODES_SV.map((p) => (
        <button key={p} type="button" role="radio" aria-checked={p === periode ? 'true' : 'false'} className="n-v4-ind-seg-c" data-svd-p={p}
          onClick={() => { if (p === 'perso') setFeuilleDates(true); else setPeriode(p); }}>{tr('svd.p.' + p)}</button>
      ))}
    </div>
  );

  return (
    <div className="svd" ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={tr('svd.titre')} onKeyDown={clavier} style={{ zIndex: Z_PAGE }}
      data-svd="" data-svd-periode={periode} data-svd-de={b ? String(b.de) : ''} data-svd-a={b ? String(b.a) : ''} data-svd-n={R ? String(R.n) : ''}>
      <FermeAuRetourUi fermer={() => { if (liste) setListe(null); else onFermer(); }}/>
      <header className="svd-barre">
        <button type="button" className="svd-retour" onClick={onFermer} aria-label={tr('svd.fermer')} data-svd-fermer="">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        <div className="svd-titres"><h1 className="svd-titre">{tr('svd.titre')}</h1><p className="svd-sous-titre">{titrePeriode}</p></div>
        {periode === 'mois' && !pasSu ? (
          <button type="button" className="svd-retour svd-partager" onClick={() => setPartage(true)} aria-label={tr('bilanPartage.ouvrir')} title={tr('bilanPartage.ouvrir')} data-svd-partager="">
            <IconeV3 nom="externe" taille={20}/>
          </button>
        ) : null}
      </header>
      <BilanPartage ouverte={partage} onFermer={() => setPartage(false)} tous={tous} outils={outils} maintenant={mFixe} quelInitial={demBilan ? 'precedent' : 'courant'}/>
      <div className="svd-filtres" data-svd-filtres={String(nbFiltres)}>
        {tetePeriode}
        <div className="stc stc-b svd-puces"><div className="stc-defile" role="group" aria-label={tr('svd.filtres')}>
          <PuceFiltre k="site" lib={tr('svd.f.site')} valeur={F.site} choix={choix && choix.site} onChange={setFiltre('site')}/>
          <PuceFiltre k="compte" lib={tr('svd.f.compte')} valeur={F.compte} choix={choix && choix.compte} onChange={setFiltre('compte')} nomDe={nomCompte}/>
          <PuceFiltre k="marque" lib={tr('svd.f.marque')} valeur={F.marque} choix={choix && choix.marque} onChange={setFiltre('marque')}/>
          <PuceFiltre k="taille" lib={tr('svd.f.taille')} valeur={F.taille} choix={choix && choix.taille} onChange={setFiltre('taille')}/>
          <PuceFiltre k="prix" lib={tr('svd.f.prix')} valeur={F.prix} choix={choix && choix.prix} onChange={setFiltre('prix')} nomDe={libPrix}/>
          <PuceFiltre k="statut" lib={tr('svd.f.statut')} valeur={F.statut === 'tous' ? '' : F.statut} onChange={setFiltre('statut')} nomDe={(s) => tr('svd.statut.' + s)}
            choix={choix ? [{ k: 'relies', n: choix.statut.relies }, { k: 'arelier', n: choix.statut.arelier }, { k: 'offre', n: Off && Off.parOffre != null ? Off.parOffre : null }] : []}/>
          {nbFiltres ? <button type="button" className="svd-effacer" onClick={effacer} data-svd-effacer="">{tr('svd.effacer')}</button> : null}
        </div></div>
      </div>

      <main className="svd-corps">
        <section className="svd-heros" data-svd-heros="" data-svd-v={vCa && vCa.valeur != null ? cts(vCa.valeur) : ''} data-svd-partiel={vCa && vCa.partiel ? '1' : ''} data-svd-ecart={e == null ? '' : String(e)}>
          <GrandChiffre libelle={tr('svd.q.vendu')} valeur={lecture ? undefined : vChiffre} unite={vUnite} sous={sousHeros} ecart={ecartH}/>
          <Batons k="mois" serie={moisSerie} lib={tr('svd.douzeMois')} hauteur={96} on={(m) => b && m.de <= b.de && b.de < m.a}
            hachure={(m) => m.partiel} titre={(m) => [dateLoc(m.de, { month: 'long', year: 'numeric' }), m.ca == null ? '—' : eur(m.ca), tr('svd.ventes', { n: m.n })].join(' · ')}/>
          {horsEuro ? <p className="svd-note" data-svd-hors-euro={String(horsEuro)}>{tr('svd.horsEuro', { n: horsEuro })}</p> : null}
        </section>

        <div className="svd-cases" data-svd-cases="">
          <Case k="panier" lib={tr('svd.c.panier')} etat={etatR} val={R && R.panier.valeur != null ? eur(R.panier.valeur) : null}
            sous={R ? (R.panier.valeur == null ? tr('svd.pasAssez') : tr('svd.sur', { k: R.panier.k, n: R.n })) : ''} attrs={{ 'data-svd-v': R && R.panier.valeur != null ? cts(R.panier.valeur) : '' }}
            onClick={R && R.n ? () => ouvrirListe('panier', tr('svd.c.panier'), listeDe(A)) : null}/>
          <Case k="delai" lib={tr('svd.c.delai')} etat={etatR} val={R && R.delai.mediane != null ? jours(R.delai.mediane) : null}
            sous={R ? (R.delai.mediane == null ? tr('svd.pasAssez') : [tr('svd.mediane'), tr('svd.datees', { k: R.delai.k, n: R.n }), DP && DP.republiees && DP.mediane != null ? tr('svd.depuisPremiere', { v: jours(DP.mediane), k: DP.k }) : ''].filter(Boolean).join(' · ')) : ''}
            attrs={{ 'data-svd-v': R && R.delai.mediane != null ? String(R.delai.mediane) : '', 'data-svd-k': R ? String(R.delai.k) : '', 'data-svd-premiere': DP && DP.republiees && DP.mediane != null ? String(DP.mediane) : '', 'data-svd-premiere-k': DP ? String(DP.k) : '' }}
            onClick={R && R.delai.k ? () => ouvrirListe('delai', tr('svd.c.delai'), listeDe(A.filter((a) => a.enLigne != null && a.ts >= a.enLigne)).sort((x, y) => (y.jours || 0) - (x.jours || 0))) : null}/>
          <Case k="benefice" lib={tr('svd.c.benefice')} etat={etatR} bon={!!(R && R.benefice.brut > 0)} val={R && R.benefice.brut != null ? eur(R.benefice.brut) : null}
            sous={R ? (R.benefice.brut == null ? tr('svd.aucunAchat') : tr('svd.relies', { k: R.benefice.k, n: R.n })) : ''}
            attrs={{ 'data-svd-v': R && R.benefice.brut != null ? cts(R.benefice.brut) : '', 'data-svd-k': R ? String(R.benefice.k) : '' }}
            onClick={R && R.n ? () => ouvrirListe('benefice', tr('svd.c.benefice'), listeDe(A)) : null}/>
          <Case k="marge" lib={tr('svd.c.marge')} etat={etatR} val={R && R.benefice.marge != null ? pct(R.benefice.marge) : null}
            sous={R ? (R.benefice.parVente != null ? tr('svd.parVente', { v: eur(R.benefice.parVente) }) : R.benefice.brut == null ? tr('svd.aucunAchat') : tr('svd.pasAssez')) : ''}
            attrs={{ 'data-svd-v': R && R.benefice.marge != null ? String(R.benefice.marge) : '' }}
            onClick={R && R.benefice.k ? () => ouvrirListe('marge', tr('svd.c.marge'), listeDe(A.filter(S.relie))) : null}/>
          <Case k="cout" lib={tr('svd.c.cout')} etat={etatR} val={R && R.cout.moyenne != null ? eur(R.cout.moyenne) : null}
            sous={R ? (R.cout.moyenne == null ? (R.cout.k ? tr('svd.pasAssez') : tr('svd.aucunAchat')) : tr('svd.relies', { k: R.cout.k, n: R.n })) : ''}
            attrs={{ 'data-svd-v': R && R.cout.moyenne != null ? cts(R.cout.moyenne) : '' }}
            onClick={R && R.cout.k ? () => ouvrirListe('cout', tr('svd.c.cout'), listeDe(A.filter(S.relie))) : null}/>
          <Case k="arelier" lib={tr('svd.c.arelier')} etat={etatR} val={R ? nombre(R.n - R.benefice.k) : null}
            sous={R ? (R.n - R.benefice.k > 0 ? tr('svd.touchePourRelier') : tr('svd.toutRelie')) : ''} attrs={{ 'data-svd-v': R ? String(R.n - R.benefice.k) : '' }}
            onClick={R && R.n - R.benefice.k > 0 ? () => ouvrirListe('arelier', tr('svd.c.arelier'), listeDe(A.filter((a) => !S.relie(a)))) : null}/>
          <Case k="ecoulement" lib={tr('svd.c.ecoulement')} etat={etatR} val={ecoul != null ? pct(ecoul) : null}
            sous={ecoul != null ? tr('svd.vendusEnLigne') : tr('svd.raison.ecoulement')} attrs={{ 'data-svd-v': ecoul == null ? '' : String(ecoul) }}
            onClick={ecoul != null && onGo ? () => { onFermer(); onGo('vinted_annonces'); } : null}/>
          <Case k="retours" lib={tr('svd.c.retours')} etat={etatR} val={Ret && Ret.taux != null ? pct(Ret.taux) : null}
            sous={Ret ? (Ret.taux != null ? tr('svd.annulees', { n: Ret.annulees }) : tr('svd.raison.' + (Ret.raison || 'pasSu'))) : ''} attrs={{ 'data-svd-v': Ret && Ret.taux != null ? String(Ret.taux) : '', 'data-svd-raison': Ret ? Ret.raison || '' : '' }}
            onClick={Ret && Ret.taux != null && onGo ? () => { onFermer(); onGo('ventes'); } : null}/>
          <Case k="depot" lib={tr('svd.c.depot')} etat={etatR} val={Dep && Dep.medianeHeures != null ? duree(Dep.medianeHeures * 60) : null}
            sous={Dep ? (Dep.medianeHeures != null ? tr('svd.colis', { k: Dep.k, n: Dep.n }) : tr('svd.pasAssez')) : tr('svd.raison.depot')} attrs={{ 'data-svd-v': Dep && Dep.medianeHeures != null ? String(Dep.medianeHeures) : '' }}/>
        </div>

        {/* (26 déc., Julien : « je voudrais que des graphiques explicatifs ») Les mêmes ventes, les mêmes filtres : où part l'argent, quand il
            vend, en combien de temps. Les cases et les blocs d'avant restent, chacun sa liste. */}
        {Array.isArray(A) && A.length ? <div className="gx svd-gx" data-svd-gx=""><div className="gx-grille"><BlocCascade A={A}/><BlocDelai A={A}/><BlocChaleur V={A}/></div></div> : null}

        <div className="svd-grille">
          <Bloc k="marche" titre={tr('svd.b.marche')} phrase={C && C.meilleur ? tr('svd.meilleur', { k: nomAxe(axe, C.meilleur) }) : ''} pourquoi={tr('svd.pq.marche', { n: S.MIN_CLASSER })} large>
            <div className="stc-b svd-axes" role="radiogroup" aria-label={tr('svd.b.marche')}>
              {['marque', 'taille', 'prix', 'site', 'compte'].map((x) => (
                <button key={x} type="button" role="radio" aria-checked={x === axe ? 'true' : 'false'} className="stc-puce svd-axe" data-svd-axe={x} onClick={() => setAxe(x)}>{tr('svd.axe.' + x)}</button>
              ))}
            </div>
            {lecture ? <div className="svd-os-bloc" aria-hidden="true"/> : !gC.length ? <p className="svd-vide">{tr('svd.rien')}</p>
              : <Rangs k={'marche-' + axe} groupes={gC} max={maxC} nom={(g) => nomAxe(axe, g.k)} premier={gC[0] && gC[0].k}
                logo={axe === 'site' ? (g) => (LOGO[g.k] ? <LogoSite site={LOGO[g.k]} taille={18}/> : null) : null}
                val={(g) => eur(g.ca)} sous={(g) => [tr('svd.ventes', { n: g.n }), g.marge != null ? tr('svd.margeDe', { v: pct(g.marge), k: g.nCout }) : null, g.mediane != null ? jours(g.mediane) : null].filter(Boolean).join(' · ')}
                onRang={(g) => ouvrirGroupe(axe, g)}/>}
            {C && C.moinsBon ? <p className="svd-note" data-svd-moins-bon={C.moinsBon}>{tr('svd.moinsBon', { k: nomAxe(axe, C.moinsBon) })}</p> : null}
          </Bloc>

          <Bloc k="quand" titre={tr('svd.b.quand')} pourquoi={tr('svd.pq.quand', { n: Q ? Q.sansHeure : 0 })}
            phrase={Q && Q.meilleurJour != null ? tr('svd.jourFort', { j: JOURS_SEM(Q.meilleurJour) }) : ''}>
            {lecture ? <div className="svd-os-bloc" aria-hidden="true"/> : <>
              <Batons k="jours" serie={(Q ? Q.jours : []).map((x) => ({ ...x, v: x.n, lettre: JOURS_SEM(x.i).slice(0, 2) }))} lib={tr('svd.parJour')} hauteur={72}
                on={(x) => Q && x.i === Q.meilleurJour} titre={(x) => JOURS_SEM(x.i) + ' · ' + tr('svd.ventes', { n: x.n })}/>
              <Batons k="heures" serie={(Q ? Q.heures : []).map((x) => ({ ...x, v: x.n, lettre: x.h % 6 === 0 ? String(x.h) : '' }))} lib={tr('svd.parHeure')} hauteur={56}
                titre={(x) => tr('svd.heure', { h: x.h }) + ' · ' + tr('svd.ventes', { n: x.n })}
                attrs={{ 'data-svd-sans-heure': Q ? String(Q.sansHeure) : '' }}/>
            </>}
          </Bloc>

          <Bloc k="pays" titre={tr('svd.b.pays')} phrase={G && gP.length ? tr('svd.paysFort', { p: nomPays(gP[0].k) }) : ''}
            pourquoi={tr('svd.pq.pays', { k: G ? G.k : 0, n: G ? G.n : 0 })} attrs={{ 'data-svd-sans-pays': G ? String(G.sansPays) : '' }}>
            {lecture ? <div className="svd-os-bloc" aria-hidden="true"/> : !gP.length ? <p className="svd-vide">{tr('svd.paysInconnu')}</p> : <>
              <Rangs k="pays" groupes={gP} max={maxP} nom={(g) => nomPays(g.k)} val={(g) => tr('svd.ventes', { n: g.n })}
                sous={(g) => [eur(g.ca), g.panier != null ? tr('svd.panierDe', { v: eur(g.panier) }) : null, g.marques[0] ? g.marques.map((m) => m.k).join(', ') : null].filter(Boolean).join(' · ')}
                onRang={(g) => ouvrirListe('pays', nomPays(g.k), listeDe(A.filter((a) => a.pays === g.k)))}/>
              {G.sansPays ? <p className="svd-note">{tr('svd.sansPays', { n: G.sansPays })}</p> : null}
              {G.marques.length ? <div className="svd-croise" data-svd-croise="marque-pays">
                <p className="svd-croise-tete">{tr('svd.marqueOu')}</p>
                {G.marques.slice(0, 5).map((m) => <p key={m.k} className="svd-croise-l"><b>{m.k}</b><span>{m.pays.map((p) => nomPays(p.k) + ' ' + nombre(p.n)).join(' · ')}</span></p>)}
              </div> : null}
            </>}
          </Bloc>

          <Bloc k="offres" titre={tr('svd.b.offres')} pourquoi={tr('svd.pq.offres')}
            phrase={Off && Off.taux != null ? tr('svd.offresPart', { p: Off.taux }) : ''}>
            <div className="svd-cases svd-cases-2">
              <Case k="offres-taux" lib={tr('svd.c.parOffre')} etat={offreTxn === undefined || lecture ? 'lecture' : 'lu'} val={Off && Off.taux != null ? pct(Off.taux) : null}
                sous={Off ? (Off.taux != null ? tr('svd.sur', { k: Off.parOffre, n: Off.lues }) : offreTxn === null ? tr('svd.pasLu') : tr('svd.pasAssez')) : ''} attrs={{ 'data-svd-v': Off && Off.taux != null ? String(Off.taux) : '' }}
                onClick={Off && Off.parOffre ? () => ouvrirListe('offres', tr('svd.c.parOffre'), listeDe(A.filter((a) => { const o = offreDe(a); return o && o.etat === 'offre'; }))) : null}/>
              <Case k="offres-remise" lib={tr('svd.c.remise')} etat={offreTxn === undefined || lecture ? 'lecture' : 'lu'} val={Off && Off.remiseMediane != null ? pct(Off.remiseMediane) : null}
                sous={Off && Off.remiseMediane != null ? tr('svd.mediane') : tr('svd.pasAssez')} attrs={{ 'data-svd-v': Off && Off.remiseMediane != null ? String(Off.remiseMediane) : '' }}/>
            </div>
            {Off && Off.tranches && Off.parOffre ? <Rangs k="remises" groupes={Off.tranches.map((t) => ({ ...t, mesure: t.n }))} max={Math.max(...Off.tranches.map((t) => t.n))}
              nom={(t) => tr('svd.remise.' + t.k)} val={(t) => tr('svd.ventes', { n: t.n })} premier=""/> : null}
          </Bloc>

          <Bloc k="favoris" titre={tr('svd.b.favoris')} pourquoi={tr('svd.pq.favoris')}
            phrase={Fv && Fv.moyenne != null ? tr('svd.favorisMoy', { n: nombre(Fv.moyenne, { maximumFractionDigits: 1 }) }) : ''} attrs={{ 'data-svd-fav-k': Fv ? String(Fv.k) : '' }}>
            {lecture ? <div className="svd-os-bloc" aria-hidden="true"/> : <Rangs k="paliers" groupes={(Fv ? Fv.paliers : []).map((p) => ({ ...p, mesure: p.n }))} max={Math.max(0, ...(Fv ? Fv.paliers : []).map((p) => p.n))}
              nom={(p) => tr('svd.palier.' + p.k)} val={(p) => tr('svd.ventes', { n: p.n })} sous={(p) => (p.mediane != null ? tr('svd.partEn', { v: jours(p.mediane) }) : tr('svd.pasAssez'))} premier=""/>}
          </Bloc>

          <div ref={refFav} className="svd-ancre">
            <Bloc k="apres-favoris" titre={tr('svd.b.apresFavoris')} pourquoi={tr('svd.pq.apresFavoris')}
              phrase={AF && AF.taux != null ? tr('svd.apresFavorisPhrase', { p: nombre(AF.taux, { maximumFractionDigits: 1 }) }) : ''}>
              <div className="svd-cases svd-cases-2">
                <Case k="af-ventes" lib={tr('svd.c.afVentes')} etat={AF === undefined ? 'lecture' : 'lu'} val={AF ? nombre(AF.n) : null}
                  sous={AF ? tr('svd.surMessages', { n: AF.envoyes }) + (AF.aVerifier ? ' · ' + tr('svd.afAVerifier', { n: AF.aVerifier }) : '') : tr('svd.pasLu')} attrs={{ 'data-svd-v': AF ? String(AF.n) : '', 'data-svd-envoyes': AF ? String(AF.envoyes) : '', 'data-svd-verifies': AF ? String(AF.verifies) : '', 'data-svd-a-verifier': AF ? String(AF.aVerifier || 0) : '' }}
                  onClick={AF && AF.n ? () => ouvrirListe('af', tr('svd.c.afVentes'), listeDe(AF.ventes.map((v) => v.a))) : null}/>
                <Case k="af-taux" lib={tr('svd.c.afTaux')} etat={AF === undefined ? 'lecture' : 'lu'} val={AF && AF.taux != null ? pct(AF.taux) : null}
                  sous={AF ? (AF.taux != null ? (AF.caPartiel || AF.auMoins ? tr('svd.afCaAuMoins', { v: eur(AF.ca) }) : tr('svd.afCa', { v: eur(AF.ca) })) : tr('svd.pasAssez')) : ''} attrs={{ 'data-svd-v': AF && AF.taux != null ? String(AF.taux) : '' }}/>
                <Case k="af-delai" lib={tr('svd.c.afDelai')} etat={AF === undefined ? 'lecture' : 'lu'} val={AF && AF.delaiMedian != null ? jours(AF.delaiMedian) : null}
                  sous={AF ? (AF.delaiMedian != null ? tr('svd.mediane') : tr('svd.pasAssez')) : ''} attrs={{ 'data-svd-v': AF && AF.delaiMedian != null ? String(AF.delaiMedian) : '' }}/>
                <Case k="af-sites" lib={tr('svd.c.afSites')} val={tr('svd.vintedSeul')} sous={tr('svd.autresBientot')}/>
              </div>
            </Bloc>
          </div>

          <div ref={refRepub} className="svd-ancre">
            <Bloc k="apres-gestes" titre={tr('svd.b.apresGestes')} pourquoi={tr('svd.pq.apresGestes')}>
              {[['repub', AR], ['baisse', AB]].map(([k, X]) => (
                <div key={k} className="svd-geste" data-svd-geste={k} data-svd-geste-n={X ? String(X.n) : ''}>
                  <p className="svd-geste-tete"><b>{tr('svd.geste.' + k)}</b><span>{X === undefined ? '' : X === null ? tr('svd.pasLu') : tr('svd.gestesN', { n: X.n })}</span></p>
                  <div className="svd-fenetres">
                    {(X ? X.fenetres : S.FENETRES_APRES.map((j) => ({ j, taux: null, sur: 0, vendus: 0 }))).map((w) => (
                      <div key={w.j} className="svd-fenetre" data-svd-fenetre={String(w.j)} data-svd-v={w.taux == null ? '' : String(w.taux)}>
                        <span className="svd-fenetre-v">{X === undefined ? <span className="svd-os" aria-hidden="true"/> : pct(w.taux)}</span>
                        <span className="svd-fenetre-l">{tr('svd.enJours', { j: w.j })}</span>
                      </div>
                    ))}
                  </div>
                  {X ? <p className="svd-note">{[X.medianeAvant != null ? tr('svd.avantGeste', { v: jours(X.medianeAvant) }) : null, X.medianeApres != null ? tr('svd.apresGeste', { v: jours(X.medianeApres) }) : null].filter(Boolean).join(' · ') || tr('svd.pasAssez')}</p> : null}
                  {X && X.vendus ? <button type="button" className="svd-lien" onClick={() => ouvrirListe(k, tr('svd.geste.' + k), listeDe(X.lignes.filter((l) => l.vente).map((l) => l.vente)))}>{tr('svd.voirVendus', { n: X.vendus })}</button> : null}
                </div>
              ))}
            </Bloc>
          </div>

          <div ref={refMsg} className="svd-ancre">
            <Bloc k="messages" titre={tr('svd.b.messages')} pourquoi={tr('svd.pq.messages')}>
              {!msgDemande ? <button type="button" className="sb-touche svd-touche" onClick={() => setMsgDemande(true)} data-svd-lire-messages="">
                <IconeV3 nom="message" taille={18}/><span>{tr('svd.lireMessages')}</span></button> : <div className="svd-cases svd-cases-2">
                <Case k="msg-reponse" lib={tr('svd.c.reponse')} etat={Msg === undefined ? 'lecture' : 'lu'} val={Msg && Msg.medianeMinutes != null ? duree(Msg.medianeMinutes) : null}
                  sous={Msg ? (Msg.medianeMinutes != null ? tr('svd.reponsesN', { n: Msg.k }) : tr('svd.pasAssez')) : tr('svd.pasLu')} attrs={{ 'data-svd-v': Msg && Msg.medianeMinutes != null ? String(Msg.medianeMinutes) : '' }}/>
                <Case k="msg-vente" lib={tr('svd.c.convVente')} etat={Msg === undefined ? 'lecture' : 'lu'} val={Msg && Msg.tauxVente != null ? pct(Msg.tauxVente) : null}
                  sous={Msg ? (Msg.tauxVente != null ? tr('svd.sur', { k: Msg.finies, n: Msg.avecTx }) : tr('svd.pasAssez')) : ''} attrs={{ 'data-svd-v': Msg && Msg.tauxVente != null ? String(Msg.tauxVente) : '' }}
                  onClick={Msg && Msg.finies && Array.isArray(A) ? () => { const tx = new Set((convs || []).map((c) => c.tx).filter(Boolean)); ouvrirListe('msg', tr('svd.c.convVente'), listeDe(A.filter((a) => a.plateforme === 'Vinted' && tx.has(a.id)))); } : null}/>
              </div>}
            </Bloc>
          </div>

          <Bloc k="objectif" titre={tr('svd.b.objectif')} pourquoi={tr('svd.pq.objectif')}>
            {!O ? <button type="button" className="svd-lien" onClick={() => { setTypeO('ca'); setSaisieO(''); setFeuilleObj(true); }} data-svd-objectif-poser="">{tr('svd.objectifPoser')}</button> : (
              <button type="button" className="svd-objectif" onClick={() => { setTypeO(O.type); setSaisieO(String(O.valeur).replace('.', ',')); setFeuilleObj(true); }}
                data-svd-objectif={O.type} data-svd-objectif-pct={progO && progO.pct != null ? String(progO.pct) : ''}>
                <span className="svd-objectif-l"><b>{progO && progO.valeur != null ? (O.type === 'ventes' ? nombre(progO.valeur) : eur(progO.valeur)) : '—'}</b>
                  <span>{tr('svd.objectifSur', { v: O.type === 'ventes' ? nombre(O.valeur) : eur(O.valeur) })}</span></span>
                <span className="svd-objectif-piste" aria-hidden="true"><i className={progO && progO.partiel ? 'is-partiel' : ''} style={{ width: (progO && progO.pct != null ? progO.pct : 0) + '%' }}/></span>
                <span className="svd-objectif-sous">{!progO || progO.pct == null ? tr('svd.pasLu') : progO.atteint ? tr('svd.objectifAtteint')
                  : [(progO.partiel ? tr('svd.auMoins') + ' ' : '') + progO.pct + '\u00a0%', resteO && resteO.reste != null ? tr('svd.objectifReste', { v: O.type === 'ventes' ? nombre(resteO.reste) : eur(resteO.reste), j: resteO.jours }) : null].filter(Boolean).join(' · ')}</span>
              </button>
            )}
          </Bloc>

          <Bloc k="frais" titre={tr('svd.b.frais')} pourquoi={tr('svd.pq.frais')}>
            {lecture ? <div className="svd-os-bloc" aria-hidden="true"/> : !(R && R.frais.length) ? <p className="svd-vide">{tr('svd.rien')}</p>
              : <Rangs k="frais" groupes={R.frais.map((x) => ({ ...x, k: x.site, mesure: x.somme || 0 }))} max={Math.max(0, ...R.frais.map((x) => x.somme || 0))}
                logo={(g) => (LOGO[g.site] ? <LogoSite site={LOGO[g.site]} taille={18}/> : null)} nom={(g) => g.site} val={(g) => eur(g.somme)}
                sous={(g) => tr('svd.fraisLus', { k: g.k, n: g.n })} premier=""/>}
          </Bloc>
        </div>

        <MesAutomatismes tous={tous} items={extras && extras.items !== undefined ? extras.items : undefined} txn={offreTxn} outils={outils} maintenant={maintenant}/>

        <section className="svd-bloc is-large" data-svd-bloc="articles">
          <Lab>{tr('svd.b.articles')}</Lab>
          <div className="svd-carte svd-carte-liste">
            {lecture ? <div className="svd-os-bloc" aria-hidden="true"/> : !Ar || !Ar.length ? <p className="svd-vide">{pasSu ? tr('svd.pasLu') : tr('svd.rien')}</p> : <>
              <ListeArticles lignes={Ar.slice(0, plus)} relier={relier}/>
              {Ar.length > plus ? <button type="button" className="svd-lien svd-plus" onClick={() => setPlus((n) => n + 60)} data-svd-plus="">{tr('svd.voirPlus', { n: Ar.length - plus })}</button> : null}
            </>}
          </div>
        </section>

        <div className="svd-pq svd-pq-fin"><Pourquoi>{tr('svd.pq.page')}</Pourquoi></div>
      </main>

      <Feuille ouverte={!!liste} onFermer={() => setListe(null)} titre={liste ? liste.titre : ''} detente="pleine" z={Z_PAGE + 1000} attrs={{ 'data-svd-liste': liste ? liste.k : '' }}>
        {liste ? <><p className="svd-liste-n" data-svd-liste-n={String(liste.lignes.length)}>{tr('svd.articlesN', { n: liste.lignes.length })}</p>
          <ListeArticles lignes={liste.lignes.slice(0, 300)} relier={(a) => { setListe(null); relier(a); }}/></> : null}
      </Feuille>

      <Feuille ouverte={feuilleDates} onFermer={() => setFeuilleDates(false)} titre={tr('svd.p.perso')} z={Z_PAGE + 1000} attrs={{ 'data-svd-feuille-dates': '' }}>
        <DatesPerso init={perso} onOk={(x) => { setPerso(x); setPeriode('perso'); setFeuilleDates(false); }}/>
      </Feuille>

      <Feuille ouverte={feuilleObj} onFermer={() => setFeuilleObj(false)} titre={tr('svd.b.objectif')} z={Z_PAGE + 1000} attrs={{ 'data-svd-feuille-objectif': '' }}>
        <div className="svd-form">
          <div className="stc-b svd-axes" role="radiogroup" aria-label={tr('svd.objectifType')}>
            {['ca', 'benefice', 'ventes'].map((t) => <button key={t} type="button" role="radio" aria-checked={t === typeO ? 'true' : 'false'} className="stc-puce svd-axe" onClick={() => setTypeO(t)} data-svd-objectif-type={t}>{tr('svd.objectif.' + t)}</button>)}
          </div>
          <label className="svd-champ"><span>{typeO === 'ventes' ? tr('svd.objectifNb') : tr('svd.objectifMontant')}</span>
            <input inputMode="decimal" value={saisieO} onChange={(ev) => setSaisieO(ev.target.value)} data-svd-objectif-saisie=""/></label>
          <div className="svd-form-gestes">
            {O ? <button type="button" className="svd-lien" onClick={() => { const r = objectifAEnregistrer(objectif.brut, null, maintenant); if (r && objectif.poser) objectif.poser(r); setFeuilleObj(false); }}>{tr('svd.objectifRetirer')}</button> : <span/>}
            <button type="button" className="sb-btn-plein svd-plein" data-svd-objectif-ok="" onClick={() => {
              const v = lireSaisieObjectif(typeO, saisieO); if (v == null) return;
              const r = objectifAEnregistrer(objectif && objectif.brut, { type: typeO, valeur: v }, maintenant);
              if (r && objectif && objectif.poser) objectif.poser(r); setFeuilleObj(false);
            }}>{tr('svd.enregistrer')}</button>
          </div>
        </div>
      </Feuille>
    </div>
  );
}

// La vente conclue par offre d'un article, par SA transaction (la règle `venteParOffre`, src/statsOffres.js).
function offreDeTx(txn, tx) { const t = txn && tx ? txn[String(tx)] : null; return t ? venteParOffre(t) : null; }
function useQuandVisibleSimple(lire) {
  const [v, setV] = React.useState(undefined);
  React.useEffect(() => { let vivant = true; Promise.resolve().then(lire).then((x) => { if (vivant) setV(x == null ? null : x); }, () => { if (vivant) setV(null); }); return () => { vivant = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}

function DatesPerso({ init, onOk }) {
  const iso = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const [de, setDe] = React.useState(init ? init.de : iso(Date.now() - 29 * 864e5));
  const [a, setA] = React.useState(init ? init.a : iso(Date.now()));
  const ok = !!S.bornesSv('perso', Date.now(), { de, a });
  return (
    <div className="svd-form">
      <label className="svd-champ"><span>{tr('svd.du')}</span><input type="date" value={de} onChange={(e) => setDe(e.target.value)} data-svd-date-de=""/></label>
      <label className="svd-champ"><span>{tr('svd.au')}</span><input type="date" value={a} onChange={(e) => setA(e.target.value)} data-svd-date-a=""/></label>
      <div className="svd-form-gestes"><span/><button type="button" className="sb-btn-plein svd-plein" disabled={!ok} onClick={() => onOk({ de, a })} data-svd-dates-ok="">{tr('svd.appliquer')}</button></div>
    </div>
  );
}

// ── Les articles : achat → vente → bénéfice → jours en ligne ; « Relier » sur ceux qui ne le sont pas. ──
function ListeArticles({ lignes, relier }) {
  return (
    <ul className="svd-articles" role="list">
      {lignes.map((l) => {
        const a = l.a;
        return (
          <li key={l.cle} className="svd-article" data-svd-article={a.id} data-svd-article-relie={a.achat != null ? '1' : ''} data-svd-article-brut={l.brut == null ? '' : cts(l.brut)}>
            <span className="svd-article-logo">{LOGO[a.plateforme] ? <LogoSite site={LOGO[a.plateforme]} taille={20}/> : null}</span>
            <span className="svd-article-txt">
              <span className="svd-article-titre">{a.numero ? <b className="svd-article-num">N°{a.numero}</b> : null}{a.titre || a.marque || tr('svd.sansTitre')}</span>
              <span className="svd-article-sous">{[dateLoc(a.ts, { day: 'numeric', month: 'short' }), [a.marque, a.taille].filter(Boolean).join(' · '), l.jours != null ? tr('svd.enLigneJ', { v: jours(l.jours) }) : null].filter(Boolean).join(' · ')}</span>
            </span>
            <span className="svd-article-chiffres">
              <span className="svd-article-flux">{a.achat != null ? eur(a.achat) : '—'}<span aria-hidden="true"> → </span>{eur(a.eur)}</span>
              {l.brut != null ? <b className={'svd-article-brut' + (l.brut > 0 ? ' is-bon' : '')}>{(l.brut > 0 ? '+' : '') + eur(l.brut)}</b>
                : <button type="button" className="svd-relier" onClick={() => relier(a)} data-svd-relier={a.id}>{tr('svd.relier')}</button>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  MES AUTOMATISMES (22 déc. 2026) — Julien : « des statistiques pour chaque utilisateur sur ce que font ses automatismes :
//  le taux de republication, les messages aux favoris, etc. ». 7, 30 ou 90 jours ; tous les comptes ou UN compte.
//  AUCUNE RÈGLE ICI : `statsAutomatismes` (src/statsAutomatismes.js, pur, audité) ; chaque nombre est la longueur de la
//  liste qu'il ouvre (`{ n, liste }`). Les lectures partent quand le groupe paraît (projetées, 10 min en mémoire).
// ════════════════════════════════════════════════════════════════════════════
const CLE_AUTO = 'vrm_sva_choix';   // commodité de CET appareil : la période et le compte retrouvés
const lireChoixAuto = () => { try { const o = JSON.parse(localStorage.getItem(CLE_AUTO) || 'null'); return o && typeof o === 'object' ? o : {}; } catch (_) { return {}; } };
function MesAutomatismes({ tous, items, txn, outils, maintenant }) {
  const c0 = React.useMemo(lireChoixAuto, []);
  const [jours, setJours] = React.useState(PERIODES_AUTO.includes(c0.jours) ? c0.jours : 30);
  const [compte, setCompte] = React.useState(typeof c0.compte === 'string' ? c0.compte : '');
  const [liste, setListe] = React.useState(null);   // { k, titre, lignes }
  React.useEffect(() => { try { localStorage.setItem(CLE_AUTO, JSON.stringify({ jours, compte })); } catch (_) {} }, [jours, compte]);
  const actif = !!outils.lireTout;
  // Les quatre lectures partent ENSEMBLE quand le groupe paraît ; chacune ratée ⇒ `null` pour SA section seulement.
  const [lu, ref] = useQuandVisible(() => {
    const sur = (f) => Promise.resolve().then(f).then((x) => (x == null ? null : x), () => null);
    return Promise.all([sur(() => lireGestesAutomatismes(outils)), sur(() => lireEnvoisFavoris(outils)), sur(() => lireBaissesRegle(outils)), sur(() => lireReponsesIA(outils))])
      .then(([gestes, envois, baisses, ia]) => ({ gestes, envois, baisses, ia }));
  }, actif);
  const L = actif ? lu : { gestes: null, envois: null, baisses: null, ia: null };
  const gestes = L === undefined ? undefined : L ? L.gestes : null;
  const envois = L === undefined ? undefined : L ? L.envois : null;
  const baisses = L === undefined ? undefined : L ? L.baisses : null;
  const ia = L === undefined ? undefined : L ? L.ia : null;
  const repub = !actif || !('repub' in outils) ? null : outils.repub;   // undefined = en lecture (useJournalRepub)
  const ecarte = typeof outils.ecarte === 'function' ? outils.ecarte : null;
  const A = React.useMemo(() => statsAutomatismes({ arts: tous, gestes, repub, items: items || null, envois, baisses, ia, txn: txn || null, ecarte, compte, maintenant }, jours),
    [tous, gestes, repub, items, envois, baisses, ia, txn, ecarte, compte, maintenant, jours]);
  // Le nom d'un compte Vinted : le pseudo que porte une de SES ventes (l'annonce vendue → son compte dans le dressing lu).
  const pseudos = React.useMemo(() => {
    const m = {};
    if (Array.isArray(tous) && items) for (const a of tous) { const it = a.plateforme === 'Vinted' && a.item ? items[a.item] : null; if (it && it.uid && a.compte && !/^\d+$/.test(a.compte)) m[String(it.uid)] = a.compte; }
    return m;
  }, [tous, items]);
  const nomCpt = (site, c) => (!c ? tr('sva.compteInconnu') : site === 'Vinted' ? (pseudos[c] || '…' + String(c).slice(-4)) : `${site} · ${c.length > 12 ? '…' + c.slice(-4) : c}`);
  const titreDe = (l) => { const it = items && l.item ? items[l.item] : null; return (it && it.title) || (l.vente && l.vente.titre) || (l.item ? tr('sva.annonce', { id: l.item }) : '—'); };
  const ouvrir = (k, titre, m) => (m && m.n ? () => setListe({ k, titre, lignes: m.liste }) : null);
  const etat = (x) => (x === undefined ? 'lecture' : 'lu');
  const nbV = (m) => (m ? nombre(m.n) : null);
  const vAttr = (m) => ({ 'data-sva-v': m ? String(m.n) : '' });
  const depuis = (x) => (x && x.partiel ? tr('sva.depuis', { n: Math.round((A.a - x.depuis) / 864e5) }) : '');
  const tete = (k, x) => <p className="svd-geste-tete"><b>{tr('sva.' + k + '.titre')}</b><span>{x === undefined ? '' : x === null ? tr('svd.pasLu') : depuis(x)}</span></p>;
  const fleche = (o) => (o && o.avant != null && o.apres != null ? `${nombre(o.avant)} → ${nombre(o.apres)}` : null);
  const R = A.repub, F = A.favoris, O = A.offres, B = A.baisses, I = A.ia;
  const choixComptes = A.comptes.map((c) => ({ k: c.cle, n: c.total }));
  const site = (cle) => String(cle).split('|')[0];
  const nomCle = (cle) => { const i = String(cle).indexOf('|'); return nomCpt(cle.slice(0, i), cle.slice(i + 1)); };

  return (
    <section className="svd-bloc is-large" data-svd-bloc="automatismes" data-sva="" data-sva-jours={String(jours)} data-sva-compte={compte} ref={ref}>
      <Lab>{tr('sva.titre')}</Lab>
      <div className="svd-carte">
        <p className="svd-phrase">{tr('sva.phrase')}</p>
        <div className="sva-tete">
          <div className="n-v4-ind-seg svd-seg sva-seg" role="radiogroup" aria-label={tr('sva.periode')}>
            {PERIODES_AUTO.map((j) => <button key={j} type="button" role="radio" aria-checked={j === jours ? 'true' : 'false'} className="n-v4-ind-seg-c" data-sva-p={String(j)} onClick={() => setJours(j)}>{tr('sva.p', { n: j })}</button>)}
          </div>
          <div className="stc stc-b sva-puce"><PuceFiltre k="sva-compte" lib={tr('sva.compte')} valeur={compte} choix={choixComptes} onChange={(v) => setCompte(v || '')} nomDe={nomCle}/></div>
        </div>
        <div className="sva-sections">
          <div className="svd-geste" data-sva-section="repub">
            {tete('r', R)}
            <div className="svd-cases svd-cases-2">
              <Case k="sva-r-n" lib={tr('sva.r.republiees')} etat={etat(R)} val={R ? nbV(R.republiees) : null} sous={R ? (R.aRelire ? tr('sva.r.aRelire', { n: R.aRelire }) : tr('sva.r.relues')) : ''} attrs={{ ...vAttr(R && R.republiees), 'data-sva-a-relire': R ? String(R.aRelire || 0) : '' }} onClick={R ? ouvrir('r-n', tr('sva.r.republiees'), R.republiees) : null}/>
              <Case k="sva-r-vendues" lib={tr('sva.r.vendues')} etat={etat(R)} val={R ? nbV(R.vendues) : null} sous={R ? tr('svd.sur', { k: R.vendues.n, n: R.republiees.n }) : ''} attrs={vAttr(R && R.vendues)} onClick={R ? ouvrir('r-vendues', tr('sva.r.vendues'), R.vendues) : null}/>
              <Case k="sva-r-taux" lib={tr('sva.r.taux')} etat={etat(R)} val={R && R.taux != null ? pct(R.taux) : null} sous={R ? (R.taux != null ? tr('svd.sur', { k: R.vendues.n, n: R.republiees.n }) : tr('sva.pasAssez')) : ''} attrs={{ 'data-sva-v': R && R.taux != null ? String(R.taux) : '' }} onClick={R ? ouvrir('r-vendues', tr('sva.r.vendues'), R.vendues) : null}/>
              <Case k="sva-r-delai" lib={tr('sva.r.delai')} etat={etat(R)} val={R && R.delaiMedian != null ? jours_(R.delaiMedian) : null} sous={R ? (R.delaiMedian != null ? tr('svd.mediane') : tr('sva.pasAssez')) : ''} attrs={{ 'data-sva-v': R && R.delaiMedian != null ? String(R.delaiMedian) : '' }} onClick={R ? ouvrir('r-vendues', tr('sva.r.vendues'), R.vendues) : null}/>
              <Case k="sva-r-fav" lib={tr('sva.r.favoris')} etat={etat(R)} val={R ? fleche(R.favoris) : null} sous={R ? (fleche(R.favoris) ? tr('svd.sur', { k: R.favoris.k, n: R.favoris.n }) : tr('sva.pasAssez')) : ''} attrs={{ 'data-sva-v': R ? String(R.favoris.k) : '' }} onClick={R ? ouvrir('r-fav', tr('sva.r.favoris'), { n: R.favoris.k, liste: R.favoris.liste }) : null}/>
              <Case k="sva-r-vues" lib={tr('sva.r.vues')} etat={etat(R)} val={R ? fleche(R.vues) : null} sous={R ? (fleche(R.vues) ? tr('svd.sur', { k: R.vues.k, n: R.vues.n }) : tr('sva.pasAssez')) : ''} attrs={{ 'data-sva-v': R ? String(R.vues.k) : '' }} onClick={R ? ouvrir('r-vues', tr('sva.r.vues'), { n: R.vues.k, liste: R.vues.liste }) : null}/>
            </div>
          </div>

          <div className="svd-geste" data-sva-section="favoris">
            {tete('f', F)}
            <div className="svd-cases svd-cases-2">
              <Case k="sva-f-envoyes" lib={tr('sva.f.envoyes')} etat={etat(F)} val={F ? nbV(F.envoyes) : null} attrs={vAttr(F && F.envoyes)} onClick={F ? ouvrir('f-envoyes', tr('sva.f.envoyes'), F.envoyes) : null}/>
              <Case k="sva-f-offres" lib={tr('sva.f.offres')} etat={etat(F)} val={F ? nbV(F.offres) : null} attrs={vAttr(F && F.offres)} onClick={F ? ouvrir('f-offres', tr('sva.f.offres'), F.offres) : null}/>
              <Case k="sva-f-acceptees" lib={tr('sva.f.acceptees')} etat={etat(F)} val={F ? nbV(F.offresAcceptees) : null} sous={F ? tr('svd.sur', { k: F.offresAcceptees.n, n: F.offres.n }) : ''} attrs={vAttr(F && F.offresAcceptees)} onClick={F ? ouvrir('f-acceptees', tr('sva.f.acceptees'), F.offresAcceptees) : null}/>
              <Case k="sva-f-ventes" lib={tr('sva.f.ventes')} etat={etat(F)} val={F ? nbV(F.ventes) : null} sous={F ? tr('svd.surMessages', { n: F.envoyes.n }) + (F.aVerifier ? ' · ' + tr('svd.afAVerifier', { n: F.aVerifier }) : '') : ''} attrs={vAttr(F && F.ventes)} onClick={F ? ouvrir('f-ventes', tr('sva.f.ventes'), F.ventes) : null}/>
              <Case k="sva-f-taux" lib={tr('sva.f.taux')} etat={etat(F)} val={F && F.taux != null ? pct(F.taux) : null} sous={F ? (F.taux != null ? tr('svd.sur', { k: F.ventes.n, n: F.envoyes.n }) : tr('sva.pasAssez')) : ''} attrs={{ 'data-sva-v': F && F.taux != null ? String(F.taux) : '' }} onClick={F ? ouvrir('f-ventes', tr('sva.f.ventes'), F.ventes) : null}/>
              <Case k="sva-f-argent" lib={tr('sva.f.argent')} etat={etat(F)} val={F && F.argent != null ? eur(F.argent) : null} bon={!!(F && F.argent > 0)}
                sous={F ? (F.argentPartiel ? tr('sva.auMoins', { k: F.argentK, n: F.ventes.n }) : F.ventes.n ? tr('svd.ventes', { n: F.ventes.n }) : '') : ''} attrs={{ 'data-sva-v': F && F.argent != null ? cts(F.argent) : '' }} onClick={F ? ouvrir('f-ventes', tr('sva.f.argent'), F.ventes) : null}/>
            </div>
          </div>

          <div className="svd-geste" data-sva-section="offres">
            {tete('o', O)}
            <div className="svd-cases svd-cases-2">
              <Case k="sva-o-acceptees" lib={tr('sva.o.acceptees')} etat={etat(O)} val={O ? nbV(O.acceptees) : null} attrs={vAttr(O && O.acceptees)} onClick={O ? ouvrir('o-acceptees', tr('sva.o.acceptees'), O.acceptees) : null}/>
              <Case k="sva-o-contres" lib={tr('sva.o.contres')} etat={etat(O)} val={O ? nbV(O.contres) : null} attrs={vAttr(O && O.contres)} onClick={O ? ouvrir('o-contres', tr('sva.o.contres'), O.contres) : null}/>
              <Case k="sva-o-ventes" lib={tr('sva.o.ventes')} etat={etat(O)} val={O ? nbV(O.ventes) : null} sous={O ? tr('svd.sur', { k: O.ventes.n, n: O.txTouchees }) : ''} attrs={vAttr(O && O.ventes)} onClick={O ? ouvrir('o-ventes', tr('sva.o.ventes'), O.ventes) : null}/>
              <Case k="sva-o-prix" lib={tr('sva.o.prix')} etat={etat(O)} val={O && O.prixPct != null ? pct(O.prixPct) : null} sous={O ? (O.prixPct != null ? tr('sva.o.prixSous', { k: O.kPrix }) : tr('sva.pasAssez')) : ''} attrs={{ 'data-sva-v': O && O.prixPct != null ? String(O.prixPct) : '' }} onClick={O ? ouvrir('o-ventes', tr('sva.o.ventes'), O.ventes) : null}/>
            </div>
          </div>

          <div className="svd-geste" data-sva-section="baisses">
            {tete('b', B)}
            <div className="svd-cases svd-cases-2">
              <Case k="sva-b-faites" lib={tr('sva.b.faites')} etat={etat(B)} val={B ? nbV(B.faites) : null} attrs={vAttr(B && B.faites)} onClick={B ? ouvrir('b-faites', tr('sva.b.faites'), B.faites) : null}/>
              <Case k="sva-b-vendues" lib={tr('sva.b.vendues')} etat={etat(B)} val={B ? nbV(B.vendues) : null} sous={B ? (B.taux != null ? pct(B.taux) + ' · ' + tr('sva.b.recul', { k: B.vendRecul, n: B.recul }) : tr('sva.b.recul', { k: B.vendRecul, n: B.recul })) : ''}
                attrs={{ ...vAttr(B && B.vendues), 'data-sva-taux': B && B.taux != null ? String(B.taux) : '' }} onClick={B ? ouvrir('b-vendues', tr('sva.b.vendues'), B.vendues) : null}/>
            </div>
          </div>

          <div className="svd-geste" data-sva-section="ia">
            {tete('ia', I)}
            {I && I.absente ? <p className="svd-note" data-sva-ia-absente="">{tr('sva.ia.absente')}</p> : (
              <div className="svd-cases svd-cases-2">
                <Case k="sva-ia-reponses" lib={tr('sva.ia.reponses')} etat={etat(I)} val={I ? nbV(I.reponses) : null} attrs={vAttr(I && I.reponses)} onClick={I ? ouvrir('ia-reponses', tr('sva.ia.reponses'), I.reponses) : null}/>
                <Case k="sva-ia-avendeur" lib={tr('sva.ia.aToi')} etat={etat(I)} val={I ? nbV(I.aJulien) : null} attrs={vAttr(I && I.aJulien)} onClick={I ? ouvrir('ia-avendeur', tr('sva.ia.aToi'), I.aJulien) : null}/>
                <Case k="sva-ia-ventes" lib={tr('sva.ia.ventes')} etat={etat(I)} val={I ? nbV(I.ventes) : null} sous={I ? tr('svd.sur', { k: I.ventes.n, n: I.convs }) : ''} attrs={vAttr(I && I.ventes)} onClick={I ? ouvrir('ia-ventes', tr('sva.ia.ventes'), I.ventes) : null}/>
                <Case k="sva-ia-taux" lib={tr('sva.f.taux')} etat={etat(I)} val={I && I.taux != null ? pct(I.taux) : null} sous={I ? (I.taux != null ? tr('svd.sur', { k: I.ventes.n, n: I.convs }) : tr('sva.pasAssez')) : ''} attrs={{ 'data-sva-v': I && I.taux != null ? String(I.taux) : '' }} onClick={I ? ouvrir('ia-ventes', tr('sva.ia.ventes'), I.ventes) : null}/>
              </div>
            )}
          </div>
        </div>

        {A.comptes.length > 1 || (A.comptes.length === 1 && compte) ? <div className="sva-comptes" data-sva-comptes={String(A.comptes.length)}>
          <p className="svd-geste-tete"><b>{tr('sva.parCompte')}</b><span/></p>
          <Rangs k="sva-comptes" groupes={A.comptes.map((c) => ({ ...c, k: c.cle, n: c.total, mesure: c.total }))} max={Math.max(0, ...A.comptes.map((c) => c.total))} premier={compte || ''}
            logo={(g) => (LOGO[site(g.k)] ? <LogoSite site={LOGO[site(g.k)]} taille={18}/> : null)} nom={(g) => nomCpt(g.site, g.compte)} val={(g) => tr('svd.gestesN', { n: g.total })}
            onRang={(g) => setCompte(g.k === compte ? '' : g.k)}/>
        </div> : null}
        <div className="svd-pq"><Pourquoi>{tr('sva.pq')}</Pourquoi></div>
      </div>

      <Feuille ouverte={!!liste} onFermer={() => setListe(null)} titre={liste ? liste.titre : ''} detente="pleine" z={Z_PAGE + 1000} attrs={{ 'data-sva-liste': liste ? liste.k : '' }}>
        {liste ? <><p className="svd-liste-n" data-sva-liste-n={String(liste.lignes.length)}>{tr('svd.gestesN', { n: liste.lignes.length })}</p>
          <ul className="svd-articles" role="list">
            {liste.lignes.slice(0, 300).map((l) => (
              <li key={l.k} className="svd-article" data-sva-ligne={l.k} data-sva-ligne-vente={l.vente ? l.vente.id : ''}>
                <span className="svd-article-logo">{LOGO[l.site] ? <LogoSite site={LOGO[l.site]} taille={20}/> : null}</span>
                <span className="svd-article-txt">
                  <span className="svd-article-titre">{l.vente && l.vente.numero ? <b className="svd-article-num">N°{l.vente.numero}</b> : null}{titreDe(l)}</span>
                  <span className="svd-article-sous">{[dateLoc(l.t, { day: 'numeric', month: 'short' }), nomCpt(l.site, l.compte),
                    l.favAvant != null && l.favApres != null && liste.k === 'r-fav' ? `${nombre(l.favAvant)} → ${nombre(l.favApres)}` : null,
                    l.vuesAvant != null && l.vuesApres != null && liste.k === 'r-vues' ? `${nombre(l.vuesAvant)} → ${nombre(l.vuesApres)}` : null].filter(Boolean).join(' · ')}</span>
                </span>
                <span className="svd-article-chiffres">
                  {l.vente ? <><span className="svd-article-flux">{eur(l.vente.eur)}</span><b className="svd-article-brut">{tr('sva.vendueEn', { v: jours_(Math.max(0, Math.round(((l.vente.ts - l.t) / 864e5) * 10) / 10)) })}</b></>
                    : <span className="svd-article-flux">{tr('sva.pasVendue')}</span>}
                </span>
              </li>
            ))}
          </ul></> : null}
      </Feuille>
    </section>
  );
}
const jours_ = (j) => jours(j);

export default MesChiffres;
