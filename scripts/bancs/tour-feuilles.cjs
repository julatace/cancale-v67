// ════════════════════════════════════════════════════════════════════════════
//  BANC « TOUR DES FEUILLES » (2 janv. 2027) — la capture de Julien : la feuille « Dates » de Mes chiffres collée aux bords, « Appliquer »
//  en gros ovale. `tour-visuel` regarde les écrans ; lui TOUCHE chaque bouton qui ouvre une feuille, et mesure la feuille :
//    G une marge : aucun texte, champ ni bouton à moins de 10 px du bord gauche ou droit de la feuille (une rangée pleine largeur : son texte) ;
//    O aucun bouton déformé : plus large que haut avec un coin de 50 % = un ovale ; V sa couleur et son fond se distinguent (≥ 3) ;
//    Et sur chaque écran, CHAQUE bouton visible : O ovale · V illisible · K son texte sort · N vide ou sans nom.
//    D rien ne dépasse de l'écran · H la feuille va jusqu'en bas de l'écran au téléphone (elle ne flotte pas) · X aucune erreur.
//  Rien n'est envoyé : tout part au faux serveur des bancs. `ECRANS=regex` `LARGEURS=390` `THEMES=sombre` `SHOTS=dossier` `BANC_SHARD=1/4` `BANC_DIST=…`
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const P = require('./design-passe.cjs'), C = require('./clic-partout.cjs');
const liste = (v, d) => String(process.env[v] || d).split(',').filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number), THEMES = liste('THEMES', 'sombre'), FILTRE = process.env.ECRANS ? new RegExp(process.env.ECRANS) : null, OUT = process.env.SHOTS || '';
const MAXI = Number(process.env.MAXI || 60), [PART, SUR] = (process.env.BANC_SHARD || '1/1').split('/').map(Number);
const ECRANS = ['journee', 'menu', 'annonces', 'annonces&site=ebay', 'ventes', 'ventes&site=ebay', 'achats', 'messages', 'messages&site=ebay', 'messages&site=vinted&vue=favoris', 'dashboard', 'dashboard#[data-svd-entree]', 'argent', 'argent_declarer', 'compta', 'garage', 'plat_ebay', 'plat_ebay&section=offres', 'settings', 'vintedaccounts', 'emails', 'republier', 'automatisations', 'litiges', 'trancher', 'organisation', 'etiquetage', 'connexions', 'communaute'];
const DECL = '.vrm-main :is(button,[role=button],summary), .vrm-hdr button';
// Jamais touchés ici : ce qui sort de l'app, change d'écran (chaque écran est visité à part) ou lance un téléchargement.
const PAS = /(d[ée]connect|supprimer mon compte|t[ée]l[ée]charger|exporter|imprimer|retour$|^retour)/i;
const marquer = ([sel, pas]) => { const vus = new Set(); let n = 0; const out = [];
  for (const b of document.querySelectorAll(sel)) { if (!b.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) || b.disabled || b.closest('[inert],[role=dialog]') || new RegExp(pas, 'i').test((b.getAttribute('aria-label') || '') + b.textContent)) continue;
    // Une rangée par FORME (cent lignes de Ventes ouvrent la même feuille).
    const cle = b.className + '|' + [...b.attributes].map((a) => a.name).filter((x) => x.startsWith('data-')).sort().join(',') + '|' + (/segmente|pilule|puce/.test(b.className) ? b.textContent.trim() : '');
    if (vus.has(cle)) continue; vus.add(cle); b.setAttribute('data-tf', String(n)); out.push({ n, nom: (b.getAttribute('aria-label') || b.textContent || '').trim().slice(0, 34) }); n++; }
  return out; };
const boutons = (tel) => {
  const out = [], vw = innerWidth; const rgb = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const p = m[1].split(/[ ,/]+/).map(Number); return p.length > 3 && p[3] < 0.95 ? null : p; };
  const lum = (p) => { const l = p.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
  const fond = (e) => { for (let p = e; p; p = p.parentElement) { const c = getComputedStyle(p); if (c.backgroundImage !== 'none') return null; if (c.backgroundColor === 'rgba(0, 0, 0, 0)') continue; return rgb(c.backgroundColor); } return null; };
  let n = 0;
  for (const e of document.querySelectorAll('button, [role=button], a.n-bouton, a.sb-btn-plein')) {
    if (e.closest('[inert],[aria-hidden="true"]') || !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (r.width < 4 || r.height < 4 || c.clipPath !== 'none') continue; n++;
    const nom = `${String(e.className || '').split(' ').slice(0, 2).join('.')} « ${(e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 28)} »`;
    const peint = c.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(c.borderLeftWidth) > 0;
    if (/%/.test(c.borderTopLeftRadius) && parseFloat(c.borderTopLeftRadius) >= 40 && Math.max(r.width, r.height) > Math.min(r.width, r.height) * 1.2 && peint) out.push(`O ${nom} ovale ${Math.round(r.width)}×${Math.round(r.height)}`);
    if (!e.textContent.trim() && !e.querySelector('svg,img,canvas,i') && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby')) out.push(`N ${nom} vide`);
    if (!(e.getAttribute('aria-label') || e.textContent.trim() || e.getAttribute('aria-labelledby') || e.title || e.querySelector('img[alt]:not([alt=""]),[aria-label]'))) out.push(`N ${nom} sans nom`);
    for (const t of [e, ...e.querySelectorAll('*')]) { const x = [...t.childNodes].find((k) => k.nodeType === 3 && k.textContent.trim()); if (!x || t.closest('svg,.sr-only')) continue;
      const g = document.createRange(); g.selectNodeContents(x); const b = g.getBoundingClientRect(), q = getComputedStyle(t); if (b.width < 4) continue;
      const k0 = q.textOverflow === 'ellipsis' || (q.webkitLineClamp && q.webkitLineClamp !== 'none');
      if (peint && !k0 && (b.left < r.left - 1 || b.right > r.right + 1 || b.top < r.top - 3 || b.bottom > r.bottom + 3)) out.push(`K ${nom} : son texte sort du bouton`);
      if (e.disabled || e.getAttribute('aria-disabled') === 'true') continue;
      const a = rgb(q.webkitTextFillColor || q.color), z = fond(t); if (a && z) { const u = lum(a), v = lum(z), k = (Math.max(u, v) + 0.05) / (Math.min(u, v) + 0.05); if (k < 3) out.push(`V ${nom} illisible (${k.toFixed(1)})`); } }
  }
  return { n, out: [...new Set(out)] };
};
const mesurer = (tel) => {
  const F = [...document.querySelectorAll('[role=dialog]')].filter((e) => e.checkVisibility() && e.getBoundingClientRect().height > 60); const f = F[F.length - 1]; if (!f) return null;
  const q = f.getBoundingClientRect(), out = [], vw = innerWidth, vh = innerHeight;
  const rgb = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const p = m[1].split(/[ ,/]+/).map(Number); return p.length > 3 && p[3] < 0.95 ? null : p; };
  const lum = (p) => { const l = p.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
  const fond = (e) => { for (let p = e; p; p = p.parentElement) { const c = getComputedStyle(p); if (c.backgroundImage !== 'none') return null; if (c.backgroundColor === 'rgba(0, 0, 0, 0)') continue; return rgb(c.backgroundColor); } return null; };
  const nom = (e) => `${e.tagName.toLowerCase()}.${String(e.className && e.className.baseVal === undefined ? e.className : '').split(' ').slice(0, 2).join('.')} « ${(e.textContent || e.value || '').trim().slice(0, 28)} »`;
  if (tel && Math.abs(q.width - vw) < 3 && vh - q.bottom > 3) out.push(`H la feuille s'arrête à ${Math.round(vh - q.bottom)} px du bas`);
  const defile = (e) => { for (let p = e.parentElement; p && p !== f.parentElement; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 2) return true; return false; };
  for (const e of f.querySelectorAll('*')) {
    if (e.closest('svg, [aria-hidden="true"], .sr-only, .vrm-sr') || !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > vh || c.clipPath !== 'none') continue;
    const T = [...e.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()); let b = null;
    if (T) { const g = document.createRange(); g.selectNodeContents(T); b = g.getBoundingClientRect(); }
    const champ = /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && !/hidden|checkbox|radio|file|range/.test(e.type || '');
    const cadre = e.tagName === 'BUTTON' && (c.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(c.borderLeftWidth) > 0) && (r.width < q.width - 1 || parseFloat(c.borderTopLeftRadius) >= 12);   // une rangée pleine largeur est carrée ; un bouton arrondi collé aux bords est un défaut
    if ((champ && parseFloat(c.borderLeftWidth) > 0) || cadre) b = r;
    if (b && b.width > 3 && !defile(e)) { const g = b.left - q.left, d = q.right - b.right; const M = !tel && cadre ? 4 : !tel ? 8 : 10;   // à l'ordinateur, le choix d'un menu déroulant garde 6 px (le menu de macOS)
      if (g < M || d < (T && !champ && !cadre ? 6 : Math.min(8, M))) out.push(`G ${nom(e)} à ${Math.round(Math.min(g, d))} px du bord`); if (b.right > vw + 1 || b.left < -1) out.push(`D ${nom(e)} sort de l'écran`); }
    if (e.tagName === 'BUTTON' && /%/.test(c.borderTopLeftRadius) && parseFloat(c.borderTopLeftRadius) >= 40 && r.width > r.height * 1.25 && (c.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(c.borderLeftWidth) > 0)) out.push(`O ${nom(e)} ovale ${Math.round(r.width)}×${Math.round(r.height)}`);
    if (T) { const a = rgb(c.webkitTextFillColor || c.color), z = fond(e); if (a && z && !e.closest('[disabled],[aria-disabled="true"]')) { const x = lum(a), y = lum(z), k = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); if (k < 3) out.push(`V ${nom(e)} illisible (${k.toFixed(1)})`); } }
  }
  return { titre: (f.getAttribute('aria-label') || (f.querySelector('h1,h2,h3,.n-feuille-titre') || {}).textContent || '').trim().slice(0, 40), out: [...new Set(out)], n: F.length };
};
(async () => {
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  let v = 0, r = 0, k = 0, feuilles = 0, nb = 0, sautes = 0;
  const b = C.base('');
  for (const W of LARGEURS) for (const t of THEMES) for (const tab of ECRANS) {
    if (FILTRE && !FILTRE.test(tab)) continue; if (k++ % SUR !== PART - 1) continue;
    let o; const tag = `${tab.replace(/[&=]/g, '-')}-${W}-${t}`;
    try {
      o = await P.ouvrir(nav, { W, sombre: t === 'sombre', b, url: '/?tab=' + tab.split('#')[0], api: require('./_base-messages-stock.cjs').apiVolume });
      await P.pret(o.pg); await C.attendreCharge(o.pg);
      if (tab.includes('#')) { await o.pg.locator(tab.slice(tab.indexOf('#') + 1)).first().click(); await o.pg.waitForTimeout(1500); }
      const jugerBoutons = async (ou) => { const m = await o.pg.evaluate(boutons, o.tel); nb += m.n; if (m.out.length) { r++; console.log(`❌ ${tag} · boutons ${ou} — ${m.out.slice(0, 8).join(' · ')}`.slice(0, 1200)); } else v++; };
      await jugerBoutons('de l\'écran'); const url0 = await o.pg.evaluate(() => (document.querySelector('.vrm-main') || { getAttribute: () => '' }).getAttribute('data-ecran')); const FIN = Date.now() + Number(process.env.BUDGET || 60000);
      const L = (await o.pg.evaluate(marquer, [DECL, PAS.source])).slice(0, MAXI);
      for (const d of L) {
        const vise = await o.pg.evaluate((n) => { const e = document.querySelector(`[data-tf="${n}"]`); if (!e || !e.isConnected) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, d.n).catch(() => false);
        if (Date.now() > FIN) { sautes += L.length - L.indexOf(d); break; } if (!vise) continue;
        await o.pg.waitForTimeout(900);
        const m = await o.pg.evaluate(mesurer, o.tel); if (!m) {
          // Un toucher qui change d'écran : on y revient (l'autre écran a son propre passage).
          const ec = await o.pg.evaluate(() => (document.querySelector('.vrm-main') || { getAttribute: () => '' }).getAttribute('data-ecran')).catch(() => ''); if (ec !== url0) { await o.pg.goto(`http://localhost:${P.PORT}/?tab=${tab.split('#')[0]}`); await P.pret(o.pg); await C.attendreCharge(o.pg); await o.pg.evaluate(marquer, [DECL, PAS.source]); }
          continue; }
        feuilles++;
        if (m.out.length) { r++; console.log(`❌ ${tag} · « ${d.nom} » → « ${m.titre} » — ${m.out.slice(0, 6).join(' · ')}`.slice(0, 900)); } else v++;
        if (OUT && (m.out.length || process.env.TOUT)) await o.pg.screenshot({ path: path.join(OUT, `${tag}-${d.n}.png`) });
        for (let i = 0; i < 3 && await o.pg.evaluate(() => [...document.querySelectorAll('[role=dialog]')].some((e) => e.checkVisibility() && e.getBoundingClientRect().height > 60)); i++) { await o.pg.keyboard.press('Escape'); await o.pg.waitForTimeout(450); }
      }
      const e = o.erreurs.filter((x) => !/ResizeObserver|WebSocket/.test(x)); if (e.length) { r++; console.log(`❌ ${tag} X — ${e.slice(0, 2).join(' · ').slice(0, 300)}`); }
    } catch (e) { r++; console.log(`❌ ${tag} : l'écran s'ouvre — ${String(e && e.message || e).split('\n')[0]}`); } finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  await nav.close().catch(() => {}); P.srv.close();
  if (!feuilles && SUR === 1) { r++; console.log('❌ aucune feuille ouverte'); }
  console.log(`\n${nb} boutons mesurés · ${sautes} touchers non joués (temps) · ${feuilles} feuilles ouvertes · ${v} ✅ · ${r} ❌`); process.exitCode = r ? 1 : 0;
})();
