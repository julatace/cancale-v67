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
import { Segmente } from '../natif/index.js';
import { Mur, Cadre, Chiffres, Serie, BarresH, Table } from '../admin/cadres.jsx';   // (26 déc.) des cadres, des chiffres, des graphiques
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

// Une case de chiffres (src/admin/cadres.jsx) : la valeur, sa précision courte ; « — » et sa raison quand ce n'est pas lu.
const tuile = (cle, libelle, valeur, sous, plus = null) => ({ cle, libelle, valeur: valeur == null ? null : valeur, sous: sous || '', attrs: { 'data-pilotage-tuile': cle, 'data-valeur': valeur == null ? '' : String(valeur), title: sous || undefined }, ...(plus || {}) });
const jourAxe = (x) => jourCourt(x.cle);
// Une courbe dans son cadre : des points { jour, n } ; moins de deux points ⇒ la raison, jamais une ligne inventée.
export function CadreCourbe({ cle, titre, points, valeur, couv = '', format = nombre, vide, forme = 'aire', taille = 1, aide = null }) {
  const L = Array.isArray(points) ? points : [];
  return (
    <Cadre titre={titre} valeur={valeur} couv={couv} taille={taille} aide={aide} attrs={{ 'data-pilotage-courbe': cle, 'data-points': L.length }}>
      {L.length > 1 ? <Serie forme={forme} serie={L.map((p) => ({ cle: p.jour, n: p.n }))} titre={titre} etiquette={jourAxe} format={format}/> : <p className="ad-vide">{vide}</p>}
    </Cadre>
  );
}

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
  const [vue, poserVue] = React.useState('essentiel');   // (26 déc.) l'essentiel d'abord, le détail à un toucher ; tout reste monté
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
  // « Aujourd'hui » : les erreurs, Vinted, les e-mails, l'IA, l'extension — montés dès la lecture, à la même place dans les trois états.
  const blocs = (
    <div hidden={vue !== 'jour'} data-pilotage-vue="jour"><Mur>
      {/* (24 déc., props 49-50) « Erreurs du jour » EN TÊTE : les erreurs des clients par cause et les e-mails du jour / 300. */}
      <BlocErreursDuJour entetes={entetes} fetcher={fetcher}/>
      {/* (22 déc.) « Vinted a changé ? » EN TÊTE : « Tout est normal » ou les changements en cours (api/_lib/admin-vinted.js). */}
      <BlocVinted entetes={entetes} fetcher={fetcher}/>
      {/* (22 déc., lot emails-ia) « E-mails à mieux lire » : ce que les règles n'ont pas su lire, le plus fréquent d'abord. */}
      <BlocEmailsIa entetes={entetes} fetcher={fetcher}/>
      {/* (22 déc., lot ia-banc-prod) « Tester l’IA » : verdict PRÊT / PAS PRÊT par modèle ; l’IA en ligne s’ouvre aux clients après un PRÊT. */}
      <BlocBancIa entetes={entetes} fetcher={fetcher}/>
      <React.Suspense fallback={null}><BlocExtension entetes={entetes} fetcher={fetcher}/></React.Suspense>
    </Mur></div>
  );
  const onglets = (
    <Segmente forme="pilules" libelle={tr('tp.titre')} valeur={vue} onChange={poserVue}
      options={['essentiel', 'jour', 'comptes', 'activite', 'avis'].map((k) => ({ cle: k, libelle: tr('ad.p.' + k), attrs: { 'data-pilotage-onglet': k } }))}/>
  );
  if (d === undefined) return <div className="ad-pilotage" data-pilotage="lecture">{tete}{onglets}{blocs}{vue === 'jour' ? null : <p style={{ ...S.muet, marginTop: 12 }}>{tr('tp.lecture')}</p>}</div>;
  if (d === null) return <div className="ad-pilotage" data-pilotage="pas-su">{tete}{onglets}{blocs}{PanneEl ? <PanneEl quoi={tr('tp.titre')} raison={raison} onReessayer={lire}/> : <p style={S.muet}>{tr('tp.pasSuInstant')} {raison} <button type="button" className="vrm-lien-action" onClick={lire}>{tr('tp.reessayer')}</button></p>}</div>;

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

  const quand = tr('tp.luLe', { quand: dateHeure(d.at) });
  const plans = ab && Array.isArray(ab.parPlan) ? [...ab.parPlan].sort((x, y) => y.n - x.n) : null;
  const nomPlan = (k) => (['extension', 'pro', 'illimite', 'gratuit'].includes(k) ? tr('offres.nom.' + k) : k === 'solo' ? tr('adst.vue.offre.solo') : k);
  const incidents = !inc ? pasSu(R, 'incidents')
    : inc.ouverts.length ? inc.ouverts.map((o) => tr('tp.incidentDepuis', { quoi: composant(o.composant), quand: dateHeure(o.debut) })).join(' · ')
    : inc.sondesArretees ? tr('tp.sondesArretees')
    : [tr('tp.fermes30', { n: inc.fermes30 }), inc.dernier ? tr('tp.dernier', { quoi: composant(inc.dernier.composant), min: inc.dernier.dureeMin || '?' }) : ''].filter(Boolean).join(' · ');
  const plantages = pl ? (pl.n ? [tr('tp.sortes', { n: pl.types }), pl.tombes ? tr('tp.tombes', { n: pl.tombes }) : '', tr('tp.detailSecurite')].filter(Boolean).join(' · ') : tr('tp.aucunPlantage')) : pasSu(R, 'plantages');

  return (
    <div className="ad-pilotage" data-pilotage="lu" data-pilotage-at={d.at}>
      {tete}
      <div className="ad-barre">{onglets}<button type="button" className="ad-bouton" data-pilotage-relire="" title={quand} onClick={lire}>{tr('tp.relire')}</button></div>
      {blocs}

      <div hidden={vue !== 'essentiel'} data-pilotage-vue="essentiel">
        <Mur>
          <Chiffres cases={[
            tuile('revenus', tr('adst.a.mensuel'), revValeur, rev.etat === 'base' ? tr('tp.rev.auMoins') : revLue ? '' : revSous, { fort: true, attrs: { 'data-pilotage-tuile': 'revenus', 'data-valeur': revValeur == null ? '' : String(revValeur), title: revSous } }),
            tuile('abonnes', tr('tp.abonnes'), ab ? nombre(ab.total) : null, ab ? (ab.impayes ? tr('tp.impayes', { n: ab.impayes }) : '') : pasSu(R, 'abonnes')),
            tuile('essais', tr('tp.essais'), es ? nombre(es.enCours) : null, es ? '' : pasSu(R, 'essais')),
            tuile('inscrits-30', tr('tp.inscrits30'), ins ? nombre(ins.nouveaux30) : null, ins ? '' : pasSu(R, 'inscrits')),
            tuile('actifs7', tr('tp.actifs7'), act ? nombre(act.j7) : null, act ? (ins ? tr('tp.surInscrits', { n: nombre(ins.total) }) : '') : pasSu(R, 'actifs')),
            tuile('actifs30', tr('tp.actifs30'), act ? nombre(act.j30) : null, act ? '' : pasSu(R, 'actifs')),
          ]}/>
          <CadreCourbe cle="inscrits" taille={2} titre={tr('tp.inscrits')} valeur={ins ? nombre(ins.total) : null} couv={ins && ins.j7 != null ? tr('ad.p.plus7', { n: nombre(ins.j7) }) : ''} points={ins ? ins.courbe : []} vide={pasSu(R, 'inscrits')}/>
          <Cadre titre={tr('ad.p.offres')} taille="petit" attrs={{ 'data-pilotage-plans': plans ? plans.length : '' }}>
            {plans ? <BarresH lignes={plans.map((p) => ({ cle: p.plan, libelle: nomPlan(p.plan), n: p.n }))}/> : <p className="ad-vide">{pasSu(R, 'abonnes')}</p>}
          </Cadre>
          <CadreCourbe cle="passages" forme="colonnes" titre={tr('tp.courbe.passages')} valeur={mv ? nombre(mv.passages.j30) : null} couv={mv ? tr('ad.p.plus7', { n: nombre(mv.passages.j7) }) : ''} points={mv ? mv.passages.courbe : []} vide={pasSu(R, 'mouvements')}/>
          <CadreCourbe cle="departs" forme="colonnes" titre={tr('tp.courbe.departs')} valeur={mv ? nombre(mv.departs.j30) : null} couv={mv ? tr('ad.p.plus7', { n: nombre(mv.departs.j7) }) : ''} points={mv ? mv.departs.courbe : []} vide={pasSu(R, 'mouvements')}/>
          <CadreCourbe cle="actifs7" aide={tr('tp.actifsQuoi')} titre={tr('tp.actifs7')} points={h ? h.actifs7 : []} vide={h ? depuis : pasSu(R, 'historique')}/>
          <CadreCourbe cle="abonnes" titre={tr('tp.abonnes')} points={h ? h.abonnes : []} vide={h ? depuis : pasSu(R, 'historique')}/>
          {rev.etat === 'ok' || (h && h.mensuelCentimes && h.mensuelCentimes.length) ? <CadreCourbe cle="revenus" taille="plein" titre={tr('adst.a.mensuel')} points={h && h.mensuelCentimes ? h.mensuelCentimes.map((x) => ({ jour: x.jour, n: x.n / 100 })) : []} format={(v) => euros(Math.round(v * 100))} vide={h ? depuis : pasSu(R, 'historique')}/> : null}
          <Chiffres cases={[
            tuile('inscrits', tr('tp.inscrits'), ins ? nombre(ins.total) : null, ins ? '' : pasSu(R, 'inscrits')),
            tuile('inscrits-jour', tr('tp.inscritsJour'), ins && ins.aujourdhui != null ? nombre(ins.aujourdhui) : null, ins ? '' : pasSu(R, 'inscrits')),
            tuile('inscrits-7', tr('tp.inscrits7'), ins && ins.j7 != null ? nombre(ins.j7) : null, ins ? '' : pasSu(R, 'inscrits')),
            tuile('conversion', tr('tp.conversion'), es && es.taux != null ? pourcent(es.taux) : null, !es ? pasSu(R, 'essais') : es.finis ? nombre(es.convertis) + ' / ' + nombre(es.finis) : tr('tp.conversionAucun')),
            tuile('passages', tr('tp.passages'), mv ? nombre(mv.passages.j30) : null, mvSous('passages')),
            tuile('departs', tr('tp.departs'), mv ? nombre(mv.departs.j30) : null, mvSous('departs')),
            tuile('desabonnements', tr('tp.desabMois'), des ? nombre(des.n) : null, des ? '' : pasSu(R, 'desabonnements')),
            tuile('partiront', tr('ad.p.partiront'), ab ? nombre(ab.resiliationsProgrammees || 0) : null, ''),
          ]}/>
        </Mur>
      </div>

      <div hidden={vue !== 'jour'}>
        <Mur>
          <Chiffres cases={[
            tuile('incidents', tr('tp.incidents'), inc ? nombre(inc.ouverts.length) : null, incidents, { fort: !!(inc && inc.ouverts.length) }),
            tuile('plantages', tr('tp.plantages'), pl ? nombre(pl.n) : null, plantages, { fort: !!(pl && pl.tombes) }),
          ]}/>
        </Mur>
        <ErreursRecentes entetes={entetes} fetcher={fetcher}/>
      </div>

      {/* (5 déc., Administration lot 1) la liste des comptes et la santé : sa propre lecture, la même porte serveur. */}
      <div hidden={vue !== 'comptes'} data-pilotage-vue="comptes"><AdminComptes entetes={entetes} fetcher={fetcher}/></div>
      <div hidden={vue !== 'activite'} data-pilotage-vue="activite">
        <React.Suspense fallback={<p style={{ ...S.muet, marginTop: 24 }} data-adm3-etat="chargement">{tr('tp.lecture')}</p>}><AdminActivite entetes={entetes} fetcher={fetcher}/></React.Suspense>
      </div>

      <div hidden={vue !== 'avis'} data-pilotage-vue="avis">
        <Mur>
          <Cadre titre={tr('tp.g.satisfaction')} valeur={sat && sat.moyenne != null ? `${new Intl.NumberFormat(localeCourante()).format(sat.moyenne)} / 5` : null} couv={sat ? (sat.n ? tr('tp.sat.reponses', { n: sat.n }) : tr('tp.sat.aucune')) : pasSu(R, 'satisfaction')} aide={tr('tp.sat.question')}
            attrs={{ 'data-pilotage-satisfaction': sat ? sat.n : 'pas-su', 'data-moyenne': sat && sat.moyenne != null ? sat.moyenne : '' }}>
            {sat && sat.n ? <BarresH attrs={{ 'data-pilotage-repartition': sat.repartition.join(',') }} lignes={[5, 4, 3, 2, 1].map((note) => ({ cle: String(note), libelle: note + ' / 5', n: sat.repartition[note - 1] || 0 }))}/> : null}
          </Cadre>
          <Cadre titre={tr('ad.p.mots')}>
            {sat && sat.commentaires && sat.commentaires.length ? (
              <ul className="ad-mots" data-pilotage-commentaires={sat.commentaires.length}>
                {sat.commentaires.map((c, k) => <li key={(c.jour || '') + k}><p>« {c.mot} »</p><small>{c.note} / 5{c.jour ? ` · ${jourCourt(c.jour)}` : ''}</small></li>)}
              </ul>
            ) : <p className="ad-vide">{tr('tp.sat.aucune')}</p>}
          </Cadre>
          <Cadre taille="plein" titre={tr('tp.g.usage')} valeur={d.usage && d.usage.octetsTotal != null ? mo(d.usage.octetsTotal) : null} couv={d.usage ? (d.usage.vendeurs == null ? '' : tr('ad.vendeurs', { n: nombre(d.usage.vendeurs) })) : pasSu(R, 'usage')}
            attrs={{ 'data-pilotage-usage': d.usage ? d.usage.lignes.length : 'pas-su', 'data-usage-vendeurs': d.usage && d.usage.vendeurs != null ? d.usage.vendeurs : '' }}>
            {d.usage && d.usage.lignes.length ? <Table libelle={tr('tp.g.usage')} limite={10} tetes={['tp.usage.vendeur', 'tp.usage.lignes', 'tp.usage.stocke', 'tp.usage.part'].map((t) => tr(t))}
              lignes={d.usage.lignes.map((u) => ({ cle: u.vendeur, titre: u.vendeur, attrs: { 'data-usage-ligne': u.vendeur, 'data-usage-octets': u.octets == null ? '' : u.octets },
                c: [u.vendeur, u.lignes == null ? '—' : nombre(u.lignes), u.octets == null ? '—' : mo(u.octets), u.octets == null || !d.usage.octetsTotal ? '—' : `${Math.round((u.octets / d.usage.octetsTotal) * 100)} %`] }))}/>
              : d.usage ? <p className="ad-vide">{tr('tp.usage.aucun')}</p> : null}
          </Cadre>
        </Mur>
      </div>
    </div>
  );
}
export default TableauProprietaire;
