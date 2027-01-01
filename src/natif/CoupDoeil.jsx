// ════════════════════════════════════════════════════════════════════════════
//  « TOUS TES COMPTES — EN UN COUP D'ŒIL » (31 déc. 2026, stats-simples) — l'écran Statistiques de l'app, en tête.
//  Julien : « des statistiques simples : la valeur du stock que j'ai retiré, combien ça a coûté, combien de stocks, d'argent arrivent » ;
//  « bien mettre en avant que VRM fait les statistiques de tous les comptes Vinted qu'on a, c'est bien global ».
//  AUCUN CALCUL ICI : chaque nombre vient de `coupDoeil` (src/coupDoeil.js) sur les publications de leurs propriétaires. Une tuile =
//  un gros chiffre, un mot, une ligne (nombre · couverture) ; la toucher montre la part de CHAQUE compte, « Pourquoi ? » et la liste.
//  Pas su ⇒ « — » et la raison. « au moins » quand un prix manque, le manque nommé (« 9/12 avec prix »). Vendu et Bénéfice : les tuiles
//  de la vitrine juste dessous (jamais deux fois le même nombre sur l'écran).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { coupDoeil, valeurTuile, couvertureTuile } from '../coupDoeil.js';
import { CLE_STATS_ACHATS } from '../achats/statsAchatsLigne.js';
import { AvatarCompte } from './CompteV4.jsx';
import { useCalcul } from '../calculs/useCalcul.js';   // (31 déc., revue) ce qui manque se calcule seul
import { ComptesPasLus } from '../calculs/ComptesPasLus.jsx';
import './coup-doeil.css';

const lire = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
const eur = (c) => (c == null ? '—' : (c / 100).toLocaleString(localeCourante(), { style: 'currency', currency: 'EUR', maximumFractionDigits: Math.abs(c) >= 100000 ? 0 : 2 }));
const NOMS_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire', hors: '' };
// La liste que chaque tuile ouvre (l'écran qui la possède) ; null = aucune liste.
const LISTE = { recupere: 'achats', retirer: 'achats', route: 'achats', aVenir: 'aVenir', stock: 'vinted_annonces', achats: 'achats' };

function unite(t) {
  const n = t.n || 0;
  if (t.cle === 'retirer') return tr('cg.n.colis', { n });
  if (t.cle === 'aVenir') return tr('cg.n.ventes', { n });
  if (t.cle === 'achats') return tr('cg.n.achats', { n });
  return tr('cg.n.articles', { n });
}
// La ligne sous le chiffre : le nombre, la couverture (« k/m avec prix »), et pour le stock le prix affiché.
// Ce que l'instance cachée sait lire (src/calculs/fond.js) : pendant qu'elle travaille, la case le dit au lieu d'envoyer sur un autre écran.
// (31 déc., revue n° 19) DEUX GROUPES NOMMÉS : ce que tu achètes, l'argent. Dans « Mes achats », la première ligne suit la période choisie,
// la seconde dit l'état d'aujourd'hui (« en ce moment » quand la période choisie est passée).
const GROUPES = [['achats', ['achats', 'recupere', 'route', 'retirer']], ['argent', ['aVenir', 'stock']]];
const MAINTENANT = new Set(['route', 'retirer', 'aVenir', 'stock']);
const CALCULE = new Set(['achatsPasLus', 'aucuneEtape', 'stockPasLu', 'stockAncien']);
function sousLigne(t, calcule = false) {
  if (t.etat !== 'lu') return tr('cg.r.' + (calcule && CALCULE.has(t.raison) ? 'calcul' : t.raison));
  const morceaux = [unite(t)];
  const cv = couvertureTuile(t);
  if (cv && t.n > 0) morceaux.push(tr('cg.avecPrix', { k: cv.k, m: cv.m }));
  if (t.cle === 'stock' && t.prix != null) morceaux.push(tr('cg.affiche', { v: (t.prixAuMoins ? tr('cg.auMoins') + ' ' : '') + eur(t.prix) }));
  return morceaux.join(' · ');
}

export function CoupDoeil({ b, ecarte = null, aVenir, onGo = null, nomPeriode = '', pasLus = [] }) {
  const [tick, setTick] = React.useState(0);
  const [ouvert, setOuvert] = React.useState('');
  const calcul = useCalcul();
  React.useEffect(() => {
    const f = (e) => { const k = e && e.detail && e.detail.k; if (!k || [CLE_STATS_ACHATS, 'vrm_colis_retirer', 'vrm_stats_stock', 'vinted_accounts'].includes(k)) setTick((x) => x + 1); };
    window.addEventListener('vrm:save', f); window.addEventListener('vrm:stats-achats', f); window.addEventListener('vrm:colis', f);
    return () => { window.removeEventListener('vrm:save', f); window.removeEventListener('vrm:stats-achats', f); window.removeEventListener('vrm:colis', f); };
  }, []);
  const comptes = React.useMemo(() => { const a = lire('vinted_accounts'); return Array.isArray(a) ? a.filter((x) => x && x.vinted_user_id != null).map((x) => ({ uid: String(x.vinted_user_id), login: String(x.login || x.vinted_user_id), site: 'vinted', photo: x.photo || x.avatar || '' })) : []; }, [tick]); // eslint-disable-line react-hooks/exhaustive-deps
  // LES COMPTES CHOISIS (la règle de Statistiques, `useCompteEcarte`) : un compte Vinted écarté n'entre dans aucun total.
  const garde = React.useMemo(() => {
    const uidDe = new Map(comptes.map((c) => [c.login, c.uid]));
    const g = (site, compte) => !(site === 'vinted' && ecarte && ecarte(uidDe.get(compte) || compte));
    return g;
  }, [comptes, ecarte]);
  const C = React.useMemo(() => {
    const achats = lire(CLE_STATS_ACHATS), retirer = lire('vrm_colis_retirer'), stock = lire('vrm_stats_stock');
    return coupDoeil({ achats, retirer, aVenir, stock: stock && stock.dort ? stock : null, de: b.de, a: b.a, garde, comptes });
  }, [b.de, b.a, garde, aVenir, comptes, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const passee = Number(b.a) < Date.now();   // une période finie : les cases « en ce moment » le disent
  // (1er janv. 2027) Une tuile pas encore lue mène DIRECTEMENT à la liste qui la lit (« Ouvre Achats » se touche).
  const T = C.tuiles, choisie = T.find((t) => t.cle === ouvert) || null;
  const nomPart = (p) => (p.cle === '_sans' ? tr('cg.sansAchat') : [p.compte || NOMS_SITE[p.site] || '—', p.site && p.site !== 'vinted' && p.compte ? NOMS_SITE[p.site] : ''].filter(Boolean).join(' · '));
  const versListe = (k) => { const l = LISTE[k]; if (!l) return null; if (l === 'aVenir') return () => { try { window.dispatchEvent(new CustomEvent('vrm:argent-a-venir')); } catch (_) {} }; return onGo ? () => onGo(l) : null; };
  return (
    <section className="n-cg" data-cg="" data-cg-de={b.de} data-cg-a={b.a} aria-labelledby="n-cg-titre">
      <header className="n-cg-tete">
        <div className="n-cg-titre-l">
          <h2 id="n-cg-titre">{tr('cg.titre')}</h2>
          {nomPeriode ? <span className="n-cg-periode">{nomPeriode}</span> : null}
        </div>
        <div className="n-cg-comptes" data-cg-comptes={C.comptes.length}>
          <span className="n-cg-avatars" aria-hidden="true">{C.comptes.slice(0, 5).map((c) => <span key={c.uid} className="n-cg-av"><AvatarCompte compte={{ uid: c.uid, login: c.login, site: 'vinted' }} taille={24} site={false}/></span>)}</span>
          <span>{C.comptes.length ? tr('cg.comptes', { n: C.comptes.length }) : tr('cg.aucunCompte')}</span>
        </div>
      </header>
      {GROUPES.map(([g, cles]) => <div key={g} className="n-cg-groupe" data-cg-groupe={g}>
        <h3>{tr('cg.g.' + g)}</h3>
        <div className="n-cg-grille" role="list" aria-label={tr('cg.g.' + g)}>
          {cles.map((k) => T.find((t) => t.cle === k)).filter(Boolean).map((t) => {
            const v = valeurTuile(t);
            return (
              <button key={t.cle} type="button" role="listitem" className="n-cg-tuile" data-cg-tuile={t.cle} data-cg-etat={t.etat} data-cg-c={v ? String(v.c) : ''} data-cg-n={t.n == null ? '' : String(t.n)}
                data-cg-au-moins={v && v.auMoins ? '1' : '0'} data-cg-k={t.k == null ? '' : String(t.k)} data-cg-m={t.m == null ? '' : String(t.m)}
                aria-expanded={ouvert === t.cle} onClick={() => { const f = t.etat !== 'lu' && t.raison !== 'enCours' ? versListe(t.cle) : null; if (f) f(); else setOuvert((o) => (o === t.cle ? '' : t.cle)); }}>
                <span className="n-cg-mot">{tr('cg.t.' + t.cle)}{passee && MAINTENANT.has(t.cle) ? <small>{tr('cg.maintenant')}</small> : null}</span>
                <span className="n-cg-chiffre">{v && v.auMoins ? <small>{tr('cg.auMoins')}</small> : null}<b>{v ? eur(v.c) : '—'}</b></span>
                <span className="n-cg-sous" data-cg-calcule={calcul.calcule && t.etat !== 'lu' && CALCULE.has(t.raison) ? '' : undefined}>{sousLigne(t, calcul.calcule)}</span>
              </button>
            );
          })}
        </div>
      </div>)}
      <ComptesPasLus noms={pasLus}/>
      {!pasLus.length && !calcul.enCours && T.some((t) => t.etat !== 'lu' && CALCULE.has(t.raison)) ? <p className="n-cg-echec" role="status" data-cg-echec=""><span>{tr('calcul.echec')}</span><button type="button" className="n-cg-liste" data-cg-relancer="" onClick={calcul.relancer}>{tr('commun.reessayer')}</button></p> : null}
      {choisie ? <div className="n-cg-detail" data-cg-detail={choisie.cle} role="region" aria-label={tr('cg.t.' + choisie.cle)}>
        <div className="n-cg-detail-tete"><b>{tr('cg.t.' + choisie.cle)}</b><span>{tr('cg.parCompte')}</span><button type="button" className="n-cg-fermer" onClick={() => setOuvert('')} aria-label={tr('cg.fermer')}>×</button></div>
        {Array.isArray(choisie.parts) && choisie.parts.length ? <ul className="n-cg-parts">
          {choisie.parts.map((p) => <li key={p.cle} data-cg-part={p.cle} data-cg-part-c={p.c == null ? '' : String(p.c)} data-cg-part-n={String(p.n)}>
            <span className="n-cg-part-nom">{p.site === 'vinted' && p.compte ? <AvatarCompte compte={{ login: p.compte, site: 'vinted' }} taille={22} site={false}/> : null}<span>{nomPart(p)}</span></span>
            <span className="n-cg-part-n">{choisie.cle === 'retirer' || choisie.cle === 'aVenir' || choisie.cle === 'achats' ? unite({ cle: choisie.cle, n: p.n }) : unite({ cle: 'x', n: p.n })}</span>
            <b>{p.c == null ? '—' : (p.auMoins ? tr('cg.auMoins') + ' ' : '') + eur(p.c)}</b>
          </li>)}
        </ul> : <p className="n-cg-vide">{choisie.etat === 'lu' && !choisie.n ? tr('cg.rien') : choisie.etat === 'lu' ? tr('cg.r.pasParCompte') : sousLigne(choisie, calcul.calcule)}</p>}
        <details className="n-cg-pourquoi"><summary>{tr('cg.pourquoi')}</summary><p>{tr('cg.q.' + choisie.cle)} {tr('cg.q.global')}{choisie.manque && choisie.manque.length ? ' ' + tr('cg.manque', { x: choisie.manque.join(', ') }) : ''}</p></details>
        {versListe(choisie.cle) ? <button type="button" className="n-cg-liste" data-cg-liste={LISTE[choisie.cle]} onClick={versListe(choisie.cle)}>{tr('cg.voirListe')} ›</button> : null}
      </div> : null}
    </section>
  );
}
export default CoupDoeil;
