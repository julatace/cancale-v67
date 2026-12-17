// ═══════════════════════════════════════════════════════════════════════════
// BANC : LE DÉLAI EN ANNEAU (17 déc. 2026, lot anneau-delai) — node scripts/bancs/anneau-delai.cjs, après `npm run build`
// ═══════════════════════════════════════════════════════════════════════════
// Julien (capture d'une autre app) : « la date limite de retrait comme ça ». Ses choix : un petit anneau gris qui se vide et
// « 4 j » à côté ; l'accent ardoise et le gras à 1 jour ou moins (jamais d'orange) ; une date seulement ESTIMÉE : pointillés + « ≈ ».
// Données INVENTÉES (le jeu de `nouveau-vendeur`, plus trois colis à retirer et une vente à envoyer sans date lue). Le VRAI
// design (`BANC_DESIGN_V2=defaut`). 390 tactile sombre et 1512 sombre (+ 390 clair). Exige, en lisant les data-* rendus :
//   A1 Achats « À retirer » : un anneau par colis COMPTÉ dont l'échéance est sue — 3 j lue, 1 j lue PRESSÉE, ≈ estimée ;
//   A2 jours = ceux de la règle (`echeanceColis`) : 3, 1 ; l'estimée porte `data-anneau-source="estimee"` et des pointillés ;
//   A3 à 1 jour ou moins : `is-presse`, couleur = l'accent (jamais orange : teinte rouge-jaune refusée), gras ≥ 700 ;
//   A4 la date n'est pas écrite deux fois sur la rangée (l'anneau remplace « jusqu'au … ») ; le nom accessible porte la date ;
//   A5 un colis « à vérifier » (date dépassée) n'a PAS d'anneau (pas de faux délai) ;
//   V1 Ventes « À envoyer » : la vente au bordereau daté porte un anneau `data-anneau-sorte="envoi"`, source lue ;
//   V1 aussi à 1512 : la colonne « Date limite » du tableau porte l'anneau sur sa 2e ligne (à la place de « dans N j ») ;
//   G  rien ne déborde, l'anneau n'est pas coupé en largeur (sa boîte entière dans l'écran et dans sa rangée), aucune erreur.
// `BANC_DIST=<dist d'avant>` : rouge (aucun anneau).
'use strict';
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
const base = () => {
  const lignes = JSON.parse(JSON.stringify(NV.JEU_LIGNES)).filter((l) => !/^email_track_/.test(l.id));
  lignes.push(
    track('chronopost', 'XA100000001FR', '310001', 'Tabac du Port, 1 Quai Gambetta, 35260 Cancale', { limite: jour(3) }),
    track('chronopost', 'XA100000002FR', '310002', 'Presse du Marché, 2 Place de la Victoire, 35260 Cancale', { limite: jour(1) }),
    track('mondialrelay', '50000003', '310003', 'Laverie du Moulin, 3 Rue du Moulin, 35400 Saint-Malo', { limite: null, arriveLe: iso(1), receivedAt: iso(1), emailAt: iso(1) }),
    track('chronopost', 'XA100000004FR', '310004', 'Épicerie Hier, 4 Rue Haute, 35260 Cancale', { limite: jour(-2), arriveLe: iso(5), receivedAt: iso(5), emailAt: iso(5) }),
  );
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
    return { jours: a.getAttribute('data-anneau-jours'), source: a.getAttribute('data-anneau-source'), sorte: a.getAttribute('data-anneau-sorte'), presse: a.classList.contains('is-presse'),
      texte, nom, couleur: getComputedStyle(a).color, gras: Number(getComputedStyle(a.querySelector('.n-delai-texte') || a).fontWeight), teinte: teinte(getComputedStyle(a).color),
      pointilles: !!(piste && piste.getAttribute('stroke-dasharray') && reste && reste.getAttribute('stroke-dasharray') === piste.getAttribute('stroke-dasharray')),
      coupe: clip.slice(0, 3), dansEcran: r.left >= -0.5 && r.right <= innerWidth + 0.5, dansRangee: r.left >= rr.left - 0.5 && r.right <= rr.right + 0.5,
      dateDeux: dates.some((d) => txtRangee.split(d.replace(/\.$/, '')).length - 1 >= 2), cle: a.getAttribute('data-av-anneau') || '', accentIci, w: Math.round(r.width), h: Math.round(r.height) };
  });
  return { anneaux: out, accent, couleurAccent, deborde: document.documentElement.scrollWidth > innerWidth + 1 };
}, sel);

(async () => {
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
        const rangees = await pg.evaluate(() => [...document.querySelectorAll('[data-av-rangee]')].filter((e) => e.getClientRects().length).map((e) => ({ cle: e.getAttribute('data-av-rangee'), compte: e.getAttribute('data-av-compte'), code: e.getAttribute('data-av-rangee-code'), anneau: !!e.querySelector('[data-av-anneau]') })));
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); const a = await pg.$('[data-av-anneau]'); if (a) await a.scrollIntoViewIfNeeded().catch(() => {}); await pg.screenshot({ path: path.join(SHOTS, `anneau-achats-${W}-${sombre ? 'sombre' : 'clair'}.png`) }); }
        const A = m.anneaux;
        const j = A.map((x) => x.jours + ':' + x.source).sort();
        dit(A.length >= 3, `${T} A1 un anneau par colis compté à l'échéance sue (≥ 3)`, JSON.stringify({ j, rangees }));
        dit(j.includes('3:lue') && j.includes('1:lue') && A.some((x) => x.source === 'estimee'), `${T} A2 les jours de la règle : 3 j et 1 j lus, une estimée`, JSON.stringify(j));
        const est = A.filter((x) => x.source === 'estimee');
        dit(est.length > 0 && est.every((x) => x.pointilles && /^≈/.test(x.texte.trim())), `${T} A2 l'estimée : pointillés et « ≈ »`, JSON.stringify(est));
        const p = A.filter((x) => Number(x.jours) <= 1), np = A.filter((x) => Number(x.jours) > 1);
        dit(p.length > 0 && p.every((x) => x.presse && x.gras >= 700 && x.couleur === x.accentIci && !(x.teinte && x.teinte.orange)) && np.every((x) => !x.presse && x.couleur !== x.accentIci),
          `${T} A3 à 1 jour ou moins : l'accent (${(A.find((x) => x.accentIci) || {}).accentIci || m.couleurAccent}) et le gras ; au-delà, gris ; jamais d'orange`, JSON.stringify({ p, np: np.map((x) => [x.jours, x.couleur, x.presse]) }));
        dit(A.length > 0 && A.every((x) => x.nom && !/—/.test(x.nom) && !x.dateDeux), `${T} A4 la date n'est pas écrite deux fois ; le nom accessible la porte`, JSON.stringify(A.map((x) => [x.nom, x.dateDeux])));
        // Le colis à la date DÉPASSÉE est « à vérifier » (replié sous « 1 colis à vérifier ») : ni sa rangée ni aucun anneau ne le porte.
        const verif = rangees.filter((r) => r.code === '310004');
        dit(A.length === 3 && !A.some((x) => /XA100000004FR/.test(x.cle)) && verif.every((r) => !r.anneau) && A.every((x) => Number(x.jours) >= 0), `${T} A5 le colis à la date dépassée : aucun anneau (3 anneaux, pas 4)`, JSON.stringify({ verif, cles: A.map((x) => x.cle) }));
        dit(!m.deborde && A.every((x) => x.dansEcran && x.dansRangee && !x.coupe.length && x.w >= 15), `${T} G Achats : rien ne déborde, l'anneau n'est pas coupé`, JSON.stringify(A.map((x) => [x.jours, x.w, x.dansEcran, x.dansRangee, x.coupe])));
      });
      await essaie(`${T} Ventes`, async () => {
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=cat_ventes' })));
        await pg.waitForFunction(() => document.querySelector('[data-vt-anneau]'), null, { timeout: 20000 }).catch(() => {});
        await pg.waitForTimeout(2000);
        const m = await mesureAnneaux(pg, '[data-vt-anneau]');
        if (SHOTS) { const a = await pg.$('[data-vt-anneau]'); if (a) await a.scrollIntoViewIfNeeded().catch(() => {}); await pg.screenshot({ path: path.join(SHOTS, `anneau-ventes-${W}-${sombre ? 'sombre' : 'clair'}.png`) }); }
        const A = m.anneaux;
        dit(A.length >= 1 && A.every((x) => x.sorte === 'envoi') && A.some((x) => x.source === 'lue' && Number(x.jours) >= 2 && Number(x.jours) <= 3), `${T} V1 À envoyer : l'anneau du bordereau daté (lue, 2 à 3 j)`, JSON.stringify(A));
        dit(!m.deborde && A.every((x) => x.dansEcran && !x.coupe.length && !x.dateDeux), `${T} G Ventes : rien ne déborde, l'anneau n'est pas coupé, la date pas deux fois`, JSON.stringify(A.map((x) => [x.jours, x.coupe, x.dateDeux])));
      });
      dit(!journal.erreurs.length, `${T} aucune erreur de page`, journal.erreurs.join(' | '));
      await o.ctx.close();
    }
  } finally { await nav.close(); NV.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} anneau-delai : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
