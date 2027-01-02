// ════════════════════════════════════════════════════════════════════════
//  BANC « UN MESSAGE PRÉPARÉ S'ENVOIE » (29 déc., v18-extnum) — Julien : « je sais pas comment envoyer les messages proposés »,
//  « "cet article" au lieu des titres », « Préparé ne change jamais », « Réponse à un acheteur sans nom ». Le VRAI vrm-badge.js +
//  vrm-ui.js (harnais de grand-panneau.cjs), page « L'IA » ; le journal servi à SA forme rangée (`vrm_ia_journal.l` : a, at, e, k, m,
//  n, r, s, t, q), les décisions à la forme de `repondreAcheteurs` ; valeurs INVENTÉES. On juge le RENDU (data-*, boîtes) :
//   P1. une carte par message (aucune collée : un écart entre deux, aucune ne chevauche) ;
//   P2. À QUI : @pseudo lu (la ligne, sinon SA conversation, sinon SA décision), jamais « Réponse à un acheteur » à la place ; le lien
//       de la conversation ;
//   P3. L'ARTICLE : son titre lu (la ligne, l'annonce par SON identifiant), jamais « cet article » ni « {article} » ;
//   P4. une réponse PRÉVUE (décision lue) dit « Part tout seul vers HH:MM » et n'a pas de bouton « Envoyer » ;
//   P5. « Envoyer » part par la commande des Messages (conversation, texte rempli, confirmé) ; « Envoi… » tant que la réponse n'est
//       pas revenue (jamais supposé) ; puis « Envoyé ✓ HH:MM » ;
//   P6. un refus dit SA raison ; P7. un texte long demande d'abord (rien ne part avant « Oui ») ; P8. une variable pas remplie : rien ne
//       part, la raison est dite ; P9. un favori : « Envoyer depuis Favoris » ; P10. cibles de 44 px ; P11. « Répondre sur Vinted » ne recouvre rien.
//  Captures : captures/ext-ia-prepares/<largeur>-*.png — à REGARDER. `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : rouge.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const pw = require('playwright');
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = require('./_badge-source.cjs')(EXT);
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-ia-prepares') : path.join(__dirname, 'captures', 'ext-ia-prepares');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } };
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const i0 = GP.indexOf('const MIN = 60000'), i1 = GP.indexOf('const lire = (pg)');
const { ouvrir, LISTES } = new Function('BADGE', 'UI', 'LOGO', 'require', GP.slice(i0, i1) + '\nreturn { ouvrir, LISTES };')(BADGE, UI, LOGO, require);
const T0 = Date.now(), MIN = 60000;
const LONG = 'Bonjour ! Merci pour ton message. ' + 'Elles sont en très bon état, portées quelques fois seulement, semelles propres, boîte d’origine fournie. '.repeat(3) + 'Je peux l’envoyer demain matin.';
const MSG = [{ conv: '61000', qui: 'acheteur_banc', article: 'Baskets banc 42', texte: 'Elles taillent grand ?', at: T0 - 5 * MIN, nonlu: true, photo: '' },
  { conv: '62004', qui: 'personne_4', article: 'Veste banc M', texte: 'Toujours dispo ?', at: T0 - 50 * MIN, photo: '' },
  { conv: '62005', qui: 'personne_5', article: 'Sac banc', texte: 'Prix ?', at: T0 - 70 * MIN, photo: '' }];
const L = Object.assign({}, LISTES, { messages: { lu: T0 - 5 * MIN, liste: MSG } });
const IA = { ok: true, reglage: { actif: true }, decisions: [
  { id: 'd2', conv: '62003', pseudo: 'personne_3', etat: 'prevu', du: T0 + 7 * MIN, texte: 'Oui, toujours disponible.', at: T0 - MIN, geste: 'repondre' },
  { id: 'd9', conv: '62009', pseudo: 'sans_ligne', etat: 'au_vendeur', texte: '', at: T0 - 90 * MIN, raison: 'prix' }] };
const ID7001 = (L.annonces && (L.annonces.toutes || L.annonces.liste) || []).find((x) => String(x.id) === '7001');
const JOURNAL = [
  { s: 'reponse', at: T0 - 10 * MIN, a: 'conv:62003', k: '', m: 'vrm', r: 'ok', n: 1, e: [['reponse', 'Oui, toujours disponible.']] },
  { s: 'reponse', at: T0 - 12 * MIN, a: 'conv:62009', k: '', m: 'vrm', r: 'ok', n: 1, t: 'Nike Dunk Low 42', e: [['reponse', 'Bonjour {pseudo}, je peux faire 50 € pour {article}.']] },
  { s: 'reponse', at: T0 - 14 * MIN, a: 'conv:61000', k: '', m: 'vrm', r: 'ok', n: 1, e: [['reponse', LONG]] },
  { s: 'reponse', at: T0 - 16 * MIN, a: 'conv:62004', k: '', m: 'vrm', r: 'ok', n: 1, e: [['reponse', 'Oui, elle est toujours disponible.']] },
  { s: 'reponse', at: T0 - 18 * MIN, a: 'conv:62005', k: '', m: 'vrm', r: 'ok', n: 1, e: [['reponse', 'Je peux te le laisser à {prix}.']] },
  { s: 'favori', at: T0 - 20 * MIN, a: 'annonce:7001', k: 'banc1', m: 'vrm', r: 'ok', n: 1, e: [['message', 'Bonjour, tu as ajouté {article} à tes favoris !']] },
];
const cle = (x) => x.at + ':' + x.s + ':' + (x.a || '');

async function un(nav, largeur, hauteur, mobile) {
  const tag = String(largeur);
  const t = await ouvrir(nav, { scheme: 'dark', largeur, hauteur, mobile, L, apparence: 'sombre' });
  await t.pg.evaluate(({ ia, journal }) => {
    window.__journal = journal; window.__envois = [];
    const avant = window.chrome.runtime.sendMessage;
    window.chrome.runtime.sendMessage = (msg, cb) => {
      const r = (v, d = 0) => { setTimeout(() => cb && cb(v), d); };
      if (msg && msg.action === 'repondreAcheteurs') return r(ia);
      if (msg && msg.action === 'iaJournal') return r({ ok: true, l: window.__journal, depuis: '2026-12-01T00:00:00.000Z' });
      if (msg && msg.action === 'iaEnvoyerPrepare') { window.__envois.push(JSON.parse(JSON.stringify(msg))); return msg.conv === '62004' ? r({ ok: false, code: 'vinted-pause', raison: 'Vinted demande de ralentir : rien n’est parti.' }, 300) : window.__tenir ? (window.__tenu = () => cb && cb({ ok: true, at: Date.now() })) : r({ ok: true, at: Date.now() }, 300); }
      return avant(msg, cb);
    };
  }, { ia: IA, journal: JOURNAL });
  const R = (fn, arg) => t.pg.evaluate(fn, arg);
  const b = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  await t.pg.mouse.move(5, 5); await t.pg.mouse.move(b.x, b.y); await t.pg.mouse.click(b.x, b.y); await t.pg.waitForTimeout(500);
  const clic = async (sel) => { const f = await R((s) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (e) e.click(); return !!e; }, sel); await t.pg.waitForTimeout(400); return f; };
  let fait = await clic('[data-onglet-b="activite"]');
  if (!fait) fait = await clic('[data-ir9-page="activite"]');
  if (!fait && mobile) { await clic('[data-vx-plus]'); fait = await clic('[data-onglet-b="activite"]'); }
  dit(fait, `${tag} : la page « L'IA » s'ouvre`);
  await t.pg.waitForTimeout(900);
  await R(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('.ij'); if (e) e.scrollIntoView({ block: 'start' }); }); await t.pg.waitForTimeout(300);
  fs.mkdirSync(SORTIE, { recursive: true });
  await t.pg.screenshot({ path: path.join(SORTIE, `${tag}-prepares.png`) });
  const lire = () => R(() => { const r = document.getElementById('vrm-badge').shadowRoot;
    return [...r.querySelectorAll('.ij .ij-a')].map((e) => { const x = e.getBoundingClientRect(), q = e.querySelector('[data-ij-qui]'); const btn = (s) => { const z = e.querySelector(s); if (!z) return null; const y = z.getBoundingClientRect(); return { h: Math.round(y.height), w: Math.round(y.width), dis: z.disabled, t: z.textContent }; };
      return { cle: e.getAttribute('data-ij-cle'), s: e.getAttribute('data-ij'), prep: e.getAttribute('data-ij-prep'), top: x.top, bottom: x.bottom, h: x.height, qui: q ? q.textContent : '', at: q ? q.hasAttribute('data-at') : false, quiAvant: q ? getComputedStyle(q, '::before').content : '',
        article: (e.querySelector('[data-ij-article]') || { getAttribute: () => null }).getAttribute('data-ij-article'), txt: e.textContent, textes: [...e.querySelectorAll('[data-ij-texte]')].map((z) => z.textContent),
        part: (e.querySelector('[data-ij-part]') || { getAttribute: () => null }).getAttribute('data-ij-part'), envoye: (e.querySelector('[data-ij-envoye]') || { getAttribute: () => null }).getAttribute('data-ij-envoye'),
        envoyer: btn('[data-ij-envoyer]'), fav: btn('[data-ij-envoyer-fav]'), conv: btn('[data-ia18-ouvrir]'), oui: btn('[data-ij-oui]'), confirme: !!e.querySelector('[data-ij-confirme]'), ko: (e.querySelector('[data-ij-ko]') || {}).textContent || '' }; }); });
  const L0 = await lire(), par = (k) => L0.find((x) => x.cle === k);
  const [r62003, r62009, r61000, r62004, r62005, f7001] = JOURNAL.map((x) => par(cle(x)));
  const tri = L0.slice().sort((a, b) => a.top - b.top), gaps = tri.slice(1).map((x, i) => Math.round(x.top - tri[i].bottom));
  dit(L0.length === 6 && L0.every((x) => x.h > 40) && gaps.every((g) => g >= 4), `${tag} : P1 une carte par message, un écart entre deux (aucune collée)`, { n: L0.length, gaps });
  dit(r62009 && r62009.qui === 'sans_ligne' && r62009.at && /@/.test(r62009.quiAvant) && r61000 && r61000.qui === 'acheteur_banc', `${tag} : P2 à qui : @pseudo (la conversation, sinon la décision)`, [r62009 && [r62009.qui, r62009.quiAvant], r61000 && r61000.qui]);
  dit([r62003, r62009, r61000, r62004, r62005].every((x) => x && x.conv && x.conv.h >= 44), `${tag} : P2 chaque réponse porte le lien de SA conversation (44 px)`, L0.map((x) => x.conv));
  dit(f7001 && f7001.article === 'lu' && ID7001 && f7001.txt.includes(ID7001.titre) && f7001.textes.every((m) => m.includes(ID7001.titre)) && !L0.some((x) => /cet article|\{article\}|\{pseudo\}/i.test(x.txt)), `${tag} : P3 le titre lu de l'article (dans la carte ET le texte), jamais « cet article »`, f7001 && { a: f7001.article, t: f7001.textes });
  dit(r62009 && r62009.article === 'lu' && /Nike Dunk Low 42/.test(r62009.txt) && r61000 && /Baskets banc 42/.test(r61000.txt), `${tag} : P3 le titre de la réponse (la ligne, la conversation)`, r62009 && r62009.txt);
  dit(r62003 && r62003.prep === 'part' && r62003.part && /Part tout seul/.test(r62003.txt) && r62003.txt.includes(r62003.part) && !r62003.envoyer, `${tag} : P4 une réponse prévue dit « Part tout seul vers HH:MM », sans « Envoyer »`, r62003 && { prep: r62003.prep, part: r62003.part });
  dit([r62009, r61000, r62004, r62005].every((x) => x && x.prep === 'envoyer' && x.envoyer && x.envoyer.h >= 44 && !x.envoyer.dis), `${tag} : P5 les autres ont « Envoyer » (44 px)`, L0.map((x) => [x.prep, x.envoyer]));
  dit(f7001 && f7001.prep === 'envoyer-fav' && f7001.fav && f7001.fav.h >= 44, `${tag} : P9 un favori : « Envoyer depuis Favoris » (44 px)`, f7001 && f7001.fav);
  // P5 : envoyer, la réponse TENUE
  await R(() => { window.__tenir = true; });
  await clic(`[data-ij-envoyer="${cle(JOURNAL[1])}"]`);
  let x = (await lire()).find((y) => y.cle === cle(JOURNAL[1]));
  const env = await R(() => window.__envois.slice());
  dit(env.length === 1 && env[0].conv === '62009' && env[0].texte === 'Bonjour sans_ligne, je peux faire 50 € pour Nike Dunk Low 42.' && env[0].confirme === true && env[0].qui === 'sans_ligne', `${tag} : P5 « Envoyer » part par la commande (conversation, texte REMPLI, confirmé)`, env);
  dit(x && x.prep === 'envoyer' && x.envoyer && x.envoyer.dis && !x.envoye, `${tag} : P5 « Envoi… » tant que la réponse n'est pas revenue — jamais « Envoyé » supposé`, x && { prep: x.prep, b: x.envoyer });
  await R(() => { window.__tenir = false; if (window.__tenu) window.__tenu(); }); await t.pg.waitForTimeout(400);
  x = (await lire()).find((y) => y.cle === cle(JOURNAL[1]));
  dit(x && x.prep === 'envoye' && x.envoye && /Envoyé ✓/.test(x.txt) && x.txt.includes(x.envoye) && !x.envoyer, `${tag} : P5 parti ⇒ « Envoyé ✓ HH:MM »`, x && { prep: x.prep, e: x.envoye });
  // P6 refus
  await clic(`[data-ij-envoyer="${cle(JOURNAL[3])}"]`); await t.pg.waitForTimeout(600);
  x = (await lire()).find((y) => y.cle === cle(JOURNAL[3]));
  dit(x && /ralentir/.test(x.ko) && x.prep === 'envoyer' && x.envoyer && !x.envoyer.dis, `${tag} : P6 un refus dit SA raison, « Envoyer » reste`, x && x.ko);
  // P7 long
  await clic(`[data-ij-envoyer="${cle(JOURNAL[2])}"]`);
  x = (await lire()).find((y) => y.cle === cle(JOURNAL[2]));
  const n7 = (await R(() => window.__envois.length));
  dit(x && x.confirme && x.oui && x.oui.h >= 44 && n7 === 2, `${tag} : P7 un texte long demande d'abord, rien n'est parti`, { c: x && x.confirme, n: n7 });
  await t.pg.screenshot({ path: path.join(SORTIE, `${tag}-confirme.png`) });
  await clic(`[data-ij-oui="${cle(JOURNAL[2])}"]`); await t.pg.waitForTimeout(500);
  const e7 = await R(() => window.__envois.slice(-1)[0]);
  dit(e7 && e7.conv === '61000' && e7.texte === LONG, `${tag} : P7 « Oui, envoyer » envoie le texte entier`, e7 && e7.conv);
  // P8 variable
  await clic(`[data-ij-envoyer="${cle(JOURNAL[4])}"]`);
  x = (await lire()).find((y) => y.cle === cle(JOURNAL[4]));
  const n8 = await R(() => window.__envois.filter((m) => m.conv === '62005').length);
  dit(x && /\{prix\}/.test(x.ko) && n8 === 0, `${tag} : P8 une variable pas remplie : rien ne part, la raison est dite`, x && x.ko);
  await R(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('.ij'); if (e) e.scrollIntoView({ block: 'start' }); }); await t.pg.waitForTimeout(200);
  await t.pg.screenshot({ path: path.join(SORTIE, `${tag}-apres.png`) });
  // P11 (2 janv., photo de Julien) « À toi » : le bouton à droite de la ligne n'écrase ni la pastille ni le texte
  const p11 = await R(() => [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-ia18-bloc="atoi"] li')].filter((li) => li.querySelector('.av6') && li.querySelector('.iav-g')).map((li) => { const B = (e) => e.getBoundingClientRect(), g = B(li.querySelector('.iav-g')), sur = [...li.children].filter((e) => !e.classList.contains('iav-g')).filter((e) => { const q = B(e); return q.width > 0 && q.left < g.right - 1 && q.right > g.left + 1 && q.top < g.bottom - 1 && q.bottom > g.top + 1; }).map((e) => e.className); const q = B(li.children[1]), b = li.querySelector('.iav-g .vu-btn'); return { sur, deborde: g.right > B(li).right + 1, apres: g.left >= q.right - 1 || g.top >= q.bottom - 1, coupe: b.scrollWidth > b.clientWidth + 1 || B(b).width > g.width + 1 || B(b).height > 50 }; }));
  dit(p11.length > 0 && p11.every((y) => !y.sur.length && !y.deborde && y.apres && !y.coupe), `${tag} : P11 « Répondre sur Vinted » ne recouvre rien dans « À toi »`, p11);
  dit(!t.erreurs.length, `${tag} : aucune erreur de page`, t.erreurs);
  await t.ctx.close();
}

(async () => {
  const nav = await pw.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const [largeur, hauteur, mobile] of [[1512, 900, false], [390, 844, true]]) {
      try { await un(nav, largeur, hauteur, mobile); } catch (e) { dit(false, `${largeur} a tourné`, e && e.stack); }
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ext-ia-prepares : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
