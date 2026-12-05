// ════════════════════════════════════════════════════════════════════════════
//  STATISTIQUES · APERÇU (5 déc., Argent lisible). Julien (5 déc., capture iPhone) : « toujours des statistiques de merde et
//  incompréhensibles visuellement ». Ici, d'un coup d'œil : le vendu mois par mois (barres), d'où vient l'argent (anneau par
//  site) et quel compte vend (barres par compte). Trois graphiques, une phrase chacun ; rien d'autre.
//  AUCUNE règle ici : les six mois arrivent de src/aujourdhui/StatsBranche.jsx (`valeurSel('vendu')`, la règle et la couverture
//  d'Argent · Mois) ; les sites et les comptes du modèle `statsFenetre` (`M.plateformes`, `M.comptes`, la période choisie).
//  Pas su ⇒ « — » et UNE phrase qui dit quoi faire ; une carte sans aucune donnée n'est pas montrée ; un minimum dit « au moins ».
//  Chaque nombre porte un data-sa-* (centimes, '' = pas su) : les bancs lisent les nombres, jamais un libellé.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre, localeCourante } from '../../i18n/index.js';
import { Colonne, Carte, Vide, Bouton, Faits, Fait } from '../index.js';

const cents = (x) => (x == null || !Number.isFinite(Number(x)) ? '' : String(Math.round(Number(x) * 100)));
const nomMois = (t, forme = 'long') => { try { return new Date(t).toLocaleDateString(localeCourante(), { month: forme }); } catch (_) { return ''; } };

// L'anneau : chaque part est un arc (stroke-dasharray) de la même couleur que sa pastille (graphe.css, `data-n-ton`).
function Anneau({ parts, libelle, centre }) {
  const total = parts.reduce((t, p) => t + p.v, 0);
  const R = 42, C = 2 * Math.PI * R;
  let debut = 0;
  return (
    <svg className="n-sa-anneau" viewBox="0 0 100 100" role="img" aria-label={libelle} focusable="false">
      <circle className="n-sa-anneau-piste" cx="50" cy="50" r={R}/>
      {total > 0 ? parts.map((p) => {
        const l = (p.v / total) * C; const ecart = parts.length > 1 ? Math.min(1.2, l / 3) : 0;
        const arc = <circle key={p.cle} className="n-sa-arc" data-n-ton={String(p.ton)} cx="50" cy="50" r={R} strokeDasharray={`${Math.max(0, l - ecart)} ${C}`} strokeDashoffset={-debut} transform="rotate(-90 50 50)"/>;
        debut += l; return arc;
      }) : null}
      {centre ? <text className="n-sa-anneau-centre" x="50" y="50" textAnchor="middle" dominantBaseline="central">{centre}</text> : null}
    </svg>
  );
}

// Les parts arrondies ferment à 100 % (la dernière prend le reste), comme `Repartition`.
const enPct = (parts) => { const t = parts.reduce((s, p) => s + p.v, 0); let c = 0; return parts.map((p, k) => { const x = t > 0 ? (k === parts.length - 1 ? Math.max(0, 100 - c) : Math.round((p.v / t) * 100)) : 0; c += x; return { ...p, pct: x }; }); };

export default function StatsApercu({ apercu, M = null, etats = {}, montant = (x) => String(x), sur = '', f = '30', onNav = null, Icon = null }) {
  const lecture = (etats.ventes || 'encours') === 'encours' || apercu === undefined;
  // Rien de lu : UNE phrase et le geste qui l'obtient (jamais trois cartes de « — »).
  if (!lecture && (etats.ventes === 'passu' || apercu === null)) {
    return <Colonne pleine><div className="n-sa-vide" data-sa-vide="ventes"><Vide phrase={tr('sa.vide.phrase')} detail={tr('sa.vide.detail')}
      action={onNav ? <Bouton variante="teinte" icone={Icon ? <Icon name="link" size={20}/> : null} attrs={{ 'data-sa-geste': 'relier' }} onClick={() => onNav('vintedaccounts')}>{tr('sa.vide.geste')}</Bouton> : null}/></div></Colonne>;
  }
  const M6 = apercu && Array.isArray(apercu.mois6) ? apercu.mois6 : [];
  const max6 = Math.max(0, ...M6.map((x) => (x.v > 0 ? x.v : 0)));
  // Au-dessus d'une barre : le montant entier, sans centimes (« 3 864 € », la même mise en forme que le reste d'Argent).
  const montantCourt = (v) => montant(Math.round(v));
  const auMoins = (x) => (x.partiel ? tr('journee.moins') + ' ' : '');
  const sites = M && Array.isArray(M.plateformes) ? M.plateformes.filter((x) => x && x.v != null && x.v > 0).map((x, i) => ({ cle: x.cle, nom: x.nom, v: Number(x.v), vp: !!x.vp, n: x.n, ton: Math.min(5, i + 1) })) : null;
  const comptes = M && Array.isArray(M.comptes) ? M.comptes.filter((x) => x && x.v != null && x.v > 0).slice(0, 6) : null;
  const maxC = comptes && comptes.length ? Math.max(...comptes.map((x) => Number(x.v))) : 0;
  const S = sites ? enPct(sites) : [];
  const tete = S.length ? S[0] : null;
  return (
    <>
      {/* 0. (5 déc.) « En bref », sur la FENÊTRE choisie (la même que le héros) : ventes, panier moyen, marge connue — les chiffres du
          modèle `statsFenetre` (les mêmes que « Finances »). Pas su ⇒ « — » et sa raison ; la marge dit sa couverture (« k sur n »). */}
      {(() => {
        const C = M ? M.chiffres : null, Mg = M && M.releve ? M.releve.marge : null;
        const tuile = (k, lib, v, detail, attr) => <Fait libelle={lib} valeur={v} detail={detail} attrs={{ 'data-sa-tuile': k, 'data-sa-tuile-v': attr, 'data-sa-fenetre': f }}/>;
        return (
          <Colonne pleine>
            <Carte attrs={{ 'data-sa-bloc': 'bref', 'aria-busy': lecture ? 'true' : undefined }}>
              <Faits colonnes={3}>
                {tuile('ventes', tr('v2.stats.ventes'), C && C.ventes.valeur != null ? (C.ventes.partiel ? tr('journee.moins') + ' ' : '') + nombre(C.ventes.valeur) : null,
                  C && C.ventes.valeur == null ? (C.ventes.note || tr('v2.jour.pasSu')) : '', C && C.ventes.valeur != null ? String(C.ventes.valeur) : '')}
                {tuile('panier', tr('v2.stats.panier'), C && C.panier.valeur != null ? montant(C.panier.valeur) : null,
                  !C ? '' : C.panier.valeur != null ? '' : C.panier.note === 'aucune' ? tr('v2.stats.aucune') : C.panier.note === 'partiel' ? tr('v2.stats.pasTout') : (C.panier.note || ''), C ? cents(C.panier.valeur) : '')}
                {tuile('marge', tr('v2.st.marge.pct'), Mg && Mg.pct != null ? nombre(Mg.pct) + ' %' : null,
                  Mg && Mg.pct != null ? tr('v2.st.marge.sur', { k: nombre(Mg.nCout), n: nombre(Mg.n) }) : tr('v2.st.raison.achats'), Mg && Mg.pct != null ? String(Mg.pct) : '')}
              </Faits>
            </Carte>
          </Colonne>
        );
      })()}
      {/* 1. Le vendu mois par mois : six barres ; toucher une barre dit son mois et son montant. */}
      <Colonne pleine>
        <Carte titre={tr('sa.mois.titre')} attrs={{ 'data-sa-bloc': 'mois', 'aria-busy': lecture ? 'true' : undefined, 'data-sa-mois6': M6.map((x) => cents(x.v)).join(','), 'data-sa-n-sites': sites ? String(sites.length) : '' }}>
          {M6.some((x) => x.v != null) ? <>
            {/* Six barres hautes, chaque montant ÉCRIT au-dessus de sa barre (plus de « touche pour lire ») ; le mois en cours à
                l'accent ; un mois pas su = « — » et une piste vide, jamais une barre à zéro inventée. */}
            <ol className="n-sa-m6" aria-label={tr('sa.mois.titre')}>
              {M6.map((x) => { const h = x.v > 0 && max6 > 0 ? Math.max(4, Math.round((x.v / max6) * 100)) : 0;
                return (
                  <li key={x.cle} className="n-sa-m6-col" data-sa-m6={x.cle} data-sa-m6-v={cents(x.v)} data-courant={x.courant ? '1' : undefined} data-partiel={x.partiel ? '1' : undefined}>
                    <span className="n-sa-m6-v">{x.v == null ? '—' : auMoins(x) + montantCourt(x.v)}</span>
                    <span className="n-sa-m6-piste" aria-hidden="true"><span className="n-sa-m6-plein" style={{ height: h + '%' }}/></span>
                    <span className="n-sa-m6-nom">{nomMois(x.de, 'short').replace('.', '')}</span>
                  </li>
                ); })}
            </ol>
            <p className="n-sa-note">{tr('sa.mois.note')}</p>
          </> : <p className="n-sa-note" data-sa-raison="mois">{lecture ? tr('v2.jour.lecture') : tr('sa.mois.vide')}</p>}
        </Carte>
      </Colonne>
      {/* 2. D'où vient l'argent : l'anneau par site (la période choisie). Une seule plateforme ⇒ la phrase, pas d'anneau. */}
      {/* Un seul site : la carte redirait le héros (« 100 % ») — elle ne se montre qu'à partir de deux sites. */}
      {sites && sites.length > 1 ? (
        <Colonne>
          <Carte titre={tr('sa.sites.titre')} sousTitre={sur} attrs={{ 'data-sa-bloc': 'sites', 'data-sa-sites': S.map((x) => `${x.cle}:${cents(x.v)}:${x.pct}`).join(',') }}>
            <div className="n-sa-repart">
              {<Anneau parts={S} libelle={S.map((x) => `${x.nom} ${x.pct} %`).join(', ')} centre={tete ? `${tete.pct} %` : ''}/>}
              <ul className="n-sa-legende">
                {S.map((x) => (
                  <li key={x.cle} className="n-sa-legende-ligne" data-sa-site={x.cle} data-sa-v={cents(x.v)} data-sa-pct={String(x.pct)}>
                    <span className="n-sa-pastille" data-n-ton={String(x.ton)} aria-hidden="true"/>
                    <span className="n-sa-nom">{x.nom}</span>
                    <span className="n-sa-v">{(x.vp ? tr('journee.moins') + ' ' : '') + montant(x.v)}</span>
                    <span className="n-sa-pct">{x.pct} %</span>
                  </li>
                ))}
              </ul>
            </div>
          </Carte>
        </Colonne>
      ) : null}
      {/* 3. Quel compte vend : une barre par compte, à l'échelle du meilleur. */}
      {comptes && comptes.length ? (
        <Colonne>
          <Carte titre={tr('sa.comptes.titre')} sousTitre={sur} attrs={{ 'data-sa-bloc': 'comptes', 'data-sa-comptes': comptes.map((x) => `${x.cle}:${cents(x.v)}`).join(',') }}>
            <ul className="n-sa-comptes">
              {comptes.map((x) => (
                <li key={x.cle} className="n-sa-compte" data-sa-compte={x.cle} data-sa-v={cents(x.v)}>
                  <span className="n-sa-compte-tete"><span className="n-sa-nom">{x.nom}</span>
                    <span className="n-sa-v">{(x.vp ? tr('journee.moins') + ' ' : '') + montant(x.v)}</span></span>
                  <span className="n-sa-piste" aria-hidden="true"><span className="n-sa-plein" style={{ width: (maxC > 0 ? Math.max(2, (Number(x.v) / maxC) * 100) : 0).toFixed(1) + '%' }}/></span>
                  {x.n != null ? <span className="n-sa-sous">{tr('v2.comptes.ventes', { n: x.n, v: nombre(x.n) })}</span> : null}
                </li>
              ))}
            </ul>
          </Carte>
        </Colonne>
      ) : null}
    </>
  );
}
