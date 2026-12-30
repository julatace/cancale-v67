// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA FÊTE DU ROBOT » (21 déc.) — src/ecrans/FeteVente.jsx, règles src/feteVente.js.
//  Julien : « Oui on garde la fête du robot, fait une belle animation, je le vois bien tourner en rond comme ça autour de
//  l'écran. Et après exploser tu vois en confetti. »
//  Des ventes Vinted INVENTÉES, à la forme réelle (`harvest_{uid}_orders_sold`, `harvest_{uid}_txn_{tx}` lue par `meta->>`),
//  aucune donnée réelle. Vrai `dist/`, 390 px tactile et 1512 px, sombre.
//   N  deux ventes PROUVÉES neuves (transaction à un état de commande) ⇒ UNE fête, « +2 ventes », jouée UNE fois (le compteur
//      reste à 1), couche sans toucher (`pointer-events: none`), le robot fait le tour (il passe par les quatre bords),
//      le mémo synchronisé `vrm_ventes_fetees` porte les deux annonces ;
//   R  rechargement de la page, PUIS un autre appareil (contexte neuf, la base porte le mémo) ⇒ aucune fête ;
//   U  une vente récente NON prouvée (conversation : état vide ; vente sans transaction) ⇒ aucune fête ;
//   M  mouvement réduit ⇒ ni tour ni confettis (pas de canvas), le robot « bien » immobile + l'étiquette, parti avant 3 s ;
//   F  premier lancement (aucun mémo) ⇒ aucune fête, le mémo naît (`depart`).
//  Les règles PURES sont rejouées sous mutation à chaque passage (chaque mutation doit rendre la suite rouge) ; `--prouve` : elles seules. `SHOTS=dossier` : une bande
//  d'images de la fête (390 et 1512) à REGARDER (§6.2). Réglages : `LARGEURS`, `CAS`, `BANC_DIST`.
//  Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_PORT = process.env.BANC_PORT || String(26000 + Math.floor(Math.random() * 500));
const path = require('path'), fs = require('fs'), os = require('os');
const R = path.join(__dirname, '..', '..');
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const CAS = liste('CAS', 'N,U,M,F');   // R se joue DANS N (rechargement, puis autre appareil)
const SHOTS = process.env.SHOTS || '';

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 500) : ''}`); };
const now = Date.now(), iso = (j) => new Date(now - j * 86400000).toISOString();

// ── LES RÈGLES PURES (et leurs mutations) ───────────────────────────────────
async function regles(src) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fete-regles-'));
  fs.writeFileSync(path.join(tmp, 'feteVente.mjs'), src);
  const m = await import(path.join(tmp, 'feteVente.mjs') + '?' + Math.random());
  fs.rmSync(tmp, { recursive: true, force: true });
  const H = 3600000, T = now;
  const memo = { depart: T - 86400000, vues: {} };
  const out = [];
  const t = (bon, quoi) => out.push([!!bon, quoi]);
  const paires = [{ tx: '1', uid: '111', item: '501' }, { tx: '2', uid: '111', item: '502' }];
  const ventes = [{ transaction_id: 1, date: new Date(T - H).toISOString() }, { transaction_id: 2, date: new Date(T - 2 * H).toISOString() }, { transaction_id: 3, date: new Date(T - H).toISOString() }];
  const c = m.candidatsVinted(paires, ventes);
  t(c.length === 2 && c[0].cle === 'vinted:501' && c[0].t === T - H, 'candidats : les paires prouvées, datées par LEUR transaction');
  t(!m.candidatsVinted(paires, ventes).some((x) => x.cle === 'vinted:3'), 'une vente sans preuve n’est pas candidate');
  t(m.ventesAFeter(m.candidatsVinted([{ tx: '4', uid: '111', item: '504' }], [{ transaction_id: 4, date: '' }]), memo, { maintenant: T }).length === 0, 'une vente prouvée SANS date de vente ⇒ rien');
  t(JSON.stringify(m.ventesAFeter(c, memo, { maintenant: T })) === '["vinted:501","vinted:502"]', 'deux ventes neuves ⇒ les deux, la plus récente d’abord');
  t(m.ventesAFeter(c, null, { maintenant: T }).length === 0, 'premier lancement (aucun mémo) ⇒ rien');
  t(m.ventesAFeter(c, { depart: T - 30 * 60000, vues: {} }, { maintenant: T }).length === 0, 'vendue AVANT la naissance du mémo ⇒ rien');
  t(m.ventesAFeter(c, { depart: T - 86400000, vues: { 'vinted:501': T - 60000 } }, { maintenant: T }).join() === 'vinted:502', 'déjà fêtée ⇒ jamais rejouée');
  t(m.ventesAFeter(c, memo, { maintenant: T, montrees: { 'vinted:502': T } }).join() === 'vinted:501', 'déjà montrée par la feuille « Nouvelle vente » ⇒ pas fêtée');
  t(m.ventesAFeter([{ cle: 'vinted:9', t: 0 }], memo, { maintenant: T }).length === 0, 'sans date ⇒ rien (« pas su » ne vaut pas « nouvelle »)');
  t(m.ventesAFeter([{ cle: 'vinted:9', t: T - 4 * 86400000 }], { depart: T - 9 * 86400000, vues: {} }, { maintenant: T }).length === 0, 'hors de la fenêtre ⇒ rien');
  const mm = m.marquerFetees(memo, ['vinted:501'], T);
  t(mm.depart === memo.depart && mm.vues['vinted:501'] === T, 'le mémo garde `depart` et range la vente');
  t(m.ventesAFeter(c, mm, { maintenant: T + 1000 }).join() === 'vinted:502', 'après marquage : la vente rangée ne revient pas');
  t(m.feteActive(null) === true && m.feteActive({ actif: false }) === false, 'réglage allumé par défaut, éteint seulement par SON choix');
  // Le tour : il passe par les quatre bords et revient au départ.
  const W = 390, Hh = 844, pts = Array.from({ length: 201 }, (_, i) => m.pointDuTour(i / 200, W, Hh, 40, 40));
  const bords = { haut: pts.some((p) => p.y <= 41), droite: pts.some((p) => p.x >= W - 41), bas: pts.some((p) => p.y >= Hh - 41), gauche: pts.some((p) => p.x <= 41) };
  t(Object.values(bords).every(Boolean) && Math.abs(pts[0].x - pts[200].x) < 1 && Math.abs(pts[0].y - pts[200].y) < 1, 'le tour longe les quatre bords et revient au départ');
  return out;
}
const MUTATIONS = [
  ['aucun mémo ⇒ tout fêter', 'if (!memoNe(memo)) return [];', 'if (!memoNe(memo)) memo = { depart: 1, vues: {} };'],
  ['déjà fêtée oubliée', 'if (vues[c.cle] || deja[c.cle]) continue;', 'if (deja[c.cle]) continue;'],
  ['la feuille ignorée', 'if (vues[c.cle] || deja[c.cle]) continue;', 'if (vues[c.cle]) continue;'],
  ['vendue avant le départ fêtée', 'if (t < depart || t > maintenant', 'if (t > maintenant'],
  ['vente sans date datée de maintenant', "if (Number.isFinite(t) && t > 0) dates.set(String(o.transaction_id), t);", 'dates.set(String(o.transaction_id), Number.isFinite(t) && t > 0 ? t : Date.now());'],
  ['date prise ailleurs', "out.push({ cle: `vinted:${item}`, t: dates.get(String(p.tx)) || 0, tx: String(p.tx) });", "out.push({ cle: `vinted:${item}`, t: Date.now(), tx: String(p.tx) });"],
  ['réglage ignoré', "export const feteActive = (reglage) => !(estObjet(reglage) && reglage.actif === false);", 'export const feteActive = () => true;'],
];

// ── LE RENDU ────────────────────────────────────────────────────────────────
const vente = (tx, statut, jours) => ({ transaction_id: tx, title: `Sneakers banc ${tx}`, price: { amount: '80.0', currency_code: 'EUR' }, status: statut, transaction_user_status: 'needs_action', date: iso(jours), photo: null });
const txn = (uid, tx, item, titre, jours) => ({ id: `harvest_${uid}_txn_${tx}`, data: { capturedAt: iso(jours), payload: { transaction: { id: tx, item_id: item, status: titre ? 230 : 1, status_title: titre, status_updated_at: iso(jours) } } } });
const ENVOYE = 'Bordereau envoyé au vendeur';
function jeu(cas, memo) {
  const main = { vrm_bienvenue_vue: { at: iso(0) }, vrm_visite_vue: { at: iso(0) }, vrm_numerotation: { version: 2, archive: 'B', coupure: '2026-10-09T00:00:00Z' } };
  if (memo) main.vrm_ventes_fetees = memo;
  const lignes = [{ id: 'main', data: main }, { id: 'harvest_222_orders_sold', data: { capturedAt: iso(0.01), payload: { my_orders: [] } } }];
  if (cas === 'U') {
    // Une conversation (état vide) et une vente sans transaction : rien n'est PROUVÉ.
    lignes.push({ id: 'harvest_111_orders_sold', data: { capturedAt: iso(0.01), payload: { my_orders: [vente(63000, ENVOYE, 0.04), vente(63001, ENVOYE, 0.05)] } } });
    lignes.push(txn('111', 63000, 52001, '', 0.04));
  } else {
    lignes.push({ id: 'harvest_111_orders_sold', data: { capturedAt: iso(0.01), payload: { my_orders: [vente(63000, ENVOYE, 0.04), vente(63001, ENVOYE, 0.06)] } } });
    lignes.push(txn('111', 63000, 52001, ENVOYE, 0.04), txn('111', 63001, 52002, ENVOYE, 0.06));
  }
  return lignes;
}
const MEMO_NE = () => ({ depart: now - 86400000, vues: {} });

const posRobot = (pg) => pg.evaluate(() => { const r = document.querySelector('.vrm-fete__robot'); if (!r) return null; const b = r.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: innerWidth, h: innerHeight }; }).catch(() => null);
async function bande(pg, nom) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  const imgs = [];
  const t0 = Date.now();
  while (Date.now() - t0 < 2700 && imgs.length < 40) {
    const p = await posRobot(pg);
    const b = await pg.screenshot({ type: 'jpeg', quality: 70 }).catch(() => null);
    if (b) imgs.push({ ms: Date.now() - t0, b64: b.toString('base64'), p });
  }
  fs.writeFileSync(path.join(SHOTS, nom + '.json'), JSON.stringify(imgs.map((i) => i.ms)));
  return imgs;
}
async function planche(nav, imgs, nom, W) {
  if (!SHOTS || !imgs || !imgs.length) return;
  const cols = W < 600 ? 8 : 4, larg = W < 600 ? 195 : 378;
  const html = `<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(${cols},${larg}px);gap:4px;padding:4px">${imgs.map((i) => `<figure style="margin:0;position:relative"><img src="data:image/jpeg;base64,${i.b64}" style="width:${larg}px;display:block"><figcaption style="position:absolute;left:4px;top:4px;font:600 12px system-ui;color:#fff;background:#0009;padding:2px 5px;border-radius:4px">${i.ms} ms</figcaption></figure>`).join('')}</body>`;
  const p = await nav.newPage({ viewport: { width: cols * (larg + 4) + 4, height: 400 } });
  await p.setContent(html); await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: true });
  await p.close();
}

// `VIDEO=dossier` + `CAS=V` : une VRAIE vidéo de la fête (recordVideo de Playwright, 390 tactile ×2 et 1512, sombre), recadrée
// sur la fête et rendue en .webm et .mp4 (ffmpeg, s'il est là).
async function video(NV, nav, W) {
  const dossier = process.env.VIDEO; fs.mkdirSync(dossier, { recursive: true });
  let t0 = 0;
  const avec = { newContext: async (o) => { const c = await nav.newContext({ ...o, recordVideo: { dir: dossier, size: W < 600 ? { width: 780, height: 1688 } : { width: 1512, height: 950 } } }); const np = c.newPage.bind(c); c.newPage = async () => { const p = await np(); t0 = Date.now(); return p; }; return c; } };
  const base = { lignes: jeu('N', MEMO_NE()), comptes: NV.JEU_COMPTES, ecritures: 0 };
  const o = await NV.ouvrir(avec, { W, sombre: true, base, tab: 'journee' });
  const vu = await o.pg.waitForFunction(() => Number(window.__vrmFetes) >= 1, null, { timeout: 30000, polling: 16 }).then(() => Date.now()).catch(() => 0);
  dit(!!vu, `[${W}px] V · la fête est filmée`);
  await o.pg.waitForTimeout(3000);
  const v = o.pg.video(); await o.ctx.close();
  const brut = v ? await v.path() : null; if (!brut || !vu) return;
  const nom = path.join(dossier, `fete-${W}-sombre`), debut = Math.max(0, (vu - t0) / 1000 - 0.6);
  fs.renameSync(brut, nom + '-brut.webm');
  const { spawnSync } = require('child_process');
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', debut.toFixed(2), '-i', nom + '-brut.webm', '-t', '3.4', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '30', '-an', nom + '.webm']);
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', debut.toFixed(2), '-i', nom + '-brut.webm', '-t', '3.4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', '-an', nom + '.mp4']);
  dit(fs.existsSync(nom + '.webm') || fs.existsSync(nom + '.mp4'), `[${W}px] V · vidéo rendue : ${nom}.mp4`);
}

async function cas1(NV, nav, W, cas, essai = 1) {
  if (cas === 'V') return video(NV, nav, W);
  const T = `[${W}px] ${cas}`;
  const memo = cas === 'F' ? null : MEMO_NE();
  const base = { lignes: jeu(cas, memo), comptes: NV.JEU_COMPTES, ecritures: 0 };
  const o = await NV.ouvrir(nav, { W, sombre: true, base, tab: 'journee' });
  const pg = o.pg;
  if (cas === 'M') await pg.emulateMedia({ reducedMotion: 'reduce' });
  // (21 déc.) `BANC_CPU=8` : la page ralentie (CDP), comme la CI chargée (3 bancs à la fois, swiftshader) — 5 à 7 images pendant le tour.
  if (Number(process.env.BANC_CPU) > 1) { const cdp = await pg.context().newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.BANC_CPU) }); }
  // Le relevé du tour, DANS la page, à chaque image (indépendant de la lenteur des captures).
  await pg.evaluate(() => { window.__fetePos = []; let vu = 0; const f = (now) => { const r = document.querySelector('.vrm-fete__robot'); if (r && getComputedStyle(r).opacity > 0.5) { const b = r.getBoundingClientRect(); window.__fetePos.push({ x: b.x + b.width / 2, y: b.y + b.height / 2, w: innerWidth, h: innerHeight }); }
    // Les confettis, lus SUR le canvas 450 ms après l'éclat : combien de pièces peintes, combien de vertes, jusqu'où elles descendent.
    const e = document.querySelector('[data-fete-etiquette="vue"]'), cv = document.querySelector('.vrm-fete__toile');
    // (21 déc., train app 3) Relevé à CHAQUE image de l'éclat (le plus peint, le plus bas, tout vert compté), plus une seule image à
    // 450 ms : sur la CI chargée (5 à 7 images par seconde) cette image tombait après le fondu ⇒ « 0 peint » (BANC_CPU=12 le rejoue).
    if (e && cv) { if (!vu) vu = now; try { const c = cv.getContext('2d'), d = c.getImageData(0, 0, cv.width, cv.height).data; let peints = 0, verts = 0, bas = 0; for (let i = 0; i < d.length; i += 16) { if (d[i + 3] < 40) continue; peints++; const R = d[i], G = d[i + 1], B = d[i + 2]; if (G > R + 35 && G > B + 25) verts++; const y = Math.floor(i / 4 / cv.width); if (y > bas) bas = y; }
      const a = window.__feteToile || { peints: 0, verts: 0, bas: 0, images: 0 }; window.__feteToile = { peints: Math.max(a.peints, peints), verts: a.verts + verts, bas: Math.max(a.bas, bas / cv.height), images: a.images + 1 }; } catch (x) { window.__feteToile = { erreur: String(x) }; } }
    requestAnimationFrame(f); }; requestAnimationFrame(f); }).catch(() => {});
  if (cas === 'N' || cas === 'M') {
    const vu = await pg.waitForFunction(() => Number(window.__vrmFetes) >= 1, null, { timeout: 30000 }).then(() => true).catch(() => false);
    dit(vu, `${T} · la fête part sur des ventes PROUVÉES neuves`, await pg.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 160)));
    if (vu) {
      const d = await pg.evaluate(() => { const c = document.querySelector('[data-fete-vente]'); if (!c) return null; const r = c.querySelector('.vrm-fete__robot'); const e = c.querySelector('.vrm-fete__etiquette');
        return { mode: c.getAttribute('data-fete-vente'), n: c.getAttribute('data-fete-n'), cles: c.getAttribute('data-fete-cles'), pe: getComputedStyle(c).pointerEvents, toile: !!c.querySelector('canvas'),
          attitude: (c.querySelector('[data-robot-attitude]') || {}).getAttribute ? c.querySelector('[data-robot-attitude]').getAttribute('data-robot-attitude') : null, etiquette: e ? e.textContent : '', tuile: e ? (() => { const cs = getComputedStyle(e); const m = (cs.backgroundColor.match(/[\d.]+/g) || []).map(Number); return { rayon: parseFloat(cs.borderTopLeftRadius) || 0, fond: cs.backgroundColor, clair: m.length >= 3 ? (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255 : 1, anneau: /(^|,)\s*(rgba?\([^)]*\)\s*)?0px 0px 0px [1-9]/.test(cs.boxShadow) }; })() : null, anims: [...c.querySelectorAll('*')].map((x) => getComputedStyle(x).animationName).filter((a) => a && a !== 'none') }; });
      dit(d && d.pe === 'none', `${T} · la couche ne prend aucun toucher`, JSON.stringify(d));
      dit(d && d.n === '2' && /vinted:52001/.test(d.cles) && /vinted:52002/.test(d.cles), `${T} · deux ventes ⇒ UNE fête, par identité d’annonce`, JSON.stringify(d));
      dit(d && /\+\s?2/.test(d.etiquette), `${T} · l’étiquette « +2 ventes »`, d && d.etiquette);
      // Une tuile, jamais une capsule blanche (21 déc.) : rayon ≤ 12 px, fond sombre en mode sombre, aucun anneau.
      dit(d && d.tuile && d.tuile.rayon <= 12 && d.tuile.clair < 0.35 && !d.tuile.anneau, `${T} · l’étiquette est une tuile (rayon ≤ 12, fond de surface en sombre, sans anneau)`, d && JSON.stringify(d.tuile));
      if (cas === 'N') {
        dit(d && d.mode === 'joue' && d.toile, `${T} · animée (tour + confettis sur canvas)`, JSON.stringify(d));
        // Le robot fait le tour : sa position relevée pendant ~1,3 s touche les quatre bords.
        const pos = []; const t0 = Date.now(); const imgs = SHOTS ? await bande(pg, `fete-${W}-sombre`) : null;
        if (!imgs) await pg.waitForTimeout(2200);
        // (30 déc.) Puis la FIN de la fête (la couche part ou passe en « sortie ») : un ÉTAT, jamais un délai. Sur la CI chargée (une
        // image toutes les 0,5 à 1 s) l'éclat n'avait parfois pas commencé au bout des 2,2 s : le relevé lu trop tôt valait null.
        await pg.waitForFunction(() => { const c = document.querySelector('[data-fete-vente]'); return !c || c.getAttribute('data-fete-etat') === 'sortie'; }, null, { timeout: 20000 }).catch(() => {});
        pos.push(...(await pg.evaluate(() => window.__fetePos || []).catch(() => [])));
        // (21 déc., train app 3) Le relevé suit les IMAGES peintes : sur la CI chargée (5 à 21 images en 1,25 s, un appareil en donne 75,
        // et le ressort rend le premier côté très rapide), un bord peut tomber entre deux images. Ce qui se juge toujours : CHAQUE
        // position relevée est sur la bande des bords (jamais au milieu de l'écran). Un bord pas vu alors que tout est sur la bande :
        // la scène est rejouée (2 fois au plus), puis « tour PAS JUGÉ » est dit — le CHEMIN reste jugé sans navigateur à chaque passage
        // (« le tour longe les quatre bords et revient au départ », règles et mutations).
        { const w = pos[0] ? pos[0].w : W, h = pos[0] ? pos[0].h : 844;
          const surBord = (p) => p.y < h * 0.15 || p.x > w * 0.85 || p.y > h * 0.85 || p.x < w * 0.15;
          const b = { haut: pos.some((p) => p.y < h * 0.15), droite: pos.some((p) => p.x > w * 0.85), bas: pos.some((p) => p.y > h * 0.85), gauche: pos.some((p) => p.x < w * 0.15) };
          const tous = b.haut && b.droite && b.bas && b.gauche, horsBord = pos.filter((p) => !surBord(p));
          dit(pos.length > 0 && !horsBord.length, `${T} · le robot longe les bords (aucune position au milieu de l’écran)`, JSON.stringify({ n: pos.length, horsBord: horsBord.slice(0, 4) }));
          if (!tous && pos.length && !horsBord.length && essai < 3) { console.log(`   ${T} · ${pos.length} images, bords vus ${JSON.stringify(b)} : machine trop chargée, scène rejouée (essai ${essai + 1})`); await o.ctx.close(); return cas1(NV, nav, W, cas, essai + 1); }
          if (!tous && pos.length && !horsBord.length) console.log(`   ~~ ${T} · tour PAS JUGÉ : ${pos.length} images, bords vus ${JSON.stringify(b)} (machine trop chargée) — le chemin reste jugé par les règles`);
          else dit(tous, `${T} · le robot fait le tour de l’écran (les quatre bords)`, JSON.stringify({ b, n: pos.length })); }
        await planche(nav, imgs, `fete-${W}-sombre`, W);
        const toile = await pg.evaluate(() => window.__feteToile || null).catch(() => null);
        dit(toile && toile.peints > 300 && toile.verts === 0, `${T} · l’éclat est peint, sans aucun vert (encre, ardoise, gris)`, JSON.stringify(toile));
        // L'étalement : le plus bas peint, sur toutes les images de l'éclat. L'app avance l'éclat au temps écoulé (21 déc.) : à 6 images
        // (BANC_CPU=12) il atteint 0,56–0,68 de l'écran ; l'ancien pas plafonné à 1/30 s restait à 0,10–0,13 (rouge). Sous 3 images, « pas su ».
        if (toile && !toile.erreur && toile.images < 3) console.log(`   ~~ ${T} · étalement PAS JUGÉ : ${toile.images} images pendant l’éclat (machine trop chargée) — ${JSON.stringify(toile)}`);
        else dit(toile && toile.bas > 0.38, `${T} · l’éclat s’étale sur la moitié haute de l’écran`, JSON.stringify(toile));
      } else {
        dit(d && d.mode === 'reduit' && !d.toile && d.attitude === 'bien' && !d.anims.length, `${T} · mouvement réduit : ni tour ni confettis, le robot « bien »`, JSON.stringify(d));
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.waitForTimeout(250); await pg.screenshot({ path: path.join(SHOTS, `fete-${W}-sombre-reduit.png`) }); }
        await pg.waitForTimeout(2600);
        dit(await pg.locator('[data-fete-vente]').count() === 0, `${T} · mouvement réduit : partie en ~1,5 s`);
      }
      await pg.waitForTimeout(cas === 'N' ? 6000 : 3000);
      const n = await pg.evaluate(() => Number(window.__vrmFetes) || 0);
      dit(n === 1, `${T} · jouée exactement une fois`, n);
      dit(await pg.locator('[data-fete-vente]').count() === 0, `${T} · la couche est partie`);
      await pg.waitForTimeout(2500);
      const m = ((base.lignes.find((x) => x.id === 'main') || {}).data || {}).vrm_ventes_fetees || null;
      dit(m && Number(m.vues && m.vues['vinted:52001']) > 0 && Number(m.vues['vinted:52002']) > 0, `${T} · le mémo synchronisé range les deux ventes`, JSON.stringify(m));
      if (cas === 'N') {
        // R (même appareil) : rechargement ⇒ rien.
        await pg.reload(); await pg.waitForTimeout(14000);
        const n2 = await pg.evaluate(() => Number(window.__vrmFetes) || 0);
        dit(n2 === 0 && await pg.locator('[data-fete-vente]').count() === 0, `R ${T} · rechargement ⇒ aucune fête`, n2);
        await o.ctx.close();
        // R (autre appareil) : contexte neuf, la base porte le mémo écrit ⇒ rien.
        const o2 = await NV.ouvrir(nav, { W, sombre: true, base, tab: 'journee' });
        await o2.pg.waitForTimeout(14000);
        const n3 = await o2.pg.evaluate(() => Number(window.__vrmFetes) || 0);
        dit(n3 === 0, `R ${T} · un autre appareil ⇒ aucune fête`, n3);
        dit(!o2.journal.erreurs.length, `R ${T} · aucune erreur JS`, o2.journal.erreurs.join(' ¦ '));
        await o2.ctx.close();
        dit(!o.journal.erreurs.length, `${T} · aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
        return;
      }
    }
  } else {
    await pg.waitForTimeout(14000);
    const n = await pg.evaluate(() => Number(window.__vrmFetes) || 0);
    dit(n === 0, `${T} · ${cas === 'U' ? 'ventes NON prouvées (conversation, sans transaction)' : 'premier lancement'} ⇒ aucune fête`, n);
    if (cas === 'F') {
      await pg.waitForTimeout(2500);
      const m = ((base.lignes.find((x) => x.id === 'main') || {}).data || {}).vrm_ventes_fetees || null;
      dit(m && Number(m.depart) > now - 60000, `${T} · le mémo naît (rien d’ancien fêté ensuite)`, JSON.stringify(m));
    }
  }
  dit(!o.journal.erreurs.length, `${T} · aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
}

(async () => {
  let SRC = null; try { SRC = fs.readFileSync(path.join(R, 'src', 'feteVente.js'), 'utf8'); } catch (_) { SRC = null; }
  if (SRC === null) dit(false, 'règles · src/feteVente.js est absent (le code d’avant la fête)');
  else for (const [bon, quoi] of await regles(SRC)) dit(bon, 'règles · ' + quoi);
  // Les mutations des règles tournent à CHAQUE passage (≈ 1 s) ; `--prouve` s'arrête après elles (sans navigateur).
  if (SRC !== null) {
    let tenues = 0;
    for (const [nom, avant, apres] of MUTATIONS) {
      if (!SRC.includes(avant)) { dit(false, `mutation « ${nom} » : texte introuvable`); continue; }
      let rouge = false; try { rouge = (await regles(SRC.replace(avant, apres))).some(([b]) => !b); } catch (_) { rouge = true; }
      dit(rouge, `mutation « ${nom} » ⇒ la suite rougit`); if (rouge) tenues++;
    }
    console.log(`fete-vente : ${tenues}/${MUTATIONS.length} mutations des règles prises`);
    if (process.argv.includes('--prouve')) process.exit(ko ? 1 : 0);
  }
  const NV = require('./nouveau-vendeur.cjs');
  const { chromium } = require(path.join(R, 'node_modules', 'playwright'));
  await new Promise((okk) => NV.srv.listen(NV.PORT, okk));
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of LARGEURS) for (const cas of CAS) {
    try { await cas1(NV, nav, W, cas); } catch (e) { dit(false, `[${W}px] ${cas} · le banc a planté`, e && e.message); }
  }
  await nav.close(); try { NV.srv.close(); } catch (_) {}
  console.log(`fete-vente : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
