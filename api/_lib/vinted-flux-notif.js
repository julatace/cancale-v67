// ═══════════════════════════════════════════════════════════════════════════
// LE FLUX DE NOTIFICATIONS DE VINTED → LE TÉLÉPHONE (22 déc. 2026, finitions-22dec) — la lecture et l'envoi
// ═══════════════════════════════════════════════════════════════════════════
// La règle est PURE dans api/_lib/vinted-flux.js ; ici : lire (projections, §4.4), RÉSERVER puis envoyer.
//   · rien n'est lu si aucun type n'est allumé (éteint par défaut : coût nul) ;
//   · le mémo `vrm_vinted_flux_vu` est écrit AVANT l'envoi, en un comparer-et-échanger (`modifierCas`) : deux passages
//     en même temps n'envoient jamais deux fois la même notification ; une écriture ratée ⇒ rien n'est envoyé ;
//   · une lecture ratée (`null`) ⇒ rien (« pas su » ne vaut pas « rien de neuf ») ;
//   · le N° : seulement celui de SON article (favori reçu), par l'identifiant d'annonce, jamais par le titre (§5).
// Appelé au passage de 15 min du cron (`moment=groupe`, api/ship-reminders.js `passageFluxVinted`), vendeur par vendeur,
// seulement chez qui a allumé un type.
// Les dépendances sont passées (`deps`) : le banc et l'audit servent les vraies formes.
// ═══════════════════════════════════════════════════════════════════════════
import { trierFlux, typeAllume, TYPES_VRM, CAT_FLUX, MEMO_FLUX, idArticle } from './vinted-flux.js';
import { lienNotif, DESTINATIONS } from './lien-notif.js';

const RE_UID = /^\d{1,20}$/;
export function urlFlux(type) {
  if (type === 'favoriRecu') return DESTINATIONS.favorisFile();
  if (type === 'evaluation' || type === 'abonne') return lienNotif('messages', { site: 'vinted' });
  return lienNotif('achats', { site: 'vinted' });
}

// deps : { prefs, lire(chemin) → tableau | null, cas(id, modif) → true | false | null, pousser(notif), maintenant }
export async function notifierFluxVinted(deps) {
  const { prefs, lire, cas, pousser, maintenant = Date.now() } = deps || {};
  if (!prefs || typeof prefs !== 'object') return { fait: false, raison: 'préférences pas lues — rien' };
  if (!TYPES_VRM.some((t) => typeAllume(prefs, t))) return { fait: false, raison: 'aucun type allumé — rien lu' };
  const [rows, comptes] = await Promise.all([
    lire('app_data?id=like.harvest_%25_notifications&select=id,uid:data->>uid,notifications:data->payload->notifications'),
    lire('vinted_accounts?select=vinted_user_id,login'),
  ]);
  if (!Array.isArray(rows)) return { fait: false, raison: 'flux pas lu — rien' };
  const logins = Array.isArray(comptes) ? Object.fromEntries(comptes.filter((c) => c && RE_UID.test(String(c.vinted_user_id))).map((c) => [String(c.vinted_user_id), String(c.login || '')])) : {};
  const plusieurs = Object.keys(logins).length > 1;
  const flux = rows.map((r) => ({ uid: String((r && r.uid) || ''), notifications: r && Array.isArray(r.notifications) ? r.notifications : null }))
    .filter((f) => RE_UID.test(f.uid) && f.notifications && `harvest_${f.uid}_notifications` === String(rows.find((r) => String(r.uid) === f.uid).id));
  if (!flux.length) return { fait: true, envoyees: 0, raison: 'aucun flux capté' };
  // Le N° des articles À LUI (favori reçu) : la carte de l'app, projetée article par article (jamais `main` entière).
  const items = [...new Set(flux.flatMap((f) => f.notifications.filter((n) => n && Number(n.entry_type) === 20).map(idArticle)).filter(Boolean))].slice(0, 40);
  let numeroDItem = {};
  if (items.length) {
    const m = await lire(`app_data?id=eq.main&select=${items.map((i) => `n${i}:data->vinted_annonce_numeros->"${i}"->>numero`).join(',')}`);
    const l = Array.isArray(m) && m[0] ? m[0] : {};
    numeroDItem = Object.fromEntries(items.filter((i) => typeof l['n' + i] === 'string').map((i) => [i, l['n' + i]]));
  }
  let envois = [];
  const r = await cas(MEMO_FLUX, (d) => {
    const memo = d && d.comptes && typeof d.comptes === 'object' && !Array.isArray(d.comptes) ? d.comptes : {};
    envois = [];
    const apres = { ...memo };
    for (const f of flux) {
      const t = trierFlux({ payload: { notifications: f.notifications }, memoCompte: memo[f.uid], prefs, compte: logins[f.uid] || '', plusieursComptes: plusieurs, numeroDItem, maintenant });
      if (!t.memoApres) continue;
      apres[f.uid] = t.memoApres;
      envois.push(...t.envois.map((e) => ({ ...e, uid: f.uid })));
    }
    return { ...(d || {}), comptes: apres };
  });
  if (r !== true) return { fait: false, raison: r === null ? 'mémo pas écrit — rien envoyé' : 'rien à écrire' };
  let envoyees = 0;
  for (const e of envois.slice(0, 10)) {
    try { await pousser({ cat: CAT_FLUX, title: e.title, body: e.body, tag: 'vrm-flux-' + e.k.slice(0, 80), cle: 'flux:' + e.uid + ':' + e.k.slice(0, 80), url: urlFlux(e.type) }); envoyees++; } catch (_) { /* une notification ratée n'en bloque aucune autre */ }
  }
  return { fait: true, envoyees };
}
