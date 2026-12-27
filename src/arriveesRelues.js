// ════════════════════════════════════════════════════════════════════════════
//  LES ACHATS « QUI T'ATTENDENT » DÉJÀ REÇUS PAR E-MAIL (3 nov.)
//  Avant le 3 nov., les e-mails Vinted « Commande mise à jour pour <titre> »
//  (« Ton achat t'attend au point relais … ») étaient classés « sans action » :
//  aucun colis à retirer (mesuré : 9 colis à Cancale le 2-3 nov., 58 en 30 j).
//  Le serveur les range désormais (api/email-inbound.js, 0a) ; ce module relit
//  ceux DÉJÀ reçus, avec la MÊME règle (api/_lib/achat-arrive-relais.js) : leur
//  corps gardé (`email_inconnu_*.brut`, 2 000 caractères, le lien de la
//  conversation dedans), seulement ceux de la garde d'un point relais, en
//  projection. Une ligne déjà rangée par le serveur (même clé) gagne toujours.
//  Lecture ratée ⇒ la liste telle quelle (rien d'écarté, rien de deviné).
//  Rien n'est écrit : c'est une relecture, idempotente.
// ════════════════════════════════════════════════════════════════════════════
import { arriveeDUnGarde } from '../api/_lib/achat-arrive-relais.js';
import { GARDE_MAX_J } from '../api/_lib/retrait-colis.js';

export const MAX_ARRIVEES = 120;
// ⚠️ (12 déc., audit de prod) LES FILTRES SUR `meta`, PAS SUR `data`. Mesuré (pg_stat_statements, cumul depuis le 19 sept.) :
// cette requête filtrait `data->>subject` / `data->>receivedAt` — 2 280 appels, 295 ms en moyenne, 3,5 s au pire (délai
// de la base : 8 s) : Postgres décompressait `data` de CHAQUE e-mail gardé pour lire son sujet. Le sujet et la date sont
// dans `meta` (colonne scalaire du déclencheur `vrm_meta`, migration 004) ; Postgres range les conditions par coût, les
// trois `data->>brut` (le OU) passent APRÈS, sur les seules lignes déjà retenues (EXPLAIN de la vraie base : 122 → 89 ms,
// 33 000 → 20 000 blocs). `vrm_meta` NE GARDE PAS une chaîne de plus de 600 octets : un sujet très long n'est pas dans
// `meta`. Ces lignes-là sont relues À PART (`requeteArriveesSansSujet`, bornée, filtre sur `meta` seul) et triées ici par
// la MÊME règle (`arriveeSansSujetRetenue`). Une des deux lectures ratée ⇒ la liste telle quelle (rien d'écarté).
export const MAX_SANS_SUJET = 40;
const SEL_ARRIVEES = 'id,subject:data->>subject,receivedAt:data->>receivedAt,brut:data->>brut';
// (27 déc.) À l'HEURE ronde : à la milliseconde, l'adresse changeait à chaque appel et la même lecture n'était jamais partagée.
const depuisArrivees = (maintenant) => new Date(Math.floor((maintenant - Math.max(21, GARDE_MAX_J * 3) * 86400000) / 3600000) * 3600000).toISOString();
export const requeteArrivees = (maintenant = Date.now()) => {
  const depuis = depuisArrivees(maintenant);
  return `id=like.email_inconnu_*&meta->>receivedAt=gte.${encodeURIComponent(depuis)}&meta->>subject=ilike.*Commande%20mise*`
    + `&or=(data->>brut.ilike.*attend%20au%20point%20relais*,data->>brut.ilike.*attend%20ici*,data->>brut.ilike.*dans%20le%20Point%20Relais*)`
    + `&select=${SEL_ARRIVEES}&order=id.asc&limit=${MAX_ARRIVEES}`;
};
export const requeteArriveesSansSujet = (maintenant = Date.now()) => `id=like.email_inconnu_*&meta->>subject=is.null`
  + `&or=(meta->>receivedAt.gte.${encodeURIComponent(depuisArrivees(maintenant))},meta->>receivedAt.is.null)`
  + `&select=${SEL_ARRIVEES}&order=id.asc&limit=${MAX_SANS_SUJET}`;
// La règle de `requeteArrivees`, en JS (sujet, fenêtre, corps), pour une ligne dont le sujet n'est pas dans `meta`.
const RE_BRUT_ARRIVEE = /attend au point relais|attend ici|dans le Point Relais/i;
export function arriveeSansSujetRetenue(r, maintenant = Date.now()) {
  const recu = String((r && r.receivedAt) || '');
  return !!recu && recu >= depuisArrivees(maintenant) && /Commande mise/i.test(String((r && r.subject) || '')) && RE_BRUT_ARRIVEE.test(String((r && r.brut) || ''));
}

// lignes : les `email_track_*` déjà lus (forme `data`) ; lire(query) → tableau ou lève.
export async function arriveesRelues(lignes, lire, maintenant = Date.now()) {
  if (!Array.isArray(lignes) || typeof lire !== 'function') return lignes;
  try {
    const [principales, sansSujet] = await Promise.all([lire(requeteArrivees(maintenant)), lire(requeteArriveesSansSujet(maintenant))]);
    if (!Array.isArray(principales) || !Array.isArray(sansSujet)) return lignes;
    const vus = new Set(principales.map((r) => r && r.id));
    const rows = [...principales, ...sansSujet.filter((r) => r && !vus.has(r.id) && arriveeSansSujetRetenue(r, maintenant))];
    if (!rows.length) return lignes;
    const deja = new Set(lignes.map((t) => t && t.cleLigne).filter(Boolean));
    const parCle = new Map();
    for (const r of rows) {
      const l = arriveeDUnGarde(r);
      if (!l || deja.has(l.cleLigne)) continue;
      const p = parCle.get(l.cleLigne);
      // Deux e-mails du même colis (« t'attend » puis « livré au Point Relais ») :
      // la première arrivée, le lieu et le code de l'un ou de l'autre.
      parCle.set(l.cleLigne, p ? { ...l, ...p, arriveLe: [p.arriveLe, l.arriveLe].filter(Boolean).sort()[0], emailAt: [p.emailAt, l.emailAt].filter(Boolean).sort().pop(), receivedAt: [p.receivedAt, l.receivedAt].filter(Boolean).sort().pop(), lieu: p.lieu || l.lieu, code: p.code || l.code, consigne: p.consigne || l.consigne } : { ...l, relueDansEmailGarde: true });
    }
    if (!parCle.size) return lignes;
    return [...lignes, ...parCle.values()].sort((a, b) => new Date(b.receivedAt || 0) - new Date(a.receivedAt || 0));
  } catch (_) { return lignes; }
}
