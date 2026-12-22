// ═══════════════════════════════════════════════════════════════════════════
// LA LECTURE PONCTUELLE DU GRATUIT — `POST /api/compte?mode=lecture-ponctuelle` (22 déc.)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (22 déc.) : le Gratuit est mis à jour UNIQUEMENT quand il ouvre l'app (ou le panneau de l'extension) : une
// lecture ponctuelle, rien en tâche de fond. L'app (src/abonnement/lecturePonctuelle.js) appelle cette route à
// l'ouverture et au retour sur l'onglet ; le serveur range la date (sa DERNIÈRE UTILISATION, qui compte aussi pour
// l'effacement après 3 mois) et ouvre une FENÊTRE de 10 min (`vrm_ouverture_noter`, migration 071). Pendant la fenêtre,
// la route `lignes-geste` range les lectures de l'extension ; hors fenêtre, elle les refuse (`hors-fenetre`).
// Les autres plans n'ont pas de fenêtre : `{ ok: true, fenetre: null }` (rien n'est écrit).
// Une ouverture ne rouvre la fenêtre qu'une fois par 5 min (`OUVERTURE_ESPACEMENT_MS`, tenu par la base).
// Rend `{ ok, plan, fenetreJusqua }` ; migration absente ⇒ 503 `pas-su` (et `lignes-geste` laisse passer, comme avant :
// rien n'est perdu).
// À son retour, ses NUMÉROS DE RANGEMENT gardés à part (s'il avait été effacé) lui sont rendus par la même fonction SQL.
// ═══════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { prendreDebit, refuserTropVite } from './debit-vendeur.js';
import { PLAN_GRATUIT, PLAN_EXTENSION } from './plan-regle.js';
import { FENETRE_LECTURE_MS, OUVERTURE_ESPACEMENT_MS } from './gratuits-legers.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
export const DEBIT_LECTURE_PONCTUELLE = Object.freeze({ parMinute: 6, parHeure: 60 });
// Les plans dont la DERNIÈRE UTILISATION est rangée (le Gratuit : sa fenêtre et son effacement ; l'Extension : sa date
// seulement, jamais effacée — une ligne d'activité ne coûte rien et dit au propriétaire qui revient).
export const PLANS_ACTIVITE = Object.freeze([PLAN_GRATUIT, PLAN_EXTENSION]);

export async function noterOuverture(owner, plan, S, fetcher = fetchAvecDelai) {
  try {
    const r = await fetcher(`${SUPABASE_URL}/rest/v1/rpc/vrm_ouverture_noter`, {
      method: 'POST', headers: { ...sbCle(S), 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_owner: owner, p_fenetre_s: plan === PLAN_GRATUIT ? Math.round(FENETRE_LECTURE_MS / 1000) : 0, p_espacement_s: Math.round(OUVERTURE_ESPACEMENT_MS / 1000) }),
    }, 8000);
    if (!r.ok) return undefined;
    const v = await r.json();
    const t = Date.parse(v || '');
    return Number.isFinite(t) ? t : null;
  } catch (_) { return undefined; }
}

export async function routeLecturePonctuelle(req, res, deps) {
  const repondre = (code, c) => res.status(code).json(c);
  const u = await deps.utilisateurDe(req);
  if (u === undefined) return repondre(503, { ok: false, raison: 'pas-su' });
  if (!u) return repondre(401, { ok: false, raison: 'session' });
  const d0 = prendreDebit('lecture-ponctuelle', u.id, { regles: { 'lecture-ponctuelle': DEBIT_LECTURE_PONCTUELLE } });
  if (!d0.ok) return refuserTropVite(res, d0);
  const acc = await deps.accesDe(req);
  if (acc === undefined) return repondre(503, { ok: false, raison: 'pas-su' });
  const p = await deps.planDe(u.id, acc);
  if (!p || p.plan === undefined) return repondre(503, { ok: false, raison: 'pas-su' });
  if (!acc.obligatoire || !PLANS_ACTIVITE.includes(p.plan)) return repondre(200, { ok: true, plan: p.plan || null, fenetre: null });
  const S = process.env.SUPABASE_SERVICE_KEY || '';
  if (!S) return repondre(503, { ok: false, raison: 'pas-su' });
  const f = await (deps.noter || noterOuverture)(u.id, p.plan, S);
  if (f === undefined) return repondre(503, { ok: false, raison: 'pas-su' });
  return repondre(200, { ok: true, plan: p.plan, fenetreJusqua: p.plan === PLAN_GRATUIT && f ? new Date(f).toISOString() : null });
}
