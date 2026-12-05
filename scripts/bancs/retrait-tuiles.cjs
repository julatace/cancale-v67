require('./_porte-banc.cjs');
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « À RETIRER » EN TUILES + BARRE DE GARDE (3 déc. 2026). Julien : « améliorer les codes de retrait, faire une barre de
//  progression, c'est plus beau que du gros texte, je veux aussi que ça soit plus petit et plus carré ».
//  Achats · À retirer RENDU sur une base INVENTÉE (la forme de retrait-point-c : e-mails de suivi, achats reliés par le n° de
//  suivi), 390 tactile et 1512, clair et sombre. Mesures RENDUES (data-* et géométrie, jamais un libellé) :
//    T1 une TUILE par point qui a un colis : presque carrée (|l − h| ≤ 15 %), rayon ≥ 20 ; DEUX par rangée à 390, 4 à 5 à 1512 ;
//    T2 le code dans la tuile en chasse fixe, 15 à 21 px (lisible, pas énorme) ; le nom du point sur UNE ligne ;
//    T3 la barre REMPLIE d'après les deux dates LUES : part écoulée = (maintenant − arrivée) / (fin du jour limite − arrivée),
//       ± 3 points (calculée ICI, dans node, depuis la base — jamais relue de l'app) ;
//    T4 le DERNIER jour (limite lue = aujourd'hui) : barre pleine (100 % écoulé), phrase en gras (≥ 700) ;
//    T5 date limite PAS lue : aucune barre (ni piste ni remplissage), la phrase grise seule ;
//    T6 un point dont le seul colis a passé sa limite (« à vérifier », hors du compte) : étiquettes grises « à vérifier » et
//       « pas compté », « délai dépassé » sans barre (jamais « date limite inconnue ») ; jamais caché ;
//    T7 plus de longues lignes d'horaires ni d'adresse sur la tuile ; toucher la tuile ouvre le DÉTAIL (la carte du point, ses
//       colis avec leurs codes) ;
//    T8 aucun orange ni ambre calculé dans les tuiles ; aucune erreur de page.
//  (3 déc. soir) Les bandes (proposition B) sont le défaut : ce banc pose la variante « tuiles » (gardée pour comparer).
//  Rouge sur main : aucune tuile (`data-rp-tuile`) n'y existe. « Un banc ne meurt pas, il rapporte. »
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { ouvrir, base, srv, PORT, chromium } = require('./design-passe.cjs');
const SHOTS = process.env.SHOTS || process.env.BANC_SHOTS || path.join(os.tmpdir(), 'banc-retrait-tuiles');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const attendre = async (pg, f, ms = 60000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const J = 86400000, H = 3600000;
const T0 = Date.now();
const iso = (ms) => new Date(T0 + ms).toISOString();
const jourParis = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
// Les colis INVENTÉS : arrivée lue il y a `arrH` heures, limite lue dans `jours` jours (null = pas de limite dans l'e-mail).
const COLIS = [
  { suivi: 'XW800000001TS', carrier: 'chronopost', code: '978216', lieu: 'RELAIS DU MARCHE, 12 RUE DES LILAS, 35000 RENNES', jours: 4, arrH: 30, tx: 99200011, titre: 'Paire banc A taille 42' },
  { suivi: 'XW800000002TS', carrier: 'chronopost', code: 'AB12CD34EF', lieu: 'RELAIS DU MARCHE, 12 RUE DES LILAS, 35000 RENNES', jours: 4, arrH: 30, tx: 99200012, titre: 'Paire banc B taille 40' },
  { suivi: '87200011', carrier: 'mondialrelay', code: '4521', lieu: 'TABAC DE LA GARE, 3 RUE EXEMPLE, 22100 DINAN', jours: 2, arrH: 50, tx: 99200013, titre: 'Paire banc C taille 43' },
  { suivi: '87200033', carrier: 'mondialrelay', code: '3141', lieu: 'BAR DU DERNIER JOUR, 9 RUE BANC, 56000 VANNES', jours: 0, arrH: 120, tx: 99200017, titre: 'Paire banc D taille 41' },
  { suivi: '87200044', carrier: 'mondialrelay', code: '2718', lieu: 'EPICERIE SANS DATE, 4 RUE BANC, 44000 NANTES', jours: null, arrH: 6, tx: 99200018, titre: 'Paire banc E taille 44' },
  { suivi: '87200022', carrier: 'mondialrelay', code: '7788', lieu: 'LIBRAIRIE DU PORT, 5 RUE DU QUAI, 29200 BREST', jours: -2, arrH: 200, tx: 99200016, titre: 'Paire banc F taille 42' },
];
function baseTuiles() {
  const b = base();
  const uid = b.accounts[0].vinted_user_id;
  const my = (b.rows.find((r) => r.id === `harvest_${uid}_orders_purchased`) || {}).data.payload.my_orders;
  for (const c of COLIS) {
    const arr = iso(-c.arrH * H);
    b.rows.push({ id: `email_track_${c.carrier}_${c.suivi}`, data: { type: 'suivi', carrier: c.carrier, suivi: c.suivi, status: 'available', statusLabel: 'Arrivé au point de retrait',
      subject: `Votre colis ${c.suivi} est disponible`, receivedAt: arr, emailAt: arr, arriveLe: arr, code: c.code, code2: null, artTitle: c.titre, lieu: c.lieu,
      limite: c.jours == null ? null : jourParis(T0 + c.jours * J), consigne: false, account: '' } });
    my.unshift({ transaction_id: c.tx, conversation_id: c.tx, title: c.titre, price: { amount: '64.0', currency_code: 'EUR' }, status: "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais",
      date: iso(-6 * J), photo: { url: `https://images1.vinted.net/t/r${c.tx}/f800/p.jpeg` }, transaction_user_status: 'needs_action' });
    b.rows.push({ id: `harvest_${uid}_suivi_${c.tx}`, data: { n: 1, v: 1, tx: String(c.tx), suivi: c.suivi, source: 'journey', capturedAt: iso(-60000), transporteur: c.carrier,
      etapes: [{ t: 'Disponible pour retrait', at: arr, code: 'available_for_pickup' }], dernier: { t: 'Disponible pour retrait', at: arr, code: 'available_for_pickup' } } });
  }
  return b;
}
// La part ÉCOULÉE attendue, calculée ici depuis la base (fin du jour limite à 23:59:59, heure de l'appareil).
const partAttendue = (c, maintenant) => { const fin = Date.parse(jourParis(T0 + c.jours * J) + 'T23:59:59'); const arr = T0 - c.arrH * H; return Math.round(100 * Math.min(1, Math.max(0, (maintenant - arr) / (fin - arr)))); };

const releve = () => {
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const rgba = (c) => { const v = (String(c).match(/[\d.]+/g) || []).map(Number); return v.length >= 3 ? [v[0], v[1], v[2], v[3] == null ? 1 : v[3]] : null; };
  const orange = (c) => { const v = rgba(c); if (!v || v[3] < 0.15) return false; const [r, g, b] = v.slice(0, 3).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.12) return false;
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; return h >= 18 && h <= 52; };
  const tuiles = [...document.querySelectorAll('[data-rp-tuile]')].filter(vis).map((t) => {
    const r = t.getBoundingClientRect(), cs = getComputedStyle(t);
    const nom = t.querySelector('.n-rp-tuile-nom'), code = t.querySelector('[data-rp-tuile-code]:not(:empty)');
    const g = t.querySelector('[data-rp-barre]'), ec = t.querySelector('[data-rp-barre-ecoule]'), txt = t.querySelector('[data-rp-barre-txt]');
    const oranges = [t, ...t.querySelectorAll('*')].filter(vis).filter((e) => { const s = getComputedStyle(e); return orange(s.color) || orange(s.backgroundColor); }).length;
    return { nom: nom ? nom.textContent.trim() : '', x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), rayon: parseFloat(cs.borderTopLeftRadius),
      nomUneLigne: !!nom && nom.scrollHeight <= parseFloat(getComputedStyle(nom).lineHeight) * 1.3,
      code: code ? { txt: code.textContent.replace(/\s+/g, ''), px: parseFloat(getComputedStyle(code).fontSize), mono: /mono|menlo|consolas/i.test(getComputedStyle(code).fontFamily) } : null,
      barre: g ? g.getAttribute('data-rp-barre') : null, cle: g ? g.getAttribute('data-rp-barre-cle') : null, piste: !!t.querySelector('.n-rp-garde-piste'),
      ecoule: ec ? Number(ec.getAttribute('data-rp-barre-ecoule')) : null, largeurEcoule: ec ? Math.round(100 * ec.getBoundingClientRect().width / ec.parentElement.getBoundingClientRect().width) : null,
      gras: txt ? Number(getComputedStyle(txt).fontWeight) : null, tags: [...t.querySelectorAll('[data-rp-tag]')].map((e) => e.getAttribute('data-rp-tag')),
      horaires: !!t.querySelector('[data-rp-horaires], [data-rp-adresse], .n-rp-ouverture'), oranges };
  });
  return { tuiles, W: innerWidth };
};

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  const b = baseTuiles();
  try {
    for (const W of LARG) for (const th of THEMES) {
      console.log(`\n── À retirer en tuiles · ${W} · ${th}`);
      const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre: th === 'sombre', b, url: '/?tab=achats', dsf: 2 });
      await pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); localStorage.setItem('vrm_banc_retrait_variante', 'tuiles'); localStorage.setItem('vrm_achats_vue', 'tableau'); } catch (_) {} });
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
      const vu = await attendre(pg, () => document.querySelectorAll('[data-rp-tuile]').length >= 5);
      await pg.waitForTimeout(1500);
      const maintenant = await pg.evaluate(() => Date.now());
      const r = await pg.evaluate(releve);
      const de = (re) => r.tuiles.find((t) => re.test(t.nom));
      const marche = de(/MARCHE/i), tabac = de(/TABAC/i), dernier = de(/DERNIER/i), sans = de(/SANS DATE/i), port = de(/LIBRAIRIE/i);
      dit(vu && marche && tabac && dernier && sans && port, `T1 une tuile par point (${r.tuiles.length})`, r.tuiles.map((t) => t.nom));
      dit(r.tuiles.length > 0 && r.tuiles.every((t) => Math.abs(t.w - t.h) / t.w <= 0.15 && t.rayon >= 20), 'T1 tuiles presque carrées, rayon ≥ 20', r.tuiles.map((t) => [t.w, t.h, t.rayon]));
      const rangee1 = r.tuiles.filter((t) => Math.abs(t.y - (r.tuiles[0] || {}).y) <= 2).length;
      dit(W < 600 ? rangee1 === 2 : rangee1 >= 4 && rangee1 <= 5, `T1 ${rangee1} tuile(s) sur la première rangée (${W < 600 ? '2 attendues' : '4 à 5 attendues'})`, r.tuiles.map((t) => [t.x, t.y]));
      dit(r.tuiles.every((t) => t.code && t.code.mono && t.code.px >= 15 && t.code.px <= 21) && r.tuiles.every((t) => t.nomUneLigne), 'T2 code en chasse fixe 15–21 px, nom sur une ligne', r.tuiles.map((t) => [t.nom, t.code, t.nomUneLigne]));
      const attT = partAttendue(COLIS[2], maintenant), attM = partAttendue(COLIS[0], maintenant);
      dit(tabac && tabac.barre === 'barre' && tabac.piste && Math.abs(tabac.ecoule - attT) <= 3 && Math.abs(tabac.largeurEcoule - attT) <= 3, `T3 TABAC : ${tabac && tabac.ecoule} % écoulé (attendu ${attT} %, largeur ${tabac && tabac.largeurEcoule} %)`, tabac);
      dit(marche && marche.barre === 'barre' && Math.abs(marche.ecoule - attM) <= 3 && Math.abs(marche.largeurEcoule - attM) <= 3, `T3 MARCHE : ${marche && marche.ecoule} % écoulé (attendu ${attM} %)`, marche);
      dit(dernier && dernier.cle === 'dernier' && dernier.ecoule === 100 && dernier.largeurEcoule >= 99 && dernier.gras >= 700, 'T4 dernier jour : barre pleine, phrase en gras', dernier);
      dit(sans && sans.barre === 'inconnue' && !sans.piste && sans.ecoule == null, 'T5 date limite pas lue : aucune barre', sans);
      dit(port && port.tags.includes('verif') && port.tags.includes('pas-compte') && !port.piste && port.barre === 'depasse-verif', 'T6 limite dépassée : « à vérifier » et « pas compté » en étiquettes, « délai dépassé » sans barre (jamais « inconnue »), tuile visible', port);
      dit(r.tuiles.every((t) => !t.horaires), 'T7 ni horaires ni adresse sur les tuiles', r.tuiles.filter((t) => t.horaires).map((t) => t.nom));
      dit(r.tuiles.every((t) => !t.oranges), 'T8 aucun orange ni ambre dans les tuiles', r.tuiles.filter((t) => t.oranges).map((t) => t.nom));
      const premiere = await pg.$('[data-rp-tuile]');
      if (premiere) { await premiere.scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(400); }
      await pg.screenshot({ path: path.join(SHOTS, `tuiles-${W}-${th}.png`) });
      // T9 (3 déc., capture : la tuile « Librairie du Port » rognée par la barre) défilé au bout, la dernière tuile ENTIÈRE au-dessus de la barre.
      if (W < 600) {
        const { mesurerBas, mesurerBas2 } = require('./bords-propres.cjs');
        const sansBarre = await pg.evaluate(mesurerBas); await pg.waitForTimeout(600);
        const sous = sansBarre ? null : await pg.evaluate(mesurerBas2);
        const der = await pg.evaluate(() => { const t = [...document.querySelectorAll('[data-rp-tuile]')].pop(); const b = document.querySelector('.n-onglets'); return t && b ? { bas: Math.round(t.getBoundingClientRect().bottom), barre: Math.round(b.getBoundingClientRect().top + 4) } : null; });
        dit(!sous && der && der.bas <= der.barre, 'T9 défilé au bout : la dernière tuile entière au-dessus de la barre d\'onglets', { sous, der });
        await pg.screenshot({ path: path.join(SHOTS, `bas-${W}-${th}.png`) });
      }
      // T7 : toucher la tuile du MARCHE ouvre le détail (la carte du point : ses deux colis et leurs codes)
      await pg.evaluate(() => { const t = [...document.querySelectorAll('[data-rp-tuile]')].find((e) => /MARCHE/i.test(e.textContent)); if (t) t.click(); });
      const ouvert = await attendre(pg, () => document.querySelectorAll('[data-rp-detail-point] [data-rp-colis]').length >= 2, 8000);
      await pg.waitForTimeout(700);
      const det = await pg.evaluate(() => [...document.querySelectorAll('[data-rp-detail-point] [data-rp-colis]')].map((li) => (li.getAttribute('data-rp-code') || '').replace(/\s+/g, '')));
      dit(ouvert && det.includes('978216') && det.includes('AB12CD34EF'), 'T7 toucher la tuile ouvre le détail du point (ses colis, leurs codes)', det);
      await pg.screenshot({ path: path.join(SHOTS, `detail-${W}-${th}.png`) });
      dit(!erreurs.length, 'T8 aucune erreur de page', erreurs.slice(0, 3));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a rencontré une erreur', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
