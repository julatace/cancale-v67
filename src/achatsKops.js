// ═══════════════════════════════════════════════════════════════════════════
// src/achatsKops.js — ACHATS « COMME KOPS » : ONGLETS DE STATUT, DÉLAI DE RETRAIT, FRISE DU COLIS (2 déc.)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (3 captures d'un outil concurrent) : « voici à quoi ressemblent les achats sur Kops, je veux que tu fasses pareil
// pour VRM ». On reprend l'ORGANISATION (onglets de statut à compteurs, tableau, groupement par point, fenêtre de suivi),
// jamais une règle neuve. Module PUR : l'écran lui passe l'étape DÉJÀ calculée (`etapeAchat`, App.jsx) et ce qu'il a
// relié PAR IDENTITÉ (le colis de SA transaction, la ligne du transporteur de SON n°, le suivi Vinted de SA transaction).
//   · `ongletAchat` — l'onglet d'un achat, à partir de SA catégorie (`categorieAchat`) et du statut Vinted LU :
//       paye ⇒ preparation · route ⇒ livraison · retirer ⇒ retirer · arrive non finalisé ⇒ valider · arrive finalisé ⇒
//       terminees · renvoyer / retourne ⇒ litige · annule ⇒ annulees. Un statut que `etapeAchat` n'a pas reconnu
//       (`etape.inconnu`) va dans « À vérifier » : « pas su » n'est jamais rangé dans un autre onglet.
//   · `compterOnglets` / `lignesDeLOnglet` — LE MÊME `ongletAchat` compte et montre : le compteur d'un onglet est la
//     longueur de la liste qu'il ouvre (« Toutes » = la somme des onglets SAUF « Annulées »). (2 déc., main-vert) Julien,
//     17 nov. : « Je veux pas voir les achats annulés sauf si je les sélectionne » — un annulé n'est montré que sous
//     « Annulées », dont le compteur est toujours écrit (rien de caché en silence ; banc achats-annules).
//   · `delaiRetrait` — la date limite LUE (e-mail du transporteur, api/_lib/retrait-colis.js) dit les jours restants et
//     « Dépassé » quand elle est passée ; sans elle, la garde de SON transporteur depuis l'arrivée LUE (`limiteEstimee`),
//     marquée « estimée », qui ne dit JAMAIS « Dépassé » (§5 : une estimation n'est qu'un plancher) ; sinon rien.
//   · `friseSuivi` — les événements DÉJÀ rangés (suivi Vinted `harvest_{uid}_suivi_{tx}.etapes` : { at, code, t } ;
//     lecture du transporteur `transp_{transporteur}_{n°}.evenements` : { at, code, libelle, lieu, cp }), datés, du plus
//     récent au plus ancien, sans doublon — ni dans une source, ni ENTRE les deux (le même moment dit par Vinted et par le
//     transporteur n'est montré qu'une fois, 2 déc., lot frise-transporteur) ; un événement sans date n'est pas montré.
// ═══════════════════════════════════════════════════════════════════════════
import { joursAvantLimite, jourParis, limiteEstimee } from '../api/_lib/retrait-colis.js';
import { finLimiteRetraitMs } from '../api/_lib/limite-envoi.js';   // (30 déc.) « dépassé » à l'instant, la règle de Ma journée

export const ONGLETS_ACHAT = ['toutes', 'preparation', 'livraison', 'retirer', 'valider', 'terminees', 'litige', 'annulees', 'averifier'];

// Le statut Vinted d'une commande FINALISÉE (la même règle que `etapeAchat` : « finalisée », ou `transaction_user_status`
// « completed »). Arrivé sans cela ⇒ « À valider » (livré, à confirmer chez Vinted).
const FINALISE = /finalis/i;
export function ongletAchat({ statut = '', etape = null, statutVinted = '', tus = '' } = {}) {
  if (etape && etape.inconnu) return 'averifier';
  switch (statut) {
    case 'paye': return 'preparation';
    case 'route': return 'livraison';
    case 'retirer': return 'retirer';
    case 'renvoyer': case 'retourne': return 'litige';
    case 'annule': return 'annulees';
    case 'arrive': return FINALISE.test(String(statutVinted || '')) || String(tus || '') === 'completed' ? 'terminees' : 'valider';
    default: return 'averifier';
  }
}

// lignes : [{ onglet }] (déjà posé par `ongletAchat`). Rend { toutes, preparation, … } — chaque nombre = `lignesDeLOnglet(…).length`.
const HORS_TOUTES = new Set(['annulees']);
export function compterOnglets(lignes) {
  const c = {}; for (const o of ONGLETS_ACHAT) c[o] = 0;
  for (const l of Array.isArray(lignes) ? lignes : []) { const o = l && ONGLETS_ACHAT.includes(l.onglet) ? l.onglet : 'averifier'; c[o] += 1; if (!HORS_TOUTES.has(o)) c.toutes += 1; }
  return c;
}
export function lignesDeLOnglet(lignes, onglet) {
  const L = Array.isArray(lignes) ? lignes : [];
  const de = (l) => (l && ONGLETS_ACHAT.includes(l.onglet) ? l.onglet : 'averifier');
  if (!onglet || onglet === 'toutes') return L.filter((l) => !HORS_TOUTES.has(de(l)));
  return L.filter((l) => de(l) === onglet);
}

// Le délai de retrait d'un colis À RETIRER.
//   limite     'AAAA-MM-JJ' LUE (l'e-mail du transporteur ou de Vinted) — ou ''
//   arriveeMs  l'instant de l'arrivée au point, LU (étape « disponible » datée) — ou null
//   transporteur  la clé LUE (jamais devinée) ; maintenant (ms)
// Rend null (rien de su) ou { jours, sure: true, depasse } (date lue) ou { jours, estimee: true, jour } (estimation : `depasse`
// n'existe jamais ; une estimation passée rend { estimee: true, passee: true } — « à vérifier », jamais « Dépassé »).
// (30 déc., revue colis n° 2) `limiteAt` : l'heure limite LUE (Vinted Go). « Dépassé » se juge sur l'INSTANT, la même règle que
// src/delaiRetrait.js (Ma journée) : l'heure lue si elle tombe ce jour-là, sinon la fin du jour limite à Paris — plus au jour civil seul
// (le 20 à 15 h, une limite à 12 h disait « 0 j » ici et « délai dépassé » dans Ma journée).
export function delaiRetrait({ limite = '', arriveeMs = null, transporteur = '', limiteAt = null } = {}, maintenant = Date.now()) {
  const auj = jourParis(maintenant);
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(limite || ''))) {
    const j = joursAvantLimite(limite, auj);
    if (j == null) return null;
    // (21 déc.) l'arrivée LUE suit la date sûre : l'anneau se remplit de l'arrivée à la limite (src/natif/AnneauDelai.jsx).
    const fin = finLimiteRetraitMs(limite, limiteAt);
    return { jours: j, sure: true, depasse: fin != null ? maintenant > fin : j < 0, jour: limite, arriveeMs: Number(arriveeMs) > 0 ? Number(arriveeMs) : null };
  }
  const e = limiteEstimee({ arriveeMs: Number(arriveeMs) || null, transporteur });
  if (!e) return null;
  const j = joursAvantLimite(e.jour, auj);
  if (j == null) return null;
  return j < 0 ? { estimee: true, passee: true, jour: e.jour } : { jours: j, estimee: true, jour: e.jour };
}

// L'arrivée au point LUE dans la frise (le plus ancien « disponible / prêt à retirer » daté), sinon null.
const ARRIVEE = /^(?:available_for_pickup|ready_for_pickup)$/;
export function arriveeDeFrise(evs) {
  const t = (Array.isArray(evs) ? evs : []).filter((e) => e && [e.code, ...(Array.isArray(e.codes) ? e.codes : [])].some((c) => ARRIVEE.test(String(c || '')))).map((e) => e.ms).filter(Number.isFinite);
  return t.length ? Math.min(...t) : null;
}

const texte = (v, max = 120) => { const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); return s.length > max ? s.slice(0, max - 1) + '…' : s; };
const msDe = (v) => { const ms = Date.parse(String(v || '')); return Number.isFinite(ms) ? ms : null; };
// vinted : [{ at, code, t }] · transporteur : [{ at, code, libelle, lieu, cp }]. Rend [{ cle, ms, at, libelle, code, codes, lieu,
// source, sources }], du plus récent au plus ancien. Deux événements de la même source au même instant avec le même texte
// n'en font qu'un.
// (2 déc., lot frise-transporteur) ENTRE LES DEUX SOURCES, UN MÊME MOMENT N'EST MONTRÉ QU'UNE FOIS. MESURÉ (base, lecture
// seule) sur les colis qui ont les deux témoins : Chronopost 35 étapes Vinted sur 35 au MÊME instant qu'un événement du
// transporteur (in_depot ↔ SC/SD, shipped ↔ DB, available_for_pickup ↔ AB, delivered ↔ D…) ; Mondial Relay 153 sur 233 à
// moins d'une minute (le transporteur date à la minute, Vinted à la seconde) ; Vinted Go 61 sur 111 (in_depot ↔ in_transit,
// available_for_pickup ↔ ready_for_pickup…). La fenêtre de #1664 les montrait DEUX fois. Règle : une étape Vinted et un
// événement du transporteur à moins de `FRISE_MEME_MOMENT_MS` sont le même moment ; les paires se font une à une, la plus
// proche d'abord (un événement du transporteur n'absorbe jamais deux étapes Vinted, aucun événement du transporteur n'est
// retiré). L'événement gardé est celui du transporteur (il porte le lieu), marqué des deux sources ; son `code` est celui
// du transporteur, sinon celui de Vinted, et `codes` garde les deux (l'arrivée au point se lit sur l'un ou l'autre).
export const FRISE_MEME_MOMENT_MS = 60000;
export function friseSuivi({ vinted = null, transporteur = null } = {}) {
  const lire = (liste, source) => {
    const out = [], vus = new Set();
    for (const e of Array.isArray(liste) ? liste.slice(0, 60) : []) {
      if (!e || typeof e !== 'object') continue;
      const ms = msDe(e.at); if (ms == null) continue;
      const libelle = texte(source === 'vinted' ? e.t : (e.libelle || e.t));
      const code = texte(e.code, 40);
      if (!libelle && !code) continue;
      const cle = source + '|' + ms + '|' + (libelle || code).toLowerCase();
      if (vus.has(cle)) continue; vus.add(cle);
      const lieu = source === 'transporteur' ? texte([e.lieu, e.cp].filter(Boolean).join(' '), 80) : '';
      out.push({ cle, ms, at: new Date(ms).toISOString(), libelle, code, codes: code ? [code] : [], lieu, source, sources: [source] });
    }
    return out;
  };
  const V = lire(vinted, 'vinted'), T = lire(transporteur, 'transporteur');
  const paires = [];
  V.forEach((v, i) => T.forEach((t, j) => { const d = Math.abs(v.ms - t.ms); if (d < FRISE_MEME_MOMENT_MS) paires.push({ i, j, d }); }));
  paires.sort((a, b) => a.d - b.d || a.j - b.j || a.i - b.i);
  const vPris = new Set(), tPris = new Set();
  for (const p of paires) {
    if (vPris.has(p.i) || tPris.has(p.j)) continue;
    vPris.add(p.i); tPris.add(p.j);
    const t = T[p.j], v = V[p.i];
    T[p.j] = { ...t, libelle: t.libelle || v.libelle, code: t.code || v.code, codes: [...new Set([...t.codes, ...v.codes])], sources: ['transporteur', 'vinted'], vinted: { ms: v.ms, libelle: v.libelle, code: v.code } };
  }
  const out = [...T, ...V.filter((_, i) => !vPris.has(i))];
  return out.sort((a, b) => b.ms - a.ms || (a.source === b.source ? 0 : a.source === 'transporteur' ? -1 : 1));
}
// Les témoins d'une frise (pour « Pourquoi ? ») : combien d'événements portent chaque source, et combien les deux.
export function sourcesDeFrise(evs) {
  const L = Array.isArray(evs) ? evs : [];
  const a = (s) => L.filter((e) => e && Array.isArray(e.sources) && e.sources.includes(s)).length;
  return { vinted: a('vinted'), transporteur: a('transporteur'), communs: L.filter((e) => e && Array.isArray(e.sources) && e.sources.length > 1).length };
}
