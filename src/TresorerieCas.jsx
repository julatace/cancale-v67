// ════════════════════════════════════════════════════════════════════════════
//  « TRÉSORERIE ET CAS PARTICULIERS » — Argent → Pour mon comptable (24 déc. 2026, lot tresorerie-cas-24dec)
// ════════════════════════════════════════════════════════════════════════════
// Les sept points validés par Julien le 24 déc. (184, 185, 187, 188, 189, 193, 200), pour un MICRO-ENTREPRENEUR.
// Toutes les règles sont dans src/tresorerieCas.js (pures, exécutées par scripts/audit-tresorerie-cas.cjs) ; ici, les
// mots (`tr()`, cinq langues) et SES gestes. Monté dans Argent (onglet `compta`), donc réservé à 19,99 € et plus par
// `porteCompta` (src/abonnement/comptaOffre.js) : au Gratuit et à 9,99 €, l'écran n'est pas monté du tout.
// Aucune écriture sans SON clic : chaque bouton passe par `ecrire(changer)` (lire-fusionner-réécrire, §5).
// « Pas su » s'écrit « — », avec sa raison ; les trois lignes des 30 jours ne sont JAMAIS additionnées.
import React from 'react';
import { tr, localeCourante, date as dateTr } from './i18n/index.js';
import { fmt, load, toast, askText, askChoix, askConfirm, telechargerFichier, fetchTxnItemIds, chargeAbonnement, useBeneficeCalcul, venduEtat, ventesAilleursDe } from './App.jsx';
import { lireInventaireAnnuel } from './inventaireAnnuel.js';
import { jourParis, moisParis, anneeParis } from './dateParis.js';
import {
  fraisFixesDuMois, affecterFrais, fraisParCompte, ventesSousMini, prevision30, caisseEspeces, nouveauDepot, ajouterDepot, retirerDepot,
  periodeAttestation, attestationCa, pdfAttestation, cfeDe, poserCfe, retirerCfe, stockDepuisInventaire, poserStockFinal, stockSaisi,
  retirerStockFinal, variationStock,
} from './tresorerieCas.js';

const TIRET = '—';
const ymDe = (t) => moisParis(t); // le mois de PARIS (une vente à 0 h 30 le 1er n'est jamais du mois d'avant)
const libelleMois = (ym) => { const [y, m] = String(ym).split('-').map(Number); return new Date(y, m - 1, 15).toLocaleDateString(localeCourante(), { month: 'long', year: 'numeric' }); };
const jourCourt = (iso) => { const t = Date.parse(String(iso) + 'T12:00:00'); return Number.isFinite(t) ? new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }) : String(iso); };
const dateCourte = (t) => new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long' });
// Le « Fait le » de l'attestation : le jour de PARIS, écrit dans la langue de VRM.
const jourLong = (t) => new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });
const m = (v) => (v == null ? TIRET : fmt(v));
const cents = (v) => (v == null ? '' : String(Math.round(Number(v) * 100)));
const nomCompte = (x) => (x.site && x.site !== 'Vinted' ? `${x.site} · ${x.compte}` : String(x.compte || x.cle));
const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
// Les clés écrites en entier (jamais fabriquées) : audit-traduction les lit telles quelles.
const CLE_URSSAF = { statut: 'treso.p30.urssaf.statut', rythme: 'treso.p30.urssaf.rythme', horsMicro: 'treso.p30.urssaf.horsMicro', aucune: 'treso.p30.urssaf.aucune', encours: 'treso.p30.urssaf.encours' };
const CLE_RAISON_ATT = { publieAvant: 'treso.att.raison.publieAvant', aDater: 'treso.att.raison.aDater', nonComptees: 'treso.att.raison.nonComptees', sourcePasSu: 'treso.att.raison.sourcePasSu', illisible: 'treso.att.raison.illisible' };
const CLE_RAISON_STOCK = { finManque: 'treso.st.raison.finManque', debutManque: 'treso.st.raison.debutManque', partiel: 'treso.st.raison.partiel' };
const RAISON_ECRITURE = { 'pas-lu': 'treso.ecr.pasLu', lecture: 'treso.ecr.lecture', ecriture: 'treso.ecr.ecriture', refus: 'treso.ecr.refus' };

function Bloc({ id, titre, children, attrs }) {
  return (
    <section className="vrm-tc-bloc" data-tc-bloc={id} {...(attrs || {})} style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '12px 0', borderTop: '1px solid var(--n-separateur, rgba(127,127,127,.2))' }}>
      <h3 className="vrm-tc-titre" style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>{titre}</h3>
      {children}
    </section>
  );
}
function Rangee({ gauche, droite, sous, attrs }) {
  return (
    <div className="vrm-tc-rangee" {...(attrs || {})} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
      <span style={{ minWidth: 0 }}><span>{gauche}</span>{sous ? <small style={{ display: 'block', opacity: 0.7 }}>{sous}</small> : null}</span>
      <b style={{ whiteSpace: 'nowrap' }}>{droite}</b>
    </div>
  );
}
const Touche = ({ onClick, children, attrs }) => <button type="button" className="sb-touche" onClick={onClick} {...(attrs || {})}>{children}</button>;

export default function TresorerieCas({ compta, ecrire, liveStats, prevision, ventesVinted, sites }) {
  const maintenant = Date.now();
  const annee = Number(anneeParis(maintenant));
  const ymNow = ymDe(maintenant);
  const C = compta && typeof compta === 'object' ? compta : {};
  const geste = (changer, ok) => {
    const r = ecrire(changer);
    if (r && r.ok) { if (ok) toast(ok); } else toast(tr(RAISON_ECRITURE[(r && r.raison) || 'refus'] || 'treso.ecr.refus'));
    return r;
  };

  // La table transaction → annonce (lue, jamais un titre) : 185 et 188.
  const [itemDeTx, setItemDeTx] = React.useState(undefined);
  React.useEffect(() => { let mort = false; fetchTxnItemIds().then((x) => { if (!mort) setItemDeTx(x && typeof x === 'object' ? x : null); }).catch(() => { if (!mort) setItemDeTx(null); }); return () => { mort = true; }; }, []);

  // ── 187 · les 30 prochains jours ──
  const ymFin = ymDe(maintenant + 30 * 864e5);
  const chargeAbo = (a, ym) => chargeAbonnement(a, (x) => x === ym, ym);
  const P30 = prevision30({ aVenir: liveStats ? (liveStats.aVenir === undefined ? undefined : liveStats.aVenir) : undefined, prevision, fraisMois: fraisFixesDuMois(C, ymFin, chargeAbo), maintenant });
  const Lv = P30.lignes.venir, Lu = P30.lignes.urssaf, Lf = P30.lignes.frais;
  const sousVenir = Lv.etat === 'lu' || Lv.etat === 'passu'
    ? [Lv.n ? tr('treso.p30.ventes', { n: Lv.n }) : '', Lv.sansDate && Lv.sansDate.n ? tr('treso.p30.sansDate', { n: Lv.sansDate.n }) : '', Lv.partiel ? tr('treso.p30.partiel') : ''].filter(Boolean).join(' · ')
    : tr('treso.lecture');
  const sousUrssaf = Lu.etat === 'lu' || Lu.etat === 'passu' ? tr('treso.p30.avant', { label: Lu.label, date: dateCourte(Lu.date) })
    : Lu.etat === 'horsFenetre' ? tr('treso.p30.horsFenetre', { date: dateCourte(Lu.date) })
    : tr(CLE_URSSAF[Lu.etat] || 'treso.p30.urssaf.encours');

  // ── 184 · les frais fixes par compte (le mois en cours) ──
  const { B } = useBeneficeCalcul(C, 'mois');
  const fraisMois = fraisFixesDuMois(C, ymNow, chargeAbo);
  const FC = fraisParCompte({ frais: fraisMois, affectation: C.fraisCompte, parCompte: B && Array.isArray(B.parCompte) ? B.parCompte : null });
  const choixComptes = FC ? FC.comptes.filter((x) => !x.sansVente).map((x) => [x.cle, nomCompte(x)]) : [];
  const attribuer = async (f) => {
    const choix = await askChoix({ title: tr('treso.fc.attribuerTitre', { frais: f.libelle || TIRET }), desc: tr('treso.fc.attribuerDesc'), options: [...choixComptes, ['', tr('treso.fc.pasReparti')]], cancel: tr('treso.annuler') });
    if (choix == null) return;
    geste((c) => affecterFrais(c, f.id, choix), tr('treso.fc.fait'));
  };

  // ── 185 · les ventes sous le prix mini (cette année) ──
  const venduLu = liveStats && venduEtat(liveStats) === 'lu' ? (liveStats.venduLignes || null) : null;
  const SM = itemDeTx && venduLu ? ventesSousMini({ ventes: venduLu, itemDeTx, fiches: load('vinted_annonce_numeros', {}) || {}, de: new Date(annee, 0, 1).getTime(), a: new Date(annee + 1, 0, 1).getTime() }) : null;

  // ── 188 · les espèces, jusqu'à la banque ──
  const ventesMain = itemDeTx && Array.isArray(ventesVinted) && sites ? ventesAilleursDe(ventesVinted, sites) : null;
  const CE = ventesMain ? caisseEspeces({ ventes: ventesMain, decisions: load('vrm_cycle_decisions', {}) || {}, depots: C.especesDepots, annee }) : null;
  const deposer = async () => {
    const mt = await askText({ title: tr('treso.ce.depotTitre'), desc: tr('treso.ce.depotMontant'), numeric: true, value: '' });
    if (mt == null) return;
    const dt = await askText({ title: tr('treso.ce.depotTitre'), desc: tr('treso.ce.depotDate'), value: jourParis(maintenant) });
    if (dt == null) return;
    const d = nouveauDepot({ id: rid(), date: String(dt).trim(), montant: mt, maintenant });
    if (!d.ok) { toast(tr(d.raison === 'date' ? 'treso.ce.refus.date' : 'treso.ce.refus.montant')); return; }
    geste((c) => ajouterDepot(c, d.d), tr('treso.ce.depotFait', { m: fmt(d.d.montant) }));
  };
  const retirerD = async (x) => { if (await askConfirm(tr('treso.ce.retirerConfirme', { m: fmt(x.eur), j: jourCourt(x.jour) }))) geste((c) => retirerDepot(c, x.id), tr('treso.ce.retireFait')); };

  // ── 189 · l'attestation de chiffre d'affaires ──
  const [sorteAtt, setSorteAtt] = React.useState('douze');
  const ligneCa = (() => { try { const v = load('vinted_urssaf_mois', null); return v && Array.isArray(v.mois) ? v : null; } catch (_) { return null; } })();
  const perAtt = sorteAtt === 'douze' ? periodeAttestation('douze', maintenant) : periodeAttestation('annee', maintenant, sorteAtt === 'anneeN' ? annee : annee - 1);
  const ATT = attestationCa({ ligne: ligneCa, periode: perAtt });
  const telechargerAtt = async () => {
    if (!ATT) return;
    let s = {}; try { s = load('vinted_invoice_settings', {}) || {}; } catch (_) { s = {}; }
    try {
      const octets = await pdfAttestation(ATT, { t: tr, ident: { nom: s.companyName, siret: s.siret, adresse: s.companyAddress }, montant: (v) => fmt(v), libelleMois, jourLong, maintenant });
      telechargerFichier(new Blob([octets], { type: 'application/pdf' }), `attestation-ca-${ATT.periode.debut}-${ATT.periode.fin}.pdf`, 'application/pdf');
    } catch (_) { toast(tr('treso.att.pdfRate')); }
  };

  // ── 193 · la CFE ──
  const cfe = cfeDe(C, annee);
  const noterCfe = async () => {
    const v = await askText({ title: tr('treso.cfe.titreSaisie', { annee }), desc: tr('treso.cfe.desc'), numeric: true, value: cfe == null ? '' : String(cfe).replace('.', ',') });
    if (v == null) return;
    const r = geste((c) => poserCfe(c, { annee, montant: v, maintenant }), null);
    if (r && r.ok) toast(tr('treso.cfe.fait', { m: fmt(cfeDe(r.v, annee)), annee }));
  };
  const retirerC = async () => { if (await askConfirm(tr('treso.cfe.retirerConfirme', { annee }))) geste((c) => retirerCfe(c, annee), tr('treso.cfe.retireFait')); };

  // ── 200 · la variation du stock ──
  const inv = (() => { try { return lireInventaireAnnuel(''); } catch (_) { return null; } })();
  const retenirInv = (y) => {
    const r = stockDepuisInventaire(inv, y);
    if (!r.ok) { toast(tr(r.raison === 'pasCeJour' ? 'treso.st.refus.pasCeJour' : 'treso.st.refus.pasPublie', { annee: y })); return; }
    geste((c) => poserStockFinal(c, y, r.valeur), tr('treso.st.retenu', { annee: y, m: fmt(r.valeur.c / 100) }));
  };
  const taperStock = async (y) => {
    const v = await askText({ title: tr('treso.st.taperTitre', { annee: y }), desc: tr('treso.st.taperDesc'), numeric: true, value: '' });
    if (v == null) return;
    const val = stockSaisi(v);
    if (!val) { toast(tr('treso.st.refus.montant')); return; }
    geste((c) => poserStockFinal(c, y, val), tr('treso.st.retenu', { annee: y, m: fmt(val.c / 100) }));
  };
  const retirerS = async (y) => { if (await askConfirm(tr('treso.st.retirerConfirme', { annee: y }))) geste((c) => retirerStockFinal(c, y), tr('treso.st.retireFait')); };
  const anneesStock = [annee - 2, annee - 1, annee];
  const V = [variationStock(C, annee - 1), variationStock(C, annee)];

  return (
    <div className="vrm-tc" data-tc="" style={{ display: 'flex', flexDirection: 'column' }}>
      {/* 187 */}
      <Bloc id="prevision" titre={tr('treso.p30.titre')} attrs={{ 'data-tc-prevision': '' }}>
        <small style={{ opacity: 0.7 }}>{tr('treso.p30.separees')}</small>
        <Rangee attrs={{ 'data-tc-ligne': 'venir', 'data-tc-etat': Lv.etat, 'data-tc-eur': Lv.etat === 'lu' ? cents(Lv.eur) : '' }}
          gauche={tr('treso.p30.venir')} sous={sousVenir} droite={Lv.etat === 'lu' ? (Lv.partiel ? tr('treso.auMoins', { m: fmt(Lv.eur) }) : fmt(Lv.eur)) : TIRET}/>
        <Rangee attrs={{ 'data-tc-ligne': 'urssaf', 'data-tc-etat': Lu.etat, 'data-tc-eur': Lu.etat === 'lu' ? cents(Lu.eur) : '' }}
          gauche={tr('treso.p30.urssafLigne')} sous={sousUrssaf} droite={Lu.etat === 'lu' ? (Lu.partiel ? tr('treso.auMoins', { m: fmt(Lu.eur) }) : fmt(Lu.eur)) : TIRET}/>
        <Rangee attrs={{ 'data-tc-ligne': 'frais', 'data-tc-etat': Lf.etat, 'data-tc-eur': Lf.etat === 'lu' ? cents(Lf.eur) : '' }}
          gauche={tr('treso.p30.frais')} sous={Lf.etat === 'lu' ? tr('treso.p30.fraisSous', { n: Lf.n, mois: libelleMois(Lf.ym) }) : Lf.etat === 'aucun' ? tr('treso.p30.fraisAucun') : tr('treso.lecture')}
          droite={Lf.etat === 'lu' ? fmt(Lf.eur) : TIRET}/>
      </Bloc>

      {/* 184 */}
      <Bloc id="frais-compte" titre={tr('treso.fc.titre')} attrs={{ 'data-tc-frais-compte': FC ? String(FC.comptes.length) : 'passu' }}>
        {!FC ? <small>{tr('treso.fc.passu')}</small> : <>
          {FC.comptes.map((x) => (
            <Rangee key={x.cle} attrs={{ 'data-tc-compte': x.cle, 'data-tc-net': cents(x.net), 'data-tc-frais': cents(x.fraisEur), 'data-tc-net-apres': cents(x.netApres) }}
              gauche={nomCompte(x)}
              sous={[x.sansVente ? tr('treso.fc.sansVente') : tr('treso.fc.net', { m: m(x.net) }), x.fraisEur > 0 ? tr('treso.fc.frais', { m: fmt(x.fraisEur), n: x.frais.length }) : tr('treso.fc.aucunFrais'), x.n > x.nCout ? tr('treso.fc.couverture', { k: x.nCout, n: x.n }) : ''].filter(Boolean).join(' · ')}
              droite={m(x.netApres)}/>
          ))}
          {fraisMois.length ? (
            <div data-tc-frais-liste="" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <small style={{ opacity: 0.7 }}>{FC.nonReparti.n ? tr('treso.fc.nonReparti', { n: FC.nonReparti.n, m: fmt(FC.nonReparti.eur) }) : tr('treso.fc.toutReparti')}</small>
              {fraisMois.map((f) => {
                const cle = C.fraisCompte && C.fraisCompte[f.id];
                const x = cle && FC.comptes.find((y) => y.cle === cle);
                return <Rangee key={f.id} attrs={{ 'data-tc-frais-id': f.id, 'data-tc-frais-de': cle || '' }} gauche={f.libelle || TIRET} sous={x ? nomCompte(x) : tr('treso.fc.pasReparti')}
                  droite={<span style={{ display: 'inline-flex', gap: 8, alignItems: 'baseline' }}>{fmt(f.eur)}<Touche onClick={() => attribuer(f)} attrs={{ 'data-tc-attribuer': f.id }}>{tr('treso.fc.attribuer')}</Touche></span>}/>;
              })}
            </div>
          ) : <small>{tr('treso.fc.aucunFraisNote')}</small>}
        </>}
      </Bloc>

      {/* 185 */}
      <Bloc id="sous-mini" titre={tr('treso.sm.titre', { annee })} attrs={{ 'data-tc-sous-mini': SM ? String(SM.sous.length) : 'passu', 'data-tc-jugees': SM ? String(SM.jugees) : '' }}>
        {!SM ? <small>{tr('treso.lecture')}</small> : <>
          <Rangee gauche={tr('treso.sm.n', { n: SM.sous.length })} sous={tr('treso.sm.couverture', { k: SM.jugees, n: SM.n })} droite={SM.sous.length ? tr('treso.sm.ecart', { m: fmt(SM.ecartEur) }) : TIRET} attrs={{ 'data-tc-ecart': cents(SM.ecartEur) }}/>
          {SM.sous.slice(0, 10).map((x) => (
            <Rangee key={x.tx} attrs={{ 'data-tc-sous': x.tx }} gauche={(x.numero ? 'N°' + x.numero + ' · ' : '') + (x.titre || TIRET)} sous={tr('treso.sm.ligne', { prix: fmt(x.eur), min: fmt(x.min), j: dateCourte(x.ts) })} droite={'−' + fmt(x.ecart)}/>
          ))}
          {SM.n > SM.jugees ? <small style={{ opacity: 0.7 }}>{tr('treso.sm.pasJugees', { a: SM.sansMini, b: SM.miniNonDate + SM.miniApres, c: SM.nonReliees })}</small> : null}
        </>}
      </Bloc>

      {/* 188 */}
      <Bloc id="caisse" titre={tr('treso.ce.titre')} attrs={{ 'data-tc-caisse': CE ? (CE.aVerifier ? 'a-verifier' : 'lu') : 'passu', 'data-tc-en-caisse': CE ? cents(CE.enCaisse) : '' }}>
        <small style={{ opacity: 0.7 }}>{tr('treso.ce.livre')}</small>
        {!CE ? <small>{tr('treso.lecture')}</small> : <>
          <Rangee gauche={tr('treso.ce.enCaisse')} sous={CE.aVerifier ? tr('treso.ce.aVerifier') : CE.partiel ? tr('treso.ce.sansMode', { n: CE.sansMode }) : tr('treso.ce.calcul', { r: fmt(CE.recu), d: fmt(CE.depose) })}
            droite={CE.enCaisse == null ? TIRET : CE.partiel ? tr('treso.auMoins', { m: fmt(CE.enCaisse) }) : fmt(CE.enCaisse)}/>
          {CE.recettes.map((x) => <Rangee key={'r' + x.id} attrs={{ 'data-tc-recette-especes': x.id }} gauche={jourCourt(x.jour) + (x.num ? ' · N°' + x.num : '')} sous={tr('treso.ce.recette')} droite={'+' + fmt(x.eur)}/>)}
          {CE.depots.map((x) => <Rangee key={'d' + x.id} attrs={{ 'data-tc-depot': x.id }} gauche={jourCourt(x.jour)} sous={tr('treso.ce.depot')} droite={<span style={{ display: 'inline-flex', gap: 8, alignItems: 'baseline' }}>{'−' + fmt(x.eur)}<button type="button" className="sb-lien" onClick={() => retirerD(x)}>{tr('treso.retirer')}</button></span>}/>)}
          <div><Touche onClick={deposer} attrs={{ 'data-tc-deposer': '' }}>{tr('treso.ce.deposer')}</Touche></div>
        </>}
      </Bloc>

      {/* 189 */}
      <Bloc id="attestation" titre={tr('treso.att.titre')} attrs={{ 'data-tc-attestation': ATT ? (ATT.partiel ? 'partiel' : 'lu') : 'passu', 'data-tc-att-total': ATT ? cents(ATT.total) : '' }}>
        <div role="radiogroup" aria-label={tr('treso.att.periode')} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[['douze', tr('treso.att.douze')], ['anneePrec', String(annee - 1)], ['anneeN', tr('treso.att.enCours', { annee })]].map(([k, l]) => (
            <button key={k} type="button" role="radio" aria-checked={sorteAtt === k} className="sb-touche" data-tc-att-sorte={k} onClick={() => setSorteAtt(k)} style={sorteAtt === k ? { fontWeight: 700 } : null}>{l}</button>
          ))}
        </div>
        {!ATT ? <small>{tr('treso.att.passu')}</small> : <>
          <Rangee gauche={tr('treso.att.du', { debut: libelleMois(ATT.periode.debut), fin: libelleMois(ATT.periode.fin) })} sous={tr('treso.att.versement')}
            droite={ATT.partiel ? tr('treso.auMoins', { m: fmt(ATT.total) }) : fmt(ATT.total)}/>
          {ATT.partiel ? <small style={{ opacity: 0.7 }}>{ATT.raisons.map((r) => tr(CLE_RAISON_ATT[r], { n: ATT.aDater })).join(' ')}</small> : null}
          <div><Touche onClick={telechargerAtt} attrs={{ 'data-tc-att-pdf': '' }}>{tr('treso.att.pdf')}</Touche></div>
        </>}
      </Bloc>

      {/* 193 */}
      <Bloc id="cfe" titre={tr('treso.cfe.titre', { annee })} attrs={{ 'data-tc-cfe': cfe == null ? '' : cents(cfe) }}>
        <Rangee gauche={tr('treso.cfe.montant')} sous={tr('treso.cfe.sous')} droite={m(cfe)}/>
        <div style={{ display: 'flex', gap: 8 }}>
          <Touche onClick={noterCfe} attrs={{ 'data-tc-cfe-noter': '' }}>{cfe == null ? tr('treso.cfe.noter') : tr('treso.cfe.modifier')}</Touche>
          {cfe != null ? <button type="button" className="sb-lien" onClick={retirerC}>{tr('treso.retirer')}</button> : null}
        </div>
      </Bloc>

      {/* 200 */}
      <Bloc id="stock" titre={tr('treso.st.titre')} attrs={{ 'data-tc-stock': '' }}>
        {anneesStock.map((y) => {
          const s = C.stocksFinaux && C.stocksFinaux[String(y)];
          const ok = s && Number.isSafeInteger(s.c);
          return (
            <Rangee key={y} attrs={{ 'data-tc-stock-annee': String(y), 'data-tc-stock-c': ok ? String(s.c) : '' }}
              gauche={tr('treso.st.final', { annee: y })}
              sous={ok ? tr(s.de === 'saisi' ? 'treso.st.deSaisi' : 'treso.st.deInventaire') + (s.partiel ? ' · ' + tr('treso.st.partiel') : '') : tr('treso.st.pasRetenu')}
              droite={<span style={{ display: 'inline-flex', gap: 8, alignItems: 'baseline', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                {ok ? (s.partiel ? tr('treso.auMoins', { m: fmt(s.c / 100) }) : fmt(s.c / 100)) : TIRET}
                {y === annee || y === annee - 1 ? <Touche onClick={() => retenirInv(y)} attrs={{ 'data-tc-retenir': String(y) }}>{tr('treso.st.retenir')}</Touche> : null}
                <Touche onClick={() => taperStock(y)} attrs={{ 'data-tc-taper': String(y) }}>{tr('treso.st.taper')}</Touche>
                {ok ? <button type="button" className="sb-lien" onClick={() => retirerS(y)}>{tr('treso.retirer')}</button> : null}
              </span>}/>
          );
        })}
        {V.map((v) => (
          <Rangee key={'v' + v.annee} attrs={{ 'data-tc-variation': String(v.annee), 'data-tc-variation-eur': cents(v.variation) }}
            gauche={tr('treso.st.variation', { annee: v.annee, avant: v.annee - 1 })} sous={v.variation == null ? tr(CLE_RAISON_STOCK[v.raison] || 'treso.st.raison.finManque', { annee: v.annee, avant: v.annee - 1 }) : tr('treso.st.prixAchat')}
            droite={v.variation == null ? TIRET : (v.variation > 0 ? '+' : v.variation < 0 ? '−' : '') + fmt(Math.abs(v.variation))}/>
        ))}
      </Bloc>
    </div>
  );
}
