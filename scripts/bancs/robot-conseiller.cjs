// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LE ROBOT QUI CONSEILLE » (11 déc., robot-conseiller — Julien : « fais un robot qui conseille », « Oui sur toute
//  l'app »). Vrai build (dist/), données INVENTÉES (_base-volume.cjs), écritures interceptées ; 390 tactile et 1512, clair
//  et sombre. La ligne du robot (src/conseils/LigneConseil.jsx) en tête de Ma journée et des écrans :
//   R1 · conseil PRESSANT : la ligne dit un conseil « presse » (colis à envoyer, base avec des ventes à expédier), un seul
//        à la fois, « +N » pour les autres, ses cibles ≥ 44 px, aucun orange/ambre, rouge seulement pour un doublon de N° ;
//   R2 · filtré par écran : sur Ventes, seuls les conseils de Ventes, et le nombre que l'écran écrit n'est pas répété ;
//   R3 · TOUT À JOUR : base sans rien à faire, extension à jour ⇒ « Tout est à jour. » ;
//   R4 · PAS SU : la base ne rend pas les annonces (lecture en panne) ⇒ jamais « Tout est à jour. » ;
//   R5 · ÉCARTÉ puis FAIT CHANGÉ : « Pas maintenant » retire le conseil (mémoire écrite dans SA ligne) ; rechargé,
//        il ne revient pas (même fait) ; la ligne porte un écart d'HIER sur un autre fait ⇒ il revient ;
//   R7 · sur chaque écran, la ligne est SOUS le titre de l'écran (jamais au-dessus) ;
//   R6 · aucun saut : la place est réservée (même hauteur avant / après le chargement), aucun layout-shift venu du robot.
//  Captures : SORTIE (par défaut <tmp>/vrm-bancs/robot-conseiller).   Un banc ne meurt pas : il rapporte.
// ═════════════════════════════════════════════════════════════════════════════
const B = require('./_bt-commun.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'robot-conseiller');
fs.mkdirSync(SORTIE, { recursive: true });
const J = B.journal('robot-conseiller');
const VUES = (process.env.VUES || 'tel,tel-sombre,ordi,ordi-sombre').split(',');
const SCENARIOS = (process.env.SCENARIOS || 'presse,ajour,passu,ecarte').split(',');

// L'extension de CE navigateur qui répond (le message que son pont envoie à la page) — à jour.
const EXT_ICI = () => {
  const dire = () => { try { window.postMessage({ __vmr: 'ready', version: '9.999.0' }, '*'); } catch (_) {} };
  dire(); setInterval(dire, 1500);
};

// La base « rien à faire » : aucune vente, aucune annonce en ligne (aucun prix d'achat qui manque), achats finalisés, pas de bordereau, pas d'achat au point relais, aucun N° en double.
function baseCalme() {
  const base = B.fabriquer({ comptes: 1 });
  base.rows = base.rows.filter((r) => !/^email_|_label_|_txn_/.test(r.id));
  for (const r of base.rows) {
    const p = r.data && r.data.payload;
    if (p && Array.isArray(p.my_orders)) p.my_orders = /_orders_sold$/.test(r.id) ? [] : p.my_orders.map((o) => ({ ...o, status: 'Commande finalisée', transaction_user_status: 'completed' }));
    if (/_orders_sold$/.test(r.id)) r.data.nItems = 0;
    // aucune annonce en ligne : aucun article numéroté dont le prix d'achat manquerait
    if (/_listings$/.test(r.id) && p && Array.isArray(p.items)) { p.items = []; r.data.nItems = 0; if (p.pagination) p.pagination.total_entries = 0; }
    if (p && p.transaction && p.transaction.status_title) { p.transaction.status = 450; p.transaction.status_title = 'Commande finalisée'; }
  }
  // aucun article numéroté : aucun prix d'achat à saisir (`achats-sans-prix` compte les annonces numérotées)
  for (const m of base.main) { m.data.vinted_annonce_numeros = {}; m.data.vinted_used_nums = []; }
  return base;
}

// La mémoire du robot : SA ligne `vrm_robot_conseils`, lue et écrite comme PostgREST (comparer-et-échanger sur data.rev).
async function memoireServie(pg, etat) {
  await pg.route(/\/rest\/v1\/app_data(\?|$).*/, async (route) => {
    const rq = route.request(); const u = decodeURIComponent(rq.url());
    const ici = /id=eq\.vrm_robot_conseils(&|$)/.test(u) || (rq.method() === 'POST' && /vrm_robot_conseils/.test(rq.postData() || ''));
    if (!ici) return route.fallback();
    const h = { 'access-control-allow-origin': '*' };
    if (rq.method() === 'GET') return route.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify(etat.ligne ? [{ id: 'vrm_robot_conseils', data: etat.ligne }] : []) });
    let corps = null; try { corps = JSON.parse(rq.postData() || 'null'); } catch (_) {}
    etat.ecritures.push(rq.method());
    if (rq.method() === 'POST') { if (etat.ligne) return route.fulfill({ status: 409, headers: h, body: '{}' }); etat.ligne = corps && corps[0] && corps[0].data; return route.fulfill({ status: 201, headers: h, body: '' }); }
    const m = /data->>rev=(eq\.([^&]*)|is\.null)/.exec(u); const revAttendue = m && m[2] != null ? m[2] : null;
    const revIci = etat.ligne && etat.ligne.rev != null ? String(etat.ligne.rev) : null;
    if (!etat.ligne || revAttendue !== revIci) return route.fulfill({ status: 200, contentType: 'application/json', headers: h, body: '[]' });
    etat.ligne = corps && corps.data;
    return route.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify([{ id: 'vrm_robot_conseils' }]) });
  });
}

const LIRE = () => {
  const p = document.querySelector('[data-robot-ligne]'); if (!p) return null;
  const l = p.querySelector('.vrm-rc-ligne');
  const b = p.getBoundingClientRect();
  const cibles = [...p.querySelectorAll('button')].filter((x) => x.getClientRects().length).map((x) => { const r = x.getBoundingClientRect(); const s = getComputedStyle(x, '::after'); return { n: x.getAttribute('aria-label') || x.textContent.trim(), l: Math.round(r.width), h: Math.round(r.height), apres: s && s.content !== 'none' ? 1 : 0 }; });
  // Les couleurs portées par la ligne : aucune teinte orange/ambre (h 20–55°, saturée), rouge seulement sur un doublon.
  const teintes = [];
  for (const e of [p, ...p.querySelectorAll('*')]) {
    const cs = getComputedStyle(e);
    for (const k of ['color', 'backgroundColor', 'borderTopColor']) {
      const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(cs[k]); if (!m || m[4] === '0') continue;
      const [r, g, bb] = [m[1], m[2], m[3]].map(Number); const mx = Math.max(r, g, bb), mn = Math.min(r, g, bb); if (mx - mn < 60) continue;
      let hh = 0; const d = mx - mn; if (mx === r) hh = ((g - bb) / d) % 6; else if (mx === g) hh = (bb - r) / d + 2; else hh = (r - g) / d + 4; hh = Math.round(hh * 60 + 360) % 360;
      teintes.push({ cls: String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className).slice(0, 40), k, hh });
    }
  }
  return { etat: p.dataset.robotEtat, n: p.dataset.robotN || '', conseil: l && l.dataset.robotConseil || '', urgence: l && l.dataset.robotUrgence || '', sansN: l && l.dataset.robotSansN || '', doublon: l && l.dataset.robotDoublon || '',
    texte: (p.querySelector('.vrm-rc-texte') || p).textContent.trim(), top: Math.round(b.top), haut: Math.round(b.height), gauche: Math.round(b.left), droite: Math.round(b.right), cibles, teintes,
    lignes: p.querySelectorAll('.vrm-rc-ligne').length };
};
// Les décalages de mise en page dont une source est la ligne du robot ou ce qui la suit dans le même écran.
const OBSERVER = () => {
  window.__rcShifts = [];
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (e.hadRecentInput) continue; const src = (e.sources || []).map((s) => s.node).filter(Boolean);
    const duRobot = src.some((n) => n.nodeType === 1 && (n.closest && n.closest('[data-robot-ligne]')));
    const sous = src.some((n) => { const p = document.querySelector('[data-robot-ligne]'); return p && n.nodeType === 1 && p.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING && p.parentElement && p.parentElement.contains(n); });
    window.__rcShifts.push({ v: e.value, duRobot, sous, t: Math.round(e.startTime), qui: src.map((n) => n.nodeType === 1 ? (n.tagName + '.' + String(n.className && n.className.baseVal != null ? n.className.baseVal : n.className).split(' ')[0] + ' « ' + (n.textContent || '').trim().slice(0, 24) + ' »') : '#texte').join(' ; ') }); } }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
  // La hauteur de la place, à chaque changement (réservée par la coque, puis la ligne chargée à la demande).
  window.__rcHauteurs = [];
  const mo = new MutationObserver(() => { const p = document.querySelector('[data-robot-ligne]'); if (p) { const h = Math.round(p.getBoundingClientRect().height); const d = window.__rcHauteurs; if (!d.length || d[d.length - 1].h !== h || d[d.length - 1].e !== p.dataset.robotEtat) d.push({ h, e: p.dataset.robotEtat }); } });
  document.addEventListener('DOMContentLoaded', () => mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-robot-etat'] }));
};

const attendreRobot = (pg, ms = 20000) => pg.waitForFunction(() => { const p = document.querySelector('[data-robot-ligne]'); return p && !['charge', 'encours'].includes(p.dataset.robotEtat); }, null, { timeout: ms }).catch(() => {});
const capture = async (pg, nom) => { const f = path.join(SORTIE, nom + '.png'); await pg.screenshot({ path: f }); return f; };
const resume = (r) => r ? `${r.etat}${r.conseil ? ' · ' + r.conseil + '/' + r.urgence : ''} « ${r.texte.slice(0, 110)} »` : 'aucune ligne';
const ciblesOk = (r) => r && r.cibles.every((c) => c.h >= 44 && c.l >= 44);
const couleursOk = (r) => r && r.teintes.every((t) => !(t.hh >= 15 && t.hh <= 55) && (!(t.hh <= 14 || t.hh >= 345) || r.doublon === '1'));

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of VUES) for (const sc of SCENARIOS) try {
      const sombre = /sombre/.test(vue);
      // ── R1 + R2 + R6 · conseil pressant ─────────────────────────────────────────────────────────
      if (sc === 'presse') {
        const base = B.fabriquer({ comptes: 3 });
        const { pg, ctx } = await B.ouvrir(nav, vue, base);
        const mem = { ligne: null, ecritures: [] }; await memoireServie(pg, mem);
        await pg.addInitScript(EXT_ICI); await pg.addInitScript(OBSERVER);
        await B.demarrer(pg, ICI, 'journee'); await attendreRobot(pg); await pg.waitForTimeout(6000);
        const r = await pg.evaluate(LIRE);
        J.dit(vue, 'R1 · Ma journée : un conseil qui presse, un seul montré', !!r && r.etat === 'conseils' && r.urgence === 'presse' && r.lignes === 1, resume(r) + (r ? ` · ${r.n} conseils` : ''));
        J.dit(vue, 'R1 · cibles ≥ 44 px', ciblesOk(r), r ? r.cibles.map((c) => `${c.n} ${c.l}×${c.h}`).join(', ') : '');
        J.dit(vue, 'R1 · aucune teinte orange/ambre, rouge seulement sur un doublon', couleursOk(r), r ? r.teintes.map((t) => `${t.cls}:${t.k}:${t.hh}°`).join(', ') || 'neutre' : '');
        J.dit(vue, 'R1 · Ma journée ne répète aucun nombre (phrase sans N)', !!r && r.sansN === '1' && !/\d+\s+colis/.test(r.texte), r && r.texte);
        await capture(pg, `${vue}-1-presse-journee`);
        const sh = await pg.evaluate(() => ({ s: window.__rcShifts, h: window.__rcHauteurs }));
        const duRobot = sh.s.filter((x) => x.duRobot || x.sous).reduce((a, x) => a + x.v, 0);
        J.dit(vue, 'R6 · aucun layout-shift venu du robot ni de ce qui le suit', duRobot === 0, `CLS robot ${duRobot.toFixed(5)} · ${sh.s.length} décalages en tout · ` + sh.s.filter((x) => x.duRobot || x.sous).map((x) => `${x.v.toFixed(5)} @${x.t} ${x.qui}`).join(' | '));
        J.dit(vue, 'R6 · la place garde sa hauteur (réservée → chargée)', sh.h.length > 0 && sh.h.every((x) => x.h === sh.h[0].h), sh.h.map((x) => `${x.e}:${x.h}`).join(' → '));
        if (/^tel/.test(vue)) J.dit(vue, 'R6 · au téléphone, dans la gouttière de 22 px', !!r && r.gauche >= 22 && r.droite <= 390 - 22, r && `${r.gauche} → ${r.droite}`);
        const plus = pg.locator('[data-robot-autres]').first();
        if (await plus.count()) { await plus.click(); await pg.waitForTimeout(400); const ouv = await pg.evaluate(LIRE); J.dit(vue, 'R1 · « +N » montre les autres conseils', ouv && ouv.lignes > 1, `${ouv && ouv.lignes} lignes`); if (vue === 'ordi' || vue === 'tel') await capture(pg, `${vue}-1b-presse-autres`); await plus.click().catch(() => {}); }
        // R2 · Ventes
        await B.aller(pg, 'ventes', 4000); await attendreRobot(pg, 8000); await pg.waitForTimeout(1500);
        const v = await pg.evaluate(LIRE);
        const permis = ['colis-envoyer', 'numeros-double', 'vendu-en-ligne', 'compte-a-relire', 'extension', ''];
        J.dit(vue, 'R2 · Ventes : seulement un conseil de Ventes', !!v && permis.includes(v.conseil) && v.etat !== 'charge', resume(v));
        if (v && v.conseil === 'colis-envoyer') J.dit(vue, 'R2 · Ventes écrit déjà le nombre de colis : le robot ne le répète pas', v.sansN === '1', v.texte);
        await capture(pg, `${vue}-2-ventes`);
        // R7 · sur chaque écran du robot, la ligne est SOUS le titre de l'écran (jamais au-dessus), dans la colonne du contenu
        for (const ec of ['journee', 'achats', 'annonces', 'garage', 'compta', 'messages']) {
          await B.aller(pg, ec, 4000); await attendreRobot(pg, 8000); await pg.waitForTimeout(800);
          const pos = await pg.evaluate(() => { const p = document.querySelector('[data-robot-ligne]'); const hs = [...document.querySelectorAll('h1')].filter((h) => h.getClientRects().length && h.getBoundingClientRect().width > 0 && h.textContent.trim());
            if (!p) return null; const b = p.getBoundingClientRect(); const h = hs[0]; return { haut: Math.round(b.top), g: Math.round(b.left), d: Math.round(b.right), titre: h ? h.textContent.trim().slice(0, 16) : '', bas: h ? Math.round(h.getBoundingClientRect().bottom) : null, etat: p.dataset.robotEtat }; });
          J.dit(vue, `R7 · ${ec} : la ligne du robot sous le titre`, !!pos && pos.bas != null && pos.haut >= pos.bas - 1, pos ? `ligne ${pos.haut} (${pos.g}→${pos.d}, ${pos.etat}) · titre « ${pos.titre} » bas ${pos.bas}` : 'aucune ligne');
          if (ec === 'compta' || ec === 'garage') await capture(pg, `${vue}-7-${ec}`);
        }
        await ctx.close();
      }
      // ── R3 · tout à jour ────────────────────────────────────────────────────────────────────────
      if (sc === 'ajour') {
        const { pg, ctx } = await B.ouvrir(nav, vue, baseCalme());
        const mem = { ligne: null, ecritures: [] }; await memoireServie(pg, mem);
        await pg.addInitScript(EXT_ICI);
        await B.demarrer(pg, ICI, 'journee'); await attendreRobot(pg); await pg.waitForTimeout(7000);
        const r = await pg.evaluate(LIRE);
        J.dit(vue, 'R3 · rien à faire ⇒ « Tout est à jour. »', !!r && r.etat === 'ajour' && /Tout est à jour/.test(r.texte), resume(r));
        await capture(pg, `${vue}-3-ajour`);
        await ctx.close();
      }
      // ── R4 · pas su ─────────────────────────────────────────────────────────────────────────────
      if (sc === 'passu') {
        const base = baseCalme();
        const { pg, ctx } = await B.ouvrir(nav, vue, base);
        const mem = { ligne: null, ecritures: [] }; await memoireServie(pg, mem);
        // Les commandes (ventes, achats) ne se lisent pas : la base répond 503 ⇒ personne ne peut dire « rien à envoyer ».
        await pg.route(/\/rest\/v1\/app_data\?.*orders_(sold|purchased)/, (rt) => rt.fulfill({ status: 503, headers: { 'access-control-allow-origin': '*' }, body: '{}' }));
        await pg.addInitScript(EXT_ICI);
        await B.demarrer(pg, ICI, 'journee'); await attendreRobot(pg); await pg.waitForTimeout(7000);
        const r = await pg.evaluate(LIRE);
        J.dit(vue, 'R4 · lecture en panne ⇒ jamais « Tout est à jour. »', !!r && r.etat !== 'ajour' && !/Tout est à jour/.test(r.texte), resume(r));
        await capture(pg, `${vue}-4-passu`);
        await ctx.close();
      }
      // ── R5 · écarté, puis fait changé ───────────────────────────────────────────────────────────
      if (sc === 'ecarte') {
        const base = B.fabriquer({ comptes: 3 });
        const mem = { ligne: null, ecritures: [] };
        let ctx1, pg1;
        { const o = await B.ouvrir(nav, vue, base); ctx1 = o.ctx; pg1 = o.pg; }
        await memoireServie(pg1, mem); await pg1.addInitScript(EXT_ICI);
        await B.demarrer(pg1, ICI, 'journee'); await attendreRobot(pg1); await pg1.waitForTimeout(6000);
        const avant = await pg1.evaluate(LIRE);
        const x = pg1.locator('[data-robot-ecarter]').first();
        if (!avant || avant.etat !== 'conseils' || !(await x.count())) { J.dit(vue, 'R5 · un conseil à écarter', false, resume(avant)); await ctx1.close(); throw new Error('rien à écarter'); }
        await x.click(); await pg1.waitForTimeout(1500);
        const apres = await pg1.evaluate(LIRE);
        J.dit(vue, 'R5 · « Pas maintenant » retire CE conseil tout de suite', !!apres && apres.conseil !== avant.conseil, `${avant.conseil} ⇒ ${resume(apres)}`);
        J.dit(vue, 'R5 · l’écart est écrit dans SA ligne synchronisée', !!(mem.ligne && mem.ligne.ecartes && mem.ligne.ecartes[avant.conseil]), mem.ecritures.join(',') + ' · ' + JSON.stringify(mem.ligne || null).slice(0, 160));
        if (vue === 'tel' || vue === 'ordi-sombre') await capture(pg1, `${vue}-5a-ecarte`);
        await ctx1.close();
        // Un autre appareil (rien en local) : même fait ⇒ il ne revient pas.
        { const { pg, ctx } = await B.ouvrir(nav, vue, base); await memoireServie(pg, mem); await pg.addInitScript(EXT_ICI);
          await B.demarrer(pg, ICI, 'journee'); await attendreRobot(pg); await pg.waitForTimeout(6000);
          const r = await pg.evaluate(LIRE);
          J.dit(vue, 'R5 · rouvert ailleurs, même fait ⇒ il ne revient pas', !!r && r.conseil !== avant.conseil, resume(r));
          await ctx.close(); }
        // L'écart date d'HIER, sur un AUTRE fait ⇒ il revient.
        { const hier = Date.now() - 26 * 3600e3; const e = mem.ligne.ecartes[avant.conseil]; mem.ligne = { ...mem.ligne, ecartes: { ...mem.ligne.ecartes, [avant.conseil]: { f: e.f + '|autre', at: hier } } };
          const { pg, ctx } = await B.ouvrir(nav, vue, base); await memoireServie(pg, mem); await pg.addInitScript(EXT_ICI);
          await B.demarrer(pg, ICI, 'journee'); await attendreRobot(pg); await pg.waitForTimeout(6000);
          const r = await pg.evaluate(LIRE);
          J.dit(vue, 'R5 · le fait a changé depuis hier ⇒ il revient', !!r && r.conseil === avant.conseil, resume(r));
          if (vue === 'tel' || vue === 'ordi-sombre') await capture(pg, `${vue}-5b-fait-change`);
          await ctx.close(); }
      }
    } catch (e) { J.dit(vue, `${sc} · le scénario a tourné jusqu’au bout`, false, String(e && e.message || e).slice(0, 300)); for (const c of nav.contexts()) await c.close().catch(() => {}); }
  } catch (e) { J.dit('banc', 'le banc a tourné jusqu’au bout', false, String(e && e.stack || e).slice(0, 400)); }
  finally { await nav.close().catch(() => {}); srv.close(); }
  const ko = J.fin(SORTIE);
  console.log('captures : ' + SORTIE);
  process.exit(ko ? 1 : 0);
})();
