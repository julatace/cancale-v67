#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « ENVOI AUTOMATIQUE AUX FAVORIS, SON SUIVI, LE CHANGEMENT DE COMPTE » (1er janv. 2027)
//  Julien : « que l'on puisse activer l'envoi des messages aux favoris automatique depuis l'application VRM et qu'on puisse avoir un
//  vrai suivi » ; « quand je sélectionne un nouveau compte, il y a un écran de chargement assez bizarre qui arrive, sur les réponses » ;
//  « sur Vinted, j'ai la possibilité de sélectionner un compte eBay, c'est pas normal ».
//  La vraie app, le monde INVENTÉ de _favoris-iphone-monde.cjs, 390 tactile et 1512, clair et sombre :
//   E1 éteint ⇒ l'interrupteur dit éteint ; l'allumer DEMANDE (les limites dites) ; « Annuler » ⇒ rien ; « Allumer » ⇒ UNE demande
//      `auto_regler` confirmée, puis il dit allumé (relu) ;
//   E2 éteindre ⇒ UNE demande `auto_stop`, sans question, même sans extension ;
//   E3 sans extension : allumer est fermé, la raison est dite ; le serveur refuse ⇒ sa phrase, l'interrupteur reste éteint ;
//   E4 le suivi : cinq nombres, égaux à la règle (./suivi.js) ; en toucher un montre les personnes ; un échec dit sa raison ;
//   E5 changer de compte, serveur TENU : jamais un bloc d'attente à la place des messages, jamais une personne ni un texte du compte
//      d'avant, « — » et jamais 0 ; revenir ⇒ SES messages (brouillon compris) et SON suivi tout de suite, serveur toujours tenu ;
//   E6 sous l'onglet Vinted, le choix du compte ne montre que des comptes Vinted ; E7 les lots : photos, prix, remise, un geste ;
//   E8 cibles ≥ 44 px, rien ne déborde, aucune erreur de page.
//    BANC_DIST=… BANC_PORT=71xx BANC_CAPTURE=/tmp/x [FORMES=390-sombre,…] node scripts/bancs/favoris-envoi-auto.cjs
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const { creer, attendre, DIST0, DEV, COMPTES } = require('./_favoris-iphone-monde.cjs');
const CAPT = process.env.BANC_CAPTURE || '';
const liste = (v, d) => String(process.env[v] || d).split(',').filter(Boolean);
const FORMES = liste('FORMES', '390-sombre,390-clair,1512-sombre,1512-clair');
let ok = 0, ko = 0, nom = '';
const dit = (bon, cle, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${cle} ${quoi}`); } else { ko++; console.log(`  ❌ ${cle} ${quoi}${det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 700) : ''}`); } };
const photo = async (pg, n) => { if (!CAPT) return; fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `${nom}-${n}.png`) }).catch(() => {}); };
// Le dernier visible : une feuille ouverte passe devant l'écran.
const clic = (pg, s) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].filter((x) => x.getClientRects().length).pop(); if (e) e.click(); return !!e; }, s).catch(() => false);
const VOIR = (s) => { const e = [...document.querySelectorAll(s)].filter((x) => x.getClientRects().length).pop(); return e ? 1 : null; };
const LIRE = () => {
  const vis = (s) => [...document.querySelectorAll(s)].filter((x) => x.getClientRects().length), b = vis('[data-eva-bouton]').pop();
  const ed = vis('[data-fpm-editeur]').pop(), r = b && b.getBoundingClientRect(), zone = b && b.closest('.eva-bouton').getBoundingClientRect();
  return { bouton: b && b.getAttribute('data-eva-bouton'), permis: b && b.getAttribute('data-eva-permis'), coche: b && b.getAttribute('aria-checked'), zone: zone && [Math.round(Math.max(zone.width, r.width)), Math.round(zone.height)],
    suivi: Object.fromEntries(vis('[data-eva-tuile]').map((x) => [x.getAttribute('data-eva-tuile'), x.querySelector('b').innerText.trim()])), hTuiles: vis('[data-eva-tuile]').map((x) => Math.round(x.getBoundingClientRect().height)),
    liste: vis('[data-eva-liste]').map((x) => x.getAttribute('data-eva-liste')).pop() || '', lignes: vis('[data-eva-ligne]').map((x) => x.innerText.replace(/\s+/g, ' ')), raisons: vis('[data-eva-raison]').map((x) => x.innerText.trim()),
    editeur: !!ed, lecture: ed && ed.getAttribute('data-fpm-lecture'), textes: ed ? [...ed.querySelectorAll('textarea')].map((t) => t.value) : [], attente: vis('.vfm-squelette').length,
    porte: (vis('[data-eva-porte]').pop() || { innerText: '' }).innerText, erreur: (vis('[data-eva-erreur]').pop() || { innerText: '' }).innerText, page: document.body.innerText, deb: document.documentElement.scrollWidth - document.documentElement.clientWidth };
};
async function jouer(W, forme) {
  const [l, app] = forme.split('-'), largeur = Number(l), tel = largeur < 700; nom = forme; console.log(`\n── ${forme}`);
  const contexte = () => W.contexte({ largeur, hauteur: tel ? 844 : 950, sombre: app === 'sombre' });
  const pret = async (pg) => { await W.attendreQue(pg, () => (document.querySelector('[data-vmf][data-vmf-lecture="non"]') && document.querySelector('[data-vmf-rangee], .vfi-vide') ? 1 : null), null, DEV ? 170000 : 60000); await W.attendreQue(pg, () => { const e = document.querySelector('[data-eva-bouton]'); return e && e.getAttribute('data-eva-bouton') !== 'passu' ? 1 : null; }, null, 12000); };
  const porteLue = (pg) => W.attendreQue(pg, () => { const e = document.querySelector('[data-vmf]'); return e && e.getAttribute('data-vmf-porte') !== 'lecture' ? 1 : null; }, null, 30000);
  const lire = (pg) => pg.evaluate(LIRE);
  const confirmer = async (pg, oui) => { const t = oui ? 'Allumer' : 'Annuler'; return pg.evaluate((t) => { const b = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && x.innerText.trim() === t).pop(); if (b) b.click(); return !!b; }, t); };
  const question = (pg) => W.attendreQue(pg, () => ([...document.querySelectorAll('button')].some((x) => x.getClientRects().length && x.innerText.trim() === 'Allumer') ? 1 : null), null, 12000).then(async (v) => { await attendre(500); return v; });
  const ouvrirMessages = async (pg) => { if (tel) { if (!(await pg.evaluate(VOIR, '[data-eva-messages]'))) { await clic(pg, '[data-vfi-etat-ouvrir]'); await W.attendreQue(pg, VOIR, '[data-eva-messages]', 8000); } await attendre(500); await clic(pg, '[data-eva-messages] .n-rangee-corps'); } else await clic(pg, '[data-fpm-ouvrir]'); await W.attendreQue(pg, () => (document.querySelector('[data-fpm-editeur] textarea:not(:disabled)') ? 1 : null), null, 15000); await attendre(600); };
  const fermerFeuilles = async (pg) => { if (!tel) return; for (let i = 0; i < 2; i++) { await pg.keyboard.press('Escape'); await attendre(700); } };
  const choisirCompte = async (pg, n) => { if (!tel) return clic(pg, `[data-vmf-compte="${COMPTES.find((c) => c[1] === n)[0]}"]`); await clic(pg, '[data-vmf] [data-cc-bouton]'); await attendre(900); return pg.evaluate((n) => { const e = [...document.querySelectorAll('[data-cc-choix]')].filter((x) => x.getClientRects().length && x.innerText.includes(n)).pop(); if (!e) return false; (e.querySelector('.n-rangee-corps') || e).click(); return true; }, n); };

  { // ── éteint → allumé → éteint
    W.poser({ auto: 'eteint', offres: false, lots: true }); W.postes = []; const ctx = await contexte(); const pg = await W.ouvrir(ctx); await pret(pg); await porteLue(pg); await attendre(1500);
    const v0 = await lire(pg); await photo(pg, 'eteint');
    dit(v0.bouton === 'non' && v0.coche === 'false' && v0.permis === 'oui', 'E1', 'éteint par défaut, et dit', { b: v0.bouton, p: v0.permis });
    dit(v0.zone && v0.zone[0] >= 44 && v0.zone[1] >= 44 && v0.hTuiles.length === 5 && v0.hTuiles.every((h) => h >= 44) && v0.deb <= 0, 'E8', 'interrupteur et nombres ≥ 44 px, rien ne déborde', { z: v0.zone, h: v0.hTuiles, d: v0.deb });
    await clic(pg, '[data-eva-bouton]'); const posee = await question(pg), q = (await lire(pg)).page; await photo(pg, 'confirmer');
    dit(posee && /par heure/.test(q) && /par jour/.test(q) && !W.postes.length, 'E1', 'allumer DEMANDE d\'abord, limites dites ; rien n\'est parti', W.postes);
    await confirmer(pg, false); await attendre(600); dit(!W.postes.length && (await lire(pg)).bouton === 'non', 'E1', '« Annuler » : rien', W.postes);
    await clic(pg, '[data-eva-bouton]'); await question(pg); await confirmer(pg, true); await W.attendreQue(pg, () => (document.querySelector('[data-eva-bouton="oui"]') ? 1 : null), null, 9000); await attendre(700);
    const p1 = W.postes.slice(), v1 = await lire(pg);
    dit(p1.length === 1 && p1[0].action === 'auto_regler' && p1[0].confirme === true && p1[0].reglages.actif === true && v1.bouton === 'oui' && v1.coche === 'true', 'E1', '« Allumer » : UNE demande confirmée, puis allumé (relu)', { p1, b: v1.bouton });
    W.postes = []; await clic(pg, '[data-eva-bouton]'); await W.attendreQue(pg, () => (document.querySelector('[data-eva-bouton="non"]') ? 1 : null), null, 9000); await attendre(500);
    dit(W.postes.length === 1 && W.postes[0].action === 'auto_stop' && (await lire(pg)).bouton === 'non', 'E2', 'éteindre : UNE demande, tout de suite', W.postes);
    W.SCENE.refus = 'Phrase du serveur inventée.'; W.postes = []; await clic(pg, '[data-eva-bouton]'); await question(pg); await confirmer(pg, true); await W.attendreQue(pg, () => (document.body.innerText.includes('Phrase du serveur inventée.') ? 1 : null), null, 9000); await attendre(300); const v2 = await lire(pg);
    dit(v2.erreur.includes('Phrase du serveur inventée.') && v2.bouton === 'non', 'E3', 'le serveur refuse : sa phrase, et l\'interrupteur reste éteint', { e: v2.erreur, b: v2.bouton }); delete W.SCENE.refus;
    if (tel) { await clic(pg, '[data-vfi] [data-cc-bouton]'); await attendre(900); await photo(pg, 'comptes'); }
    const g = await pg.evaluate(() => ({ vinted: !!document.querySelector('[data-cc-groupe="vinted"]') || [...document.querySelectorAll('[data-cc-choix], [data-vmf-compte]')].length >= 2, ebay: [...document.querySelectorAll('[data-cc-choix], [data-cc-groupe], [data-vmf-compte]')].filter((x) => x.getAttribute('data-cc-groupe') === 'ebay' || /ebay/i.test(x.innerText)).length }));
    dit(g.vinted && !g.ebay, 'E6', 'sous l\'onglet Vinted : ses comptes Vinted, aucun compte eBay', g); await pg.keyboard.press('Escape'); await attendre(700);
    await clic(pg, '[data-vfi-lots]'); await W.attendreQue(pg, () => { const r = [...document.querySelectorAll('[data-lotg]')].pop(); return r && r.getBoundingClientRect().top <= innerHeight && r.querySelector('[data-lotg-lot]') ? 1 : null; }, null, 9000); await attendre(600);   // le raccourci : la feuille (téléphone), la section (ordinateur)
    const lot = await pg.evaluate(() => { const r = [...document.querySelectorAll('[data-lotg]')].pop(); if (!r || r.getBoundingClientRect().top > innerHeight) return null; return [...r.querySelectorAll('[data-lotg-lot]')].map((c) => ({ ph: [...c.querySelectorAll('[data-lotg-article] .lotg-photo')].map((x) => Math.round(x.getBoundingClientRect().width)), rem: c.getAttribute('data-lotg-remise'), t: c.innerText.replace(/\s+/g, ' '), g: c.querySelectorAll('[data-lotg-envoyer]').length })); });
    await photo(pg, 'lots');
    dit(lot && lot.length === 3 && lot.every((c) => c.ph.length && c.ph.every((w) => w >= 72) && c.g === 1) && lot[0].rem === '12' && /−12/.test(lot[0].t), 'E7', 'les lots : articles en grand, prix, remise (−12 %), un geste', lot);
    dit(!W.erreurs.length, 'E8', 'aucune erreur de page', W.erreurs.slice(0, 2)); await ctx.close();
  }
  { // ── allumé : le suivi, puis le changement de compte
    W.poser({ auto: 'marche', lot: true, offres: false, lots: true }); const ctx = await contexte(); const pg = await W.ouvrir(ctx); await pret(pg); await porteLue(pg); await attendre(2500);
    const v = await lire(pg); await photo(pg, 'allume');
    const t = Date.now(), ech = W.TOUS.filter((x) => x.envoi === 'a_verifier').length, J = 864e5, avenir = W.TOUS.filter((x) => x.cochable && t - Date.parse(x.date) < 21 * J).length;
    dit(v.suivi.cours === '0' && v.suivi.attente === String(avenir + 3) && Number(v.suivi.jour) >= 3 && v.suivi.repondu === '3' && v.suivi.echec === String(ech), 'E4', 'cinq nombres : ceux de la file, du journal et des réponses lues', { v: v.suivi, avenir, ech });
    await clic(pg, '[data-eva-tuile="echec"]'); await W.attendreQue(pg, VOIR, '[data-eva-liste="echec"]', 6000); await attendre(900); const e = await lire(pg); await photo(pg, 'echecs');
    dit(e.liste === 'echec' && e.lignes.length === ech && e.raisons.length === ech && e.raisons.every(Boolean), 'E4', 'toucher « échecs » : les personnes, chacune sa raison', { l: e.lignes, r: e.raisons });
    await clic(pg, '[data-eva-tuile="jour"]'); await attendre(700); await photo(pg, 'suivi-jour'); const j = await lire(pg);
    dit(j.liste === 'jour' && j.lignes.length > 0 && j.lignes.every((x) => /\d/.test(x)), 'E4', 'toucher « envoyés » : les personnes et l\'heure', j.lignes.slice(0, 3));
    await ouvrirMessages(pg); const BROUILLON = 'Bonjour {pseudo}, brouillon du compte alpha.';
    await pg.evaluate((b) => { const a = [...document.querySelectorAll('[data-fpm-texte="1"]')].filter((x) => x.tagName === 'TEXTAREA').pop(); const s = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; s.call(a, b); a.dispatchEvent(new Event('input', { bubbles: true })); }, BROUILLON); await attendre(700);
    await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-fpm-editeur]')].pop(); e.scrollIntoView({ block: 'center' }); }); await attendre(500); await photo(pg, 'messages');
    await fermerFeuilles(pg);
    const noms = [...new Set(W.TOUS.slice(0, 30).map((x) => x.pseudo))];
    // Chaque image peinte après le choix est lue : un bloc d'attente ou un nom du compte d'avant, même 16 ms, se voit.
    await pg.evaluate(({ noms }) => { window.__vu = { att: 0, noms: [], zero: 0, images: 0 }; window.__guet = true; const f = () => { if (!window.__guet) return; const m = document.querySelector('[data-favoris-pilote]'); if (m && m.getAttribute('data-favoris-pilote') === '41000002') { window.__vu.images++; if ([...document.querySelectorAll('.vfm-squelette')].some((x) => x.getClientRects().length)) window.__vu.att++; const z = m.innerText; for (const n of noms) if (z.includes(n) && !window.__vu.noms.includes(n)) window.__vu.noms.push(n); if ([...m.querySelectorAll('[data-eva-tuile]')].some((x) => x.getAttribute('data-eva-n') === '0')) window.__vu.zero++; } requestAnimationFrame(f); }; f(); }, { noms });
    let libere; W.SCENE.tenir = new Promise((r) => { libere = r; });
    dit(await choisirCompte(pg, COMPTES[1][1]), 'E5', 'l\'autre compte se choisit'); await attendre(2500); await photo(pg, 'autre-compte-lecture');
    if (tel) { await clic(pg, '[data-vfi-etat-ouvrir]'); await attendre(900); await clic(pg, '[data-eva-messages] .n-rangee-corps'); await attendre(900); } const b = await lire(pg);
    dit(b.editeur && !b.textes.some((x) => x.includes('alpha')), 'E5', 'serveur tenu : la forme des messages reste, sans le texte de l\'autre compte', { ed: b.editeur, lec: b.lecture, tx: b.textes });
    dit(['cours', 'attente', 'jour', 'repondu', 'echec'].every((k) => b.suivi[k] === '—') && b.bouton === 'passu' && b.permis === 'non', 'E5', 'pas encore lu : « — » partout, l\'interrupteur attend', { s: b.suivi, b: b.bouton });
    await fermerFeuilles(pg); const vu = await pg.evaluate(() => { window.__guet = false; return window.__vu; });
    dit(vu.images > 20 && !vu.att && !vu.noms.length && !vu.zero, 'E5', 'image par image : ni bloc d\'attente, ni personne du compte d\'avant, ni faux zéro', vu);
    await choisirCompte(pg, COMPTES[0][1]); await attendre(900); const r = await lire(pg);
    dit(r.suivi.echec === String(ech) && r.bouton === 'oui' && noms.slice(0, 2).every((n) => r.page.includes(n)), 'E5', 'revenu, serveur toujours tenu : son suivi et ses personnes, tout de suite', { s: r.suivi, b: r.bouton });
    if (tel) { await clic(pg, '[data-vfi-etat-ouvrir]'); await attendre(900); await clic(pg, '[data-eva-messages] .n-rangee-corps'); await attendre(900); } const r2 = await lire(pg);
    dit(r2.textes[0] === BROUILLON, 'E5', 'SON message en cours d\'écriture est toujours là', r2.textes); libere(); delete W.SCENE.tenir; await attendre(2500);
    dit((await lire(pg)).textes[0] === BROUILLON, 'E5', 'la relecture ne l\'écrase pas', ''); dit(!W.erreurs.length, 'E8', 'aucune erreur de page', W.erreurs.slice(0, 2)); await ctx.close();
  }
  { // ── sans extension
    W.poser({ auto: 'eteint', ordi: 'absent', offres: false }); W.postes = []; const ctx = await contexte(); const pg = await W.ouvrir(ctx); await pret(pg); await porteLue(pg); await attendre(1500); await clic(pg, '[data-eva-bouton]'); await attendre(700);
    if (tel) { await clic(pg, '[data-vfi-etat-ouvrir]'); await attendre(900); } const v = await lire(pg); await photo(pg, 'sans-extension');
    dit(v.permis === 'non' && v.porte.length > 5 && !W.postes.length, 'E3', 'sans extension : allumer est fermé, la raison est dite', { p: v.permis, r: v.porte, n: W.postes.length }); await ctx.close();
    W.poser({ auto: 'marche', ordi: 'absent', offres: false }); W.postes = []; const c2 = await contexte(); const p2 = await W.ouvrir(c2); await pret(p2); await porteLue(p2); await attendre(1200); await clic(p2, '[data-eva-bouton]'); await attendre(1800);
    dit(W.postes.length === 1 && W.postes[0].action === 'auto_stop' && (await lire(p2)).bouton === 'non', 'E2', 'sans extension : éteindre marche toujours', W.postes); await c2.close();
  }
}
(async () => {
  const W = await creer(); console.log(`app ${DEV || DIST0}`);
  try { for (const f of FORMES) await jouer(W, f).catch((e) => { dit(false, 'E0', 'le banc va au bout', String(e && e.stack || e)); }); } finally { await W.fermer(); }
  console.log(`\n${ok} verts, ${ko} rouges.`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
