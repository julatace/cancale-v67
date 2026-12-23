// ═══════════════════════════════════════════════════════════════════════════
// LE SUIVI DU PARRAIN : SON JOURNAL ET SES NOTIFICATIONS (22 déc. 2026, demande de Julien)
// ═══════════════════════════════════════════════════════════════════════════
// « une notification quand son filleul paye… il doit aussi suivre l'évolution, si les personnes prennent un
// abonnement au-dessus ou pas ». La règle (pure) : api/_lib/parrainage-stats.js. Ici, les lectures, les
// écritures et les envois :
//   · le JOURNAL du parrain : une ligne `app_data` À LUI (`vrm_parrainage_journal`, aucune migration), écrite
//     par le serveur seul, en comparer-et-échanger sur `data.rev` (une lecture ratée n'écrit RIEN). Il garde la
//     dernière offre notée de chaque filleul (sous une empreinte, jamais son identifiant), les changements
//     datés, et les factures déjà annoncées (« a payé », « disponible ») : une notification par facture ;
//   · les NOTIFICATIONS passent par le chemin existant (`sendPushToAll`, au nom du PARRAIN), famille
//     « Parrainage » de Paramètres → Notifications (refusable) : « Ton filleul a payé » (`parrainage`),
//     « Gain disponible » (`parrainagedispo`), « offre au-dessus » (`parrainageoffre`). AUCUN e-mail (Julien
//     ne veut pas d'e-mails d'alerte). Une baisse, une résiliation, un remboursement : une ligne d'historique,
//     jamais une notification.
//   · rien ici ne change la réponse à Stripe : une notification ratée ne fait pas rejouer le webhook.
// ═══════════════════════════════════════════════════════════════════════════
import { createHash } from 'node:crypto';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { contexteVendeur } from './owner.js';
import { JOURNAL_ID, journalPropre, noterOffre, noterPaye, gainsDevenusDisponibles, texteNotifParrain } from './parrainage-stats.js';

const SUPABASE_URL = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const service = () => process.env.SUPABASE_SERVICE_KEY || '';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const enc = encodeURIComponent;

// L'empreinte d'un filleul dans le journal du parrain (le parrain lit sa ligne : jamais l'identifiant).
export const cleFilleul = (filleul) => createHash('sha256').update(`vrm-filleul:${String(filleul || '').toLowerCase()}`).digest('hex').slice(0, 16);

// Le journal : { journal, existe } · undefined pas su.
export async function lireJournal(parrain) {
  if (!service() || !UUID.test(String(parrain || ''))) return undefined;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/app_data?owner=eq.${enc(parrain)}&id=eq.${JOURNAL_ID}&select=data&limit=1`, { headers: sbCle(service()) });
    if (!r.ok) return undefined;
    const j = await r.json().catch(() => null);
    if (!Array.isArray(j)) return undefined;
    return { journal: journalPropre(j[0] && j[0].data), existe: !!j[0] };
  } catch (_) { return undefined; }
}
// Modifier le journal : `f(journal)` rend { journal, ...reste } ; écrit seulement si la version lue n'a pas
// bougé (sinon relit et rejoue, 5 fois au plus). Rend { ok, ...reste } · { ok:false } (rien d'écrit).
export async function modifierJournal(parrain, f, essais = 5) {
  for (let i = 0; i < essais; i++) {
    const lu = await lireJournal(parrain);
    if (!lu) return { ok: false };
    const sortie = f(lu.journal);
    if (!sortie || !sortie.journal) return { ok: false };
    if (JSON.stringify(sortie.journal) === JSON.stringify(lu.journal)) return { ok: true, ...sortie, inchange: true };
    const at = new Date().toISOString();
    const data = { ...sortie.journal, rev: lu.journal.rev + 1, le: at };
    try {
      let r;
      if (!lu.existe) {
        r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/app_data`, { method: 'POST', headers: { ...sbCle(service()), 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify([{ owner: parrain, id: JOURNAL_ID, data, updated_at: at }]) });
        if (r.ok) return { ok: true, ...sortie };
        if (r.status === 409) continue;   // écrit entre-temps : relire
        return { ok: false };
      }
      r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/app_data?owner=eq.${enc(parrain)}&id=eq.${JOURNAL_ID}&data->>rev=eq.${lu.journal.rev}`, { method: 'PATCH', headers: { ...sbCle(service()), 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ data, updated_at: at }) });
      if (!r.ok) return { ok: false };
      const rows = await r.json().catch(() => null);
      if (Array.isArray(rows) && rows.length) return { ok: true, ...sortie };
    } catch (_) { return { ok: false }; }
  }
  return { ok: false };
}

// Envoyer au nom du parrain (le chemin existant : préférences, heures calmes, cloche, abonnement).
async function pousser(parrain, n, envoyer) {
  try {
    if (envoyer) return await envoyer(parrain, n);
    const { sendPushToAll, langueDuVendeur } = await import('./push.js');
    return await contexteVendeur.run({ owner: parrain }, async () => {
      const langue = await langueDuVendeur().catch(() => 'fr');
      const t = texteNotifParrain(n.sorte, n.d, langue) || {};
      return sendPushToAll({ cat: n.cat, title: t.title, body: t.body, url: '/?tab=parrainage', tag: n.tag, cle: n.cle });
    });
  } catch (_) { return null; }
}

// ── « TON FILLEUL A PAYÉ » : le gain vient d'être CRÉÉ par le webhook (une fois par facture) ─
// `gain` = la ligne créée (`decisionGain().creer`). Ne lève jamais.
export async function annoncerGain(gain, { envoyer = null } = {}) {
  try {
    if (!gain || !gain.parrain || !gain.facture || gain.annulee_le) return { annonce: false, raison: 'rien' };
    const m = await modifierJournal(String(gain.parrain), (j) => noterPaye(j, gain.facture));
    if (!m.ok) return { annonce: false, raison: 'journal' };
    if (!m.notifier) return { annonce: false, raison: 'deja' };
    await pousser(String(gain.parrain), { cat: 'parrainage', sorte: 'paye', d: { centimes: gain.montant_centimes, dueLe: gain.due_le }, tag: 'parrainage-paye', cle: `parrainage-paye:${gain.facture}` }, envoyer);
    return { annonce: true };
  } catch (_) { return { annonce: false, raison: 'erreur' }; }
}

// ── L'OFFRE D'UN FILLEUL (webhook d'abonnement) ─────────────────────────────
// `offre` = { plan, intervalle, resilie } lue de l'abonnement Stripe (plan : `planDeLAbonnement`), `cle` = l'id
// de l'événement Stripe (un rejeu ne note ni ne notifie deux fois). `rang` / `nom` : pour le texte seulement.
export async function suivreOffre({ parrain, filleul, offre, cle = '', le = new Date().toISOString(), rang = null, nom = null }, { envoyer = null } = {}) {
  try {
    if (!UUID.test(String(parrain || '')) || !UUID.test(String(filleul || '')) || !offre) return { note: false };
    const m = await modifierJournal(String(parrain), (j) => noterOffre(j, cleFilleul(filleul), offre, { cle, le }));
    if (!m.ok) return { note: false, raison: 'journal' };
    if (m.notifier && m.evenement) {
      await pousser(String(parrain), { cat: 'parrainageoffre', sorte: 'hausse', d: { rang, nom, plan: m.evenement.vers.plan, intervalle: m.evenement.vers.intervalle, deltaCentimes: m.evenement.deltaFactureCentimes }, tag: 'parrainage-offre', cle: `parrainage-offre:${cle || cleFilleul(filleul) + ':' + le}` }, envoyer);
    }
    return { note: !!m.evenement, evenement: m.evenement || null, notifie: !!(m.notifier && m.evenement) };
  } catch (_) { return { note: false, raison: 'erreur' }; }
}

// ── « GAIN DISPONIBLE » : le passage quotidien (une fois par facture) ───────
// `etats` = `etatsGains(...)` de CE parrain. Rend le nombre annoncé.
export async function annoncerDisponibles(parrain, etats, { maintenant = Date.now(), envoyer = null } = {}) {
  try {
    const lu = await lireJournal(parrain);
    if (!lu) return { annonces: 0, raison: 'journal' };
    const neufs = gainsDevenusDisponibles(etats, lu.journal, maintenant);
    if (!neufs.length) return { annonces: 0 };
    const m = await modifierJournal(parrain, (j) => { const deja = new Set(j.dispo); const aj = neufs.map((g) => String(g.facture)).filter((f) => !deja.has(f)); return { journal: { ...j, dispo: [...j.dispo, ...aj].slice(-300) }, ajoutes: aj }; });
    if (!m.ok) return { annonces: 0, raison: 'journal' };
    const total = neufs.filter((g) => (m.ajoutes || []).includes(String(g.facture))).reduce((s, g) => s + g.net, 0);
    if (!(total > 0)) return { annonces: 0 };
    await pousser(parrain, { cat: 'parrainagedispo', sorte: 'dispo', d: { centimes: total }, tag: 'parrainage-dispo', cle: `parrainage-dispo:${(m.ajoutes || []).join(',')}`.slice(0, 150) }, envoyer);
    return { annonces: (m.ajoutes || []).length };
  } catch (_) { return { annonces: 0, raison: 'erreur' }; }
}
