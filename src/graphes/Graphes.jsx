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
import { dateMiseEnLigneMs, enTeteSession, load } from '../App.jsx';
import { lireTableFamilles } from '../categoriesLecture.js';
import { createPortal } from 'react-dom';
import { sujetsArgent } from './argentPlus.jsx';
import { LogoSite } from '../natif/LogoSite.jsx';
import * as K from './calculs.js';
import { Cadre, Mini, useLargeur, Courbe, Colonnes, Anneau, Grille, Barres, Cascade, Entonnoir, Piles, Mosaique, Calendrier } from './pieces.jsx';
import './graphes.css';

const SITES = ['Vinted', 'eBay', 'Leboncoin', 'Vestiaire', 'Ailleurs'];
const TON_SITE = { Vinted: 1, eBay: 2, Leboncoin: 5, Vestiaire: 4, Ailleurs: 6 };
const LOGO = { Vinted: 'vinted', eBay: 'ebay', Leboncoin: 'leboncoin', Vestiaire: 'vestiaire' };
const ton = (t) => `var(--gx-${t})`;
const GRIS = 'var(--gx-gris)', DOUX = 'var(--gx-doux)', AVANT = 'var(--gx-avant)', VIF = 'var(--vrm-vif)';
// Une seule teinte, du plus fort au plus faible : marques, comptes, transporteurs (le bleu et l'ocre restent aux sites).
const teinte = (i) => `var(--gx-t${Math.min(i, 5) + 1})`;
const nomSite = (s) => (s === 'Ailleurs' ? tr('gx.ailleurs') : s);
// Les montants : centimes → « 1 234,50 € » ; les gros sans centimes (un axe, un centre d'anneau).
const mC = (c) => montantE(c / 100, { centimes: Math.abs(c) >= 100000 ? 'jamais' : 'toujours' });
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
const nomDe = (id, x) => (id === 'comparer' ? tr('gx.n.comparer') : id === 'colonnes' ? tr(x && x.P.type === 'mois' ? 'gx.n.jours' : 'gx.n.mois') : id === 'cumul' && x && x.argent ? tr('gx.n.vendu') : tr('gx.n.' + id));
const lu = (id, d) => ({ id, etat: 'lu', ...d });
const passu = (id, x, texte = '', geste = null) => ({ id, etat: 'passu', nom: nomDe(id, x), aide: [texte || tr('gx.aucune')], geste });
// (27 déc., chiffres) Les ventes sont LUES et la période n'en a aucune (le 1er du mois, le 1er janvier) : « 0,00 € · 0 vente »,
// comme la carte du dessous — jamais un grand « — » qui veut dire « pas su ». Lecture partielle, ou aucune vente depuis toujours (aucun compte relié ?) ⇒ « — », comme avant.
const aucune = (id, x) => (x.partiel || !(Array.isArray(x.V) && x.V.length) ? { ...passu(id, x), couv: x.partiel ? '' : tr('gx.aucune') } : { ...passu(id, x), val: mC(0), couv: nV(0) });
const lecture = (id, x) => ({ id, etat: 'lecture', nom: nomDe(id, x) });

const BLOCS = {
  cumul(x) {
    const C = K.cumul(x.V, x.P, x.now); if (!C.total.n) return aucune('cumul', x);
    const dit = (P) => (P.type === 'annee' ? String(P.annee) : maj(nomMois(new Date(P.annee, P.mois, 1).getTime())));
    const reperes = (c, w) => {
      const n = c.nPas, L = [];
      if (c.b.type === 'mois') { for (const k of [0, 7, 14, 21, 28]) if (k < n) L.push({ k, t: String(k + 1) }); return L; }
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
    const voulue = x.anC && Y.includes(x.anC) ? x.anC : x.P.type === 'tout' ? Y[Y.length - 1] : Math.min(Y[Y.length - 1], Math.max(Y[0], x.P.annee));
    const D = K.comparerAnnees(x.V, voulue, x.now), an = voulue, av = an - 1, sAn = String(an), sAv = String(av);
    const phrase = D.sansAvant ? tr('gx.comparer.premiere', { a: sAn }) : D.ecart == null ? tr('gx.comparer.debut', { a: sAv, d: D.debut ? nomMois(D.debut, { month: 'long' }) : '—' })
      : D.ecart === 0 ? tr('gx.comparer.egal', { a: sAn, b: sAv }) : tr(D.ecart > 0 ? 'gx.comparer.plus' : 'gx.comparer.moins', { a: sAn, b: sAv, p: Math.abs(D.ecart) });
    return lu('comparer', { nom: D.sansAvant ? sAn : `${sAv} / ${sAn}`, val: D.ecart != null ? `${D.ecart > 0 ? '+' : D.ecart < 0 ? '−' : ''}${pc(Math.abs(D.ecart))}` : mC(D.c1.c),
      couv: D.sansAvant ? nV(D.c1.n) : lie(`${mC(D.c0.c)} → ${mC(D.c1.c)}`), legende: !D.sansAvant, aide: [phrase, D.enCours && !D.sansAvant ? tr('gx.comparer.memeJour') : ''],
      mini: { t: 'barres', v: D.sansAvant ? D.cur.map((m) => m.c) : D.cur.flatMap((m, i) => [D.prev[i].c, m.c]), c: D.sansAvant ? [VIF] : [AVANT, VIF] },
      choix: Y.length > 1 && x.setAnC ? <div className="gx-annee-choix" role="group" aria-label={tr('gx.t.annee')}>{Y.slice(-6).map((a) => <button key={a} type="button" className="gx-choix" aria-pressed={a === an ? 'true' : 'false'} data-gx-annee={a} onClick={() => x.setAnC(a)}>{a}</button>)}</div> : null,
      table: { tetes: [tr('gx.t.mois'), sAn, sAv], lignes: D.cur.map((m, i) => ({ k: i, c: [maj(moisCourt(i)), m.futur ? '—' : mC(m.c), D.prev[i].avant && !D.prev[i].n ? '—' : mC(D.prev[i].c)] })) },
      corps: (h) => <Colonnes h={h} aria={phrase} court={court} attrs={{ 'data-gx-comparer': D.cur.map((m) => m.c).join(','), 'data-gx-comparer-avant': D.prev.map((m) => m.c).join(',') }}
        groupes={D.cur.map((m, i) => ({ k: i, lib: moisCourt(i), fort: m.courant, m, p: D.prev[i], barres: D.sansAvant ? [{ k: 'c', v: m.c / 100, couleur: VIF }] : [{ k: 'p', v: D.prev[i].c / 100, couleur: AVANT }, { k: 'c', v: m.c / 100, couleur: VIF }] }))}
        lire={(g) => lie(maj(moisCourt(g.k)), D.sansAvant ? '' : `${av} ${g.p.avant && !g.p.n ? '—' : mC(g.p.c)}`, `${an} ${g.m.futur ? '—' : mC(g.m.c)}`)}
        legende={D.sansAvant ? null : [{ k: 'p', nom: sAv, couleur: AVANT }, { k: 'c', nom: sAn, couleur: VIF }]}/> });
  },
  colonnes(x) {
    const T = K.colonnesPeriode(x.V, x.P, x.now); if (!T.C.some((c) => c.n)) return passu('colonnes', x);
    const S = SITES.filter((s) => T.C.some((c) => c.sites[s] > 0)), autres = [...new Set(T.C.flatMap((c) => Object.keys(c.sites)))].filter((s) => !SITES.includes(s)), tous = [...S, ...autres], jour = T.grain === 'jour';
    const nomC = (c) => (jour ? dateLoc(c.de, { weekday: 'short', day: 'numeric', month: 'short' }) : (moisAn(c.de)));
    const long = !jour && T.C.length > 14;
    const lib = (c, i) => { const d = new Date(c.de); return jour ? String(d.getDate()) : long ? (d.getMonth() === 0 || (i === 0 && d.getMonth() < 8) ? String(d.getFullYear()) : '') : moisCourt(d.getMonth()); };
    const f = T.fort;
    return lu('colonnes', { nom: nomDe('colonnes', x), val: f ? mC(f.c) : mC(Math.max(...T.C.map((c) => c.c))), legende: tous.length > 1, couv: f ? nomC(f) : tr('gx.auPlus'), aide: [f ? tr(jour ? 'gx.colonnes.jour' : 'gx.colonnes.mois', { q: jour ? dateLoc(f.de, { weekday: 'long', day: 'numeric' }) : nomMois(f.de), m: mC(f.c) }) : ''],
      mini: { t: 'barres', v: T.C.map((c) => c.c), i: f ? T.C.indexOf(f) : -1 },
      table: { tetes: [tr('gx.t.quand'), ...tous.map(nomSite), tr('gx.t.total')], lignes: T.C.filter((c) => c.n).reverse().map((c) => ({ k: c.de, c: [nomC(c), ...tous.map((s) => (c.sites[s] ? mC(c.sites[s]) : '—')), mC(c.c)] })) },
      corps: (h) => <Colonnes h={h} aria={tr('gx.colonnes.titre')} court={court} libs={long ? 1 : null} attrs={{ 'data-gx-colonnes': T.C.map((c) => c.c).join(',') }}
        groupes={T.C.map((c, i) => ({ k: c.de, lib: lib(c, i), fort: c.courant, c, barres: [{ pile: tous.map((s) => ({ k: s, v: (c.sites[s] || 0) / 100, couleur: tous.length > 1 ? ton(TON_SITE[s] || 6) : VIF })).filter((p) => p.v > 0) }] }))}
        lire={(g) => lie(nomC(g.c), mC(g.c.c), nV(g.c.n))} legende={tous.length > 1 ? tous.map((s) => ({ k: s, nom: nomSite(s), couleur: ton(TON_SITE[s] || 6) })) : null}/> });
  },
  annees(x) {
    const A = K.parAnnee(x.V, x.now); if (!A.some((a) => a.n)) return passu('annees', x);
    const T = A.filter((a) => !a.enCours).sort((p, q) => q.c - p.c), cur = A[A.length - 1], record = T.length && cur.enCours && cur.c > T[0].c, best = A.slice().sort((p, q) => q.c - p.c)[0];
    return lu('annees', { nom: nomDe('annees', x), val: mC(best.c), couv: String(best.annee), aide: [A.length === 1 ? '' : record ? tr('gx.annees.record', { a: String(cur.annee) }) : tr('gx.annees.best', { a: String(best.annee) }), cur.enCours ? tr('gx.annees.enCours', { a: String(cur.annee) }) : ''],
      mini: { t: 'barres', v: A.map((a) => a.c), i: A.indexOf(best) },
      table: { tetes: [tr('gx.t.annee'), tr('gx.t.vendu'), tr('gx.t.ventes')], lignes: A.slice().reverse().map((a) => ({ k: a.annee, c: [String(a.annee), mC(a.c), nombre(a.n)] })) },
      corps: (h) => <Colonnes h={h} aria={tr('gx.annees.sous')} court={court} attrs={{ 'data-gx-annees': A.map((a) => a.c).join(',') }} lire={(g) => lie(g.lib, mC(g.a.c), nV(g.a.n))}
        groupes={A.map((a) => ({ k: a.annee, lib: String(a.annee), a, fort: a.enCours, ecrit: A.length <= 6 ? court(a.c / 100) : '', barres: [{ v: a.c / 100, couleur: a.annee === best.annee ? VIF : DOUX }] }))}/> });
  },
  matrice(x) {
    const A = K.parAnnee(x.V, x.now); if (!A.some((a) => a.n)) return passu('matrice', x);
    const f = K.meilleurMois(A);
    return lu('matrice', { nom: nomDe('matrice', x), val: f ? (moisAn(f.de)) : '—', couv: f ? mC(f.c) : '', aide: [f ? tr('gx.matrice.best', { q: nomMois(f.de) }) : ''], mini: { t: 'grille', v: A.map((a) => a.mois.map((m) => m.c)) },
      table: { tetes: [tr('gx.t.mois'), tr('gx.t.vendu'), tr('gx.t.ventes')], lignes: A.flatMap((a) => a.mois).filter((m) => m.n).sort((p, q) => q.c - p.c).slice(0, 24).map((m) => ({ k: m.de, c: [moisAn(m.de), mC(m.c), nombre(m.n)] })) },
      corps: (h) => <Grille aria={tr('gx.matrice.titre')} hCase={Math.max(26, Math.min(96, Math.round((h - 50) / A.length)))} lignes={A.map((a) => String(a.annee))} colonnes={Array.from({ length: 12 }, (_, m) => dateLoc(new Date(2024, m, 1), { month: 'narrow' }))} attrs={{ 'data-gx-matrice': '' }}
        cases={A.map((a) => a.mois.map((m) => (m.futur || (m.avant && !m.n) ? null : { v: m.c, lire: lie((moisAn(m.de)), mC(m.c), nV(m.n)) })))}/> });
  },
  calendrier(x) {
    const an = x.P.type === 'tout' ? new Date(x.now).getFullYear() : x.P.annee, R = K.calendrier(x.V, an, x.now); if (!R.n) return passu('calendrier', x);
    const sem = []; R.jours.forEach((j, i) => { const k = i + R.decale, l = k % 7, c = Math.floor(k / 7); (sem[l] = sem[l] || Array(54).fill(0))[c] = j.c; });
    return lu('calendrier', { nom: nomDe('calendrier', x), val: R.fort ? mC(R.fort.c) : mC(R.max), couv: R.fort ? `${jourCourt(R.fort.de)} ${an}` : String(an), aide: [R.fort ? tr('gx.colonnes.jour', { q: dateLoc(R.fort.de, { weekday: 'long', day: 'numeric', month: 'long' }), m: mC(R.fort.c) }) : ''], mini: { t: 'grille', v: sem },
      table: { tetes: [tr('gx.t.jour'), tr('gx.t.vendu'), tr('gx.t.ventes')], lignes: R.jours.filter((j) => j.n).sort((p, q) => q.c - p.c).slice(0, 31).map((j) => ({ k: j.de, c: [dateLoc(j.de, { weekday: 'short', day: 'numeric', month: 'long' }), mC(j.c), nombre(j.n)] })) },
      corps: (h) => <Calendrier R={R} h={h} aria={tr('gx.n.calendrier')} moisCourt={moisCourt} lire={(j) => lie(dateLoc(j.de, { weekday: 'short', day: 'numeric', month: 'short' }), mC(j.c), nV(j.n))}/> });
  },
  site(x) {
    const R = K.parts(x.Vp, (l) => l.plateforme); if (!R.n) return passu('site', x);
    const L = R.parts.map((p) => ({ ...p, nom: p.k === '_sans' ? tr('gx.sansSite') : p.k === '_autres' ? tr('gx.autresN', { n: p.autres }) : nomSite(p.k), couleur: p.k.startsWith('_') ? GRIS : ton(TON_SITE[p.k] || 6) }));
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
      corps: (h) => <Colonnes h={h} axeEntier aria={tr('gx.n.semaine')} court={(v) => nombre(v)} attrs={{ 'data-gx-semaine': R.jours.map((d) => d.n).join(',') }} lire={(g) => lie(maj(nomJour(g.d.j)), nV(g.d.n), mC(g.d.c))} groupes={R.jours.map((d) => ({ k: d.j, d, lib: maj(nomJour(d.j, 'short')), barres: [{ v: d.n, couleur: f && f.j === d.j ? VIF : DOUX }] }))}/> });
  },
  categorie(x) {
    if (x.E === undefined || x.familles === undefined) return lecture('categorie', x);
    const de = (a) => { const it = a.item && x.items ? x.items[a.item] : null, f = it && it.cat && x.familles ? x.familles[String(it.cat)] : ''; return f ? tr(f === 'chaussures' ? 'pmasse.mod.f.chaussures' : 'gx.f.' + f) : ''; };
    const R = x.Ep && x.familles ? K.rangs(x.Ep, de, 8) : null; if (!R || !R.L.length) return passu('categorie', x, tr(R ? 'gx.categorie.rien' : 'gx.passu'));
    const L = [...R.L.map((g) => ({ k: g.k, nom: g.k, v: g.n, ecrit: `${nombre(g.n)} · ${pc((g.n / (R.n - R.sans)) * 100)}` })), ...(R.autres ? [{ k: '_autres', nom: tr('gx.autresN', { n: R.autres.groupes }), v: R.autres.n, ecrit: nombre(R.autres.n), neutre: true }] : [])];
    return lu('categorie', { nom: nomDe('categorie', x), val: L[0].nom, couv: lie(nV(L[0].v), sur(R.n - R.sans, R.n)), aide: [tr('gx.categorie.aide')], mini: { t: 'parts', v: L.map((p, i) => ({ ...p, couleur: i ? DOUX : VIF })) },
      table: { tetes: [tr('gx.n.categorie'), tr('gx.t.ventes'), tr('gx.t.vendu')], lignes: R.L.map((g) => ({ k: g.k, c: [g.k, nombre(g.n), g.lus ? mC(g.c) : '—'] })) }, corps: () => <Barres aria={tr('gx.n.categorie')} L={L}/> });
  },
  prix(x) {
    const R = K.prixClasses(x.Vp); if (!R.n) return passu('prix', x);
    const nom = (c) => (c.a === Infinity ? `${c.de}\u00a0€ +` : `${c.de}–${c.a}\u00a0€`);
    return lu('prix', { nom: nomDe('prix', x), val: mC(R.moyen), couv: tr('gx.enMoyenne'), aide: [R.fort ? tr('gx.prix.fort', { q: R.fort.a === Infinity ? tr('gx.etPlus', { v: R.fort.de }) : tr('gx.entrePrix', { a: R.fort.de, b: R.fort.a }) }) : ''], mini: { t: 'barres', v: R.classes.map((c) => c.n), i: R.fort ? R.classes.indexOf(R.fort) : -1 },
      table: { tetes: [tr('gx.t.prix'), tr('gx.t.ventes'), '%'], lignes: R.classes.map((c) => ({ k: c.de, c: [nom(c), nombre(c.n), pc((c.n / R.n) * 100)] })) },
      corps: (h) => <Colonnes h={h} axeEntier aria={tr('gx.prix.titre')} court={(v) => nombre(v)} attrs={{ 'data-gx-prix': R.classes.map((c) => c.n).join(',') }} lire={(g) => lie(nom(g.c), nV(g.c.n))}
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
    const R = x.Ep && K.rangs(x.Ep, (a) => a.marque, 6); if (!R || !R.L.length) return passu('marque', x, tr(R ? 'gx.marque.rien' : 'gx.passu'));
    const L = [...R.L.map((g, i) => ({ k: g.k, nom: g.k, v: g.n, g, ecrit: nombre(g.n), ton: i < 2 ? 'fort' : 'doux', couleur: teinte(i) })), ...(R.autres ? [{ k: '_autres', nom: tr('gx.autresN', { n: R.autres.groupes }), v: R.autres.n, ecrit: nombre(R.autres.n), couleur: GRIS }] : [])];
    return lu('marque', { nom: nomDe('marque', x), val: L[0].nom, couv: lie(nV(L[0].v), sur(R.n - R.sans, R.n)), aide: [R.sans ? tr('gx.marque.sans', { n: R.sans }) : ''], mini: { t: 'parts', v: L },
      table: { tetes: [tr('gx.t.marque'), tr('gx.t.ventes'), tr('gx.t.vendu')], lignes: L.map((p) => ({ k: p.k, c: [p.nom, p.ecrit, p.g && p.g.lus ? mC(p.g.c) : '—'] })) },
      corps: (h) => <Mosaique aria={tr('gx.marque.titre')} L={L} lire={(p) => lie(p.nom, nV(p.v), p.g && p.g.lus ? mC(p.g.c) : '')} h={h}/> });
  },
  taille(x) {
    if (x.E === undefined) return lecture('taille', x);
    const R = x.Ep && K.rangs(x.Ep, (a) => a.taille, 12); if (!R || !R.L.length) return passu('taille', x, tr(R ? 'gx.taille.rien' : 'gx.passu'));
    const L = K.ordreTailles(R.L), f = R.fort;
    return lu('taille', { nom: nomDe('taille', x), val: f ? f.k : R.L[0].k, couv: lie(nV((f || R.L[0]).n), sur(R.n - R.sans, R.n)), aide: [R.autres ? tr('gx.taille.autres', { n: R.autres.n }) : '', R.sans ? tr('gx.taille.sans', { n: R.sans }) : ''], mini: { t: 'barres', v: L.map((g) => g.n), i: f ? L.findIndex((g) => g.k === f.k) : -1 },
      table: { tetes: [tr('gx.t.taille'), tr('gx.t.ventes'), tr('gx.t.vendu')], lignes: L.map((g) => ({ k: g.k, c: [g.k, nombre(g.n), g.lus ? mC(g.c) : '—'] })) },
      corps: (h) => <Colonnes h={h} axeEntier aria={tr('gx.taille.titre')} court={(v) => nombre(v)} lire={(g) => lie(tr('gx.taille.de', { k: g.k }), nV(g.g.n), g.g.lus ? mC(g.g.c) : '')}
        groupes={L.map((g) => ({ k: g.k, lib: g.k.length > 6 ? g.k.slice(0, 5) + '…' : g.k, g, barres: [{ v: g.n, couleur: f && f.k === g.k ? VIF : DOUX }] }))}/> });
  },
  pays(x) {
    if (x.E === undefined) return lecture('pays', x);
    const R = x.Ep && K.rangs(x.Ep, (a) => a.pays, 8); if (!R || !R.L.length) return passu('pays', x, tr(R ? 'gx.aucune' : 'gx.passu'));
    const n = R.n - R.sans, L = [...R.L.map((g) => ({ k: g.k, nom: nomPays(g.k), v: g.n, ecrit: `${nombre(g.n)} · ${pc((g.n / n) * 100)}` })), ...(R.autres ? [{ k: '_autres', nom: tr('gx.autresPays', { n: R.autres.groupes }), v: R.autres.n, ecrit: `${nombre(R.autres.n)} · ${pc((R.autres.n / n) * 100)}`, neutre: true }] : [])];
    return lu('pays', { nom: nomDe('pays', x), val: L[0].nom, couv: lie(pc((L[0].v / n) * 100), sur(n, R.n)), aide: [R.sans ? tr('gx.pays.sans', { n: R.sans }) : ''], mini: { t: 'parts', v: L.map((p, i) => ({ ...p, couleur: i ? DOUX : VIF })) },
      table: { tetes: [tr('gx.n.pays'), tr('gx.t.ventes'), tr('gx.t.vendu')], lignes: R.L.map((g) => ({ k: g.k, c: [nomPays(g.k), nombre(g.n), g.lus ? mC(g.c) : '—'] })) }, corps: () => <Barres aria={tr('gx.pays.titre')} L={L}/> });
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
function dChaleur(V) {
  const R = K.chaleur(V); if (!R || !R.n) return passu('chaleur', null, R && R.sansHeure ? tr('gx.chaleur.sans', { n: R.sansHeure }) : '');
  const f = R.fort, J7 = R.grille.map((r, j) => ({ j, n: r.reduce((s, v) => s + v, 0) })), T7 = J7.slice().sort((a, b) => b.n - a.n), jf = R.n >= K.MIN_PHRASE && T7[0].n > T7[1].n ? T7[0] : null, h3 = (k) => `${tr('gx.heure', { h: k * 3 })}–${tr('gx.heure', { h: k * 3 + 3 })}`;
  return lu('chaleur', { nom: nomDe('chaleur'), val: f ? `${maj(nomJour(f.jour))} ${tr('gx.moment.' + f.moment)}` : jf ? maj(nomJour(jf.j)) : tr('gx.pareil'), couv: sur(R.n, R.n + R.sansHeure),
    table: { tetes: [tr('gx.t.jour'), tr('gx.t.ventes'), '%'], lignes: J7.map((d) => ({ k: d.j, c: [maj(nomJour(d.j)), nombre(d.n), pc((d.n / R.n) * 100)] })) }, aide: [f ? tr('gx.chaleur.fort', { j: nomJour(f.jour), m: tr('gx.moment.' + f.moment) }) : '', R.sansHeure ? tr('gx.chaleur.sans', { n: R.sansHeure }) : ''], mini: { t: 'grille', v: R.grille },
    corps: (h) => <Grille hCase={Math.max(28, Math.min(64, Math.round((h - 50) / 7)))} aria={tr('gx.chaleur.titre')} lignes={Array.from({ length: 7 }, (_, j) => maj(nomJour(j, 'short')))} colonnes={Array.from({ length: 8 }, (_, k) => tr('gx.heure', { h: k * 3 }))} attrs={{ 'data-gx-chaleur': R.grille.map((r) => r.join(' ')).join(',') }}
      cases={R.grille.map((r, j) => r.map((v, k) => ({ v, lire: lie(maj(nomJour(j)), h3(k), nV(v)) })))}/> });
}
// `depuis` : le relevé des prix d'achat ne remonte qu'à cette année (l'année d'avant et celle-ci) ; `hors` : la période est plus ancienne.
function dCascade(A, { onPrix = null, depuis = 0, hors = false } = {}) {
  if (A === undefined) return lecture('cascade');
  if (hors) return passu('cascade', null, tr('gx.casc.tropVieux', { a: String(depuis) }));
  const R = K.cascade(A), geste = onPrix ? <button type="button" className="gx-choix" onClick={onPrix} data-gx-prix-achat="">{tr('gx.casc.saisir')}</button> : null;
  if (!R || !R.k) return { ...passu('cascade', null, tr(!R ? 'gx.passu' : R.n ? 'gx.casc.rien' : 'gx.aucune'), R && R.n ? geste : null), couv: R && R.n ? `0\u00a0/\u00a0${nombre(R.n)}` : '' };
  const p = (c) => (R.vente > 0 ? pc((c / R.vente) * 100) : '');
  return lu('cascade', { nom: nomDe('cascade'), val: `${R.reste < 0 ? '−' : ''}${mC(Math.abs(R.reste))}`, couv: lie(R.sur100 == null ? '' : pc(R.sur100), sur(R.k, R.n)), geste: R.k < R.n ? geste : null, mini: { t: 'jauge', v: R.vente > 0 ? R.reste / R.vente : 0 },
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
  if (H.valeur == null) return { ...passu('cascade', null, tr(H.manque > 0 ? 'gx.casc.rien' : 'gx.passu'), geste), nom, couv: H.n ? sur(H.nCout || 0, H.n) : '' };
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
    corps: (h) => <Colonnes h={h} axeEntier aria={tr('gx.delai.titre')} court={(v) => nombre(v)} attrs={{ 'data-gx-delai': R.classes.map((c) => c.n).join(',') }} lire={(g) => lie(nom(g.c), nV(g.c.n))}
      groupes={R.classes.map((c, i) => ({ k: c.de, lib: c.a === Infinity ? `${c.de}+` : c.de === 0 ? '<1' : String(c.de), c, barres: [{ v: c.n, couleur: i === med ? VIF : DOUX }] }))}/> });
}
// ── Partagés avec « Mes chiffres » (src/natif/ecrans/StatsVendeur.jsx), sur les articles FILTRÉS. ──
export const BlocChaleur = ({ V }) => <Cadre d={dChaleur(V)} h={250}/>;
export const BlocCascade = ({ A }) => <Cadre d={dCascade(A)} h={220}/>;
export const BlocDelai = ({ A }) => <Cadre d={dDelai(A)} h={210}/>;

Object.assign(BLOCS, sujetsArgent({ lu, passu, lecture, nomDe, mC, court, pc, sur, lie, nV, nomCompte, moisCourt, maj }));
const AVEC_RELEVE = new Set(['categorie', 'meilleurs', 'margeMarque', 'margeAchat', 'auPlus', 'comptes', 'stock', 'cascade', 'entonnoir', 'delai', 'marque', 'taille', 'pays']);
const AVEC_COLIS = new Set(['transporteurs', 'points']);
// L'ORDRE ET LES NOMS DES SUJETS sont ceux de la page Statistiques de l'extension (vrm-gestion.js), dans le même ordre ; ce que l'app sait en plus suit.
export const GROUPES_STATS = [['ventes', ['cumul', 'colonnes', 'comparer', 'semaine', 'chaleur', 'annees', 'matrice', 'calendrier']], ['articles', ['marque', 'categorie', 'prix', 'delai', 'taille', 'entonnoir', 'cascade']], ['ou', ['pays', 'points', 'transporteurs', 'compte', 'site']]];
export const BLOCS_STATS = GROUPES_STATS.flatMap(([, L]) => L);

// ── LES COLIS : les publications de cet appareil, du même vendeur (4 mois). ──
const lirePub = (owner) => (cle) => { try { const v = JSON.parse(localStorage.getItem(cle) || 'null'); return v && Array.isArray(v.L) && owner && v.owner === owner ? v.L : null; } catch (_) { return null; } };
function usePubColis(owner, utile) {
  const lire = () => (utile ? { ventes: reunirPubTransp('ventes', lirePub(owner)), achats: reunirPubTransp('achats', lirePub(owner)) } : null);
  const [p, setP] = React.useState(lire);
  React.useEffect(() => { if (!utile) return undefined; const f = () => setP(lire()); f(); window.addEventListener('vrm:stats-transporteurs', f); window.addEventListener('storage', f); return () => { window.removeEventListener('vrm:stats-transporteurs', f); window.removeEventListener('storage', f); }; }, [owner, utile]); // eslint-disable-line react-hooks/exhaustive-deps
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
  const A = React.useMemo(() => articlesVendus(R.lignes), [R.lignes]);
  return <Mur {...props} A={A} extras={R.extras} stockPub={R.stock}/>;
}
export default function Graphes(props) {
  const blocs = props.blocs || BLOCS_STATS;
  return blocs.some((k) => AVEC_RELEVE.has(k)) ? <AvecReleve {...props} blocs={blocs}/> : <Mur {...props} blocs={blocs} A={null} extras={null}/>;
}

function Mur({ V, A, extras, blocs, periode = null, partiel = false, ecarte = null, owner = '', onAchats = null, onPrix = null, avant = null, benefice = null, groupes = null, recu = null, aVenir = undefined, manqueV = [], nonCompteesV = [], stockPub = null, suite = undefined }) {
  const now = React.useMemo(() => Date.now(), [V]);   // eslint-disable-line react-hooks/exhaustive-deps
  const d0 = new Date(now);
  const [type, setType] = React.useState(lireP);
  const [quand, setQuand] = React.useState({ annee: d0.getFullYear(), mois: d0.getMonth() });
  const [site, setSite] = React.useState(''), [anC, setAnC] = React.useState(0), [choisi, setChoisi] = React.useState(''), [ordre, setOrdre] = React.useState('haut');
  const journal = useJournal(blocs.includes('vrm')), valeurStock = useValeurStock(owner), stock = React.useMemo(() => stockDe(valeurStock, stockPub), [valeurStock, stockPub]);
  const avecCat = blocs.includes('categorie'), [familles, setFamilles] = React.useState(undefined);
  React.useEffect(() => { if (!avecCat) return undefined; let vivant = true; lireTableFamilles().then((t) => { if (vivant) setFamilles(t || null); }, () => { if (vivant) setFamilles(null); }); return () => { vivant = false; }; }, [avecCat]);
  const objectif = React.useMemo(() => { try { const b = load(CLE_OBJECTIF, null); return objectifDuMoisYm(b, ymDe(now)) || lireObjectif(b); } catch (_) { return null; } }, [now]);
  const pub = usePubColis(owner, blocs.some((k) => AVEC_COLIS.has(k)));
  const P = periode || (type === 'tout' ? { type } : type === 'annee' ? { type, annee: quand.annee } : { type, ...quand });
  React.useEffect(() => { setAnC(0); }, [P.type, P.annee]);
  const sites = React.useMemo(() => { const s = new Set((V || []).map((l) => l && l.plateforme).filter(Boolean)); return SITES.filter((x) => s.has(x)); }, [V]);
  const cleBenef = benefice ? [benefice.valeur, benefice.base, benefice.cout, benefice.n, benefice.nCout, benefice.notion].join('|') : String(benefice);
  const x = React.useMemo(() => {
    if (!Array.isArray(V)) return null;
    const Vs = K.ventesValides(V, site), As = Array.isArray(A) ? (site ? A.filter((a) => a.plateforme === site) : A) : A, b = K.bornesG(P, Vs, now), Es = extras === undefined || A === undefined ? undefined : K.articlesDuVendu(Vs, As, extras, dateMiseEnLigneMs);
    const nomP = P.type === 'tout' ? tr('gx.depuisDebut') : P.type === 'annee' ? String(P.annee) : maj(nomMois(new Date(P.annee, P.mois, 1).getTime()));
    return { V: Vs, Vp: K.dansG(Vs, b), A: As, Ap: Array.isArray(As) ? K.dansG(As, b) : As, E: Es, Ep: Array.isArray(Es) ? K.dansG(Es, b) : Es, items: extras === undefined ? undefined : (extras && extras.items) || null, P, b, periode: nomP, now, partiel, ecarte, owner, onAchats, onPrix, site, benefice };
  }, [V, A, extras, P.type, P.annee, P.mois, site, now, partiel, ecarte, owner, onAchats, onPrix, cleBenef]);   // eslint-disable-line react-hooks/exhaustive-deps
  const tete = React.useRef(null);
  React.useEffect(() => { const t = tete.current, q = t && t.querySelector('.gx-quand'); if (!t || t.scrollWidth <= t.clientWidth) return; t.scrollLeft = P.type === 'tout' || !q ? 0 : Math.max(0, q.offsetLeft + q.offsetWidth - t.offsetLeft - t.clientWidth); }, [P.type]);
  const vus = blocs.filter((k) => BLOCS[k] && !((k === 'annees' || k === 'matrice') && P.type !== 'tout') && !(k === 'calendrier' && P.type === 'mois') && !(k === 'finMois' && !(P.type === 'mois' && P.annee === d0.getFullYear() && P.mois === d0.getMonth())));
  const D = React.useMemo(() => (V === undefined ? vus.map((k) => lecture(k, { P, argent: !!groupes })) : V === null ? vus.map((k) => passu(k, { P, argent: !!groupes }, tr('gx.passuVentes'))) : vus.map((k) => BLOCS[k]({ ...x, pub, anC, setAnC, ordre, setOrdre, journal, stock, objectif, recu, aVenir, manqueV, nonCompteesV, familles, argent: !!groupes }))),
    [x, V, pub, anC, ordre, journal, stock, objectif, aVenir, familles, recu && recu.valeur, recu && recu.points && recu.points.length, vus.join()]);   // eslint-disable-line react-hooks/exhaustive-deps
  const choisir = (t) => { setType(t); try { localStorage.setItem(CLE_P, t); } catch (_) { /* une commodité */ } };
  const aller = (s) => { const n = K.voisine(P, s, V, now); if (n) setQuand((q) => ({ ...q, annee: n.annee, ...(n.mois != null ? { mois: n.mois } : {}) })); };
  const fleche = (s) => { const n = Array.isArray(V) ? K.voisine(P, s, V, now) : null; return <button type="button" className="gx-fleche" disabled={!n} onClick={() => aller(s)} aria-label={tr(s < 0 ? 'gx.avant' : 'gx.apres')} data-gx-aller={s}><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d={s < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg></button>; };
  return (
    <div className="gx" data-gx-mur="" data-gx-periode={P.type} data-gx-total={x ? String(K.somme(x.Vp).c) : ''} data-gx-n={x ? String(K.somme(x.Vp).n) : ''} data-gx-site={site}>
      {periode ? null : <div className="gx-tete" ref={tete}>
        <div className="gx-seg" role="radiogroup" aria-label={tr('gx.periode')}>{K.VUES_G.map((t) => <button key={t} type="button" role="radio" aria-checked={t === type ? 'true' : 'false'} className="gx-choix" onClick={() => choisir(t)} data-gx-p={t}>{tr('gx.p.' + t)}</button>)}</div>
        <div className={P.type === 'tout' ? 'gx-quand is-vide' : 'gx-quand'}>{P.type === 'tout' ? null : <>{fleche(-1)}<b>{x ? x.periode : ''}</b>{fleche(1)}</>}</div>
        {sites.length > 1 ? <div className="gx-seg gx-sites" role="radiogroup" aria-label={tr('gx.t.site')}>{['', ...sites].map((s) => <button key={s || '_'} type="button" role="radio" aria-checked={s === site ? 'true' : 'false'} className="gx-choix" onClick={() => setSite(s)} data-gx-site-choix={s}>{LOGO[s] ? <LogoSite site={LOGO[s]} taille={16}/> : null}<span>{s ? nomSite(s) : tr('gx.tousSites')}</span></button>)}</div> : null}
      </div>}
      {avant}
      <Poste D={D} choisi={choisi} setChoisi={setChoisi} groupes={blocs === BLOCS_STATS ? GROUPES_STATS : groupes} suite={suite}/>
    </div>
  );
}

// ── LA COMPOSITION : le grand graphique et sa liste. Sa hauteur suit la liste (rien ne bouge quand on change de graphique). ──
const H_LIGNE = 46, H_GROUPE = 34;
function Poste({ D, choisi, setChoisi, groupes, suite }) {
  const [ref, w] = useLargeur(), haut = React.useRef(null), large = w >= 760;
  const d = D.find((q) => q.id === choisi) || D[0]; if (!d) return null;
  const G = (groupes || [['', D.map((q) => q.id)]]).map(([g, L]) => [g, L.map((k) => D.find((q) => q.id === k)).filter(Boolean)]).filter(([, L]) => L.length);
  const liste = D.length * H_LIGNE + (groupes ? G.length * H_GROUPE : 0) + 2, table = !!(d.table && large && liste > 560);
  const h = !w ? 260 : large ? Math.max(280, liste - 142 - (table ? 250 : 0) - (d.choix ? 46 : 0) - (d.geste ? 48 : 0) - (d.legende ? 28 : 0)) : 208 - (d.choix ? 54 : 0) - (d.legende ? 28 : 0) - (d.geste ? 40 : 0);
  const prendre = (id) => { setChoisi(id); if (!large && haut.current) { const y = haut.current.getBoundingClientRect().top; if (y < 60) haut.current.scrollIntoView({ block: 'start', behavior: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } };
  // LA GRILLE : tous les autres sujets, dans le même dessin, visibles en défilant ; un cadre touché passe en grand, en haut. Un sujet sans rien
  // de lu reste dans la liste seulement (jamais un mur de tirets).
  const autres = D.filter((q) => q.id !== d.id && q.etat === 'lu'), monter = (id) => { setChoisi(id); if (haut.current) haut.current.scrollIntoView({ block: 'start', behavior: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  const grille = w && autres.length ? <div className="gx gx-suite" data-gx-suite={String(autres.length)}><div className="gx-grille">{autres.map((q) => <div key={q.id} className={q.id === 'calendrier' ? 'gx-cadre is-large' : 'gx-cadre'} data-gx-cadre={q.id} onClick={(e) => { if (!e.target.closest('button, a, select')) monter(q.id); }}>
    <Cadre d={{ ...q, choix: null, geste: null }} h={large ? 200 : 180} agrandir={() => monter(q.id)}/></div>)}</div></div> : null;
  return (<>
    <div className="gx-poste" ref={ref} data-gx-poste={d.id}>
      <div className="gx-scene" ref={haut} style={large ? { minHeight: liste } : undefined}><Cadre d={d} h={h} grand tableVue={table}/></div>
      <div className="gx-liste" role="tablist" aria-orientation="vertical" aria-label={tr('gx.listeAria')}>{G.map(([g, L]) => <React.Fragment key={g || '_'}>
        {g && groupes ? <p className="gx-liste-groupe">{tr('gx.g.' + g)}</p> : null}
        {L.map((q) => <button key={q.id} type="button" role="tab" aria-selected={q.id === d.id ? 'true' : 'false'} className="gx-ligne-choix" onClick={() => prendre(q.id)} data-gx-choix={q.id} data-gx-choix-etat={q.etat}>
          <span className="gx-ligne-nom">{q.nom}</span>{q.mini ? <Mini m={q.mini}/> : <span/>}<b>{q.etat === 'lecture' ? '\u00a0' : q.val || '—'}</b></button>)}
      </React.Fragment>)}</div>
    </div>
    {suite === undefined ? grille : suite ? createPortal(grille, suite) : null}</>
  );
}
