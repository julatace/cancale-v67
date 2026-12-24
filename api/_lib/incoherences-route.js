// ═══════════════════════════════════════════════════════════════════════════
// LES INCOHÉRENCES D'E-MAILS, CÔTÉ VENDEUR (22 déc. 2026, lot emails-ia) — /api/email-rattacher?mode=incoherences (GET)
// et ?mode=incoherence (POST { cle, choix }). Aucune fonction serverless de plus.
// ═══════════════════════════════════════════════════════════════════════════
// LIRE : SA ligne `email_incoherences` (filtre owner = LUI, session prouvée), les entrées SANS choix d'abord — une
// incohérence choisie (ou « vu ») n'est plus montrée (dite une fois, §2.10). Pas su ⇒ 503, jamais « rien ».
// CHOISIR : SON toucher. Le choix est rangé sur l'entrée (comparer-et-échanger) ; pour un CODE de retrait, la valeur
// gardée est posée sur la ligne de CE colis (`email_track_*` nommée par l'entrée, jamais devinée), avec
// `codeChoisi: { par: 'vendeur' }`. « Un colis pour deux ventes » ne se choisit pas ici (l'identité : « vu » seulement).
// `deps` : { owner, lire(chemin) ⇒ lignes | null, modifier({ id, modifier }) ⇒ true | false | null }.
// ═══════════════════════════════════════════════════════════════════════════
import { ID_INCOHERENCES, choisirIncoherence } from './email-coherence.js';
import { normaliserCode, estFormeCodeRetrait } from './forme-code-retrait.js';

export async function lireIncoherences({ owner, lire }) {
  const l = await lire(`owner=eq.${encodeURIComponent(owner)}&id=eq.${ID_INCOHERENCES}&select=liste:data->liste&limit=1`);
  if (!Array.isArray(l)) return null;
  const liste = l[0] && Array.isArray(l[0].liste) ? l[0].liste : [];
  return { ok: true, ouvertes: liste.filter((x) => x && !x.choix).slice(0, 30), choisies: liste.filter((x) => x && x.choix).length };
}

export async function choisir({ owner, cle, choix, modifier }) {
  if (!/^[0-9a-f]{8,32}$/.test(String(cle || '')) || !['avant', 'apres', 'vu'].includes(choix)) return { code: 400, corps: { ok: false, error: 'demande' } };
  let entree = null;
  const ok = await modifier({ id: ID_INCOHERENCES, modifier: (cur) => { const r = choisirIncoherence(cur, cle, choix); entree = r.entree; return r.data; } });
  if (ok === null) return { code: 503, corps: { ok: false, error: 'base-injoignable' } };
  if (!entree) return { code: 404, corps: { ok: false, error: 'introuvable' } };
  let pose = false;
  if (entree.sorte === 'code' && choix !== 'vu' && /^email_track_[a-z]+_[A-Za-z0-9-]{3,60}$/.test(String(entree.ligne || ''))) {
    const v = normaliserCode(entree[choix] && entree[choix].valeur);
    if (estFormeCodeRetrait(v)) {
      const r = await modifier({ id: entree.ligne, modifier: (cur) => (cur ? { ...cur, code: v, codeChoisi: { par: 'vendeur', at: new Date().toISOString(), cle } } : undefined) });
      pose = r === true;
    }
  }
  return { code: 200, corps: { ok: true, entree, pose } };
}
