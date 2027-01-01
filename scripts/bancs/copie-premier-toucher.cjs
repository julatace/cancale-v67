require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  copie-premier-toucher.cjs — (1er janv. 2027) À la 2ᵉ ouverture, la COPIE de l'écran paraît avant l'app : un toucher posé
//  dessus dès qu'elle se voit mène-t-il où il veut, et en combien de temps ?
//      node scripts/bancs/copie-premier-toucher.cjs      (BANC_DIST · BANC_CPU=4,8 · BANC_PORT)
//  390 px tactile, base inventée au volume de la sienne (moteur de vitesse.cjs), processeur ralenti. UN toucher, jamais refait
//  par le banc : l'onglet « Argent » de la barre, 150 ms après la première image de la copie.
//  Règles : T1 le toucher n'est pas perdu (Argent s'ouvre) ; T2 l'app n'est pas figée ensuite (un 2ᵉ toucher, sur Ma journée, répond).
//  Les durées sont IMPRIMÉES (elles suivent la machine), pas jugées.
// ════════════════════════════════════════════════════════════════════════════
if (process.env.BANC_DIST && !process.env.VITESSE_DIST) process.env.VITESSE_DIST = process.env.BANC_DIST;
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const V = require('./vitesse.cjs');
let ok = 0, ko = 0; const dit = (v, q, d) => { v ? ok++ : ko++; console.log(`  ${v ? '✅' : '❌'} ${q}${v || !d ? '' : ' — ' + JSON.stringify(d).slice(0, 400)}`); };
const SONDE = () => {
  const P = window.__pt = {};
  const vu = (e) => e && e.getClientRects().length && e.getBoundingClientRect().height > 40;
  const tour = () => {
    try {
      const t = Math.round(performance.now());
      if (!P.copie && [...document.querySelectorAll('[data-copie-ecran], #vrm-apercu')].some(vu)) P.copie = t;
      const b = document.querySelector('[data-n-onglets] [data-n-onglet="argent"]') || [...document.querySelectorAll('[data-n-onglets] button, [data-n-onglets] a')].find((e) => /Argent/.test(e.textContent));
      if (!P.barre && b && vu(b.closest('[data-n-onglets]'))) P.barre = t;
      const vraie = [...document.querySelectorAll('[data-n-onglets]')].some((e) => vu(e) && !e.closest('[data-copie-ecran], #vrm-apercu, #vrm-demarrage'));
      if (!P.coque && vraie) P.coque = t;
      const m = document.querySelector('.vrm-main'); const e = m && m.getAttribute('data-ecran'); if (e && e !== P.ecran) { P.ecran = e; (P.ecrans = P.ecrans || []).push([e, t]); }
      const en = document.querySelector('[data-touche]'); if (!P.enfonce && en) { P.enfonce = t; P.quoi = en.tagName + ' ' + (en.textContent || '').trim().slice(0, 40) + ' · ' + [...en.attributes].filter((a) => a.name.startsWith('data-')).map((a) => a.name + '=' + a.value).join(' ').slice(0, 160); const z = en.getBoundingClientRect(); P.ouEnfonce = [z.left, z.top, z.width, z.height].map(Math.round); }
    } catch (_) {}
    setTimeout(tour, 100);
  };
  setTimeout(tour, 100);
};
(async () => {
  await V.demarrer();
  const b = await V.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--explicitly-allowed-ports=' + V.PORT] });
  try {
    for (const cpu of String(process.env.BANC_CPU || '4,8').split(',').map(Number)) {
      // La 1re ouverture, très ralentie, peut finir avant d'avoir rangé sa copie : rien à toucher, on rejoue (3 fois au plus), jamais un vert sans copie.
      let r = null; for (let essai = 0; essai < 3; essai++) { r = await V.ouvrir(b, { width: 390, height: 844 }, 'journee', V.ECRANS[0][1], null, {
        cpu, deuxieme: true, initScript: `(${SONDE.toString()})()`,
        pendant: async (pg, t0, quelle) => {
          if (quelle !== 'deuxieme') return null;
          const lire = () => pg.evaluate(() => ({ ...(window.__pt || {}), t: Math.round(performance.now()) })).catch(() => null);
          const jusque = async (f, ms) => { for (const t = Date.now(); Date.now() - t < ms;) { const x = await lire(); if (x && f(x)) return x; await new Promise((z) => setTimeout(z, 120)); } return null; };
          // La page d'AVANT répond encore tant que la nouvelle n'est pas là : sa sonde a déjà `ecran`.
          await jusque((x) => x.t < 8000 && !x.coque || x.copie && x.t < 20000 && !x.ecrans, 30000);
          const c = await jusque((x) => !!x.copie, 60000); if (!c) return { pasDeCopie: true };
          const ou = await pg.evaluate(() => { const l = [...document.querySelectorAll('button, a, [role="tab"], span, em')].filter((e) => /^\s*Argent\s*$/.test(e.textContent) && e.getClientRects().length && e.getBoundingClientRect().top > innerHeight - 130); const e = l[0]; if (!e) return null; const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, dans: (() => { const c = e.closest('#vrm-demarrage, #vrm-apercu, [data-copie-ecran], [data-n-onglets]'); return c ? c.id || c.className || c.tagName : 'ailleurs'; })(), dessus: ((document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2) || {}).outerHTML || '').slice(0, 160) }; });
          if (!ou) return { copie: c.copie, pasDArgent: true };
          await new Promise((z) => setTimeout(z, 150)); if (process.env.BANC_CAPTURES) await pg.screenshot({ path: `${process.env.BANC_CAPTURES}/premier-toucher-avant-${cpu}.png` }).catch(() => {});
          const t1 = (await lire()).t; await pg.touchscreen.tap(ou.x, ou.y);
          const fin = await jusque((x) => x.ecrans && x.ecrans.some(([e, t]) => /compta|argent/i.test(e) && t >= t1), 45000);
          const out = { ...(fin || await lire()), dans: ou.dans, dessus: ou.dessus, xy: [ou.x, ou.y], toucher: t1, repond: fin ? fin.ecrans.find(([e, t]) => /compta|argent/i.test(e) && t >= t1)[1] - t1 : null };
          if (process.env.BANC_CAPTURES) await pg.screenshot({ path: `${process.env.BANC_CAPTURES}/premier-toucher-${cpu}.png` }).catch(() => {});
          if (fin) { const t2 = (await lire()).t; const q = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-n-onglets] button, [data-n-onglets] a')].find((x) => x.getClientRects().length && x.getAttribute("data-nav-cible") === "journee"); if (!e) return null; const k = e.getBoundingClientRect(); return { x: k.left + k.width / 2, y: k.top + k.height / 2 }; });
            if (q) { await pg.touchscreen.tap(q.x, q.y); const f2 = await jusque((x) => x.ecrans.some(([e, t]) => /journee/.test(e) && t >= t2), 30000); out.repond2 = f2 ? f2.ecrans.filter(([e, t]) => /journee/.test(e) && t >= t2)[0][1] - t2 : null; } }
          return out;
        },
      });
        if (r.deuxieme && r.deuxieme.observe && !r.deuxieme.observe.pasDeCopie) break; }
      const o = r.deuxieme && r.deuxieme.observe; console.log(`── processeur ralenti ${cpu} fois\n     ` + JSON.stringify(o));
      if (o && o.copie) console.log(`     copie à ${o.copie} ms · app montée à ${o.coque} ms · toucher à ${o.toucher} ms ⇒ répond en ${o.repond} ms (soit ${o.toucher + o.repond - o.copie} ms après la copie)`);
      dit(!!o && o.repond != null, `×${cpu} T1 un toucher sur « Argent », posé sur la copie, ouvre Argent (jamais perdu)`, o);
      dit(!!o && o.repond2 != null, `×${cpu} T2 ensuite l'app répond au doigt (retour à Ma journée)`, o);
    }
  } finally { await b.close(); V.arreter && V.arreter(); }
  console.log(ko ? `❌ copie-premier-toucher : ${ko} rouge(s)` : `✅ copie-premier-toucher : ${ok} vert(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
