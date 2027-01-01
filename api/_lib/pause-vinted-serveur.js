// ── LA PAUSE VINTED, VUE ET POSÉE PAR LE RELAIS DU SERVEUR (29 déc., revue des garde-fous) ─────────────────────────────
// `/api/vinted-proxy` lit Vinted depuis l'adresse de VRM avec les jetons du compte. Il échappait aux garde-fous de
// l'extension : la pause posée sur un 403/429 (`vrmPauseVinted`, dans le navigateur) et l'arrêt à la vérification
// anti-robot (`secu…robot`) n'étaient pas vus, et un 403/429 reçu ici ne posait aucune pause.
// Une ligne `app_data` du vendeur par compte, `vrm_pause_vinted_{uid}` : `{ jusqua, robot, statut, niveau, par, at }`.
//  · l'extension l'écrit quand ELLE pose une pause (tous les comptes de ce navigateur) ou s'arrête sur une vérification ;
//  · le relais l'écrit quand Vinted LUI répond 403 ou 429 (mêmes paliers que l'extension : 15, 30, 60, 120, 240 min, ou le
//    Retry-After s'il est plus long, borné à 24 h) ;
//  · le relais la lit AVANT chaque appel : pause en cours ou vérification ⇒ rien ne part. « Pas su » ne vaut pas « oui » :
//    lecture ratée ⇒ rien ne part non plus.
export const idPauseVinted = (uid) => `vrm_pause_vinted_${String(uid)}`;
export const PALIERS_MIN = [15, 30, 60, 120, 240];
const OUBLI_MS = 6 * 3600000, MAX_MS = 24 * 3600000;

// `lire(chemin)` → tableau | null. Rend { ok:true } · { ok:false, raison:'pause'|'robot', resteMs } · { ok:false, raison:'base' }.
export async function pauseServeurEnCours(lire, owner, uid, maintenant = Date.now()) {
  const k = String(uid || '');
  if (!/^\d{1,20}$/.test(k) || !owner) return { ok: false, raison: 'base' };
  const l = await lire(`app_data?select=j:data->>jusqua,r:data->>robot&id=eq.${encodeURIComponent(idPauseVinted(k))}&owner=eq.${encodeURIComponent(owner)}&limit=1`);
  if (!Array.isArray(l)) return { ok: false, raison: 'base' };
  const x = l[0];
  if (!x) return { ok: true };
  const fin = Math.min(Number(x.j) || 0, maintenant + MAX_MS);
  if (!(fin > maintenant)) return { ok: true };
  return { ok: false, raison: x.r === 'true' ? 'robot' : 'pause', resteMs: fin - maintenant };
}

// Le Retry-After de Vinted, en ms (secondes ou date HTTP), borné à 24 h ; absent ou illisible ⇒ 0.
export function retryAfterMs(v, maintenant = Date.now()) {
  const s = String(v == null ? '' : v).trim();
  if (!s) return 0;
  if (/^\d{1,9}$/.test(s)) return Math.min(Number(s) * 1000, MAX_MS);
  const d = Date.parse(s);
  return Number.isFinite(d) && d > maintenant ? Math.min(d - maintenant, MAX_MS) : 0;
}

// Pose la pause après un 403/429 reçu par le relais. `io` : { lire, inserer(ligne) → 1|0|null, modifier(chemin, corps) → n|null }.
// Une pause déjà en cours ne monte pas ; une pause finie depuis moins de 6 h fait monter d'un palier. Rend la fin posée ou null.
export async function poserPauseServeur(io, owner, uid, statut, retryMs = 0, maintenant = Date.now()) {
  const k = String(uid || '');
  if (!/^\d{1,20}$/.test(k) || !owner) return null;
  const id = idPauseVinted(k);
  const filtre = `id=eq.${encodeURIComponent(id)}&owner=eq.${encodeURIComponent(owner)}`;
  const l = await io.lire(`app_data?select=j:data->>jusqua,n:data->>niveau,r:data->>robot&${filtre}&limit=1`);
  const cur = Array.isArray(l) && l[0] ? l[0] : null;
  const jusq0 = cur ? Number(cur.j) || 0 : 0;
  if (jusq0 > maintenant) return jusq0;
  const recent = jusq0 && maintenant - jusq0 < OUBLI_MS;
  const niveau = recent ? Math.min((Number(cur.n) || 0) + 1, PALIERS_MIN.length) : 1;
  const ms = Math.min(Math.max(PALIERS_MIN[niveau - 1] * 60000, Number(retryMs) || 0), MAX_MS);
  const data = { jusqua: maintenant + ms, niveau, statut: Number(statut) || 0, robot: false, par: 'serveur', at: new Date(maintenant).toISOString() };
  const horo = new Date(maintenant).toISOString();
  if (cur) { const n = await io.modifier(`app_data?${filtre}&select=id`, { data, updated_at: horo }); if (n === 1) return data.jusqua; }
  const n = await io.inserer({ id, owner, data, updated_at: horo });
  if (n === 1) return data.jusqua;
  if (n === 0) { const m = await io.modifier(`app_data?${filtre}&select=id`, { data, updated_at: horo }); if (m === 1) return data.jusqua; }
  return null;
}
