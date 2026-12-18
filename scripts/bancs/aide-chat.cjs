// ════════════════════════════════════════════════════════════════════════════
// BANC : LE CHAT D'AIDE (18 déc. 2026, lot chat-aide)
//        npm run build && node scripts/bancs/aide-chat.cjs      (SHOTS=<dossier> pour les captures)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « avec 1000 utilisateurs qui se plaignent sans cesse, ce n'est pas gérable. Fais un chat dans lequel je pourrai
// répondre » ; « pas d'IA, je réponds moi-même » ; « empêche les personnes de s'insulter ».
// L'app RENDUE (vrai `dist/`, base inventée de design-passe), 390 tactile, SOMBRE. Le serveur du chat est le VRAI
// (api/_lib/aide-chat.js, `routeAideChat`), branché sur une fausse table app_data à la forme de PostgREST
// (scripts/_faux-app-data.cjs) : ce que l'app envoie est rangé, scellé, filtré, relu comme en production.
//   V (le vendeur) : V1 Paramètres → « Discuter avec VRM » (≥ 44 px) ouvre le chat ; V2 avant d'écrire, au plus 3 réponses de
//     l'aide qui correspondent aux mots tapés ; V3 le contexte joint VISIBLE (écran, appareil), ni mot de passe ni jeton ;
//     V4 un message + une capture : rangés chez lui, la capture ≤ 400 000 caractères, la bulle à droite ; V5 du HTML tapé reste
//     du texte ; V6 une insulte : pas envoyée, « Reste courtois », le texte gardé ; V7 la 3e : envoi suspendu, « Envoyer »
//     éteint ; V8 la réponse de VRM : à gauche, ouverte par le lien de la notification (`/?aide=chat`) ; V9 rien ne déborde,
//     cibles ≥ 44 px.
//   J (Julien, propriétaire) : J1 Paramètres → « Messages d'aide » : les conversations, non lues d'abord, le compteur de
//     bloqués ; J2 la recherche ; J3 un fil : les messages, le contexte ; J4 une réponse rapide gardée puis utilisée ;
//     J5 répondre (rangé chez le vendeur, le vendeur prévenu) ; J6 « Résolu ».
// Rouge sur origin/main : ni l'entrée, ni le chat, ni la boîte n'existent.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { fauxAppData } = require(path.join(__dirname, '..', '_faux-app-data.cjs'));
const SHOTS = process.env.SHOTS || '';
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && det ? ' — ' + String(det).slice(0, 500) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' (exception)', String(e && e.stack || e).split('\n').slice(0, 3).join(' ')); } };
const VENDEUR2 = '22222222-2222-4222-8222-222222222222';
const VENDEUR3 = '33333333-3333-4333-8333-333333333333';
// Une petite image PNG valide (2×2), pour le sélecteur de fichier.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR42mNk+M9Qz0AEYBxVSF+FAP5FDvcfRYWgAAAAAElFTkSuQmCC', 'base64');

// Le vrai serveur du chat, sur une fausse table. `proprio` : l'identifiant du propriétaire de l'installation.
function serveurChat({ proprio, emails = {} }) {
  const base = fauxAppData({ emails });
  const pousses = [];
  const env = { SUPABASE_URL: 'https://base.exemple.test', SUPABASE_SERVICE_KEY: 'cle-de-service-du-banc', VRM_OWNER_UID: proprio };
  let lib = null;
  const charger = async () => (lib = lib || await import('file://' + path.join(__dirname, '..', '..', 'api', '_lib', 'aide-chat.js')));
  const appeler = async (uid, methode, query, corps, maintenant = Date.now()) => (await charger()).routeAideChat({ methode, utilisateur: { id: uid }, query, corps, env, fetcher: base.fetcher, maintenant,
    pousser: async (n, o) => { pousses.push({ ...n, o }); return { sent: 1 }; }, adresseDe: async (o) => emails[o] || null });
  const brancher = (pg, uid) => pg.route(/\/api\/compte\?mode=aide-chat/, async (r) => {
    const q = r.request(), u = new URL(q.url());
    const query = Object.fromEntries(u.searchParams.entries());
    let corps = null; try { corps = q.method() === 'POST' ? JSON.parse(q.postData() || 'null') : null; } catch (_) {}
    const x = await appeler(uid, q.method(), query, corps);
    return r.fulfill({ status: x.code, contentType: 'application/json', body: JSON.stringify(x.corps) });
  });
  return { base, pousses, appeler, brancher };
}

const ouvrir = (nav, url = '/?tab=settings') => P.ouvrir(nav, { W: 390, sombre: true, b: P.base(), url, ls: { vrm_reglages_vue: 'reglages' }, dsf: 2 });
const toucher = async (pg, sel) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await l.tap(); };
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const ciblesFeuille = (pg, sel) => pg.evaluate((sel) => {
  const F = [...document.querySelectorAll(sel)].pop(); if (!F) return [];
  const feuille = F.closest('.n-feuille, [role="dialog"]') || F;
  return [...feuille.querySelectorAll('button, textarea, input:not([type="file"])')].filter((b) => b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden')
    .map((b) => ({ h: Math.round(b.getBoundingClientRect().height), n: (b.getAttribute('aria-label') || b.innerText || b.tagName).trim().slice(0, 30) }));
}, sel);

async function vendeur(nav) {
  const PROPRIO = 'aaaaaaaa-0000-4000-8000-00000000000a';
  const S = serveurChat({ proprio: PROPRIO });
  const o = await ouvrir(nav);
  const { pg } = o;
  await S.brancher(pg, P.UID);
  await P.pret(pg);
  const h = await pg.locator('[data-reglage-aide-chat]').first().evaluate((e) => e.getBoundingClientRect().height).catch(() => 0);
  dit(h >= 44, 'V1 Paramètres : la ligne « Discuter avec VRM » (≥ 44 px)', h);
  if (!h) { await capture(pg, 'v0-parametres'); await o.ctx.close(); return; }
  await toucher(pg, '[data-reglage-aide-chat]');
  await pg.waitForSelector('[data-aidechat]:not([data-aidechat="lecture"])', { timeout: 10000 }).catch(() => {});
  const etat = await pg.getAttribute('[data-aidechat]', 'data-aidechat').catch(() => null);
  dit(etat === '0' && await pg.locator('[data-aidechat-vide]').count() === 1, 'V1b le chat s’ouvre, vide, et le dit', etat);
  await pg.waitForTimeout(500);
  await capture(pg, 'v1-chat-vide-390-sombre');
  // V2 les réponses de l'aide
  await pg.locator('[data-aidechat-champ]').fill('imprimer un bordereau');
  await pg.waitForTimeout(400);
  const sugg = await pg.locator('[data-aidechat-suggestion]').count();
  dit(sugg >= 1 && sugg <= 3, 'V2 avant d’écrire : 1 à 3 réponses de l’aide qui correspondent aux mots tapés', sugg);
  if (sugg) { await toucher(pg, '[data-aidechat-suggestion]'); await pg.waitForTimeout(200); }
  await capture(pg, 'v2-suggestions-390-sombre');
  // V3 le contexte joint
  await toucher(pg, '[data-aidechat-contexte]');
  const joint = await pg.locator('[data-aidechat-contexte-detail]').innerText().catch(() => '');
  const ligne = await pg.locator('[data-aidechat-contexte]').innerText().catch(() => '');
  dit(/settings/.test(joint) && /telephone/.test(joint) && !/password|jeton|token|eyJ/i.test(joint + ligne), 'V3 le contexte joint est visible (écran, appareil), sans mot de passe ni jeton', joint.replace(/\n/g, ' · '));
  // V4 message + capture
  await pg.locator('[data-aidechat-champ]').fill('Ma vente ne remonte pas depuis ce matin');
  await pg.setInputFiles('[data-aidechat-fichier]', { name: 'capture.png', mimeType: 'image/png', buffer: PNG });
  await pg.waitForSelector('[data-aidechat-apercu]', { timeout: 6000 }).catch(() => {});
  dit(await pg.locator('[data-aidechat-apercu]').count() === 1, 'V4 la capture choisie s’affiche avant l’envoi');
  await toucher(pg, '[data-aidechat-envoyer]');
  await pg.waitForSelector('[data-aidechat-message="vendeur"]', { timeout: 8000 }).catch(() => {});
  const rangee = S.base.table.find((l) => l.owner === P.UID && /^aide_msg_v_/.test(l.id));
  const bulle = await pg.locator('.vrm-ac-l.is-moi').count();
  dit(!!rangee && /remonte/.test(rangee.data.texte) && rangee.data.image && rangee.data.image.length <= 400000 && rangee.data.ecran === 'settings' && bulle === 1, 'V4b le message et sa capture : rangés chez lui (capture bornée), la bulle à droite', JSON.stringify(rangee && { t: rangee.data.texte, l: rangee.data.image && rangee.data.image.length, e: rangee.data.ecran, bulle }));
  dit(await pg.locator('[data-aidechat-champ]').inputValue() === '' && await pg.locator('[data-aidechat-capture-vue]').count() === 1, 'V4c envoyé : le champ se vide, la capture se voit dans sa bulle');
  dit(S.pousses.some((p) => p.o === PROPRIO && /Nouveau message/.test(p.title)), 'V4d le propriétaire est prévenu (notification)');
  // V5 du HTML reste du texte
  await pg.locator('[data-aidechat-champ]').fill('<b>gras</b><img src=x onerror=alert(1)>');
  await toucher(pg, '[data-aidechat-envoyer]');
  await pg.waitForFunction(() => document.querySelectorAll('[data-aidechat-message="vendeur"]').length >= 2, null, { timeout: 8000 }).catch(() => {});
  const html = await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-aidechat-message="vendeur"] .vrm-ac-texte')].pop(); return b ? { t: b.textContent, n: b.querySelectorAll('b, img').length } : null; });
  dit(html && html.n === 0 && /<b>gras<\/b>/.test(html.t), 'V5 du HTML tapé s’affiche en texte (aucune balise interprétée)', JSON.stringify(html));
  // V6 une insulte
  const avant = S.base.table.filter((l) => /^aide_msg_/.test(l.id)).length;
  await pg.locator('[data-aidechat-champ]').fill('Espèce de connard, rien ne marche');
  await toucher(pg, '[data-aidechat-envoyer]');
  await pg.waitForSelector('[data-aidechat-refus="courtois"]', { timeout: 8000 }).catch(() => {});
  const refus = await pg.locator('[data-aidechat-refus="courtois"]').innerText().catch(() => '');
  dit(/courtois/i.test(refus) && await pg.locator('[data-aidechat-champ]').inputValue() === 'Espèce de connard, rien ne marche' && S.base.table.filter((l) => /^aide_msg_/.test(l.id)).length === avant, 'V6 une insulte : pas envoyée, « Reste courtois », le texte gardé pour reformuler', refus);
  await capture(pg, 'v6-courtois-390-sombre');
  // V7 la répétition
  for (const t of ['sale con', 'c0nn4rd']) { await pg.locator('[data-aidechat-champ]').fill(t); await toucher(pg, '[data-aidechat-envoyer]'); await pg.waitForTimeout(700); }
  await pg.waitForSelector('[data-aidechat-refus="pause"]', { timeout: 8000 }).catch(() => {});
  await pg.locator('[data-aidechat-champ]').fill('Bonjour').catch(() => {});
  const eteint = await pg.locator('[data-aidechat-envoyer]').isDisabled().catch(() => false);
  dit(await pg.locator('[data-aidechat-refus="pause"]').count() === 1 && eteint, 'V7 la 3e insulte dans l’heure : envoi suspendu (dit), « Envoyer » éteint');
  await capture(pg, 'v7-pause-390-sombre');
  // V9 (dans le chat) : rien ne déborde, cibles
  const c = await ciblesFeuille(pg, '[data-aidechat]');
  const petites = c.filter((x) => x.h < 44);
  dit(c.length >= 3 && !petites.length, 'V9 chaque cible du chat ≥ 44 px', JSON.stringify(petites));
  dit((await deborde(pg)) <= 0, 'V9b rien ne déborde à 390');
  await o.ctx.close();
  // V8 la réponse de VRM, ouverte par le lien de la notification
  await S.appeler(PROPRIO, 'POST', {}, { action: 'repondre', de: P.UID, texte: 'Bonjour ! Garde un onglet vinted.fr ouvert : la vente remonte dans la minute.' });
  dit(S.pousses.some((p) => p.o === P.UID && p.url === '/?aide=chat'), 'V8 la réponse prévient le vendeur (lien /?aide=chat)');
  const o2 = await ouvrir(nav, '/?aide=chat');
  await S.brancher(o2.pg, P.UID);
  await o2.pg.waitForSelector('[data-aidechat-message="vrm"]', { timeout: 20000 }).catch(() => {});
  const gauche = await o2.pg.evaluate(() => { const l = document.querySelector('[data-aidechat-message="vrm"]'); if (!l) return null; const b = l.querySelector('.vrm-ac-bulle').getBoundingClientRect(); return { gauche: Math.round(b.left), droite: Math.round(innerWidth - b.right), texte: l.innerText }; });
  dit(gauche && gauche.gauche < gauche.droite && /onglet vinted/.test(gauche.texte), 'V8b le lien ouvre le chat : la réponse de VRM, à gauche', JSON.stringify(gauche));
  await o2.pg.waitForTimeout(400);
  await capture(o2.pg, 'v8-reponse-390-sombre');
  await o2.ctx.close();
}

async function proprio(nav) {
  const S = serveurChat({ proprio: P.UID, emails: { [VENDEUR2]: 'camille.vend@exemple.test', [VENDEUR3]: 'sam.baskets@exemple.test' } });
  const t0 = Date.now() - 3 * 3600e3;
  const ctx2 = { version: '18 décembre à 09:00', extension: '5.646.0', ecran: 'ventes', navigateur: 'Safari', appareil: 'telephone', systeme: 'iOS' };
  await S.appeler(VENDEUR3, 'POST', {}, { texte: 'Comment je relie mon deuxième compte Vinted ?', ...ctx2, ecran: 'vintedaccounts', navigateur: 'Chrome', appareil: 'ordinateur', systeme: 'macOS' }, t0);
  await S.appeler(P.UID, 'POST', {}, { action: 'repondre', de: VENDEUR3, texte: 'Ouvre vinted.fr avec ce compte, l’extension le relie seule.' }, t0 + 40 * 60e3);
  await S.appeler(VENDEUR2, 'POST', {}, { texte: 'Mon bordereau ne s’imprime pas, la page reste blanche.', ...ctx2 }, t0 + 2 * 3600e3);
  await S.appeler(VENDEUR2, 'POST', {}, { texte: 'Espèce de connard, réponds !' }, t0 + 2 * 3600e3 + 60e3);
  await S.appeler(VENDEUR2, 'POST', {}, { texte: 'Pardon. C’est urgent, j’ai 4 colis à envoyer.' }, t0 + 2 * 3600e3 + 120e3);
  const o = await ouvrir(nav);
  const { pg } = o;
  await S.brancher(pg, P.UID);
  await P.pret(pg);
  const h = await pg.locator('[data-reglage-aide-boite]').first().evaluate((e) => e.getBoundingClientRect().height).catch(() => 0);
  dit(h >= 44, 'J1 Paramètres (propriétaire) : « Messages d’aide » (≥ 44 px)', h);
  if (!h) { await o.ctx.close(); return; }
  await toucher(pg, '[data-reglage-aide-boite]');
  await pg.waitForSelector('[data-aidechat-conv]', { timeout: 10000 }).catch(() => {});
  // La boîte s'ouvre sur « Ouverts » ; les non lus d'abord.
  const convs = await pg.evaluate(() => [...document.querySelectorAll('[data-aidechat-conv]')].map((e) => ({ de: e.getAttribute('data-aidechat-conv'), nonlu: e.getAttribute('data-aidechat-conv-nonlu'), t: e.innerText.replace(/\n/g, ' · ') })));
  dit(convs.length === 2 && convs[0].de === VENDEUR2 && convs[0].nonlu === '1' && convs[1].nonlu === '0', 'J1b les conversations : non lues d’abord', JSON.stringify(convs));
  const bl = await pg.locator(`[data-aidechat-conv="${VENDEUR2}"] [data-aidechat-bloques]`).getAttribute('data-aidechat-bloques').catch(() => null);
  dit(bl === '1', 'J1c le compteur de messages bloqués de ce vendeur (1)', bl);
  await capture(pg, 'j1-boite-390-sombre');
  // J2 la recherche
  await pg.locator('[data-aidechat-boite-chercher]').fill('bordereau');
  await pg.waitForFunction(() => document.querySelectorAll('[data-aidechat-conv]').length === 1, null, { timeout: 6000 }).catch(() => {});
  dit(await pg.locator('[data-aidechat-conv]').count() === 1 && await pg.locator(`[data-aidechat-conv="${VENDEUR2}"]`).count() === 1, 'J2 la recherche « bordereau » : la seule conversation qui en parle');
  // J3 un fil
  await toucher(pg, `[data-aidechat-conv="${VENDEUR2}"]`);
  await pg.waitForSelector('[data-aidechat-proprio-fil]:not([data-aidechat-proprio-fil="lecture"])', { timeout: 8000 }).catch(() => {});
  const fil = await pg.evaluate(() => ({ n: document.querySelectorAll('[data-aidechat-proprio-fil] [data-aidechat-message="vendeur"]').length, ctx: (document.querySelector('[data-aidechat-ctx-proprio]') || {}).innerText || '' }));
  dit(fil.n === 2 && /ventes/.test(fil.ctx) && /telephone/.test(fil.ctx), 'J3 le fil : ses 2 messages (l’insulte n’a jamais été rangée), le contexte (écran, appareil)', JSON.stringify(fil));
  // J4 une réponse rapide
  await pg.locator('[data-aidechat-proprio-fil] ~ * [data-aidechat-champ], [data-aidechat-champ]').last().fill('Ouvre l’aperçu, puis Imprimer : la page blanche vient du bloqueur de fenêtres.');
  await toucher(pg, '[data-aidechat-rapide-garder]');
  await pg.waitForSelector('[data-aidechat-rapide]', { timeout: 6000 }).catch(() => {});
  dit(await pg.locator('[data-aidechat-rapide]').count() === 1, 'J4 la réponse gardée comme réponse rapide');
  await pg.locator('[data-aidechat-champ]').last().fill('');
  await toucher(pg, '[data-aidechat-rapide]');
  dit(/bloqueur de fenêtres/.test(await pg.locator('[data-aidechat-champ]').last().inputValue()), 'J4b un toucher sur la réponse rapide la pose dans le champ');
  // J5 répondre
  await toucher(pg, '[data-aidechat-proprio-fil] [data-aidechat-envoyer], [data-aidechat-envoyer]');
  await pg.waitForFunction(() => document.querySelectorAll('[data-aidechat-message="vrm"]').length >= 1, null, { timeout: 8000 }).catch(() => {});
  const rep = S.base.table.find((l) => l.owner === VENDEUR2 && /^aide_msg_j_/.test(l.id));
  dit(!!rep && /bloqueur/.test(rep.data.texte) && S.pousses.some((p) => p.o === VENDEUR2 && /répondu/.test(p.title)), 'J5 la réponse : rangée chez le vendeur, le vendeur prévenu');
  await pg.waitForTimeout(400);
  await capture(pg, 'j5-fil-reponse-390-sombre');
  // J6 résolu
  await toucher(pg, '[data-aidechat-statut]');
  await pg.waitForSelector('[data-aidechat-statut="resolu"]', { timeout: 6000 }).catch(() => {});
  const suivi = (S.base.table.find((l) => l.owner === P.UID && l.id === 'aide_chat_suivi') || { data: {} }).data;
  dit(await pg.locator('[data-aidechat-statut="resolu"]').count() === 1 && suivi.conv && suivi.conv[VENDEUR2] && suivi.conv[VENDEUR2].resoluLe, 'J6 « Résolu » : marqué, rangé chez le propriétaire');
  const c = await ciblesFeuille(pg, '[data-aidechat-proprio-fil]');
  const petites = c.filter((x) => x.h < 44);
  dit(!petites.length && (await deborde(pg)) <= 0, 'J7 cibles ≥ 44 px, rien ne déborde', JSON.stringify(petites));
  await o.ctx.close();
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  console.log('── V · le vendeur (390 sombre)'); await essaie('vendeur', () => vendeur(nav));
  console.log('── J · Julien, propriétaire (390 sombre)'); await essaie('proprietaire', () => proprio(nav));
  await nav.close(); P.srv.close();
  console.log(ko ? `❌ aide-chat : ${ok} verts, ${ko} rouge(s)` : `✅ aide-chat : ${ok} verts, 0 rouge`);
  process.exit(ko ? 1 : 0);
})();
