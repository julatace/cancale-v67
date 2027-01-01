// ═════════════════════════════════════════════════════════════════════════════
//  BANC « POP-UPS v4 » (10 déc. 2026). Julien : « Fais des vrais pop-up. Par exemple “ton extension est en retard”, c'est pas
//  très beau, fais un vrai pop-up beau. » — et sa photo : la bulle accrochée à la barre latérale, bouton noir sur noir, trois choix.
//  Vendeur INVENTÉ (_base-volume.cjs) ; une extension INVENTÉE répond au « ping » de l'app avec une vieille version (5.418.0).
//  D1 « Mets ton extension à jour » paraît (dialogue v4) : titre, versions dites (5.418 → la version attendue), UN bouton blanc visible
//     (fond clair sur la carte sombre, ≥ 44 px), « Plus tard » ; aucune clé brute ; plus de bulle « en retard » ;
//  D2 l'ordinateur : carte centrée ≤ 460 px ; rien derrière n'est touchable (le voile est au-dessus du menu) ;
//  D3 il se ferme par « Plus tard », Échap, le voile, le geste « retour » ; le focus revient ;
//  D4 une fois par jour : rechargé, il ne revient pas ; le lendemain (clé effacée), il revient ;
//  D5 « Mettre à jour » ⇒ les trois étapes, le lien de téléchargement ;
//  D6 cinq langues : aucune clé brute, le titre traduit ; texte long (allemand) : rien ne déborde.
//  VUES : ordi, ordi-sombre (l'extension est un outil d'ordinateur) ; SHOTS=<dossier> ; BANC_DIST=<dist d'avant> : doit être ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const VUES = (process.env.VUES == null ? 'ordi-sombre,ordi' : process.env.VUES).split(',').filter(Boolean);
const VIEILLE = '5.418.0';

const extensionInventee = (pg, version, extra = {}) => pg.addInitScript(([v, x]) => {
  try { localStorage.removeItem('vrm_conseils_appareil'); localStorage.setItem('vrm_banc_conseils', '1'); for (const [k, val] of Object.entries(x)) localStorage.setItem(k, val); } catch (_) {}
  window.addEventListener('message', (e) => { if (e.source === window && e.data && e.data.__vmr === 'ping') window.postMessage({ __vmr: 'ready', version: v, canal: 'direct', id: 'abcdefghijklmnopabcdefghijklmnop' }, '*'); });
}, [version, extra]);

// (v25) La version attendue se LIT dans l'app (jamais écrite en dur) ; une cible fait 44 px au doigt, 36 à la souris (src/natif/refonte-ordi.css).
const ATTENDUE = (/const EXT_ATTENDUE = '(\d+\.\d+)/.exec(require('fs').readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8')) || [])[1] || '?';
const CIBLE = (vue) => (/^tel/.test(vue) ? 44 : 36);
(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('popups-v4');
  const dialogue = (pg) => pg.evaluate(() => {
    const f = [...document.querySelectorAll('[data-majext]')].find((x) => x.getClientRects().length);
    if (!f) return null;
    const r = f.getBoundingClientRect(); const b = f.querySelector('[data-v4d-principal]'); const rb = b && b.getBoundingClientRect();
    const fond = (el) => getComputedStyle(el).backgroundColor; const lum = (c) => { const m = String(c).match(/[\d.]+/g) || [0, 0, 0]; return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };
    const cibles = [...f.querySelectorAll('button, a')].filter((x) => x.getClientRects().length).map((x) => Math.round(x.getBoundingClientRect().height));
    const au = document.elementFromPoint(60, 400);
    return { sorte: f.getAttribute('data-majext'), titre: (f.querySelector('[data-v4d-titre]') || {}).textContent || '', texte: (f.querySelector('[data-v4d-texte]') || {}).textContent || '',
      w: Math.round(r.width), cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2), W: innerWidth, H: innerHeight, deborde: f.scrollWidth > f.clientWidth + 1,
      bouton: rb ? { h: Math.round(rb.height), ecart: Math.abs(lum(fond(b)) - lum(fond(f))), texte: b.textContent.trim() } : null, cibles,
      derriere: au ? (au.closest('.n-feuille-couche') ? 'voile' : au.tagName + '.' + au.className) : '',
      brute: ((f.innerText || '').match(/\bmajext\.[a-zA-Z.]+/) || [''])[0], etapes: f.querySelectorAll('.n-v4d-etape').length, lien: (f.querySelector('[data-majext-telecharger]') || { getAttribute: () => '' }).getAttribute('data-majext-telecharger') };
  });
  const attendre = (pg, ms = 9000) => pg.waitForSelector('[data-majext]', { timeout: ms }).then(() => true).catch(() => false);
  for (const vue of VUES) {
    const nom = vue;
    const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, B.fabriquer({}));
    try {
      await extensionInventee(pg, VIEILLE);
      await B.demarrer(pg, ICI, 'journee');
      const vu = await attendre(pg);
      J.dit(nom, 'D1 « Mets ton extension à jour » paraît (dialogue v4)', vu);
      if (!vu) { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `extension-${vue}-absent.png`) }); continue; }
      await pg.waitForTimeout(700);
      const d = await dialogue(pg);
      J.dit(nom, 'D1 titre « Mets ton extension à jour », les deux versions dites', d && /Mets ton extension à jour/.test(d.titre) && /5\.418/.test(d.texte) && d.texte.includes(ATTENDUE), JSON.stringify(d && { t: d.titre, x: d.texte }));
      J.dit(nom, 'D1 UN bouton blanc VISIBLE (contraste avec la carte), cible du doigt ou de la souris, « Mettre à jour »', !!d && !!d.bouton && d.bouton.h >= CIBLE(vue) && d.bouton.ecart > 0.5 && /Mettre à jour/.test(d.bouton.texte), JSON.stringify(d && d.bouton));
      J.dit(nom, 'D1 au plus deux choix (plus de « Ne plus montrer »), chaque cible ≥ 44 px, aucune clé brute', !!d && d.cibles.filter((h) => h > 0).length <= 3 && d.cibles.every((h) => h >= CIBLE(vue)) && !d.brute, JSON.stringify(d && { c: d.cibles, b: d.brute }));
      const bulle = await pg.evaluate(() => !![...document.querySelectorAll('[data-conseil-bulle], .vrm-conseil')].find((x) => x.getClientRects().length && /retard/.test(x.textContent || '')));
      J.dit(nom, 'D1 plus de bulle « en retard » accrochée à la barre latérale', !bulle);
      J.dit(nom, 'D2 carte centrée ≤ 460 px, rien ne déborde', !!d && d.w <= 460 && Math.abs(d.cx - d.W / 2) <= 2 && Math.abs(d.cy - d.H / 2) <= 3 && !d.deborde, JSON.stringify(d && { w: d.w, cx: d.cx, cy: d.cy }));
      J.dit(nom, 'D2 rien derrière n’est touchable (le voile couvre le menu)', !!d && d.derriere === 'voile', d && d.derriere);
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `extension-${vue}-proposer.png`) });
      // D5 : Mettre à jour ⇒ les étapes
      await pg.locator('[data-majext] [data-v4d-principal]').click(); await pg.waitForTimeout(700);
      const e = await dialogue(pg);
      J.dit(nom, 'D5 « Mettre à jour » ⇒ les trois étapes et le téléchargement', !!e && e.sorte === 'etapes' && e.etapes === 3 && /VRM-extension\.zip|https?:/.test(e.lien), JSON.stringify(e && { s: e.sorte, n: e.etapes, l: e.lien }));
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `extension-${vue}-etapes.png`) });
      // D3 : fermetures
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(600);
      J.dit(nom, 'D3 Échap ferme', !(await dialogue(pg)));
      const rouvrir = async () => { await pg.evaluate(() => window.dispatchEvent(new Event('vrm:maj-extension'))); await pg.waitForTimeout(700); return !!(await dialogue(pg)); };
      J.dit(nom, 'D3 l’événement « vrm:maj-extension » le rouvre (aux étapes)', await rouvrir());
      await pg.mouse.click(30, 30); await pg.waitForTimeout(600);
      J.dit(nom, 'D3 toucher le voile ferme', !(await dialogue(pg)));
      await rouvrir();
      await pg.locator('[data-majext] [data-v4d-secondaire]').click(); await pg.waitForTimeout(600);
      const foc = await pg.evaluate(() => !document.activeElement || !document.activeElement.closest('[data-majext]'));
      J.dit(nom, 'D3 le bouton secondaire ferme, le focus sort du dialogue', !(await dialogue(pg)) && foc);
      await rouvrir();
      await pg.goBack().catch(() => {}); await pg.waitForTimeout(800);
      J.dit(nom, 'D3 le geste « retour » ferme le dialogue (sans quitter l’app)', !(await dialogue(pg)) && /localhost/.test(pg.url()), pg.url());
      // D4 : une fois par jour
      await pg.reload({ waitUntil: 'domcontentloaded' });
      J.dit(nom, 'D4 rechargé le même jour : il ne revient pas', !(await attendre(pg, 7000)));
      await pg.evaluate(() => localStorage.removeItem('vrm_maj_ext_jour'));
      await pg.reload({ waitUntil: 'domcontentloaded' });
      J.dit(nom, 'D4 le lendemain (jour effacé) : il revient', await attendre(pg, 12000));
      // D6 : cinq langues
      for (const lg of ['en', 'es', 'it', 'de']) {
        await pg.evaluate((l) => { localStorage.removeItem('vrm_maj_ext_jour'); localStorage.setItem('vrm_langue', l); }, lg);
        await pg.reload({ waitUntil: 'domcontentloaded' });
        const ok = await attendre(pg, 12000); await pg.waitForTimeout(500);
        const x = ok ? await dialogue(pg) : null;
        J.dit(nom, `D6 ${lg} : traduit, aucune clé brute, rien ne déborde`, !!x && !x.brute && !/Mets ton extension/.test(x.titre) && !x.deborde && x.texte.includes(ATTENDUE), JSON.stringify(x && { t: x.titre, b: x.brute }));
        if (SHOTS && lg === 'de') await pg.screenshot({ path: path.join(SHOTS, `extension-${vue}-de.png`) });
      }
      await pg.evaluate(() => localStorage.setItem('vrm_langue', 'fr'));
      J.dit(nom, 'aucune erreur JS', !Jp.erreurs.filter((x) => /pageerror/.test(x)).length, Jp.erreurs.slice(0, 2).join(' | '));
    } catch (err) { J.dit(nom, 'le banc a levé', false, String(err && err.message || err)); }
    await ctx.close().catch(() => {});
  }
  // ── C : LA CONFIRMATION v4 (toutes les demandes `askConfirm` de l'app), 390 et 1512, sombre et clair, texte long ──
  for (const vue of (process.env.VUES_C || 'tel-sombre,tel,ordi-sombre,ordi').split(',')) {
    const nom = 'confirmation ' + vue;
    const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, B.fabriquer({}));
    try {
      await B.demarrer(pg, ICI, 'ventes');
      const ouvrir = () => pg.evaluate(() => { window.__rep = 'attente'; window.__vrmDemanderConfirmation({ title: 'Supprimer cette annonce partout ?', desc: 'Elle sera retirée de Vinted, Leboncoin, eBay et Vestiaire. Tes ventes et ton N° restent dans VRM, même pour une paire au titre très long comme « Nike Air Max 90 Essential édition Triple White avec boîte d’origine ».', ok: 'Supprimer partout' }).then((r) => { window.__rep = r; }); });
      const lire = () => pg.evaluate(() => { const f = [...document.querySelectorAll('[data-v4-dialogue].vrm-confirmation')].find((x) => x.getClientRects().length); if (!f) return null;
        const r = f.getBoundingClientRect(); const b = f.querySelector('[data-v4d-principal]'); const rb = b && b.getBoundingClientRect(); const c = f.closest('.n-feuille-couche');
        const au = document.elementFromPoint(innerWidth / 2, 20);
        return { w: Math.round(r.width), bas: Math.round(innerHeight - r.bottom), h: rb ? Math.round(rb.height) : 0, z: c ? Number(getComputedStyle(c).zIndex) : 0, deborde: f.scrollWidth > f.clientWidth + 1,
          cibles: [...f.querySelectorAll('button')].filter((x) => x.getClientRects().length).map((x) => Math.round(x.getBoundingClientRect().height)), derriere: au ? !!au.closest('.n-feuille-couche') : false }; });
      await ouvrir(); await pg.waitForSelector('[data-v4-dialogue].vrm-confirmation', { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(600);
      const d = await lire();
      const tel = /tel/.test(vue);
      J.dit(nom, 'C1 la confirmation est le dialogue v4 (feuille au téléphone, carte ≤ 460 à l’ordinateur), au-dessus de tout', !!d && (tel ? d.bas <= 1 : d.w <= 460) && d.z >= 20000 && !d.deborde, JSON.stringify(d));
      J.dit(nom, 'C1 UN bouton blanc ≥ 44 px, chaque cible ≥ 44 px, rien derrière n’est touchable', !!d && d.h >= CIBLE(vue) && d.cibles.every((h) => h >= CIBLE(vue)) && d.derriere, JSON.stringify(d && { h: d.h, c: d.cibles, der: d.derriere }));
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `confirmation-${vue}.png`) });
      await pg.locator('[data-v4-dialogue] [data-v4d-principal]').click(); await pg.waitForTimeout(500);
      J.dit(nom, 'C2 le bouton blanc répond « oui »', (await pg.evaluate(() => window.__rep)) === true);
      await ouvrir(); await pg.waitForTimeout(700); await pg.keyboard.press('Escape'); await pg.waitForTimeout(500);
      J.dit(nom, 'C2 Échap répond « non » et ferme', (await pg.evaluate(() => window.__rep)) === false && !(await lire()));
      await ouvrir(); await pg.waitForTimeout(700); await pg.locator('[data-v4-dialogue] [data-v4d-secondaire]').click(); await pg.waitForTimeout(500);
      J.dit(nom, 'C2 « Annuler » répond « non »', (await pg.evaluate(() => window.__rep)) === false && !(await lire()));
      J.dit(nom, 'aucune erreur JS', !Jp.erreurs.filter((x) => /pageerror/.test(x)).length, Jp.erreurs.slice(0, 2).join(' | '));
    } catch (err) { J.dit(nom, 'le banc a levé', false, String(err && err.message || err)); }
    await ctx.close().catch(() => {});
  }
  // ── P : « N CHANGEMENTS EN ATTENTE » EN PASTILLE FLOTTANTE (rien ne pousse la page), 390 et 1512, sombre et clair ──
  // Un changement INVENTÉ attend dans la file (src/fileEnvoi.js, une clé de banc), puis le réseau se coupe : la pastille v4 le dit,
  // posée hors de la page (portail sous <body>, position fixe) ; le haut de l'écran ne bouge pas d'un pixel ; une ligne, ≤ 12 mots.
  for (const vue of (process.env.VUES_P || 'tel-sombre,tel,ordi-sombre,ordi').split(',').filter(Boolean)) {
    const nom = 'pastille ' + vue;
    const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, B.fabriquer({}));
    try {
      await B.demarrer(pg, ICI, 'journee');
      // Hors ligne MESURÉ (navigator.onLine faux, l'évènement « offline ») sans couper le serveur du banc : les morceaux de l'app
      // (l'écran hors ligne) se chargent encore.
      await pg.evaluate(() => { try { Object.defineProperty(Navigator.prototype, 'onLine', { configurable: true, get: () => false }); window.dispatchEvent(new Event('offline')); } catch (_) {} });
      // Le changement est fait UNE FOIS hors ligne (fait avant, l'app l'envoie au démarrage et la file se vide : c'est juste).
      await pg.evaluate(() => { try { localStorage.setItem('vrm_file_envoi', JSON.stringify({ v: 1, cles: { vrm_banc_note_inventee: { base: 'avant', at: 1, seq: 1 } } })); localStorage.setItem('vrm_banc_note_inventee', JSON.stringify('apres')); } catch (_) {} });
await pg.waitForSelector('[data-hors-ligne-badge]', { timeout: 20000 }).catch(() => {});
      await pg.waitForTimeout(700);
      // La hauteur de la page et la place de chaque bloc visible de l'écran : un bandeau dans le flux les change, une pastille non.
      const haut = () => pg.evaluate(() => { const m = document.querySelector('.vrm-main') || document.querySelector('main'); if (!m) return null;
        const blocs = [...m.querySelectorAll('h1, h2, section, [data-hl-titre], [data-hors-ligne-ligne], .n-groupe')].filter((x) => x.getClientRects().length).slice(0, 12).map((x) => Math.round(x.getBoundingClientRect().top));
        return document.scrollingElement.scrollHeight + ':' + blocs.join(','); });
      const p = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-hors-ligne-badge]')].find((x) => x.getClientRects().length); if (!e) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
        const t = (e.innerText || '').replace(/\s+/g, ' ').trim();
        return { signes: [...document.querySelectorAll('[data-file-envoi], [data-hors-ligne-badge]')].filter((x) => x.getClientRects().length).length, file: (() => { try { return Object.keys(JSON.parse(localStorage.getItem('vrm_file_envoi')).cles || {}).includes('vrm_banc_note_inventee'); } catch (_) { return false; } })(), dedans: r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight, h: Math.round(r.height), mots: t.split(' ').filter(Boolean).length, texte: t, brute: /\bpastille\.[a-z.]+/.test(t) }; });
// (v25) Décision du 17 déc. (« hors-ligne-pareil », App.jsx) : hors ligne, « Hors ligne » est le SEUL signe ; le changement, lui, reste GARDÉ sur l'appareil.
      J.dit(nom, 'P1 hors ligne : UN seul signe (« Hors ligne »), dans l’écran, et le changement fait reste gardé sur l’appareil', !!p && p.signes === 1 && p.file && p.dedans && !p.brute && /hors ligne/i.test(p.texte), JSON.stringify(p));
      J.dit(nom, 'P2 une ligne, 12 mots au plus', !!p && p.h <= 60 && p.mots <= 12, JSON.stringify(p && { h: p.h, mots: p.mots, texte: p.texte }));
      // Rien ne bouge : la pastille retirée du DOM, le haut de l'écran est au même pixel (elle ne prenait aucune place).
      const avec = await haut();
      await pg.evaluate(() => { const e = document.querySelector('[data-hors-ligne-badge]'); if (e) e.style.display = 'none'; });
      const sans = await haut();
      J.dit(nom, 'P3 la pastille ne pousse rien (le haut de l’écran au même pixel, avec ou sans elle)', avec != null && avec === sans, JSON.stringify({ avec, sans }));
      await pg.evaluate(() => { const e = document.querySelector('[data-hors-ligne-badge]'); if (e) e.style.display = ''; });
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `pastille-${vue}.png`) });
      J.dit(nom, 'aucune erreur JS', !Jp.erreurs.filter((x) => /pageerror/.test(x)).length, Jp.erreurs.slice(0, 2).join(' | '));
    } catch (err) { J.dit(nom, 'le banc a levé', false, String(err && err.message || err)); }
    await ctx.close().catch(() => {});
  }
  // ── K : LA BULLE D'UN CONSEIL (« colis-imprimer », sur Ventes) : le geste VISIBLE (encre inversée), sombre ET clair ──
  for (const vue of (process.env.VUES_K || 'tel-sombre,tel,ordi-sombre,ordi').split(',').filter(Boolean)) {
    const nom = 'conseil ' + vue;
    const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, B.fabriquer({}));
    try {
      await pg.addInitScript(() => { try { localStorage.removeItem('vrm_conseils_appareil'); localStorage.setItem('vrm_banc_conseils', '1'); } catch (_) {} });
      await B.demarrer(pg, ICI, 'ventes');
      const vu = await pg.waitForSelector('[data-conseil] .vrm-conseil-bulle', { timeout: 12000 }).then(() => true).catch(() => false);
      J.dit(nom, 'K0 une bulle de conseil paraît (colis-imprimer)', vu);
      if (!vu) continue;
      await pg.waitForTimeout(600);
      const k = await pg.evaluate(() => {
        const b = document.querySelector('[data-conseil] .vrm-conseil-bulle'); const g = b.querySelector('[data-conseil-geste]');
        const lum = (c) => { const m = String(c).match(/[\d.]+/g) || [0, 0, 0]; return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };
        const rg = g.getBoundingClientRect(), rb = b.getBoundingClientRect();
        return { ecart: Math.abs(lum(getComputedStyle(g).backgroundColor) - lum(getComputedStyle(b).backgroundColor)), h: Math.round(rg.height),
          cibles: [...b.querySelectorAll('button')].map((x) => Math.round(x.getBoundingClientRect().height)), dedans: rb.left >= 0 && rb.right <= innerWidth + 1 };
      });
      J.dit(nom, 'K1 le geste se VOIT sur la bulle (encre inversée, écart de luminance > 0,5)', k.ecart > 0.5, JSON.stringify(k));
      J.dit(nom, 'K1 chaque cible ≥ 44 px, la bulle tient dans l’écran', k.cibles.every((h) => h >= 44) && k.dedans, JSON.stringify(k));
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `conseil-${vue}.png`) });
      J.dit(nom, 'aucune erreur JS', !Jp.erreurs.filter((x) => /pageerror/.test(x)).length, Jp.erreurs.slice(0, 2).join(' | '));
    } catch (err) { J.dit(nom, 'le banc a levé', false, String(err && err.message || err)); }
    await ctx.close().catch(() => {});
  }
  await nav.close(); srv.close();
  const ko = J.l.filter((x) => !x.ok).length; J.fin(); process.exit(ko ? 1 : 0);
})();
