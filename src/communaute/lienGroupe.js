// ── LE LIEN D'UN GROUPE, QUI PORTE AUSSI LE PARRAINAGE DE SON CRÉATEUR (26 déc.) ────────────────────────
// Julien : « quand le mec crée un groupe, il peut avoir directement son lien de parrainage : tous ses membres
// rejoignent avec le code de parrainage et il touche l'argent ».
//   https://vrm.center/?tab=communaute&groupe=<code du groupe>&parrain=<code de parrainage du créateur>
// Rien ne se décide ici : le rattachement passe par la route de parrainage EXISTANTE (`rattacher`, api/_lib/parrainage.js :
// compte récent, jamais abonné, jamais soi-même, une fois), l'entrée dans le groupe par la demande EXISTANTE (051).
//   · une personne DÉJÀ connectée qui ouvre le lien rejoint le groupe, sans que le parrainage soit gardé ni présenté ;
//   · un nouveau : le code du groupe attend sur l'appareil (et sur le compte, `user_metadata.groupe`) le temps de l'inscription.
// Règles PURES (le stockage est passé) : exécutées par scripts/audit-communaute-26dec.cjs.
import { CODE_RE, codeDuLien, lienInvitation } from './accompagnement.js';

export const CLE_LIEN_GROUPE = 'vrm_groupe_lien';
export const LIEN_GROUPE_JOURS = 60;   // la durée du lien de parrainage (src/affiliation/lienUniversel.js)
const PARRAIN_RE = /^[A-HJ-NP-Z2-9]{8}$/;
const JOUR = 86400000;

export function lienGroupe(code, codeParrain = '', origine) {
  const base = origine ? lienInvitation(code, origine) : lienInvitation(code);
  const p = String(codeParrain || '').toUpperCase();
  return PARRAIN_RE.test(p) ? `${base}&parrain=${p}` : base;
}

const parrainDe = (search) => { try { const c = String(new URLSearchParams(search || '').get('parrain') || '').trim().toUpperCase(); return PARRAIN_RE.test(c) ? c : ''; } catch (_) { return ''; } };

// À l'arrivée. Rend { groupe, ignorerParrain } : `ignorerParrain` ⇒ l'app ne garde pas le code de parrainage de CE lien.
export function capterLienGroupe(stock, search, { connecte = false, maintenant = Date.now() } = {}) {
  const groupe = codeDuLien(search);
  if (!groupe) return { groupe: '', ignorerParrain: false };
  const parrain = connecte ? '' : parrainDe(search);
  try { stock.setItem(CLE_LIEN_GROUPE, JSON.stringify({ code: groupe, parraine: !!parrain, le: new Date(maintenant).toISOString() })); } catch (_) {}
  return { groupe, ignorerParrain: connecte };
}

// Le groupe qui attend cette personne : { code, parraine } ou null. `meta` = user_metadata (inscription finie sur un autre
// appareil) ; `fait` = le dernier code déjà traité (réglage synchronisé) : jamais proposé deux fois.
export function groupeEnAttente({ stock = null, meta = null, fait = '', maintenant = Date.now() } = {}) {
  try {
    const o = JSON.parse((stock && stock.getItem(CLE_LIEN_GROUPE)) || 'null');
    const t = Date.parse((o && o.le) || '');
    if (o && CODE_RE.test(String(o.code || '')) && Number.isFinite(t) && maintenant - t <= LIEN_GROUPE_JOURS * JOUR) return { code: o.code, parraine: o.parraine === true };
  } catch (_) {}
  const m = String((meta && meta.groupe) || '').toUpperCase();
  return CODE_RE.test(m) && m !== fait ? { code: m, parraine: !!(meta && PARRAIN_RE.test(String(meta.parrain || '').toUpperCase())) } : null;
}
export function oublierGroupe(stock) { try { stock.removeItem(CLE_LIEN_GROUPE); } catch (_) {} }
