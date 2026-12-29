require('./_porte-banc.cjs');
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « iphone-sans-defaut » (27 déc. 2026, lot v18-iphone) — CE QU'UN ŒIL VOIT, ET CE QUE FAIT CHAQUE BOUTON, À 390 × 844.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Julien, sur son iPhone : « ça bug beaucoup trop », « j'appuie sur des boutons, il se passe rien », et des captures pleines de textes
// coupés, de pastilles posées sur d'autres, de trous et de titres en double. Base INVENTÉE (`_base-volume.cjs` + une conversation inventée
// où une offre est acceptée et rien n'est payé, sur un compte professionnel), réseau fermé, zones sûres de l'iPhone (59 en haut, 34 en bas).
//   D  (chaque écran, deux hauteurs) : aucun texte coupé, aucun texte sur un autre, aucune pastille coupée, aucune image vide, aucun titre
//      écrit deux fois, aucun trou de plus de 120 px entre deux contenus — `outils/_defauts-ecran.cjs` ;
//   B  (chaque écran) : chaque bouton visible est vraiment SOUS le doigt (elementFromPoint), et le toucher change quelque chose
//      (écran, état, feuille, adresse ouverte) ; le délai est écrit, rouge au-delà de `BANC_REPONSE_MS` (défaut 1500 : machine partagée ;
//      l'app visée : 100 ms) — `CPU=4` ralentit le processeur comme un téléphone ;
//   T  un toucher sur la COPIE d'un écran (montrée inerte le temps des lectures) n'est jamais perdu : enfoncé tout de suite, refait sur
//      l'écran vrai — la cause de « j'appuie, il se passe rien » ;
//   C  la conversation à offre acceptée : pas de « Facture » ; le prix accepté, l'ancien barré ; l'offre de l'acheteur à gauche, UNE
//      surface ; l'état dans la carte de l'article ; pas de vide sous le dernier message ; le champ à 8 px de la zone sûre.
// ROUGE sur le code d'avant (`BANC_DIST=<dist d'avant>`). `ECRANS=ventes,argent` · `SANS_BOUTONS=1` · `SHOTS=dossier`.
'use strict';
process.env.BANC_DESIGN_V2 = 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { DEFAUTS, BOUTONS } = require('./outils/_defauts-ecran.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || ''; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const MAXB = Number(process.env.MAX_BOUTONS) || 14, LENT = Number(process.env.BANC_REPONSE_MS) || 1500;
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')); } return !!c; };
const CONV = 700100200, TX = 800100200;
function baseIphone() {
  const b = base(); const uid = String(b.accounts[0].vinted_user_id), at = new Date(Date.now() - 60000).toISOString(), t = Date.now();
  const L = b.rows.find((r) => r.id === `harvest_${uid}_listings`), it = L && L.data && ((L.data.payload.items || [])[0]); const item = it ? it.id : 555001;
  if (it) it.price = { amount: '49.0', currency_code: 'EUR' };
  const pr = b.rows.find((r) => r.id === `harvest_${uid}_profile`); if (pr) Object.assign(pr.data.payload.user, { business: true, business_account_id: 77 });
  const eur = (a) => ({ amount: a, currency_code: 'EUR' }), iso = (min) => new Date(t - min * 60000).toISOString();
  const messages = [
    { id: 1, entity_type: 'message', created_at_ts: iso(200), entity: { body: 'Bonjour, il est toujours disponible, dites-moi si vous voulez plus de photos.', user_id: Number(uid) } },
    { id: 2, entity_type: 'offer_request_message', created_at_ts: iso(60), entity: { body: '44,00 €', price: eur('44.0'), status: 20, current: true, user_id: 991, currency: 'EUR', price_label: '44,00 €', status_title: 'Acceptée', original_price: eur('49.0'), transaction_id: TX, offer_request_id: 9911, title: 'Offre' } },
    { id: 3, entity_type: 'message', created_at_ts: iso(59), entity: { body: 'Le prix me convient', user_id: Number(uid) } },
  ];
  b.rows.push({ id: `harvest_${uid}_conv_${CONV}`, data: { capturedAt: at, payload: { conversation: { id: CONV, allow_reply: true, opposite_user: { id: 991, login: 'acheteur_exemple' }, transaction: { id: TX, status: 1, item_id: item, seller_id: Number(uid), buyer_id: 991, current_user_side: 'seller', item_title: 'Baskets inventées beige', is_completed: false }, messages } } } });
  const inbox = b.rows.find((r) => r.id === `harvest_${uid}_inbox`);
  if (inbox) inbox.data.payload.conversations.unshift({ id: CONV, description: 'Le prix me convient', updated_at: iso(0), unread: false, opposite_user: { id: 991, login: 'acheteur_exemple' }, transaction_id: TX, item_photos: [] });
  return b;
}
const pret = async (pg) => { await pg.waitForSelector('.vrm-main', { timeout: 90000 }).catch(() => {}); await pg.waitForTimeout(1200); await pg.waitForFunction(() => { const m = document.querySelector('.vrm-main'); return m && ![...m.querySelectorAll('.vrm-sq-barre,.n-os:not(.vrm-fraicheur-os),[data-attente="cours"],.fe-app')].some((e) => e.getClientRects().length); }, { timeout: 45000, polling: 300 }).catch(() => {}); await pg.waitForTimeout(1200); };
const aller = async (pg, url) => { for (let k = 0; k < 4; k++) { const f = await pg.evaluate(() => { const vis = (e) => e && e.getClientRects().length; const b = [...document.querySelectorAll('.vrm-chat-back,.n-poussee .n-barre-retour,[data-vn-v4-retour],.n-feuille-croix,.vrm-fs-croix')].reverse().find(vis); if (b) { b.click(); return 1; } return 0; }).catch(() => 0); if (!f) break; await pg.waitForTimeout(400); } await pg.keyboard.press('Escape').catch(() => {}); await pg.evaluate((u) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: u })), url); await pret(pg); };
const ECRANS = [['journee', '?tab=journee'], ['ventes', '?tab=ventes'], ['messages', '?tab=messages'], ['stock', '?tab=garage'], ['argent', '?tab=argent'], ['declarer', '?tab=argent_declarer'], ['stats', '?tab=stats'], ['factures', '?tab=invoices'], ['parametres', '?tab=settings']]
  .filter(([n]) => !process.env.ECRANS || process.env.ECRANS.split(',').includes(n));
const ESPION = () => { const G = window.__g = {}; window.open = (u) => { G.t2 = G.t2 || performance.now(); G.ouvre = 1; return { closed: false, close() {}, focus() {}, location: {} }; };
  window.addEventListener('pointerdown', (e) => { if (G.t0 == null) G.t0 = e.timeStamp; }, true);
  window.addEventListener('click', (e) => { G.tc = e.timeStamp; const a = e.target.closest && e.target.closest('a[href]'); if (a && /^(https?|mailto|sms|tel)/.test(a.getAttribute('href'))) { G.ouvre = 1; G.t2 = performance.now(); e.preventDefault(); } }, true);
  new MutationObserver((M) => { if (G.tc && !G.t2 && M.some((m) => m.type !== 'attributes' || m.attributeName !== 'style')) G.t2 = performance.now(); }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  document.addEventListener('scroll', () => { if (G.tc && !G.t2) G.t2 = performance.now(); }, true); };

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  // La page est relancée si le navigateur est tué (machine partagée à court de mémoire) : la section repart de zéro, ses verdicts avec.
  let nav, ctx, pg, erreurs = []; const toutes = [];
  const lancer = async () => { if (nav) await nav.close().catch(() => {}); nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--disable-dev-shm-usage'] });
    ({ ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre: true, b: baseIphone(), url: '/?tab=journee', dsf: 2 })); toutes.push(erreurs);
    ctx.on('page', (p) => { if (p !== pg) p.close().catch(() => {}); }); pg.on('dialog', (d) => d.dismiss().catch(() => {}));
    const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, topMax: 59, bottom: 34, bottomMax: 34 } }).catch(() => {});
    if (Number(process.env.CPU) > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU) });
    await pret(pg); await pg.evaluate(ESPION); };
  const section = async (f) => { for (let k = 0; ; k++) { const avant = [ok, ko]; try { if (!pg || pg.isClosed() || k) await lancer(); await f(); return; } catch (e) { if (k >= 8 || !/crash|closed|Unable to capture|page\.goto|Timeout/i.test(String(e && e.message))) throw e; [ok, ko] = avant; console.log('  ↻ navigateur tué, la section repart'); await new Promise((r) => setTimeout(r, 6000)); } } };
  // ══ T : à la réouverture, la dernière COPIE de l'écran est montrée le temps des lectures : un toucher dessus n'est jamais perdu.
  if (!process.env.ECRANS || /copie/.test(process.env.ECRANS)) await section(async () => { console.log('T · toucher la copie d’un écran pendant les lectures');
    await pg.goto(pg.url().split('?')[0] + '?tab=ventes', { waitUntil: 'domcontentloaded', timeout: 60000 }); await pret(pg); await pg.waitForTimeout(9000); const copiee = await pg.waitForFunction(() => new Promise((k) => { const r = indexedDB.open('vrm-copies-ecrans'); r.onerror = () => k(false); r.onsuccess = () => { try { const t = r.result.transaction('copies').objectStore('copies').getAll(); t.onsuccess = () => k(t.result.some((x) => x.ecran === 'ventes')); } catch (_) { k(false); } }; }), null, { timeout: 60000, polling: 1500 }).then(() => true, () => false);
    dit(copiee, 'T0 la copie de Ventes est gardée'); if (!copiee) return;
    let ouvrirPorte; const porte = new Promise((k) => { ouvrirPorte = k; }); await pg.route('**/rest/v1/**', async (r) => { await porte; return r.fallback(); });   // les lectures sont TENUES, jamais un délai fixe
    const ici = pg.url().split('?')[0]; await pg.goto('about:blank'); await pg.goto(ici + '?tab=ventes', { waitUntil: 'commit', timeout: 60000 });
    const c = await pg.waitForFunction(() => { const v = document.querySelector('[data-copie-ecran="ventes"] [data-vq-case="route"]'); if (!v) return null; const r = v.getBoundingClientRect(); const x = Math.min(r.left + r.width / 2, 380); return r.width > 20 && r.left < 370 ? { x, y: r.top + r.height / 2 } : null; }, null, { timeout: 40000, polling: 200 }).then((h) => h.jsonValue(), () => null);
    dit(!!c, 'T1 la copie est montrée pendant que les lectures sont tenues', c ? undefined : await pg.evaluate(() => ({ copies: [...document.querySelectorAll('[data-copie-ecran]')].map((e) => e.getAttribute('data-copie-ecran')), cases: [...document.querySelectorAll('[data-copie-ecran] [data-vq-case]')].map((e) => e.getAttribute('data-vq-case') + '@' + Math.round(e.getBoundingClientRect().left)), attente: (document.querySelector('[data-attente]') || { dataset: {} }).dataset.attente, la: location.search })).catch((e) => e.message)); if (!c) { ouvrirPorte(); return; }
    await pg.touchscreen.tap(c.x, c.y); dit(await pg.waitForSelector('[data-copie-ecran] [data-touche]', { timeout: 3000, state: 'attached' }).then(() => true, () => false), 'T2 le bouton touché s’enfonce tout de suite');
    ouvrirPorte(); const fait = await pg.waitForFunction(() => { const e = [...document.querySelectorAll('[data-vq-case="route"]')].find((x) => !x.closest('[data-copie-ecran]') && x.getClientRects().length); return e && ['aria-pressed', 'aria-checked', 'aria-selected', 'aria-current'].some((a) => e.getAttribute(a) && e.getAttribute(a) !== 'false'); }, null, { timeout: 30000, polling: 200 }).then(() => true, () => false);
    dit(fait, 'T3 l’écran vrai arrive et le toucher y est refait : « En route » est ouvert'); await pg.unroute('**/rest/v1/**').catch(() => {}); await pg.close().catch(() => {});
  });
  const bas = 844 - 34 - 60;   // au-dessus de la barre d'onglets
  // ══ C : la conversation ══
  if (!process.env.ECRANS || /conversation/.test(process.env.ECRANS)) await section(async () => { console.log('C · conversation, offre acceptée, rien de payé');
    await aller(pg, '?tab=messages');
    const la = await pg.evaluate(() => { const e = [...document.querySelectorAll('.vrm-kr, .vg-fil')].find((x) => /acheteur_exemple/.test(x.innerText)); if (e) e.click(); return !!e; });
    dit(la, 'C0 la conversation est dans la liste'); await pg.waitForSelector('.vrm-chat-panel .vmo', { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(2500);
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'conversation.jpg'), type: 'jpeg', quality: 80 });
    const m = await pg.evaluate(() => { const q = (s) => document.querySelector('.vrm-chat-panel ' + s), r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width }; }; const peint = (e) => { const s = getComputedStyle(e); return !/^rgba\(0, 0, 0, 0\)$|transparent/.test(s.backgroundColor) || s.backgroundImage !== 'none' || parseFloat(s.borderTopWidth) > 0; };
      const of = q('.vmo'), his = q('.vrm-chat-history'), der = his && [...his.children].filter((e) => e.getClientRects().length).pop(), etat = q('.vrm-chat-negociation-etat'), carte = q('.vrm-chat-paire');
      return { facture: !![...document.querySelectorAll('.vrm-chat-panel [data-fa-cellule]')].find((e) => e.getClientRects().length), offre: r(of), enveloppe: of ? peint(of) : null, carteO: of && of.querySelector('.vmo-carte') ? peint(of.querySelector('.vmo-carte')) : null, his: r(his), der: r(der), pied: r(q('.vrm-chat-foot')), champ: r(q('.vrm-chat-foot textarea') || q('.vrm-chat-foot input')), etatDedans: !!(etat && carte && carte.contains(etat)), prix: (q('[data-conv-prix]') || {}).textContent || '', avant: (q('[data-fil-prix-avant]') || {}).textContent || '', haut: innerHeight }; });
    dit(!m.facture, 'C1 pas de « Facture » : rien n’est payé');
    dit(m.offre && m.offre.l < 40 && m.offre.r < 360, 'C2 l’offre de l’acheteur est à gauche', m.offre); dit(m.enveloppe === false && m.carteO === true, 'C3 l’offre n’a qu’une surface', { enveloppe: m.enveloppe, carte: m.carteO });
    dit(/44/.test(m.prix) && /49/.test(m.avant), 'C4 le prix accepté (44 €), l’ancien (49 €) barré', { prix: m.prix, avant: m.avant }); dit(m.etatDedans, 'C5 « Prix accepté » est dans la carte de l’article');
    dit(m.der && m.pied && m.pied.t - m.der.b < 40, 'C6 pas de vide sous le dernier message', m.der && m.pied ? m.pied.t - m.der.b : null); dit(m.champ && m.haut - m.champ.b <= 34 + 24, 'C7 le champ est juste au-dessus de la zone sûre', m.champ ? m.haut - m.champ.b : null);
    const d = (await pg.evaluate(DEFAUTS, { haut: 59, bas: 844, zone: '.vrm-chat-panel', trou: 9999 })); dit(!d.length, 'C8 aucun texte coupé, superposé, aucune pastille coupée', d.slice(0, 6));
  });
  for (const [nom, url] of ECRANS) await section(async () => { console.log('— ' + nom); await aller(pg, url);
    for (let k = 0; k < 2; k++) { if (k) { const f = await pg.evaluate(() => { const c = [document.scrollingElement, ...document.querySelectorAll('.vrm-main,main')].find((x) => x && x.scrollHeight > x.clientHeight + 60); if (!c) return false; c.scrollTop = 620; return true; }); if (!f) break; await pg.waitForTimeout(700); }
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, nom + (k || '') + '.jpg'), type: 'jpeg', quality: 72 });
      const d = (await pg.evaluate(DEFAUTS, { haut: k ? 125 : 0, bas, trou: 120 })).filter((x) => x.quoi !== 'photo-absente'); dit(!d.length, `D ${nom}${k ? ' (plus bas)' : ''} : aucun défaut visible`, d.slice(0, 8)); }
    if (process.env.SANS_BOUTONS) return; await aller(pg, url);
    const B = (await pg.evaluate(BOUTONS, { haut: 125, bas })); const couverts = B.filter((b) => b.recouvert); dit(!couverts.length, `B ${nom} : aucun bouton recouvert`, couverts.map((b) => `${b.t} < ${b.recouvert}`).slice(0, 6));
    const morts = [], tard = []; const vus = {}; let n = 0, pire = 0;
    for (const b of B) { if (n >= MAXB) break; const f = b.cl.split(' ').slice(0, 3).join('.'); vus[f] = (vus[f] || 0) + 1; if (vus[f] > 2 || b.recouvert || b.eteint || b.actif || /Supprimer|déconnecter/i.test(b.t)) continue; n++;
      const c = (await pg.evaluate(BOUTONS, { haut: 125, bas })).find((y) => y.t === b.t && y.cl === b.cl && !y.recouvert); if (!c) continue;
      await pg.evaluate(() => { for (const k in window.__g) delete window.__g[k]; }); await pg.touchscreen.tap(c.x, c.y); await pg.waitForFunction(() => window.__g && window.__g.t2, null, { timeout: 2500, polling: 60 }).catch(() => {});
      const g = await pg.evaluate(() => ({ ...window.__g })).catch(() => ({ t2: 1, tc: 0 })); if (!g.t2) morts.push(`${b.t || b.cl}${g.tc ? '' : ' (pas de clic)'}`); else { const r = Math.round(g.t2 - g.t0); pire = Math.max(pire, r); if (r > LENT) tard.push(`${b.t} ${r} ms`); }
      await aller(pg, url); }
    dit(!morts.length, `B ${nom} : chaque bouton fait quelque chose (${n} touchés, le plus lent ${pire} ms)`, morts); dit(!tard.length, `B ${nom} : réponse sous ${LENT} ms`, tard);
  });
  { const E = [...new Set(toutes.flat())]; dit(!E.length, 'Z aucune erreur de page', E.slice(0, 4)); }
  console.log(ko ? `✗ ${ko} rouge(s), ${ok} vert(s)` : `✓ ${ok} vert(s)`); await nav.close(); srv.close(); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('ARRÊT', e && e.message); process.exit(2); });
