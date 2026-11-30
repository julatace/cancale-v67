// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE GRAND TITRE N'EST JAMAIS COUPÉ » (29 nov. 2026, lot finitions-29)
//
//  À 1512, « Annonces » s'affichait rogné de moitié : la barre collée du haut (`[data-barre-haut]`) peignait un masque
//  (`box-shadow: 0 -32px 0 0 <fond>`) qui débordait de 32 px AU-DESSUS d'elle — par-dessus le grand titre natif posé juste
//  au-dessus. Une ombre ne se « touche » pas (elementFromPoint ne la voit pas) : le banc compare des PIXELS. Pour chaque
//  écran, il photographie la boîte du grand titre, cache tout ce qui n'est pas le titre ni ses parents (les autres
//  éléments de l'écran), rephotographie : si les deux images diffèrent, quelque chose peint PAR-DESSUS le titre.
//  Données inventées du socle `_a11y.cjs` (aucune fx/). 390 tactile et 1512, clair et sombre.
//  BANC_PORT, BANC_DIST, BANC_CAPTURES ; `node scripts/bancs/titre-pas-coupe.cjs`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const A = require('./_a11y.cjs');
const { dit, essaie } = A;
const ECRANS = ['journee', 'annonces', 'ventes', 'achats', 'dashboard', 'garage', 'messages', 'settings'];

async function main() {
  A.srv.listen(A.PORT);
  const b = await A.lancerNavigateur();
  try {
    for (const largeur of [390, 1512]) for (const sombre of [false, true]) {
      const T = `${largeur < 700 ? '📱' : '🖥️'}${sombre ? '🌙' : '☀️'}`;
      const { pg, ctx, errs } = await A.ouvrir(b, { largeur, sombre, tab: 'journee', attente: 6000 });
      try {
        for (const tab of ECRANS) {
          await essaie(`${T} ${tab}`, async () => {
            await pg.evaluate((t) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + t })), tab);
            await pg.waitForFunction((t) => { const m = document.querySelector('.vrm-main'); return m && (m.getAttribute('data-ecran') || '').length > 0; }, tab, { timeout: 20000 }).catch(() => {});
            await pg.waitForTimeout(2500);
            await pg.evaluate(() => { for (const c of [document.querySelector('.vrm-main'), document.scrollingElement]) if (c) c.scrollTop = 0; });
            await pg.waitForTimeout(400);
            // Le grand titre VU de l'écran (le titre natif, ou l'en-tête d'un écran d'avant).
            const boite = await pg.evaluate(() => {
              const t = [...document.querySelectorAll('.vrm-main h1, .vrm-main .n-grand-titre, .vrm-main [data-titre-visuel]')].find((e) => { const r = e.getBoundingClientRect(); return r.width > 20 && r.height > 14 && r.top >= 0 && r.bottom <= innerHeight && getComputedStyle(e).visibility !== 'hidden' && Number(getComputedStyle(e).opacity) > 0.5; });
              if (!t) return null; t.setAttribute('data-banc-titre', '');
              const r = t.getBoundingClientRect();
              // La boîte du TEXTE (pas toute la largeur du bloc).
              const g = document.createRange(); g.selectNodeContents(t); const rr = [...g.getClientRects()].filter((x) => x.width > 1);
              const x0 = Math.max(0, Math.min(...rr.map((x) => x.left))), x1 = Math.max(...rr.map((x) => x.right));
              return { x: Math.floor(x0), y: Math.floor(r.top), width: Math.ceil(x1 - x0), height: Math.ceil(r.height), texte: t.textContent.trim().slice(0, 30) };
            });
            if (!boite || boite.width < 5) { dit(true, `${T} ${tab} : pas de grand titre à cet endroit (rien à juger)`); return; }
            const avant = await pg.screenshot({ clip: boite, animations: 'disabled' });
            // Tout ce qui n'est ni le titre, ni un de ses parents, ni un de ses enfants : caché (visibility, la place reste).
            await pg.evaluate(() => { const t = document.querySelector('[data-banc-titre]'); const garde = new Set(); for (let x = t; x; x = x.parentElement) garde.add(x);
              const st = document.createElement('style'); st.id = 'banc-titre-seul'; st.textContent = '[data-banc-cache]{visibility:hidden!important}*::before,*::after{visibility:hidden!important}[data-banc-titre],[data-banc-titre] *{visibility:visible!important}'; document.head.append(st);
              for (const e of document.body.querySelectorAll('*')) if (!garde.has(e) && !t.contains(e)) e.setAttribute('data-banc-cache', ''); });
            await pg.waitForTimeout(150);
            const seul = await pg.screenshot({ clip: boite, animations: 'disabled' });
            await pg.evaluate(() => { document.getElementById('banc-titre-seul')?.remove(); for (const e of document.querySelectorAll('[data-banc-cache]')) e.removeAttribute('data-banc-cache'); document.querySelector('[data-banc-titre]')?.removeAttribute('data-banc-titre'); });
            // Comparées DANS la page (canvas) : la part des pixels qui changent franchement (> 48 sur un canal). Une ombre
            // portée douce d'une barre voisine (quelques niveaux de gris sur 2–3 px) n'est pas un recouvrement ; un aplat
            // posé sur la moitié des lettres, si.
            const part = await pg.evaluate(async ([a, c]) => {
              const img = (b64) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = 'data:image/png;base64,' + b64; });
              const [x, y] = await Promise.all([img(a), img(c)]);
              const lire = (i) => { const cv = document.createElement('canvas'); cv.width = i.width; cv.height = i.height; const g = cv.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
              const p = lire(x), q = lire(y); let n = 0;
              for (let k = 0; k < p.length; k += 4) if (Math.max(Math.abs(p[k] - q[k]), Math.abs(p[k + 1] - q[k + 1]), Math.abs(p[k + 2] - q[k + 2])) > 48) n++;
              return n / (p.length / 4);
            }, [avant.toString('base64'), seul.toString('base64')]);
            const pareil = part <= 0.02;
            if (!pareil) await A.capture(pg, `titre-coupe-${tab}-${largeur}-${sombre ? 'sombre' : 'clair'}`);
            dit(pareil, `${T} ${tab} : rien ne peint par-dessus le grand titre « ${boite.texte} » (${Math.round(part * 1000) / 10} % des pixels changent)`, JSON.stringify(boite));
          });
        }
        dit(errs.length === 0, `${T} aucune erreur de page`, errs.slice(0, 2).join(' | '));
      } finally { await ctx.close(); }
    }
  } finally { await b.close(); A.srv.close(); }
  const n = A.compte();
  console.log(`\n${n.ok} ✅ · ${n.ko} ❌ — captures : ${A.CAPTURES}`);
  process.exit(n.ko ? 1 : 0);
}
main();
