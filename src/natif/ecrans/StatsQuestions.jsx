// ════════════════════════════════════════════════════════════════════════════
//  STATISTIQUES « COMME MA JOURNÉE » (18 déc. 2026) — Argent → Statistiques, au téléphone.
//  Julien : « je veux que les statistiques soient beaucoup mieux, beaucoup plus claires, beaucoup plus Apple ;
//  inspire-toi de Ma journée : sobre, minimaliste, boutons faciles d'accès et compréhensibles ».
//  LA GRAMMAIRE DE MA JOURNÉE (docs/passation/2026-12-18-stats-comme-journee.md), appliquée :
//    · un rail Semaine · Mois · Année (le même que Jour · Semaine · Mois de Ma journée, retenu sur l'appareil) ;
//    · UN grand chiffre en haut (« Combien j'ai vendu ? », 64/700), sa ligne dessous, ses bâtons sous lui (la période
//      en cours à l'encre, les autres en gris ; toucher = la valeur dans un emplacement fixe) ;
//    · puis une QUESTION par carte : la réponse en une ligne forte, la preuve en 5 rangées au plus (+ « Autres ») ;
//      la carte entière se touche et ouvre SA feuille (la liste entière, les mêmes nombres) ;
//    · trois états partout : squelette de la même taille · « — » (pas su, la raison en une ligne) · la valeur ;
//      jamais « ≥ » : la couverture NOMMÉE à côté (« prix d'achat 8/10 ») ;
//    · aucun bouton plein (rien à faire ici, on regarde) ; le reste derrière « Aller plus loin ».
//  AUCUN CALCUL ICI : chaque nombre arrive calculé par src/ecrans/Stats.jsx (la vitrine, les règles d'hier : `venduPeriode`,
//  `barresGrain`, `chiffreBenefice`/`chiffreBrut`, `margeConnue`, `delaisPar`, `classerSansConclureTropVite`, `ventesPar`,
//  `repartitionSites`, `compteQuiVendLeMieux`). Chaque valeur est aussi posée en data-* pour le banc
//  (scripts/bancs/stats-comme-journee.cjs).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre, localeCourante, date as dateLoc } from '../../i18n/index.js';
import { Pourquoi, Feuille } from '../index.js';
import { GrandChiffre, Lab, useToucheGraphe } from '../v4.jsx';
import { ListeGroupee, LigneListe } from '../v3.jsx';
import { LogoSite } from '../LogoSite.jsx';
import { eurSiteConnu } from '../../statsPanorama.js';   // (19 déc., clic-partout) un site sans argent lu : « — », jamais 0,00 €
import '../v4-argent.css';   // (18 déc.) les cartes-questions : un bloc en fin de v4-argent.css

export const PERIODES_STQ = ['semaine', 'mois', 'annee'];
const cents = (v) => (v == null || !Number.isFinite(Number(v)) ? '' : String(Math.round(Number(v) * 100)));
const etatDe = (x, partiel = false) => (x === undefined ? 'lecture' : x === null ? 'passu' : partiel ? 'partiel' : 'lu');
// « 1 050 € » ⇒ [« 1 050 », « € »] : l'unité posée à côté du chiffre (comme Ma journée) ; une langue qui écrit « €1,050 » garde tout.
const separer = (t) => { const m = /^(.*?)[\s\u00a0\u202f]*€$/.exec(String(t)); return m ? [m[1], '€'] : [String(t), '']; };
const majuscules = (k) => String(k || '').replace(/(^|\s)(\p{Ll})/gu, (m, e, c) => e + c.toUpperCase());
const joursTxt = (j) => tr('v4a.st.jours', { n: nombre(Math.round(Number(j) * 10) / 10, { maximumFractionDigits: 1 }) });
const LOGO = { Vinted: 'vinted', Leboncoin: 'leboncoin', eBay: 'ebay', Vestiaire: 'vestiaire' };

// ── Les bâtons du Vendu : le dessin de Ma journée (src/natif/ecrans/IndicateursJournee.jsx), le CA seul. ──
function Batons({ p, serie, eur }) {
  const L = Array.isArray(serie) ? serie : [];
  const n = p === 'semaine' ? 8 : p === 'mois' ? 6 : Math.max(1, L.length || 12);
  const vals = L.map((b) => (b.v != null && Number.isFinite(Number(b.v)) ? Number(b.v) : null));
  const max = Math.max(0, ...vals.filter((v) => v != null));
  const { i: ti, attrs: tAttrs } = useToucheGraphe(L.length, true);
  const lettre = (b) => {
    try {
      if (p === 'semaine') return new Date(b.de).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'numeric' });
      return new Date(b.de).toLocaleDateString(localeCourante(), { month: p === 'annee' ? 'narrow' : 'short' }).replace(/\.$/, '');
    } catch (_) { return ''; }
  };
  const quand = (b) => (p === 'semaine' ? tr('v4.ind.semaineDu', { date: dateLoc(b.de, { day: 'numeric', month: 'short' }) }) : dateLoc(b.de, { month: 'long', year: 'numeric' }));
  const tb = ti != null ? L[ti] : null;
  const partiels = L.filter((b) => b.partiel).length;
  const ligne = serie === undefined ? '' : serie === null ? tr('stq.pasLu')
    : tb ? [tb.v == null ? '—' : eur(tb.v) + (tb.partiel ? ' (' + tr('v4ns.partielCourt') + ')' : ''), quand(tb)].join(' · ')
      : partiels ? tr('v4.ind.hachure') : '';
  const titre = tr('stq.batons.' + p);
  return (
    <div className="n-v4-ind-graphe n-stq-batons">
      <div className="n-v4-ind-tete"><span className="n-v4-ind-titre">{titre}</span></div>
      <div className={'n-v4-ind-batons' + (tb ? ' is-touche' : '')} role="img" aria-label={titre + (ligne ? ' · ' + ligne : '')} {...(serie ? tAttrs : {})}
        data-stq-batons={serie === undefined ? 'lecture' : serie === null ? 'passu' : vals.map((v) => (v == null ? '' : String(Math.round(v * 100)))).join(',')}
        data-stq-batons-de={L.map((b) => String(b.de)).join(',')}
        style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {Array.from({ length: n }, (_, k) => {
          const b = L[k];
          const v = b ? vals[k] : null;
          const cl = ['n-v4-ind-col', b && b.courant && 'on', k === ti && 'touche', !b && 'is-attente'].filter(Boolean).join(' ');
          const h = v == null || v <= 0 ? 0 : max > 0 ? Math.max(3, Math.round((v / max) * 100)) : 3;
          return (
            <div key={b ? 'de-' + b.de : 'attente-' + k} className={cl} data-v4-ind-col={k}>
              <span className="n-v4-ind-col-zone">
                {b && v != null && v > 0 ? <i className={b.partiel ? 'is-partiel' : undefined} style={{ height: h + '%' }}/> : b && v == null ? <em aria-hidden="true">—</em> : null}
              </span>
              <span className="n-v4-ind-col-l">{b ? lettre(b) : '\u00a0'}</span>
            </div>
          );
        })}
      </div>
      <p className="n-v4-ind-legende">{ligne || '\u00a0'}</p>
    </div>
  );
}

// ── Une rangée de preuve : le nom, la valeur, une barre fine (l'encre pour celle qui répond, le gris pour les autres). ──
function Rang({ k, nom, valeur, part, on = false, logo = null, attrs = null }) {
  return (
    <span className={'n-stq-rang' + (on ? ' is-on' : '')} data-stq-rang={k} {...(on ? { 'data-stq-rang-on': '' } : {})} {...(attrs || {})}>
      <span className="n-stq-rang-nom">{logo ? <LogoSite site={logo} taille={14}/> : null}<span>{nom}</span></span>
      <span className="n-stq-rang-val">{valeur}</span>
      <span className="n-stq-rang-piste" aria-hidden="true"><i style={{ width: Math.max(2, Math.min(100, part)) + '%' }}/></span>
    </span>
  );
}

// ── Une question = une carte entière qui se touche. ──
function Question({ k, question, reponse, sous = '', sous2 = null, etat, onClick = null, attrs = null, children }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} className="n-stq-carte" onClick={onClick || undefined} data-stq={k} data-stq-etat={etat} aria-busy={etat === 'lecture' ? 'true' : undefined} {...(attrs || {})}>
      <span className="n-stq-q">{question}{onClick ? <span className="n-stq-chevron" aria-hidden="true">›</span> : null}</span>
      <span className="n-stq-rep" data-stq-chiffre="">{etat === 'lecture' ? <span className="n-v4-os n-stq-os" aria-hidden="true"/> : reponse == null ? <span className="n-stq-inconnu">—</span> : reponse}</span>
      <span className="n-stq-sous">{etat === 'lecture' ? '\u00a0' : sous || '\u00a0'}</span>
      {sous2 != null ? <span className="n-stq-sous" data-stq-sous2="">{etat === 'lecture' || !sous2 ? '\u00a0' : sous2}</span> : null}
      {children ? <span className="n-stq-rangs">{children}</span> : null}
    </Tag>
  );
}

// 5 rangées au plus, le reste en « Autres » (sa somme) quand il se somme (`sommable`).
const cinqEtAutres = (L, sommable) => {
  if (L.length <= 5) return { tete: L, autres: null };
  const reste = L.slice(5);
  return { tete: L.slice(0, 5), autres: sommable ? { n: reste.reduce((s, x) => s + (x.n || 0), 0), eur: reste.reduce((s, x) => s + Math.round((x.eur || 0) * 100), 0) / 100, nb: reste.length } : null };
};

export function StatsQuestions({ S }) {
  const s = S || {};
  const eur = s.eur || ((v) => String(v));
  const [feuille, setFeuille] = React.useState('');
  const p = PERIODES_STQ.includes(s.periode) ? s.periode : 'mois';
  const choisir = (q) => { if (s.setPeriode) s.setPeriode(q); };
  const clavier = (e) => {
    const k = PERIODES_STQ.indexOf(p); let j = -1;
    if (e.key === 'ArrowRight') j = (k + 1) % 3; else if (e.key === 'ArrowLeft') j = (k + 2) % 3;
    if (j >= 0) { e.preventDefault(); choisir(PERIODES_STQ[j]); const b = e.currentTarget.querySelectorAll('[role="radio"]')[j]; if (b) b.focus(); }
  };

  // 1. COMBIEN J'AI VENDU ?
  const V = s.vendu;
  const [vChiffre, vUnite] = V ? separer(eur(V.eur)) : ['', ''];
  const ecart = V && V.ecart && !V.partiel ? { texte: (V.ecart.pct > 0 ? '+' : '') + nombre(V.ecart.pct) + ' %', bon: V.ecart.sens === 'hausse', suite: ' ' + tr('stq.vs', { quoi: V.nomPrec }) } : null;
  // (22 déc., concurrents-vinted) le nombre de ventes comparé à la période d'avant (la même comparabilité que le montant, `ecartN`).
  const pctTxt = (e) => (e.pct > 0 ? '+' : '') + nombre(e.pct) + ' %';
  const vSous = !V ? (V === null ? tr('stq.pasLu') : '') : [tr('stq.ventes', { n: V.n }) + (V.ecartN && !V.partiel ? ' (' + pctTxt(V.ecartN) + ')' : ''), V.partiel ? tr('v4ns.partielCourt') : ''].filter(Boolean).join(' · ');

  // 2. COMBIEN J'AI GAGNÉ ?
  const B = s.benefice, M = s.marge;
  const bEtat = B === undefined ? 'lecture' : B === null ? 'passu' : B.valeur == null ? 'passu' : B.k < B.n ? 'partiel' : 'lu';
  const bRep = B && B.valeur != null ? (() => { const [c, u] = separer(eur(B.valeur)); return <>{c}{u ? <small>{u}</small> : null}</>; })() : null;
  // Une ligne : ce qui manque (NOMMÉ) ou la couverture ; la seconde : la marge des prix connus (`margeConnue`).
  const bSous = B === null ? tr('stq.raison.pasSu') : !B ? '' : B.valeur == null && B.raison === 'achats' && B.n > B.k ? tr('stq.prixManquent', { n: B.n - B.k, sur: B.n })
    : [B.valeur == null && B.raison ? tr('stq.raison.' + B.raison) : '', B.brut ? tr('stq.brut') : '', B.n > 0 && B.k < B.n ? tr('stq.prixConnus', { k: B.k, n: B.n }) : ''].filter(Boolean).join(' · ');
  // (22 déc., concurrents-vinted) le bénéfice comparé à la période d'avant : l'écart de la tuile d'hier (`ecartBenef`, même règle, même
  // couverture) ; pas comparable ⇒ rien, jamais un « 0 % ».
  const bSous2 = [B && B.valeur != null && B.ecart ? tr('cmp.vs', { pct: pctTxt(B.ecart), quoi: V ? V.nomPrec : '' }) : '', M && M.marge != null ? tr('stq.marge', { m: nombre(M.marge, { maximumFractionDigits: 1 }) }) : ''].filter(Boolean).join(' · ');

  // 3. EN COMBIEN DE TEMPS JE VENDS ?
  const Dl = s.delai;
  const dEtat = Dl === undefined ? 'lecture' : Dl === null || Dl.mediane == null ? 'passu' : Dl.k < Dl.n ? 'partiel' : 'lu';
  const dSous = Dl === null ? tr('stq.raison.pasSu') : !Dl ? '' : Dl.mediane == null ? tr('stq.aucuneDatee') : [tr('stq.moitie'), Dl.k < Dl.n ? tr('stq.datees', { k: Dl.k, n: Dl.n }) : ''].filter(Boolean).join(' · ');

  // 4. QU'EST-CE QUI PART VITE ?
  const R = s.rapides;
  const rListe = Array.isArray(R) ? R : [];
  const rMax = Math.max(1, ...rListe.map((g) => g.mediane));
  const rEtat = R === undefined ? 'lecture' : R === null ? 'passu' : !rListe.length ? 'vide' : 'lu';

  // 5. OÙ JE VENDS ?
  const Si = s.sites;
  const siListe = Si && Array.isArray(Si.sites) ? Si.sites.slice().sort((a, b) => (b.eur == null ? -1 : 0) - (a.eur == null ? -1 : 0) || (b.eur || 0) - (a.eur || 0)) : [];
  const siMax = Math.max(1, ...siListe.map((x) => x.eur || 0));
  const montrerSites = Si === undefined || siListe.length >= 2;

  // 6. QUEL COMPTE VEND LE MIEUX ?
  const Co = s.comptes;
  const coListe = Co && Array.isArray(Co.liste) ? Co.liste.slice().sort((a, b) => b.n - a.n || b.eur - a.eur || (a.k < b.k ? -1 : 1)) : [];
  const coMax = Math.max(1, ...coListe.map((x) => x.n));
  const coEtat = Co === undefined ? 'lecture' : Co === null ? 'passu' : !coListe.length ? 'vide' : 'lu';
  const meilleur = Co && Co.meilleur ? coListe.find((x) => x.k === Co.meilleur) : null;
  const coRep = coEtat !== 'lu' ? null : meilleur ? meilleur.nom : coListe.length === 1 ? coListe[0].nom : tr('stq.egalite');
  const coSous = Co === null ? tr('stq.pasLu') : coEtat === 'vide' ? tr('stq.aucune') : meilleur ? tr('stq.ventes', { n: meilleur.n }) : coListe.length > 1 ? tr('stq.egaliteDit') : '';
  const coCinq = cinqEtAutres(coListe, true);

  const lignesFeuille = feuille === 'comptes' ? coListe.map((c) => ({ cle: c.k, titre: c.nom, sous: [c.site, eur(c.eur)].filter(Boolean).join(' · '), valeur: tr('stq.ventes', { n: c.n }), n: c.n }))
    : feuille === 'rapides' ? (s.rapidesTout || rListe).map((g) => ({ cle: g.k, titre: majuscules(g.titre || g.k), sous: g.n != null && g.n > g.nDelai ? tr('stq.datees', { k: g.nDelai, n: g.n }) : '',   /* (29 déc., revue) la couverture vraie : k datées sur n ventes du modèle (jamais « k/k ») */ valeur: joursTxt(g.mediane), n: g.nDelai }))
      : feuille === 'sites' ? siListe.map((x) => ({ cle: x.k, titre: x.k, sous: x.part != null ? nombre(x.part, { maximumFractionDigits: 1 }) + ' %' : '', valeur: eurSiteConnu(x) == null ? '—' : eur(x.eur), n: x.n || 0 }))
        : [];

  return (
    <div className="n-v4-col n-stq" data-arg-v4-stats="" data-sv-v4-fenetre={p}>
      <div className="n-v4-ind-seg n-stq-seg" role="radiogroup" aria-label={tr('stq.periode')} onKeyDown={clavier}>
        {PERIODES_STQ.map((q) => (
          <button key={q} type="button" role="radio" aria-checked={q === p ? 'true' : 'false'} tabIndex={q === p ? 0 : -1}
            className="n-v4-ind-seg-c" data-stq-p={q} onClick={() => choisir(q)}>{tr('stq.p.' + q)}</button>
        ))}
      </div>

      <section className="n-stq-heros" data-stq="vendu" data-stq-etat={etatDe(V, V && V.partiel)} data-stq-v={V ? cents(V.eur) : ''} data-stq-n={V ? String(V.n) : ''}
        data-stq-ecart={V && V.ecart && !V.partiel ? String(V.ecart.pct) : ''}>
        <GrandChiffre libelle={tr('stq.q.vendu')} valeur={V === undefined ? undefined : V === null ? null : vChiffre} unite={vUnite} sous={vSous} ecart={ecart}/>
        <Batons key={p} p={p} serie={s.batons} eur={eur}/>
      </section>

      <Question k="benefice" question={tr('stq.q.gagne')} reponse={bRep} sous={bSous} sous2={bSous2} etat={bEtat} onClick={s.onBenefice || null}
        attrs={{ 'data-stq-v': B ? cents(B.valeur) : '', 'data-stq-ecart': B && B.ecart ? String(B.ecart.pct) : '', 'data-stq-k': B ? String(B.k) : '', 'data-stq-n': B ? String(B.n) : '', 'data-stq-marge': M && M.marge != null ? String(M.marge) : '' }}>
        {B && B.n > 0 ? <span className="n-stq-jauge" aria-hidden="true"><i style={{ width: Math.round((B.k / B.n) * 100) + '%' }}/></span> : null}
      </Question>

      <Question k="delai" question={tr('stq.q.delai')} reponse={Dl && Dl.mediane != null ? joursTxt(Dl.mediane) : null} sous={dSous} etat={dEtat}
        onClick={rListe.length ? () => setFeuille('rapides') : null}
        attrs={{ 'data-stq-v': Dl && Dl.mediane != null ? String(Dl.mediane) : '', 'data-stq-couv': Dl ? `${Dl.k}/${Dl.n}` : '' }}/>

      <Question k="rapides" question={tr('stq.q.vite')} reponse={rEtat === 'lu' ? majuscules(rListe[0].titre) : rEtat === 'vide' ? tr('stq.pasAssezCourt') : null}
        sous={rEtat === 'lu' ? joursTxt(rListe[0].mediane) : rEtat === 'vide' ? tr('stq.pasAssez') : R === null ? tr('stq.raison.pasSu') : ''} etat={rEtat}
        onClick={rEtat === 'lu' ? () => setFeuille('rapides') : null}>
        {rEtat === 'lu' ? rListe.slice(0, 5).map((g, i) => <Rang key={g.k} k={g.k} nom={majuscules(g.titre)} valeur={joursTxt(g.mediane)} part={(g.mediane / rMax) * 100} on={i === 0}
          attrs={{ 'data-stq-rang-v': String(g.mediane), 'data-stq-rang-n': String(g.nDelai) }}/>) : null}
      </Question>

      {montrerSites ? (
        <Question k="sites" question={tr('stq.q.sites')} reponse={siListe.length ? siListe[0].k : null}
          sous={siListe.length && siListe[0].part != null ? tr('stq.part', { p: nombre(siListe[0].part, { maximumFractionDigits: 0 }) }) : ''}
          etat={Si === undefined ? 'lecture' : Si === null ? 'passu' : Si.partiel ? 'partiel' : 'lu'} onClick={siListe.length ? () => setFeuille('sites') : null}>
          {siListe.slice(0, 5).map((x, i) => <Rang key={x.k} k={x.k} nom={x.k} logo={LOGO[x.k] || null} valeur={eurSiteConnu(x) == null ? '—' : eur(x.eur)} part={((eurSiteConnu(x) || 0) / siMax) * 100} on={i === 0}
            attrs={{ 'data-stq-rang-v': eurSiteConnu(x) == null ? '' : cents(x.eur), 'data-stq-rang-n': x.n == null ? '' : String(x.n) }}/>)}
        </Question>
      ) : null}

      <Question k="comptes" question={tr('stq.q.comptes')} reponse={coRep} sous={coSous} etat={coEtat} onClick={coListe.length ? () => setFeuille('comptes') : null}>
        {coEtat === 'lu' ? <>
          {coCinq.tete.map((c) => <Rang key={c.k} k={c.k} nom={c.nom} valeur={tr('stq.ventes', { n: c.n })} part={(c.n / coMax) * 100} on={!!meilleur && c.k === meilleur.k}
            attrs={{ 'data-stq-rang-v': cents(c.eur), 'data-stq-rang-n': String(c.n) }}/>)}
          {coCinq.autres ? <Rang k="autres" nom={tr('stq.autres', { n: coCinq.autres.nb })} valeur={tr('stq.ventes', { n: coCinq.autres.n })} part={(coCinq.autres.n / coMax) * 100}
            attrs={{ 'data-stq-rang-v': cents(coCinq.autres.eur), 'data-stq-rang-n': String(coCinq.autres.n) }}/> : null}
        </> : null}
      </Question>

      <Lab>{tr('stq.plusLoin')}</Lab>
      <ListeGroupee className="n-v4a-liste n-v4a-seul" attrs={{ 'data-sv-v4-pages': '' }}>
        {s.mesChiffres ? <LigneListe titre={tr('svd.entree')} sous={tr('svd.entreeSous')} fin="chevron" onClick={s.mesChiffres} attrs={{ 'data-sv-v4-page': 'mes-chiffres', 'data-svd-entree': '' }}/> : null}
        {s.prix ? <LigneListe titre={tr('v4a.st.prix')} fin="chevron" onClick={s.prix} attrs={{ 'data-sv-v4-page': 'prix' }}/> : null}
        <LigneListe titre={tr('stats.boostRentable')} fin="chevron" onClick={s.boost || null} attrs={{ 'data-sv-v4-page': 'boost' }}/>
        {s.semaine ? <LigneListe titre={tr('v4a.st.semaine')} fin="chevron" onClick={s.semaine} attrs={{ 'data-sv-v4-page': 'semaine', 'data-ouvre-ma-semaine': '' }}/> : null}
        <LigneListe titre={tr('stq.tout')} fin="chevron" onClick={s.tout || null} attrs={{ 'data-sv-v4-page': 'comptes' }}/>
      </ListeGroupee>
      <div className="n-stq-pq"><Pourquoi>{tr('stq.pq')}</Pourquoi></div>

      <Feuille ouverte={!!feuille} onFermer={() => setFeuille('')} titre={feuille ? tr('stq.feuille.' + feuille) : ''} detente="moitie" detentes={['moitie', 'pleine']} attrs={{ 'data-stq-feuille': feuille }}>
        <ListeGroupee className="n-v4a-liste">
          {lignesFeuille.map((l) => <LigneListe key={l.cle} titre={l.titre} sous={l.sous || null} valeur={l.valeur} attrs={{ 'data-stq-ligne': l.cle, 'data-stq-ligne-n': String(l.n) }}/>)}
        </ListeGroupee>
      </Feuille>
    </div>
  );
}
export default StatsQuestions;
