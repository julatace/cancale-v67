// ════════════════════════════════════════════════════════════════════════════
//  « TON ENTREPRISE » — LE TABLEAU DE BORD DU PROPRIÉTAIRE (9 nov. 2026)
// ════════════════════════════════════════════════════════════════════════════
// Réglages → Aide (entrée visible pour le PROPRIÉTAIRE de l'installation seul ;
// la route refuse tout autre compte, 403) : `/api/compte?mode=pilotage`
// (api/_lib/pilotage.js). Des comptes et des totaux — jamais un vendeur nommé.
// Trois états partout (§5) : en cours · pas su (« — » et la raison) · lu.
// Une seule couleur d'accent (la courbe) ; ambre seulement quand il y a quelque
// chose à rattraper (incident ouvert, impayé, écran tombé). Les courbes : une
// série chacune, le titre la nomme, survol/doigt/flèches donnent la valeur du
// jour, et « Voir les chiffres » donne le tableau (lecteur d'écran, impression).
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { lazySur } from '../chargementSur.js';
import { useLangue } from '../i18n/react.js';
import { AdminComptes } from './AdminComptes.jsx';
import { BlocErreursDuJour } from '../admin/BlocErreursDuJour.jsx';   // (24 déc., props 49-50) « Erreurs du jour » : en tête, propriétaire seul (la route refuse tout autre compte)
import { BlocVinted } from '../admin/BlocVinted.jsx';   // (22 déc.) « Vinted a changé ? » : en tête, propriétaire seul (la route refuse tout autre compte)
import { BlocEmailsIa } from '../admin/BlocEmailsIa.jsx';
import { BlocBancIa } from '../admin/BlocBancIa.jsx';   // (22 déc., lot ia-banc-prod) « Tester l’IA » : le banc qualité côté serveur, propriétaire seul   // (22 déc., lot emails-ia) « E-mails à mieux lire » : les gabarits de l'IA de secours
import { ErreursRecentes } from './ErreursRecentes.jsx';   // (22 déc.) le journal des erreurs, lu ici seulement (jamais par e-mail)
// (7 déc., Administration lot 3) « Tout ce qui se passe » : chargé À LA DEMANDE (son propre morceau, rien au démarrage).
const AdminActivite = lazySur(() => import('./AdminActivite.jsx'));
// (23 déc.) « Extension chez les clients » : interrupteurs, version par étapes, retour, pannes (src/admin/BlocExtension.jsx), à la demande.
const BlocExtension = lazySur(() => import('../admin/BlocExtension.jsx'));
// (1er déc., lot tableau-entreprise) Tout texte par tr() (cinq langues, src/i18n/langues/*/tableauEntreprise.js) ;
// inscrits du jour / de la semaine / du mois, passages en payant et départs (refaits depuis Stripe),
// taux de conversion essai → payant, revenu récurrent calculé sur la base quand Stripe ne se lit pas.

const S = {
  muet: { color: 'var(--vrm-muted)', fontSize: 13, lineHeight: 1.45, margin: 0 },
  titre: { fontSize: 17, fontWeight: 600, margin: '24px 0 8px', color: 'var(--vrm-ink)' },
  carte: { background: 'var(--vrm-surface)', borderRadius: 14, boxShadow: '0 0 0 .5px var(--vrm-line)', padding: '14px 16px', minWidth: 0 },
  grille: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 10 },
  chiffre: { fontSize: 28, fontWeight: 600, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums', color: 'var(--vrm-ink)', margin: '6px 0 2px', overflowWrap: 'anywhere' },
  lib: { fontSize: 13, color: 'var(--vrm-muted)', margin: 0 },
};
const RAISONS = ['comptes-illisibles', 'signes-illisibles', 'base', 'stripe-muet', 'stripe-absent', 'sondes-absentes', 'concurrence', 'migration-041'];
const NOMS_COMPOSANTS = ['base', 'connexion', 'emails', 'envoi', 'notifications', 'extension'];
const composant = (c) => (NOMS_COMPOSANTS.includes(c) ? tr('tp.composant.' + c) : c);
const nombre = (n) => new Intl.NumberFormat(localeCourante()).format(n);
const euros = (c) => new Intl.NumberFormat(localeCourante(), { style: 'currency', currency: 'EUR', maximumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100);
const pourcent = (x) => new Intl.NumberFormat(localeCourante(), { maximumFractionDigits: 1 }).format(x) + '\u00a0%';
const jourCourt = (j) => { try { return new Date(j + 'T12:00:00Z').toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }).replace('.', ''); } catch (_) { return j; } };
const jourLong = (j) => { try { return new Date(j + 'T12:00:00Z').toLocaleDateString(localeCourante(), { weekday: 'long', day: 'numeric', month: 'long' }); } catch (_) { return j; } };
const dateHeure = (iso) => { try { return new Date(iso).toLocaleString(localeCourante(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
const pasSu = (raisons, cle) => { const r = (raisons || {})[cle]; return tr('tp.pasSu', { raison: tr(RAISONS.includes(r) ? 'tp.raison.' + r : 'tp.raison.pasLu') }); };

function Tuile({ cle, lib, valeur, sous, alerte = false }) {
  const inconnu = valeur == null;
  return (
    <div style={S.carte} data-pilotage-tuile={cle} data-valeur={inconnu ? '' : String(valeur)}>
      <p style={S.lib}>{lib}</p>
      <p style={{ ...S.chiffre, color: inconnu ? 'var(--vrm-muted)' : 'var(--vrm-ink)' }}>{inconnu ? '—' : valeur}</p>
      {sous ? <p style={{ ...S.muet, color: alerte ? 'var(--vrm-warn)' : 'var(--vrm-muted)' }}>{alerte ? <span aria-hidden="true">● </span> : null}{sous}</p> : null}
    </div>
  );
}

// Une courbe, une série. `points` : [{ jour, n }] ; `format(n)` pour la valeur.
export function Courbe({ cle, titre, points, format = nombre, vide }) {
  useLangue();
  const n = Array.isArray(points) ? points.length : 0;
  const [i, setI] = React.useState(null);
  const ref = React.useRef(null);
  const W = 300, H = 96, PAD = 4;
  if (n < 2) {
    return (
      <div style={S.carte} data-pilotage-courbe={cle} data-points={n}>
        <p style={{ ...S.lib, color: 'var(--vrm-ink)', fontWeight: 600 }}>{titre}</p>
        <p style={{ ...S.muet, marginTop: 6 }}>{vide}</p>
      </div>
    );
  }
  const vals = points.map((p) => p.n);
  const max = Math.max(1, ...vals);
  const x = (k) => PAD + (k * (W - 2 * PAD)) / (n - 1);
  const y = (v) => H - PAD - (v / max) * (H - 2 * PAD);
  const trace = points.map((p, k) => `${k ? 'L' : 'M'}${x(k).toFixed(1)},${y(p.n).toFixed(1)}`).join(' ');
  const choisi = i == null ? n - 1 : i;
  const p = points[choisi];
  const sous = (e) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const k = Math.round(((e.clientX - r.left) / Math.max(1, r.width)) * (n - 1));
    setI(Math.max(0, Math.min(n - 1, k)));
  };
  const clavier = (e) => {
    const k = e.key === 'ArrowLeft' ? choisi - 1 : e.key === 'ArrowRight' ? choisi + 1 : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
    if (k == null) return;
    e.preventDefault(); setI(Math.max(0, Math.min(n - 1, k)));
  };
  return (
    <div style={S.carte} data-pilotage-courbe={cle} data-points={n} data-choisi={choisi}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}>
        <p style={{ ...S.lib, color: 'var(--vrm-ink)', fontWeight: 600 }}>{titre}</p>
        <p style={{ ...S.muet, fontVariantNumeric: 'tabular-nums' }} aria-live="polite" data-pilotage-courbe-valeur={p.n}>
          <b style={{ color: 'var(--vrm-ink)', fontWeight: 600 }}>{format(p.n)}</b> · {jourCourt(p.jour)}
        </p>
      </div>
      <div ref={ref} role="img" tabIndex={0} aria-label={tr('tp.courbe.aria', { titre, v: format(points[n - 1].n), jour: jourLong(points[n - 1].jour) })}
        onPointerMove={sous} onPointerDown={sous} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setI(null); }} onKeyDown={clavier}
        style={{ position: 'relative', marginTop: 8, touchAction: 'pan-y', outlineOffset: 2, cursor: 'crosshair' }}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H} style={{ display: 'block', overflow: 'visible' }} aria-hidden="true">
          {[0, 0.5, 1].map((f) => <line key={f} x1={0} x2={W} y1={y(max * f)} y2={y(max * f)} stroke="var(--vrm-line)" strokeWidth={1} vectorEffect="non-scaling-stroke"/>)}
          <path d={trace} fill="none" stroke="var(--vrm-accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
          <line x1={x(choisi)} x2={x(choisi)} y1={0} y2={H} stroke="var(--vrm-muted)" strokeWidth={1} strokeDasharray="2 3" vectorEffect="non-scaling-stroke"/>
        </svg>
        {/* Le point du jour choisi : un cercle HTML (un cercle SVG s'étirerait avec le graphique). */}
        <span aria-hidden="true" style={{ position: 'absolute', left: `${(x(choisi) / W) * 100}%`, top: y(p.n) - 5, width: 10, height: 10, marginLeft: -5, borderRadius: '50%', background: 'var(--vrm-accent)', boxShadow: '0 0 0 2px var(--vrm-surface)' }}/>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', ...S.muet, fontSize: 12, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
        <span>{jourCourt(points[0].jour)}</span><span>{tr('tp.max', { v: format(max) })}</span><span>{jourCourt(points[n - 1].jour)}</span>
      </div>
      <details style={{ marginTop: 6 }}>
        <summary style={{ ...S.muet, cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center' }}>{tr('tp.voirChiffres')}</summary>
        <div style={{ maxHeight: 220, overflowY: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
            <thead><tr><th style={{ textAlign: 'left', fontWeight: 600, color: 'var(--vrm-muted)', padding: '4px 0' }}>{tr('tp.jour')}</th><th style={{ textAlign: 'right', fontWeight: 600, color: 'var(--vrm-muted)', padding: '4px 0' }}>{titre}</th></tr></thead>
            <tbody>{points.slice().reverse().map((q) => <tr key={q.jour}><td style={{ padding: '3px 0', color: 'var(--vrm-ink)' }}>{jourCourt(q.jour)}</td><td style={{ padding: '3px 0', textAlign: 'right', color: 'var(--vrm-ink)' }}>{format(q.n)}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

const mo = (o) => `${(o / 1048576).toLocaleString(localeCourante(), { maximumFractionDigits: o < 10485760 ? 1 : 0 })} Mo`;

export function TableauProprietaire({ entetes, fetcher = (typeof fetch === 'function' ? fetch : null), PanneEl = null, sansTete = false, ouvrirReglage = null }) {
  useLangue();
  const [d, setD] = React.useState(undefined);
  const [raison, setRaison] = React.useState('');
  const lire = React.useCallback(async () => {
    setD(undefined);
    try {
      const r = await fetcher('/api/compte?mode=pilotage', { headers: entetes ? entetes() : {}, cache: 'no-store' });
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.ok === true) { setD(j); return; }
      setRaison(tr(r.status === 403 ? 'tp.panne.proprio' : 'tp.panne.serveur'));
    } catch (_) { setRaison(tr('tp.panne.reseau')); }
    setD(null);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { lire(); }, [lire]);

  // (22 déc., admin-visible) `sansTete` : dans l'écran Administration, le grand titre le dit déjà (rien deux fois, §7) ;
  // le bloc « Vinted » et les liens restent.
  // (22 déc.) La tête porte aussi les liens vers Pilotage / Technique et le bloc « Vinted » : montés dès la lecture (le même
  // fragment dans les trois états ⇒ le bloc garde sa lecture quand le tableau arrive).
  const tete = (
    <>
      {sansTete ? null : (
        <header style={{ marginBottom: 4 }}>
          <h2 style={{ fontSize: 20, fontWeight: 700, margin: '4px 0', color: 'var(--vrm-ink)' }}>{tr('tp.titre')}</h2>
          <p style={S.muet}>{tr('tp.sous')}</p>
        </header>
      )}
      {/* (24 déc., props 49-50) « Erreurs du jour » EN TÊTE : les erreurs des clients par cause et les e-mails du jour / 300. */}
      <BlocErreursDuJour entetes={entetes} fetcher={fetcher}/>
      {/* (22 déc.) « Vinted a changé ? » EN TÊTE : « Tout est normal » ou les changements en cours (api/_lib/admin-vinted.js). */}
      <BlocVinted entetes={entetes} fetcher={fetcher}/>
      {/* (22 déc., lot emails-ia) « E-mails à mieux lire » : ce que les règles n'ont pas su lire, le plus fréquent d'abord. */}
      <BlocEmailsIa entetes={entetes} fetcher={fetcher}/>
      {/* (22 déc., lot ia-banc-prod) « Tester l’IA » : verdict PRÊT / PAS PRÊT par modèle ; l’IA en ligne s’ouvre aux clients après un PRÊT. */}
      <BlocBancIa entetes={entetes} fetcher={fetcher}/>
      <React.Suspense fallback={null}><BlocExtension entetes={entetes} fetcher={fetcher}/></React.Suspense>
      {/* (22 déc.) Pilotage et Technique et statistiques, joignables d'ici (deux rubriques voisines de Paramètres). */}
      {ouvrirReglage ? (
        <nav aria-label={tr('vig.aller')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }} data-adm-aller="">
          {[['pilotage-usage', 'reglages.pilotageUsage.lib'], ['admin-technique', 'reglages.technique.lib']].map(([id, cle]) => (
            <button key={id} type="button" className="sb-touche" data-adm-aller-vers={id} onClick={() => ouvrirReglage(id)} style={{ minHeight: 44 }}>{tr(cle)}</button>
          ))}
        </nav>
      ) : null}
    </>
  );
  if (d === undefined) return <div data-pilotage="lecture">{tete}<p style={{ ...S.muet, marginTop: 12 }}>{tr('tp.lecture')}</p></div>;
  if (d === null) return <div data-pilotage="pas-su">{tete}{PanneEl ? <PanneEl quoi={tr('tp.titre')} raison={raison} onReessayer={lire}/> : <p style={S.muet}>{tr('tp.pasSuInstant')} {raison} <button type="button" className="vrm-lien-action" onClick={lire}>{tr('tp.reessayer')}</button></p>}</div>;

  const R = d.raisons || {};
  const ins = d.inscrits, act = d.actifs, ab = d.abonnes, es = d.essais, rev = d.revenus || {}, des = d.desabonnements, inc = d.incidents, pl = d.plantages, sat = d.satisfaction, h = d.historique, mv = d.mouvements;
  const revLue = rev.etat === 'ok' || rev.etat === 'base';
  const revValeur = revLue ? euros(rev.mensuelCentimes) : null;   // « au moins » est dit dessous (le chiffre reste net)
  const revSous = rev.etat === 'stripe-absent' ? tr('tp.rev.stripeAbsent')
    : rev.etat === 'pas-su' ? pasSu(R, 'revenus')
    : rev.etat === 'base' ? [tr('tp.rev.auMoins'), tr('tp.rev.base.' + (rev.pourquoi === 'stripe-muet' ? 'muet' : 'absent')), tr('tp.rev.abonnements', { n: rev.abonnements }), rev.sansPlan ? tr('tp.rev.sansPlan', { n: rev.sansPlan }) : '', rev.modeTest ? tr('tp.rev.testEcartes', { n: rev.modeTest }) : ''].filter(Boolean).join(' · ')
    : [tr('tp.rev.abonnements', { n: rev.abonnements }), rev.modeTest ? tr('tp.rev.modeTest') : '', rev.avecRemise ? tr('tp.rev.remise', { n: rev.avecRemise }) : '', rev.ecartes ? tr('tp.rev.ecartes', { n: rev.ecartes }) : ''].filter(Boolean).join(' · ');
  const depuis = h && h.depuis ? tr('tp.depuis', { jour: jourLong(h.depuis) }) : tr('tp.depuisAujourdhui');
  const mvSous = (bloc) => (mv ? tr('tp.surSept', { n: mv[bloc].j7 }) : pasSu(R, 'mouvements'));

  return (
    <div data-pilotage="lu" data-pilotage-at={d.at}>
      {tete}
      <p style={{ ...S.muet, marginTop: 2 }}>{tr('tp.luLe', { quand: dateHeure(d.at) })} · <button type="button" data-pilotage-relire="" onClick={lire} style={{ minHeight: 44, padding: '0 4px', background: 'none', border: 0, color: 'var(--vrm-accent)', fontSize: 13, cursor: 'pointer' }}>{tr('tp.relire')}</button></p>

      {/* (5 déc., Administration lot 1) la liste des comptes et la santé : sa propre lecture, la même porte serveur. */}
      <AdminComptes entetes={entetes} fetcher={fetcher}/>
      <React.Suspense fallback={<p style={{ ...S.muet, marginTop: 24 }} data-adm3-etat="chargement">{tr('tp.lecture')}</p>}>
        <AdminActivite entetes={entetes} fetcher={fetcher}/>
      </React.Suspense>

      <h3 style={S.titre}>{tr('tp.g.vendeurs')}</h3>
      <div style={S.grille}>
        <Tuile cle="inscrits" lib={tr('tp.inscrits')} valeur={ins ? nombre(ins.total) : null} sous={ins ? null : pasSu(R, 'inscrits')}/>
        <Tuile cle="inscrits-jour" lib={tr('tp.inscritsJour')} valeur={ins && ins.aujourdhui != null ? nombre(ins.aujourdhui) : null} sous={ins ? null : pasSu(R, 'inscrits')}/>
        <Tuile cle="inscrits-7" lib={tr('tp.inscrits7')} valeur={ins && ins.j7 != null ? nombre(ins.j7) : null} sous={ins ? null : pasSu(R, 'inscrits')}/>
        <Tuile cle="inscrits-30" lib={tr('tp.inscrits30')} valeur={ins ? nombre(ins.nouveaux30) : null} sous={ins ? null : pasSu(R, 'inscrits')}/>
        <Tuile cle="actifs7" lib={tr('tp.actifs7')} valeur={act ? nombre(act.j7) : null} sous={act ? (ins ? tr('tp.surInscrits', { n: nombre(ins.total) }) : null) : pasSu(R, 'actifs')}/>
        <Tuile cle="actifs30" lib={tr('tp.actifs30')} valeur={act ? nombre(act.j30) : null} sous={act ? tr('tp.actifsQuoi') : pasSu(R, 'actifs')}/>
      </div>

      <h3 style={S.titre}>{tr('tp.g.abonnements')}</h3>
      <div style={S.grille}>
        <Tuile cle="revenus" lib={tr('tp.revenus')} valeur={revValeur} sous={revSous}/>
        <Tuile cle="essais" lib={tr('tp.essais')} valeur={es ? nombre(es.enCours) : null} sous={es ? null : pasSu(R, 'essais')}/>
        <Tuile cle="passages" lib={tr('tp.passages')} valeur={mv ? nombre(mv.passages.j30) : null} sous={mvSous('passages')}/>
        <Tuile cle="departs" lib={tr('tp.departs')} valeur={mv ? nombre(mv.departs.j30) : null} sous={mvSous('departs')}/>
        <Tuile cle="conversion" lib={tr('tp.conversion')} valeur={es && es.taux != null ? pourcent(es.taux) : null}
          sous={!es ? pasSu(R, 'essais') : es.finis ? tr('tp.conversionSur', { n: es.finis, c: nombre(es.convertis) }) : tr('tp.conversionAucun')}/>
        <Tuile cle="abonnes" lib={tr('tp.abonnes')} valeur={ab ? nombre(ab.total) : null} alerte={!!(ab && ab.impayes)}
          sous={ab ? [ab.impayes ? tr('tp.impayes', { n: ab.impayes }) : '', ab.resiliationsProgrammees ? tr('tp.partiront', { n: ab.resiliationsProgrammees }) : ''].filter(Boolean).join(' · ') || tr('tp.aucunImpaye') : pasSu(R, 'abonnes')}/>
        <Tuile cle="desabonnements" lib={tr('tp.desabMois')} valeur={des ? nombre(des.n) : null} sous={des ? tr(des.source === 'stripe' ? 'tp.luStripe' : 'tp.luVrm') : pasSu(R, 'desabonnements')}/>
      </div>
      {ab && Array.isArray(ab.parPlan) && ab.parPlan.length ? (
        <ul style={{ listStyle: 'none', padding: 0, margin: '10px 0 0', ...S.carte }} data-pilotage-plans={ab.parPlan.length}>
          {ab.parPlan.map((p, k) => <li key={p.plan} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '6px 0', borderTop: k ? '.5px solid var(--vrm-line)' : 0, fontSize: 15, color: 'var(--vrm-ink)' }}><span style={{ overflowWrap: 'anywhere' }}>{p.plan}</span><b style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{nombre(p.n)}</b></li>)}
        </ul>
      ) : null}

      <h3 style={S.titre}>{tr('tp.g.courbes')}</h3>
      <div style={{ ...S.grille, gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))' }}>
        <Courbe cle="inscrits" titre={tr('tp.inscrits')} points={ins ? ins.courbe : []} vide={pasSu(R, 'inscrits')}/>
        <Courbe cle="passages" titre={tr('tp.courbe.passages')} points={mv ? mv.passages.courbe : []} vide={pasSu(R, 'mouvements')}/>
        <Courbe cle="departs" titre={tr('tp.courbe.departs')} points={mv ? mv.departs.courbe : []} vide={pasSu(R, 'mouvements')}/>
        <Courbe cle="actifs7" titre={tr('tp.actifs7')} points={h ? h.actifs7 : []} vide={h ? depuis : pasSu(R, 'historique')}/>
        <Courbe cle="abonnes" titre={tr('tp.abonnes')} points={h ? h.abonnes : []} vide={h ? depuis : pasSu(R, 'historique')}/>
        {rev.etat === 'ok' || (h && h.mensuelCentimes && h.mensuelCentimes.length) ? <Courbe cle="revenus" titre={tr('tp.revenus')} points={h ? h.mensuelCentimes : []} format={euros} vide={h ? depuis : pasSu(R, 'historique')}/> : null}
      </div>

      <h3 style={S.titre}>{tr('tp.g.fiabilite')}</h3>
      <div style={S.grille}>
        <Tuile cle="incidents" lib={tr('tp.incidents')} valeur={inc ? nombre(inc.ouverts.length) : null} alerte={!!(inc && inc.ouverts.length)}
          sous={!inc ? pasSu(R, 'incidents')
            : inc.ouverts.length ? inc.ouverts.map((o) => tr('tp.incidentDepuis', { quoi: composant(o.composant), quand: dateHeure(o.debut) })).join(' · ')
            : inc.sondesArretees ? tr('tp.sondesArretees')
            : [tr('tp.fermes30', { n: inc.fermes30 }), inc.dernier ? tr('tp.dernier', { quoi: composant(inc.dernier.composant), min: inc.dernier.dureeMin || '?' }) : ''].filter(Boolean).join(' · ')}/>
        <Tuile cle="plantages" lib={tr('tp.plantages')} valeur={pl ? nombre(pl.n) : null} alerte={!!(pl && pl.tombes)}
          sous={pl ? (pl.n ? [tr('tp.sortes', { n: pl.types }), pl.tombes ? tr('tp.tombes', { n: pl.tombes }) : '', tr('tp.detailSecurite')].filter(Boolean).join(' · ') : tr('tp.aucunPlantage')) : pasSu(R, 'plantages')}/>
      </div>
      <ErreursRecentes entetes={entetes} fetcher={fetcher}/>

      <h3 style={S.titre}>{tr('tp.g.usage')}</h3>
      {!d.usage ? <p style={S.muet} data-pilotage-usage="pas-su">— {pasSu(R, 'usage')}</p> : (
        <div style={S.carte} data-pilotage-usage={d.usage.lignes.length} data-usage-vendeurs={d.usage.vendeurs == null ? '' : d.usage.vendeurs}>
          <p style={S.lib}>{tr('tp.usage.tete', { n: d.usage.vendeurs == null ? '—' : nombre(d.usage.vendeurs), total: d.usage.octetsTotal == null ? '—' : mo(d.usage.octetsTotal) })}</p>
          {d.usage.lignes.length ? (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15, fontVariantNumeric: 'tabular-nums', marginTop: 6 }}>
              <thead><tr>{['tp.usage.vendeur', 'tp.usage.lignes', 'tp.usage.stocke', 'tp.usage.part'].map((t, k) => <th key={t} style={{ textAlign: k ? 'right' : 'left', fontWeight: 600, color: 'var(--vrm-muted)', padding: '4px 0' }}>{tr(t)}</th>)}</tr></thead>
              <tbody>{d.usage.lignes.map((u) => (
                <tr key={u.vendeur} data-usage-ligne={u.vendeur} data-usage-octets={u.octets == null ? '' : u.octets} style={{ borderTop: '.5px solid var(--vrm-line)' }}>
                  <td style={{ padding: '6px 0', color: 'var(--vrm-ink)' }}>{u.vendeur}</td>
                  <td style={{ padding: '6px 0', textAlign: 'right', color: 'var(--vrm-ink)' }}>{u.lignes == null ? '—' : nombre(u.lignes)}</td>
                  <td style={{ padding: '6px 0', textAlign: 'right', color: 'var(--vrm-ink)' }}>{u.octets == null ? '—' : mo(u.octets)}</td>
                  <td style={{ padding: '6px 0', textAlign: 'right', color: 'var(--vrm-muted)' }}>{u.octets == null || !d.usage.octetsTotal ? '—' : `${Math.round((u.octets / d.usage.octetsTotal) * 100)} %`}</td>
                </tr>))}</tbody>
            </table>
          ) : <p style={S.muet}>{tr('tp.usage.aucun')}</p>}
        </div>
      )}

      <h3 style={S.titre}>{tr('tp.g.satisfaction')}</h3>
      {!sat ? <p style={S.muet} data-pilotage-satisfaction="pas-su">— {pasSu(R, 'satisfaction')}</p> : (
        <div style={S.carte} data-pilotage-satisfaction={sat.n} data-moyenne={sat.moyenne == null ? '' : sat.moyenne}>
          <p style={S.lib}>{tr('tp.sat.question')}</p>
          <p style={S.chiffre}>{sat.moyenne == null ? '—' : `${new Intl.NumberFormat(localeCourante()).format(sat.moyenne)} / 5`}</p>
          <p style={S.muet}>{sat.n ? tr('tp.sat.reponses', { n: sat.n }) : tr('tp.sat.aucune')}</p>
          {sat.n ? (
            <div style={{ marginTop: 10 }} data-pilotage-repartition={sat.repartition.join(',')}>
              {[5, 4, 3, 2, 1].map((note) => {
                const k = sat.repartition[note - 1] || 0;
                const max = Math.max(1, ...sat.repartition);
                return (
                  <div key={note} style={{ display: 'grid', gridTemplateColumns: '16px 1fr 32px', alignItems: 'center', gap: 8, fontSize: 13, fontVariantNumeric: 'tabular-nums', color: 'var(--vrm-muted)', margin: '3px 0' }}>
                    <span>{note}</span>
                    <span style={{ height: 8, borderRadius: 4, background: 'var(--vrm-line)', overflow: 'hidden' }}><span style={{ display: 'block', height: '100%', width: `${(k / max) * 100}%`, background: 'var(--vrm-accent)', borderRadius: 4 }}/></span>
                    <span style={{ textAlign: 'right', color: 'var(--vrm-ink)' }}>{k}</span>
                  </div>
                );
              })}
            </div>
          ) : null}
          {sat.commentaires && sat.commentaires.length ? (
            <ul style={{ listStyle: 'none', padding: 0, margin: '12px 0 0' }} data-pilotage-commentaires={sat.commentaires.length}>
              {sat.commentaires.map((c, k) => (
                <li key={k} style={{ padding: '8px 0', borderTop: '.5px solid var(--vrm-line)' }}>
                  <p style={{ margin: 0, fontSize: 15, lineHeight: 1.45, color: 'var(--vrm-ink)', overflowWrap: 'anywhere' }}>« {c.mot} »</p>
                  <p style={{ ...S.muet, marginTop: 2 }}>{c.note} / 5{c.jour ? ` · ${jourCourt(c.jour)}` : ''}</p>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </div>
  );
}
export default TableauProprietaire;
