// ════════════════════════════════════════════════════════════════════════════
//  PARTENAIRES : RENTABILITÉ (22 déc.) — un composant À PART (l'Administration le placera)
//  Lit ce que rend `/api/compte?mode=partenaires` (`rentabilitePartenaire`, `statsSources`,
//  api/_lib/partenaires-suivi.js) : l'écran formate, il ne compte rien.
//  · d'où viennent les abonnés : codes internes, créateurs, parrainage, sans code (nombre, part, revenu, net) ;
//  · par créateur, trié par résultat : depuis quand, l'accès, les payants amenés, l'argent net des remboursements et
//    des frais Stripe lus, les commissions (dues, versées, à venir), le coût de l'accès offert (aucune IA serveur
//    depuis le 28 nov. : 0 € MESURÉ, jamais estimé), le résultat — « au plus » s'il manque un coût (un coût inconnu ne
//    peut que le faire baisser) —, le verdict (rentable · pas encore · à fermer · « — » pas su), la courbe.
//  Utilisable seul : <Rentabilite enTete={…}/> lit la route ; ou <Rentabilite L={liste déjà lue}/>.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, date as dateLoc } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { GroupeIos } from '../composants/Ios.jsx';
import { eur, Courbe, phraseAcces } from './Suivi.jsx';
import './partenaires.css';

const VERDICTS = { rentable: 'partenaires.renta.rentable', 'pas-encore': 'partenaires.renta.pasEncore', 'a-fermer': 'partenaires.renta.aFermer' };
const GROUPES = ['createur', 'interne', 'parrainage', 'sans-code'];
const jour = (iso) => (iso ? dateLoc(iso, { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

function sommeCourbes(liste) {
  const par = new Map();
  for (const p of liste) for (const x of (p.rentabilite && p.rentabilite.courbe) || []) par.set(x.mois, (par.get(x.mois) || 0) + x.centimes);
  return [...par.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-24).map(([mois, centimes]) => ({ mois, centimes }));
}

export default function Rentabilite({ L: Ldonne, enTete }) {
  useLangue();
  const [Llu, setL] = React.useState(undefined);
  React.useEffect(() => {
    if (Ldonne || !enTete) return;
    let mort = false;
    fetch('/api/compte?mode=partenaires', { headers: enTete(), cache: 'no-store' })
      .then(async (r) => { const j = await r.json().catch(() => null); if (!mort) setL(r.ok && j && j.ok ? j : null); })
      .catch(() => { if (!mort) setL(null); });
    return () => { mort = true; };
  }, [Ldonne, enTete]);
  const L = Ldonne || Llu;
  const titre = tr('partenaires.renta.titre');
  if (L === undefined) return null;
  if (!L || !L.installe) return <GroupeIos titre={titre} data-rentabilite="pas-su"><div className="vrm-pt-vide"><b>{tr('partenaires.pasLu')}</b></div></GroupeIos>;
  const createurs = (L.partenaires || []).filter((p) => p.type !== 'interne' && p.rentabilite);
  const tries = [...createurs].sort((a, b) => b.rentabilite.resultatCentimes - a.rentabilite.resultatCentimes);
  const src = L.sources || {};
  return (
    <div className="vrm-pr" data-rentabilite="lu" data-createurs-n={tries.length}>
      <GroupeIos titre={tr('partenaires.renta.sources')} pied={tr('partenaires.renta.sourcesPied')}>
        <div className="vrm-pr-sources" data-sources="">
          {GROUPES.map((g) => {
            const x = src[g] || {};
            return (
              <div key={g} className="vrm-pr-source" data-source={g} data-n={x.nombre ?? ''}>
                <b>{tr('partenaires.renta.groupe.' + g)}</b>
                <span>{tr('partenaires.renta.abonnes', { n: x.nombre ?? '—', p: Number.isFinite(x.part) ? `${x.part} %` : '—' })}</span>
                <span>{tr('partenaires.renta.revenuNet', { r: eur(x.revenuCentimes), n: eur(x.netCentimes) })}</span>
              </div>
            );
          })}
        </div>
      </GroupeIos>
      <GroupeIos titre={titre} pied={tr('partenaires.renta.pied')}>
        <div className="vrm-pr-corps">
          <Courbe points={sommeCourbes(tries)} titre={tr('partenaires.renta.courbe')} data="rentabilite"/>
          {!tries.length ? <div className="vrm-pt-vide"><b>{tr('partenaires.renta.aucun')}</b></div> : (
            <ul className="vrm-pr-liste">
              {tries.map((p) => {
                const r = p.rentabilite, c = r.commissions || {};
                const auPlus = !r.resultatComplet;
                return (
                  <li key={p.id} className="vrm-pr-ligne" data-createur={p.code} data-verdict={r.verdict || 'pas-su'} data-resultat={r.resultatCentimes} data-complet={r.resultatComplet ? '1' : '0'}>
                    <div className="vrm-pr-tete">
                      <b>{p.nom} · {p.code}</b>
                      <span className={'vrm-pr-verdict' + (r.verdict === 'a-fermer' ? ' attention' : '')}>{r.verdict ? tr(VERDICTS[r.verdict] || 'partenaires.renta.pasSu') : tr('partenaires.renta.pasSu')}</span>
                    </div>
                    <span className="vrm-pr-meta">{tr('partenaires.renta.depuis', { date: jour(r.depuis || p.cree) })} · {phraseAcces(r.acces) || tr('partenaires.acces.aucun')}</span>
                    <div className="vrm-pr-chiffres">
                      <span><b data-chiffre="payants">{r.payants}</b>{tr('partenaires.renta.payants')}</span>
                      <span><b data-chiffre="net" data-centimes={r.netCentimes}>{r.netComplet ? eur(r.netCentimes) : tr('partenaires.renta.auPlus', { m: eur(r.netCentimes) })}</b>{tr('partenaires.renta.net')}</span>
                      <span><b>{eur(c.duCentimes)} · {eur(c.verseCentimes)} · {eur(c.avenirCentimes)}</b>{tr('partenaires.renta.commissions')}</span>
                      <span><b data-chiffre="cout-ia">{eur(r.coutIaCentimes)}</b>{tr('partenaires.renta.coutAcces')}</span>
                      <span><b data-chiffre="resultat" data-centimes={r.resultatCentimes}>{auPlus ? tr('partenaires.renta.auPlus', { m: eur(r.resultatCentimes) }) : eur(r.resultatCentimes)}</b>{tr('partenaires.renta.resultat')}</span>
                    </div>
                    {r.fraisInconnus > 0 ? <small className="vrm-pt-aide" data-frais-inconnus={r.fraisInconnus}>{tr('partenaires.renta.fraisInconnus', { n: r.fraisInconnus })}</small> : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </GroupeIos>
    </div>
  );
}
