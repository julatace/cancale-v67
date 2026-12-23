// ── src/fraicheurTextes.js — les mots de la fraîcheur, traduits (15 déc., revue-parfaite-c) ─────────────────────────────
// src/fraicheur.js, src/fraicheurComptes.js et « Tout va bien ? » écrivaient leurs phrases en français dans toutes les
// langues. Elles passent par `tr()` (clés `fraiche.*`, src/i18n/langues/*/commun.js). Hors de l'app (audits Node, sans
// dictionnaire chargé), la phrase française est rendue telle quelle : les règles et leurs audits ne changent pas.
// ⚠️ src/comptesLies.js (`ageLecture`) est partagé avec api/ (notifications du serveur, en français) : il n'est PAS
// touché ; l'âge traduit de l'app est `ageTraduit` ici, au même découpage (min < 60, h < 48, puis jours).
import { tr } from './i18n/index.js';
import FR from './i18n/langues/fr/commun.js';

const remplir = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && k in v ? String(v[k] == null ? '' : v[k]) : m));
export const tf = (cle, vars) => { const s = tr(cle, vars); return s === cle && FR[cle] != null ? remplir(FR[cle], vars) : s; };

const ts = (v) => { const t = typeof v === 'number' ? v : Date.parse(String(v || '')); return Number.isFinite(t) && t > 0 ? t : null; };
// « 3 h », « 12 min », « 2 j » — ou « à l'instant ». '' si la date n'est pas sue.
export function dureeDepuis(lu, maintenant = Date.now()) {
  const t = ts(lu); if (t == null) return '';
  const min = Math.max(0, Math.round((maintenant - t) / 60000));
  if (min < 60) return min <= 1 ? tf('fraiche.d.instant') : tf('fraiche.d.min', { n: min });
  const h = Math.round(min / 60);
  if (h < 48) return tf('fraiche.d.h', { n: h });
  return tf('fraiche.d.j', { n: Math.round(h / 24) });
}
// « il y a 3 h » / « à l'instant » — le même texte que `ageLecture` en français.
export function ageTraduit(lu, maintenant = Date.now()) {
  const d = dureeDepuis(lu, maintenant); if (!d) return '';
  return d === tf('fraiche.d.instant') ? d : tf('fraiche.ilya', { d });
}
