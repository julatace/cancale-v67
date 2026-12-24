// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LES POP-UP COMME UNE NOTIFICATION D'IPHONE » (12 déc., notifs-iphone)
//  Julien : « Le robot, ce n'est pas du tout ce que je veux. Les pop-up ne sont pas comme ça d'habitude. C'est un peu
//  comme quand je reçois un message. » Vrai build (dist/), données INVENTÉES (_base-volume.cjs), écritures interceptées ;
//  390 tactile et 1512, clair et sombre. Ce que le robot avait à dire (le geste qui presse) arrive comme une notification :
//   ⚠️ 13 déc. (Julien, l'île revient : « c'est des pop-up comme ça. Parfait […] dans la couleur de VRM en fonction du thème ») :
//   N1 · une île en haut : un rond à gauche (pas de robot, plus d'en-tête « VRM maintenant »), un titre en gras, UNE ligne ;
//   N2 · une capsule OPAQUE aux couleurs du thème (carte, encre), rayon = demi-hauteur, en haut au centre, à la taille du contenu ;
//   N3 · aucune tête de robot dans l'app (Ventes, avant et après la notification ; Ma journée hors de SA zone, 22 déc. robot-ia) ;
//   N4 · aucune place réservée : rien du robot ne prend de hauteur dans l'écran, aucune bande en tête ;
//   N5 · elle part seule (quelques secondes) ;
//   N6 · glisser vers le haut la renvoie ;
//   N7 · la toucher ouvre l'écran du geste ;
//   N8 · dite une fois : rouverte avec la même mémoire, même fait ⇒ elle ne revient pas ;
//   N9 · mouvement réduit ⇒ posée sans glisser (aucune translation).
//  Revue du 12 déc. (rouges sur da5cb38) :
//   N10 · rien de dessous ne se lit : fond opaque (13 déc. ; avant : 90 % + flou 30 px) ; au milieu de la carte, l'élément touché
//         est la carte elle-même ;
//   N11 · un groupe replié NOMME ses articles (sa ligne ≠ la ligne du 1er) ; déplié, chaque article tient sur UNE ligne ;
//   N12 · à l'ordinateur, la carte ne couvre pas la cloche.
//  Sur le code d'avant (§6.1) : N1, N2, N3, N4 rouges (la ligne du robot, sa tête, sa place réservée).
//  Captures : SORTIE (défaut <tmp>/vrm-bancs/notifs-iphone).   Un banc ne meurt pas : il rapporte.
// ═════════════════════════════════════════════════════════════════════════════
process.env.BANC_CONSEILS = '1';   // (12 déc.) ce banc juge les conseils : _porte-banc.cjs ne les tait pas
const B = require('./_bt-commun.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'notifs-iphone');
fs.mkdirSync(SORTIE, { recursive: true });
const J = B.journal('notifs-iphone');
const VUES = (process.env.VUES || 'tel-sombre,ordi-sombre,tel,ordi').split(',');

const EXT_ICI = () => {
  const dire = () => { try { window.postMessage({ __vmr: 'ready', version: '9.999.0' }, '*'); } catch (_) {} };
  dire(); setInterval(dire, 1500);
};
// La mémoire du robot : SA ligne `vrm_robot_conseils`, servie comme PostgREST (comparer-et-échanger sur data.rev).
async function memoireServie(pg, etat) {
  await pg.route(/\/rest\/v1\/app_data(\?|$).*/, async (route) => {
    const rq = route.request(); const u = decodeURIComponent(rq.url());
    const ici = /id=eq\.vrm_robot_conseils(&|$)/.test(u) || (rq.method() === 'POST' && /vrm_robot_conseils/.test(rq.postData() || ''));
    if (!ici) return route.fallback();
    const h = { 'access-control-allow-origin': '*' };
    if (rq.method() === 'GET') return route.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify(etat.ligne ? [{ id: 'vrm_robot_conseils', data: etat.ligne }] : []) });
    let corps = null; try { corps = JSON.parse(rq.postData() || 'null'); } catch (_) {}
    if (rq.method() === 'POST') { if (etat.ligne) return route.fulfill({ status: 409, headers: h, body: '{}' }); etat.ligne = corps && corps[0] && corps[0].data; return route.fulfill({ status: 201, headers: h, body: '' }); }
    const m = /data->>rev=(eq\.([^&]*)|is\.null)/.exec(u); const revAttendue = m && m[2] != null ? m[2] : null;
    const revIci = etat.ligne && etat.ligne.rev != null ? String(etat.ligne.rev) : null;
    if (!etat.ligne || revAttendue !== revIci) return route.fulfill({ status: 200, contentType: 'application/json', headers: h, body: '[]' });
    etat.ligne = corps && corps.data;
    return route.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify([{ id: 'vrm_robot_conseils' }]) });
  });
}

// Ce que l'écran montre du robot (sa tête, sa ligne, sa place) et la notification en haut.
const LIRE = () => {
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  // (23 déc.) Julien, 22 déc. : « le robot maintenant devient l'IA, l'IA du site » — SA zone, tout en bas de Ma journée
  // (src/robot/assistant/ZoneRobot.jsx, `data-robot-ia-zone`), porte sa tête : elle y est permise, et nulle part ailleurs.
  const toutes = [...document.querySelectorAll('.vrm-robot, [data-robot-attitude], .vrm-robot__tete')].filter(vis);
  const dansZone = (e) => !!e.closest('[data-robot-ia-zone], [data-mentor="robot-ia"], [data-mentor="robot-ia-lundi"]');
  const tetes = toutes.filter((e) => !dansZone(e)).length;
  const tetesZone = toutes.filter(dansZone).length;
  const places = [...document.querySelectorAll('[data-robot-ligne], .vrm-rc-ici, .vrm-rc-ligne')].map((e) => Math.round(e.getBoundingClientRect().height));
  const n = [...document.querySelectorAll('.n-ile')].find(vis) || null;
  let carte = null;
  if (n) {
    const r = n.getBoundingClientRect(); const s = getComputedStyle(n);
    const icone = n.querySelector('[data-n-ile-app] img, img[data-n-ile-app]');
    const tete = n.querySelector('[data-n-ile-tete]'); const titre = n.querySelector('[data-n-ile-titre]'); const corps = n.querySelector('[data-n-ile-corps]');
    const fond = /rgba?\(\s*\d+[,\s]+\d+[,\s]+\d+(?:\s*[,/]\s*([\d.]+%?))?/.exec(s.backgroundColor);
    const alpha = fond && fond[1] != null ? (/%$/.test(fond[1]) ? parseFloat(fond[1]) / 100 : parseFloat(fond[1])) : 1;
    carte = { cle: n.getAttribute('data-n-ile-cle') || '', conseil: n.getAttribute('data-robot-conseil') || '', phase: n.getAttribute('data-n-ile-phase') || '',
      haut: Math.round(r.top), g: Math.round(r.left), d: Math.round(r.right), l: Math.round(r.width), h: Math.round(r.height),
      rayon: parseFloat(s.borderTopLeftRadius) || 0, alpha, flou: (s.backdropFilter || s.webkitBackdropFilter || 'none'), transform: s.transform,
      icone: !!(icone && /vrm-icon/.test(icone.getAttribute('src') || '')), rond: (n.querySelector('[data-n-ile-rond]') || { getAttribute: () => '' }).getAttribute('data-n-ile-rond') || '',
      fondRgb: s.backgroundColor, texte: n.querySelector('.n-ile-t1') ? getComputedStyle(n.querySelector('.n-ile-t1')).color : '', fortPoids: n.querySelector('.n-ile-t1') ? Number(getComputedStyle(n.querySelector('.n-ile-t1')).fontWeight) : 0, theme: (() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:-9px;width:1px;height:1px;background:var(--n-carte);color:var(--n-encre)'; document.body.appendChild(d); const c = getComputedStyle(d); const t = { carte: c.backgroundColor, encre: c.color }; d.remove(); return t; })(), tete: tete ? tete.innerText.replace(/\s+/g, ' ').trim() : '',
      titre: titre ? titre.innerText.trim() : '', titrePoids: titre ? Number(getComputedStyle(titre).fontWeight) : 0, corps: corps ? corps.innerText.trim() : '',
      flouPx: (() => { const m = /blur\(([\d.]+)px\)/.exec(s.backdropFilter || s.webkitBackdropFilter || ''); return m ? parseFloat(m[1]) : 0; })(),
      centreDedans: (() => { const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(e && n.contains(e)); })(),
      cloche: (() => { const c = [...document.querySelectorAll('[data-tete-cloche], [data-centre-cloche], [data-centre-notifs-cloche]')].find(vis); if (!c) return null;
        const q = c.getBoundingClientRect(); return { g: q.left, d: q.right, h: q.top, b: q.bottom, couvre: q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top }; })(),
      cibles: [...n.querySelectorAll('button')].filter(vis).map((b) => { const q = b.getBoundingClientRect(); return Math.round(Math.min(q.width, q.height)); }) };
  }
  return { tetes, tetesZone, places, carte, ecran: (document.querySelector('#vrm-contenu') || {}).dataset ? document.querySelector('#vrm-contenu').dataset.ecran || '' : '' };
};
const attendreCarte = (pg, ms = 20000) => pg.waitForFunction(() => [...document.querySelectorAll('.n-ile[data-robot-conseil], .n-ile[data-robot-conseils]')].some((e) => e.getAttribute('data-n-ile-phase') === 'ouvert'), null, { timeout: ms }).then(() => true).catch(() => false);
const capture = async (pg, nom) => { const f = path.join(SORTIE, nom + '.png'); await pg.screenshot({ path: f }); return f; };
const resume = (c) => c ? `« ${c.tete} » · « ${c.titre} » · « ${c.corps.slice(0, 80)} » · ${c.l}×${c.h} r${c.rayon} α${c.alpha} ${c.flou}` : 'aucune carte';

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of VUES) try {
      const tel = /^tel/.test(vue), W = B.VUES[vue].W;
      const base = B.fabriquer({ comptes: 3 });
      const mem = { ligne: null };
      // ── N1–N5 · la carte, sur Ventes ─────────────────────────────────────────────────────────────
      { const { pg, ctx } = await B.ouvrir(nav, vue, base); await memoireServie(pg, mem); await pg.addInitScript(EXT_ICI);
        await B.demarrer(pg, ICI, 'ventes');
        const vue1 = await attendreCarte(pg, 20000);
        // (20 déc.) La carte se mesure POSÉE : son arrivée s'anime (taille, rayon), et sous une CI chargée 700 ms fixes la prenaient en
        // vol (« r 28 · h 76 », centre décalé). On attend un ÉTAT : deux relevés de suite identiques (géométrie et rayon), 10 s au plus.
        const geo = (x) => (x && x.carte ? [x.carte.g, x.carte.d, x.carte.h, x.carte.haut, x.carte.rayon].map((v) => Math.round(Number(v) * 2)).join(',') : '');
        // Et d'abord plus aucune animation en cours sur l'île (son entrée finie : sous la CI, deux relevés identiques arrivaient
        // encore pendant une entrée ralentie — « 826 → 926 », 100 px de large).
        await pg.waitForFunction(() => { const n = document.querySelector('.n-ile'); return !!n && [n, ...n.querySelectorAll('*')].every((e) => e.getAnimations().every((a) => a.playState !== 'running' || (a.effect && a.effect.getComputedTiming().iterations === Infinity))); }, null, { timeout: 10000, polling: 100 }).catch(() => {});
        let r = await pg.evaluate(LIRE);
        for (let t = 0; t < 40; t++) { await pg.waitForTimeout(250); const r2 = await pg.evaluate(LIRE); const pose = geo(r2) && geo(r2) === geo(r); r = r2; if (pose) break; }
        await capture(pg, `${vue}-ventes-notification`);
        const c = r.carte;
        J.dit(vue, 'N1 · une notification arrive en haut (le conseil qui presse)', vue1 && !!c && c.haut >= 0 && c.haut < (tel ? 80 : 170), resume(c));
        // (13 déc., Julien : « c'est des pop-up comme ça. Parfait […] dans la couleur de VRM en fonction du thème ») L'ÎLE revient : un rond à
        // gauche (icône, photo ou initiale), plus d'en-tête « VRM · maintenant » ni d'icône d'app ; capsule OPAQUE aux couleurs du thème.
        J.dit(vue, 'N1 · (13 déc.) un rond à gauche, sans en-tête « VRM maintenant »', !!c && !!c.rond && !c.tete && !c.icone, c && `rond ${c.rond} · tête « ${c.tete} » · icône d’app ${c.icone}`);
        // (13 déc.) l'île : la petite ligne en gris au-dessus, la ligne FORTE (.n-ile-t1) en gras dessous.
        J.dit(vue, 'N1 · une petite ligne et une ligne en gras', !!c && c.titre.length > 0 && c.fortPoids >= 600 && c.corps.length > 0, c && `« ${c.titre} » · « ${c.corps} » (${c.fortPoids})`);
        J.dit(vue, 'N2 · (13 déc.) une capsule opaque, sans flou, aux couleurs du thème (carte et encre)', !!c && c.alpha === 1 && !/blur/.test(c.flou) && c.fondRgb === c.theme.carte && c.texte === c.theme.encre, c && `α ${c.alpha} · ${c.flou} · ${c.fondRgb}/${c.texte} attendu ${c.theme.carte}/${c.theme.encre}`);
        J.dit(vue, 'N2 · (13 déc.) bords en capsule (rayon = demi-hauteur jusqu’à 80 px, sinon 30)', !!c && (c.h <= 80 ? Math.abs(c.rayon - c.h / 2) <= 1.5 : Math.abs(c.rayon - 30) <= 1.5), c && `r ${c.rayon} · h ${c.h}`);
        const centre = tel ? W / 2 : W / 2 + 120;
        J.dit(vue, `N2 · (13 déc.) en haut au centre ${tel ? 'de l’écran' : 'du contenu'}, à la taille de son contenu`, !!c && Math.abs((c.g + c.d) / 2 - centre) <= 4 && c.l >= 150 && c.l <= Math.min(380, W - 24) + 1, c && `${c.g} → ${c.d} (centre ${centre})`);
        J.dit(vue, 'N1 · cibles ≥ 44 px', !!c && c.cibles.every((x) => x >= 44), c && c.cibles.join(','));
        J.dit(vue, 'N10 · rien de dessous ne se lit (fond opaque, l’île au-dessus de tout)', !!c && c.alpha === 1 && c.centreDedans, c && `α ${c.alpha} · centre ${c.centreDedans}`);
        if (!tel) J.dit(vue, 'N12 · à l’ordinateur, la carte ne couvre pas la cloche', !!c && !!c.cloche && !c.cloche.couvre, c && (c.cloche ? `cloche ${Math.round(c.cloche.g)}→${Math.round(c.cloche.d)} × ${Math.round(c.cloche.h)}→${Math.round(c.cloche.b)} · carte ${c.g}→${c.d} × ${c.haut}→${c.haut + c.h}` : 'aucune cloche vue'));
        J.dit(vue, 'N3 · aucune tête de robot (Ventes, notification ouverte)', r.tetes === 0, `${r.tetes} tête(s)`);
        J.dit(vue, 'N4 · aucune place réservée par le robot dans l’écran', r.places.every((h) => h === 0), r.places.join(',') || 'aucune');
        const parti = await pg.waitForFunction(() => ![...document.querySelectorAll('.n-ile[data-robot-conseil], .n-ile[data-robot-conseils]')].length, null, { timeout: 14000 }).then(() => true).catch(() => false);
        J.dit(vue, 'N5 · elle part seule en quelques secondes', vue1 && parti);
        await B.aller(pg, 'journee', 3000);
        const rj = await pg.evaluate(LIRE);
        J.dit(vue, 'N3 · aucune tête de robot hors de SA zone (Ma journée ; la zone du robot-IA du 22 déc. la porte)', rj.tetes === 0, `${rj.tetes} tête(s) hors zone · ${rj.tetesZone} dans la zone`);
        J.dit(vue, 'N4 · Ma journée : aucune place réservée par le robot', rj.places.every((h) => h === 0), rj.places.join(',') || 'aucune');
        await capture(pg, `${vue}-journee-apres`);
        await ctx.close(); }
      // ── N8 · dite une fois (même mémoire, même fait) ──────────────────────────────────────────────
      { const { pg, ctx } = await B.ouvrir(nav, vue, base); await memoireServie(pg, mem); await pg.addInitScript(EXT_ICI);
        await B.demarrer(pg, ICI, 'ventes');
        const revenue = await attendreCarte(pg, 9000);
        J.dit(vue, 'N8 · rouverte, même fait ⇒ la notification ne revient pas', !revenue && !!mem.ligne, mem.ligne ? Object.keys(mem.ligne.ecartes || {}).join(',') : 'aucune mémoire écrite');
        await ctx.close(); }
      // ── N6 · glisser vers le haut ──────────────────────────────────────────────────────────────────
      { const { pg, ctx } = await B.ouvrir(nav, vue, base); await memoireServie(pg, { ligne: null }); await pg.addInitScript(EXT_ICI);
        await B.demarrer(pg, ICI, 'ventes');
        if (await attendreCarte(pg, 20000)) {
          await pg.waitForTimeout(900);   // posée (la descente finie)
          const b = await pg.evaluate(() => { const r = document.querySelector('.n-ile[data-n-ile-phase="ouvert"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
          await pg.evaluate(({ x, y }) => {
            const el = document.elementFromPoint(x, y) || document.querySelector('.n-ile .n-ile-toucher'); const ev = (t, yy) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: yy, button: 0 }));
            ev('pointerdown', y); ev('pointermove', y - 12); ev('pointermove', y - 40); ev('pointermove', y - 70); ev('pointerup', y - 70);
          }, b);
          const parti = await pg.waitForFunction(() => !document.querySelector('.n-ile[data-robot-conseil], .n-ile[data-robot-conseils]'), null, { timeout: 2000 }).then(() => true).catch(() => false);
          J.dit(vue, 'N6 · glisser vers le haut la renvoie (moins de 2 s)', parti);
        } else J.dit(vue, 'N6 · une notification à glisser', false, 'aucune');
        await ctx.close(); }
      // ── N7 · la toucher ouvre l'écran du geste (depuis Ma journée) ─────────────────────────────────
      { const { pg, ctx } = await B.ouvrir(nav, vue, base); await memoireServie(pg, { ligne: null }); await pg.addInitScript(EXT_ICI);
        await B.demarrer(pg, ICI, 'journee');
        if (await attendreCarte(pg, 20000)) {
          await pg.waitForTimeout(500);
          const avant = await B.ecranMonte(pg);
          const groupe = await pg.evaluate(() => !!document.querySelector('.n-ile[data-robot-conseils]'));
          if (vue === 'tel-sombre' || vue === 'ordi-sombre') await capture(pg, `${vue}-journee-notification`);
          await pg.locator('.n-ile[data-n-ile-phase="ouvert"] .n-ile-toucher').first().click();
          const replie = groupe ? await pg.evaluate(() => { const e = document.querySelector('.n-ile[data-robot-conseils] [data-n-ile-corps]'); return e ? e.innerText.trim() : ''; }) : '';
          if (groupe) { await pg.waitForTimeout(600); if (vue === 'tel-sombre' || vue === 'ordi-sombre') await capture(pg, `${vue}-journee-groupe-deplie`);
            const lignes = await pg.evaluate(() => [...document.querySelectorAll('.n-ile .n-ile-ligne')].map((l) => {
              const t = l.querySelector('[data-n-ile-titre]'), c = l.querySelector('[data-n-ile-corps]');
              const haut = (e) => e ? Math.round(e.getBoundingClientRect().height) : 0, ligneH = (e) => e ? parseFloat(getComputedStyle(e).lineHeight) || 20 : 20;
              return { corps: c ? c.innerText.trim() : '', titre: t ? t.innerText.trim() : '', une: (!t || haut(t) <= ligneH(t) * 1.3) && (!c || haut(c) <= ligneH(c) * 1.3), h: `${haut(t)}/${haut(c)}` }; }));
            J.dit(vue, 'N11 · le groupe replié nomme ses articles (pas la ligne du 1er redite)', !!replie && lignes.length >= 2 && replie !== lignes[0].corps && lignes.every((l) => replie.includes(l.titre)), `« ${replie} » · 1er « ${(lignes[0] || {}).corps || ''} »`);
            J.dit(vue, 'N11 · déplié, chaque article tient sur une ligne', lignes.length >= 2 && lignes.every((l) => l.une), lignes.map((l) => l.h).join(' '));
            await pg.locator('.n-ile .n-ile-ligne-toucher').first().click(); }
          else J.dit(vue, 'N11 · Ma journée montre un groupe (deux conseils)', false, 'une seule notification');
          await pg.waitForTimeout(2500);
          const apres = await B.ecranMonte(pg);
          J.dit(vue, 'N7 · la toucher ouvre l’écran du geste', !!apres && apres !== avant, `${avant} ⇒ ${apres}${groupe ? ' (groupe déplié puis ligne)' : ''}`);
        } else J.dit(vue, 'N7 · une notification à toucher', false, 'aucune');
        await ctx.close(); }
      // ── N9 · mouvement réduit ───────────────────────────────────────────────────────────────────────
      if (vue === 'tel-sombre') { const { pg, ctx } = await B.ouvrir(nav, vue, base); await pg.emulateMedia({ reducedMotion: 'reduce' }); await memoireServie(pg, { ligne: null }); await pg.addInitScript(EXT_ICI);
        await B.demarrer(pg, ICI, 'ventes');
        if (await attendreCarte(pg, 20000)) {
          const t = await pg.evaluate(() => [0, 1, 2].map(() => getComputedStyle(document.querySelector('.n-ile')).transform));
          J.dit(vue, 'N9 · mouvement réduit ⇒ aucune translation', t.every((x) => x === 'none' || /^matrix\(1, 0, 0, 1, 0, 0\)$/.test(x)), t.join(' | '));
        } else J.dit(vue, 'N9 · une notification en mouvement réduit', false, 'aucune');
        await ctx.close(); }
    } catch (e) { J.dit(vue, 'le scénario a tourné jusqu’au bout', false, String(e && e.message || e).slice(0, 300)); for (const c of nav.contexts()) await c.close().catch(() => {}); }
  } catch (e) { J.dit('banc', 'le banc a tourné jusqu’au bout', false, String(e && e.stack || e).slice(0, 400)); }
  finally { await nav.close().catch(() => {}); srv.close(); }
  const ko = J.fin(SORTIE);
  console.log('captures : ' + SORTIE);
  process.exit(ko ? 1 : 0);
})();
