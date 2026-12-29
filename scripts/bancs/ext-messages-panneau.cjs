// ════════════════════════════════════════════════════════════════════════
//  BANC « MESSAGES DU PANNEAU » (21 déc.) — Julien (5.743.0) : « les messages dans l'extension… c'est horrible. C'est moche. »
//  Le VRAI vrm-badge.js + vrm-ui.js (harnais de grand-panneau.cjs), données INVENTÉES, clair ET sombre, 390 et 1512. On juge
//  le RENDU (jamais un libellé) :
//   M1. chaque rangée : avatar rond ≥ 40 px, pseudo + heure sur UNE ligne (l'heure à droite du pseudo), la dernière phrase
//       dessous, la vignette de l'article ; la diode des non lus sur les non lus seulement ; rangée ≥ 44 px ;
//   M2. aucune capsule (rayon < moitié de la hauteur) parmi les contrôles de la page ;
//   M3. le fil : les messages captés en bulles (`filVintedCarte`), les SIENS à droite, ceux de l'acheteur à gauche ;
//       contraste texte/fond de chaque bulle ≥ 4,5 (clair et sombre) ;
//   M4. rien ne déborde, aucune erreur de page ;
//   M5. la carte de l'article en tête du fil, l'offre en carte (montant, état) ; M6. répondre DANS le fil : accepter,
//       contre-offre, refuser (les gestes et gardes de toujours), écrire et envoyer ; cibles ≥ 44 px.
//  Captures : BANC_CAPTURES/ext-messages-panneau/<thème>-<largeur>-{liste,fil}.png — à REGARDER.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : rouge attendu (et les captures « avant »).
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const pw = require('playwright');
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI = fs.existsSync(path.join(EXT, 'vrm-ui.js')) ? fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8') : '';
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-messages-panneau') : path.join(__dirname, 'captures', 'ext-messages-panneau');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); } };
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const i0 = GP.indexOf('const MIN = 60000'), i1 = GP.indexOf('const lire = (pg)');
const { ouvrir, LISTES } = new Function('BADGE', 'UI', 'LOGO', 'require', GP.slice(i0, i1) + '\nreturn { ouvrir, LISTES };')(BADGE, UI, LOGO, require);
const T0 = Date.now(), MIN = 60000;
const FIL = [
  { deMoi: false, texte: 'Bonjour ! Elles taillent grand ?', at: T0 - 70 * MIN },
  { deMoi: true, texte: 'Bonjour, non, elles taillent normalement.', at: T0 - 66 * MIN },
  { deMoi: false, texte: 'Et la semelle est en bon état ?', at: T0 - 64 * MIN },
  { deMoi: true, texte: 'Oui, très peu portées, je peux envoyer une photo.', at: T0 - 62 * MIN },
  { deMoi: false, offre: true, prix: 48, etat: 'En attente', at: T0 - 61 * MIN },
  { deMoi: false, texte: 'Bonjour, elle est toujours disponible ?', at: T0 - 60 * MIN },
];
const ARTICLE = { id: '7000001', titre: 'Adidas Samba OG noires 40' };

async function un(nav, scheme, largeur, hauteur, mobile) {
  const tag = `${scheme}-${largeur}`;
  const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile, L: LISTES, apparence: scheme === 'light' ? 'clair' : 'sombre' });
  await t.pg.evaluate((fil) => { const avant = window.chrome.runtime.sendMessage; window.chrome.runtime.sendMessage = (msg, cb) => { if (msg && msg.action === 'filVintedCarte') { setTimeout(() => cb && cb({ ok: true, messages: fil.f, article: fil.a }), 0); return; } if (msg && msg.action === 'repondreAcheteurs' && msg.quoi === 'proposer') { window.__prop18 = (window.__prop18 || 0) + 1; setTimeout(() => cb && cb({ ok: true, texte: 'Bonjour, oui, elle est toujours disponible.', source: 'modele', question: 'Bonjour, elle est toujours disponible ?', type: 'dispo' }), 0); return; } return avant(msg, cb); }; }, { f: FIL, a: ARTICLE });
  const R = (fn, arg) => t.pg.evaluate(fn, arg);
  const b = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  await t.pg.mouse.move(5, 5); await t.pg.mouse.move(b.x, b.y); await t.pg.mouse.click(b.x, b.y); await t.pg.waitForTimeout(500);
  const clic = async (sel) => { const f = await R((s) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (e) e.click(); return !!e; }, sel); await t.pg.waitForTimeout(400); return f; };
  let fait = await clic('[data-onglet-b="messages"]');
  if (!fait && mobile) { await clic('[data-vx-plus]'); fait = await clic('[data-onglet-b="messages"]'); }
  dit(fait, `${tag} : l'onglet Messages s'ouvre`);
  await t.pg.waitForTimeout(300);
  fs.mkdirSync(SORTIE, { recursive: true });
  await t.pg.screenshot({ path: path.join(SORTIE, `${tag}-liste.png`) });
  const L = await R(() => {
    const r = document.getElementById('vrm-badge').shadowRoot;
    const vis = (e) => { const x = e.getBoundingClientRect(); return x.width > 0 && x.height > 0 && getComputedStyle(e).display !== 'none'; };
    const rangs = [...r.querySelectorAll('[data-conv-b]')].filter(vis).map((e) => {
      const x = e.getBoundingClientRect(), av = e.querySelector('.av6'), ti = e.querySelector('.ti'), h = e.querySelector('time, .msg8-h'), me = e.querySelector('.me'), vg = e.querySelector('.vig6'), pt = e.querySelector('.pt5');
      const bx = (el) => (el ? el.getBoundingClientRect() : null);
      const ba = bx(av), bt = bx(ti), bh = bx(h), bm = bx(me);
      return { conv: e.getAttribute('data-conv-b'), nonlu: e.classList.contains('nonlu'), haut: Math.round(x.height), av: ba ? Math.round(ba.width) : 0, avRond: av ? parseFloat(getComputedStyle(av).borderTopLeftRadius) >= ba.width / 2 - 1 : false,
        heure: h ? h.textContent.trim() : '', heureMemeLigne: !!(bt && bh && Math.abs((bt.top + bt.bottom) / 2 - (bh.top + bh.bottom) / 2) < 6 && bh.left > bt.left), phraseDessous: !!(bt && bm && bm.top >= bt.bottom - 2),
        phrase: me ? me.textContent.trim() : '', vignette: !!(vg && vis(vg)), diode: !!(pt && vis(pt)) };
    });
    const capsules = [...r.querySelectorAll('button, a, summary, .cherche5, [data-msg-f]')].filter(vis).filter((e) => !e.matches('[role="switch"], .sw7, [aria-checked]')).filter((e) => { const x = e.getBoundingClientRect(); const rr = parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0; return x.width > x.height * 1.3 && x.height >= 20 && rr >= x.height / 2 - 1; }).map((e) => (e.textContent || e.className).trim().slice(0, 20));
    const corps = r.querySelector('.corps6') || r.querySelector('.carte');
    return { rangs, capsules, debord: corps ? corps.scrollWidth - corps.clientWidth : 0 };
  });
  dit(L.rangs.length >= 5, `${tag} : M1 les conversations sont listées`, L.rangs.length);
  const malFaites = L.rangs.filter((x) => !(x.av >= 40 && x.avRond && x.heure && x.heureMemeLigne && x.phraseDessous && x.phrase && x.vignette && x.haut >= 44 && x.diode === x.nonlu));
  dit(L.rangs.length && !malFaites.length, `${tag} : M1 chaque rangée : avatar rond, pseudo + heure sur une ligne, la phrase dessous, la vignette, la diode des non lus seulement`, malFaites.slice(0, 2));
  dit(!L.capsules.length, `${tag} : M2 aucune capsule`, L.capsules);
  dit(L.debord <= 1, `${tag} : M4 rien ne déborde (liste)`, L.debord);
  // Le fil : la première conversation (celle dont le fil est capté).
  await clic('[data-conv-b="60000"]'); await t.pg.waitForTimeout(500);
  await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const e = r.querySelector('[data-conv-ouverte="60000"]'); if (e) e.scrollIntoView({ block: 'start' }); });
  await t.pg.waitForTimeout(200);
  await t.pg.screenshot({ path: path.join(SORTIE, `${tag}-fil.png`) });
  const F = await R(() => {
    const r = document.getElementById('vrm-badge').shadowRoot;
    const z = [...r.querySelectorAll('[data-conv-ouverte="60000"]')].find((e) => e.getBoundingClientRect().width > 0);
    if (!z) return null;
    const lum = (c) => { const m = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)/.exec(c); if (!m) return null; const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(+m[1]) + 0.7152 * f(+m[2]) + 0.0722 * f(+m[3]); };
    const fondDe = (e) => { let p = e; while (p) { const bg = getComputedStyle(p).backgroundColor; if (bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg)) return bg; p = p.parentElement || (p.getRootNode && p.getRootNode().host) || null; } return 'rgb(255, 255, 255)'; };
    const zr = z.getBoundingClientRect();
    const bulles = [...z.querySelectorAll('.bulle')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => { const x = e.getBoundingClientRect(); const st = getComputedStyle(e); const a = lum(st.color), b = lum(fondDe(e));
      return { moi: e.classList.contains('moi'), gauche: Math.round(x.left - zr.left), droite: Math.round(zr.right - x.right), contraste: a != null && b != null ? Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 10) / 10 : null }; });
    const art = z.querySelector('[data-fil-article]'), of = z.querySelector('[data-fil-offre], [data-offre]');
    return { bulles, debord: z.scrollWidth - z.clientWidth, article: art ? art.getAttribute('data-fil-article') + '|' + art.textContent.trim() : '', offre: of ? { de: of.getAttribute('data-fil-offre') || 'autre', txt: of.textContent.replace(/\s+/g, ' ').trim() } : null,
      gestes: [...z.querySelectorAll('[data-offre] :is([data-offre-quoi], [data-offre-contre-ouvrir])')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.getAttribute('data-offre-quoi') || 'contre'),
      envoyer: !!z.querySelector('[data-rep-envoyer]'), petits: [...z.querySelectorAll('button, a[href], textarea, input')].filter((e) => { const x = e.getBoundingClientRect(); return x.width > 0 && (x.height < 43.5); }).map((e) => (e.textContent || e.getAttribute('placeholder') || '').trim().slice(0, 20)) };
  });
  { const P = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const z = [...r.querySelectorAll('[data-conv-ouverte="60000"]')].find((e) => e.getBoundingClientRect().width > 0); const p = z && z.querySelector('[data-rp18]'), ta = z && z.querySelector('[data-rep-texte]'); return { etat: p ? p.getAttribute('data-rp18') : '', dans: p ? p.getAttribute('data-rp18-dans') : '', texte: ta ? ta.value : '', modifier: !!(z && z.querySelector('[data-rp18-modifier]')), appels: window.__prop18 || 0, motsClesDits: !!(z && /mots-clés seulement|keywords only/i.test(z.textContent)) }; });
    dit(P.etat === 'texte' && P.texte === 'Bonjour, oui, elle est toujours disponible.' && P.modifier && P.appels >= 1, `${tag} : P1 la réponse proposée est DANS la case, « Modifier » à côté, « Envoyer » la fait partir`, P);
    dit(!P.motsClesDits, `${tag} : P2 plus de « Sans IA : mots-clés seulement » dans la conversation`, P); }
  dit(F && F.bulles.length >= 5, `${tag} : M3 le fil capté est montré en bulles`, F && F.bulles.length);
  const moi = F ? F.bulles.filter((x) => x.moi) : [], lui = F ? F.bulles.filter((x) => !x.moi) : [];
  dit(moi.length === 2 && lui.length === 3 && moi.every((x) => x.droite < x.gauche) && lui.every((x) => x.gauche <= x.droite), `${tag} : M3 SES messages à droite, ceux de l'acheteur à gauche`, F && F.bulles);
  dit(F && F.bulles.length && F.bulles.every((x) => x.contraste >= 4.5), `${tag} : M3 chaque bulle se lit (contraste ≥ 4,5)`, F && F.bulles.map((x) => x.contraste));
  dit(F && /^7000001\|.*Adidas Samba OG noires 40/.test(F.article), `${tag} : M5 la carte de l'article en tête du fil (par SON identifiant)`, F && F.article);
  dit(F && F.offre && F.offre.de === 'autre' && /48,00 €/.test(F.offre.txt) && /En attente|Accepter/.test(F.offre.txt), `${tag} : M5 l'offre dans le fil : montant et état (5.817 : en attente, UNE carte avec ses gestes), côté acheteur`, F && F.offre);
  dit(F && ['accept', 'contre', 'reject'].every((k) => F.gestes.includes(k)) && F.envoyer, `${tag} : M6 répondre dans le fil : accepter, contre-offre, refuser, envoyer`, F && F.gestes);
  dit(F && !F.petits.length, `${tag} : M6 cibles du fil ≥ 44 px`, F && F.petits);
  dit(!t.erreurs.length, `${tag} : M4 aucune erreur de page`, t.erreurs);
  await t.ctx.close();
}

(async () => {
  const nav = await pw.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const [scheme, largeur, hauteur, mobile] of [['light', 1512, 1000, false], ['dark', 1512, 1000, false], ['light', 390, 844, true], ['dark', 390, 844, true]]) {
      try { await un(nav, scheme, largeur, hauteur, mobile); } catch (e) { dit(false, `${scheme}-${largeur} a tourné`, e && e.stack); }
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ext-messages-panneau : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
