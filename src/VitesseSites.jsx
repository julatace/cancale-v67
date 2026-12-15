// ═══════════════════════════════════════════════════════════════════════════
// LE DÉLAI DE VENTE D'UN MODÈLE, SITE PAR SITE (15 déc., lot vitesse-par-site) — la règle : src/vitesseSites.js
// ═══════════════════════════════════════════════════════════════════════════
// Deux formes, une règle, une lecture :
//   · `VitesseModele` : la fiche d'un article et « Publier ailleurs » — « Délai de vente de ce modèle · sur 9 ventes »,
//     une case par site (« 4 j · sur 5 », « — · 2 ventes datées », « — · pas lu ») ; rien quand aucune vente de ce modèle ;
//   · `VitesseParSiteCarte` (défaut) : Argent → Statistiques — les modèles les plus vendus, une colonne par site.
// Le détail (médiane, seuil, regroupement par modèle = une statistique, jamais une identité, aucun prix) sous « Pourquoi ? ».
// Les lectures (relevé de Ventes, annonces Vinted, dates Leboncoin/Vestiaire, commandes et annonces eBay) sont
// PROJETÉES et partagées : une lecture pour tout l'écran, gardée 5 min, relue quand Ventes republie son relevé.
// Aucune écriture, aucun bouton.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre } from './i18n/index.js';
import { useLangue } from './i18n/react.js';
import { Pourquoi } from './natif/Actions.jsx';
import { LogoSite } from './SelecteurSites.jsx';
import { AUTH, lireReleveVentes, lireExtrasRepartition, lireEbayTous, SEL_EBAY_COMMANDES, commandeEbayEngagee, clesVenteStats, dateMiseEnLigneMs, load } from './App.jsx';
import { lireAutresSitesStats } from './lectureAutresSites.js';
import { lignesDuReleve } from './lignesReleve.js';
import { debutsEbay, lignesEbayVendues } from './ebay/chiffres.js';
import { lignesVitesse, vitesseDuModele, vitessesParModele, joursArrondis, SEUIL_VITESSE } from './vitesseSites.js';
import './vitesse-sites.css';

const CLE_LOGO = { Vinted: 'vinted', Leboncoin: 'leboncoin', eBay: 'ebay', Vestiaire: 'vestiaire' };
const NOM_SITE = { Vinted: 'Vinted', Leboncoin: 'Leboncoin', eBay: 'eBay', Vestiaire: 'Vestiaire' };
const DUREE_MEMO = 5 * 60000;

// ── LA LECTURE, partagée ─────────────────────────────────────────────────────
// Chaque morceau raté vaut `null` pour SES sites (pas su), jamais une liste vide.
let memo = null;   // { owner, at, p }
async function lireSources() {
  const releve = lireReleveVentes();
  const [extras, autres, cmd, ann] = await Promise.all([
    lireExtrasRepartition().catch(() => null),
    lireAutresSitesStats().catch(() => null),
    lireEbayTous('ebay_orders', SEL_EBAY_COMMANDES, 'orders').catch(() => null),
    lireEbayTous('ebay_listings', 'items:data->items', 'items').catch(() => null),
  ]);
  const x = extras || { txn: null, items: null, dates: null };
  const da = autres && autres.dates ? autres.dates : { lbc: null, vc: null };
  const lignes = releve ? lignesDuReleve(releve, x, { dates: da }, { clesVenteStats, dateMiseEnLigneMs }) : null;
  let ebay = null;
  if (cmd && !(cmd.illisibles || []).length && ann && !(ann.illisibles || []).length) {
    let liens = {}; try { liens = load('vrm_ebay_liens', {}) || {}; } catch (_) { liens = {}; }
    ebay = lignesEbayVendues(cmd.items, { debuts: debutsEbay([{ items: ann.items }]) || {}, liens, items: x.items, engagee: commandeEbayEngagee, cles: clesVenteStats });
  }
  return lignesVitesse({ releve: lignes, ebay, datesSu: { Vinted: !!(x.txn && x.items), Leboncoin: !!da.lbc, Vestiaire: !!da.vc } });
}
export function sourcesVitesse() {
  const owner = (AUTH.user && AUTH.user.id) || '';
  if (memo && memo.owner === owner && Date.now() - memo.at < DUREE_MEMO) return memo.p;
  const p = lireSources().catch(() => null);
  memo = { owner, at: Date.now(), p };
  return p;
}
export function useSourcesVitesse() {
  const [src, setSrc] = React.useState(undefined);
  const [tour, setTour] = React.useState(0);
  React.useEffect(() => {
    let mort = false;
    sourcesVitesse().then((s) => { if (!mort) setSrc(s == null ? null : s); });
    return () => { mort = true; };
  }, [tour]);
  React.useEffect(() => {
    const f = (e) => { if (e && e.detail && e.detail.k === 'vrm_stats_ventes') { memo = null; setTour((t) => t + 1); } };
    window.addEventListener('vrm:save', f); return () => window.removeEventListener('vrm:save', f);
  }, []);
  return src;
}

// ── Les textes ───────────────────────────────────────────────────────────────
export const joursTexte = (j) => { const a = joursArrondis(j); return a == null ? '—' : a === 0 ? tr('vit.moinsUnJour') : tr('vit.jours', { n: a }); };
const sousSite = (s) => (!s.su ? tr('vit.pasLu') : s.assez ? tr('vit.sur', { n: s.nDelai }) : tr('vit.trop', { n: s.nDelai }));
// La phrase lue par un lecteur d'écran (« Part en 4 j sur Vinted, 11 j sur Leboncoin, sur 9 ventes »).
export function phraseVitesse(r) {
  if (!r || r.etat !== 'ok') return '';
  const morceaux = r.sites.filter((s) => s.assez).map((s) => tr('vit.morceau', { j: joursTexte(s.mediane), site: NOM_SITE[s.site] }));
  return tr('vit.phrase', { liste: morceaux.join(', '), n: r.nDelai });
}
// Le nom d'un modèle, lu tel que la règle le rend (« dunk », « air max 90 ») : une majuscule à chaque mot (comme Prix du marché).
export const nomModele = (m) => String(m || '').replace(/(^|\s)\S/g, (c) => c.toUpperCase());
const sitesPasLus = (passu) => passu.map((s) => NOM_SITE[s]).join(', ');

// ── LA FICHE D'UN ARTICLE, « PUBLIER AILLEURS » ─────────────────────────────
// titre : le titre de l'article ; item : son annonce Vinted lue (marque, taille), facultatif.
export function VitesseModele({ titre, item = null }) {
  useLangue();
  const src = useSourcesVitesse();
  const modele = React.useMemo(() => (titre ? (clesVenteStats(String(titre), item) || {}).modele || '' : ''), [titre, item]);
  const r = React.useMemo(() => (modele ? vitesseDuModele(src, modele) : { etat: 'inconnu' }), [src, modele]);
  if (!modele || (r && (r.etat === 'inconnu' || r.etat === 'aucune') && !(r.passu && r.passu.length === 4))) return null;
  if (r === undefined) return <section className="vrm-vit" data-vitesse-modele="encours" aria-busy="true"><div className="vrm-vit-tete"><span className="vrm-vit-titre">{tr('vit.titre')}</span></div><div className="vrm-vit-os"/></section>;
  if (r === null || r.etat === 'aucune') return <section className="vrm-vit" data-vitesse-modele="passu"><div className="vrm-vit-tete"><span className="vrm-vit-titre">{tr('vit.titre')}</span><span className="vrm-vit-n">{tr('vit.pasLu')}</span></div></section>;
  const montres = r.sites.filter((s) => !s.su || s.n > 0);
  return (
    <section className="vrm-vit" data-vitesse-modele={r.etat} data-vitesse-n={r.nDelai} data-vitesse-cle={modele} aria-label={r.etat === 'ok' ? phraseVitesse(r) : undefined}>
      <div className="vrm-vit-tete">
        <span className="vrm-vit-titre">{r.etat === 'ok' ? tr('vit.titre') : tr('vit.peuModele')}</span>
        <span className="vrm-vit-n" data-vitesse-echantillon={r.nDelai}>{tr('vit.sur', { n: r.nDelai })}</span>
      </div>
      <ul className="vrm-vit-sites" role="list">
        {montres.map((s) => (
          <li key={s.site} className="vrm-vit-site" data-vit-site={s.site} data-vit-su={s.su ? '1' : '0'} data-vit-assez={s.assez ? '1' : '0'} data-vit-n={s.nDelai == null ? '' : s.nDelai} data-vit-mediane={s.mediane == null ? '' : s.mediane}>
            <span className="vrm-vit-site-nom"><LogoSite site={CLE_LOGO[s.site]}/>{NOM_SITE[s.site]}</span>
            <span className="vrm-vit-val">{s.assez ? joursTexte(s.mediane) : '—'}</span>
            <span className="vrm-vit-sous">{sousSite(s)}</span>
          </li>
        ))}
      </ul>
      <Pourquoi attrs={{ 'data-vitesse-pourquoi': '' }}>
        <p>{tr('vit.pourquoi', { modele: nomModele(r.modele), min: SEUIL_VITESSE })}</p>
        {r.passu.length ? <p>{tr('vit.pasLus', { sites: sitesPasLus(r.passu) })}</p> : null}
      </Pourquoi>
    </section>
  );
}

// ── ARGENT → STATISTIQUES ────────────────────────────────────────────────────
export default function VitesseParSiteCarte() {
  useLangue();
  const src = useSourcesVitesse();
  const V = React.useMemo(() => vitessesParModele(src), [src]);
  const etat = V === undefined ? 'encours' : V === null ? 'passu' : V.modeles.length ? 'lu' : 'peu';
  const vide = (t) => <div className="vrm-sv-vide" data-sv-vide-carte="">{t}</div>;
  return (
    <section className="vrm-sv-carte vrm-vit-carte" data-stats-carte="vitesse-sites" data-vitesse-carte={etat} data-vitesse-modeles={V ? V.modeles.length : ''}>
      <div className="vrm-sv-carte-tete"><h2 className="vrm-display vrm-sv-carte-titre">{tr('vit.carte.titre')}</h2>{V && V.modeles.length ? <span className="vrm-sv-note">{tr('vit.carte.droite')}</span> : null}</div>
      {etat === 'encours' ? <div className="vrm-vit-os vrm-vit-os-grand" aria-busy="true"/>
        : etat === 'passu' ? vide(tr('vit.carte.passu'))
          : etat === 'peu' ? vide(tr('vit.carte.peu'))
            : (
              <div className="vrm-vit-table" role="table" aria-label={tr('vit.carte.titre')} style={{ '--vrm-vit-cols': V.sitesVus.length }}>
                <div className="vrm-vit-ligne vrm-vit-entete" role="row">
                  <span className="vrm-vit-cell-modele" role="columnheader">{tr('vit.carte.modele')}</span>
                  {V.sitesVus.map((s) => <span key={s} className="vrm-vit-cell" role="columnheader" data-vit-col={s}><LogoSite site={CLE_LOGO[s]}/><span className="vrm-vit-col-nom">{NOM_SITE[s]}</span></span>)}
                </div>
                {V.modeles.map((m) => (
                  <div key={m.modele} className="vrm-vit-ligne" role="row" data-vit-modele={m.modele} data-vitesse-n={m.nDelai} aria-label={phraseVitesse(m)}>
                    <span className="vrm-vit-cell-modele" role="rowheader"><b>{nomModele(m.modele)}</b><small>{tr('vit.sur', { n: m.nDelai })}</small></span>
                    {V.sitesVus.map((site) => { const s = m.sites.find((x) => x.site === site); return (
                      <span key={site} className="vrm-vit-cell" role="cell" data-vit-site={site} data-vit-su={s.su ? '1' : '0'} data-vit-assez={s.assez ? '1' : '0'} data-vit-n={s.nDelai == null ? '' : s.nDelai} data-vit-mediane={s.mediane == null ? '' : s.mediane}>
                        <b>{s.assez ? joursTexte(s.mediane) : '—'}</b><small>{!s.su ? tr('vit.pasLu') : s.n ? nombre(s.nDelai) : ''}</small>
                      </span>); })}
                  </div>
                ))}
              </div>
            )}
      {etat === 'lu' || etat === 'peu' ? (
        <Pourquoi attrs={{ 'data-vitesse-pourquoi': '' }}>
          <p>{tr('vit.carte.pourquoi', { min: SEUIL_VITESSE })}</p>
          {V && V.passu.length ? <p>{tr('vit.pasLus', { sites: sitesPasLus(V.passu) })}</p> : null}
          {V && V.total > V.modeles.length ? <p>{tr('vit.carte.autres', { n: V.total - V.modeles.length })}</p> : null}
        </Pourquoi>
      ) : null}
    </section>
  );
}
