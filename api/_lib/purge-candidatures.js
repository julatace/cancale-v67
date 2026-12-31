// ═══════════════════════════════════════════════════════════════════════════
// (29 déc., revue sécurité v18 — RGPD art. 5.1.e) LES CANDIDATURES CRÉATEUR NE SONT PLUS GARDÉES POUR TOUJOURS
// ═══════════════════════════════════════════════════════════════════════════
// Le formulaire public (public/createurs.html) range nom, e-mail, réseaux et audience de personnes qui n'ont souvent pas
// de compte (`affiliation_candidatures`, 072). Une candidature REFUSÉE ou restée SANS SUITE (`nouvelle`) part au bout de
// 12 mois ; une candidature ACCEPTÉE reste (c'est un partenaire : son contrat et ses commissions en dépendent).
// Le cron du matin l'appelle (api/ship-reminders.js). La 072 ne donnait pas `delete` à la clé de service : tant que la
// 089 n'est pas appliquée, la base refuse (401/403) et c'est DIT (`raison: 'droit'`), jamais « fait ».
// Tenu par scripts/audit-candidatures-bornees.cjs.
// ═══════════════════════════════════════════════════════════════════════════
import { fetchAvecDelai } from './fetch-delai.js';

export const CANDIDATURES_MOIS = 12;
export const requetePurgeCandidatures = (maintenant = Date.now()) => {
  const limite = new Date(maintenant - CANDIDATURES_MOIS * 30.4375 * 864e5).toISOString();
  return `affiliation_candidatures?etat=in.(nouvelle,refusee)&cree=lt.${encodeURIComponent(limite)}`;
};
export async function purgerCandidatures({ url, headers, maintenant = Date.now(), fetcher = fetchAvecDelai } = {}) {
  if (!url || !headers) return { fait: false, raison: 'config' };
  try {
    const r = await fetcher(`${url}/rest/v1/${requetePurgeCandidatures(maintenant)}`, { method: 'DELETE', headers: { ...headers, Prefer: 'return=minimal,count=exact' } });
    if (r.status === 404) return { fait: true, effacees: 0 };              // table absente : rien à garder
    if (r.status === 401 || r.status === 403) return { fait: false, raison: 'droit' };
    if (!r.ok) return { fait: false, raison: 'base-' + r.status };
    const m = /\/(\d+)$/.exec(String((r.headers && r.headers.get && r.headers.get('content-range')) || ''));
    return { fait: true, effacees: m ? Number(m[1]) : null };
  } catch (_) { return { fait: false, raison: 'reseau' }; }
}
