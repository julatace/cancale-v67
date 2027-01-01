// ════════════════════════════════════════════════════════════════════════════
//  LES SUJETS EN PLUS D'ARGENT (26 déc. 2026, Julien : « Vas-y c'est bien, propose en plus pour Argent et applique »). Chacun : son nom, son petit
//  dessin, son chiffre, son grand graphique. Aucune seconde règle : la valeur vient de son propriétaire, ou « — ».
//    · reçu            `V.recu` et le graphique de Compta (daté au versement) ;        · à venir   `liveStats.aVenir` (src/argentAVenir.js) ;
//    · fin du mois     `previsionMois` (src/previsionMois.js) et SON objectif ;        · stock     `stockDe` (src/argent/analyses.js) ;
//    · achats, marges, payer au plus, comptes   src/graphes/calculs.js, sur le relevé des ventes (prix d'achat reliés, jamais devinés) ;
//    · VRM             les gestes ACCEPTÉS du journal (`gestesVrmEntre`), en nombre ; le temps est l'estimation de src/accueil/tempsGagne.js.
//  Ces sujets ne sont montés que derrière la porte d'Argent (19,99 € et plus, `porteCompta`) : en dessous, l'écran montre son cadenas.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre, date as dateLoc } from '../i18n/index.js';
import { friseAVenir, aVenirPour } from '../argentAVenir.js';
import { previsionMois } from '../previsionMois.js';
import { gestesVrmEntre, FAMILLES_VRM } from '../aujourdhui/modele.js';
import { secondesGeste } from '../accueil/tempsGagne.js';
import { PhotoVinted } from '../App.jsx';
import * as K from './calculs.js';
import { Colonnes, Points, Barres, Projection, Articles, Comparatif } from './pieces.jsx';

const VIF = 'var(--vrm-vif)', DOUX = 'var(--gx-doux)';
const ETAPES = ['envoyer', 'route', 'livree', 'versement', 'autre'];

export function sujetsArgent({ lu, passu, lecture, nomDe, mC, court, pc, sur, lie, nV, nomCompte, moisCourt, maj }) {
  const gestePrix = (x, C) => (C && C.n && x.onPrix ? <button type="button" className="gx-choix" onClick={x.onPrix} data-gx-prix-achat="">{tr('gx.casc.saisir')}</button> : null);
  const moisJour = (t) => dateLoc(t, { day: 'numeric', month: 'short' });
  return {
    recu(x) {
      const R = x.recu; if (!R || R.valeur === undefined) return lecture('recu', x);
      const P = Array.isArray(R.points) ? R.points : [], jour = x.P.type === 'mois' || (x.P.type === 'plage' && x.P.a - x.P.de <= 62 * 864e5), nom = (p) => (jour ? dateLoc(new Date(p.cle + 'T12:00'), { weekday: 'short', day: 'numeric', month: 'short' }) : maj(dateLoc(new Date(p.cle + '-15T12:00'), { month: 'long' })));
      if (!P.some((p) => p.c) && !R.valeur) return passu('recu', x);   // rien reçu dans la période : « — », jamais un graphique de zéros
      const mx = Math.max(0, ...P.map((p) => p.c)), i = mx > 0 ? P.findIndex((p) => p.c === mx) : -1;
      return lu('recu', { nom: nomDe('recu', x), val: R.valeur == null ? '—' : mC(Math.round(R.valeur * 100)), couv: R.partiel ? tr('gx.partielC') : R.n != null ? nV(R.n) : '', aide: [tr('gx.recu.aide'), R.couverture || ''], mini: { t: 'ligne', v: P.filter((p) => !p.futur).map((p) => p.c) },
        table: { tetes: [tr('gx.t.quand'), tr('gx.n.recu'), tr('gx.t.ventes')], lignes: P.filter((p) => p.n).reverse().map((p) => ({ k: p.cle, c: [nom(p), mC(p.c), nombre(p.n)] })) },
        // (28 déc.) une courbe à points comme « Vendu » : pas encore arrivé ⇒ un trou ; un zéro sous une lecture partielle ⇒ un trou.
        corps: (h) => <Points h={h} exact={mC} aria={`${tr('gx.n.recu')} : ${R.valeur == null ? '—' : R.partiel ? tr('gx.auMoinsV', { v: mC(Math.round(R.valeur * 100)) }) : mC(Math.round(R.valeur * 100))}`} court={court} libs={P.map((p) => (jour ? String(p.j) : moisCourt(p.j - 1)))}
          series={[{ k: 'r', nom: tr('gx.n.recu'), v: P.map((p) => (p.futur || (R.partiel && !p.c) ? null : p.c)) }]} lire={(k) => (P[k].futur || (R.partiel && !P[k].c) ? lie(nom(P[k]), '—') : lie(nom(P[k]), R.partiel ? tr('gx.auMoinsV', { v: mC(P[k].c) }) : mC(P[k].c), nV(P[k].n)))}/> });
    },
    avenir(x) {
      const A = x.aVenir, T = aVenirPour(A || null, {}); if (A && A.enCours) return lecture('avenir', x);
      if (!A || T.valeur == null) return passu('avenir', x, tr('gx.avenir.passu')); if (!T.n && !T.valeur) return passu('avenir', x);
      const E = ETAPES.map((k) => ({ k, g: (A.parEtape || []).find((g) => g.etape === k) })).filter((e) => e.g), F = friseAVenir(A, x.now), total = E.reduce((s, e) => s + e.g.eur, 0) || 1;
      const semaines = F && F.datees ? [['semaine', F.semaine], ['suivante', F.suivante], ['plusTard', F.plusTard], ['sansDate', F.sansDate]].filter(([, g]) => g.n) : [];
      const L = (semaines.length ? semaines.map(([k, g]) => ({ k, nom: tr('gx.s.' + k), g })) : E.map((e) => ({ k: e.k, nom: tr('gx.e.' + e.k), g: e.g })));
      return lu('avenir', { nom: nomDe('avenir', x), val: mC(Math.round(T.valeur * 100)), couv: lie(nV(T.n), T.partiel ? tr('gx.partielC') : ''), aide: [tr('gx.avenir.aide'), T.partiel ? T.manque.join(', ') : ''], mini: { t: 'barres', v: E.map((e) => e.g.eur), i: E.findIndex((e) => e.g.eur === Math.max(...E.map((q) => q.g.eur))) },
        table: { tetes: [tr('gx.t.article'), tr('gx.t.etape'), tr('gx.t.montant')], lignes: [...A.lignes].sort((p, q) => ETAPES.indexOf(q.etape) - ETAPES.indexOf(p.etape) || q.eur - p.eur).map((l) => ({ k: l.id, c: [l.titre || '—', lie(tr('gx.e.' + (ETAPES.includes(l.etape) ? l.etape : 'autre')), l.prevu ? moisJour(l.prevu) : ''), mC(Math.round(l.eur * 100))] })) },
        corps: () => <Barres aria={tr('gx.n.avenir')} attrs={{ 'data-gx-avenir': String(Math.round(T.valeur * 100)) }} L={L.map((e) => ({ k: e.k, nom: e.nom, v: e.g.eur, ecrit: mC(Math.round(e.g.eur * 100)), sous: lie(tr('gx.avenir.n', { n: e.g.n }), L.length > 1 ? tr('gx.avenir.part', { p: pc((e.g.eur / total) * 100) }) : '') }))}/> });
    },
    finMois(x) {
      const P = previsionMois({ vendu: x.V, manque: x.manqueV, nonComptees: x.nonCompteesV, maintenant: x.now });
      if (P.etat !== 'ok') return passu('finMois', x, tr('gx.fin.passu'));
      const C = K.cumul(x.V, { type: 'mois', annee: new Date(x.now).getFullYear(), mois: new Date(x.now).getMonth() }, x.now), o = x.objectif && x.objectif.type === 'ca' ? Math.round(x.objectif.valeur * 100) : null;
      return lu('finMois', { nom: nomDe('finMois', x), val: mC(P.centre), couv: `${court(P.bas / 100)} – ${court(P.haut / 100)}`, aide: [tr('gx.fin.aide'), P.partiel ? tr('gx.partiel') : ''], mini: { t: 'jauge', v: (C.total.c || 0) / (Math.max(o || 0, P.centre) || 1) },
        table: { tetes: [tr('gx.n.finMois'), tr('gx.t.vendu')], lignes: [['deja', C.total.c], ['bas', P.bas], ['centre', P.centre], ['haut', P.haut], ...(o ? [['objectif', o]] : [])].map(([k, c]) => ({ k, c: [tr('gx.fin.' + k), mC(c)] })) },
        corps: (h) => <Projection h={h} pts={C.pts} jours={P.joursMois} bas={P.bas} haut={P.haut} centre={P.centre} objectif={o} court={court} montant={mC} noms={{ deja: tr('gx.fin.deja'), centre: tr('gx.fin.centre'), objectif: tr('gx.fin.objectif'), jour: (j) => dateLoc(new Date(new Date(x.now).getFullYear(), new Date(x.now).getMonth(), j), { day: 'numeric', month: 'short' }) }}/> });
    },
    stock(x) {
      const S = x.stock, v = S && S.valeur, G = S && S.ages; if (!v && !G) return passu('stock', x, tr('gx.stock.passu'));
      const T = G ? G.tranches : [], n = T.reduce((s, t) => s + t.n, 0), vieux = T.length ? T[3].n + T[2].n : 0;
      return lu('stock', { nom: nomDe('stock', x), val: v && v.centimes != null ? mC(v.centimes) : G ? nombre(G.total) : '—', couv: lie(v ? sur(v.nPrix, v.n) || tr('gx.nArticles', { n: v.n }) : tr('gx.enLigneMot')), aide: [tr('gx.stock.aide'), G && G.sansDate ? tr('gx.stock.sansDate', { n: G.sansDate }) : ''], geste: v && v.nSans > 0 && x.onPrix ? <button type="button" className="gx-choix" onClick={x.onPrix} data-gx-prix-achat="">{tr('gx.casc.saisir')}</button> : null, mini: { t: 'barres', v: T.map((t) => t.n), i: 3 },
        table: n ? { tetes: [tr('gx.t.delai'), tr('gx.t.annonces'), '%'], lignes: [...T.map((t) => ({ k: t.k, c: [tr('argan.stock.' + t.k), nombre(t.n), pc((t.n / n) * 100)] })), { k: 'dort', c: [tr('gx.stock.dort'), nombre(vieux), pc((vieux / n) * 100)] }] } : null,
        corps: (h) => (n ? <Colonnes h={h} axeEntier aria={tr('gx.n.stock')} court={(q) => nombre(q)} attrs={{ 'data-gx-stock': T.map((t) => t.n).join(',') }} lire={(g) => lie(tr('argan.stock.' + g.t.k), tr('gx.nArticles', { n: g.t.n }))} groupes={T.map((t, i) => ({ k: t.k, t, lib: ['< 30 j', '30–60 j', '60–90 j', '90 j +'][i], ecrit: nombre(t.n), barres: [{ v: t.n, couleur: i === 3 ? VIF : DOUX }] }))}/> : null) });
    },
    meilleurs(x) {
      if (x.A === undefined) return lecture('meilleurs', x);
      const C = K.classerArticles(x.Ap); if (!C || !C.k) return passu('meilleurs', x, tr(C && C.n ? 'gx.casc.rien' : C ? 'gx.aucune' : 'gx.passu'), gestePrix(x, C));
      const bas = x.ordre === 'bas' && C.k > 1, L = (bas ? C.L.slice().reverse() : C.L).slice(0, 12), t = L[0], eur = (c) => `${c < 0 ? '−' : '+'}${mC(Math.abs(c))}`;
      return lu('meilleurs', { nom: nomDe('meilleurs', x), val: eur(C.L[0].brut), couv: lie(C.L[0].a.marque, sur(C.k, C.n)), aide: [tr('gx.casc.sur', { k: C.k, n: C.n }), tr('gx.casc.avant')], mini: { t: 'barres', v: C.L.slice(0, 12).map((q) => Math.max(0, q.brut)), i: 0 },
        choix: C.k > 1 && x.setOrdre ? <div className="gx-annee-choix" role="group" aria-label={tr('gx.n.meilleurs')}>{['haut', 'bas'].map((o) => <button key={o} type="button" className="gx-choix" aria-pressed={(o === 'bas') === bas ? 'true' : 'false'} data-gx-ordre={o} onClick={() => x.setOrdre(o)}>{tr('gx.ordre.' + o)}</button>)}</div> : null,
        corps: () => <Articles L={L.map((q) => ({ k: q.a.plateforme + q.a.id + q.a.ts, photo: x.items && x.items[q.a.item] ? x.items[q.a.item].photo : '', num: q.a.numero, titre: q.a.titre || '—', sous: `${mC(Math.round(q.a.achat * 100))} → ${mC(Math.round(q.a.eur * 100))}`, val: eur(q.brut), marge: q.marge == null ? '' : pc(q.marge), part: Math.abs(q.brut) / (Math.abs(t.brut) || 1), perte: q.brut < 0 }))} Photo={PhotoVinted}/> });
    },
    margeMarque(x) {
      if (x.A === undefined) return lecture('margeMarque', x);
      const M = K.margeParMarque(x.Ap); if (!M || !M.L.length) return passu('margeMarque', x, tr(M && M.n ? 'gx.casc.rien' : M ? 'gx.aucune' : 'gx.passu'), gestePrix(x, M));
      const t = M.L[0];
      return lu('margeMarque', { nom: nomDe('margeMarque', x), val: t.k, couv: lie(mC(t.brut), sur(M.k, M.n)), aide: [tr('gx.casc.sur', { k: M.k, n: M.n }), tr('gx.casc.avant')], mini: { t: 'barres', v: M.L.map((g) => Math.max(0, g.brut)), i: 0 },
        table: { tetes: [tr('gx.t.marque'), tr('gx.n.cascade'), '%', tr('gx.t.ventes')], lignes: M.L.map((g) => ({ k: g.k, c: [g.k, `${g.brut < 0 ? '−' : ''}${mC(Math.abs(g.brut))}`, g.marge == null ? '—' : pc(g.marge), nombre(g.n)] })) },
        corps: () => <Barres aria={tr('gx.n.margeMarque')} L={M.L.map((g) => ({ k: g.k, nom: g.k, v: Math.max(0, g.brut), ecrit: lie(`${g.brut < 0 ? '−' : ''}${mC(Math.abs(g.brut))}`, g.marge == null ? '' : pc(g.marge)) }))}/> });
    },
    margeAchat(x) {
      if (x.A === undefined) return lecture('margeAchat', x);
      const M = K.margeParAchat(x.Ap); if (!M || !M.k) return passu('margeAchat', x, tr(M && M.n ? 'gx.casc.rien' : M ? 'gx.aucune' : 'gx.passu'), gestePrix(x, M));
      const nom = (c) => (c.a === Infinity ? `${c.de}\u00a0€ +` : `${c.de}–${c.a}\u00a0€`), f = M.fort;
      return lu('margeAchat', { nom: nomDe('margeAchat', x), val: f ? pc(f.marge) : '—', couv: lie(f ? nom(f) : '', sur(M.k, M.n)), aide: [tr('gx.margeAchat.aide'), tr('gx.casc.sur', { k: M.k, n: M.n })], mini: { t: 'barres', v: M.classes.map((c) => Math.max(0, c.marge || 0)), i: f ? M.classes.findIndex((c) => c.de === f.de) : -1 },
        table: { tetes: [tr('gx.casc.achat'), tr('gx.t.marge'), tr('gx.n.cascade'), tr('gx.t.ventes')], lignes: M.classes.map((c) => ({ k: c.de, c: [nom(c), c.marge == null ? '—' : pc(c.marge), c.n ? mC(c.brut) : '—', nombre(c.n)] })) },
        corps: (h) => <Colonnes h={h} axeEntier aria={tr('gx.n.margeAchat')} court={(v) => pc(v)} lire={(g) => lie(nom(g.c), g.c.marge == null ? '—' : pc(g.c.marge), nV(g.c.n))} groupes={M.classes.map((c) => ({ k: c.de, c, lib: nom(c), ecrit: c.marge == null ? '' : pc(c.marge), barres: [{ v: Math.max(0, c.marge || 0), couleur: f && f.de === c.de ? VIF : DOUX }] }))}/> });
    },
    auPlus(x) {
      if (x.E === undefined || x.A === undefined) return lecture('auPlus', x);
      const M = K.payerAuPlus(x.A); if (!M || !M.L.length) return passu('auPlus', x, tr(M && M.n ? 'gx.auPlusN.rien' : M ? 'gx.aucune' : 'gx.passu'), gestePrix(x, M));
      const t = M.L[0];
      return lu('auPlus', { nom: nomDe('auPlus', x), val: mC(t.max).replace(/[.,]00/, ''), couv: t.nom, aide: [tr('gx.auPlusN.aide', { p: M.marge, k: M.k })], mini: { t: 'barres', v: M.L.slice(0, 10).map((g) => g.max), i: 0 },
        table: { tetes: [tr('gx.t.marque'), tr('gx.n.auPlus'), tr('gx.t.mediane'), tr('gx.t.ventes')], lignes: M.L.map((g) => ({ k: g.k, c: [g.nom, mC(g.max).replace(/[.,]00/, ''), mC(g.mediane), nombre(g.n)] })) },
        corps: () => <Barres aria={tr('gx.n.auPlus')} L={M.L.slice(0, 8).map((g) => ({ k: g.k, nom: g.nom, v: g.max, ecrit: `${tr('gx.auPlusV', { m: mC(g.max).replace(/[.,]00/, '') })} · ${nombre(g.n)}` }))}/> });
    },
    comptes(x) {
      const C = K.comparerComptes(x.Vp, x.Ap);   // (29 déc., revue argent n° 4) le RELEVÉ (compte, achat, frais, mise en ligne), pas `Ep` qui ne les porte pas
      if (!C || !C.length) return passu('comptes', x);   // (29 déc., v18-stats) la garde était restée dans le commentaire
      return lu('comptes', { nom: nomDe('comptes', x), val: nombre(C.length), couv: '', aide: [tr('gx.comptes.aide')], mini: { t: 'barres', v: C.map((c) => c.panier), i: C.findIndex((c) => c.panier === Math.max(...C.map((q) => q.panier))) },
        corps: () => <Comparatif tetes={[tr('gx.t.ventes'), tr('gx.t.panier'), tr('gx.t.delaiC'), tr('gx.n.cascade')]} L={C.slice(0, 12).map((c) => ({ k: c.k, nom: nomCompte(c.k), v: [[c.n, nombre(c.n)], [c.panier, mC(c.panier)], [c.delai, c.delai == null ? '—' : c.delai < 1 ? `<\u00a0${tr('gx.jN', { n: 1 })}` : tr('gx.jN', { n: nombre(Math.round(c.delai)) })], [c.brut, c.brut == null ? '—' : lie(mC(c.brut), c.kb < c.n ? tr('gx.comptes.surPrix', { k: nombre(c.kb), n: nombre(c.n) }) : '')]] }))}/> });
    },
    vrm(x) {
      if (x.journal === undefined) return lecture('vrm', x);
      const G = gestesVrmEntre(x.journal, x.b.de, x.b.a); if (!G) return passu('vrm', x, tr('gx.vrm.passu')); if (!G.length) return passu('vrm', x, tr('gx.vrm.rien'));
      const L = FAMILLES_VRM.map(([k, T]) => ({ k, n: G.filter((e) => T.includes(e.type)).length })).filter((q) => q.n).sort((p, q) => q.n - p.n), s = G.reduce((t, e) => t + (secondesGeste(e.type) || 0), 0), min = Math.round(s / 60);
      const duree = min >= 60 ? `${nombre(Math.floor(min / 60))} h${min % 60 ? ' ' + String(min % 60).padStart(2, '0') : ''}` : `${nombre(min)} min`;
      return lu('vrm', { nom: nomDe('vrm', x), val: nombre(G.length), couv: lie(tr('gx.vrm.gestes'), min ? duree : '', x.prixAbo || ''), aide: [tr('gx.vrm.aide')], mini: { t: 'barres', v: L.map((q) => q.n), i: 0 },
        corps: () => <Barres aria={tr('gx.n.vrm')} attrs={{ 'data-gx-vrm': String(G.length) }} L={L.map((q) => ({ k: q.k, nom: tr('gx.v.' + q.k), v: q.n, ecrit: nombre(q.n) }))}/> });
    },
  };
}
