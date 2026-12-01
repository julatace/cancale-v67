process.env.BANC_REGLAGES_SANS_AIDE = '1';
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE STREAM CACHE TOUT, PARTOUT » (1er déc., parametres-pro)
//  Julien : « le mode streaming ne marche pas très bien, tout n'est pas bien flouté ». Mode stream ALLUMÉ, programme par
//  défaut (toutes les cases cochées). Sur CHAQUE écran, 390 px tactile ET 1512 px, clair ET sombre, on lit le DOM rendu :
//  chaque nœud de texte visible, chaque attribut qui s'affiche (title, aria-label, alt, placeholder), chaque champ rempli.
//  Rien ne doit montrer :
//    montant  — un nombre collé à « € » ;
//    email    — une adresse e-mail (celle du vendeur, d'un acheteur, de réception) ;
//    compte   — le pseudo d'un de SES comptes (vendeur_1…) ;
//    acheteur — le pseudo d'un acheteur ou vendeur (acheteur0…) ;
//    nom      — son prénom et son nom (« Camille Exemple », la session) ;
//    code     — un code de retrait (les codes du jeu, uniques) ;
//    adresse  — une rue ou « code postal + ville » ;
//    champ    — un champ dont la valeur dit l'un des précédents sans être flouté (`data-stream-flou`) ;
//    image    — un QR ou un bordereau (`[data-stream-image]`, `alt^="QR"`) affiché sans flou.
//  Le texte de l'APERÇU du réglage (`data-stream-libre`, données inventées) n'est pas jugé.
//  Contrôle de vie : hors stream, le même jeu MONTRE des montants et des pseudos (sinon le banc serait vert sur du vide).
//  Base INVENTÉE (`design-passe.cjs` + codes de retrait), garde réseau. `BANC_DIST=` (avant/après), `ECRANS=a,b`,
//  `LARGEURS=`, `THEMES=`, `SHOTS=`. Un banc ne meurt pas, il rapporte.
//  Preuve : rouge sur origin/main (le prénom d'Aujourd'hui), vert après ; `MUTATION=1` éteint la case « Mon nom et mes comptes » dans SON programme (doit rougir).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { fabriquer } = require(path.join(__dirname, '_base-volume.cjs'));
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-stream-partout');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
// Les écrans : TOUS ceux qu'un lien `?tab=` ouvre (ONGLETS_LIENS d'App.jsx, relus dans le code) à 390 clair et 1512 sombre ;
// les principaux aux deux autres combinaisons. `ECRANS=a,b` force une liste.
const PRINCIPAUX = 'journee,annonces,ventes,achats,compta,dashboard,messages,emails,garage,retraits,settings,vintedaccounts,adistance,connexions,extension,menu,litiges,invoices,masques'.split(',');
const TOUS = (() => { try { const src = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8'); const m = src.match(/const ONGLETS_LIENS=\[([^\]]*)\]/); return [...new Set([...PRINCIPAUX, ...[...m[1].matchAll(/'([a-z_]+)'/g)].map((x) => x[1])])]; } catch (_) { return PRINCIPAUX; } })();
const ECRANS_FORCES = process.env.ECRANS ? liste('ECRANS', '') : null;
const ecransPour = (W, t) => ECRANS_FORCES || ((W < 600 && t === 'clair') || (W >= 600 && t === 'sombre') ? TOUS : PRINCIPAUX);
let ko = 0, n = 0;
const dit = (bon, quoi, detail) => { n++; if (!bon) ko++; console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 700) : ''}`); };

// La base : celle de design-passe, plus des colis au point relais (codes, adresses, QR) — codes UNIQUES (731000+).
function base() {
  const b = P.base();
  const q = fabriquer({ comptes: 3, qr: true });
  const relais = q.rows.filter((r) => /^email_track_chronopost_/.test(r.id)).map((r, i) => ({ ...r, data: { ...r.data, code: String(731000 + i) } }));
  b.rows.push(...relais);
  // Son entreprise : un nom et un SIRET (inventés) — le nom de l'en-tête, des factures, du reçu.
  b.main[0].data.vrm_prenom = 'Camille';   // le « Bonjour Camille » d'Aujourd'hui
  b.main[0].data.vrm_pro_facture = { nom: 'Atelier Exemple', siret: '123 456 789 00012', at: '2026-11-01T10:00:00.000Z' };
  // MUTATION=1 : la case « Mon nom et mes comptes » éteinte dans SON programme — le prénom doit se lire (rouge).
  if (process.env.MUTATION === '1') b.main[0].data.vrm_stream_regles = { v: 1, comptes: false };
  const comptes = b.accounts.map((a) => a.login);
  return { b, jetons: { comptes, codes: relais.map((r) => r.data.code) } };
}

function mesurer({ comptes, codes }) {
  const vis = (el) => {
    if (!el || !el.isConnected) return false;
    if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const r = el.getBoundingClientRect(); return r.width >= 1 && r.height >= 1;
  };
  const echap = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const R = {
    montant: /\d(?:[\d   .,]*\d)?[\s  ]*€|€[\s  ]*\d/,
    email: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/,
    compte: new RegExp('(?<![\\p{L}\\p{N}_])(?:' + comptes.map(echap).join('|') + ')(?![\\p{L}\\p{N}_])', 'u'),
    acheteur: /(?<![\p{L}\p{N}_])acheteur\d+(?![\p{L}\p{N}_])/u,
    nom: /Camille|Atelier Exemple/u,
    siret: /123[\s\u00a0]?456[\s\u00a0]?789(?:[\s\u00a0]?00012)?/,
    code: new RegExp('(?<!\\d)(?:' + codes.map(echap).join('|') + ')(?!\\d)'),
    adresse: /\b\d{1,4},?\s+(?:rue|avenue|boulevard|place|all[ée]e|chemin|impasse|route|quai)\b|\b\d{5}\s+[A-ZÉ][a-zé]+/,
  };
  const out = [];
  const juger = (texte, ou, el) => {
    for (const [type, re] of Object.entries(R)) if (re.test(texte)) {
      const m = texte.match(re); out.push({ type, ou, extrait: (m ? m[0] : '').slice(0, 40), el: `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`, ctx: (el.closest('[data-reglage-id],[data-ecran],[data-categorie-ecran],section,[class]') || el).className?.toString().slice(0, 50) || '' });
    }
  };
  const libre = (el) => !!el.closest('[data-stream-libre]');
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t = w.nextNode(); t; t = w.nextNode()) {
    const el = t.parentElement; if (!el || !t.nodeValue || !/\S/.test(t.nodeValue)) continue;
    if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(el.tagName) || libre(el) || !vis(el)) continue;
    juger(t.nodeValue, 'texte', el);
  }
  // Le texte RENDU, ligne par ligne : un montant coupé en deux nœuds (« 1 234 » puis « € ») se lit d'un bloc.
  for (const ligne of String(document.body.innerText || '').split('\n')) if (R.montant.test(ligne) && !out.some((x) => x.type === 'montant')) out.push({ type: 'montant', ou: 'ligne', extrait: ligne.match(R.montant)[0], el: 'innerText', ctx: ligne.slice(0, 60) });
  for (const a of ['title', 'aria-label', 'alt', 'placeholder']) for (const el of document.querySelectorAll(`[${a}]`)) {
    if (libre(el) || !vis(el)) continue; juger(el.getAttribute(a) || '', a, el);
  }
  for (const c of document.querySelectorAll('input, textarea')) {
    if (libre(c) || !vis(c) || c.type === 'password' || c.hasAttribute('data-stream-flou')) continue;
    const v = String(c.value || ''); if (v) juger(v, 'champ', c);
  }
  // Les images qui PEUVENT dire un nom, une adresse, un code : QR, bordereaux (img, canvas, iframe d'un PDF), et toute toile.
  for (const im of document.querySelectorAll('[data-stream-image], [data-stream-image] img, img[alt^="QR"], canvas, iframe')) {
    if (libre(im) || !vis(im)) continue;
    let flou = false; for (let e = im; e && e !== document.body; e = e.parentElement) if (/blur/.test(getComputedStyle(e).filter)) { flou = true; break; }
    if (!flou) out.push({ type: 'image', ou: 'image', extrait: im.getAttribute('alt') || im.tagName, el: im.tagName.toLowerCase(), ctx: '' });
  }
  return out;
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  const total = {};
  try {
    // ── Contrôle de vie : hors stream, des montants et des pseudos se lisent. ──
    const attendreContenu = (pg) => pg.waitForFunction(() => /€/.test(document.body.innerText || '') || /•••/.test(document.body.innerText || ''), null, { timeout: 25000 }).catch(() => {});
    {
      const { b, jetons } = base();
      const o = await P.ouvrir(nav, { W: 1512, sombre: false, b, url: '/?tab=ventes' });
      await P.pret(o.pg); await attendreContenu(o.pg); await o.pg.waitForTimeout(1500);
      const f = await o.pg.evaluate(mesurer, jetons);
      const types = new Set(f.map((x) => x.type));
      dit(types.has('montant'), 'vie : hors stream, Ventes montre des montants', [...types]);
      if (!types.has('montant')) await o.pg.screenshot({ path: path.join(SHOTS, 'vie.png') });
      await o.ctx.close();
    }
    // Une page par largeur et thème, le mode stream posé sur l'appareil ; chaque écran par son lien.
    for (const W of LARG) for (const t of THEMES) {
      const { b, jetons } = base();
      let o = null;
      const neuve = async () => { if (o) await o.ctx.close().catch(() => {}); o = await P.ouvrir(nav, { W, sombre: t === 'sombre', b, url: '/?tab=journee' }); await o.pg.addInitScript(() => { try { localStorage.setItem('vrm_stream', '1'); } catch (_) {} }); };
      await neuve();
      for (const ecran of ecransPour(W, t)) {
        // Une page neuve par écran qui a fait trébucher la précédente (un écran qui renvoie ailleurs, une navigation interrompue).
        if (o.casse) await neuve();
        try {
          await o.pg.goto(`http://localhost:${P.PORT}/?tab=${ecran}`, { waitUntil: 'domcontentloaded' });
          await P.pret(o.pg); await attendreContenu(o.pg); await o.pg.waitForTimeout(1500);
          const on = await o.pg.evaluate(() => document.documentElement.getAttribute('data-stream'));
          const f = await o.pg.evaluate(mesurer, jetons);
          const parType = {}; for (const x of f) parType[x.type] = (parType[x.type] || 0) + 1;
          for (const [k, v] of Object.entries(parType)) total[k] = (total[k] || 0) + v;
          dit(on === '1' && !f.length, `${ecran} ${W} ${t} : rien de lisible en stream (${f.length} fuite(s))`, { stream: on, parType, exemples: f.slice(0, 6) });
          if (f.length || on !== '1') await o.pg.screenshot({ path: path.join(SHOTS, `fuite-${ecran}-${W}-${t}.png`) });
        } catch (e) { o.casse = true; dit(false, `${ecran} ${W} ${t} : l'écran s'ouvre`, String(e && e.message || e).split('\n')[0]); }
      }
      if (o.erreurs.length) dit(false, `${W} ${t} : aucune erreur JS`, o.erreurs.slice(0, 4));
      await o.ctx.close();
    }
  } catch (e) { dit(false, 'le banc est allé au bout', String(e && e.stack || e).slice(0, 600)); }
  await nav.close(); P.srv.close();
  console.log(`\nfuites par type : ${JSON.stringify(total)}`);
  console.log(`stream-partout : ${n - ko}/${n} vert${ko ? ' — ' + ko + ' ROUGE' : ''}`);
  process.exit(ko ? 1 : 0);
})();
