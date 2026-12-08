// ── src/favorisModelesLigne.js — LIRE ET RANGER SES MODÈLES DE MESSAGES AUX FAVORIS (8 déc., ext. 5.580 `modelestirage`) ──
// La valeur est celle du panneau de l'extension : `vinted_bleam.comptes[uid].favMessages` dans la ligne `vrm_reglages_auto`
// (une clé présente dans la ligne gagne sur `main`, `superposerReglagesAuto`). Écriture : relire, fusionner, réécrire en
// comparer-et-échanger sur `rev` (`reglageAutoNormalise` : UNE section d'UN compte, les autres ne bougent pas). Une lecture
// ratée n'écrit RIEN. Puis la copie « d'avant » (`vrm_favoris_reglages_{uid}`) comme le fait le panneau (`enregistrer`).
// opts : { base, headers, owner, ownerActuel(), uid, local (la valeur `vinted_bleam` de `main` sur cet appareil), fetcher }.
import { REGLAGES_AUTO_ID, reglageAutoNormalise, ligneAvecReglage } from './reglagesAutoLigne.js';
import { lireReglagesFavoris, sauverReglagesFavoris } from './reglagesFavoris.js';
import { favMessagesAvecModeles, copieAncienne } from './favorisModeles.js';

const okUid = (u) => /^\d{1,20}$/.test(String(u || ''));
async function lireLigne({ base, headers, owner, ownerActuel, fetcher = fetch }) {
  const r = await fetcher(`${base}/rest/v1/app_data?id=eq.${REGLAGES_AUTO_ID}&owner=eq.${encodeURIComponent(owner)}&select=data`, { headers, cache: 'no-store' });
  if (!r.ok) return undefined;
  const rows = await r.json();
  if (!Array.isArray(rows) || (ownerActuel && ownerActuel() !== owner)) return undefined;
  return { existe: rows.length > 0, d: rows[0] && rows[0].data && typeof rows[0].data === 'object' ? rows[0].data : null };
}
const bleamDeLigne = (d, local) => (d && d.cles && typeof d.cles === 'object' && Object.prototype.hasOwnProperty.call(d.cles, 'vinted_bleam') ? d.cles.vinted_bleam : local);
const fmDe = (bleam, uid) => { const c = bleam && typeof bleam === 'object' && bleam.comptes && typeof bleam.comptes === 'object' ? bleam.comptes[String(uid)] : null; return c && typeof c === 'object' && c.favMessages && typeof c.favMessages === 'object' ? c.favMessages : null; };

// → { fm (ou null), ancien: { message, variantes } | null } ; undefined = pas su (rien ne s'écrit).
export async function lireModelesFavoris(opts) {
  if (!opts || !opts.owner || !okUid(opts.uid)) return undefined;
  try {
    const l = await lireLigne(opts);
    if (l === undefined) return undefined;
    let ancien = null;
    try {
      const a = await lireReglagesFavoris({ uid: opts.uid, owner: opts.owner, ownerActuel: opts.ownerActuel, base: opts.base, headers: opts.headers, fetcher: opts.fetcher });
      ancien = a && a.enregistres ? { message: a.message, variantes: a.variantes || [] } : null;
    } catch (_) { return undefined; }   // ses textes d'avant pas lus : on ne montre (ni ne range) rien qui les ferait disparaître
    return { fm: fmDe(bleamDeLigne(l.d, opts.local), opts.uid), ancien };
  } catch (_) { return undefined; }
}

// Range ses modèles (déjà vérifiés par `verifierModeles`). → { ok: true, fm } | { ok: false, code }.
export async function rangerModelesFavoris(opts, modeles) {
  const { base, headers, owner, ownerActuel, uid, fetcher = fetch } = opts || {};
  if (!owner || !okUid(uid)) return { ok: false, code: 'compte' };
  const copie = copieAncienne(modeles);
  if (!copie) return { ok: false, code: 'sure' };
  // 1. La copie « d'avant » (comme le panneau) : ses autres réglages (offre, rythme, délai) relus et gardés.
  try {
    const a = await lireReglagesFavoris({ uid, owner, ownerActuel, base, headers, fetcher });
    const { enregistres, ...reste } = a; void enregistres;
    await sauverReglagesFavoris({ uid, owner, ownerActuel, base, headers, fetcher }, Object.assign({}, reste, { message: copie.message, variantes: copie.variantes }));
  } catch (_) { return { ok: false, code: 'ecriture' }; }
  // 2. SES modèles dans la ligne, comparer-et-échanger.
  for (let n = 0; n < 5; n++) {
    if (ownerActuel && ownerActuel() !== owner) return { ok: false, code: 'session' };
    let l; try { l = await lireLigne({ base, headers, owner, ownerActuel, fetcher }); } catch (_) { l = undefined; }
    if (l === undefined) return { ok: false, code: 'lecture' };
    const d = l.d, actuelle = bleamDeLigne(d, opts.local);
    const valeur = favMessagesAvecModeles(fmDe(actuelle, uid), modeles);
    const r = reglageAutoNormalise('vinted_bleam', { uid: String(uid), section: 'favMessages', valeur }, actuelle, false, Date.now());
    if (!r.ok) return { ok: false, code: r.code || 'forme' };
    const rev0 = d && Number.isSafeInteger(d.rev) && d.rev >= 0 ? d.rev : null;
    const data = Object.assign(ligneAvecReglage(d, 'vinted_bleam', r.valeur, 'app', Date.now()), { rev: (rev0 || 0) + 1 });
    try {
      const w = !l.existe
        ? await fetcher(`${base}/rest/v1/app_data?on_conflict=owner,id`, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify([{ id: REGLAGES_AUTO_ID, owner, data }]) })
        : await fetcher(`${base}/rest/v1/app_data?id=eq.${REGLAGES_AUTO_ID}&owner=eq.${encodeURIComponent(owner)}&${rev0 == null ? 'data->>rev=is.null' : `data->>rev=eq.${rev0}`}&select=id`, { method: 'PATCH', headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ data }) });
      if (!w.ok) return { ok: false, code: 'ecriture' };
      const out = await w.json().catch(() => null);
      if (Array.isArray(out) && out.length) return { ok: true, fm: valeur };
    } catch (_) { return { ok: false, code: 'ecriture' }; }
  }
  return { ok: false, code: 'conflit' };
}
