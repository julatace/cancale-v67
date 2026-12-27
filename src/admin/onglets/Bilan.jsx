// ── Onglet « Coûts et recettes » (22 déc., lot admin-stats, demande de Julien du 22 déc.) ───────────────────────────────
// « Combien ça me coûte et combien ça me rapporte tous les mois, avec les différents utilisateurs que j'ai. »
// RECETTES (abonnements par offre, mensuel et annuel − frais Stripe − remboursements − parrainage dû) · COÛTS (base,
// Vercel, IA en ligne, e-mails, SES frais fixes) · PAR UTILISATEUR (anonyme ; « Voir les pseudos » sur son toucher) ·
// RÉSULTAT du mois et sa courbe sur 12 mois. Règles : src/admin/bilanRegles.js ; chaque ligne porte sa source ; un coût
// pas mesuré est « — » (avec la raison), jamais 0 ; un total qui contient un repère est dit « estimé ».
import React from 'react';
import { tr, nombre, date as dateLoc } from '../../i18n/index.js';
import { Mur, Cadre, Chiffres, Lignes, Table } from '../cadres.jsx';
import { normaliserCouts, octetsLisibles } from '../statsRegles.js';
import { recettesDuMois, coutsDuMois, resultatDuMois, parUtilisateur, courbe12, OFFRES_BILAN } from '../bilanRegles.js';
import { PasSu, euros, nb, texteRaison } from './commun.jsx';
import { champ } from './sources.js';

const lisible = (o) => octetsLisibles(o, (x) => nombre(x, { maximumFractionDigits: 1 }));
const signe = (c) => (c == null ? null : (c < 0 ? '−' : '') + euros(Math.abs(c)));
const etatTexte = (l) => (l.centimes == null ? texteRaison(l.raison) : tr('adst.b.etat.' + l.etat));

// Tout ce que l'écran calcule, en un endroit (Statistiques.jsx s'en sert aussi pour ranger le relevé du mois).
export function calculerBilan({ src, couts }) {
  const b = champ(src.s, 'bilan');
  if (b === undefined) return undefined;
  if (!b) return null;
  const frais = normaliserCouts(couts);
  const rec = recettesDuMois({ r: b.offres, remboursements: b.remboursements, parrainage: b.parrainage, raisons: b.raisons || {} });
  const iaMois = b.ia ? ((b.ia.mois || []).find((m) => m.ym === b.mois) || { centimes: 0 }).centimes : null;
  const cou = coutsDuMois({ ia: iaMois, emails: null, frais, raisons: { ...(b.raisons || {}), emails: 'pas-mesure' } });
  const res = resultatDuMois(rec, cou);
  const baseC = frais.filter((c) => /supabase/i.test(c.nom)).reduce((s, c) => s + (c.periode === 'an' ? Math.round(c.centimes / 12) : c.centimes), 0);
  const pu = parUtilisateur({ vendeurs: b.vendeurs, baseCentimes: baseC > 0 ? baseC : null, octetsTotal: b.octetsTotal });
  return { b, rec, cou, res, pu };
}

function Courbe({ serie }) {
  const vals = serie.map((x) => x.resultat).filter((v) => v != null);
  const max = Math.max(1, ...vals.map((v) => Math.abs(v)));
  return (
    <div className="ad-mois" role="img" aria-label={tr('adst.b.courbe')} data-adst-courbe={serie.filter((x) => x.resultat != null).length}>
      {serie.map((x) => (
        <div key={x.ym} className="ad-mois-c" data-adst-mois={x.ym} data-resultat={x.resultat == null ? '' : x.resultat}>
          <span className="ad-mois-haut">{x.resultat != null && x.resultat > 0 ? <i style={{ height: Math.max(4, Math.round((x.resultat / max) * 100)) + '%' }}/> : null}</span>
          <span className="ad-mois-bas">{x.resultat != null && x.resultat < 0 ? <i className="neg" style={{ height: Math.max(4, Math.round((-x.resultat / max) * 100)) + '%' }}/> : null}</span>
          <small>{x.resultat == null ? '—' : dateLoc(x.ym + '-15T12:00:00Z', { month: 'narrow' })}</small>
        </div>
      ))}
    </div>
  );
}

export default function OngletBilan({ src, magasin, lireNoms }) {
  const etat = magasin ? magasin.etat : undefined;
  const calc = calculerBilan({ src, couts: etat ? etat.couts : undefined });
  const [noms, poserNoms] = React.useState(null);
  const [chargeNoms, poserCharge] = React.useState(false);
  if (calc === undefined) return <div data-adst-onglet-contenu="bilan"><Mur><Chiffres cases={['resultat', 'recettes', 'couts'].map((k) => ({ cle: k, libelle: tr('adst.b.' + k), valeur: undefined }))}/></Mur></div>;
  if (calc === null) return <div data-adst-onglet-contenu="bilan"><PasSu raison={(src.s && (src.s.erreur || (src.s.raisons && src.s.raisons.bilan))) || 'base'}/></div>;
  const { b, rec, cou, res, pu } = calc;
  const t = src.t && !src.t.erreur ? src.t : null;
  const serie = courbe12(etat && Array.isArray(etat.mois) ? etat.mois : [], b.mois);
  const borneTxt = res.borne === 'au-plus' ? tr('adst.b.auPlus', { m: cou.manque.length }) : res.borne === 'au-moins' ? tr('adst.b.auMoinsRec', { m: rec.manque.length }) : res.estime ? tr('adst.b.estime') : tr('adst.b.exact');
  const nomDe = (v) => (noms && noms[v]) || v;
  const voirNoms = async () => {
    if (noms) { poserNoms(null); return; }
    if (!lireNoms || chargeNoms) return;
    poserCharge(true);
    const n = await lireNoms();
    poserCharge(false);
    poserNoms(n && typeof n === 'object' ? n : {});
  };
  const egress = t && t.supabase ? t.supabase.egressMois : null;
  const inv = t && t.vercel && t.vercel.services && t.vercel.services.invocations ? t.vercel.services.invocations.quantite : null;
  const emails30 = t && Array.isArray(t.emails) ? t.emails.reduce((s, e) => s + (e.recus || 0), 0) : null;
  const nomLigne = (x) => <>{x.gros ? <i className="ad-gros" aria-label={tr('adst.b.gros')}/> : null}{nomDe(x.v)}</>;
  return (
    <div data-adst-onglet-contenu="bilan">
      <Mur>
        <Chiffres cases={[
          { cle: 'res', fort: true, libelle: tr('adst.b.resultat'), valeur: res.centimes == null ? null : signe(res.centimes), sous: tr('ad.borne.' + (res.borne === 'au-plus' || res.borne === 'au-moins' ? res.borne : res.estime ? 'estime' : 'exact')), attrs: { 'data-adst-heros': res.centimes == null ? '' : res.centimes, 'data-adst-borne': res.borne, title: borneTxt } },
          { cle: 'rec', libelle: tr('adst.b.recettes'), valeur: euros(rec.centimes) },
          { cle: 'cou', libelle: tr('adst.b.couts'), valeur: euros(cou.centimes) },
        ]}/>
        <Cadre taille="plein" titre={tr('adst.b.courbe')} aide={borneTxt}><Courbe serie={serie}/></Cadre>
        <Cadre titre={tr('adst.b.recettes')} aide={b.offres && b.offres.inconnus ? tr('adst.b.inconnus', { n: nb(b.offres.inconnus) }) : null}>
          <Lignes attrs={{ 'data-adst-recettes': rec.centimes }} lignes={[
            ...(b.offres ? OFFRES_BILAN.filter((k) => b.offres.par[k].mois + b.offres.par[k].an > 0).map((k) => ({ cle: 'o-' + k, libelle: tr('adst.b.offre.' + k, { m: nb(b.offres.par[k].mois), a: nb(b.offres.par[k].an) }), valeur: euros(b.offres.par[k].centimes), attrs: { 'data-adst-offre-bilan': k, 'data-centimes': b.offres.par[k].centimes } })) : []),
            ...rec.lignes.map((l) => ({ cle: l.cle, libelle: tr('adst.b.l.' + l.cle) + ' · ' + etatTexte(l), valeur: signe(l.centimes), attrs: { 'data-adst-ligne': l.cle, 'data-centimes': l.centimes == null ? '' : l.centimes, 'data-etat': l.etat } })),
            { cle: 'net', total: true, libelle: tr(rec.complet ? 'adst.b.net' : 'adst.b.netAuMoins'), valeur: signe(rec.centimes), attrs: { 'data-adst-total': 'recettes', 'data-centimes': rec.centimes } },
          ]}/>
        </Cadre>
        <Cadre titre={tr('adst.b.couts')} aide={tr('adst.b.fraisIci')}>
          <Lignes attrs={{ 'data-adst-couts-mois': cou.centimes }} lignes={[
            ...cou.lignes.map((l) => {
              const f = l.cle.startsWith('frais:') ? normaliserCouts(etat && etat.couts).find((c) => 'frais:' + c.id === l.cle) : null;
              return { cle: l.cle, libelle: (f ? f.nom : tr('adst.b.l.' + l.cle)) + ' · ' + etatTexte(l), valeur: l.centimes == null ? null : euros(l.centimes), attrs: { 'data-adst-ligne': l.cle, 'data-centimes': l.centimes == null ? '' : l.centimes, 'data-etat': l.etat } };
            }),
            { cle: 'total', total: true, libelle: tr(cou.complet ? 'adst.b.totalCouts' : 'adst.b.totalCoutsAuMoins'), valeur: euros(cou.centimes), attrs: { 'data-adst-total': 'couts', 'data-centimes': cou.centimes } },
          ]}/>
        </Cadre>
        <Cadre titre={tr('ad.mesures')} taille="petit">
          <Lignes attrs={{ 'data-adst-mesures': '' }} lignes={[
            { cle: 'taille', libelle: tr('adst.b.taille'), valeur: t && t.base && t.base.octets != null ? lisible(t.base.octets) : b.octetsTotal != null ? tr('adst.auMoins', { v: lisible(b.octetsTotal) }) : null },
            { cle: 'egress', libelle: tr('adst.b.egress'), valeur: egress == null ? null : lisible(egress), attrs: { 'data-raison': egress == null ? ((t && t.raisons && t.raisons.supabase) || 'pat-absent') : '' } },
            { cle: 'vercel', libelle: tr('adst.b.invocations'), valeur: inv == null ? null : nb(inv), attrs: { 'data-raison': inv == null ? ((t && t.raisons && t.raisons.vercel) || 'jeton-absent') : '' } },
            { cle: 'emails', libelle: tr('adst.b.emails'), valeur: emails30 == null ? null : nb(emails30) },
          ]}/>
        </Cadre>
        <Cadre titre={tr('adst.b.parUtilisateur')} taille={2} aide={tr('adst.b.uNote', { n: nb(pu ? pu.gros : 0) })}
          outil={<button type="button" className="n-adst-bouton ad-bouton" aria-pressed={noms ? 'true' : 'false'} onClick={voirNoms} disabled={chargeNoms || !lireNoms} data-adst-noms="">{chargeNoms ? tr('adst.b.chargeNoms') : noms ? tr('adst.b.cacherNoms') : tr('adst.b.voirNoms')}</button>}>
          {pu && pu.lignes.length ? <Table libelle={tr('adst.b.parUtilisateur')} limite={12} attrs={{ 'data-adst-utilisateurs': pu.lignes.length, 'data-adst-gros': pu.gros }} tetes={['qui', 'taille', 'cout', 'paie', 'marge'].map((k) => tr('adst.b.u.' + k))}
            lignes={pu.lignes.slice(0, 50).map((x) => ({ cle: x.v, titre: x.v, attrs: { 'data-adst-u': x.v, 'data-cout': x.coutCentimes == null ? '' : x.coutCentimes, 'data-gros': x.gros ? '1' : '0' },
              c: [nomLigne(x), x.octets == null ? '—' : lisible(x.octets), x.coutCentimes == null ? '—' : euros(x.coutCentimes) + (x.coutComplet ? '' : '*'), x.paieCentimes == null ? '—' : euros(x.paieCentimes), x.margeCentimes == null ? '—' : signe(x.margeCentimes)] }))}/>
            : <p className="ad-vide">{tr('adst.aucun')}</p>}
        </Cadre>
      </Mur>
    </div>
  );
}
