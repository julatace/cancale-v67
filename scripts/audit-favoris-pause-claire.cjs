// ════════════════════════════════════════════════════════════════════════════
//  « C'EST QUOI LA PAUSE » — LA PAUSE DE VINTED DANS LA FENÊTRE DES FAVORIS (1er déc., ext. 5.473)
//
//  Julien, capture 10:01 : « En pause (Vinted) jusqu'à 10:15 » sous un gros bouton « Pause ». Le VRAI background.js
//  (scripts/_fond-vm.cjs), un faux Vinted, rien de réel. On juge :
//   P1. la pause RÉELLE (429/403, `vrmPauseVinted`) tient : la file attend, rien ne part chez Vinted, la durée posée
//       par un 429 reste le premier palier (15 min) — jamais affaiblie ;
//   P2. la fenêtre reçoit SA CAUSE telle qu'elle a été posée (code 429/403, famille, palier, minutes) ;
//   P3. une pause REPOSÉE (palier suivant) pendant que la file attendait déjà : l'heure montrée suit la pause en
//       cours (avant : l'ancienne heure restait, puis « En pause (Vinted) » sans heure, sans fin) ;
//   P4. un refus d'un ENVOI de message aux favoris est noté famille `favori` (« en envoyant un message »).
//  §6.1 : `--src <background.js d'avant>` ⇒ rouge (P2, P3).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`); } };
const UID = '424242', MIN = 60000;
const SRC = cheminSource();

(async () => {
  const t = Date.now();
  const vrm = async () => ({ status: 200, body: { ok: true, uid: UID, vue: { active: true, jobs: [] }, carte: { total: 6, envoyes: 3, active: true }, serveur: Date.now() } });
  const carte = () => ({ v: 1, uid: UID, dom: 'www.vinted.fr', actif: true, debut: t - 10 * MIN, total: 6, file: { total: 6, envoyes: 3 }, attente: null, prochain: null, fin: null, items: [] });

  console.log('\nP1–P2. Une pause posée par un 429 : la file attend, la cause est dite');
  {
    const f = faireFond({ src: SRC, connecte: UID, store: { vrmFavorisCarte: carte() }, vrm, vinted: () => ({ status: 429, body: {} }) });
    // Le vrai chemin : une requête de Vinted refusée 429 pose la pause (rien de fabriqué à la main).
    const forme = typeof f.ctx.formeRequete === 'function' ? f.ctx.formeRequete('POST', 'https://api.vinted.fr/messaging/main/conversations/0a1b2c3d-1111-2222-3333-444455556666/replies') : null;
    await f.ctx.requeteVinted('favori', async () => ({ status: 429, ok: false, json: null }), UID, forme);
    const p = f.store.vrmPauseVinted || {};
    const dureeMin = Math.round((Number(p.jusqua) - Number(p.depuis)) / MIN);
    dit(p.statut === 429 && dureeMin === 15 && p.niveau === 1, 'un 429 pose la pause de Vinted, 15 min au premier palier (inchangée)', JSON.stringify(p));
    dit(!!(p.req && p.req.m === 'POST' && p.req.h === 'api' && p.req.c === '/messaging/main/conversations/:uuid/replies'), 'P4 (5.475) la requête refusée est gardée avec la pause : méthode, hôte court, chemin SANS identifiant', JSON.stringify(p.req));
    dit(p.quoi === 'favori', 'la pause garde la famille de la requête refusée (« favori » = un envoi de message)', JSON.stringify(p));
    const nVinted = f.j.vinted.length;
    await f.ctx.tickFavorisCarte();
    const st = f.store.vrmFavorisCarte || {}, a = f.store.vrmActionEnCours || {};
    dit(st.attente === 'pause' && f.j.vinted.length === nVinted, 'pendant la pause la file attend et rien ne part chez Vinted', JSON.stringify({ att: st.attente, vinted: f.j.vinted.length - nVinted }));
    dit(Number(a.pauseVintedJusqua) === Number(p.jusqua), 'la fenêtre reçoit l’heure de reprise posée', JSON.stringify({ a: a.pauseVintedJusqua, p: p.jusqua }));
    const c = a.pauseVintedCause || null;
    dit(!!c && !!c.req && c.req.c === '/messaging/main/conversations/:uuid/replies', 'P4 la fenêtre reçoit la requête refusée (« Pourquoi ? »)', JSON.stringify(c));
    dit(!!c && c.statut === 429 && c.quoi === 'favori' && c.niveau === 1 && c.minutes === 15, 'la fenêtre reçoit SA cause : 429, en envoyant un message, palier 1, 15 min', JSON.stringify(c));
  }

  console.log('\nP3. Une pause reposée pendant que la file attendait déjà : l’heure suit');
  {
    const ancienne = t + 2 * MIN, nouvelle = t + 30 * MIN;
    const st0 = carte();
    const f = faireFond({ src: SRC, connecte: UID, store: { vrmFavorisCarte: st0, vrmPauseVinted: { jusqua: ancienne, niveau: 1, statut: 429, depuis: t - 13 * MIN, quoi: 'api' } }, vrm, vinted: () => ({ status: 500, body: {} }) });
    await f.ctx.tickFavorisCarte();
    const a1 = f.store.vrmActionEnCours || {};
    dit(Number(a1.pauseVintedJusqua) === ancienne, 'première attente : l’heure de la pause en cours', JSON.stringify({ a: a1.pauseVintedJusqua }));
    // Vinted refuse encore (une autre requête) : la pause d'après, palier 2 (30 min).
    f.store.vrmPauseVinted = { jusqua: nouvelle, niveau: 2, statut: 403, depuis: Date.now(), quoi: 'api' };
    await f.ctx.tickFavorisCarte();
    const a2 = f.store.vrmActionEnCours || {};
    dit(Number(a2.pauseVintedJusqua) === nouvelle, 'pause reposée : l’heure montrée est la NOUVELLE (avant : l’ancienne restait)', JSON.stringify({ montre: a2.pauseVintedJusqua, attendu: nouvelle }));
    dit(!!(a2.pauseVintedCause && a2.pauseVintedCause.statut === 403 && a2.pauseVintedCause.minutes === 30), 'et sa cause : 403, palier 2, 30 min', JSON.stringify(a2.pauseVintedCause));
  }

  console.log(ko ? `\n❌ ${ko} échec(s), ${ok} vérifié(s)` : `\n✅ ${ok} vérifié(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });
