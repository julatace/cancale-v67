// ═══════════════════════════════════════════════════════════════════════════
// « CE QUI RAPPORTE LE PLUS » — la carte de Statistiques (3 novembre)
// ═══════════════════════════════════════════════════════════════════════════
// Un classement segmenté (Modèle · Marque · Taille · Compte · Site) des ventes
// finalisées de la PÉRIODE choisie : bénéfice brut total et moyen, marge, nombre
// vendu, temps pour vendre en mots, et la couverture (« prix d'achat connus
// 32/38 »). Toucher une ligne ouvre les articles concernés. Rien n'est calculé
// ici : tout vient de `classementRapporte` (src/ceQuiRapporte.js).
// Chaque nombre rendu porte son attribut (centimes, '' = « — ») pour le banc.
import React from 'react';
import { AXES_RAPPORTE, classementRapporte, phraseMoitie } from '../ceQuiRapporte.js';
import { tr, localeCourante } from '../i18n/index.js';
import { Carte, Segmente as NSegmente } from '../natif/index.js';

const cents = (v) => (v == null ? '' : String(Math.round(Number(v) * 100)));
const VISIBLES = 6;

export default function CeQuiRapporte({ lignes, fmt, etat }) {
  const [axe, setAxe] = React.useState(() => { try { const v = localStorage.getItem('vrm_cr_axe'); return AXES_RAPPORTE[v] ? v : 'modele'; } catch (_) { return 'modele'; } });
  const [ouvert, setOuvert] = React.useState(null);
  const [tout, setTout] = React.useState(false);
  const choisir = (v) => { setAxe(v); setOuvert(null); setTout(false); try { localStorage.setItem('vrm_cr_axe', v); } catch (_) {} };
  const C = React.useMemo(() => (Array.isArray(lignes) ? classementRapporte(lignes, axe) : null), [lignes, axe]);
  const pl = (n, s, p) => `${n} ${n > 1 ? (p || s + 's') : s}`;
  const jour = (ts) => new Date(ts).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' });
  const montant = (v) => (v == null ? '—' : fmt(v));

  let corps;
  if (!C) corps = <div className="vrm-cr-vide" data-cr-etat={etat || 'passu'}>—</div>;
  else if (!C.groupes.length) corps = <div className="vrm-cr-vide" data-cr-etat="lu" data-cr-n="0">Aucune vente finalisée sur la période.</div>;
  else {
    const vus = tout ? C.groupes : C.groupes.slice(0, VISIBLES);
    const maxBrut = Math.max(0, ...C.groupes.map((g) => (g.brut == null ? 0 : Number(g.brut) || 0)));
    corps = (
      <ol className="vrm-cr-liste" data-cr-etat="lu">
        {vus.map((g, rang) => {
          const ouv = ouvert === g.k;
          const phrase = phraseMoitie(g.mediane);
          return (
            <li key={g.k || '_autres'} className="vrm-cr-item" data-cr-ligne={g.k || 'autres'} data-n={g.n} data-ncout={g.nCout} data-brut={cents(g.brut)}
              data-moyen={cents(g.moyen)} data-marge={g.marge == null ? '' : g.marge} data-mediane={g.mediane == null ? '' : g.mediane} data-ndelai={g.nDelai} data-ouvert={ouv ? '1' : undefined}
              data-benef-notion="apres-frais" data-reste={cents(g.resteMoyen)} data-nnet={g.nNet} data-jours-moyen={g.joursMoyen == null ? '' : g.joursMoyen}>
              {/* (14 déc., ordi-sobre — Julien : « ça pue la merde ») UNE ligne grise sous le nom (vendus · la moitié en N j) et une barre
                  sobre (le brut, à l'échelle du premier) ; la moyenne, la marge, le reste et les jours en ligne s'ouvrent au toucher, avec les
                  articles. Les mêmes nombres, la même règle (`classementRapporte`) : rien n'est recalculé. */}
              <button type="button" className="vrm-cr-ligne os-cr-ligne" aria-expanded={ouv} onClick={() => setOuvert(ouv ? null : g.k)}>
                <span className="vrm-cr-rang">{rang + 1}</span>
                <span className="vrm-cr-centre">
                  <span className="vrm-cr-nom">{g.nom}</span>
                  <span className="vrm-cr-sous os-cr-sous">
                    <span className="vrm-cr-bloc">{tr('ad.cr.vendus', { n: g.n })}</span>
                    {g.mediane != null && isFinite(g.mediane) ? <> · <span className="vrm-cr-bloc vrm-cr-delai" title={phrase}>{g.mediane < 1 ? tr('ad.cr.moitieJour') : tr('ad.cr.moitie', { j: Math.floor(g.mediane) + 1 })}</span></> : null}
                  </span>
                  {g.brut != null && maxBrut > 0 ? <span className="os-cr-barre" aria-hidden="true"><span style={{ width: `${Math.max(3, Math.min(100, (Math.max(0, g.brut) / maxBrut) * 100))}%` }}/></span> : null}
                </span>
                <span className="vrm-cr-droite">
                  <span className="vrm-cr-brut" data-vide={g.brut == null ? '1' : undefined}>{montant(g.brut)}</span>
                  {g.nCout < g.n ? <span className="vrm-cr-couv" data-cr-couv-ligne={`${g.nCout}/${g.n}`}>{g.nCout}/{g.n}</span> : null}
                </span>
              </button>
              {ouv ? (
                <dl className="os-cr-detail" data-cr-detail="">
                  {g.moyen != null ? <div><dt>{tr('ad.cr.moyenne')}</dt><dd>{fmt(g.moyen)}</dd></div> : null}
                  {g.marge != null ? <div><dt>{tr('ad.cr.marge')}</dt><dd>{String(g.marge).replace('.', ',')}&nbsp;%</dd></div> : null}
                  {/* (16 nov., lot aide-decision) La rentabilité RÉELLE : ce qui reste par vente (après achat et frais notés, emballage
                      compris s'il est saisi) et les jours MOYENS en ligne — avec leur couverture. */}
                  <div className="vrm-cr-reste" data-cr-reste="" data-cr-regle-reste="" title={tr('ad.reste.regle')}>
                    <dt>{tr('ad.cr.reste')}</dt>
                    <dd>{g.resteMoyen == null ? '—' : fmt(g.resteMoyen)}{g.resteMoyen != null && g.nNet < g.n ? <> <span className="vrm-cr-bloc" data-cr-reste-couv={`${g.nNet}/${g.n}`}>{tr('ad.reste.couv', { n: g.nNet, total: g.n })}</span></> : null}</dd>
                  </div>
                  {g.joursMoyen != null ? <div><dt>{tr('ad.cr.enLigne')}</dt><dd>{tr('ad.cr.jours', { n: Math.round(g.joursMoyen) })}</dd></div> : null}
                </dl>
              ) : null}
              {ouv && (
                <ul className="vrm-cr-articles" data-cr-articles={g.lignes.length}>
                  {g.lignes.map((i) => {
                    const l = lignes[i];
                    const connu = l.achat != null && String(l.achat).trim() !== '' && isFinite(Number(l.achat));
                    const brut = connu ? (Math.round(Number(l.eur) * 100) - Math.round(Number(l.achat) * 100)) / 100 : null;
                    return (
                      <li key={`${l.plateforme}|${l.id}|${i}`} className="vrm-cr-article" data-cr-article={l.id} data-brut={cents(brut)}>
                        <span className="vrm-cr-article-titre">{l.titre || l.plateforme}</span>
                        <span className="vrm-cr-article-sous">{jour(l.ts)} · {l.plateforme === 'Vinted' ? (l.compte || 'Vinted') : l.plateforme} · {fmt(l.eur)}</span>
                        <span className="vrm-cr-article-brut" data-vide={brut == null ? '1' : undefined}>{brut == null ? '—' : fmt(brut)}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
        {C.groupes.length > VISIBLES && (
          <li className="vrm-cr-plus"><button type="button" className="vrm-lien-action" data-cr-tout={tout ? '1' : '0'} onClick={() => setTout(!tout)}>{tout ? 'Moins' : `Tout voir (${C.groupes.length})`}</button></li>
        )}
      </ol>
    );
  }
  // (5 nov., chantier F, revue 2.25) Rien à classer sur la période : la carte se replie en
  // une ligne (son titre, la raison) — le choix « Modèle · Marque… » ne sert à rien à vide.
  if (!C || !C.groupes.length) {
    return (
      <section className="vrm-cr vrm-sv-carte vrm-sv-repliee" data-stats-carte="sv-rapporte" data-sv-repliee="" data-cr-axe={axe} data-cr-n={C ? C.n : ''} data-cr-ncout={C ? C.nCout : ''} data-cr-ecartees={C ? C.ecartees : ''}>
        <h2 className="vrm-sv-repliee-titre">Ce qui rapporte le plus</h2>
        <span className="vrm-sv-repliee-raison vrm-cr-vide" data-cr-etat={C ? 'lu' : (etat || 'passu')} data-cr-n={C ? '0' : undefined}>{C ? 'Aucune vente finalisée sur la période.' : etat === 'encours' ? 'Lecture en cours…' : 'Tes ventes ne sont pas encore lues.'}</span>
      </section>
    );
  }
  // (14 déc., ordi-sobre) La carte au langage du téléphone : `Carte` natif (titre à gauche, la couverture en une ligne grise), le
  // segmenté partagé (src/natif/Segmente.jsx, rail sobre), puis le classement.
  return (
    <Carte className="os-cr" titre={tr('gr.meilleurs')}
      sousTitre={C && C.n > 0 ? <span className="vrm-cr-note" data-cr-couv={`${C.nCout}/${C.n}`}>prix d’achat connus {C.nCout}/{C.n}</span> : ''}
      attrs={{ 'data-stats-carte': 'sv-rapporte', 'data-cr-axe': axe, 'data-cr-n': C ? C.n : '', 'data-cr-ncout': C ? C.nCout : '', 'data-cr-ecartees': C ? C.ecartees : '' }}>
      <div className="os-cr-axes"><NSegmente libelle={tr('gp.cl.metrique')} valeur={axe} onChange={choisir}
        options={Object.entries(AXES_RAPPORTE).map(([v, l]) => ({ cle: v, libelle: l, attrs: { 'data-cr-choix': v } }))}/></div>
      {corps}
    </Carte>
  );
}
