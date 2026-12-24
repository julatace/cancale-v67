// ═════════════════════════════════════════════════════════════════════════════
//  BANC « L'ÎLE EN HAUT » (24 déc. 2026). Julien, en production : « c'est bizarre, les pop-ups ne sont plus en Dynamic Island.
//  Ce sont des blocs en haut. Corrige ça. »
//  L'APP ENTIÈRE (le build, BANC_DIST), vendeur INVENTÉ (_base-volume.cjs), extension INVENTÉE qui publie des retours fabriqués
//  par le VRAI background.js (_fond-vm.cjs). On déclenche les vraies pop-ups : vente et message poussés (`vrm:evenement`, le bus
//  du service worker), un toast de l'app (`vrm:toast`), le retour d'une action réussie puis ratée (l'extension), et on JUGE :
//    P1 chaque pop-up est UNE île (`.n-ile`) et rien d'autre en haut (aucune `.n-retour-bulle`, aucune carte fixe hors de l'île) ;
//    P2 EN HAUT : au téléphone, son bord haut à ≤ 20 px du haut (encoche + 10), jamais sous le grand titre ; à l'ordinateur, en
//       haut de la zone de contenu (≤ 20 px), centrée sur elle ;
//    P3 une PILULE : rayon ≥ moitié de sa hauteur (jusqu'à 80 px de haut), centrée, plus étroite que l'écran (marges ≥ 12 px) ;
//    P4 le retour raté RESTE (> 7 s) et porte son geste (data-retour-geste) ; balayé vers le haut, il part ;
//  Vues : tel-sombre, tel (390 × 844 tactile), samsung (360 × 780 tactile, sombre), ordi-sombre (1512). SHOTS=<dossier> ;
//  BANC_DIST=<dist d'avant> : P2 (téléphone) et P1 (retour) doivent être ROUGES.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const { faireFond } = require('../_fond-vm.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
B.VUES.samsung = { W: 360, H: 780, t: true, s: true };
const VUES = (process.env.VUES || 'tel-sombre,tel,samsung,ordi-sombre').split(',').filter(Boolean);

async function retoursPublies() {
  const f = faireFond({ connecte: '4242' }); const c = f.ctx; c.notifierApp = async () => {};
  await c.publierRetour(c.reussiteRetour('prix', { prix: 49 }), { origine: 'app' });
  const ok = (await c.retoursPourApp()).slice(-1)[0];
  await c.publierRetour(c.echecRassurant('republier', { code: 'reseau', etape: 'coffre', lu: { enLigne: true } }), { origine: 'app', cible: '5550001' });
  const echec = (await c.retoursPourApp()).slice(-1)[0];
  return { ok, echec };
}
// La version attendue par CE build (sinon « Mets ton extension à jour » s'ouvre et retient les îles qui attendent).
const VERSION = (/const EXT_ATTENDUE = '([0-9.]+)'/.exec(fs.readFileSync(path.join(B.R, 'src', 'App.jsx'), 'utf8')) || [])[1] || '5.799.0';
const extension = (pg) => pg.addInitScript((version) => {
  const ID = 'abcdefghijklmnopabcdefghijklmnop';
  try { localStorage.setItem('vrm_langue', 'fr'); localStorage.removeItem('vrm_conseils_appareil'); localStorage.setItem('vrm_banc_conseils', '1'); } catch (_) {}
  const etat = () => ({ ok: true, version, code: version, ext: ID, vrm: { ok: true, connecte: true, email: 'banc@vrm.test', user_id: '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b' }, cmds: {},
    retours: (() => { try { return JSON.parse(localStorage.getItem('banc_retours') || '[]'); } catch (_) { return []; } })() });
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') window.postMessage({ __vmr: 'ready', version, canal: 'direct', id: ID }, '*');
    if (d.__vmr === 'etat') window.postMessage({ __vmr: 'etat:result', reqId: d.reqId, resp: etat() }, '*');
  });
}, VERSION);
const publier = (pg, l) => pg.evaluate((l) => { localStorage.setItem('banc_retours', JSON.stringify(l)); window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { type: 'maj', quoi: 'retour-action' } })); }, l);

// Ce qui est posé en haut : l'île ouverte, et toute carte fixe hors de l'île dans le tiers haut (une pop-up qui contournerait l'île).
const LIRE = () => {
  const ile = [...document.querySelectorAll('.n-ile')].find((e) => e.getClientRects().length && e.getAttribute('data-n-ile-phase') === 'ouvert');
  const titre = [...document.querySelectorAll('.vrm-main h1')].find((h) => h.getClientRects().length);
  const zone = document.querySelector('.n-ile-zone');
  const hors = [...document.querySelectorAll('body *')].filter((e) => {
    if (e.closest('.n-ile-zone')) return false; const s = getComputedStyle(e); if (s.position !== 'fixed') return false;
    const r = e.getBoundingClientRect(); return r.width > 120 && r.height > 36 && r.height < 300 && r.top < innerHeight / 3 && s.visibility !== 'hidden' && Number(s.opacity) > 0.1 &&
      /role|status|alert/.test([e.getAttribute('role'), e.getAttribute('aria-live') ? 'status' : ''].join(' ')) ;
  }).map((e) => (e.className || e.tagName).toString().slice(0, 50));
  if (!ile) return { ile: null, hors, bulle: !!document.querySelector('.n-retour-bulle') };
  const r = ile.getBoundingClientRect(), s = getComputedStyle(ile), q = zone.getBoundingClientRect();
  const tr = titre ? titre.getBoundingClientRect() : null;
  return { ile: { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), rayon: parseFloat(s.borderTopLeftRadius) || 0,
    cx: Math.round(r.left + r.width / 2), zcx: Math.round((q.left + q.right) / 2), sorte: ile.getAttribute('data-n-ile'), retour: ile.getAttribute('data-retour-issue') || '',
    geste: !!ile.querySelector('[data-retour-geste]'), texte: (ile.innerText || '').replace(/\s+/g, ' ').slice(0, 80) },
    titreBas: tr ? Math.round(tr.bottom) : null, W: innerWidth, hors, bulle: !!document.querySelector('.n-retour-bulle') };
};

(async () => {
  const R0 = await retoursPublies();
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('ile-en-haut');
  for (const vue of VUES) {
    const tel = B.VUES[vue].t;
    const { pg, ctx } = await B.ouvrir(nav, vue, B.fabriquer({}));
    try {
      await extension(pg);
      await B.demarrer(pg, ICI, 'journee');
      const attendre = async (pred, ms = 6000) => { const t = Date.now(); let v; while (Date.now() - t < ms) { v = await pg.evaluate(LIRE); if (pred(v)) return v; await pg.waitForTimeout(150); } return v; };
      const juger = (nom, v) => {
        const i = v && v.ile;
        J.dit(vue, `${nom} : P1 une île ouverte, aucune carte du haut hors de l'île`, !!i && !v.bulle && !v.hors.length, JSON.stringify(v && { i: !!i, b: v.bulle, h: v.hors }));
        if (!i) return;
        J.dit(vue, `${nom} : P2 en haut (≤ 20 px)${tel ? ', jamais sous le grand titre' : ', centrée sur la zone de contenu'}`, i.y <= 20 && (tel ? true : Math.abs(i.cx - i.zcx) <= 2), JSON.stringify({ y: i.y, titreBas: v.titreBas, cx: i.cx, zcx: i.zcx }));
        J.dit(vue, `${nom} : P3 une pilule (rayon ≥ h/2 jusqu'à 80 px), centrée, marges ≥ 12 px`, (i.h > 80 ? i.rayon >= 24 : i.rayon >= i.h / 2 - 1) && i.x >= 12 && i.x + i.w <= v.W - 12 && Math.abs(i.cx - i.zcx) <= 2, JSON.stringify(i));
      };
      const cas = [
        ['vente', () => window.dispatchEvent(new CustomEvent('vrm:evenement', { detail: { title: 'Vendu 65 € · Nike Air Max 90', body: 'compte_1 · N°124', tag: 'sale-991', url: '/?tab=sales' } }))],
        ['message', () => window.dispatchEvent(new CustomEvent('vrm:evenement', { detail: { title: 'Nouveau message', body: 'marie_75 : toujours dispo ?', tag: 'msg-77', url: '/?tab=messages' } }))],
        ['toast', () => window.dispatchEvent(new CustomEvent('vrm:toast', { detail: { texte: '✓ Prix enregistré', ton: 'ok' } }))],
      ];
      for (const [nom, f] of cas) {
        await pg.evaluate(f);
        const v = await attendre((x) => x.ile, 5000); await pg.waitForTimeout(700);
        juger(nom, await pg.evaluate(LIRE));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vue}-${nom}.png`) });
        await attendre((x) => !x.ile, 12000); void v;
      }
      // Le retour d'une action réussie (part seul), puis ratée (reste, son geste).
      await publier(pg, [R0.ok]);
      let v = await attendre((x) => (x.ile && x.ile.retour) || x.bulle, 8000); await pg.waitForTimeout(700); v = await pg.evaluate(LIRE);
      juger('retour réussi', v);
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vue}-retour-ok.png`) });
      await attendre((x) => !x.ile && !x.bulle, 9000);
      await publier(pg, [R0.ok, R0.echec].filter(Boolean).slice(1));
      v = await attendre((x) => (x.ile && x.ile.retour === 'echec') || x.bulle, 8000); await pg.waitForTimeout(700); v = await pg.evaluate(LIRE);
      juger('retour raté', v);
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vue}-retour-echec.png`) });
      J.dit(vue, 'retour raté : P4 son geste est sur l\'île', !!(v.ile && v.ile.geste), JSON.stringify(v.ile));
      await pg.waitForTimeout(7500);
      const reste = await pg.evaluate(LIRE);
      J.dit(vue, 'retour raté : P4 il RESTE après 7 s', !!(reste.ile && reste.ile.retour === 'echec'), JSON.stringify(reste.ile));
      if (reste.ile) {
        const b = await pg.$('.n-ile[data-n-ile-phase="ouvert"]'); const r = await b.boundingBox();
        const x = r.x + r.width / 2, y = r.y + 14;
        if (tel) { await pg.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y).closest('.n-ile'); const ev = (t, yy) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: x, clientY: yy, pointerId: 1, pointerType: 'touch', isPrimary: true })); ev('pointerdown', y); ev('pointermove', y - 20); ev('pointermove', y - 60); ev('pointerup', y - 60); }, [x, y]); }
        else { await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x, y - 30, { steps: 3 }); await pg.mouse.move(x, y - 70, { steps: 3 }); await pg.mouse.up(); }
        const parti = await attendre((x) => !x.ile, 3000);
        J.dit(vue, 'retour raté : P4 balayé vers le haut, il part', !parti.ile, JSON.stringify(parti.ile));
      }
    } catch (e) { J.dit(vue, 'le banc tourne', false, e.message); }
    await ctx.close();
  }
  await nav.close(); srv.close();
  process.exit(J.fin(SHOTS || null) ? 1 : 0);
})();
