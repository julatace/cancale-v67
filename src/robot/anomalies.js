// ══════════════════════════════════════════════════════════════════════════════
//  CE QUI NE VA PAS — VU PAR L'APP, AVANT LUI (19 déc. 2026, app-intelligente, Part C)
// ══════════════════════════════════════════════════════════════════════════════
//  Julien : « l'app repère toute seule ce qui ne va pas » — « il faut pas que ce soit du spamming, et il faut que ça soit
//  expliqué ». PUR : tout arrive en paramètre (scripts/audit-robot-conseils.cjs l'exécute). Chaque anomalie porte :
//    · CE QUI NE VA PAS en 8 mots au plus (`rg.<id>.t1`) ;
//    · POURQUOI VRM le pense, avec la preuve (`rg.<id>.p` et ses `vars` : dates, nombres lus) ;
//    · LE geste qui répare (`geste`) ; « Ignorer » tait CET événement pour de bon (src/robot/guide.js `repondre`).
//  Dite UNE fois par événement prouvé (`evenement`), au calme, jamais la nuit, après sa grâce (`grace`) — src/robot/guide.js.
//  Les contradictions entre chiffres publiés ne sont PAS dites au vendeur : l'écran écrit « — » et la raison part chez
//  Julien (src/fiabilite/verdict.js `invariants*`, src/fiabilite/rapport.js).
//
//  entree = {
//    retirer  : la ligne `vrm_colis_retirer` (Achats) · null
//    aposter  : la ligne `vrm_colis_aposter` (Ventes) · null
//    comptes  : [{ uid, login, lu, achats }] — ses comptes Vinted reliés et leurs DERNIÈRES lectures (`lireCapturesDetail` :
//               `by` = toute lecture, `achats` = la liste des achats ; jamais `updated_at`) · undefined · null
//  }
// ══════════════════════════════════════════════════════════════════════════════
import { colisGardeDepassee, GARDE_MAX_MS } from '../fiabilite/verdict.js';
import { A_RELIRE_MS } from '../comptesLies.js';

export const GRACE_COMPTE_MS = 30 * 60000;        // un onglet fermé une demi-heure n'est pas une coupure
export const ACHATS_JOURS = 4;                    // « des achats pas relus depuis des jours » : 4 jours
const J = 86400e3;
const ts = (x) => { const n = typeof x === 'number' ? x : Date.parse(String(x || '')); return Number.isFinite(n) && n > 0 ? n : null; };
const nom = (c) => String((c && (c.login || c.uid)) || '').slice(0, 40);

export function anomaliesDe(entree = {}, maintenant = Date.now()) {
  const e = entree || {};
  const out = [];
  // A1 · un colis « à retirer » arrivé au-delà de toute garde : son statut est vieux (retiré ou reparti).
  const vieux = colisGardeDepassee(e.retirer, maintenant);
  if (Array.isArray(vieux) && vieux.length) {
    const plusVieux = Math.min(...vieux.map((c) => c.arrivee));
    out.push({ id: 'colis-garde', sorte: 'anomalie', ecrans: ['journee', 'achats'], grace: 0,
      evenement: vieux.map((c) => c.suivi || c.ident || String(c.arrivee)).sort().join(','),
      vars: { n: vieux.length, j: Math.floor((maintenant - plusVieux) / J), max: Math.round(GARDE_MAX_MS / J), arrivee: plusVieux },
      geste: { tab: 'cat_bord', onglet: 'retirer' } });
  }
  // A2 · un compte Vinted relié qui n'a plus été lu depuis 24 h (une coupure) — UNE fois par coupure : l'événement est la
  //      date de SA dernière lecture ; reconnecté puis recoupé, la date change ⇒ une nouvelle coupure.
  // A3 · des achats pas relus depuis 4 jours alors que le compte, lui, est lu (sinon A2 le dit déjà).
  if (Array.isArray(e.comptes)) for (const c of e.comptes) {
    if (!c || !/^\d{1,20}$/.test(String(c.uid || ''))) continue;
    const lu = ts(c.lu);
    if (lu == null) continue;                         // jamais lu : le parcours et Mes sites le disent, pas une coupure
    if (maintenant - lu > A_RELIRE_MS) {
      out.push({ id: 'compte-coupe', sorte: 'anomalie', ecrans: ['journee', 'annonces', 'ventes', 'achats'], grace: GRACE_COMPTE_MS,
        evenement: `${c.uid}:${lu}`, vars: { compte: nom(c), h: Math.floor((maintenant - lu) / 3600e3), lu }, geste: { tab: 'vintedaccounts' }, uid: String(c.uid) });
      continue;
    }
    const ach = ts(c.achats);
    if (ach != null && maintenant - ach > ACHATS_JOURS * J) {
      out.push({ id: 'achats-vieux', sorte: 'anomalie', ecrans: ['journee', 'achats'], grace: GRACE_COMPTE_MS,
        evenement: `${c.uid}:${ach}`, vars: { compte: nom(c), j: Math.floor((maintenant - ach) / J), lu: ach }, geste: { tab: 'achats' }, uid: String(c.uid) });
    }
  }
  // A4 · une vente à envoyer dont la date limite LUE tombe aujourd'hui ou demain et qui n'a PAS de bordereau (champ `bord`
  //      posé par Ventes : `false` prouvé ; absent = pas su ⇒ rien).
  const L = e.aposter && Array.isArray(e.aposter.liste) ? e.aposter.liste : [];
  const proches = L.filter((x) => x && x.bord === false && !x.estimee && /^\d{4}-\d{2}-\d{2}/.test(String(x.jour || '')) && Date.parse(String(x.jour).slice(0, 10) + 'T23:59:59Z') - maintenant < 2 * J);
  if (proches.length) out.push({ id: 'vente-sans-bordereau', sorte: 'anomalie', ecrans: ['journee', 'ventes'], grace: 0,
    evenement: proches.map((x) => String(x.num || x.jour)).sort().join(','), vars: { n: proches.length }, geste: { tab: 'ventes' } });
  return out;
}
