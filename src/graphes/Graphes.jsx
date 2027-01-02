// ════════════════════════════════════════════════════════════════════════════
//  LES GRAPHIQUES D'ARGENT ET DES STATISTIQUES (26 déc. 2026). Julien : « que des statistiques, que des graphiques, que des données, pas
//  beaucoup de phrases », « sobre, magnifique, minimaliste ».
//  LA COMPOSITION : UN grand graphique, et à côté (dessous au téléphone) une liste calme — un nom, un petit dessin, une valeur. Toucher une
//  ligne la met en grand. Aucune phrase visible : la phrase et les précisions sont derrière « ? », la couverture s'écrit en chiffres
//  (« 605 / 833 »). Aucune règle ici : les calculs sont dans src/graphes/calculs.js (audités), les ventes viennent de leurs propriétaires :
//    · V   = `liveStats.venduLignes` (`ventesFaites`, la source de « Vendu ») : date de VENTE, tous les sites, comptes choisis ;
//    · le relevé des ventes finalisées (`useReleveStats`) pour la marque, la taille, le prix d'achat, les frais, le délai ;
//    · les publications des colis (`vrm_stats_transporteurs_*`, 4 mois) pour les transporteurs et les points relais.
//  Pas su ⇒ « — » et le geste, jamais un zéro inventé. Un compte neuf voit la même liste, à « — ».
//  Chargé À LA DEMANDE (src/graphes/Porte.jsx) : rien au démarrage. Audit : scripts/audit-graphes.cjs ; banc : scripts/bancs/graphes.cjs.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre, date as dateLoc, localeCourante } from '../i18n/index.js';
import { montant as montantE } from '../format.js';
import { articlesVendus } from '../statsVendeur.js';
import { reunirPubTransp, statsTransporteurs } from '../statsTransporteurs.js';
import { statsPointsRelais } from '../statsPointsRelais.js';
import { useReleveStats } from '../argent/releveStats.js';
import { useValeurStock } from '../CascadeVente.jsx';
import { stockDe } from '../argent/analyses.js';
import { objectifDuMoisYm, lireObjectif, CLE_OBJECTIF, ymDe } from '../objectifMois.js';
import { datePremiereMiseEnLigneMs, enTeteSession, load } from '../App.jsx';
import { lireTableFamilles } from '../categoriesLecture.js';
import { comparerRangees } from '../famillesTaille.js';
import { useTableTailles, rangerVentes } from '../famillesTailleLecture.js';
import { nomFamille, nomValeur } from '../famillesTailleNoms.js';
import { createPortal } from 'react-dom';
import { sujetsArgent } from './argentPlus.jsx';
import { LogoSite } from '../natif/LogoSite.jsx';
import * as K from './calculs.js';
import { conclusionsStats } from './conclusions.js';   // (31 déc., revue) « Ce que tes chiffres disent » : trois au plus
import ChoixDates, { nomPlage } from './ChoixDates.jsx';
import { Cadre, Mini, useLargeur, Courbe, Colonnes, Points, Anneau, Barres, Cascade, Entonnoir, Piles } from './pieces.jsx';
import './graphes.css';
import { MQ_ORDINATEUR } from '../coque.js';   // (29 déc.) LA règle de coque : le calendrier sur deux mois dans la coque d'ordinateur
import { useCalcul, usePatience } from '../calculs/useCalcul.js';

const SITES = ['Vinted', 'eBay', 'Leboncoin', 'Vestiaire', 'Ailleurs'];
const TON_SITE = { Vinted: 1, eBay: 2, Leboncoin: 3, Vestiaire: 4, Ailleurs: 5 };
const LOGO = { Vinted: 'vinted', eBay: 'ebay', Leboncoin: 'leboncoin', Vestiaire: 'vestiaire' };
const GRIS = 'var(--gx-gris)', DOUX = 'var(--gx-doux)', AVANT = 'var(--gx-avant)', VIF = 'var(--vrm-vif)';
// Une seule teinte, du plus fort au plus faible : marques, comptes, transporteurs (le bleu et l'ocre restent aux sites).
const teinte = (i) => `var(--gx-t${Math.min(i, 5) + 1})`;
const nomSite = (s) => (s === 'Ailleurs' ? tr('gx.ailleurs') : s);
// Les montants : centimes → « 1 234,50 € », toujours (27 déc. : le même nombre que les carrés d'Argent ; les axes gardent `court`).
const mC = (c) => montantE(c / 100, { centimes: 'toujours' });
const court = (v) => (Math.abs(v) >= 10000 ? `${nombre(v / 1000, { maximumFractionDigits: 0 })}\u00a0k€` : Math.abs(v) >= 1000 ? `${nombre(v / 1000, { maximumFractionDigits: 1 })}\u00a0k€` : `${nombre(v, { maximumFractionDigits: v < 10 && v % 1 ? 1 : 0 })}\u00a0€`);
const maj = (t) => (t ? t.charAt(0).toLocaleUpperCase(localeCourante()) + t.slice(1) : t);
const nomMois = (t, o = { month: 'long', year: 'numeric' }) => dateLoc(t, o);
const moisCourt = (m) => dateLoc(new Date(2024, m, 1), { month: 'short' }).replace(/\.$/, '');
const jourCourt = (t) => dateLoc(t, { day: 'numeric', month: 'short' }).replace(/\.$/, '');
const moisAn = (t) => dateLoc(t, { month: 'short', year: 'numeric' });
const nomJour = (j, o = 'long') => dateLoc(new Date(2024, 0, 1 + j), { weekday: o }).replace(/\.$/, '');   // le 1er janv. 2024 est un lundi
const nomPays = (cc) => { try { return new Intl.DisplayNames([localeCourante()], { type: 'region' }).of(cc) || cc; } catch (_) { return cc; } };
const nomCompte = (k) => { const i = k.indexOf('|'), s = k.slice(0, i), c = k.slice(i + 1); return !c ? nomSite(s) : s === 'Vinted' ? c : `${c.length > 14 ? '…' + c.slice(-4) : c} · ${nomSite(s)}`; };
const pc = (x) => `${nombre(x, { maximumFractionDigits: 0 })}\u00a0%`;
const nV = (n) => tr('gx.nVentes', { n });
// La couverture, en chiffres : « 605 / 833 », tue quand tout est connu.
const sur = (k, n) => (k < n ? `${nombre(k)}\u00a0/\u00a0${nombre(n)}` : '');
const lie = (...a) => a.filter(Boolean).join(' · ');

// Les couleurs des comptes suivent le COMPTE (son rang depuis le début), jamais son rang dans la période.
function tonsComptes(parts, ordre) {
  const pris = new Set(), out = {};
  for (const p of parts) { const r = ordre.indexOf(p.k); if (r >= 0 && r < 6) { out[p.k] = r + 1; pris.add(r + 1); } }
  for (const p of parts) if (!out[p.k] && !p.k.startsWith('_')) { const t = [1, 2, 3, 4, 5, 6].find((x) => !pris.has(x)); if (t) { out[p.k] = t; pris.add(t); } }
  return out;
}

// ── UN GRAPHIQUE DÉCRIT : { id, etat ('lu' | 'passu' | 'lecture'), nom, val, couv, aide, corps(h), mini, table, geste }. ──
const nomDe = (id, x) => (id === 'comparer' ? tr('gx.n.comparer') : id === 'colonnes' ? tr(x && (x.P.type === 'mois' || (x.P.type === 'plage' && x.P.a - x.P.de <= 62 * 864e5)) ? 'gx.n.jours' : 'gx.n.mois') : id === 'cumul' && x && x.argent ? tr('gx.n.vendu') : tr('gx.n.' + id));
const lu = (id, d) => ({ id, etat: 'lu', ...d });
const passu = (id, x, texte = '', geste = null) => ({ id, etat: 'passu', nom: nomDe(id, x), aide: [texte || tr('gx.aucune')], geste });
// (27 déc., chiffres) Les ventes sont LUES et la période n'en a aucune (le 1er du mois, le 1er janvier) : « 0,00 € · 0 vente »,
// comme la carte du dessous — jamais un grand « — » qui veut dire « pas su ». Lecture partielle, ou aucune vente depuis toujours (aucun compte relié ?) ⇒ « — », comme avant.
const aucune = (id, x) => (x.partiel || !(Array.isArray(x.V) && x.V.length) ? { ...passu(id, x), couv: x.partiel ? '' : tr('gx.aucune'), rienDuTout: !x.partiel && !x.site } : { ...passu(id, x), val: mC(0), couv: nV(0) });
const lecture = (id, x) => ({ id, etat: 'lecture', nom: nomDe(id, x) });

const BLOCS = {
  cumul(x) {
    const C = K.cumul(x.V, x.P, x.now); if (!C.total.n) return aucune('cumul', x);
    const dit = (P) => (P.type === 'annee' ? String(P.annee) : maj(nomMois(new Date(P.annee, P.mois, 1).getTime())));
    const reperes = (c, w) => {
      const n = c.nPas, L = [];
      if (c.b.type === 'mois') { for (const k of [0, 7, 14, 21, 28]) if (k < n) L.push({ k, t: String(k + 1) }); return L; }
      if (c.b.type === 'plage' && c.b.a - c.b.de <= 62 * 864e5) { const pas = n <= 10 ? 2 : 7; for (let k = 0; k < n; k += pas) L.push({ k, t: dateLoc(c.b.de + k * 864e5, { day: 'numeric', month: 'short' }).replace('.', '') }); return L; }
      if (c.b.type === 'annee') { for (let m = 0; m < 12; m += w < 480 ? 3 : 1) L.push({ k: Math.round((new Date(x.P.annee, m, 1) - c.b.de) / 864e5), t: moisCourt(m) }); return L; }
      const mois = Math.round((c.b.a - c.b.de) / 2629800000), saut = Math.max(1, Math.ceil(mois / (w < 480 ? 4 : 9)));
      for (let k = 0; k < mois; k += saut) { const d = new Date(new Date(c.b.de).getFullYear(), new Date(c.b.de).getMonth() + k, 1); L.push({ k: Math.round((d - c.b.de) / 864e5 / c.pas), t: dateLoc(d, { month: 'short', year: '2-digit' }).replace('.', '') }); }
      return L;
    };
    const T = K.colonnesPeriode(x.V, x.P, x.now), saut = Math.max(1, Math.floor(C.pts.length / 40));
    return lu('cumul', { nom: nomDe('cumul', x), val: mC(C.total.c), couv: lie(nV(C.total.n), x.P.type === 'tout' ? tr('gx.depuisMois', { d: moisAn(K.premiereVente(x.V)) }) : ''), legende: !!C.avant, aide: [x.partiel ? tr('gx.partiel') : '', x.P.type === 'tout' ? tr('gx.cumul.tout', { d: nomMois(K.premiereVente(x.V)) }) : ''],
      mini: { t: 'ligne', v: C.pts.filter((_, i) => i % saut === 0 || i === C.pts.length - 1).map((p) => p.c) },
      table: { tetes: [tr('gx.t.quand'), tr('gx.t.vendu'), tr('gx.t.ventes')], lignes: T.C.filter((c) => c.n).reverse().map((c) => ({ k: c.de, c: [T.grain === 'jour' ? dateLoc(c.de, { day: 'numeric', month: 'long' }) : maj(nomMois(c.de)), mC(c.c), nombre(c.n)] })) },
      corps: (h) => <Courbe h={h} C={C} montant={mC} court={court} dateDe={(t) => dateLoc(t, { day: 'numeric', month: 'short', year: 'numeric' })} reperes={reperes} nomSerie={x.P.type === 'tout' ? tr('gx.t.vendu') : dit(x.P)} nomAvant={C.avant ? dit(C.avant.P) : ''}/> });
  },
  comparer(x) {
    const Y = K.annees(x.V, x.now); if (!Y.length) return passu('comparer', x);
    const voulue = x.anC && Y.includes(x.anC) ? x.anC : x.P.type === 'tout' ? Y[Y.length - 1] : x.P.type === 'plage' ? Math.min(Y[Y.length - 1], Math.max(Y[0], new Date(x.P.a - 1).getFullYear())) : Math.min(Y[Y.length - 1], Math.max(Y[0], x.P.annee));
    const D = K.comparerAnnees(x.V, voulue, x.now), an = voulue, av = an - 1, sAn = String(an), sAv = String(av);
    const phrase = D.sansAvant ? tr('gx.comparer.premiere', { a: sAn }) : D.ecart == null ? tr('gx.comparer.debut', { a: sAv, d: D.debut ? nomMois(D.debut, { month: 'long' }) : '—' })
      : D.ecart === 0 ? tr('gx.comparer.egal', { a: sAn, b: sAv }) : tr(D.ecart > 0 ? 'gx.comparer.plus' : 'gx.comparer.moins', { a: sAn, b: sAv, p: Math.abs(D.ecart) });
    // (29 déc., chiffres) « 2025 / 2026 » dit un ÉCART ; l'année d'avant pas entière ⇒ l'écart n'est pas su : « — » et la raison (jamais le vendu de l'année sous ce nom).
    return lu('comparer', { nom: D.sansAvant ? sAn : `${sAv} / ${sAn}`, val: D.ecart != null ? `${D.ecart > 0 ? '+' : D.ecart < 0 ? '−' : ''}${pc(Math.abs(D.ecart))}` : D.sansAvant ? mC(D.c1.c) : '—',
      couv: D.sansAvant ? nV(D.c1.n) : lie(`${mC(D.c0.c)} → ${mC(D.c1.c)}`), legende: !D.sansAvant, aide: [phrase, D.enCours && !D.sansAvant ? tr('gx.comparer.memeJour') : ''],
      mini: { t: 'ligne', v: D.cur.filter((m) => !m.futur).map((m) => m.c) },
      choix: Y.length > 1 && x.setAnC ? <div className="gx-annee-choix" role="group" aria-label={tr('gx.t.annee')}>{Y.slice(-6).map((a) => <button key={a} type="button" className="gx-choix" aria-pressed={a === an ? 'true' : 'false'} data-gx-annee={a} onClick={() => x.setAnC(a)}>{a}</button>)}</div> : null,
      table: { tetes: [tr('gx.t.mois'), sAn, sAv], lignes: D.cur.map((m, i) => ({ k: i, c: [maj(moisCourt(i)), m.futur ? '—' : mC(m.c), D.prev[i].avant && !D.prev[i].n ? '—' : mC(D.prev[i].c)] })) },
      corps: (h) => <Points h={h} exact={mC} aria={phrase} court={court} libs={D.cur.map((m, i) => moisCourt(i))} attrs={{ 'data-gx-comparer': D.cur.map((m) => m.c).join(','), 'data-gx-comparer-avant': D.prev.map((m) => m.c).join(',') }}
        series={[...(D.sansAvant ? [] : [{ k: 'p', nom: sAv, avant: true, v: D.prev.map((m) => (m.avant && !m.n ? null : m.c)) }]), { k: 'c', nom: sAn, v: D.cur.map((m) => (m.futur ? null : m.c)) }]}
        lire={(i) => lie(maj(moisCourt(i)), D.sansAvant ? '' : `${av} ${D.prev[i].avant && !D.prev[i].n ? '—' : mC(D.prev[i].c)}`, `${an} ${D.cur[i].futur ? '—' : mC(D.cur[i].c)}`)}
        legende={D.sansAvant ? null : [{ k: 'p', nom: sAv, couleur: AVANT, tirets: true }, { k: 'c', nom: sAn, couleur: VIF }]}/> });
  },
  colonnes(x) {
    // (28 déc., Julien : « des graphiques en points reliés ») LE VENDU PAR JOUR (Mois) ou PAR MOIS (Année, Depuis le début) : une courbe à
    // points, un point par case ; pas su ⇒ un trou (`K.serieCases`). Les sites se lisent au toucher et dans le tableau.
    const T = K.colonnesPeriode(x.V, x.P, x.now); if (!T.C.some((c) => c.n)) return passu('colonnes', x);
    const S = SITES.filter((s) => T.C.some((c) => c.sites[s] > 0)), autres = [...new Set(T.C.flatMap((c) => Object.keys(c.sites)))].filter((s) => !SITES.includes(s)), tous = [...S, ...autres], jour = T.grain === 'jour';
    const nomC = (c) => (jour ? dateLoc(c.de, { weekday: 'short', day: 'numeric', month: 'short' }) : (moisAn(c.de)));
    const long = !jour && T.C.length > 14;
    const lib = (c) => { const d = new Date(c.de); return jour ? String(d.getDate()) : long ? dateLoc(d, { month: 'short', year: '2-digit' }).replace('.', '') : moisCourt(d.getMonth()); };
    const f = T.fort, v = K.serieCases(T.C, x.partiel), auM = (t) => (x.partiel ? tr('gx.auMoinsV', { v: t }) : t);
    const dire = (c, k) => (v[k] == null ? lie(nomC(c), '—') : lie(nomC(c), auM(mC(c.c)), nV(c.n), tous.length > 1 ? tous.filter((s) => c.sites[s]).map((s) => `${nomSite(s)} ${mC(c.sites[s])}`).join(' · ') : ''));
    // (28 déc., le coordinateur) au repos, le grand chiffre est le TOTAL de la période (la somme des points) ; un jour touché le remplace.
    const tot = T.C.reduce((t, c) => t + c.c, 0), nTot = T.C.reduce((t, c) => t + c.n, 0);
    // (29 déc., chiffres — « Meilleur mois 49 384 € » était le TOTAL de la période) Le nom dit LE mois (le jour) et la valeur est SON vendu :
    // la case unique en tête (`T.fort`, la règle de la phrase) ; égalité, une seule case ou lecture partielle ⇒ « — » et la raison.
    const sur1 = f && !x.partiel ? f : null;
    return lu('colonnes', { nom: sur1 ? `${nomDe('colonnes', x)} · ${jour ? jourCourt(sur1.de) : moisAn(sur1.de)}` : nomDe('colonnes', x), val: sur1 ? mC(sur1.c) : '—', couv: sur1 ? nV(sur1.n) : '', aide: [f ? tr(jour ? 'gx.colonnes.jour' : 'gx.colonnes.mois', { q: jour ? dateLoc(f.de, { weekday: 'long', day: 'numeric' }) : nomMois(f.de), m: mC(f.c) }) : tr(jour ? 'gx.colonnes.aucunJour' : 'gx.colonnes.aucunMois'), x.partiel ? tr('gx.partiel') : ''],
      mini: { t: 'ligne', v: v.filter((q) => q != null) },
      table: { tetes: [tr('gx.t.quand'), ...(tous.length > 1 ? tous.map(nomSite) : []), tr('gx.t.total')], lignes: T.C.filter((c) => c.n).reverse().map((c) => ({ k: c.de, c: [nomC(c), ...(tous.length > 1 ? tous.map((s) => (c.sites[s] ? mC(c.sites[s]) : '—')) : []), mC(c.c)] })) },
      corps: (h) => <Points h={h} exact={mC} aria={`${tr('gx.colonnes.titre')} : ${auM(mC(T.C.reduce((t, c) => t + c.c, 0)))}`} court={court} libs={T.C.map(lib)} attrs={{ 'data-gx-colonnes': T.C.map((c) => c.c).join(',') }}
        series={[{ k: 'v', nom: tr('gx.t.vendu'), v }]} lire={(k) => dire(T.C[k], k)}/> });
  },
  annees(x) {
    const A = K.parAnnee(x.V, x.now); if (!A.some((a) => a.n)) return passu('annees', x);
    const T = A.filter((a) => !a.enCours).sort((p, q) => q.c - p.c), cur = A[A.length - 1], record = T.length && cur.enCours && cur.c > T[0].c, tri = A.slice().sort((p, q) => q.c - p.c), best = tri[0];
    // (29 déc., chiffres) « Par année 22 837 € » ne disait pas QUELLE année : le nom la dit (« Meilleure année · 2025 ») ; deux années à égalité ⇒ « — ».
    const seule = !tri[1] || best.c > tri[1].c;
    return lu('annees', { nom: seule ? `${tr('gx.n.anneeBest')} · ${best.annee}` : tr('gx.n.anneeBest'), val: seule ? mC(best.c) : '—', couv: seule ? nV(best.n) : '', aide: [!seule ? tr('gx.annees.egal') : A.length === 1 ? '' : record ? tr('gx.annees.record', { a: String(cur.annee) }) : tr('gx.annees.best', { a: String(best.annee) }), cur.enCours ? tr('gx.annees.enCours', { a: String(cur.annee) }) : ''],
      mini: { t: 'barres', v: A.map((a) => a.c), i: A.indexOf(best) },
      table: { tetes: [tr('gx.t.annee'), tr('gx.t.vendu'), tr('gx.t.ventes')], lignes: A.slice().reverse().map((a) => ({ k: a.annee, c: [String(a.annee), mC(a.c), nombre(a.n)] })) },
      corps: (h) => <Colonnes h={h} aria={tr('gx.annees.sous')} court={court} attrs={{ 'data-gx-annees': A.map((a) => a.c).join(',') }} lire={(g) => lie(g.lib, mC(g.a.c), nV(g.a.n))}
        groupes={A.map((a) => ({ k: a.annee, lib: String(a.annee), a, fort: a.enCours, ecrit: A.length <= 6 ? court(a.c / 100) : '', barres: [{ v: a.c / 100, couleur: a.annee === best.annee ? VIF : DOUX }] }))}/> });
  },
  site(x) {
    const R = K.parts(x.Vp, (l) => l.plateforme); if (!R.n) return passu('site', x);
    const L = R.parts.map((p) => ({ ...p, nom: p.k === '_sans' ? tr('gx.sansSite') : p.k === '_autres' ? tr('gx.autresN', { n: p.autres }) : nomSite(p.k), couleur: p.k.startsWith('_') ? GRIS : teinte((TON_SITE[p.k] || 6) - 1) }));   // (29 déc., v18-stats — « les graphiques font mal aux yeux ») une seule teinte, du plus fort au plus faible, comme les marques
    return parAnneau('site', x, R, L, tr('gx.t.site'), tr('gx.site.aria'), R.groupes === 1 ? '' : tr('gx.site.titre', { p: L[0].pct, s: L[0].nom }));
  },
  compte(x) {
    const cle = (l) => (l.compte || l.plateforme ? `${l.plateforme || ''}|${l.compte || ''}` : ''), R = K.parts(x.Vp, cle); if (!R.n || !R.groupes) return passu('compte', x);
    const ordre = K.parts(x.V, cle, 99).parts.map((p) => p.k), T = tonsComptes(R.parts, ordre);
    const L = R.parts.map((p) => ({ ...p, nom: p.k === '_sans' ? tr('gx.sansCompte') : p.k === '_autres' ? tr('gx.autresN', { n: p.autres }) : nomCompte(p.k), couleur: p.k.startsWith('_') ? GRIS : teinte((T[p.k] || 6) - 1) }));
    return parAnneau('compte', x, R, L, tr('gx.t.compte'), tr('gx.compte.aria'), R.groupes === 1 ? '' : tr('gx.compte.titre', { p: L[0].pct, s: L[0].nom }));
  },
  chaleur(x) { return dChaleur(x.Vp); },
  semaine(x) {
    const R = K.semaineVentes(x.Vp); if (!R || !R.n) return passu('semaine', x);
    const f = R.fort;
    return lu('semaine', { nom: nomDe('semaine', x), val: f ? maj(nomJour(f.j)) : tr('gx.pareil'), couv: f ? nV(f.n) : '', aide: [], mini: { t: 'barres', v: R.jours.map((d) => d.n), i: f ? f.j : -1 },
      table: { tetes: [tr('gx.t.jour'), tr('gx.t.ventes'), tr('gx.t.vendu'), '%'], lignes: R.jours.map((d) => ({ k: d.j, c: [maj(nomJour(d.j)), nombre(d.n), mC(d.c), pc((d.n / R.n) * 100)] })) },
      corps: (h) => <Colonnes h={h} axeEntier unite={tr('gx.u.ventes')} aria={tr('gx.n.semaine')} court={(v) => nombre(v)} attrs={{ 'data-gx-semaine': R.jours.map((d) => d.n).join(',') }} lire={(g) => lie(maj(nomJour(g.d.j)), nV(g.d.n), mC(g.d.c))} groupes={R.jours.map((d) => ({ k: d.j, d, lib: maj(nomJour(d.j, 'short')), barres: [{ v: d.n, couleur: f && f.j === d.j ? VIF : DOUX }] }))}/> });
  },
  categorie(x) {
    if (x.E === undefined || x.familles === undefined) return lecture('categorie', x);
    const de = (a) => { const it = a.item && x.items ? x.items[a.item] : null, c = a.cat || (it && it.cat), f = c && x.familles ? x.familles[String(c)] : '';   // (31 déc.) la catégorie de SA commande d'abord (lue sur toutes les ventes mesurées)
      return f ? tr(f === 'chaussures' ? 'pmasse.mod.f.chaussures' : 'gx.f.' + f) : ''; };
    const R = x.Ep && x.familles ? K.rangs(x.Ep, de, 5) : null; if (!R || !R.L.length) return passu('categorie', x, tr(R ? 'gx.categorie.rien' : 'gx.passu'));
    return parCamembert('categorie', x, R, (k) => k, tr('gx.n.categorie'), tr('gx.n.categorie'));
  },
  prix(x) {
    const R = K.prixClasses(x.Vp); if (!R.n) return passu('prix', x);
    const nom = (c) => (c.a === Infinity ? `${c.de}\u00a0€ +` : `${c.de}–${c.a}\u00a0€`);
    return lu('prix', { nom: nomDe('prix', x), val: mC(R.moyen), couv: tr('gx.enMoyenne'), aide: [R.fort ? tr('gx.prix.fort', { q: R.fort.a === Infinity ? tr('gx.etPlus', { v: R.fort.de }) : tr('gx.entrePrix', { a: R.fort.de, b: R.fort.a }) }) : ''], mini: { t: 'barres', v: R.classes.map((c) => c.n), i: R.fort ? R.classes.indexOf(R.fort) : -1 },
      table: { tetes: [tr('gx.t.prix'), tr('gx.t.ventes'), '%'], lignes: R.classes.map((c) => ({ k: c.de, c: [nom(c), nombre(c.n), pc((c.n / R.n) * 100)] })) },
      corps: (h) => <Colonnes h={h} axeEntier unite={tr('gx.u.ventes')} aria={tr('gx.prix.titre')} court={(v) => nombre(v)} attrs={{ 'data-gx-prix': R.classes.map((c) => c.n).join(',') }} lire={(g) => lie(nom(g.c), nV(g.c.n))}
        groupes={R.classes.map((c) => ({ k: c.de, lib: c.a === Infinity ? `${c.de}+` : String(c.de), c, barres: [{ v: c.n, couleur: R.fort === c ? VIF : DOUX }] }))}/> });
  },
  cascade(x) { const y = new Date(x.now).getFullYear() - 1, lim = new Date(y, 0, 1).getTime(); if (x.benefice !== null) return dBenefice(x.benefice, x.onPrix); return dCascade(x.Ap, { onPrix: x.onPrix, depuis: x.b.de < lim ? y : 0, hors: x.b.a <= lim }); },
  entonnoir(x) {
    if (x.E === undefined) return lecture('entonnoir', x);
    const E = K.entonnoir(x.items, x.E, x.b, x.ecarte); if (!E || !E.enLigne) return passu('entonnoir', x, tr(E ? 'gx.ent.rien' : 'gx.passu'));
    const p1 = Math.round((E.favori / E.enLigne) * 100), p2 = E.favori ? Math.round((E.vendues / E.favori) * 100) : 0;
    return lu('entonnoir', { nom: nomDe('entonnoir', x), val: pc(p1), couv: `${nombre(E.favori)}\u00a0/\u00a0${nombre(E.enLigne)}`, aide: [tr('gx.ent.phrase', { n: p1 }), tr('gx.ent.sous'), E.sansFavori ? tr('gx.ent.sansFavori', { n: E.sansFavori }) : ''], mini: { t: 'jauge', v: E.favori / E.enLigne },
      table: { tetes: [tr('gx.t.etape'), tr('gx.t.annonces'), '%'], lignes: [['l', tr('gx.ent.enLigneC'), E.enLigne], ['f', tr('gx.ent.favoriC'), E.favori], ['v', tr('gx.ent.venduesC'), E.vendues]].map(([k, t, n]) => ({ k, c: [t, nombre(n), pc((n / E.enLigne) * 100)] })) },
      corps: (h) => <Entonnoir h={Math.min(h, 460)} aria={tr('gx.ent.titre')} marches={[{ k: 'l', v: E.enLigne, ecrit: nombre(E.enLigne), sous: tr('gx.ent.enLigneC') }, { k: 'f', v: E.favori, ecrit: nombre(E.favori), sous: `${tr('gx.ent.favoriC')} · ${pc(p1)}` }, { k: 'v', v: E.vendues, ecrit: nombre(E.vendues), sous: `${tr('gx.ent.venduesC')} · ${pc(p2)}` }]}/> });
  },
  delai(x) { return x.E === undefined ? lecture('delai', x) : dDelai(x.Ep); },
  marque(x) {
    if (x.E === undefined) return lecture('marque', x);
    const R = x.Ep && K.rangs(x.Ep, (a) => a.marque, 5); if (!R || !R.L.length) return passu('marque', x, tr(R ? 'gx.marque.rien' : 'gx.passu'));
    const d = parCamembert('marque', x, R, (k) => k, tr('gx.t.marque'), tr('gx.marque.titre'));
    // (29 déc., v18-stats — « dans les marques, j'aimerais bien pouvoir choisir ») toucher une marque : SES chiffres, par sa marque LUE.
    const choisie = x.mq && R.L.some((g) => g.k === x.mq) ? x.mq : '', F = choisie ? K.chiffresMarque(x.Ep, x.Ap, choisie) : null;
    const choix = x.setMq ? <div className="gx-annee-choix gx-marques-choix" role="group" aria-label={tr('gx.marque.choisir')}>{R.L.map((g) => <button key={g.k} type="button" className="gx-choix" aria-pressed={g.k === choisie ? 'true' : 'false'} data-gx-marque={g.k} onClick={() => x.setMq(g.k === choisie ? '' : g.k)}>{g.k}</button>)}</div> : null;
    if (!F) return { ...d, choix };
    const brut = F.brut == null ? '—' : `${F.brut < 0 ? '−' : ''}${mC(Math.abs(F.brut))}`;
    return { ...d, choix, nom: `${tr('gx.t.vendu')} · ${choisie}`, val: F.lus ? (F.lus < F.n ? tr('gx.auMoinsV', { v: mC(F.c) }) : mC(F.c)) : '—', couv: lie(choisie, nV(F.n), x.periode),
      corps: () => <Barres aria={tr('gx.marque.de', { k: choisie })} attrs={{ 'data-gx-fiche-marque': choisie, 'data-gx-n': String(F.n), 'data-gx-c': String(F.c), 'data-gx-kb': String(F.kb), 'data-gx-brut': F.brut == null ? '' : String(F.brut) }} L={[
        { k: 'n', nom: tr('gx.t.ventes'), v: 0, ecrit: nombre(F.n), neutre: true },
        { k: 'c', nom: tr('gx.t.vendu'), v: 0, ecrit: F.lus ? mC(F.c) : '—', sous: F.lus < F.n ? tr('dg.t.prix', { k: nombre(F.lus), n: nombre(F.n) }) : '', neutre: true },
        { k: 'moyen', nom: tr('gx.marque.moyen'), v: 0, ecrit: F.moyen == null ? '—' : mC(F.moyen), neutre: true },
        { k: 'brut', nom: tr('gx.n.cascade'), v: 0, ecrit: brut, sous: F.kb ? tr('gx.marque.surPrix', { k: nombre(F.kb), n: nombre(F.nReleve == null ? F.n : F.nReleve) }) : tr('gx.marque.aucunPrix'), neutre: true }]}/> };
  },
  // (31 déc., Julien : « pour les stats de taille, adapte s'il y a des livres ou des vêtements ») UNE famille à la fois (src/famillesTaille.js) :
  // la plus vendue d'abord, les autres d'un toucher ; un 38 de pantalon n'est jamais sous le 38 des chaussures ; un livre dit sa catégorie.
  taille(x) {
    if (x.E === undefined) return lecture('taille', x);
    if (!x.Ep) return passu('taille', x, tr('gx.passu'));
    const F = rangerVentes(x.Ep, x.tableT), nF = new Map(); for (const r of F.de.values()) if (!r.non) nF.set(r.sec, (nF.get(r.sec) || 0) + 1);
    const T = F.sections.slice().sort((a, b) => nF.get(b) - nF.get(a)), sec = T.includes(x.famT) ? x.famT : T[0];
    if (!sec) return passu('taille', x, tr('gx.taille.rien'));
    const D = x.Ep.map((a, i) => ({ a, r: F.de.get(i) })).filter((y) => y.r && y.r.sec === sec && !y.r.non), info = new Map(D.map((y) => [y.r.cle, y.r])), cats = D.every((y) => y.r.categorie);
    const R = K.rangs(D.map((y) => ({ ...y.a, k: y.r.cle })), (a) => a.k, 12), nomV = (k) => nomValeur(info.get(k)), sans = [...F.de.values()].filter((r) => r.non).length;
    const L = R.L.slice().sort((p, q) => comparerRangees({ ...info.get(p.k), n: p.n }, { ...info.get(q.k), n: q.n })), f = R.fort, plus = T.length > 1 ? nomFamille(sec) : '';
    const choix = T.length > 1 && x.setFamT ? <div className="gx-annee-choix" role="group" aria-label={tr('gx.n.categorie')}>{T.map((t) => <button key={t} type="button" className="gx-choix" aria-pressed={t === sec ? 'true' : 'false'} data-gx-famille={t} data-gx-famille-n={String(nF.get(t))} onClick={() => x.setFamT(t)}>{nomFamille(t)}</button>)}</div> : null;
    const tete = tr(cats ? 'gx.n.categorie' : 'gx.t.taille'), aide = [f || cats ? '' : tr('gx.taille.egal'), R.autres && !cats ? tr('gx.taille.autres', { n: R.autres.n }) : '', sans ? tr('gx.taille.sans', { n: sans }) : '', sec === 'chaussures' && F.nonLues ? tr('va.fam.nonLues', { n: F.nonLues }) : ''];
    // (29 déc., chiffres) la taille LA PLUS vendue, seule en tête (la règle `fort`) ; sinon « — » (jamais la première d'une égalité).
    return lu('taille', { nom: cats ? lie(tete, plus) : lie(nomDe('taille', x), plus), val: f ? nomV(f.k) : '—', couv: lie(f ? nV(f.n) : '', T.length > 1 ? nV(R.n) : sur(R.n, R.n + sans)), aide, choix, mini: { t: 'barres', v: L.map((g) => g.n), i: f ? L.findIndex((g) => g.k === f.k) : -1 },
      table: { tetes: [tete, tr('gx.t.ventes'), tr('gx.t.vendu')], lignes: L.map((g) => ({ k: g.k, c: [nomV(g.k), nombre(g.n), g.lus ? mC(g.c) : '—'] })) },
      corps: (h) => (cats ? <Barres aria={lie(tete, plus)} attrs={{ 'data-gx-tailles': sec }} L={L.map((g, i) => ({ k: g.k, nom: nomV(g.k), v: g.n, ecrit: nV(g.n), couleur: i ? DOUX : VIF }))}/>
        : <Colonnes h={h} axeEntier unite={tr('gx.u.ventes')} aria={lie(tr('gx.taille.titre'), plus)} attrs={{ 'data-gx-tailles': sec }} court={(v) => nombre(v)} lire={(g) => lie(tr('gx.taille.de', { k: nomV(g.k) }), nV(g.g.n), g.g.lus ? mC(g.g.c) : '')}
          groupes={L.map((g) => ({ k: g.k, lib: nomV(g.k).length > 6 ? nomV(g.k).split('/')[0].trim().slice(0, 6) : nomV(g.k), g, barres: [{ v: g.n, couleur: f && f.k === g.k ? VIF : DOUX }] }))}/>) });
  },
  pays(x) {
    if (x.E === undefined) return lecture('pays', x);
    const R = x.Ep && K.rangs(x.Ep, (a) => a.pays, 5); if (!R || !R.L.length) return passu('pays', x, tr(R ? 'gx.aucune' : 'gx.passu'));
    return parCamembert('pays', x, R, nomPays, tr('gx.n.pays'), tr('gx.pays.titre'));
  },
  transporteurs(x) {
    const p = x.pub, T = statsTransporteurs({ ventes: p.ventes.L, achats: p.achats.L, de: x.now - 120 * 864e5, a: x.now + 864e5, site: x.site ? String(x.site).toLowerCase() : 'toutes' });
    const cotes = [['ventes', T.ventes], ['achats', T.achats]].filter(([, c]) => c && c.total > 0);
    if (!cotes.length) return passu('transporteurs', x, tr(p.ventes.L || p.achats.L ? 'gx.transp.rien' : 'gx.transp.passu'), gesteAchats(x));
    const tous = new Map(); for (const [, c] of cotes) for (const t of c.transporteurs) { const g = tous.get(t.cle) || { k: t.cle, nom: t.nom, n: 0 }; g.n += t.n; tous.set(t.cle, g); }
    const L = [...tous.values()].sort((a, b) => b.n - a.n), couleur = (k) => { const i = L.findIndex((t) => t.k === k); return i >= 0 ? teinte(i) : GRIS; };
    const v = cotes[0][1], f = v.transporteurs[0] || null;
    const lignes = cotes.map(([k, c]) => ({ k, nom: tr('gx.transp.' + k), ecrit: tr('gx.nColis', { n: c.total }), parts: [...c.transporteurs.map((t) => ({ k: t.cle, nom: t.nom, v: t.n, ecrit: `${tr('gx.nColis', { n: t.n })} · ${t.part}\u00a0%`, couleur: couleur(t.cle) })), ...(c.inconnu ? [{ k: 'pas-lu', nom: tr('gx.transp.inconnu'), v: c.inconnu.n, ecrit: tr('gx.nColis', { n: c.inconnu.n }), couleur: GRIS }] : [])] }));
    return lu('transporteurs', { nom: nomDe('transporteurs', x), val: f ? f.nom : '—', couv: lie(f ? `${f.part}\u00a0%` : '', tr('gx.mois4')), aide: [f ? tr(cotes[0][0] === 'ventes' ? 'gx.transp.fortV' : 'gx.transp.fortA', { p: f.part, t: f.nom }) : '', tr('gx.quatreMois')], mini: { t: 'parts', v: lignes[0].parts },
      table: { tetes: [tr('gx.t.transp'), ...lignes.map((l) => l.nom)], lignes: L.map((t) => ({ k: t.k, c: [t.nom, ...lignes.map((l) => { const q = l.parts.find((y) => y.k === t.k); return q ? nombre(q.v) : '0'; })] })) },
      corps: () => <Piles lignes={lignes} attrs={{ 'data-gx-transporteurs': lignes.map((l) => l.parts.map((q) => q.v).join('+')).join(',') }} legende={[...L.map((t) => ({ k: t.k, nom: t.nom, couleur: couleur(t.k) })), ...(cotes.some(([, c]) => c.inconnu) ? [{ k: 'pas-lu', nom: tr('gx.transp.inconnu'), couleur: GRIS }] : [])]}/> });
  },
  points(x) {
    const p = x.pub, L0 = Array.isArray(p.achats.L) && x.site ? p.achats.L.filter((l) => l && l.site === String(x.site).toLowerCase()) : p.achats.L;
    const R = statsPointsRelais({ lignes: L0, maintenant: x.now });
    if (!R || !R.total) return passu('points', x, tr(R ? 'gx.points.aucun' : 'gx.points.passu'), gesteAchats(x));
    if (!R.points.length) return { ...passu('points', x, tr('gx.points.pasEncore', { n: R.total }), gesteAchats(x)), couv: `0\u00a0/\u00a0${nombre(R.total)}` };
    const nom = (q) => q.nom || q.rue || tr('gx.points.sansNom'), jN = (v) => (v == null ? '—' : tr('gx.jN', { n: nombre(v, { maximumFractionDigits: 1 }) })), T = R.points.slice(0, 8), reste = R.points.slice(8), nR = reste.reduce((s, q) => s + q.n, 0), f = R.points[0], part = (n) => Math.round((n / R.identifies) * 100);
    const L = [...T.map((q) => ({ k: q.cle, nom: nom(q), sous: lie(q.ville || q.cp, q.acheminement.mediane != null ? tr('gx.points.delai', { n: nombre(q.acheminement.mediane, { maximumFractionDigits: 1 }) }) : ''), v: q.n, ecrit: `${nombre(q.n)} · ${part(q.n)}\u00a0%` })), ...(reste.length ? [{ k: '_autres', nom: tr('gx.points.autres', { n: reste.length }), v: nR, ecrit: `${nombre(nR)} · ${part(nR)}\u00a0%`, neutre: true }] : [])];
    return lu('points', { nom: nomDe('points', x), val: nom(f), couv: lie(`${part(f.n)}\u00a0%`, sur(R.identifies, R.total), tr('gx.mois4')), aide: [tr('gx.points.sur', { k: R.identifies, n: R.total }), tr('gx.quatreMois'), R.identifies < K.MIN_POINTS ? tr('gx.points.peuNote') : ''], mini: { t: 'parts', v: L.map((q, i) => ({ ...q, couleur: i ? DOUX : VIF })) },
      table: { tetes: [tr('gx.t.point'), tr('gx.t.ville'), tr('gx.t.colis'), tr('gx.t.arrive')], lignes: R.points.slice(0, 40).map((q) => ({ k: q.cle, c: [nom(q), q.ville || q.cp || '—', nombre(q.n), jN(q.acheminement.mediane)] })) },
      corps: () => <Barres aria={tr('gx.points.titre')} attrs={{ 'data-gx-points': R.points.map((q) => q.n).join(','), 'data-gx-points-pas-lus': String(R.pasLu) }} L={L}/> });
  },
};
function parAnneau(id, x, R, L, tete, aria, phrase) {
  return lu(id, { nom: nomDe(id, x), val: L[0].nom, couv: `${L[0].pct}\u00a0%`, aide: [phrase], mini: { t: 'parts', v: L }, table: { tetes: [tete, tr('gx.t.vendu'), tr('gx.t.ventes'), '%'], lignes: L.map((p) => ({ k: p.k, c: [p.nom, mC(p.c), nombre(p.n), `${p.pct}\u00a0%`] })) },
    corps: (h) => <Anneau taille={h > 300 ? 280 : 184} aria={aria} parts={L} centre={court(R.c / 100)} sousCentre={nV(R.n)} valeurDe={(p) => mC(p.c)}/> });
}
// (28 déc., Julien : « des camemberts pour la répartition par marque ») LE CAMEMBERT D'UN CLASSEMENT : 5 parts + « autres », en nombre de
// ventes (le prix n'est pas lu partout) ; chaque part dit son nom, son % et son montant (« au moins » quand un de ses prix manque). Les
// parts font le total du centre ; ce qui n'a pas de clé lue est dit à part (« 605 / 833 »), jamais rangé dans une part.
function parCamembert(id, x, R, nom, tete, titre) {
  const Q = K.partsDeRangs(R), L = Q.parts.map((p, i) => ({ ...p, nom: p.k === '_autres' ? tr('gx.autresN', { n: p.autres }) : nom(p.k), couleur: p.k === '_autres' ? GRIS : teinte(i) }));
  const val = (p) => (!p.lus ? '—' : p.lus < p.n ? tr('gx.auMoinsV', { v: mC(p.c) }) : mC(p.c)), vente = (p) => lie(nV(p.n), val(p));
  // (28 déc.) au repos, le grand chiffre est le TOTAL du camembert (le montant de ses parts) ; une part touchée dit son nom.
  const partiel = Q.parts.some((p) => p.lus < p.n), tot = Q.parts.some((p) => p.lus) ? (partiel ? tr('gx.auMoinsV', { v: mC(Q.c) }) : mC(Q.c)) : '—';
  // (29 déc., v18-stats — Julien : « 40 000 € ont disparu ») le montant d'un classement n'est PAS le vendu de la période : il dit sur combien
  // de ventes sa clé est connue, et le vendu en tout à côté. Jamais un nombre qui se lit comme le total quand il ne l'est pas.
  const toutC = (x.Ep || []).reduce((t, a) => t + (a.eur != null && Number.isFinite(Number(a.eur)) ? Math.round(Number(a.eur) * 100) : 0), 0);
  const couv = Q.n < Q.sur ? lie(tr('gx.cle.connue.' + (id === 'pays' ? 'pays' : id === 'categorie' ? 'categorie' : 'marque'), { k: nombre(Q.n), n: nombre(Q.sur) }), tr('gx.cle.enTout', { v: mC(toutC) })) : nV(Q.n);
  // (29 déc., chiffres) la valeur est le VENDU des ventes dont la clé est lue : le nom le dit (« Vendu · marque connue »), jamais « Marques » seul.
  return lu(id, { nom: tr('gx.n.' + id + 'V'), val: tot, couv, aide: [R.sans && id !== 'categorie' ? tr(id === 'pays' ? 'gx.pays.sans' : 'gx.marque.sans', { n: R.sans }) : '', id === 'categorie' ? tr('gx.categorie.aide') : ''], mini: { t: 'parts', v: L },
    table: { tetes: [tete, tr('gx.t.ventes'), '%', tr('gx.t.vendu')], lignes: L.map((p) => ({ k: p.k, c: [p.nom, nombre(p.n), `${p.pct}\u00a0%`, val(p)] })) },
    corps: (h) => <Anneau taille={h > 300 ? 280 : 184} aria={tr('gx.parts.aria', { t: titre, n: Q.n })} parts={L.map((p) => ({ ...p, v: p.n }))} centre={nombre(Q.n)} sousCentre={tr('gx.t.ventes')} valeurDe={vente} attrs={{ 'data-gx-camembert': id, 'data-gx-camembert-n': String(Q.n) }}/> });
}
// LES HEURES DE VENTE en barres (27 déc., Julien : « les carrés plus ou moins foncés, tu enlèves ; des graphiques plus simples ») : huit
// tranches de trois heures, tous les jours ensemble. Le jour de la semaine a ses propres barres (`semaine`).
function dChaleur(V) {
  const R = K.chaleur(V); if (!R || !R.n) return passu('chaleur', null, R && R.sansHeure ? tr('gx.chaleur.sans', { n: R.sansHeure }) : '');
  const H = Array.from({ length: 8 }, (_, k) => ({ k, n: R.grille.reduce((t, l) => t + l[k], 0) })), T = H.slice().sort((a, b) => b.n - a.n), f = R.n >= K.MIN_PHRASE && T[0].n > T[1].n ? T[0] : null, h3 = (k) => `${tr('gx.heure', { h: k * 3 })}–${tr('gx.heure', { h: k * 3 + 3 })}`;
  return lu('chaleur', { nom: nomDe('chaleur'), val: f ? h3(f.k) : tr('gx.pareil'), couv: f ? nV(f.n) : sur(R.n, R.n + R.sansHeure),
    table: { tetes: [tr('gx.n.chaleur'), tr('gx.t.ventes'), '%'], lignes: H.map((d) => ({ k: d.k, c: [h3(d.k), nombre(d.n), pc((d.n / R.n) * 100)] })) }, aide: [R.sansHeure ? tr('gx.chaleur.sans', { n: R.sansHeure }) : ''], mini: { t: 'barres', v: H.map((d) => d.n), i: f ? f.k : -1 },
    corps: (h) => <Colonnes h={h} axeEntier unite={tr('gx.u.ventes')} aria={tr('gx.n.chaleur')} court={(v) => nombre(v)} attrs={{ 'data-gx-heures': H.map((d) => d.n).join(',') }} lire={(g) => lie(h3(g.k), nV(g.d.n))}
      groupes={H.map((d) => ({ k: d.k, lib: tr('gx.heure', { h: d.k * 3 }), d, barres: [{ v: d.n, couleur: f && f.k === d.k ? VIF : DOUX }] }))}/> });
}
// `depuis` : le relevé des prix d'achat ne remonte qu'à cette année (l'année d'avant et celle-ci) ; `hors` : la période est plus ancienne.
function dCascade(A, { onPrix = null, depuis = 0, hors = false } = {}) {
  if (A === undefined) return lecture('cascade');
  if (hors) return passu('cascade', null, tr('gx.casc.tropVieux', { a: String(depuis) }));
  const R = K.cascade(A), geste = onPrix ? <button type="button" className="gx-choix" onClick={onPrix} data-gx-prix-achat="">{tr('gx.casc.saisir')}</button> : null;
  if (!R || !R.k) return { ...passu('cascade', null, tr(!R ? 'gx.passu' : R.n ? 'gx.casc.rien' : 'gx.aucune'), R && R.n ? geste : null), couv: R && R.n ? `0\u00a0/\u00a0${nombre(R.n)}` : '' };
  const p = (c) => (R.vente > 0 ? pc((c / R.vente) * 100) : '');
  return lu('cascade', { nom: nomDe('cascade'), val: `${R.reste < 0 ? '−' : ''}${mC(Math.abs(R.reste))}`, couv: lie(R.sur100 == null ? '' : pc(R.sur100), R.k < R.n ? tr('gx.casc.surK', { k: nombre(R.k), n: nombre(R.n) }) : ''), geste: R.k < R.n ? geste : null, mini: { t: 'jauge', v: R.vente > 0 ? R.reste / R.vente : 0 },
    aide: [R.reste >= 0 ? tr('gx.casc.phrase', { n: R.sur100 }) : tr('gx.casc.perte', { n: Math.abs(R.sur100) }), tr('gx.casc.sur', { k: R.k, n: R.n }), depuis ? tr('gx.casc.depuis', { a: String(depuis) }) : '', R.fraisInconnus ? tr('gx.casc.fraisPasLus', { n: R.fraisInconnus }) : '', tr('gx.casc.avant')],
    corps: (h) => <Cascade h={h} aria={tr('gx.casc.titre')} montant={mC} court={court} etapes={[{ k: 'v', nom: tr('gx.casc.vente'), lib: tr('gx.casc.venteC'), v: R.vente, total: true, couleur: DOUX, part: pc(100) }, { k: 'a', nom: tr('gx.casc.achat'), lib: tr('gx.casc.achatC'), v: R.achat, couleur: GRIS, part: p(R.achat) },
      { k: 'f', nom: tr('gx.casc.frais'), lib: tr('gx.casc.fraisC'), v: R.frais, couleur: GRIS, part: p(R.frais) }, { k: 'r', nom: tr('gx.casc.reste'), lib: tr('gx.casc.resteC'), v: R.reste, total: true, couleur: VIF, part: p(R.reste) }]}/> });
}
// ARGENT : LE bénéfice de l'écran (`herosBenefice`, src/argentGraphes.js : le même montant que la case « Bénéfice », daté au versement),
// découpé : vendu au prix connu − achats − le reste de SA règle (frais, dépenses, URSSAF). Jamais un second bénéfice à côté du premier.
// `H` : undefined en cours · { valeur (€, null = pas su), base, cout, n, nCout, notion, manque }.
function dBenefice(H, onPrix) {
  const nom = tr(H && H.notion === 'brut' ? 'gx.n.cascade' : 'gx.n.benefice'), geste = onPrix && H && H.manque > 0 ? <button type="button" className="gx-choix" onClick={onPrix} data-gx-prix-achat="">{tr('gx.casc.saisir')}</button> : null;
  if (H === undefined) return { ...lecture('cascade'), nom };
  // (29 déc., revue argent n° 15) La raison de LA règle (`herosBenefice`) : aucune vente ⇒ « aucune vente » ; frais ou montant pas lus ⇒
  // le geste qui les relit ; « pas encore rangé » seulement quand la publication manque.
  if (H.valeur == null) return { ...passu('cascade', null, tr(H.manque > 0 ? 'gx.casc.rien' : H.raison === 'rien' ? 'gx.aucune' : H.raison === 'frais' ? 'gx.benef.frais' : H.raison === 'cotisations' ? 'gx.benef.ventes' : 'gx.passu'), geste), nom, couv: H.n ? sur(H.nCout || 0, H.n) : '' };
  const e = K.etapesBenefice(H), p = (c) => (e && e.vente > 0 ? pc((c / e.vente) * 100) : '');
  return lu('cascade', { nom, val: `${H.valeur < 0 ? '−' : ''}${mC(Math.abs(Math.round(H.valeur * 100)))}`, couv: lie(e && e.vente > 0 ? p(e.reste) : '', H.n ? tr('dg.t.prix', { k: nombre(H.nCout || 0), n: nombre(H.n) }) : ''), geste, mini: { t: 'jauge', v: e && e.vente > 0 ? e.reste / e.vente : 0 }, aide: [tr('gx.casc.sur', { k: H.nCout || 0, n: H.n || 0 }), H.notion === 'brut' ? tr('gx.casc.avant') : ''],
    corps: (h) => (e ? <Cascade h={h} aria={tr('gx.casc.titre')} montant={mC} court={court} etapes={[{ k: 'v', nom: tr('gx.casc.vente'), lib: tr('gx.casc.venteC'), v: e.vente, total: true, couleur: DOUX, part: pc(100) }, { k: 'a', nom: tr('gx.casc.achat'), lib: tr('gx.casc.achatC'), v: e.achat, couleur: GRIS, part: p(e.achat) },
      { k: 'f', nom: tr('gx.casc.charges'), lib: tr('gx.casc.charges'), v: e.autres, couleur: GRIS, part: p(e.autres) }, { k: 'r', nom, lib: nom, v: e.reste, total: true, couleur: VIF, part: p(e.reste) }]}/> : null) });
}
function dDelai(A) {
  const R = K.delaisClasses(A); if (!R || !R.k) return passu('delai', null, tr(R ? 'gx.delai.rien' : 'gx.passu'));
  const nom = (c) => (c.a === Infinity ? tr('gx.delai.plus', { n: c.de }) : c.de === 0 ? tr('gx.delai.moins1') : tr('gx.delai.entre', { a: c.de, b: c.a }));
  const med = R.mediane == null ? -1 : K.BORNES_DELAI.findIndex((b, i) => R.mediane >= b && R.mediane < K.BORNES_DELAI[i + 1]);
  return lu('delai', { nom: nomDe('delai'), val: R.mediane == null ? '—' : R.mediane < 1 ? `<\u00a0${tr('gx.jN', { n: 1 })}` : tr('gx.jN', { n: nombre(Math.round(R.mediane)) }), couv: sur(R.k, R.n), mini: { t: 'barres', v: R.classes.map((c) => c.n), i: med },
    aide: [R.mediane == null ? '' : R.mediane < 1 ? tr('gx.delai.phrase1') : tr('gx.delai.phrase', { n: Math.round(R.mediane) }), tr('gx.delai.sur', { k: R.k, n: R.n }), tr('gx.jours')],
    table: { tetes: [tr('gx.t.delai'), tr('gx.t.ventes'), '%'], lignes: R.classes.map((c) => ({ k: c.de, c: [nom(c), nombre(c.n), pc((c.n / R.k) * 100)] })) },
    corps: (h) => <Colonnes h={h} axeEntier unite={tr('gx.u.ventes')} aria={tr('gx.delai.titre')} court={(v) => nombre(v)} attrs={{ 'data-gx-delai': R.classes.map((c) => c.n).join(',') }} lire={(g) => lie(nom(g.c), nV(g.c.n))}
      groupes={R.classes.map((c, i) => ({ k: c.de, lib: c.a === Infinity ? `${c.de} j +` : c.de === 0 ? '< 1 j' : `${c.de} j`, c, barres: [{ v: c.n, couleur: i === med ? VIF : DOUX }] }))}/> });
}
// ── Partagés avec « Mes chiffres » (src/natif/ecrans/StatsVendeur.jsx), sur les articles FILTRÉS. ──
export const BlocChaleur = ({ V }) => <Cadre d={dChaleur(V)} h={250}/>;
export const BlocCascade = ({ A }) => <Cadre d={dCascade(A)} h={220}/>;
export const BlocDelai = ({ A }) => <Cadre d={dDelai(A)} h={210}/>;

Object.assign(BLOCS, sujetsArgent({ lu, passu, lecture, nomDe, mC, court, pc, sur, lie, nV, nomCompte, moisCourt, maj }));
const AVEC_RELEVE = new Set(['categorie', 'meilleurs', 'margeMarque', 'margeAchat', 'auPlus', 'comptes', 'stock', 'cascade', 'entonnoir', 'delai', 'marque', 'taille', 'pays']);
const AVEC_COLIS = new Set(['transporteurs', 'points']);
// (29 déc., v18-stats — Julien : « 2021 ventes » sur un compte, « 1373 » ailleurs) Chaque carte de la période DIT sa période dans sa
// couverture (« Depuis le début », « 2026 », « Décembre 2026 ») : un nombre ne se compare qu'à un nombre de la même période. Les colis
// (4 mois), l'à-venir, le stock, la fin du mois et les années ont la leur, déjà écrite.
const SANS_PERIODE = new Set(['transporteurs', 'points', 'avenir', 'stock', 'finMois', 'annees', 'comparer']);
export const ICONE_DATES = <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>;
const avecDates = (k, d, p, ouvrir) => { const q = avecPeriode(k, d, p); return q && !SANS_PERIODE.has(k) && ouvrir ? { ...q, dates: ouvrir } : q; };
const avecPeriode = (k, d, p) => (!d || d.etat !== 'lu' || SANS_PERIODE.has(k) || !p || String(d.couv || '').includes(p) ? d : { ...d, couv: [d.couv, p].filter(Boolean).join(' · '), periode: p });
// L'ORDRE ET LES NOMS DES SUJETS sont ceux de la page Statistiques de l'extension (vrm-gestion.js), dans le même ordre ; ce que l'app sait en plus suit.
export const GROUPES_STATS = [['ventes', ['cumul', 'colonnes', 'comparer', 'semaine', 'chaleur', 'annees']], ['articles', ['marque', 'categorie', 'prix', 'delai', 'taille', 'entonnoir', 'cascade']], ['ou', ['pays', 'points', 'transporteurs', 'compte', 'site']]];
export const BLOCS_STATS = GROUPES_STATS.flatMap(([, L]) => L);

// ── LES COLIS : les publications de cet appareil, du même vendeur (4 mois). ──
const lirePub = (owner) => (cle) => { try { const v = JSON.parse(localStorage.getItem(cle) || 'null'); return v && Array.isArray(v.L) && owner && v.owner === owner ? v.L : null; } catch (_) { return null; } };
function usePubColis(owner, utile) {
  const lire = () => (utile ? { ventes: reunirPubTransp('ventes', lirePub(owner)), achats: reunirPubTransp('achats', lirePub(owner)) } : null);
  const [p, setP] = React.useState(lire);
  React.useEffect(() => { if (!utile) return undefined; const f = () => setP(lire()); const fs = (e) => { if (!e || e.key == null || /^vrm_stats_transporteurs/.test(String(e.key))) f(); };   /* (29 déc., revue argent n° 25) un autre onglet n'écrit pas les colis ⇒ rien refait */ f(); window.addEventListener('vrm:stats-transporteurs', f); window.addEventListener('storage', fs); return () => { window.removeEventListener('vrm:stats-transporteurs', f); window.removeEventListener('storage', fs); }; }, [owner, utile]); // eslint-disable-line react-hooks/exhaustive-deps
  return p;
}
const gesteAchats = (x) => (x.onAchats ? <button type="button" className="gx-choix" onClick={x.onAchats} data-gx-achats="">{tr('gx.ouvrirAchats')}</button> : null);

// Le journal des gestes de VRM (`/api/compte?mode=journal`, la source de « Ce que VRM a fait ») : une lecture par dix minutes, seulement si le
// sujet est dans la liste. undefined en cours · null pas su.
let memoJ = null;
function useJournal(utile) {
  const [j, setJ] = React.useState(() => (memoJ && Date.now() - memoJ.at < 6e5 ? memoJ.v : undefined));
  React.useEffect(() => { if (!utile || j !== undefined) return undefined; let vivant = true;
    fetch('/api/compte?mode=journal', { headers: enTeteSession() }).then((r) => (r.ok ? r.json() : null)).then((x) => (x && Array.isArray(x.evenements) ? x.evenements : null), () => null).then((v) => { if (v) memoJ = { at: Date.now(), v }; if (vivant) setJ(v); });
    return () => { vivant = false; }; }, [utile]);   // eslint-disable-line react-hooks/exhaustive-deps
  return j;
}

// ════════════════════════════════════════════════════════════════════════════
const CLE_P = 'vrm_gx_periode';   // commodité de CET appareil : Mois · Année · Depuis le début
const lireP = () => { try { const v = localStorage.getItem(CLE_P); return K.VUES_G.includes(v) ? v : 'tout'; } catch (_) { return 'tout'; } };

function AvecReleve(props) {
  const R = useReleveStats();
  const A = React.useMemo(() => articlesVendus(R.brutes), [R.brutes]);   // la taille nue : le graphique range lui-même par famille
  // (2 janv., chargement stable) Tant que le relevé ou le stock se calculent encore (20 s au plus), on LIT : dites en deux fois, les phrases
  // disparaissaient puis revenaient une à une, et tout l'écran descendait à chaque fois.
  const ditAttend = !!props.dire && props.calcule === true && !(R.releve && R.stock);
  const dit = React.useMemo(() => (!props.dire ? null : ditAttend || R.extras === undefined || !Array.isArray(R.lignes) ? undefined : conclusionsStats({ lignes: R.lignes, arts: A, dort: R.stock && R.stock.dort })), [props.dire, R.lignes, A, R.stock, R.extras, ditAttend]);
  return <Mur {...props} A={A} extras={R.extras} stockPub={R.stock} dit={dit}/>;
}
function AvecCalcul(props) { const c = useCalcul(), attend = usePatience('dit', 20000); return <AvecReleve {...props} calcule={c.enCours && attend}/>; }
export default function Graphes(props) {
  const blocs = props.blocs || BLOCS_STATS;
  return props.dire ? <AvecCalcul {...props} blocs={blocs}/> : blocs.some((k) => AVEC_RELEVE.has(k)) ? <AvecReleve {...props} blocs={blocs}/> : <Mur {...props} blocs={blocs} A={null} extras={null}/>;
}

function Mur({ V, A, extras, blocs, periode = null, partiel = false, ecarte = null, owner = '', onAchats = null, onPrix = null, avant = null, benefice = null, groupes = null, seulSite = '', recu = null, aVenir = undefined, manqueV = [], nonCompteesV = [], stockPub = null, suite = undefined, dit = null, onDorment = null }) {
  const now = React.useMemo(() => Date.now(), [V]);   // eslint-disable-line react-hooks/exhaustive-deps
  const d0 = new Date(now);
  const [type, setType] = React.useState(lireP);
  const [quand, setQuand] = React.useState({ annee: d0.getFullYear(), mois: d0.getMonth() });
  // (31 déc., Julien : « eBay : les mêmes statistiques et les mêmes graphiques que Vinted ») `seulSite` : le mur d'UN site (l'espace eBay) — ses
  // lignes seulement, partout ; le choix du site disparaît (une vente d'un autre site n'y entre par aucun graphique).
  const [siteChoisi, setSite] = React.useState(''), site = seulSite || siteChoisi, [mq, setMq] = React.useState(''), [anC, setAnC] = React.useState(0), [famT, setFamT] = React.useState(''), [choisi, setChoisi] = React.useState(''), [ordre, setOrdre] = React.useState('haut');
  const journal = useJournal(blocs.includes('vrm')), valeurStock = useValeurStock(owner), stock = React.useMemo(() => stockDe(valeurStock, stockPub), [valeurStock, stockPub]);
  const avecCat = blocs.includes('categorie'), [familles, setFamilles] = React.useState(undefined);
  React.useEffect(() => { if (!avecCat) return undefined; let vivant = true; lireTableFamilles().then((t) => { if (vivant) setFamilles(t || null); }, () => { if (vivant) setFamilles(null); }); return () => { vivant = false; }; }, [avecCat]);
  const objectif = React.useMemo(() => { try { const b = load(CLE_OBJECTIF, null); return objectifDuMoisYm(b, ymDe(now)) || lireObjectif(b); } catch (_) { return null; } }, [now]);
  const pub = usePubColis(owner, blocs.some((k) => AVEC_COLIS.has(k)));
  // (29 déc., v18-stats) une plage choisie (« du … au … » ou un raccourci) passe devant la période de l'écran, jusqu'au choix suivant.
  const [plageP, setPlageP] = React.useState(null), [dates, setDates] = React.useState(false);
  const P = plageP || periode || (type === 'tout' ? { type } : type === 'annee' ? { type, annee: quand.annee } : { type, ...quand });
  React.useEffect(() => { setAnC(0); }, [P.type, P.annee]);
  const sites = React.useMemo(() => { const s = new Set((V || []).map((l) => l && l.plateforme).filter(Boolean)); return SITES.filter((x) => s.has(x)); }, [V]);
  const cleBenef = benefice ? [benefice.valeur, benefice.base, benefice.cout, benefice.n, benefice.nCout, benefice.notion].join('|') : String(benefice);
  // (29 déc., revue argent n° 12) Les gestes ne sont lus qu'au toucher : une fonction neuve à chaque rendu du parent ne refait plus
  // tous les graphiques (le mémo gardait `onAchats`/`onPrix` dans ses dépendances et ne servait jamais). Le geste appelé = le dernier reçu.
  const gestes = React.useRef({}); gestes.current = { onAchats, onPrix };
  const aAchats = !!onAchats, aPrix = !!onPrix;
  const onAchatsS = React.useMemo(() => (aAchats ? (...a) => gestes.current.onAchats && gestes.current.onAchats(...a) : onAchats), [aAchats]);   // eslint-disable-line react-hooks/exhaustive-deps
  const onPrixS = React.useMemo(() => (aPrix ? (...a) => gestes.current.onPrix && gestes.current.onPrix(...a) : onPrix), [aPrix]);   // eslint-disable-line react-hooks/exhaustive-deps
  const x = React.useMemo(() => {
    if (!Array.isArray(V)) return null;
    const Vs = K.ventesValides(V, site), As = Array.isArray(A) ? (site ? A.filter((a) => a.plateforme === site) : A) : A, b = K.bornesG(P, Vs, now), Es = extras === undefined || A === undefined ? undefined : K.articlesDuVendu(Vs, As, extras, datePremiereMiseEnLigneMs);
    const nomP = P.type === 'plage' ? nomPlage(P) : P.type === 'tout' ? tr('gx.depuisDebut') : P.type === 'annee' ? String(P.annee) : maj(nomMois(new Date(P.annee, P.mois, 1).getTime()));
    return { V: Vs, Vp: K.dansG(Vs, b), A: As, Ap: Array.isArray(As) ? K.dansG(As, b) : As, E: Es, Ep: Array.isArray(Es) ? K.dansG(Es, b) : Es, items: extras === undefined ? undefined : (extras && extras.items) || null, P, b, periode: nomP, now, partiel, ecarte, owner, onAchats: onAchatsS, onPrix: onPrixS, site, benefice };
  }, [V, A, extras, P.type, P.annee, P.mois, P.de, P.a, site, now, partiel, ecarte, owner, onAchatsS, onPrixS, cleBenef]);   // eslint-disable-line react-hooks/exhaustive-deps
  const tableT = useTableTailles(x ? x.E : null, blocs.includes('taille'));
  const tete = React.useRef(null);
  React.useEffect(() => { const t = tete.current, q = t && t.querySelector('.gx-quand'); if (!t || t.scrollWidth <= t.clientWidth) return; t.scrollLeft = P.type === 'tout' || !q ? 0 : Math.max(0, q.offsetLeft + q.offsetWidth - t.offsetLeft - t.clientWidth); }, [P.type]);
  // (31 déc., revue) Une seule année de ventes : « Meilleure année » répéterait le total — elle arrive à la deuxième. (2 janv.) Les autres cases ne changent pas d'une période à l'autre.
  const uneAnnee = React.useMemo(() => { const Y = Array.isArray(V) ? K.annees(V, now) : []; return Y.length === 1; }, [V, now]);
  const vus = blocs.filter((k) => BLOCS[k] && !(uneAnnee && groupes == null && k === 'annees') && !(k === 'finMois' && !(P.type === 'mois' && P.annee === d0.getFullYear() && P.mois === d0.getMonth())));
  const ouvrirDates = React.useCallback(() => setDates(true), []);
  const D = React.useMemo(() => (V === undefined ? vus.map((k) => lecture(k, { P, argent: !!groupes })) : V === null ? vus.map((k) => passu(k, { P, argent: !!groupes }, tr('gx.passuVentes'))) : vus.map((k) => avecDates(k, BLOCS[k]({ ...x, pub, anC, setAnC, famT, setFamT, tableT, mq, setMq, ordre, setOrdre, journal, stock, objectif, recu, aVenir, manqueV, nonCompteesV, familles, argent: !!groupes }), x.periode, ouvrirDates))),
    [x, V, pub, anC, famT, tableT, mq, ordre, journal, stock, objectif, aVenir, familles, recu && recu.valeur, recu && recu.points && recu.points.length, vus.join()]);   // eslint-disable-line react-hooks/exhaustive-deps
  const choisirDates = (q) => { setDates(false); if (!q) return; if (q.type === 'plage') { setPlageP(q); return; } setPlageP(null); if (!periode) choisir(q.type); };
  const choisir = (t) => { setPlageP(null); setType(t); try { localStorage.setItem(CLE_P, t); } catch (_) { /* une commodité */ } };
  const aller = (s) => { const n = K.voisine(P, s, V, now); if (n) setQuand((q) => ({ ...q, annee: n.annee, ...(n.mois != null ? { mois: n.mois } : {}) })); };
  const fleche = (s) => { const n = Array.isArray(V) ? K.voisine(P, s, V, now) : null; return <button type="button" className="gx-fleche" disabled={!n} onClick={() => aller(s)} aria-label={tr(s < 0 ? 'gx.avant' : 'gx.apres')} data-gx-aller={s}><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d={s < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg></button>; };
  return (
    <div className="gx" data-gx-mur="" data-gx-periode={P.type} data-gx-total={x ? String(K.somme(x.Vp).c) : ''} data-gx-n={x ? String(K.somme(x.Vp).n) : ''} data-gx-site={site}>
      {periode ? null : <div className="gx-tete" ref={tete}>
        <div className="gx-seg" role="radiogroup" aria-label={tr('gx.periode')}>{K.VUES_G.map((t) => <button key={t} type="button" role="radio" aria-checked={!plageP && t === type ? 'true' : 'false'} className="gx-choix" onClick={() => choisir(t)} data-gx-p={t}>{tr('gx.p.' + t)}</button>)}<button type="button" role="radio" aria-checked={plageP ? 'true' : 'false'} aria-haspopup="dialog" className="gx-choix" onClick={() => setDates(true)} data-gx-p="plage">{ICONE_DATES}<span>{tr('gx.dates.bouton')}</span></button></div>
        <div className={P.type === 'tout' ? 'gx-quand is-vide' : 'gx-quand'}>{P.type === 'tout' ? null : P.type === 'plage' ? <b data-gx-plage="">{x ? x.periode : ''}</b> : <>{fleche(-1)}<b>{x ? x.periode : ''}</b>{fleche(1)}</>}</div>
        {sites.length > 1 && !seulSite ? <div className="gx-seg gx-sites" role="radiogroup" aria-label={tr('gx.t.site')}>{['', ...sites].map((s) => <button key={s || '_'} type="button" role="radio" aria-checked={s === site ? 'true' : 'false'} className="gx-choix" onClick={() => setSite(s)} data-gx-site-choix={s}>{LOGO[s] ? <LogoSite site={LOGO[s]} taille={16}/> : null}<span>{s ? nomSite(s) : tr('gx.tousSites')}</span></button>)}</div> : null}
      </div>}
      {/* (1er janv.) SOUS le choix de la période : il arrive avec les chiffres et poussait le choix de 190 px sous le doigt. */}
      {dit === undefined || (dit && dit.length) ? <Conclusions L={dit} attendu={!Array.isArray(V) || V.length >= 10 ? 2 : 0} onChoisir={(id) => { setChoisi(id); const m = document.querySelector('[data-gx-poste]'); if (m) m.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }} onDorment={onDorment}/> : null}
      {typeof avant === 'function' ? avant(P.type === 'tout' ? { type: 'tout', de: 0, a: K.bornesG(P, [], now).a } : K.bornesG(P, [], now)) : avant}
      {dates ? <ChoixDates P={P} now={now} large={!!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia(MQ_ORDINATEUR).matches)} onChoisir={choisirDates} onFermer={() => setDates(false)}/> : null}
      <Poste D={D} choisi={choisi} setChoisi={setChoisi} groupes={blocs === BLOCS_STATS ? GROUPES_STATS : groupes} suite={suite}/>
    </div>
  );
}

// ── (31 déc., revue) CE QUE TES CHIFFRES DISENT : trois phrases au plus, chacune avec son nombre, sa base et son geste (la preuve : le
// graphique de l'écran, ou les annonces). Rien de prouvé ⇒ rien. La place est tenue pendant la lecture (le nombre de la dernière fois).
const CLE_N_DIT = 'vrm_gx_conclusions';
function Conclusions({ L, onChoisir, onDorment, attendu = 0 })   // (1er janv.) `attendu` : jamais vues ici, assez de ventes lues ⇒ la place de deux conclusions
 {
  const [ouvert, setOuvert] = React.useState(false);
  React.useEffect(() => { if (L) try { localStorage.setItem(CLE_N_DIT, String(L.length)); } catch (_) { /* une commodité */ } }, [L]);
  if (!L) { let n = 0; try { const g = localStorage.getItem(CLE_N_DIT); n = g == null ? attendu : Math.min(3, Number(g) || 0); } catch (_) { n = 0; } return n ? <div className="gx-dit" aria-busy="true" data-gx-dit="lecture" style={{ '--gx-dit-n': n }}/> : null; }
  const texte = { racheter: (c) => [tr('gx.dit.racheter', { x: c.nom }), lie(tr('gx.dit.vendu', { n: nombre(Math.max(1, Math.round(c.jours))) }), tr('gx.dit.sur', { n: c.n })), `+${mC(c.c)}`, tr('gx.dit.parArticle')],
    dort: (c) => [tr('gx.dit.dort', { n: c.n }), c.k ? lie(tr('gx.dit.bloque', { v: mC(c.c) }), c.k < c.n ? tr('gx.dit.prixConnus', { k: nombre(c.k), n: nombre(c.n) }) : '') : tr('gx.dit.sansPrix'), nombre(c.n), tr('gx.dit.plusDe', { n: c.jours })],
    reste: (c) => [tr('gx.dit.reste'), tr('gx.dit.sur', { n: c.k }), mC(c.sur100 * 100), tr('gx.dit.pour100')] };
  const va = { racheter: () => setOuvert((o) => !o), dort: onDorment, reste: () => onChoisir('cascade') };
  return <section className="gx-dit" data-gx-dit={L.map((c) => c.id).join(',')} aria-label={tr('gx.dit.titre')}><h2>{tr('gx.dit.titre')}</h2>
    {L.map((c) => { const [t, base, v, u] = texte[c.id](c), f = va[c.id]; const In = <><span className="gx-dit-t"><b>{t}</b><small>{base}</small></span><span className="gx-dit-v"><b>{v}</b><small>{u}</small></span><i aria-hidden="true">{f ? '›' : ''}</i></>;
      const deplie = c.id === 'racheter';
      return <React.Fragment key={c.id}>{f ? <button type="button" className="gx-dit-l" onClick={f} aria-expanded={deplie ? ouvert : undefined} data-gx-dit-l={c.id} data-gx-dit-v={String(c.v)}>{In}</button> : <div className="gx-dit-l" data-gx-dit-l={c.id} data-gx-dit-v={String(c.v)}>{In}</div>}
        {deplie && ouvert ? <ol className="gx-dit-liste" data-gx-dit-liste="">{c.liste.map((g) => <li key={g.k} data-gx-dit-groupe={g.k}><span>{g.nom}</span><small>{lie(tr('gx.dit.vendu', { n: nombre(Math.max(1, Math.round(g.jours))) }), nV(g.n))}</small><b>+{mC(g.c)}</b></li>)}</ol> : null}</React.Fragment>; })}</section>;
}

// ── LA COMPOSITION : le grand graphique et sa liste. Sa hauteur suit la liste (rien ne bouge quand on change de graphique). ──
const H_LIGNE = 46, H_GROUPE = 34;
// (29 déc., Julien : « le graphique est peut-être un peu trop gros, t'as de la place pour d'autres statistiques ») Sous le grand chiffre
// d'Évolution, QUATRE TUILES : les lignes de la liste elles-mêmes (même objet, même valeur, même couverture — aucune règle neuve) ; tant
// qu'elles sont en tuiles, leur ligne laisse son nombre (un nombre ne s'écrit qu'une fois, revue argent n° 8).
const TUILES = ['prix', 'delai', 'cascade', 'entonnoir'];
function Tuiles({ L, prendre }) {
  return <div className="gx-tuiles" data-gx-tuiles={L.map((q) => q.id).join(',')}>{L.map((q) => { const [nom, ...prec] = String(q.nom || '').split(' · '), couv = String(q.couv || '').split(' · ').filter((t) => t && t !== q.periode).join(' · ');
    return <button key={q.id} type="button" className="gx-tuile" onClick={() => prendre(q.id)} data-gx-tuile={q.id} data-gx-tuile-val={q.etat === 'lecture' ? '' : q.val || '—'} title={q.etat === 'passu' ? (q.aide || []).filter(Boolean).join(' ') || undefined : undefined}>
      <span className="gx-tuile-nom">{nom}{prec.length ? <small>{prec.join(' · ')}</small> : null}</span>
      <b className="gx-tuile-val">{q.etat === 'lecture' ? '\u00a0' : q.val || '—'}</b>
      <span className="gx-tuile-couv">{q.etat === 'lu' ? couv || '\u00a0' : '\u00a0'}</span></button>; })}</div>;
}
function Poste({ D, choisi, setChoisi, groupes, suite }) {
  const [ref, w] = useLargeur(), haut = React.useRef(null), large = w >= 760, [vides, setVides] = React.useState(false);
  const d0 = D.find((q) => q.id === choisi) || D[0]; if (!d0) return null;
  // (1er janv. 2027) Rien de vendu : « Aucune vente » en grand et ce qui va se passer, jamais un « — » géant.
  // ⚠️ (2 janv. 2027 — Julien : « on doit voir toutes les cases, même si elles n'ont pas de données ») Chaque sujet garde SA case, à SA place, dans
  // le mois comme dans l'année : vide, elle dit pourquoi. Seul un compte qui n'a JAMAIS rien vendu range encore ses sujets sous une ligne.
  const d = d0.id === 'cumul' && d0.etat === 'passu' && !d0.val && d0.couv ? { ...d0, val: tr('gx.rien.titre'), couv: d0.rienDuTout ? tr('gx.rien.suite') : d0.couv } : d0, rien = d !== d0;
  const plie = (q) => q.etat === 'passu' && q.id !== d.id, nPlies = D.filter(plie).length, neuf = !!d0.rienDuTout || !!(D[0] && D[0].rienDuTout), plier = neuf && nPlies >= 3;
  const G = (groupes || [['', D.map((q) => q.id)]]).map(([g, L]) => [g, L.map((k) => D.find((q) => q.id === k)).filter(Boolean)]).filter(([, L]) => L.length), Gv = plier ? G.map(([g, L]) => [g, L.filter((q) => !plie(q))]).filter(([, L]) => L.length) : G;
  const liste = (D.length - (plier && !vides ? nPlies - 1 : plier ? -1 : 0)) * H_LIGNE + (groupes ? Gv.length * H_GROUPE : 0) + 2, table = !!(d.table && large && liste > 560);
  const tuiles = d.id === 'cumul' ? TUILES.map((k) => D.find((q) => q.id === k)).filter((q) => q && !(rien && q.etat === 'passu')) : [], enTuile = new Set(tuiles.map((q) => q.id));
  const h = !w ? 260 : tuiles.length ? (large ? 260 : 200) : large ? Math.max(280, liste - 142 - (table ? 250 : 0) - (d.choix ? 46 : 0) - (d.geste ? 48 : 0) - (d.legende ? 28 : 0)) : 208 - (d.choix ? 54 : 0) - (d.legende ? 28 : 0) - (d.geste ? 40 : 0);
  const prendre = (id) => { setChoisi(id); if (!large && haut.current) { const y = haut.current.getBoundingClientRect().top; if (y < 60) haut.current.scrollIntoView({ block: 'start', behavior: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } };
  const rangee = (q) => (
        <button key={q.id} type="button" role="tab" aria-selected={q.id === d.id ? 'true' : 'false'} className="gx-ligne-choix" onClick={() => prendre(q.id)} data-gx-choix={q.id} data-gx-choix-etat={q.etat} data-gx-choix-val={q.etat === 'lecture' ? '' : q.val || '—'}>
          {/* (29 déc., revue argent n° 8) Un nombre ne s'écrit qu'une fois : la ligne choisie le laisse à la grande carte, la grille des autres ne le répète pas. */}
          {/* (29 déc., chiffres) ce qui précise le nombre (« · déc. 2024 », « · marque connue ») se lit sur sa propre ligne, jamais coupé par « … ». */}
          <span className="gx-ligne-nom">{String(q.nom || '').split(' · ')[0]}{String(q.nom || '').includes(' · ') ? <small className="gx-ligne-sous">{String(q.nom).split(' · ').slice(1).join(' · ')}</small> : null}</span>{q.mini ? <Mini m={q.mini}/> : <span/>}<b>{q.etat === 'lecture' || (q.id === d.id && (q.etat === 'lu' || rien)) || enTuile.has(q.id) ? '\u00a0' : q.val || '—'}</b></button>);
  // LA GRILLE : tous les autres sujets, dans le même dessin, visibles en défilant ; un cadre touché passe en grand, en haut. Un sujet sans rien
  // de lu garde son cadre (la raison dedans) : rien n'apparaît ni ne disparaît d'une période à l'autre.
  const autres = D.filter((q) => q.id !== d.id && (q.etat === 'lu' || !neuf)), monter = (id) => { setChoisi(id); if (haut.current) haut.current.scrollIntoView({ block: 'start', behavior: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  const grille = w && autres.length ? <div className="gx gx-suite" data-gx-suite={String(autres.length)}><div className="gx-grille">{autres.map((q) => <div key={q.id} className="gx-cadre" data-gx-cadre={q.id} onClick={(e) => { if (!e.target.closest('button, a, select')) monter(q.id); }}>
    <Cadre d={{ ...q, choix: null, geste: null }} h={large ? 200 : 180} agrandir={() => monter(q.id)} sansVal/></div>)}</div></div> : null;
  return (<>
    <div className="gx-poste" ref={ref} data-gx-poste={d.id}>
      <div className="gx-scene" ref={haut} style={large ? { minHeight: liste } : undefined}><Cadre d={d} h={rien ? 0 : h} grand tableVue={table} entre={tuiles.length ? <Tuiles L={tuiles} prendre={prendre}/> : null}/></div>
      <div className="gx-liste" role="tablist" aria-orientation="vertical" aria-label={tr('gx.listeAria')}>{Gv.map(([g, L]) => <React.Fragment key={g || '_'}>
        {g && groupes ? <p className="gx-liste-groupe">{tr('gx.g.' + g)}</p> : null}
        {L.map(rangee)}
      </React.Fragment>)}
        {plier ? <><button type="button" className="gx-ligne-choix gx-ligne-vides" aria-expanded={vides ? 'true' : 'false'} onClick={() => setVides((v) => !v)} data-gx-vides={String(nPlies)}><span className="gx-ligne-nom">{tr('gx.vides')}</span><span/><b>{nPlies}<i aria-hidden="true">{vides ? '−' : '+'}</i></b></button>
          <div hidden={!vides} className="gx-vides-liste" data-gx-vides-liste="">{D.filter(plie).map(rangee)}</div></> : null}</div>
    </div>
    {suite === undefined ? grille : suite ? createPortal(grille, suite) : null}</>
  );
}
