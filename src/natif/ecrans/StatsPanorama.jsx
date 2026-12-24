// ════════════════════════════════════════════════════════════════════════════
//  STATISTIQUES — LE PANORAMA VISUEL (1er déc. 2026, Julien : « fais de meilleures stats,
//  je veux que tout soit plus visuel »). Trois pièces, posées en tête de la vitrine :
//    · `EcartPuce` / `JaugeCouverture` : l'écart avec la période d'avant (vert SEULEMENT
//      pour une hausse, §7 ; jamais de rouge) et la couverture « 3 prix sur 4 » en jauge ;
//    · `EvolutionCarte` : vendu, reçu et bénéfice brut par jour · semaine · mois (SVG + HTML,
//      aucune bibliothèque), un toucher / un survol / le clavier donne la valeur exacte, un
//      tableau pour les lecteurs d'écran ;
//    · `RepartitionCarte` : le vendu de la période par site (barre empilée, ordre fixe) et
//      par compte. La somme = la tuile « Vendu ».
//  Rien n'est calculé ici : src/statsPanorama.js assemble les règles propriétaires.
//  « Pas su » = « — » (jamais 0) ; une barre de reçu pas su = un filet pointillé.
//  Banc : scripts/bancs/stats-visuelles.cjs.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, date as dateI18n } from '../../i18n/index.js';
import { echelleRonde, ecartSur, GRAINS } from '../../statsPanorama.js';
import { LogoSite } from '../../SelecteurSites.jsx';
import './stats-panorama.css';

const c100 = (v) => (v == null ? '' : String(Math.round(v * 100)));
const signePct = (p) => `${p > 0 ? '+' : p < 0 ? '−' : ''}${Math.abs(p)} %`;

// L'écart, en puce : flèche + pourcentage, le nom de la période d'avant à côté.
export function EcartPuce({ ecart, versQui, attrs }) {
  if (!ecart) return null;
  return (
    <span className="vrm-pano-ecart-ligne" {...(attrs || {})}>
      <span className="vrm-pano-ecart" data-sens={ecart.sens} data-pano-ecart={ecart.pct}>
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
          {ecart.sens === 'egal' ? <path d="M1 5h8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
            : <path d={ecart.sens === 'hausse' ? 'M5 8.5V1.8M2 4.6 5 1.6l3 3' : 'M5 1.5v6.7M2 5.4l3 3 3-3'} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>}
        </svg>
        {signePct(ecart.pct).replace(' %', ' %')}
      </span>
      {versQui ? <span className="vrm-pano-ecart-qui">{tr('pano.vs', { qui: versQui })}</span> : null}
    </span>
  );
}

// La couverture d'un chiffre (prix d'achat connus) en jauge : « 3 sur 4 ».
export function JaugeCouverture({ k, n }) {
  if (!(n > 0) || k == null || k >= n) return null;
  const pct = Math.max(0, Math.min(100, Math.round(k / n * 100)));
  return (
    <span className="vrm-pano-jauge" role="img" aria-label={tr('pano.couvAria', { k: String(k), n: String(n) })} data-pano-couv={`${k}/${n}`}>
      <span className="vrm-pano-jauge-piste" aria-hidden="true"><span style={{ width: `${pct}%` }}/></span>
    </span>
  );
}

// ── ÉVOLUTION ───────────────────────────────────────────────────────────────
const PAS_ETIQUETTE = { jour: [7, 5], semaine: [3, 1], mois: [2, 1] };   // [téléphone, ordinateur]
const libCourt = (x, grain) => (grain === 'mois'
  ? dateI18n(x.debut, { month: 'short' }).replace('.', '')
  : dateI18n(x.debut, { day: 'numeric', month: 'short' }).replace('.', ''));
const libLong = (x, grain) => (grain === 'mois' ? dateI18n(x.debut, { month: 'long', year: 'numeric' })
  : grain === 'semaine' ? tr('pano.semaineDu', { d: dateI18n(x.debut, { day: 'numeric', month: 'long' }) })
    : dateI18n(x.debut, { weekday: 'long', day: 'numeric', month: 'long' }));

// (5 déc., stats sans doublon) L'évolution reprend ce que disaient « Vendu par semaine » (façon Santé et la carte des
// barres de la période) et « Vendu et reçu », retirés : `partiel` + `manque` ⇒ le vendu de chaque barre est un minimum
// (« au moins », les sites manquants nommés) ; `aDater` ⇒ les ventes sans date de versement (dans aucune barre) ;
// la raison exacte d'un reçu pas lu ; l'écart d'une barre FINIE avec la précédente (même grain, `ecartSur`) ; les ventes
// de chaque barre dans le tableau. `grains` : les grains offerts (sous l'Aperçu natif, « Mois » redirait le graphique
// « Chiffre d'affaires » mois par mois : jour et semaine seulement).
const RAISONS_RECU = { absente: 'absente', ancienne: 'ancienne', 'ancienne-app': 'ancienne', illisible: 'illisible', encours: 'encours' };
export function EvolutionCarte({ S, grain, setGrain, fmt, Segmente, Carte, vide, grains = null, partiel = false, manque = [], aDater = 0 }) {
  const [choisi, setChoisi] = React.useState(null);
  React.useEffect(() => { setChoisi(null); }, [grain]);
  const refPlot = React.useRef(null);
  const segment = Segmente ? (
    <Segmente label={tr('pano.grain')} className="vrm-pano-grain" value={grain} onChange={setGrain}
      options={(grains || Object.keys(GRAINS)).map((v) => ({ v, l: tr(`pano.grain.${v}`), data: { 'data-pano-grain-choix': v } }))}/>
  ) : null;
  const titre = tr('pano.evolution');
  if (S === undefined || S === null) {
    return Carte({ k: 'pano-evolution', titre, droite: null, corps: vide(S === null ? tr('pano.ventesPasLues') : tr('pano.lecture'), { 'data-sv-etat': S === null ? 'passu' : 'encours' }), attrs: { 'data-pano-carte': 'evolution', 'data-pano-etat': S === null ? 'passu' : 'encours' }, cls: 'vrm-sv-large' });
  }
  const B = S.barres, n = B.length;
  // Rien de choisi au départ : la barre en cours redirait le chiffre de la tuile (un nombre, une fois — §7).
  const i0 = choisi != null && choisi < n ? choisi : null;
  const x0 = i0 == null ? null : B[i0];
  const vals = [];
  for (const x of B) { vals.push(x.vendu || 0); if (x.recu != null) vals.push(x.recu); if (x.brut != null) vals.push(x.brut); }
  const E = echelleRonde(Math.min(0, ...vals), Math.max(0, ...vals));
  const etendue = E.hi - E.lo || 1;
  const pctY = (v) => ((v - E.lo) / etendue) * 100;
  const zero = pctY(0);
  const hBarre = (v) => (v == null || !(v > 0) ? 0 : Math.max(1.2, (v / etendue) * 100));
  const graduations = []; for (let v = E.lo; v <= E.hi + 1e-9; v += E.pas) graduations.push(Math.round(v * 100) / 100 + 0);   // + 0 : jamais « -0 » (§4.12)
  const val = (v, minimum) => (v == null ? '—' : `${minimum ? tr('pano.auMoins') + ' ' : ''}${fmt(v)}`);
  // L'écart d'une barre finie avec la précédente : jamais sur un minimum, ni sur la barre en cours (elle n'est pas finie).
  const ecartAvant = (i) => (i > 0 && !partiel && !B[i].enCours ? ecartSur(B[i].vendu, B[i - 1].vendu) : null);
  const brutTxt = (x) => (x.brut == null ? '—' : fmt(x.brut));
  const ariaDe = (x) => `${libLong(x, S.grain)} : ${tr('pano.vendu')} ${val(x.vendu, partiel)}, ${tr('pano.recu')} ${val(x.recu, x.recuPartiel)}, ${tr('pano.brut')} ${brutTxt(x)}`;
  const choisirAuPointeur = (e) => {
    const el = refPlot.current; if (!el) return;
    const r = el.getBoundingClientRect(); const largeur = r.width; if (!(largeur > 0)) return;
    const i = Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - r.left) / largeur) * n)));
    setChoisi(i);
  };
  // Le bénéfice brut : une ligne qui se coupe là où il n'est pas su (jamais tirée vers 0).
  const segments = []; let cur = [];
  B.forEach((x, i) => { if (x.brut == null) { if (cur.length) segments.push(cur); cur = []; } else cur.push(`${i + 0.5},${100 - pctY(x.brut)}`); });
  if (cur.length) segments.push(cur);
  const [pasTel, pasOrdi] = PAS_ETIQUETTE[S.grain] || [3, 1];
  const manqueTxt = partiel ? (Array.isArray(manque) && manque.length ? tr('pano.sansAuMoins', { sites: manque.join(', ') }) : tr('pano.venduMinimum')) : '';
  const notes = [
    manqueTxt,
    !S.recuLu ? tr('pano.recuRaison.' + (RAISONS_RECU[S.raison] || 'absente')) : !S.recuComplet ? tr('pano.recuPartiel') : '',
    aDater > 0 ? tr('pano.aDater', { n: String(aDater) }) : '',
    !S.brutLu ? tr('pano.brutPasLu') : '',
  ].filter(Boolean);
  const e0 = i0 == null ? null : ecartAvant(i0);
  const corps = (
    <div className="vrm-pano-evo" data-pano-grain={S.grain} data-pano-n={n}
      data-pano-vendu={B.map((x) => c100(x.vendu)).join(',')} data-pano-recu={B.map((x) => c100(x.recu)).join(',')}
      data-pano-brut={B.map((x) => c100(x.brut)).join(',')} data-pano-ventes={B.map((x) => x.n).join(',')}
      data-pano-partiel={partiel ? '1' : '0'} data-pano-a-dater={aDater > 0 ? String(aDater) : '0'} data-pano-raison-recu={S.recuLu ? '' : (S.raison || 'absente')}>
      {segment}
      <div className="vrm-pano-lu" aria-live="polite" data-pano-choisi={i0 == null ? '' : i0}>
        {x0 == null ? <span className="vrm-pano-lu-aide">{tr('pano.toucheBarre')}</span> : <>
        <span className="vrm-pano-lu-quand">{libLong(x0, S.grain)}{x0.enCours ? ` · ${tr('pano.enCours')}` : ''}</span>
        <span className="vrm-pano-lu-val" data-pano-lu="vendu"><i className="vrm-pano-cle is-vendu" aria-hidden="true"/>{tr('pano.vendu')} <b>{val(x0.vendu, partiel)}</b>{x0.n ? <small> · {tr('pano.nVentes', { n: String(x0.n) })}</small> : null}{e0 ? <small data-pano-lu-ecart={e0.pct}> · {tr('pano.vsAvant.' + S.grain, { pct: signePct(e0.pct) })}</small> : null}</span>
        <span className="vrm-pano-lu-val" data-pano-lu="recu"><i className="vrm-pano-cle is-recu" aria-hidden="true"/>{tr('pano.recu')} <b>{val(x0.recu, x0.recuPartiel)}</b></span>
        <span className="vrm-pano-lu-val" data-pano-lu="brut"><i className="vrm-pano-cle is-brut" aria-hidden="true"/>{tr('pano.brut')} <b>{brutTxt(x0)}</b>{x0.brutPartiel && x0.brut != null ? <small> · {tr('pano.couv', { k: String(x0.brutNCout), n: String(x0.brutN) })}</small> : null}</span>
        </>}
      </div>
      <div className="vrm-pano-cadre">
        {/* (1er déc., banc accessibilite) UNE cible : le graphique entier (30 jours ne tiennent pas en colonnes de 44 px).
            Le doigt ou la souris choisit la barre la plus proche ; au clavier, ← → (Début, Fin) la déplacent ; la valeur est
            lue (aria-valuetext + la ligne « aria-live ») ; le tableau reste pour les lecteurs d'écran. */}
        <div className="vrm-pano-plot" ref={refPlot} role="slider" tabIndex={0} aria-label={tr('pano.grapheAria', { grain: tr(`pano.grain.${S.grain}`) })}
          aria-valuemin={0} aria-valuemax={n - 1} aria-valuenow={i0 == null ? n - 1 : i0} aria-valuetext={x0 == null ? tr('pano.toucheBarre') : ariaDe(x0)}
          onKeyDown={(e) => {
            const cur = i0 == null ? n : i0;
            const vers = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? Math.min(n - 1, i0 == null ? n - 1 : cur + 1)
              : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? Math.max(0, cur - 1)
                : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
            if (vers == null) return;
            e.preventDefault(); setChoisi(vers);
          }}
          onPointerMove={(e) => { if (e.pointerType === 'mouse') choisirAuPointeur(e); }}
          onPointerDown={choisirAuPointeur}>
          {graduations.map((g) => <span key={g} className="vrm-pano-grille" data-zero={g === 0 ? '1' : undefined} style={{ bottom: `${pctY(g)}%` }} aria-hidden="true"/>)}
          <div className="vrm-pano-cols">
            {B.map((x, i) => {
              return (
                <span key={x.debut} className="vrm-pano-col" aria-hidden="true" data-choisie={i === i0 ? '1' : undefined} data-pano-col={i}>
                  <span className="vrm-pano-b is-vendu" style={{ bottom: `${zero}%`, height: `${hBarre(x.vendu)}%` }} aria-hidden="true"/>
                  {x.recu == null
                    ? <span className="vrm-pano-b is-recu is-passu" data-pano-passu="" style={{ bottom: `${zero}%`, height: 0 }} aria-hidden="true"/>
                    : <span className="vrm-pano-b is-recu" style={{ bottom: `${zero}%`, height: `${hBarre(x.recu)}%` }} aria-hidden="true"/>}
                  {x.brut != null && (x.n > 0 || i === i0) ? <span className="vrm-pano-point" style={{ bottom: `${pctY(x.brut)}%` }} aria-hidden="true"/> : null}
                </span>
              );
            })}
          </div>
          <svg className="vrm-pano-ligne" viewBox={`0 0 ${n} 100`} preserveAspectRatio="none" aria-hidden="true">
            {segments.map((s, k) => (s.length > 1
              ? <polyline key={s[0]} points={s.join(' ')} fill="none" vectorEffect="non-scaling-stroke"/>
              : null))}
          </svg>
        </div>
        <div className="vrm-pano-axe" aria-hidden="true">
          {graduations.map((g) => <span key={g} style={{ bottom: `${pctY(g)}%` }}>{fmt(g).replace(/,00(?=\D*$)/, '')}</span>)}
        </div>
      </div>
      <div className="vrm-pano-libs" aria-hidden="true">
        {B.map((x, i) => {
          const depuisFin = n - 1 - i;
          return <span key={x.debut} data-tel={depuisFin % pasTel === 0 ? '1' : undefined} data-ordi={depuisFin % pasOrdi === 0 ? '1' : undefined} data-choisi={i === i0 ? '1' : undefined} data-en-cours={x.enCours ? '1' : undefined}>{libCourt(x, S.grain)}</span>;
        })}
      </div>
      <div className="vrm-pano-legende" aria-hidden="true">
        <span><i className="vrm-pano-cle is-vendu"/>{tr('pano.legVendu')}</span>
        <span><i className="vrm-pano-cle is-recu"/>{tr('pano.legRecu')}</span>
        <span><i className="vrm-pano-cle is-brut"/>{tr('pano.legBrut')}</span>
      </div>
      {notes.length ? <div className="vrm-sv-note" data-pano-notes={notes.length}>{notes.join(' · ')}</div> : null}
      <details className="vrm-pano-tableau">
        <summary>{tr('pano.voirTableau')}</summary>
        <table data-pano-tableau="">
          <thead><tr><th scope="col">{tr(`pano.grain.${S.grain}`)}</th><th scope="col">{tr('pano.vendu')}</th><th scope="col">{tr('pano.recu')}</th><th scope="col">{tr('pano.brut')}</th><th scope="col">{tr('pano.ventes')}</th></tr></thead>
          <tbody>
            {B.map((x, i) => (
              <tr key={x.debut} data-pano-ligne={i}>
                <th scope="row">{libLong(x, S.grain)}</th>
                <td>{val(x.vendu, partiel)}</td>
                <td>{val(x.recu, x.recuPartiel)}</td>
                <td>{brutTxt(x)}{x.brutPartiel && x.brut != null ? ` (${tr('pano.couv', { k: String(x.brutNCout), n: String(x.brutN) })})` : ''}</td>
                <td data-pano-ventes-ligne={x.n}>{x.n}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
  return Carte({ k: 'pano-evolution', titre, droite: tr(`pano.fenetre.${S.grain}`), corps, attrs: { 'data-pano-carte': 'evolution', 'data-pano-etat': 'lu', 'data-pano-total': c100(S.total) }, cls: 'vrm-sv-large vrm-pano-carte' });
}

// ── RÉPARTITION : PAR SITE ET PAR COMPTE ────────────────────────────────────
const NOM_SITE = { Vinted: 'Vinted', Leboncoin: 'Leboncoin', eBay: 'eBay', Vestiaire: 'Vestiaire' };
export function RepartitionCarte({ R, comptes, partiel, fmt, Carte, vide, droite }) {
  const titre = tr('pano.repartition');
  if (R === undefined || R === null) {
    return Carte({ k: 'pano-sites', titre, droite: null, corps: vide(R === null ? tr('pano.ventesPasLues') : tr('pano.lecture'), { 'data-sv-etat': R === null ? 'passu' : 'encours' }), attrs: { 'data-pano-carte': 'repartition', 'data-pano-etat': R === null ? 'passu' : 'encours' } });
  }
  if (!R.sites.length || (R.n === 0 && !R.partiel)) {
    return Carte({ k: 'pano-sites', titre, droite: null, corps: vide(tr('pano.aucuneVente'), { 'data-sv-etat': 'lu' }), attrs: { 'data-pano-carte': 'repartition', 'data-pano-etat': 'vide' } });
  }
  const lus = R.sites.filter((s) => s.lu && s.eur > 0);
  // Un nombre s'écrit UNE fois (§7) : un site seul porte le montant de la tuile ⇒ pas de montant sur sa ligne ;
  // « Par compte » ne montre que les sites à PLUSIEURS comptes (un compte seul redirait le montant de son site).
  const seul = R.sites.length === 1 && lus.length === 1 && !R.partiel;
  const parSite = {};
  for (const c of (Array.isArray(comptes) ? comptes : [])) (parSite[c.plat] = parSite[c.plat] || []).push(c);
  const groupes = Object.entries(parSite).filter(([, L]) => L.length > 1);
  const maxC = groupes.length ? Math.max(...groupes.flatMap(([, L]) => L.map((c) => c.eur)), 0.01) : 1;
  const corps = (
    <div className="vrm-pano-rep" data-pano-sites={R.sites.map((s) => `${s.k}:${s.lu ? c100(s.eur) : '—'}`).join(',')} data-pano-sites-total={c100(R.total)} data-pano-partiel={partiel ? '1' : '0'}>
      {lus.length ? (
        <div className="vrm-pano-pile" role="img" aria-label={R.sites.map((s) => `${NOM_SITE[s.k] || s.k} ${s.lu ? fmt(s.eur) : '—'}`).join(', ')}>
          {lus.map((s) => <span key={s.k} data-site={s.k} style={{ flexGrow: s.eur }} title={`${NOM_SITE[s.k] || s.k} : ${fmt(s.eur)}`}/>)}
        </div>
      ) : null}
      <ul className="vrm-pano-sites">
        {R.sites.map((s) => (
          <li key={s.k} data-pano-site={s.k} data-pano-eur={!s.lu || (s.auMoins && !(s.eur > 0)) ? '' : c100(s.eur)} data-pano-montant-ecrit={seul ? '0' : '1'} data-pano-au-moins={s.auMoins ? '1' : undefined} data-pano-n={s.lu ? s.n : ''}>
            <i className="vrm-pano-pastille" data-site={s.k} aria-hidden="true"/>
            <LogoSite site={s.k.toLowerCase()}/>
            <span className="vrm-pano-site-nom">{NOM_SITE[s.k] || s.k}<small>{s.lu ? tr('pano.nVentes', { n: String(s.n) }) : tr('pano.pasLu')}</small></span>
            <span className="vrm-pano-site-val">{seul ? null : <b>{!s.lu || (s.auMoins && !(s.eur > 0)) ? '—' : `${s.auMoins ? tr('pano.auMoins') + ' ' : ''}${fmt(s.eur)}`}</b>}{!seul && s.lu && s.part != null && !partiel ? <small>{String(s.part).replace('.', ',')}&nbsp;%</small> : null}</span>
          </li>
        ))}
      </ul>
      {groupes.map(([plat, L]) => (
        <div key={plat} className="vrm-pano-comptes" data-pano-comptes={L.length} data-pano-comptes-site={plat}>
          <h3 className="vrm-pano-sous-titre">{tr('pano.parCompteDe', { site: NOM_SITE[plat] || plat })}</h3>
          {L.slice(0, 8).map((c) => (
            <div key={c.k} className="vrm-pano-compte" data-pano-compte={c.k} data-pano-eur={c100(c.eur)}>
              <span className="vrm-pano-compte-nom" title={c.nom}>{c.nom}</span>
              <span className="vrm-pano-compte-piste" aria-hidden="true"><span style={{ width: `${Math.max(2, c.eur / maxC * 100)}%` }}/></span>
              <span className="vrm-pano-compte-val">{fmt(c.eur)}</span>
            </div>
          ))}
          {L.length > 8 ? <div className="vrm-sv-note">{tr('pano.autresComptes', { n: String(L.length - 8) })}</div> : null}
        </div>
      ))}
    </div>
  );
  return Carte({ k: 'pano-sites', titre, droite: droite || null, corps, attrs: { 'data-pano-carte': 'repartition', 'data-pano-etat': 'lu' } });
}
