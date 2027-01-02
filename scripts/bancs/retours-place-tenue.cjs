// ── Banc « retours-place-tenue » (2 janv. 2027) — eBay · Commandes · « Retours et litiges », téléphone et ordinateur ─────────────
//   P1  des retours au-dessus ⇒ jamais « Aucune vente ici », « Aucun retour », ni « 0 vente » dessous
//   P2  tout LU et à zéro ⇒ « Aucun retour ni litige. » une fois ; une lecture refusée ou en cours ⇒ jamais
//   P3  une réclamation « objet non reçu » seule ⇒ jamais « Aucun retour ni litige »
//   P4  la 1re rangée arrive à la place tenue (2 px) : une étape · plusieurs étapes (la rangée des filtres), à la 2e visite de cet appareil
//   P5  les commandes lues AVANT les retours : l'attente tient jusqu'aux cartes, aucun trou
//   P6  « Répondre… » FERMÉ : une réclamation ou un litige de paiement ouvert chez eBay se voit et s'ouvre, jamais « aucun »
//   P7  ces litiges pas lus ⇒ « Pas lu » et « Réessayer », jamais « aucun » ; relus et vides ⇒ « Aucun retour ni litige. »
//   P8  des retours lus ⇒ UNE lecture des litiges (la liste et son double caché n'en font pas deux)
//   P9  la case dit le même nombre depuis un AUTRE onglet : litige seul, retours + litige, litige sur une commande déjà en retour (pas compté deux fois)
//   P10 pas lus ⇒ aucun nombre, d'aucun onglet ; droit jamais donné ⇒ « Reconnecter eBay » (et pas « Réessayer »), qui ouvre les comptes eBay
// Données INVENTÉES. BANC_PORT=6852 node scripts/bancs/retours-place-tenue.cjs ; SHOTS=dossier.
'use strict';
const B = require('./_ebay-telephone-base.cjs'), path = require('path'), fs = require('fs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-retours-place'); fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0; const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 500) : '')); } };
const voir = (pg) => pg.evaluate(() => { const vu = (s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length), y = (e) => (e ? Math.round(e.getBoundingClientRect().top + scrollY) : null), R = document.querySelector('.vrm-main'), t = R ? R.innerText.replace(/\s+/g, ' ') : '';
  return { rang: y(vu('[data-vra-ligne]')[0]), tenu: y(vu('[data-attente-rang]')[0]), cartes: vu('[data-vra-ligne]').length, puces: vu('[data-vra-puce]').length, tenuPuces: vu('[data-attente-filtres]').length, aucune: /Aucune vente (ici|pour)/.test(t) || /\b0 vente\b/.test(t), rien: (t.match(/Aucun retour ni litige\./g) || []).length }; });
const fin = (pg) => pg.waitForFunction(() => { const v = (s) => [...document.querySelectorAll(s)].some((e) => e.getClientRects().length); return v('[data-ebay-detail-ouvrir="apres-vente"]') && !v('[data-toutes-attente]'); }, { timeout: 30000 }).then(() => pg.waitForTimeout(1800), () => {});
const retours = B.LISTES.retours.map((r) => ({ ...r })), L = B.LISTES, reclamations = L.reclamations;
(async () => { await new Promise((r) => B.srv.listen(B.PORT, r)); const nav = await B.naviguer();
  try { for (const [W, H] of [[390, 844], [1512, 900]]) { const photo = (o, n) => o.pg.screenshot({ path: path.join(SHOTS, `${n}-${W}.png`) });
    for (const plusieurs of [false, true]) { const nom = plusieurs ? 'plusieurs étapes' : 'une étape';
      L.retours = retours.map((r, i) => ({ ...r, etat: plusieurs && i === 1 ? 'ITEM_SHIPPED' : r.etat }));
      const o = await B.ouvrir(nav, { W, H, section: 'agent' }); await fin(o.pg); const a = await voir(o.pg); await photo(o, plusieurs ? 'plusieurs' : 'une');
      dit(a.cartes === 2 && (plusieurs ? a.puces > 1 : a.puces === 0), `P0 [${W}, ${nom}] les deux retours sont là`, a);
      dit(a.cartes === 2 && !a.aucune && !a.rien, `P1 [${W}, ${nom}] rien ne dit « aucun » sous deux retours`, a);
      // Sans la dernière image connue de l'écran (src/copieEcran.js) : posée par-dessus, elle cachait l'attente que ce banc mesure.
      await o.pg.addInitScript(() => { try { for (const k of Object.keys(localStorage)) if (k.startsWith('vrm_copie_index:')) localStorage.removeItem(k); indexedDB.deleteDatabase('vrm-copies-ecrans'); } catch (_) { /* rien */ } });
      o.retenir(); await o.pg.reload({ waitUntil: 'domcontentloaded' }); // une liste cachée porte aussi ces rangées : n'importe laquelle, VUE (et vite : l'app abandonne une lecture tenue trop longtemps)
      await o.pg.waitForFunction(() => [...document.querySelectorAll('[data-attente-rang], [data-toutes-attente], .ebt-sq, .n-os')].some((e) => e.getClientRects().length), { timeout: 20000 }).catch(() => {}); await o.pg.waitForTimeout(2500); const b = await voir(o.pg); await photo(o, 'attente-' + (plusieurs ? 'plusieurs' : 'une'));
      dit(b.cartes === 0 && !(await o.pg.$('[data-copie-ecran]')), `P0 [${W}, ${nom}] c’est bien l’attente qui est à l’écran`, b);
      dit(!b.rien && !b.aucune, `P2 [${W}, ${nom}] pendant la lecture, rien ne dit « aucun »`, b);
      await o.pg.evaluate(() => { window.__trou = 0; window.__y = []; const v = (s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length)[0]; const f = () => { const r = v('[data-vra-ligne]'), q = v('[data-attente-rang]'); if (!r && !q) window.__trou++; const y = r ? Math.round(r.getBoundingClientRect().top + scrollY) : null; if (y != null && window.__y[window.__y.length - 1] !== y) window.__y.push(y); requestAnimationFrame(f); }; f(); });
      o.lacher(); await fin(o.pg); const c = await voir(o.pg), s = await o.pg.evaluate(() => ({ trou: window.__trou, y: window.__y }));
      dit(b.tenu != null && s.y.length > 0 && s.y.every((y) => Math.abs(y - b.tenu) <= 2), `P4 [${W}, ${nom}] la 1re rangée arrive à la place tenue (${b.tenu} → ${s.y.join(' → ')})`, [b, c]);
      dit(s.trou === 0, `P5 [${W}, ${nom}] l’attente tient jusqu’aux cartes (${s.trou} image sans rien)`, s);
      dit(!o.erreurs.length, `Z [${W}, ${nom}] aucune erreur de page`, o.erreurs); await o.ctx.close(); }
    L.retours = []; L.reclamations = [];
    { const o = await B.ouvrir(nav, { W, H, section: 'agent' }); await fin(o.pg); const a = await voir(o.pg); await photo(o, 'rien'); dit(a.rien === 1 && !a.aucune, `P2 [${W}] tout lu, rien : « Aucun retour ni litige. » une fois`, a); await o.ctx.close(); }
    L.reclamations = reclamations;
    { const o = await B.ouvrir(nav, { W, H, section: 'agent' }); await fin(o.pg); const a = await voir(o.pg); await photo(o, 'reclamation'); dit(a.rien === 0 && !a.aucune, `P3 [${W}] une réclamation seule : jamais « aucun »`, a); await o.ctx.close(); }
    const fermer = async (o) => { for (let i = 0; i < 2; i++) { const b = o.pg.locator('[data-ebay-detail-ouvrir="apres-vente"][aria-expanded="true"]').first(); if (await b.count()) await b.click(); await o.pg.waitForTimeout(900); } };
    const etatL = (pg) => pg.evaluate(() => { const v = (s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length); const c = v('[data-vq-case="retours"]')[0]; return { litiges: v('[data-litige-ebay]').map((e) => e.getAttribute('data-litige-ebay')), texte: v('[data-litiges-ebay-avoir]').map((e) => e.innerText.replace(/\s+/g, ' ')).join(' '), bord: v('[data-litiges-ebay-avoir] .n-groupe-carte').map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(innerWidth - r.right)]; }), couleur: v('[data-litige-ebay]').map((e) => getComputedStyle(e).opacity), relire: v('[data-litiges-ebay-relire]').length, reconnecter: v('[data-litiges-ebay-reconnecter]').length, n: c ? c.getAttribute('data-colis-onglet-n') : null }; });
    for (const quoi of ['reclamation', 'paiement']) { L.reclamations = quoi === 'reclamation' ? reclamations : []; L.paiement = quoi === 'paiement' ? [{ id: 'PD-1', orderId: '12-77777-88888', etat: 'ACTION_NEEDED', repondreAvant: null }] : [];
      const o = await B.ouvrir(nav, { W, H, section: 'agent' }); await fin(o.pg); await fermer(o); const a = await voir(o.pg), l = await etatL(o.pg); await photo(o, 'ferme-' + quoi);
      dit(!a.rien && !a.aucune && l.litiges.join() === quoi && l.n !== '0', `P6 [${W}, ${quoi}] bloc fermé : le litige est montré, jamais « aucun » ni 0`, [a, l]); if (W < 600) dit(l.bord.length === 1 && l.bord[0].join() === '16,16', `P6 [${W}, ${quoi}] à 16 px des deux bords`, l.bord); await o.ctx.close(); }
    L.reclamations = []; L.paiement = []; L.koLitiges = 'pas-su';
    { const o = await B.ouvrir(nav, { W, H, section: 'agent' }); await fin(o.pg); await fermer(o); const a = await voir(o.pg), l = await etatL(o.pg); await photo(o, 'pas-lu'); dit(!a.rien && l.relire === 1 && /Pas lu/.test(l.texte) && l.n !== '0', `P7 [${W}] litiges pas lus : dit, avec son geste`, [a, l]);
      L.koLitiges = ''; await o.pg.click('[data-litiges-ebay-relire]', { timeout: 4000 }).catch(() => {}); await o.pg.waitForTimeout(1500); const c = await voir(o.pg), m = await etatL(o.pg);
      dit(c.rien === 1 && m.relire === 0, `P7 [${W}] relus, et vides : « Aucun retour ni litige. »`, [c, m]); dit(o.recus.filter((x) => x.action === 'litiges').length === 2, `P7 [${W}] un appel par lecture (2)`, o.recus.filter((x) => x.action === 'litiges').length); dit(!o.erreurs.length, `Z [${W}] aucune erreur de page`, o.erreurs); await o.ctx.close(); }
    L.reclamations = reclamations; L.retours = retours;
    { const o = await B.ouvrir(nav, { W, H, section: 'agent' }); await fin(o.pg); const n = o.recus.filter((x) => x.action === 'litiges').length; dit(n === 1, `P8 [${W}] des retours lus : une lecture des litiges, pas deux`, n); await o.ctx.close(); }
    const aller = async (o) => { await o.pg.evaluate(() => { const c = [...document.querySelectorAll('[data-vq-case="retours"]')].find((e) => e.getClientRects().length); if (c) (c.closest('button') || c).click(); }); await fin(o.pg); };
    const PD = (orderId) => [{ id: 'PD-1', orderId, etat: 'ACTION_NEEDED', repondreAvant: null }];
    for (const [nom, rs, pd, ko, attendu] of [['litige seul', [], PD('12-77777-88888'), '', '1'], ['retours et litige', retours, PD('12-77777-88888'), '', '3'], ['litige d’une commande en retour', retours, PD(retours[0].orderId), '', '2'], ['rien', [], [], '', '0'], ['pas lus', retours, [], 'pas-su', ''], ['droit absent', [], [], 'scope', '']]) {
      L.retours = rs; L.reclamations = []; L.paiement = pd; L.koLitiges = ko; const o = await B.ouvrir(nav, { W, H, section: 'ventes' }); await o.pg.waitForSelector('[data-vq-case="retours"]', { timeout: 30000 }).catch(() => {}); await o.pg.waitForTimeout(6000);
      const la = await o.pg.evaluate(() => [...document.querySelectorAll('[data-ventes-liste="retours"]')].filter((e) => e.getClientRects().length).length), a = await etatL(o.pg); await photo(o, 'ailleurs-' + nom.replace(/[^a-z]/g, '-')); await aller(o); const b = await etatL(o.pg); await photo(o, 'dedans-' + nom.replace(/[^a-z]/g, '-'));
      dit(la === 0 && a.n != null && a.n === attendu && b.n === attendu, `${ko ? 'P10' : 'P9'} [${W}, ${nom}] le même nombre d’un autre onglet et dans la case : « ${attendu} »`, [la, a, b]); if (pd.length) dit(b.litiges.length === 1, `P9 [${W}, ${nom}] le litige compté est montré`, b);
      if (ko) dit(b.reconnecter === (ko === 'scope' ? 1 : 0) && b.relire === (ko === 'scope' ? 0 : 1), `P10 [${W}, ${nom}] le geste qui répare, seul`, b);
      if (ko === 'scope') { await o.pg.click('[data-litiges-ebay-reconnecter]', { timeout: 4000 }).catch(() => {}); await o.pg.waitForTimeout(2500); const u = await o.pg.evaluate(() => ({ url: location.search, retours: [...document.querySelectorAll('[data-litiges-ebay-avoir]')].filter((e) => e.getClientRects().length).length, t: document.querySelector('.vrm-main').innerText.slice(0, 1500) })); await photo(o, 'comptes'); dit(!u.retours && /eBay/.test(u.t), `P10 [${W}] « Reconnecter eBay » ouvre les comptes eBay`, u); }
      dit(!o.erreurs.length, `Z [${W}, ${nom}] aucune erreur de page`, o.erreurs); await o.ctx.close(); }
    L.retours = retours; L.reclamations = reclamations; L.paiement = []; L.koLitiges = '';
    { const o = await B.ouvrir(nav, { W, H, section: 'agent', etat: 'panne' }); await fin(o.pg); const a = await voir(o.pg); await photo(o, 'panne'); dit(a.rien === 0 && !a.aucune, `P2 [${W}] eBay refuse : jamais « aucun »`, a); await o.ctx.close(); }
  } } catch (e) { dit(false, 'le banc s’est déroulé', String((e && e.stack) || e)); }
  await nav.close(); B.srv.close(); console.log(`\nretours-place-tenue : ${ok} ✅ · ${ko} ❌ (captures : ${SHOTS})`); process.exit(ko ? 1 : 0); })();
