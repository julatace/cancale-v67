// ── src/aujourdhui/lectures.js — les lectures partagées d'Aujourd'hui et de Statistiques (21 nov., lot journee-stats) ──
// Sorties telles quelles de src/aujourdhui/Branche.jsx pour que Statistiques (src/aujourdhui/StatsBranche.jsx) lise les
// MÊMES sources par le MÊME code : le journal des gestes (`/api/compte?mode=journal`, la source de « Ce que VRM a fait »),
// le journal capté par l'extension (`capte_journal_*`), le relevé des ventes (`vrm_stats_ventes`) et ses annonces (marque,
// taille et date de mise en ligne LUES, `lireExtrasRepartition` de l'app). Une lecture ratée ⇒ null (pas su), jamais [].
import React from 'react';
import { SELECT_JOURNAL_CAPTE } from '../capteNotif/arrivee.js';
import { eclaterReleveLots, modeleSur } from '../ceQuiRapporte.js';
import { marqueLueReleve } from '../marqueLue.js';   // (17 déc., stats-tous-sites) la marque LUE, tous sites

// Le relevé des ventes finalisées, en lignes de Statistiques (la même construction que src/ecrans/Stats.jsx
// `useReleveStats`) : la marque et la taille LUES de l'annonce reliée par SA transaction, la date de mise en ligne lue.
export function lignesReleve(rows, x, enLigne) {
  if (!Array.isArray(rows)) return null;
  return eclaterReleveLots(rows).map((r) => {
    const [plateforme, compte, id, ts, eur, achat, frais, titre] = r;
    const itemLot = typeof r[10] === 'string' && r[10] ? r[10] : null;
    const t = plateforme === 'Vinted' && x && x.txn && id ? x.txn[String(id)] : null;
    const it = itemLot ? (x && x.items ? x.items[itemLot] || null : null) : (t && t.item && x && x.items ? x.items[t.item] : null);
    const mq = marqueLueReleve(r, it);
    return { plateforme, compte, id, ts, eur, achat, frais, titre, marqueLue: mq, modele: modeleSur(mq, titre),
      taille: String((it && it.size) || '').trim(), enLigne: it && enLigne ? enLigne(it, (x && x.dates) || null) : null,
      // (21 nov., lot rentabilite) l'identifiant de L'ANNONCE vendue (par SA transaction) : le taux de vente ne la compte qu'une fois.
      item: itemLot || (t && t.item ? String(t.item) : null),
      // (24 nov., lot gains-reels) le N° de la fiche ([8] du relevé) : la porte de saisie du prix d'achat de CETTE paire.
      num: String(r[8] || ''),
      // (27 nov., lot vrai-benefice) [12] les drapeaux de la fiche ('c' frais confirmés) : un net sans 'c' est un plafond (« au plus »).
      dr: typeof r[12] === 'string' ? r[12] : '' };
  });
}

// `o` : les outils de l'app { load, lireTout, entete, extras }. `avecCapte` : lire aussi le journal capté (Aujourd'hui).
// (21 nov., lot rentabilite) LES ANNONCES VINTED LUES (l'index du dressing, `lireExtrasRepartition`) pour le taux de vente :
// { item, enLigne (ms | null : pas datée), marque, taille, titre }. Index pas lu ⇒ null (taux « — »), jamais une liste vide.
export function annoncesLues(x, enLigne) {
  if (!x || !x.items || typeof x.items !== 'object') return null;
  return Object.values(x.items).filter((it) => it && it.id != null).map((it) => ({ item: String(it.id), enLigne: enLigne ? enLigne(it, x.dates || null) : null,
    marque: String(it.brand || '').trim(), taille: String(it.size || '').trim(), titre: String(it.title || '') }));
}

// (29 déc., revue « vitesse ») LA DERNIÈRE LECTURE, gardée en mémoire de la page (jamais sur l'appareil), PAR VENDEUR (`o.uid`) et
// 5 minutes au plus : un retour sur Aujourd'hui la dessine tout de suite, puis la relit en arrière-plan (la valeur relue remplace).
// Avant, chaque retour d'onglet repartait de « lecture… » et attendait la fonction serveur avant même de lancer les deux autres.
const GARDE_MS = 5 * 60000;
const _derniere = new Map();
const cleGarde = (o, avecCapte) => { try { const u = o && typeof o.uid === 'function' ? String(o.uid() || '') : ''; return u ? u + (avecCapte ? '|c' : '|s') : ''; } catch (_) { return ''; } };
const gardee = (o, avecCapte) => { const k = cleGarde(o, avecCapte); const g = k ? _derniere.get(k) : null; return g && Date.now() - g.at < GARDE_MS ? g : null; };
const garder = (o, avecCapte, champ, v) => { const k = cleGarde(o, avecCapte); if (!k) return; const g = _derniere.get(k) || { at: 0 }; g[champ] = v; g.at = Date.now(); _derniere.set(k, g); };

// (29 déc., revue Aujourd'hui) `avecJournal` : le journal de VRM (`/api/compte?mode=journal`, une fonction serveur) n'est lu que par un
// écran qui le montre — Aujourd'hui ne le montre plus (sa grille d'avant n'est plus rendue) : il ne le relit plus à chaque visite.
export function useLectures(o, { avecCapte = true, avecJournal = true } = {}) {
  const g0 = gardee(o, avecCapte);
  const [journal, setJournal] = React.useState(g0 ? g0.journal : undefined), [capte, setCapte] = React.useState(g0 ? g0.capte : undefined), [extras, setExtras] = React.useState(g0 ? g0.extras : undefined);
  const lireReleve = () => { try { const x = o ? o.load('vrm_stats_ventes', null) : null; return x && Array.isArray(x.l) ? x.l : null; } catch (_) { return null; } };
  // (24 nov., lot gains-reels) les commandes eBay dans une autre devise, publiées avec le relevé (jamais converties) : null = pas su.
  const lireHorsEuro = () => { try { const x = o ? o.load('vrm_stats_ventes', null) : null; return x && Number.isSafeInteger(x.ebayHorsEuro) ? x.ebayHorsEuro : null; } catch (_) { return null; } };
  const [releve, setReleve] = React.useState(lireReleve);
  const [horsEuro, setHorsEuro] = React.useState(lireHorsEuro);
  React.useEffect(() => {
    if (!o) return undefined;
    let vivant = true;
    // Les trois lectures EN MÊME TEMPS (chacune sa panne : une ratée ⇒ null pour elle seule, pas su). Une lecture ratée ne remplace
    // jamais une valeur gardée par null en mémoire : seule une réponse lue est gardée.
    const poser = (champ, set, v) => { if (!vivant) return; set(v); if (v != null) garder(o, avecCapte, champ, v); };
    if (avecJournal) (async () => {
      try { const r = await fetch('/api/compte?mode=journal', { headers: o.entete() }); const j = r.ok ? await r.json().catch(() => null) : null; poser('journal', setJournal, j && Array.isArray(j.evenements) ? j.evenements : null); } catch (_) { if (vivant) setJournal(null); }
    })();
    if (avecCapte) (async () => { try { const rows = await o.lireTout(SELECT_JOURNAL_CAPTE); poser('capte', setCapte, Array.isArray(rows) ? rows : null); } catch (_) { if (vivant) setCapte(null); } })();
    (async () => { try { const x = o.extras ? await o.extras() : null; poser('extras', setExtras, x || null); } catch (_) { if (vivant) setExtras(null); } })();
    const f = (e) => { if (e && e.detail && e.detail.k === 'vrm_stats_ventes') { setReleve(lireReleve()); setHorsEuro(lireHorsEuro()); } };
    window.addEventListener('vrm:save', f);
    return () => { vivant = false; window.removeEventListener('vrm:save', f); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [o]);
  return { journal, capte, extras, releve, horsEuro };
}
