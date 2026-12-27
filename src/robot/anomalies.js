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
//    comptes  : [{ uid, login, lu, achats, ventes }] — ses comptes Vinted reliés et leurs DERNIÈRES lectures (`lireCapturesDetail` :
//               `by` = toute lecture, `achats` = la liste des achats ; jamais `updated_at`) · undefined · null
//  }
// ══════════════════════════════════════════════════════════════════════════════
import { colisGardeDepassee, GARDE_MAX_MS } from '../fiabilite/verdict.js';
import { A_RELIRE_MS } from '../comptesLies.js';
import { jourParis, jourDecale } from '../dateParis.js';
import { lectureFraiche, colisSurs, FRAIS_COLIS_MS, FRAIS_VENTES_MS, LECTURE_ARRETEE_MS } from './parole.js';

export const GRACE_COMPTE_MS = 30 * 60000;        // un onglet fermé une demi-heure n'est pas une coupure
export const ACHATS_JOURS = 4;                    // « des achats pas relus depuis des jours » : 4 jours
const J = 86400e3;
const ts = (x) => { const n = typeof x === 'number' ? x : Date.parse(String(x || '')); return Number.isFinite(n) && n > 0 ? n : null; };
const nom = (c) => String((c && (c.login || c.uid)) || '').slice(0, 40);

export function anomaliesDe(entree = {}, maintenant = Date.now()) {
  const e = entree || {};
  const out = [];
  // A1 · un colis « à retirer » arrivé au-delà de toute garde : son statut est vieux (retiré ou reparti). La liste d'Achats doit
  //      être du jour : relue 40 jours plus tard, elle faisait dire « 4 colis au point depuis trop longtemps » pour des colis retirés.
  const vieux = lectureFraiche(e.retirer && e.retirer.at, FRAIS_COLIS_MS, maintenant) ? colisGardeDepassee(e.retirer, maintenant) : null;
  if (Array.isArray(vieux) && vieux.length) {
    const plusVieux = Math.min(...vieux.map((c) => c.arrivee));
    const ids = vieux.map((c) => c.ident || c.nums || String(c.arrivee)).sort();
    out.push({ id: 'colis-garde', sorte: 'anomalie', utile: 'geste', ecrans: ['journee', 'achats'], grace: 0,
      evenement: ids.join(','), ids,
      vars: { n: vieux.length, j: Math.floor((maintenant - plusVieux) / J), max: Math.round(GARDE_MAX_MS / J), arrivee: plusVieux },
      geste: { tab: 'cat_bord', onglet: 'retirer' } });
  }
  // A2 · VINTED N'EST PLUS LU : aucun de ses comptes relu depuis 48 h — l'extension ne tourne plus. UN message, une fois par arrêt
  //      (l'événement est la date de la dernière lecture). ⚠️ (26 déc.) Un compte PAS OUVERT n'est pas un compte coupé : avec neuf
  //      comptes, le robot disait « X n'est plus lu » pour chacun, à chaque fois. Ceux-là se lisent dans Mes comptes et dans
  //      « Demander au robot » (« N comptes n'ont pas été relus »).
  if (Array.isArray(e.comptes)) {
    const lus = e.comptes.filter((c) => c && /^\d{1,20}$/.test(String(c.uid || ''))).map((c) => ts(c.lu)).filter((x) => x != null);
    const dernier = lus.length ? Math.max(...lus) : null;                 // jamais lu : le parcours et Mes sites le disent
    if (dernier != null && maintenant - dernier > LECTURE_ARRETEE_MS) {
      out.push({ id: 'lecture-arretee', sorte: 'anomalie', utile: 'geste', ecrans: ['journee', 'annonces', 'ventes', 'achats'], grace: GRACE_COMPTE_MS,
        evenement: String(dernier), vars: { n: Math.floor((maintenant - dernier) / J), j: Math.floor((maintenant - dernier) / J), lu: dernier }, geste: { tab: 'vintedaccounts' } });
    }
    // A3 · des achats pas relus depuis 4 jours alors que le compte, lui, est lu : l'écran Achats le dit ; ici, à sa demande seulement.
    for (const c of e.comptes) {
      if (!c || !/^\d{1,20}$/.test(String(c.uid || ''))) continue;
      const lu = ts(c.lu), ach = ts(c.achats);
      if (lu == null || maintenant - lu > A_RELIRE_MS || ach == null || maintenant - ach <= ACHATS_JOURS * J) continue;
      out.push({ id: 'achats-vieux', sorte: 'anomalie', ecrans: ['journee', 'achats'], grace: GRACE_COMPTE_MS,
        evenement: `${c.uid}:${ach}`, vars: { compte: nom(c), j: Math.floor((maintenant - ach) / J), lu: ach }, geste: { tab: 'achats' }, uid: String(c.uid) });
    }
  }
  // A4 · une vente à envoyer dont la date limite LUE tombe aujourd'hui ou demain et qui n'a PAS de bordereau (champ `bord`
  //      posé par Ventes : `false` prouvé ; absent = pas su ⇒ rien). La liste de Ventes doit être du jour, la date pas déjà passée.
  const auj = jourParis(maintenant), demain = jourDecale(auj, 1);
  const L = e.aposter && Array.isArray(e.aposter.liste) && lectureFraiche(e.aposter.at, FRAIS_COLIS_MS, maintenant)
    ? colisSurs(e.aposter, (u) => { const c = (Array.isArray(e.comptes) ? e.comptes : []).find((x) => x && String(x.uid) === u); return !!c && lectureFraiche(ts(c.ventes), FRAIS_VENTES_MS, maintenant); }) : [];
  const proches = L.filter((x) => x && x.bord === false && !x.estimee && [auj, demain].includes(String(x.jour || '').slice(0, 10)));
  if (proches.length) {
    const ids = proches.map((x) => String(x.tx || x.num || x.jour)).sort();
    out.push({ id: 'vente-sans-bordereau', sorte: 'anomalie', utile: 'geste', ecrans: ['journee', 'ventes'], grace: 0,
      evenement: ids.join(','), ids, vars: { n: proches.length }, geste: { tab: 'ventes' } });
  }
  return out;
}
