#!/usr/bin/env node
// audit-ext-5814 — Julien, 27 déc. soir : « ça capte mal les messages, c'est pas 100 », « ça s'actualise mal », « paramétrer les messages aux favoris, le
// style […] si on vouvoie », « quand je clique sur Achats ça me ramène sur ce site » (une publicité de la page), « ça va pas du tout » (l'encadré qui
// pousse la page). On EXÉCUTE la règle du style, le vrai background.js (scripts/_fond-vm.cjs) et le tri du panneau. Données inventées. `AUDIT_EXT=` l'arbre d'avant.
'use strict';
const fs = require('fs'), path = require('path'); const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..'), E = process.env.AUDIT_EXT || path.join(R, 'vinted-sync-extension'), lire = (f) => fs.readFileSync(path.join(E, f), 'utf8');
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 500))); };
const UID = '111', S = { tab: { id: 7, url: 'https://www.vinted.fr/' } }, iso = (ms) => new Date(Date.now() + ms).toISOString();
(async () => {
  const F = await import('file://' + path.join(R, 'src/favorisIa.js')), G = await import('file://' + path.join(R, 'src/reglagesFavoris.js')), D = await import('file://' + path.join(R, 'src/favorisDefauts.js'));
  const f = { titre: 'Blazer taille 36', taille: '36', offre: false };
  dit(F.validerMessageFavoriIa('Bonjour {pseudo}, vous pouvez me demander les mesures.', f, { adresse: 'vous' }) && !F.validerMessageFavoriIa('Bonjour {pseudo}, tu peux me demander les mesures.', f, { adresse: 'vous' }) && !F.validerMessageFavoriIa('Bonjour {pseudo}, merci à vous.', f, { adresse: 'tu' }) && F.validerMessageFavoriIa('Bonjour {pseudo}, tu peux.', f, { adresse: 'libre' }), 'S1 « vous » ou « tu » demandé : tenu, sinon le message de l’IA est refusé');
  dit(F.validerMessageFavoriIa('Bonjour {pseudo}, merci 😊', f, { emoji: true }) && !F.validerMessageFavoriIa('Bonjour {pseudo}, merci 😊😊', f, { emoji: true }) && !F.validerMessageFavoriIa('Bonjour {pseudo}, merci 😊', f), 'S2 emoji : aucun, ou un seul s’il l’a choisi');
  dit(F.donneesFavoriIa(f, []).indexOf('Style demandé') < 0 && /VOUVOIE/.test(F.donneesFavoriIa(f, [], F.STYLE_FAVORI_DEFAUT)) && F.cleCacheFavoriIa('1', f) !== F.cleCacheFavoriIa('1', f, { adresse: 'tu' }), 'S3 le style part à l’IA ; un autre style ⇒ un autre message (jamais l’ancien gardé)');
  dit(!F.styleFavoriPropre({ plus: 'à 20 €' }) && !F.styleFavoriPropre({ plus: 'voir www.site.fr' }) && F.styleFavoriPropre({ plus: 'Envoi sous 24 h', ton: 'xx' }).plus === 'Envoi sous 24 h', 'S4 « À dire en plus » : ni prix ni lien');
  dit(G.validerReglagesFavoris({ message: 'Bonjour', intervalleMinutes: 6, style: { adresse: 'vous' } }).style.adresse === 'vous' && !('style' in G.validerReglagesFavoris({ message: 'Bonjour', intervalleMinutes: 6 })), 'S5 l’app garde le style ; sans style, le réglage est celui d’avant');
  { const l = []; for (let i = 0; i < 400; i++) l.push(...D.defautsFavorisUniques('b' + i, 'fr', 2), ...D.defautsFavorisSansOffre('b' + i, 'fr', 2)); const x = l.find((t) => /(?<![a-zà-ÿ])(tu|te|toi|ton|ta|tes)(?![a-zà-ÿ])|(?<![a-zà-ÿ])t’|coucou|salut|hey|\^\^|:\)|!!|que :/i.test(t)); dit(!x, 'S6 les textes tout prêts vouvoient, sans familiarité', x); }
  // le vrai fond : le réglage écrit, et le total de la boîte
  const c = (i) => ({ id: 1000 + i, uuid: '01a2b838-23a3-72c5-b118-' + String(i).padStart(12, '0'), updated_at: iso(-i * 6e4), unread: i % 50 === 0, opposite_user: { id: 5, login: 'q' + i }, description: 'x' });
  const lignes = { main: { capturedAt: iso(0) }, vrm_reglages_auto: { v: 1, cles: {} }, [`harvest_${UID}_inbox`]: { capturedAt: iso(0), payload: { conversations: Array.from({ length: 300 }, (_, i) => c(i)) } }, [`harvest_${UID}_inbox_archive`]: { capturedAt: iso(0), conversations: Array.from({ length: 214 }, (_, i) => c(300 + i)) } };
  const V = faireFond({ src: path.join(E, 'background.js'), lignes, connecte: UID, comptes: [{ vinted_user_id: UID, domain: 'www.vinted.fr', login: 'banc' }], onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }], vinted: () => ({ status: 404, body: {} }) });
  { const v = await V.ctx.nonLusSuite(UID, 100, 'x').catch((e) => String(e)); dit(v && v.total === 414 && v.n === 9, 'M1 la boîte compte TOUTES ses conversations (100 lues + 414)', v); }
  { const L = () => V.lignes[`vrm_favoris_reglages_${UID}`]; let r = await V.ctx.reglagesFavorisCarte({ style: { adresse: 'vous', ton: 'direct' } }, S); const a = L() && L().style, m = L() && L().message; dit(r.ok && a && a.adresse === 'vous' && m && L().offreMode == null, 'F1 un style choisi sans rien écrire : gardé, avec un texte de repli sans offre', { r, l: L() });
    r = await V.ctx.reglagesFavorisCarte({ offre: { pct: 10 } }, S); const p = L().pourcentage; r = await V.ctx.reglagesFavorisCarte({ offre: null }, S); dit(p === 10 && r.ok && L().pourcentage == null && L().style.ton === 'direct', 'F2 l’offre se pose (10 %) et se retire, le style reste', L());
    r = await V.ctx.reglagesFavorisCarte({ style: { plus: 'à 20 €' } }, S); dit(!r.ok && /prix/i.test(r.raison) && L().style.ton === 'direct', 'F3 un prix dans « À dire en plus » : refusé et dit', r); }
  const B = lire('vrm-badge.js');
  { const i = B.indexOf('  function triFiltrer(vus) {'), t = B.slice(i, B.indexOf('\n  }\n', i) + 4), g = new Function('tcGroupe', 'tcEtat', 'offresConvs6', 'MSG_FILTRES6', t + '\nreturn triFiltrer;'), par = new Map([['v', { rangTri: 0, groupe: 'litige' }], ['r', { rangTri: 1, groupe: 'repondre' }]]), l = [{ conv: 'v', at: 1 }, { conv: 'r', at: 9 }];
    dit(g('tout', { par }, () => null, {})(l).map((x) => x.conv).join() === 'r,v', 'M2 « Toutes » : la plus récente d’abord, comme sur Vinted'); dit(g('repondre', { par }, () => null, { repondre: ['repondre', 'litige'] })(l).map((x) => x.conv).join() === 'v,r', 'M3 « À répondre » : les urgentes devant, comme avant'); }
  dit(/ch\.vrmFilsVinted\) majMessages14\(\)/.test(B) && /noter|majFils/.test(lire('background.js')), 'M4 une boîte lue ⇒ Messages, ouvert, se remet à jour seul');
  dit(/aDroite14(?: \|\| choisie)? \? '' : page14/.test(B) && /choisirConvPage14\(m\.liste\)/.test(B), 'M5 la conversation de la page s’ouvre à droite, plus de gros bloc au-dessus');
  dit(/body, html\[\$\{BOUCLIER14\}\] body \* *(,|\{)/.test(B) && /captcha-delivery"\][^}]*pointer-events: auto/.test(B) && /attributeFilter: \['class', 'data-grand'\]/.test(B), 'P1 panneau ouvert : la page (et ses publicités) ne prend aucun clic, sa vérification si');
  dit(/\.conf5\[data-bm-confirme\][^{]*\{ position: fixed !important/.test(B), 'P2 « Allumer ? » : une fenêtre, rien ne se décale');
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ 5.814 : tout est vert'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack)); process.exit(1); });
