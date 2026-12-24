// ══════════════════════════════════════════════════════════════════════════════
//  LE ROBOT QUI CONSEILLE — LE MOTEUR (11 déc. 2026, robot-conseiller)
//  Julien : « fais un robot qui conseille » — « Oui sur toute l'app ».
// ══════════════════════════════════════════════════════════════════════════════
//  PUR (aucun React, aucun stockage, aucune date implicite) : scripts/audit-robot-conseiller.cjs l'exécute.
//
//  ⚠️ AUCUNE IA, AUCUNE CLÉ (§2.9) : des règles ÉCRITES, sur SES données déjà lues par l'app.
//  ⚠️ AUCUN CHIFFRE NEUF (§5 « une seule règle par notion ») : une règle lit une SOURCE (src/conseils/sources.js),
//     c.-à-d. un nombre qu'un écran PUBLIE déjà (`vrm_colis_aposter`, `vrm_colis_retirer`, `vrm_a_trancher`,
//     le rappel URSSAF du centre de notifications, `comptesARelireDe`, les chiffres de `ChiffreConseil`…).
//  ⚠️ TROIS ÉTATS (§5) : source `undefined` = en cours · `null` = pas su ⇒ AUCUN conseil (et jamais « Tout est à
//     jour » : pas su ne vaut pas oui) · valeur lue ⇒ la règle juge.
//  ⚠️ INTERDITS (§3, refusés par Julien le 11 oct.) : `INTERDITS` — une règle dont l'id ou la source en porte un mot
//     est REFUSÉE par `reglesPermises` (et rougit l'audit). Ne pas les reproposer sous un autre nom.
//  ⚠️ « PRATIQUE, PAS CHIANT » (§2.10) : un conseil écarté (« Pas maintenant ») ne revient pas tant que son FAIT n'a
//     pas changé (`fait` : l'empreinte de ce qu'il dit), et jamais le même jour ; la mémoire est SA ligne
//     synchronisée (`vrm_robot_conseils`), écrite en comparer-et-échanger sur `rev` (§5). Aucun pop-up : une ligne.
//
//  Un CONSEIL (ce que rend une règle) :
//   { id, site, urgence: 'presse'|'vend'|'entretien', attitude?: 'afaire'|'souci',
//     phrase: { cle, v }, phraseSansN?: { cle, v },     // sansN : quand l'écran écrit déjà ce nombre (§7)
//     geste: { cle, tab, vue?, onglet?, cible?, clic? },  // LE geste, ouvert par l'app (`allerTrancher`)
//     preuve: { n, ouvre: { tab, vue?, onglet?, cible? } }, // le chiffre ouvrable : « 6 annonces » ouvre ces 6-là
//     ecrans: [...], fait: '…' }
// ══════════════════════════════════════════════════════════════════════════════
import { jourParis } from '../dateParis.js';

export const URGENCES = ['presse', 'vend', 'entretien'];
// (11 déc. soir) + 'ebay' : l'onglet eBay, où seules les règles eBay (`ecrans:['ebay']`) parlent.
export const ECRANS_ROBOT = ['journee', 'ventes', 'achats', 'annonces', 'garage', 'compta', 'messages', 'ebay'];
export const LIGNE_ROBOT = 'vrm_robot_conseils';
const JOUR_MS = 86400000;

// Les refus du 11 octobre (CLAUDE.md §3) et le rappel de messages : jamais un conseil, sous aucun nom.
export const INTERDITS = [
  { mot: /prix[-_]?conseill|prix[-_]?suggere|prix[-_]?mise[-_]?en[-_]?ligne/i, raison: 'prix conseillé à la mise en ligne' },
  { mot: /bonne[-_]?affaire/i, raison: 'badge « bonne affaire »' },
  { mot: /saison/i, raison: 'saisonnalité' },
  { mot: /fidele|fidel/i, raison: 'acheteurs fidèles' },
  { mot: /messages?[-_]?sans[-_]?reponse|sans[-_]?reponse[-_]?24|relance[-_]?message/i, raison: 'rappel des messages sans réponse depuis 24 h' },
  { mot: /evaluation|avis[-_]?a[-_]?laisser/i, raison: 'rappel des évaluations à laisser' },
  { mot: /jamais[-_]?arrive|achat[-_]?pas[-_]?arrive/i, raison: 'alerte « achat jamais arrivé »' },
  { mot: /argent[-_]?bloque/i, raison: 'alerte « argent bloqué »' },
  { mot: /imprimer[-_]?(la[-_]?)?journee/i, raison: '« imprimer la journée »' },
];
export function interditDe(regle) {
  const nom = `${regle && regle.id || ''} ${regle && regle.source || ''}`;
  const t = INTERDITS.find((x) => x.mot.test(nom));
  return t ? t.raison : null;
}
export const reglesPermises = (regles) => (Array.isArray(regles) ? regles : []).filter((r) => r && typeof r.juger === 'function' && !interditDe(r));

// ── LE JOUR (Paris) ───────────────────────────────────────────────────────────
// La règle du jour de Paris est UNE (src/dateParis.js, `jourParis`) : jamais `toISOString` (UTC).
export const jourDe = (ts) => jourParis(ts);
const msJour = (j) => Date.UTC(Number(j.slice(0, 4)), Number(j.slice(5, 7)) - 1, Number(j.slice(8, 10)));
// 'aujourdhui' · 'demain' · 'passe' · 'date' (le jour lui-même dit à l'écran) — jamais deviné : jour illisible ⇒ null.
export function quandDe(jour, maintenant) {
  if (typeof jour !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(jour)) return null;
  const ecart = Math.round((msJour(jour.slice(0, 10)) - msJour(jourDe(maintenant))) / JOUR_MS);
  return ecart < 0 ? 'passe' : ecart === 0 ? 'aujourdhui' : ecart === 1 ? 'demain' : 'date';
}

// ── LA MÉMOIRE (« Pas maintenant ») ─────────────────────────────────────────────
//   { v: 1, rev, ecartes: { [id]: { f: fait, at } } }
const estObjet = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
export const memoireVide = () => ({ v: 1, ecartes: {} });
export function normaliserMemoire(d) {
  const m = memoireVide();
  if (!estObjet(d)) return m;
  if (d.rev != null) m.rev = d.rev;
  if (estObjet(d.ecartes)) for (const [k, e] of Object.entries(d.ecartes)) {
    if (estObjet(e) && typeof e.f === 'string' && Number.isFinite(e.at)) m.ecartes[k] = { f: e.f.slice(0, 400), at: e.at };
  }
  // Borné : les 60 derniers écarts suffisent (une ligne légère, lue entière).
  const ks = Object.keys(m.ecartes).sort((a, b) => m.ecartes[b].at - m.ecartes[a].at);
  for (const k of ks.slice(60)) delete m.ecartes[k];
  return m;
}
// Écarté = « Pas maintenant » sur CE fait ; un fait CHANGÉ revient, mais jamais le jour même de l'écart.
export function estEcarte(conseil, memoire, maintenant) {
  const e = memoire && memoire.ecartes && memoire.ecartes[conseil.id];
  if (!e) return false;
  if (e.f === conseil.fait) return true;
  return jourDe(e.at) === jourDe(maintenant);
}
export function ecarter(memoire, conseil, maintenant) {
  const m = normaliserMemoire(memoire);
  m.ecartes[conseil.id] = { f: String(conseil.fait || ''), at: maintenant };
  return m;
}

// ── LE TRI : ce qui presse (argent, délai) > ce qui fait vendre > l'entretien ──
const rang = (c) => URGENCES.indexOf(c.urgence);
export function trier(liste) {
  return [...liste].sort((a, b) => (rang(a) - rang(b)) || ((a.poids || 0) - (b.poids || 0)) || ((Number(b.preuve && b.preuve.n) || 0) - (Number(a.preuve && a.preuve.n) || 0)) || String(a.id).localeCompare(String(b.id)));
}

// ── LE CONSEIL D'UN ÉCRAN ───────────────────────────────────────────────────────
// donnees  : { [source]: undefined | null | valeur } (src/conseils/sources.js)
// regles   : les règles (src/conseils/regles.js + celles d'un site, ex. src/ebay/conseils.js)
// ecran    : un de ECRANS_ROBOT ; 'journee' voit tous les sites et toutes les règles
// memoire  : la ligne lue (undefined en cours · null pas su : rien n'est écarté, rien n'est caché à tort)
// Rend { etat, liste, enCours, pasSu } :
//   etat 'conseils' (liste triée, non vide) · 'encours' · 'passu' (une source nécessaire pas sue) · 'ajour'.
export function conseiller({ donnees = {}, regles = [], ecran = 'journee', memoire = null, maintenant = Date.now(), contexte = {} } = {}) {
  const liste = [], enCours = [], pasSu = [], ailleurs = [];
  const vus = new Set();
  for (const r of reglesPermises(regles)) {
    if (ecran !== 'journee' && Array.isArray(r.ecrans) && !r.ecrans.includes(ecran)) continue;
    if (r.appareil && r.appareil !== (contexte.appareil || 'ordinateur')) continue;
    const v = donnees[r.source];
    // Une source « d'écran » (publiée seulement quand cet écran est monté) ne bloque pas « Tout est à jour » ailleurs.
    // (24 déc., ebay-quota) `facultatif: true` : une source qui ne bloque jamais, sur aucun écran (le quota eBay de tout VRM, lu à
    // la demande) — pas encore lue, elle ne laisse pas l'écran « en cours » ; lue « épuisé », elle parle.
    const compte = r.facultatif !== true && (r.requis !== false || (Array.isArray(r.ecrans) && r.ecrans.includes(ecran) && ecran !== 'journee'));
    if (v === undefined) { if (compte) enCours.push(r.id); continue; }
    if (v === null) { if (compte) pasSu.push(r.id); continue; }
    let c = null;
    try { c = r.juger(v, { maintenant, contexte, donnees, ecran }); } catch (_) { c = null; }
    if (!c) continue;
    // (11 déc.) `{ ailleurs: true }` : la chose est DITE par l'écran lui-même (ex. la note « ventes lues le … » de Ventes) —
    // le robot se tait, et ne dit pas non plus « Tout est à jour » à côté.
    if (c.ailleurs === true) { ailleurs.push(r.id); continue; }
    const conseil = { site: 'tous', ecrans: r.ecrans || null, poids: r.poids || 0, attitude: 'afaire', ...c, id: c.id || r.id, urgence: URGENCES.includes(c.urgence) ? c.urgence : (r.urgence || 'entretien') };
    if (vus.has(conseil.id)) continue;   // pas deux fois le même conseil sur un écran
    vus.add(conseil.id);
    if (memoire && estEcarte(conseil, memoire, maintenant)) continue;
    liste.push(conseil);
  }
  if (liste.length) return { etat: 'conseils', liste: trier(liste), enCours, pasSu };
  if (enCours.length) return { etat: 'encours', liste: [], enCours, pasSu };
  if (pasSu.length) return { etat: 'passu', liste: [], enCours, pasSu };
  if (ailleurs.length) return { etat: 'ailleurs', liste: [], enCours, pasSu, ailleurs };
  return { etat: 'ajour', liste: [], enCours, pasSu };
}

// ── L'ÉCRITURE DE LA MÉMOIRE : lire-fusionner-réécrire, comparer-et-échanger sur `rev` (§5) ──
// lire() → null (lecture ratée) | { existe, data } ; ecrire({ existe, rev, data }) → 'ok' | 'conflit' | 'ko'.
// Une lecture ratée n'écrit RIEN.
export async function modifierMemoire(lire, ecrire, transformer, essais = 3) {
  for (let i = 0; i < essais; i++) {
    let l = null;
    try { l = await lire(); } catch (_) { l = null; }
    if (!estObjet(l)) return { etat: 'ko' };
    const avant = normaliserMemoire(l.data);
    const apres = transformer(avant);
    if (!apres) return { etat: 'rien', data: avant };
    const revLue = l.existe && estObjet(l.data) && l.data.rev != null ? l.data.rev : null;
    const data = { ...normaliserMemoire(apres), rev: (Number(revLue) || 0) + 1 };
    let r = 'ko';
    try { r = await ecrire({ existe: !!l.existe, rev: revLue, data }); } catch (_) { r = 'ko'; }
    if (r === 'ok') return { etat: 'ok', data };
    if (r !== 'conflit') return { etat: 'ko' };
  }
  return { etat: 'ko' };
}
