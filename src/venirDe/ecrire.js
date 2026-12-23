// ── src/venirDe/ecrire.js — ÉCRIRE CE QUE « VENIR DE VINTEX OU BLEAM » A MONTRÉ (23 déc., idée 7) ────────────────────────
// Seulement ce que le PLAN (./venirDe.js `planImport`) a mis dans `ecrire`, sur SON toucher « Importer ». Chaque écriture est
// un relire-fusionner-réécrire en comparer-et-échanger sur `rev` de la ligne `vrm_reglages_auto` (la même que le panneau) :
// une lecture ratée n'écrit RIEN (§5). Trois écritures, chacune par la règle qui la possède :
//   · prix mini : `pmNormalise` (src/prixMiniPose.js), par IDENTIFIANT d'annonce (`parItem`), jamais par titre ;
//   · messages types : `rangerModelesFavoris` (src/favorisModelesLigne.js), ses modèles du compte choisi ;
//   · rythme : `reglageAutoNormalise('vinted_cadence', …)` (src/reglagesAutoLigne.js), avec SA confirmation si plus vite.
// opts : { base, headers, owner, ownerActuel(), fetcher, uid, local (`vinted_bleam` de cet appareil) }.
import { REGLAGES_AUTO_ID, reglageAutoNormalise, ligneAvecReglage } from '../reglagesAutoLigne.js';
import { PM_CLE, pmNormalise } from '../prixMiniPose.js';
import { rangerModelesFavoris } from '../favorisModelesLigne.js';
import { nouvelIdModele } from '../favorisModeles.js';

async function lireLigne({ base, headers, owner, ownerActuel, fetcher = fetch }) {
  try {
    const r = await fetcher(`${base}/rest/v1/app_data?id=eq.${REGLAGES_AUTO_ID}&owner=eq.${encodeURIComponent(owner)}&select=data`, { headers, cache: 'no-store' });
    if (!r.ok) return undefined;
    const rows = await r.json();
    if (!Array.isArray(rows) || (ownerActuel && ownerActuel() !== owner)) return undefined;
    return { existe: rows.length > 0, d: rows[0] && rows[0].data && typeof rows[0].data === 'object' ? rows[0].data : null };
  } catch (_) { return undefined; }
}
// Une modification de la ligne : `calcul(d)` ⇒ { cle, valeur } | { refus } ; 5 essais au plus.
async function modifierLigne(opts, calcul) {
  const { base, headers, owner, ownerActuel, fetcher = fetch } = opts || {};
  if (!owner) return { ok: false, code: 'session' };
  for (let n = 0; n < 5; n++) {
    if (ownerActuel && ownerActuel() !== owner) return { ok: false, code: 'session' };
    const l = await lireLigne({ base, headers, owner, ownerActuel, fetcher });
    if (l === undefined) return { ok: false, code: 'lecture' };
    const c = calcul(l.d);
    if (!c || c.refus) return { ok: false, code: (c && c.refus) || 'forme' };
    const rev0 = l.d && Number.isSafeInteger(l.d.rev) && l.d.rev >= 0 ? l.d.rev : null;
    const data = Object.assign(ligneAvecReglage(l.d, c.cle, c.valeur, 'app', Date.now()), { rev: (rev0 || 0) + 1 });
    try {
      const w = !l.existe
        ? await fetcher(`${base}/rest/v1/app_data?on_conflict=owner,id`, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify([{ id: REGLAGES_AUTO_ID, owner, data }]) })
        : await fetcher(`${base}/rest/v1/app_data?id=eq.${REGLAGES_AUTO_ID}&owner=eq.${encodeURIComponent(owner)}&${rev0 == null ? 'data->>rev=is.null' : `data->>rev=eq.${rev0}`}&select=id`, { method: 'PATCH', headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ data }) });
      if (!w.ok) return { ok: false, code: 'ecriture' };
      const out = await w.json().catch(() => null);
      if (Array.isArray(out) && out.length) return { ok: true };
    } catch (_) { return { ok: false, code: 'ecriture' }; }
  }
  return { ok: false, code: 'conflit' };
}

// Les prix mini du plan, en UNE écriture (chaque entrée passe par `pmNormalise`, par identifiant d'annonce).
// `liste` : [{ item, min }] ; `prixDe(item)` ⇒ le prix de l'annonce lue (le prix mini ne peut pas le dépasser).
export async function ecrirePrixMini(opts, liste, prixDe = () => null) {
  const L = (Array.isArray(liste) ? liste : []).filter((x) => x && /^\d{1,20}$/.test(String(x.item)));
  if (!L.length) return { ok: true, n: 0 };
  const r = await modifierLigne(opts, (d) => {
    let v = d && d.cles ? d.cles[PM_CLE] : null;
    const t = Date.now();
    for (const x of L) {
      const p = pmNormalise({ item: String(x.item), min: x.min, prix: prixDe(String(x.item)) }, v, t, (s) => String(s));
      if (!p.ok) return { refus: p.code || 'forme' };
      v = p.valeur;
    }
    return { cle: PM_CLE, valeur: v };
  });
  return r.ok ? { ok: true, n: L.length } : r;
}

// Ses messages types : la liste FINALE du plan devient ses modèles du compte `uid` (ids gardés pour ceux qui existaient).
export async function ecrireMessages(opts, textes, avant = []) {
  const pris = [];
  const modeles = (Array.isArray(textes) ? textes : []).map((t) => {
    const a = (Array.isArray(avant) ? avant : []).find((m) => m && String(m.texte || '').trim() === String(t).trim() && !pris.includes(m.id));
    const id = a ? a.id : nouvelIdModele([...pris, ...(avant || []).map((m) => m && m.id)]);
    pris.push(id);
    return { id, texte: String(t) };
  });
  return rangerModelesFavoris(opts, modeles);
}

// Le rythme du compte `uid` (les champs du plan) ; plus vite que les défauts ⇒ `confirme` exigé par la règle.
export async function ecrireRythme(opts, champs, confirme = false) {
  const uid = String(opts && opts.uid || '');
  return modifierLigne(opts, (d) => {
    const actuelle = d && d.cles ? d.cles.vinted_cadence : null;
    const prec = actuelle && actuelle.comptes && actuelle.comptes[uid] && typeof actuelle.comptes[uid] === 'object' ? actuelle.comptes[uid] : {};
    const demande = Object.assign({}, prec, champs, { uid });
    delete demande.at;
    const r = reglageAutoNormalise('vinted_cadence', demande, actuelle, confirme === true, Date.now());
    return r.ok ? { cle: 'vinted_cadence', valeur: r.valeur } : { refus: r.code || 'forme' };
  });
}
