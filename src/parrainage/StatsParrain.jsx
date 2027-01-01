// ════════════════════════════════════════════════════════════════════════════
//  LES STATISTIQUES DU PARRAIN (22 déc. 2026) — Julien : « le parrain doit aussi avoir des statistiques… des
//  prochains paiements qu'il aura si les personnes payent… une cagnotte qui grossit… suivre l'évolution, si les
//  personnes prennent un abonnement au-dessus ou pas ».
//  L'écran ne CALCULE rien : le serveur (api/_lib/parrainage-stats.js, par `vueGains`) rend les nombres.
//  Trois états : `undefined`/`null` pas su (« — »), valeur lue. Jamais l'identité d'un filleul (« Filleul 2 »,
//  ou le prénom QU'IL a choisi de montrer). Un prochain gain est une ESTIMATION « s'il paie », dite.
//  Pièces : <CodeParrain> · <RepartitionFilleuls> · <PorteMonnaie> · <CourbeCagnotte> · <ProchainsGains>
//           · <EvenementsOffres> · <VirementsRecus>.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, monnaie, date as dateLoc } from '../i18n/index.js';
import { Groupe, Rangee, Bouton, Tuiles, Tuile } from '../natif/index.js';
import { Icon, toast } from '../App.jsx';
import { porteMonnaie } from './porteMonnaie.js';

const eur = (c) => (Number.isFinite(c) ? monnaie(c / 100, 'EUR') : '—');
const jour = (iso) => (iso ? dateLoc(String(iso).slice(0, 10) + 'T12:00:00Z', { day: 'numeric', month: 'short' }) : '');
const moisCourt = (m) => (/^\d{4}-\d{2}$/.test(String(m || '')) ? dateLoc(new Date(m + '-15T12:00:00Z'), { month: 'short', year: 'numeric' }) : '');
const lettreMois = (m) => (/^\d{4}-\d{2}$/.test(String(m || '')) ? dateLoc(new Date(m + '-15T12:00:00Z'), { month: 'short' }) : '');

// Le nom d'une offre, celui des cartes (`offres.nomCourt.*` : Gratuit, Starter, Pro, Elite), et son rythme. Seul l'ancien `solo`, plus vendu, a
// son texte ici. (1er janv. 2027) Avant : « Extension », « Toutes les plateformes » pour Pro, et un filleul Elite dit « Une plateforme ». Un plan
// inconnu ne reçoit jamais le nom d'un autre : « — ».
const OFFRES_NOMMEES = ['gratuit', 'extension', 'pro', 'illimite'];
export const nomPlan = (plan) => (OFFRES_NOMMEES.includes(plan) ? tr('offres.nomCourt.' + plan) : plan === 'solo' ? tr('parrain.offre.solo') : '—');
export const nomOffre = (o) => (o && o.plan ? nomPlan(o.plan) : '');
export const offreEtRythme = (o) => {
  if (!o || !o.plan) return '';
  if (o.plan === 'gratuit') return nomOffre(o);
  return o.intervalle ? `${nomOffre(o)} · ${tr('parrain.rythme.' + (o.intervalle === 'annuel' ? 'annuel' : 'mensuel'))}` : nomOffre(o);
};
export const nomDuFilleul = (x) => (x && x.nom) || tr('parrain.historique.ligne', { n: x && x.rang != null ? x.rang : '—' });

// ── 1. LE CODE : lisible, copié en un toucher ───────────────────────────────
export function CodeParrain({ code }) {
  const [copie, setCopie] = React.useState(false);
  if (!code) return null;
  const copier = async () => {
    try { await navigator.clipboard.writeText(code); setCopie(true); toast(tr('parrain.code.copie')); setTimeout(() => setCopie(false), 1800); }
    catch (_) { toast(tr('parrain.partager.copieImpossible')); }
  };
  return (
    <div className="vrm-pr-code" data-parrainage-code={code}>
      <span className="vrm-pr-code-lib">{tr('parrain.code.lib')}</span>
      <code className="vrm-pr-code-valeur">{code}</code>
      <Bouton variante="texte" icone={<Icon name={copie ? 'check' : 'copy'} size={16}/>} onClick={copier} attrs={{ 'data-copier-code': '', 'aria-label': tr('parrain.code.copier') }}>{copie ? tr('parrain.partager.copie') : tr('parrain.code.copierCourt')}</Bouton>
    </div>
  );
}

// ── 2. TES FILLEULS EN UN COUP D'ŒIL : inscrits · en essai · abonnés · partis ─
export function repartition(filleuls) {
  if (!Array.isArray(filleuls)) return null;
  const r = { inscrits: 0, essai: 0, abonnes: 0, partis: 0 };
  for (const f of filleuls) {
    if (f.etat === 'paie') r.abonnes++;
    else if (f.etat === 'essai') r.essai++;
    else if (f.etat === 'arrete' || f.etat === 'rembourse' || f.etat === 'refuse') r.partis++;
    else r.inscrits++;
  }
  return r;
}
export function RepartitionFilleuls({ filleuls }) {
  const r = repartition(filleuls);
  if (!r || !filleuls.length) return null;
  return (
    <Tuiles titre={tr('parrain.repartition.titre')} attrs={{ 'data-parrainage-repartition': '' }}>
      <Tuile libelle={tr('parrain.repartition.inscrits')} valeur={String(r.inscrits)} detail={tr('parrain.repartition.inscritsDetail')} attrs={{ 'data-repartition': 'inscrits', 'data-n': r.inscrits }}/>
      <Tuile libelle={tr('parrain.repartition.essai')} valeur={String(r.essai)} detail={tr('parrain.repartition.essaiDetail')} attrs={{ 'data-repartition': 'essai', 'data-n': r.essai }}/>
      <Tuile libelle={tr('parrain.repartition.abonnes')} valeur={String(r.abonnes)} detail={tr('parrain.repartition.abonnesDetail')} attrs={{ 'data-repartition': 'abonnes', 'data-n': r.abonnes }}/>
      <Tuile libelle={tr('parrain.repartition.partis')} valeur={String(r.partis)} detail={tr('parrain.repartition.partisDetail')} attrs={{ 'data-repartition': 'partis', 'data-n': r.partis }}/>
    </Tuiles>
  );
}

// ── 3. LE PORTE-MONNAIE (26 déc., Julien : « on voit le porte-monnaie ; retrait tous les 50 € ») ─────────────
// En haut de l'écran, UN cadre : le disponible en grand, la barre vers le seuil, puis en attente · déduit · versé (les mêmes
// nombres que les tuiles de la cagnotte du 22 déc., qu'il remplace : jamais deux fois le même chiffre). Les règles : ./porteMonnaie.js.
export function PorteMonnaie({ gains, regle, children = null }) {
  const k = porteMonnaie(gains, regle);
  const j = regle && Number.isFinite(regle.delaiJours) ? regle.delaiJours : 14;
  const cases = [
    ['attente', tr('parrain.cagnotte.attente'), k.attente, tr('parrain.cagnotte.attenteDetail', { j })],
    ['deduit', tr('parrain.cagnotte.deduit'), k.deduit, tr('parrain.cagnotte.deduitDetail')],
    ['verse', tr('parrain.cagnotte.verse'), k.verse, tr('parrain.cagnotte.verseDetail')],
  ];
  return (
    <section className="vrm-pr-carte vrm-pr-pm" aria-labelledby="vrm-pr-pm-t" data-parrainage-cagnotte="" data-parrainage-portemonnaie={k.dispo === null ? 'pas-su' : k.atteint ? 'atteint' : 'en-cours'}
      data-total-centimes={k.total === null ? '' : k.total} data-pct={k.pct === null ? '' : k.pct}>
      <div className="vrm-pr-pm-haut">
        <div className="vrm-pr-pm-dispo" data-cagnotte="disponible" data-centimes={k.dispo === null ? '' : k.dispo}>
          <h2 className="vrm-pr-titre" id="vrm-pr-pm-t">{tr('rc.pm.titre')}</h2>
          <b className="vrm-pr-pm-valeur">{eur(k.dispo)}</b>
          <span className="vrm-pr-pm-lib">{tr('rc.pm.dispo')}</span>
        </div>
        {children ? <div className="vrm-pr-pm-geste">{children}</div> : null}
      </div>
      <div className="vrm-pr-pm-seuil">
        <div className="vrm-pr-pm-barre" role="progressbar" aria-label={tr('rc.pm.barre')} aria-valuemin={0} aria-valuemax={100} {...(k.pct === null ? { 'aria-valuetext': '—' } : { 'aria-valuenow': k.pct })}><i style={{ width: `${k.pct === null ? 0 : k.pct}%` }}/></div>
        <p><span>{k.seuil === null ? '—' : tr('rc.pm.seuil', { m: monnaie(k.seuil / 100, 'EUR', { maximumFractionDigits: k.seuil % 100 ? 2 : 0, minimumFractionDigits: k.seuil % 100 ? 2 : 0 }) })}</span>
          <span data-pm-reste={k.reste === null ? '' : k.reste}>{k.reste === null ? '—' : k.atteint ? tr('rc.pm.atteint') : tr('rc.pm.reste', { m: eur(k.reste) })}</span></p>
      </div>
      <dl className="vrm-pr-pm-cases">
        {cases.map(([cle, lib, v, detail]) => <div key={cle} data-cagnotte={cle} data-centimes={v === null ? '' : v}><dt>{lib}</dt><dd>{eur(v)}</dd><small>{detail}</small></div>)}
      </dl>
    </section>
  );
}

// ── 4. LA COURBE : le cumul de la cagnotte, mois par mois (UNE série, une ligne de 2 px) ─
// Au toucher (ou ← →) : le mois choisi, son gain et le cumul, lus dessous. Un tableau caché pour le lecteur d'écran.
const L = 320, H = 120, M = { g: 8, d: 8, h: 10, b: 22 };
export function CourbeCagnotte({ courbe }) {
  const pts = Array.isArray(courbe) ? courbe : [];
  const [choisi, setChoisi] = React.useState(-1);
  const ref = React.useRef(null);
  if (pts.length < 1) return null;
  const n = pts.length;
  const i = choisi >= 0 && choisi < n ? choisi : n - 1;
  const max = Math.max(1, ...pts.map((p) => p.cumul));
  const x = (k) => (n === 1 ? L / 2 : M.g + (k * (L - M.g - M.d)) / (n - 1));
  const y = (v) => M.h + (1 - v / max) * (H - M.h - M.b);
  const ligne = pts.map((p, k) => `${k ? 'L' : 'M'}${x(k).toFixed(1)},${y(p.cumul).toFixed(1)}`).join(' ');
  const aire = `${ligne} L${x(n - 1).toFixed(1)},${(H - M.b).toFixed(1)} L${x(0).toFixed(1)},${(H - M.b).toFixed(1)} Z`;
  const sous = (e) => { const el = ref.current; if (!el) return; const r = el.getBoundingClientRect(); const k = Math.round(((e.clientX - r.left) / r.width * L - M.g) / ((L - M.g - M.d) / Math.max(1, n - 1))); setChoisi(Math.max(0, Math.min(n - 1, k))); };
  const p = pts[i];
  const reperes = n <= 6 ? pts.map((_, k) => k) : [0, Math.floor((n - 1) / 2), n - 1];
  return (
    <section className="vrm-pr-carte vrm-pr-courbe" data-parrainage-courbe={n} data-cumul-final={pts[n - 1].cumul}>
      <h2 className="vrm-pr-titre">{tr('parrain.courbe.titre')}</h2>
      <svg ref={ref} className="vrm-pr-courbe-svg" viewBox={`0 0 ${L} ${H}`} role="slider" tabIndex={0} aria-label={tr('parrain.courbe.libelle')}
        aria-valuemin={0} aria-valuemax={n - 1} aria-valuenow={i} aria-valuetext={tr('parrain.courbe.point', { mois: moisCourt(p.mois), cumul: eur(p.cumul), m: eur(p.centimes) })}
        onPointerDown={(e) => { sous(e); try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) { /* rien */ } }}
        onPointerMove={(e) => { if (e.buttons || e.pointerType === 'touch' || e.pointerType === 'mouse') sous(e); }}
        onKeyDown={(e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); setChoisi(Math.max(0, i - 1)); } else if (e.key === 'ArrowRight') { e.preventDefault(); setChoisi(Math.min(n - 1, i + 1)); } }}>
        <line className="vrm-pr-courbe-base" x1={M.g} x2={L - M.d} y1={H - M.b} y2={H - M.b}/>
        {n > 1 ? <path className="vrm-pr-courbe-aire" d={aire}/> : null}
        {n > 1 ? <path className="vrm-pr-courbe-ligne" d={ligne}/> : null}
        <line className="vrm-pr-courbe-repere" x1={x(i)} x2={x(i)} y1={M.h} y2={H - M.b}/>
        <circle className="vrm-pr-courbe-point" cx={x(i)} cy={y(p.cumul)} r="5"/>
        {reperes.map((k) => <text key={pts[k].mois} className="vrm-pr-courbe-mois" x={x(k)} y={H - 6} textAnchor={k === 0 && n > 1 ? 'start' : k === n - 1 && n > 1 ? 'end' : 'middle'}>{lettreMois(pts[k].mois)}</text>)}
      </svg>
      <p className="vrm-pr-courbe-detail" aria-live="polite" data-courbe-mois={p.mois} data-courbe-cumul={p.cumul}>{tr('parrain.courbe.point', { mois: moisCourt(p.mois), cumul: eur(p.cumul), m: eur(p.centimes) })}</p>
      <table className="vrm-pr-sr">
        <caption>{tr('parrain.courbe.libelle')}</caption>
        <thead><tr><th scope="col">{tr('parrain.courbe.colMois')}</th><th scope="col">{tr('parrain.courbe.colGain')}</th><th scope="col">{tr('parrain.courbe.colCumul')}</th></tr></thead>
        <tbody>{pts.map((q) => <tr key={q.mois}><td>{moisCourt(q.mois)}</td><td>{eur(q.centimes)}</td><td>{eur(q.cumul)}</td></tr>)}</tbody>
      </table>
    </section>
  );
}

// ── 5. LES PROCHAINS GAINS : une ESTIMATION par abonné, « au moins » au total ─
export function ProchainsGains({ prochains, filleuls }) {
  if (!prochains || !Array.isArray(prochains.lignes)) return null;
  const nomDe = new Map((filleuls || []).map((f) => [f.rang, f]));
  const lignes = prochains.lignes;
  if (!lignes.length && !prochains.nInconnus) return null;
  return (
    <Groupe titre={tr('parrain.prochains.titre')} pied={tr('parrain.prochains.pied')}
      attrs={{ 'data-parrainage-prochains': lignes.length, 'data-au-moins-centimes': prochains.auMoinsCentimes, 'data-estimation': '' }}>
      <Rangee titre={tr('parrain.prochains.total')} valeur={tr('parrain.prochains.auMoins', { m: eur(prochains.auMoinsCentimes) })} valeurForte attrs={{ 'data-prochains-total': prochains.auMoinsCentimes }}/>
      {lignes.map((l) => {
        const f = nomDe.get(l.rang) || l;
        return (
          <Rangee key={l.rang} titre={nomDuFilleul(f)} sousLignes={2}
            sousTitre={[l.date ? tr('parrain.prochains.le', { date: jour(l.date) }) : '', offreEtRythme({ plan: l.plan, intervalle: l.intervalle }), l.essai ? tr('parrain.prochains.apresEssai') : ''].filter(Boolean).join(' · ')}
            valeur={`~${eur(l.centimes)}`} attrs={{ 'data-prochain-rang': l.rang, 'data-centimes': l.centimes }}/>
        );
      })}
      {prochains.nInconnus ? <Rangee titre={tr('parrain.prochains.inconnus', { n: prochains.nInconnus })} valeur="—" attrs={{ 'data-prochains-inconnus': prochains.nInconnus }}/> : null}
    </Groupe>
  );
}

// ── 7a. L'ÉVOLUTION DES OFFRES : « Filleul 2 est passé à Toutes les plateformes : +2 €/mois pour toi » ─
export function phraseEvenement(e) {
  const vers = offreEtRythme(e.vers);
  const d = Math.abs(Number(e.deltaCentimes) || 0);
  const par = e.vers && e.vers.intervalle === 'annuel' ? tr('parrain.evol.parAn') : tr('parrain.evol.parMois');
  switch (e.sens) {
    case 'debut': return tr('parrain.evol.debut', { offre: vers });
    case 'hausse': return tr('parrain.evol.hausse', { offre: vers, m: eur(d), par });
    case 'baisse': return tr('parrain.evol.baisse', { offre: vers, m: eur(d), par });
    case 'resiliation': return e.vers && e.vers.plan === 'gratuit' ? tr('parrain.evol.gratuit') : tr('parrain.evol.resilie');
    case 'reprise': return tr('parrain.evol.reprise', { offre: vers });
    default: return tr('parrain.evol.change', { offre: vers });
  }
}
export function EvenementsOffres({ evenements, filleuls }) {
  if (!Array.isArray(evenements) || !evenements.length) return null;
  const nomDe = new Map((filleuls || []).map((f) => [f.rang, f]));
  return (
    <Groupe titre={tr('parrain.evol.titre')} attrs={{ 'data-parrainage-evolutions': evenements.length }}>
      {evenements.slice(0, 30).map((e, k) => (
        <Rangee key={`${e.rang}|${e.le}|${k}`} titre={nomDuFilleul(nomDe.get(e.rang) || e)} sousTitre={phraseEvenement(e)} sousLignes={2}
          valeur={jour(e.le)} attrs={{ 'data-evolution': e.sens }}/>
      ))}
    </Groupe>
  );
}

// ── 7b. LES VIREMENTS REÇUS, avec la référence écrite sur le virement ────────
export function VirementsRecus({ versements }) {
  if (!Array.isArray(versements) || !versements.length) return null;
  return (
    <Groupe titre={tr('parrain.virements.titre')} attrs={{ 'data-parrainage-virements': versements.length }}>
      {versements.map((v, k) => (
        <Rangee key={`${v.le}|${v.centimes}|${k}`} icone={<Icon name="euro" size={22}/>} titre={v.le ? jour(v.le) : '—'}
          sousTitre={v.reference ? tr('parrain.virements.ref', { ref: v.reference }) : ''} valeur={eur(v.centimes)} attrs={{ 'data-virement': v.reference || '' }}/>
      ))}
    </Groupe>
  );
}

// ── ADMIN (Julien) : la répartition des filleuls d'un parrain par offre ──────
export function phraseParOffre(o) {
  if (!o) return '';
  return ['essai', 'extension', 'solo', 'pro', 'illimite', 'gratuit'].filter((k) => o[k] > 0).map((k) => `${o[k]} ${k === 'essai' ? tr('parrain.admin.enEssai') : nomPlan(k)}`).join(' · ');
}
