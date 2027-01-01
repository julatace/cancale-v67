// ═══════════════════════════════════════════════════════════════════════════
// BANC : LE DÉLAI EN ANNEAU (17 déc. 2026, lot anneau-delai) — node scripts/bancs/anneau-delai.cjs, après `npm run build`
// ═══════════════════════════════════════════════════════════════════════════
// Julien (17 déc.) : « la date limite de retrait comme ça ». (21 déc.) « comme dans Kops, un rond qui se remplit de plus en plus en
// fonction de la date d'expiration », « pour les achats et pour les ventes, pour les délais d'expédition » : l'anneau SE REMPLIT
// de l'arrivée LUE au point (ou de la vente) jusqu'à la limite LUE ; vide = arrivé, plein = la limite ; « 3 j », puis « 5 h » ;
// neutre, l'accent seulement vers la fin ; ni vert ni rouge. Une limite de retrait estimée ou absente : aucun anneau, « Date limite
// pas sue ». Une limite d'envoi estimée (vente + 7 j) : pointillés, « ≈ », jamais pleine, jamais l'accent.
// Données INVENTÉES (le jeu de `nouveau-vendeur`, plus des colis et une vente sans bordereau). Le VRAI design. 390 tactile sombre,
// 1512 sombre, 390 clair. Exige, en lisant les data-* et le DESSIN (stroke-dashoffset rendu) :
//   A1 Achats « À retirer » : un anneau par colis COMPTÉ à la limite LUE (3), aucun pour l'estimée (« Date limite pas sue ») ni la
//      dépassée ;
//   A2 la part remplie = le temps écoulé de l'arrivée lue à la limite lue (fin du jour à Paris, ou SON heure), à 0,02 près, à trois
//      dates différentes (arrivé hier · il y a 4 j · limite dans 5 h) ; le DESSIN (dashoffset) suit la part ;
//   A3 « 3 j » au-delà d'un jour, « 5 h » le dernier jour ; près de la fin : l'accent et le gras ; avant : neutre ; aucune teinte ;
//   A4 la date n'est pas écrite deux fois ; le nom accessible la porte ; A5 aucun anneau sur la dépassée ;
//   V1 Ventes « À envoyer » : la vente au bordereau daté — anneau d'envoi, part = (maintenant − vente) / (limite lue − vente) ;
//   V2 la vente sans bordereau (limite ESTIMÉE vente + 7 j) : pointillés, « ≈ », part ≤ 0,85, jamais l'accent ;
//   G  rien ne déborde, l'anneau n'est pas coupé, aucune erreur ;
//   K  (21 déc., achats-design — « comme dans Kops ») Achats et Ventes : l'anneau GRAND (32–40 px), le temps restant écrit DEDANS.
// Aujourd'hui (design actuel, `n-v4-journee`) ne montre que le NOMBRE à envoyer, aucune date limite : rien à y contrôler (un contrôle
// qui ne peut pas échouer ne s'écrit pas). Ses rangées d'envoi d'avant (`data-v2-colis`) portent le même anneau si elles reviennent.
// `BANC_DIST=<dist d'avant>` : rouge (l'anneau d'avant se vidait).
'use strict';
// (31 déc.) Deux horloges posées, à l'heure de Paris : un jour ordinaire et le 1er janvier à 0 h 30 (la veille, en UTC). `jour()` est un jour de PARIS,
// comme la limite d'un vrai colis : à l'heure de la machine (UTC), « J+3 » n'était plus que J+2 à Paris entre 23 h et minuit.
require('./_deux-horloges.cjs')(__filename, { LARGEURS: '390' });
process.env.BANC_PORT = process.env.BANC_PORT || '10811';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const path = require('path'), fs = require('fs');
const NV = require('./nouveau-vendeur.cjs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer } = require('./_navigateur.cjs');
const SHOTS = process.env.SHOTS || '';

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d != null ? ' — ' + String(d).slice(0, 600) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).split('\n')[0].slice(0, 200)); } };

const now = Date.now(), iso = (j) => new Date(now - j * 864e5).toISOString();
const jour = (d) => { const x = new Date(now + d * 864e5); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const track = (carrier, suivi, code, lieu, extra) => ({ id: `email_track_${carrier}_${suivi}`, data: Object.assign({ type: 'suivi', carrier, suivi, status: 'available', statusLabel: 'Arrivé au point de retrait',
  subject: `Votre colis ${suivi} est disponible`, receivedAt: iso(1), emailAt: iso(1), arriveLe: iso(1), code, lieu, account: 'vendeuse_a' }, extra) });
const H = 3600e3;
const base = () => {
  const lignes = JSON.parse(JSON.stringify(NV.JEU_LIGNES)).filter((l) => !/^email_track_/.test(l.id));
  lignes.push(
    // A2, trois dates : arrivé hier (limite J+3) · arrivé il y a 4 j (limite J+1) · arrivé avant-hier, limite à SON heure, dans 5 h.
    track('chronopost', 'XA100000001FR', '310001', 'Tabac du Port, 1 Quai Gambetta, 35990 Cancale', { limite: jour(3) }),
    track('chronopost', 'XA100000002FR', '310002', 'Presse du Marché, 2 Place de la Victoire, 35990 Cancale', { limite: jour(1), arriveLe: iso(4), receivedAt: iso(4), emailAt: iso(4) }),
    track('vinted', 'VG100000005FR', '310005', 'Consigne de la Gare, 5 Rue de la Gare, 35400 Saint-Malo', { limite: jour(0), limiteAt: new Date(now + 5 * H - 20 * 60e3).toISOString(), arriveLe: iso(2), receivedAt: iso(2), emailAt: iso(2) }),
    track('mondialrelay', '50000003', '310003', 'Laverie du Moulin, 3 Rue du Moulin, 35400 Saint-Malo', { limite: null, arriveLe: iso(1), receivedAt: iso(1), emailAt: iso(1) }),
    track('chronopost', 'XA100000004FR', '310004', 'Épicerie Hier, 4 Rue Haute, 35990 Cancale', { limite: jour(-2), arriveLe: iso(5), receivedAt: iso(5), emailAt: iso(5) }),
  );
  // V2 : une vente à envoyer SANS bordereau (sa limite n'est qu'ESTIMÉE : vente + 7 j), vendue il y a 2 jours.
  const vs = lignes.find((l) => l.id === 'harvest_111_orders_sold');
  vs.data.payload.my_orders.push({ ...vs.data.payload.my_orders[0], transaction_id: 62077, title: 'Asics Gel-Kayano bleue taille 43', status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action', date: iso(2) });
  return { lignes, comptes: JSON.parse(JSON.stringify(NV.JEU_COMPTES)), ecritures: 0 };
};
const mesureAnneaux = (pg, sel) => pg.evaluate((sel) => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const teinte = (c) => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/.exec(c || ''); if (!m) return null; const [r, g, b] = m.slice(1, 4).map(Number); return { r, g, b, orange: r > 180 && g > 90 && g < 200 && b < 90 }; };
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--n-accent').trim();
  const sonde = document.createElement('span'); sonde.style.color = 'var(--n-accent)'; document.body.appendChild(sonde); const couleurAccent = getComputedStyle(sonde).color; sonde.remove();
  const out = [...document.querySelectorAll(sel)].filter(vis).map((a) => {
    const r = a.getBoundingClientRect();
    const rangee = a.closest('[data-av-rangee], [data-vn-num], [data-vn-rang], .n-rangee, tr, li') || a.parentElement;
    const rr = rangee.getBoundingClientRect();
    // Une garde d'écran en `display: contents` n'a pas de boîte (rect 0×0) : elle ne coupe rien, ses enfants coupent.
    const clip = []; for (let p = a.parentElement; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p); if (c.display !== 'contents' && (c.overflowX !== 'visible' || c.overflowY !== 'visible')) { const b = p.getBoundingClientRect(); if ((c.overflowX !== 'visible') && (r.left < b.left - 0.5 || r.right > b.right + 0.5)) clip.push(p.className || p.tagName); } }
    // L'accent se lit LÀ OÙ est l'anneau : la coque redéfinit `--n-accent` (sombre du téléphone : l'encre claire), une sonde
    // posée sur <body> lirait la valeur de la racine, pas celle que l'anneau reçoit.
    const sondeIci = document.createElement('span'); sondeIci.style.color = 'var(--n-accent)'; a.parentElement.appendChild(sondeIci); const accentIci = getComputedStyle(sondeIci).color; sondeIci.remove();
    const texte = (a.querySelector('.n-delai-texte') || {}).textContent || '';
    const nom = a.getAttribute('aria-label') || '';
    const dates = (nom.match(/\d{1,2}\s[^\s,]+\.?/g) || []);
    // La date ÉCRITE au plus une fois dans la rangée (l'anneau la porte dans son nom accessible, pas à l'écran).
    const txtRangee = (rangee.innerText || '').replace(texte, '');
    const reste = a.querySelector('.n-delai-reste'), piste = a.querySelector('.n-delai-piste');
    const rr2 = a.querySelector('.n-delai-remplit'); const R = rr2 ? Number(rr2.getAttribute('r')) : NaN; const off = rr2 ? parseFloat(getComputedStyle(rr2).strokeDashoffset) : NaN;
    // (21 déc., achats-design — « comme dans Kops ») l'anneau GRAND : sa boîte, et le temps restant DEDANS (la boîte du texte dans celle de l'anneau).
    // (le DESSIN, pas le span qui porte l'anneau ET son texte : un « 3 j » écrit à côté du petit rond est dans le span, pas dans le cercle)
    const tb = (a.querySelector('.n-delai-texte') || a).getBoundingClientRect(), sv = (a.querySelector('svg') || a).getBoundingClientRect();
    const dedans = tb.left >= sv.left - 0.5 && tb.right <= sv.right + 0.5 && tb.top >= sv.top - 0.5 && tb.bottom <= sv.bottom + 0.5;
    const rogne = [...a.querySelectorAll('.n-delai-texte, .n-delai-texte *')].some((t) => t.scrollWidth > t.clientWidth + 1 && getComputedStyle(t).overflowX !== 'visible');
    return { taille: a.getAttribute('data-anneau-taille') || '', dedans, rogne, sw: Math.round(sv.width), sh: Math.round(sv.height), part: Number(a.getAttribute('data-anneau-part')), dessin: Number.isFinite(off) && R > 0 ? 1 - off / (2 * Math.PI * R) : null, heures: a.getAttribute('data-anneau-heures'), fin: a.getAttribute('data-anneau-fin') === '1', teinteAttr: a.getAttribute('data-anneau-teinte'), debut: a.getAttribute('data-anneau-debut'), jours: a.getAttribute('data-anneau-jours'), source: a.getAttribute('data-anneau-source'), sorte: a.getAttribute('data-anneau-sorte'), presse: a.classList.contains('is-presse'),
      texte, nom, couleur: getComputedStyle(a).color, gras: Number(getComputedStyle(a.querySelector('.n-delai-texte') || a).fontWeight), teinte: teinte(getComputedStyle(a).color),
      pointilles: !!(piste && piste.getAttribute('stroke-dasharray') && reste && reste.getAttribute('stroke-dasharray') === piste.getAttribute('stroke-dasharray')),
      coupe: clip.slice(0, 3), dansEcran: r.left >= -0.5 && r.right <= innerWidth + 0.5, dansRangee: r.left >= rr.left - 0.5 && r.right <= rr.right + 0.5,
      dateDeux: dates.some((d) => txtRangee.split(d.replace(/\.$/, '')).length - 1 >= 2), cle: a.getAttribute('data-av-anneau') || '', accentIci, w: Math.round(r.width), h: Math.round(r.height) };
  });
  return { anneaux: out, accent, couleurAccent, deborde: document.documentElement.scrollWidth > innerWidth + 1 };
}, sel);

let LE;
(async () => {
  LE = await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'api', '_lib', 'limite-envoi.js')).href);
  await new Promise((r) => NV.srv.listen(NV.PORT, r));
  const nav = await lancer(PW, { executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const [W, sombre] of [[390, true], [1512, true], [390, false]].filter(([w]) => !process.env.LARGEURS || process.env.LARGEURS.split(',').includes(String(w)))) {
      const T = `[${W} ${sombre ? 'sombre' : 'clair'}]`;
      console.log(`\n── ${T}`);
      const o = await NV.ouvrir(nav, { W, sombre, base: base(), tab: 'achats' });
      const { pg, journal } = o;
      await essaie(`${T} Achats`, async () => {
        await pg.waitForFunction(() => document.querySelectorAll('[data-av-rangee]').length >= 3, null, { timeout: 25000 }).catch(() => {});
        await pg.waitForTimeout(2500);
        const m = await mesureAnneaux(pg, '[data-av-anneau]');
        const rangees = await pg.evaluate(() => [...document.querySelectorAll('[data-av-rangee]')].filter((e) => e.getClientRects().length).map((e) => ({ cle: e.getAttribute('data-av-rangee'), compte: e.getAttribute('data-av-compte'), code: e.getAttribute('data-av-rangee-code'), anneau: !!e.querySelector('[data-av-anneau]'), texte: (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 200) })));
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); const a = await pg.$('[data-av-anneau]'); if (a) await a.scrollIntoViewIfNeeded().catch(() => {}); await pg.screenshot({ path: path.join(SHOTS, `anneau-achats-${W}-${sombre ? 'sombre' : 'clair'}.png`) }); }
        const A = m.anneaux;
        const par = (code) => A.find((x) => (rangees.find((r) => r.code === code) || {}).cle && x.cle === (rangees.find((r) => r.code === code) || {}).cle) || null;
        const a1 = par('310001'), a2 = par('310002'), a5 = par('310005');
        dit(A.length === 3 && a1 && a2 && a5, `${T} A1 un anneau par colis compté à la limite LUE (3) — ni l'estimée ni la dépassée`, JSON.stringify({ A: A.map((x) => [x.cle, x.part, x.texte]), rangees }));
        const est = rangees.find((r) => r.code === '310003');
        // (22 déc.) « Date limite pas sue » est devenu « Jusqu’au — » ; (23 déc.) l'arrivée lue donne l'estimation « Vers le … » (case « ≈ »).
        // La règle jugée reste la même : une date ESTIMÉE n'a jamais l'anneau d'une date lue, ni « Jusqu’au <date> ».
        dit(!!est && !est.anneau && (/Date limite pas sue|Jusqu.au —|Vers le \S+/.test(est.texte || '')) && !/Jusqu.au [^—]/.test(est.texte || ''), `${T} A1 l'estimée : aucun anneau, « Vers le … » ou « Jusqu’au — », jamais une date sûre`, JSON.stringify(est));
        // La part attendue : (maintenant − arrivée lue) / (limite lue − arrivée lue) ; la limite d'un jour seul = la fin du jour à Paris.
        const t0 = Date.now();
        const attendu = (arrJ, finMs) => (t0 - (now - arrJ * 864e5)) / (finMs - (now - arrJ * 864e5));
        const cas = [[a1, attendu(1, LE.finDuJourParis(jour(3))), 'arrivé hier, limite J+3'], [a2, attendu(4, LE.finDuJourParis(jour(1))), 'arrivé il y a 4 j, limite J+1'], [a5, attendu(2, now + 5 * H - 20 * 60e3), 'limite dans 5 h']];
        dit(cas.every(([x, e]) => x && Math.abs(x.part - e) <= 0.02 && x.debut === 'arrivee'), `${T} A2 la part remplie = le temps écoulé depuis l'arrivée lue (3 dates, à 0,02 près)`, JSON.stringify(cas.map(([x, e, q]) => [q, x && x.part, +e.toFixed(3), x && x.debut])));
        dit(cas.every(([x]) => x && x.dessin != null && Math.abs(x.dessin - x.part) <= 0.03), `${T} A2 le DESSIN suit la part (stroke-dashoffset rendu, après le remplissage)`, JSON.stringify(cas.map(([x, , q]) => [q, x && x.part, x && x.dessin])));
        dit(!!a1 && /^3\s?j$/.test(a1.texte.trim()) && !!a5 && /^5\s?h$/.test(a5.texte.trim()) && a5.heures === '5', `${T} A3 « 3 j » au-delà d'un jour, « 5 h » le dernier jour`, JSON.stringify([a1 && a1.texte, a5 && a5.texte]));
        const fins = A.filter((x) => x.fin), pasFin = A.filter((x) => !x.fin);
        dit(fins.length >= 2 && fins.every((x) => x.presse && x.gras >= 700 && x.couleur === x.accentIci) && pasFin.length >= 1 && pasFin.every((x) => !x.presse && x.couleur !== x.accentIci) && A.every((x) => x.teinteAttr == null && !(x.teinte && x.teinte.orange)),
          `${T} A3 près de la fin : l'accent et le gras ; avant : neutre ; aucune teinte (ni vert, ni rouge, ni orange)`, JSON.stringify(A.map((x) => [x.texte, x.fin, x.couleur, x.accentIci, x.teinteAttr])));
        dit(A.length > 0 && A.every((x) => x.nom && !/—/.test(x.nom) && !x.dateDeux), `${T} A4 la date n'est pas écrite deux fois ; le nom accessible la porte`, JSON.stringify(A.map((x) => [x.nom, x.dateDeux])));
        const verif = rangees.filter((r) => r.code === '310004');
        dit(verif.every((r) => !r.anneau) && !A.some((x) => /XA100000004FR/.test(x.cle)), `${T} A5 le colis à la date dépassée : aucun anneau`, JSON.stringify(verif));
        dit(!m.deborde && A.every((x) => x.dansEcran && x.dansRangee && !x.coupe.length && x.w >= 15), `${T} G Achats : rien ne déborde, l'anneau n'est pas coupé`, JSON.stringify(A.map((x) => [x.texte, x.w, x.dansEcran, x.dansRangee, x.coupe])));
        // K (21 déc., achats-design) « comme dans Kops » : l'anneau de 32 à 40 px, le temps restant écrit DEDANS, jamais rogné.
        dit(A.length > 0 && A.every((x) => x.taille === 'grand' && x.sw >= 32 && x.sw <= 40 && x.sh >= 32 && x.dedans && !x.rogne), `${T} K Achats : l'anneau grand (32–40 px), le temps restant dedans`, JSON.stringify(A.map((x) => [x.texte, x.taille, x.sw, x.sh, x.dedans, x.rogne])));
      });
      await essaie(`${T} Ventes`, async () => {
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=cat_ventes' })));
        await pg.waitForFunction(() => document.querySelector('[data-vt-anneau]'), null, { timeout: 20000 }).catch(() => {});
        await pg.waitForTimeout(2000);
        const m = await mesureAnneaux(pg, '[data-vt-anneau]');
        if (SHOTS) { const a = await pg.$('[data-vt-anneau]'); if (a) await a.scrollIntoViewIfNeeded().catch(() => {}); await pg.screenshot({ path: path.join(SHOTS, `anneau-ventes-${W}-${sombre ? 'sombre' : 'clair'}.png`) }); }
        const A = m.anneaux;
        const lue = A.find((x) => x.source === 'lue'), est = A.find((x) => x.source === 'estimee');
        // La vente 62000 : vendue il y a 0,3 j ; la limite LUE du bordereau = J+3 à 10 h (Paris). Part attendue = écoulé / total.
        const fin = LE.lireDateLimite(new Date(now + 3 * 86400000).toLocaleDateString('fr-FR') + ' 10 h 00').at;
        const vente = now - 0.3 * 864e5; const e = (Date.now() - vente) / (fin - vente);
        dit(A.every((x) => x.sorte === 'envoi') && !!lue && Math.abs(lue.part - e) <= 0.02 && lue.dessin != null && Math.abs(lue.dessin - lue.part) <= 0.03 && /^\d+\s?j$/.test(lue.texte.trim()),
          `${T} V1 À envoyer : l'anneau se remplit de la vente à la limite LUE (part ${lue ? lue.part : '—'} ≈ ${e.toFixed(3)})`, JSON.stringify(A));
        // V2 : vendue il y a 2 j, limite ESTIMÉE (fin du jour vente + 7, Paris) : pointillés, « ≈ », jamais pleine, jamais l'accent.
        dit(!!est && est.pointilles && /^≈/.test(est.texte.trim()) && est.part > 0.15 && est.part <= 0.85 && !est.fin && !est.presse, `${T} V2 la limite estimée : pointillés, « ≈ », jamais pleine ni l'accent`, JSON.stringify(est));
        dit(!m.deborde && A.every((x) => x.dansEcran && !x.coupe.length && !x.dateDeux), `${T} G Ventes : rien ne déborde, l'anneau n'est pas coupé, la date pas deux fois`, JSON.stringify(A.map((x) => [x.jours, x.coupe, x.dateDeux])));
        dit(A.length > 0 && A.every((x) => x.taille === 'grand' && x.sw >= 32 && x.sw <= 40 && x.sh >= 32 && x.dedans && !x.rogne), `${T} K Ventes « À envoyer » : l'anneau grand (32–40 px), le temps restant dedans`, JSON.stringify(A.map((x) => [x.texte, x.taille, x.sw, x.sh, x.dedans, x.rogne])));
      });
      dit(!journal.erreurs.length, `${T} aucune erreur de page`, journal.erreurs.join(' | '));
      await o.ctx.close();
    }
  } finally { await nav.close(); NV.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} anneau-delai : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
