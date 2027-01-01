// ══════════════════════════════════════════════════════════════════════════════
//  L'ÉCRAN « MA SEMAINE » (10 nov., lot BC)
//  Ouvert par la notification du dimanche soir (`?tab=semaine&lundi=…`), par Ma
//  journée et par Statistiques. Peu de texte, du visuel (direction artistique 6 :
//  widgets blancs, chiffres 34/800, une petite barre par jour). Les chiffres et la
//  comparaison : src/maSemaine.js (aucune règle ici, rien de calculé dans le rendu).
//  Couleur RARE (§7) : la comparaison est NEUTRE (gris, flèche) — jamais rouge ni
//  vert ; l'accent seulement sur la barre du jour ; ambre = un geste (prix d'achat).
//  « Pas su » = « — » et sa raison ; un minimum dit « au moins ».
// ══════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { montant } from './format.js';
import { raisonCourte } from './design/carteChiffres.js';
import { tr, localeCourante, langueCourante, date as dateI18n } from './i18n/index.js';
import './styles-ma-semaine.css';
import { Pourquoi } from './natif/Actions.jsx';
import './natif/refonte-onglets.css';   // (26 déc.) les onglets refaits

const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const jm = (ymd) => { const [, m, d] = String(ymd).split('-').map(Number); return { d: d === 1 ? '1er' : String(d), m: MOIS[m - 1] || '' }; };
// « 2 – 8 nov. » ; « 27 oct. – 2 nov. ».
// (17 déc., traductions) hors français, l'écriture de la langue (Intl) : « 14 Dec – 20 Dec ».
const midi = (ymd) => new Date(String(ymd) + 'T12:00:00');
const jourCourt = (ymd) => (langueCourante() === 'fr' ? `${jm(ymd).d} ${jm(ymd).m}` : dateI18n(midi(ymd), { day: 'numeric', month: 'short' }));
const initiale = (ymd, repli) => { try { return dateI18n(midi(ymd), { weekday: 'narrow' }) || repli; } catch (_) { return repli; } };
export const periodeCourte = (lundi, dimanche) => {
  if (langueCourante() !== 'fr') return `${jourCourt(lundi)} – ${jourCourt(dimanche)}`;
  const a = jm(lundi), b = jm(dimanche);
  return a.m === b.m ? `${a.d} – ${b.d} ${b.m}` : `${a.d} ${a.m} – ${b.d} ${b.m}`;
};
const cents = (v) => (v == null ? '' : String(Math.round(Number(v) * 100)));
const nFr = (n) => Number(n).toLocaleString(localeCourante());
const eur = (v) => montant(v, { centimes: 'jamais' });

const Fleche = ({ sens }) => (
  <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true" className="vrm-ms-fleche" data-sens={sens}>
    {sens === 'egal' ? <path d="M2 6h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      : <path d={sens === 'hausse' ? 'M6 10V2M2.5 5.5 6 2l3.5 3.5' : 'M6 2v8M2.5 6.5 6 10l3.5-3.5'} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>}
  </svg>
);

// La comparaison : flèche + écart, neutre. Pas comparable ⇒ rien (jamais une flèche fausse).
function Ecart({ e, t }) {
  if (!e) return <span className="vrm-ms-ecart is-vide" data-ms-ecart="" aria-hidden="true"/>;
  const v = t === 'eur' ? montant(e.delta, { centimes: 'jamais', signe: true }) : (e.delta > 0 ? '+' : '') + nFr(e.delta);
  const txt = e.sens === 'egal' ? tr('ms17.commeAvant') : tr('ms17.vsAvant', { v });
  return <span className="vrm-ms-ecart" data-ms-ecart={cents(e.delta)} data-sens={e.sens}><Fleche sens={e.sens}/>{txt}</span>;
}

// Un chiffre : sa valeur (ou « — »), « au moins » s'il manque quelque chose, la raison d'un « — ».
function Valeur({ x, t, grand = false }) {
  const vide = !x || x.valeur == null;
  const corps = vide ? '—' : t === 'eur' ? eur(x.valeur) : nFr(x.valeur);
  return (
    <b className={'vrm-ms-v' + (grand ? ' is-grand' : '') + (vide ? ' is-vide' : '')} data-ms-valeur={vide ? '' : t === 'eur' ? cents(x.valeur) : String(x.valeur)} data-partiel={x && x.partiel ? '1' : undefined}>
      {!vide && x.partiel ? <span className="vrm-ms-borne">{tr('ms17.auMoins')}</span> : null}{corps}
    </b>
  );
}
const sousDe = (x) => {
  if (!x) return '';
  if (x.valeur == null) return raisonCourte(x.raison === 'aDater' ? { ...x, raison: 'a-dater', aDater: x.nAd } : x);
  if (x.couverture) return tr('ms17.prixAchat', { c: x.couverture });
  // « envois pas notés » (colis sans geste « Colis fait ») n'est pas une source manquante : il se dit tel quel.
  if (x.partiel && x.manque && x.manque.length) return /^envois /.test(x.manque[0]) ? tr('ms17.des', { x: tr('cc.raison.nonNotes') }) : tr('ms17.sans', { x: x.manque[0] });
  return '';
};

function Widget({ cle, l, x, t, e = null, large = false, onClick = null, porte = '', sous: sousImpose = '' }) {
  const sous = sousDe(x) || sousImpose;
  const contenu = (
    <>
      <span className="vrm-ms-l">{l}</span>
      <Valeur x={x} t={t}/>
      {sous ? <small className="vrm-ms-sous" data-ms-raison={x && x.valeur == null ? '' : undefined}>{sous}</small> : null}
      {porte ? <span className="vrm-ms-porte" data-ms-porte={cle}>{porte}</span> : null}
      <Ecart e={e} t={t}/>
    </>
  );
  const attrs = { className: 'vrm-ms-w' + (large ? ' is-large' : ''), 'data-ms-chiffre': cle };
  return onClick
    ? <button type="button" {...attrs} onClick={onClick}>{contenu}</button>
    : <div {...attrs}>{contenu}</div>;
}

// (15 déc., « Bilan du dimanche », choix de Julien) LES GESTES DE LA SEMAINE : au plus trois rangées, chacune entière se
// touche et ouvre l'écran où le faire (src/gestesSemaine.js, la règle de la notification). Aucun geste ⇒ « Rien d'urgent »
// SEULEMENT si tous les faits sont lus ; sinon rien n'est dit (un fait pas su n'est pas un « rien »). Neutre : pas d'ambre
// répété, pas de reproche — un nombre en gras, le reste en clair, un chevron.
const TEXTE_GESTE = { colis: (g) => (g.auMoins ? tr('bdim.colisAuMoins', { n: g.n }) : tr('bdim.colis', { n: g.n })),
  prix: (g) => tr('bdim.prix', { n: g.n }), dorment: (g) => (g.auMoins ? tr('bdim.dormentAuMoins', { n: g.n }) : tr('bdim.dorment', { n: g.n })) };
// Les icônes de l'app (`ICON_PATHS` d'App.jsx, rendues par `Icon`, passé en `Icone`) : « euro » pour l'argent, jamais « $ ».
const ICONE_GESTE = { colis: 'box', prix: 'euro', dorment: 'sleep' };
export function GestesSemaine({ gestes, onNav, Icone = null }) {
  if (!gestes || (!gestes.liste.length && !gestes.sus)) return null;
  return (
    <section className="vrm-ms-w vrm-ms-gestes is-large" data-ms-gestes={gestes.liste.length} aria-label={tr('bdim.aria')}>
      <span className="vrm-ms-l">{tr('bdim.titre')}</span>
      {gestes.liste.length ? (
        <ol className="vrm-ms-gestes-l">
          {gestes.liste.map((g) => (
            <li key={g.id}>
              <button type="button" className="vrm-ms-geste" data-ms-geste={g.id} data-ms-geste-n={g.n} onClick={onNav ? () => onNav(g.cible) : undefined}>
                <span className="vrm-ms-geste-i" data-ms-geste-icone={ICONE_GESTE[g.id]} aria-hidden="true">{Icone ? <Icone name={ICONE_GESTE[g.id]} size={20}/> : null}</span>
                <span className="vrm-ms-geste-t">{TEXTE_GESTE[g.id](g)}</span>
                <svg width="8" height="14" viewBox="0 0 8 14" aria-hidden="true" className="vrm-ms-geste-c"><path d="M1.2 1.2 6.8 7l-5.6 5.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </li>
          ))}
        </ol>
      ) : <small className="vrm-ms-sous" data-ms-gestes-rien="">{tr('bdim.rien')}</small>}
    </section>
  );
}

// `vitesse` (10 nov., lot BM) : le widget « Vitesse d'envoi » (src/VitesseEnvoi.jsx, 30 jours), passé tel quel.
export default function MaSemaine({ M, entete = null, onSemaine, onNav, vitesse = null, Icone = null }) {
  const { chiffres: c, ecarts: e } = M;
  const max = Math.max(0, ...M.jours.map((j) => (j.valeur > 0 ? j.valeur : 0)));
  const periode = periodeCourte(M.lundi, M.dimanche);
  const brutPorte = c.brut && (c.brut.raison === 'achats' || (c.brut.n != null && c.brut.nCout != null && c.brut.nCout < c.brut.n));
  const d = M.dorment;
  // (29 déc., revue) Toutes les ventes de la semaine sur eBay : la part eBay redirait le héros et « Ventes » (le même nombre deux
  // fois) — elle ne paraît que si eBay est une PART du total (autres sites vendus, ou eBay pas lu / en partie).
  const ebayTout = !!(M.ebay && M.ebay.etat === 'su' && c.ventes && c.ventes.valeur != null && c.ventes.valeur === M.ebay.ventes
    && c.vendu && c.vendu.valeur != null && M.ebay.eur != null && Math.abs(Number(c.vendu.valeur) - Number(M.ebay.eur)) < 0.005);
  const ebayPart = !!(M.ebay && M.ebay.etat !== 'rien' && !ebayTout);
  return (
    <div className="vrm-ms" data-ma-semaine={M.lundi} data-ms-en-cours={M.enCours ? '1' : '0'}>
      {entete}
      <nav className="vrm-ms-nav" aria-label={tr('td.choisirSemaine')}>
        <button type="button" className="vrm-ms-nav-b" aria-label={tr('td.semaineAvant')} data-ms-prec={M.lundiAvant} disabled={M.premiere} onClick={() => onSemaine && onSemaine(M.lundiAvant)}>
          <svg width="9" height="15" viewBox="0 0 8 14" aria-hidden="true"><path d="M6.8 1.2 1.2 7l5.6 5.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        <div className="vrm-ms-quand">
          <b data-ms-periode={periode}>{M.enCours ? tr('ms17.cetteSemaine') : periode}</b>
          <span>{M.enCours ? periode : (langueCourante() === 'fr' ? M.titre : tr('ms17.semaineDu', { d: jourCourt(M.lundi) }))}</span>
        </div>
        <button type="button" className="vrm-ms-nav-b" aria-label={tr('td.semaineApres')} data-ms-suiv={M.lundiApres || ''} disabled={!M.lundiApres} onClick={() => M.lundiApres && onSemaine && onSemaine(M.lundiApres)}>
          <svg width="9" height="15" viewBox="0 0 8 14" aria-hidden="true"><path d="M1.2 1.2 6.8 7l-5.6 5.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
      </nav>

      <section className="vrm-ms-w vrm-ms-hero" data-ms-chiffre="vendu" aria-label={tr('v4.vendu.semaine')}>
        <span className="vrm-ms-l">{tr('ms17.vendu')}</span>
        <Valeur x={c.vendu} t="eur" grand/>
        {sousDe(c.vendu) ? <small className="vrm-ms-sous">{sousDe(c.vendu)}</small> : null}
        <Ecart e={e.vendu} t="eur"/>
        <ol className="vrm-ms-barres" aria-label={tr('td.venduJour')}>
          {M.jours.map((j) => (
            <li key={j.iso} className="vrm-ms-jour" data-ms-jour={j.iso} data-futur={j.futur ? '' : undefined} data-auj={j.aujourdhui ? '' : undefined}
              data-ms-jour-valeur={j.valeur == null ? '' : cents(j.valeur)}
              title={j.futur ? undefined : `${initiale(j.iso, j.lettre)} ${langueCourante() === 'fr' ? jm(j.iso).d : jourCourt(j.iso)} · ${j.valeur == null ? '—' : eur(j.valeur)}`}>
              <b className="ro-ms-n" aria-hidden="true" style={{ '--h': j.valeur > 0 && max > 0 ? (0.08 + 0.92 * j.valeur / max).toFixed(3) : 0 }}>{j.futur ? '' : j.valeur == null ? '—' : j.valeur > 0 ? eur(j.valeur) : ''}</b>
              <i className="vrm-ms-barre" aria-hidden="true" style={{ '--h': j.valeur > 0 && max > 0 ? (0.08 + 0.92 * j.valeur / max).toFixed(3) : 0 }}/>
              <span aria-hidden="true">{initiale(j.iso, j.lettre)}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="vrm-ms-grille">
        <Widget cle="ventes" l={tr('ms17.ventes')} x={c.ventes} t="n" e={e.ventes} onClick={onNav ? () => onNav('cat_ventes') : null}/>
        <Widget cle="brut" l={tr('ms17.brut')} x={c.brut} t="eur" e={e.brut}
          porte={brutPorte ? tr('ms17.saisirPrix') : ''} onClick={onNav ? () => onNav('cat_ventes') : null}/>
        <Widget cle="recu" l={tr('ms17.recu')} x={c.recu} t="eur" e={e.recu} onClick={onNav ? () => onNav(c.recu && c.recu.valeur != null ? 'compta' : 'cat_ventes') : null}/>
        <Widget cle="colis" l={tr('ms17.colis')} x={c.colis} t="n" e={e.colis} onClick={onNav ? () => onNav('cat_bord') : null}/>
        {/* (15 déc., relecture) Le nombre qui dort n'a qu'UNE place : la rangée « N articles qui dorment » de « Pour la
            semaine » quand elle est là (elle ouvre Annonces), sinon cette tuile (« — », 0, ou une semaine ancienne). */}
        {M.gestes && M.gestes.liste.some((g) => g.id === 'dorment') ? null : <Widget cle="dorment" l={tr('ms17.dorment')} large t="n"
          x={d.etat === 'su' ? { valeur: d.n, partiel: d.auMoins, manque: [] } : { valeur: null, hors: tr('ms17.ouvreAnnonces') }}
          sous={tr('ms17.depuis30')}
          onClick={onNav ? () => onNav('annonces') : null}/>}
        {/* (15 déc., « Bilan du dimanche ») vendu, bénéfice brut, ce qui dort… puis les gestes de la semaine. */}
        <GestesSemaine gestes={M.gestes} onNav={onNav} Icone={Icone}/>
        {ebayPart ? (
          // (9 déc.) La part eBay : seulement s'il y a des ventes eBay cette semaine (ou si eBay n'a pas été lu).
          <Widget cle="ebay" l={tr('eimp.semaine.titre')} t="eur" large
            x={M.ebay.etat === 'pas-su' || M.ebay.eur == null ? { valeur: null, hors: tr('eimp.semaine.pasLu') } : { valeur: M.ebay.eur, partiel: M.ebay.etat === 'partiel', manque: [] }}
            sous={M.ebay.etat === 'pas-su' ? tr('eimp.semaine.pasLu')
              : tr('eimp.semaine.ventes', { n: M.ebay.ventes }) + (M.ebay.sansMontant ? ' · ' + tr('eimp.semaine.frais', { n: M.ebay.sansMontant }) : '')}
            onClick={onNav ? () => onNav('cat_ventes') : null}/>
        ) : null}
        {/* (16 nov., satisfaction-clients, point 6) L'argent à venir (aujourd'hui, semaine en cours seulement) et le
            temps gagné (estimation du calculateur sur SES ventes de la semaine). */}
        {M.aVenir ? <Widget cle="avenir" l={tr('satisf.semaine.aVenir')} x={M.aVenir} t="eur" onClick={onNav ? () => onNav('compta') : null}/> : null}
        {M.temps ? <div className="vrm-ms-w" data-ms-chiffre="temps">
          <span className="vrm-ms-l">{tr('satisf.semaine.temps')}</span>
          <b className={'vrm-ms-v' + (M.temps.valeur == null ? ' is-vide' : '')} data-ms-valeur={M.temps.valeur == null ? '' : String(M.temps.valeur)} data-partiel={M.temps.partiel ? '1' : undefined}>
            {M.temps.valeur == null ? '—' : <>{M.temps.partiel ? <span className="vrm-ms-borne">{tr('ms17.auMoins')}</span> : null}{tr('satisf.semaine.min', { n: M.temps.valeur })}</>}
          </b>
          <small className="vrm-ms-sous">{tr('satisf.semaine.estimation')}</small>
        </div> : null}
        {vitesse}
      </div>
      <Pourquoi attrs={{ 'data-ms-pourquoi': '' }}>
        <p className="vrm-ms-pied">{tr('ms17.pied')}</p>
        {ebayPart ? <p className="vrm-ms-pied" data-ms-ebay-hors="">{tr('eimp.semaine.hors')}</p> : null}
      </Pourquoi>
    </div>
  );
}
