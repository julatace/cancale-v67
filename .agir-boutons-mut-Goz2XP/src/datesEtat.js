// ═══════════════════════════════════════════════════════════════════════════
// « N VENTES À DATER · LECTURE EN COURS » (12 déc., lot dates-versement, extension 5.624.0 `datesetat`)
// ═══════════════════════════════════════════════════════════════════════════
// MESURÉ (lecture seule, 12 déc.) : les comptes ouverts régulièrement dans un onglet vinted.fr ont TOUTES leurs
// dates de versement ; le manque (≈ 1 300 ventes de 2026) vient de comptes rarement ouverts, que l'extension n'a
// pas le droit de lire depuis un autre compte (§3). L'extension publie, par compte, l'état de son rattrapage dans
// SA ligne `ext_dates_{uid}` (`publierEtatDates`, background.js) : des nombres et un code, aucun n°.
// Règle : « lecture en cours » SEULEMENT quand un détail a VRAIMENT été lu il y a moins de 30 min, sur un compte
// dont des ventes sont encore à dater (les comptes de la publication de Ventes, `aDater.raisons[vinted-detail]`,
// donc les comptes sélectionnés seulement). Sinon rien : pas de reproche, pas de geste (15 nov., Julien).
// Trois états : `undefined` on lit · `null` pas su · liste.
import React from 'react';
import { SUPABASE_URL, sbAuth } from './App.jsx';

export const DATES_EN_COURS_MS = 30 * 60 * 1000;
export const SELECT_DATES_ETAT = 'id,n:data->>nonDatees,lu:data->>dernierLuMs,arret:data->>arret';

// Les comptes Vinted dont des ventes attendent leur détail (publication de Ventes). `null` = pas su.
export function comptesADater(aDater) {
  const r = aDater && Array.isArray(aDater.raisons) ? aDater.raisons : null;
  if (!r) return null;
  const s = new Set();
  for (const x of r) if (x && x.cle === 'vinted-detail' && Number(x.n) > 0) for (const c of Array.isArray(x.comptes) ? x.comptes : []) if (c && /^\d{1,20}$/.test(String(c.uid || ''))) s.add(String(c.uid));
  return s;
}

// `rows` : les lignes `ext_dates_*` projetées ; `comptes` : Set des uid (ou null). Rend true · false.
export function lectureDatesEnCours(rows, comptes, maintenant = Date.now()) {
  if (!Array.isArray(rows) || !(comptes instanceof Set) || !comptes.size) return false;
  return rows.some((x) => {
    const uid = String((x && x.id) || '').replace(/^ext_dates_/, '');
    if (!comptes.has(uid)) return false;
    const lu = Number(x.lu), n = Number(x.n);
    return Number.isFinite(lu) && lu > 0 && lu <= maintenant + 120000 && maintenant - lu < DATES_EN_COURS_MS && n > 0;
  });
}

export function useEtatDates(actif = true) {
  const [v, setV] = React.useState(undefined);
  React.useEffect(() => {
    if (!actif) return undefined;
    let mort = false;
    const lire = () => fetch(`${SUPABASE_URL}/rest/v1/app_data?id=like.ext_dates_*&select=${SELECT_DATES_ETAT}&order=id.asc&limit=50`, { headers: sbAuth(), cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null)).catch(() => null)
      .then((rows) => { if (!mort) setV((avant) => (Array.isArray(rows) ? rows : avant === undefined ? null : avant)); });
    lire();
    const m = setInterval(lire, 120000);
    return () => { mort = true; clearInterval(m); };
  }, [actif]);
  return v;
}
