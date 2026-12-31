process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  BANC — CLICS PARTOUT (29 déc., lot v18-clics-app). La porte de sortie : CHAQUE contrôle visible de CHAQUE écran monté.
//
//  Julien (29 déc.) : « rien ne doit bugger » — il tombait encore sur des boutons morts. Ce banc n'est PAS écrit pour passer :
//  il rapporte chaque contrôle mort, avec l'écran, le libellé et la cause.
//
//  · L'app RENDUE (`dist/`, ou `BANC_DIST`), réglage « comme Julien » (`_comme-julien.cjs` : sa barre, sombre, trois comptes
//    Vinted, Leboncoin + eBay, photos dessinées) sur la base de démonstration v4 — AUCUNE donnée réelle ; toute la base et
//    toute l'API servies par le banc (design-passe), aucune requête ne sort (`_garde-reseau.cjs`).
//  · Les écrans : CHAQUE `tab==='…'` de src/App.jsx (lus dans le source, jamais une liste recopiée), à 390 tactile (vrai
//    doigt, iPhone) et à 1512 (vraie souris). Un écran qui en redirige un autre (sales → ventes) n'est joué qu'une fois.
//  · Les contrôles : button, [role=button], a[href], [role=tab|switch|checkbox|menuitem|option|radio], input, select,
//    summary, et les rangées « au curseur » (outils de page du robot `chaque-bouton.cjs`) ; la coque (barre, tête) une fois
//    par largeur ; une famille de plus de 25 rangées semblables (une liste de données) : les `BANC_SEMBLABLES` premières.
//  Pour chacun :
//    K1 recouvert  le point touché (`elementFromPoint` au centre) n'appartient pas au contrôle : une couche le couvre ;
//    K2 mort       touché à son centre, RIEN d'observable : ni DOM, ni écran, ni feuille, ni focus, ni défilement, ni
//                  requête vers la base ou l'API du banc, ni sortie (fenêtre, impression, copie, partage, fichier,
//                  téléchargement, dialogue) ;
//    K3 erreur     une erreur de page ou de console pendant le geste (ou pendant le chargement de l'écran : K3 écran) ;
//    K4 grisé muet un contrôle désactivé qui ne dit pas pourquoi (title, aria-describedby, data-raison, phrase voisine) —
//                  un désactivé QUI DIT sa raison est voulu : il n'est pas touché ;
//    K5 écran      l'écran ne monte pas (`#vrm-contenu` absent, garde-fou, écran de connexion).
//  SÛR : les écritures sont répondues par le banc (rien n'est gardé), `window.open`, impression, presse-papier, partage et
//  téléchargements sont interceptés ; une feuille ouverte est REFERMÉE (jamais acceptée) ; « Se déconnecter » et
//  « Supprimer mon compte » ne sont pas touchés (ils sortent de la session : jugés par leurs bancs).
//
//  Découpe pour la CI (comme les autres bancs) :
//    BANC_LARGEUR=390|1512 (défaut : les deux)   BANC_ECRANS=journee,annonces (défaut : tous les `tab===`)
//    BANC_PART=1/3 (la 1re tranche de 3 des écrans)   BANC_DEPUIS=<tab> (reprendre à cet écran)   BANC_SEMBLABLES=2   SEUL=<regex sur le libellé>
//    SORTIE=<dossier : clics-partout.json + .md + captures JPEG des morts>   BANC_DIST=<dist d'avant>
//  Sortie ≠ 0 s'il reste un contrôle mort. Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const { DANS_LA_PAGE } = require('./chaque-bouton.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));

const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'clics-partout');
fs.mkdirSync(SORTIE, { recursive: true });
const LARGEURS = String(process.env.BANC_LARGEUR || '390,1512').split(',').map(Number).filter(Boolean);
const SEMBLABLES = Number(process.env.BANC_SEMBLABLES || 2);
const SEUL = process.env.SEUL ? new RegExp(process.env.SEUL, 'i') : null;
const URL0 = () => `http://localhost:${P.PORT}`;

// Les écrans montés : chaque `tab==='x'` du source de l'app (la règle CLAUDE.md §4.11 : compter les `tab===`).
const SRC = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8');
const TOUS = [...new Set([...SRC.matchAll(/tab ?=== ?['"]([a-z_0-9]+)['"]/g)].map((m) => m[1]))];
let ECRANS = process.env.BANC_ECRANS ? String(process.env.BANC_ECRANS).split(',').map((x) => x.trim()).filter(Boolean) : TOUS;
// `BANC_DEPUIS=<tab>` : reprendre un parcours interrompu à cet écran (ceux d'avant ne sont pas rejoués).
if (process.env.BANC_DEPUIS && ECRANS.includes(process.env.BANC_DEPUIS)) ECRANS = ECRANS.slice(ECRANS.indexOf(process.env.BANC_DEPUIS));
if (process.env.BANC_PART) { const [i, n] = String(process.env.BANC_PART).split('/').map(Number); const t = Math.ceil(ECRANS.length / n); ECRANS = ECRANS.slice((i - 1) * t, i * t); }

// Ce qu'on ne touche pas : sortir de la session, détruire le compte (leurs bancs les jugent).
const INTOUCHABLE = /d[ée]connect|supprimer (mon|le) compte|delete (my )?account|^aller au contenu/i;
// Le bruit de console qui n'est pas une erreur de l'app : une ressource refusée par le banc, le service worker.
const BRUIT_CONSOLE = /Failed to load resource|net::ERR|favicon|status of 50[0-9]|preload|ERR_FAILED|Could not connect|access control checks|Service Worker|ResizeObserver loop|Permissions policy|getUserMedia|NotAllowedError|play\(\) request|AbortError/;

// Un instantané LÉGER de ce qui peut changer sous un geste.
const INSTANT = () => {
  const C = window.__cb; const a = document.activeElement; const main = document.querySelector('#vrm-contenu');
  return { cle: C ? C.cle() : null, url: location.href, foc: a ? (a.tagName + '#' + (a.id || '') + '.' + String(a.className && a.className.baseVal != null ? a.className.baseVal : a.className || '').slice(0, 30) + (a.getAttribute('aria-label') || '')) : '',
    defile: Math.round((main ? main.scrollTop : 0) + window.scrollY + (document.scrollingElement ? document.scrollingElement.scrollTop : 0)), n: C ? C.n : 0, evts: C ? C.evts.length : 0, detail: C ? C.detail.slice(0, 3) : [] };
};
const cleTexte = (c) => (c ? [c.ecran, c.titre, c.couches.join(' › ')].join(' | ') : '');

async function parcourirLargeur(nav, W, R) {
  const tactile = W < 600, vue = tactile ? '390' : '1512';
  let o = null, pg = null, mort = false;
  const net = { n: 0, ecrits: [] }, sorties = { dlg: 0, fichier: 0, telech: 0, pages: 0 };
  const errs = [];
  // Naître (et renaître : une page tuée par une machine à court de mémoire est remplacée, le parcours continue à l'écran suivant).
  const naitre = async () => {
  if (o) await Promise.race([o.ctx.close().catch(() => {}), new Promise((ok) => setTimeout(ok, 15000))]);
  const borne = (pr, ms) => Promise.race([pr, new Promise((_, ko) => setTimeout(() => ko(new Error('délai')), ms))]);
  try { o = await borne(J.ouvrir(P, nav.b, { W }), 90000); }
  catch (_) { await nav.relancer(); o = await borne(J.ouvrir(P, nav.b, { W }), 90000); }   // le navigateur lui-même tué : un neuf
  pg = o.pg; mort = false;
  pg.on('crash', () => { mort = true; });
  pg.on('pageerror', (e) => errs.push('pageerror ' + String(e.message || e).slice(0, 300)));
  pg.on('console', (m) => { if (m.type() === 'error') { const t = m.text(); if (!BRUIT_CONSOLE.test(t)) errs.push('console ' + t.slice(0, 300)); } });
  // Une requête n'est l'effet d'un geste que si sa SIGNATURE (méthode, route, geste de l'API) n'est jamais partie toute seule :
  // les relectures de fond (état eBay, sauvegardes publiées) apprises pendant les silences ne prouvent rien.
  const sigReq = (r) => { let a = ''; try { const j = /\/api\//.test(r.url()) ? JSON.parse(r.postData() || 'null') : null; if (j && typeof j.action === 'string') a = '#' + j.action; } catch (_) {} return r.method() + ' ' + decodeURIComponent(r.url()).replace(/^.*\/(rest\/v1|api|functions\/v1)\//, '').replace(/[?&](select|order|limit|offset|owner)=[^&]*/g, '').replace(/\d{4,}/g, '#').slice(0, 80) + a; };
  net.bruit = new Set(); net.ecoute = true; net.vus = [];
  pg.on('request', (r) => { const u = r.url(); if (!/\/rest\/v1\/|\/api\/|\/functions\/v1\//.test(u)) return; const sg = sigReq(r); if (net.ecoute) { net.bruit.add(sg); return; } if (net.bruit.has(sg)) return; net.vus.push(sg); if (/\/rest\/v1\/|\/api\/|\/functions\/v1\//.test(u)) { net.n++; if (!/^(GET|HEAD)$/.test(r.method())) net.ecrits.push(r.method() + ' ' + decodeURIComponent(u).replace(/^.*\/(rest\/v1|api)\//, '').slice(0, 60)); } });
  pg.on('dialog', (d) => { sorties.dlg++; d.dismiss().catch(() => {}); });
  pg.on('filechooser', () => { sorties.fichier++; });
  pg.on('download', (d) => { sorties.telech++; d.cancel().catch(() => {}); });
  o.ctx.on('page', (p) => { if (p !== pg) { sorties.pages++; p.close().catch(() => {}); } });
  await pg.addInitScript(DANS_LA_PAGE);
  };
  await naitre();
  const E = (f, a) => Promise.race([pg.evaluate(f, a).catch(() => null), new Promise((ok) => setTimeout(() => ok(null), 20000))]);
  const toucher = async (x, y) => { if (tactile) await pg.touchscreen.tap(x, y).catch(() => {}); else await pg.mouse.click(x, y).catch(() => {}); };
  let nCap = 0;
  const capture = async (nom) => { const f = `${vue}-${String(++nCap).padStart(3, '0')}-${nom.replace(/[^a-z0-9]+/gi, '-').slice(0, 50)}.jpg`; await pg.screenshot({ path: path.join(SORTIE, f), type: 'jpeg', quality: 55 }).catch(() => {}); return f; };

  const ouvrirEcran = async (tab) => {
    await pg.goto(`${URL0()}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await P.pret(pg);
    await pg.waitForFunction(() => { const d = document.getElementById('vrm-demarrage'); return !d || d.hasAttribute('data-sortie') || getComputedStyle(d).opacity === '0'; }, null, { timeout: 30000 }).catch(() => {});
    for (let i = 0; i < 40; i++) { if (await E(() => !document.querySelector('.vrm-attente-cache, .vrm-attente[data-attente="attente"], [data-copie-ecran]'))) break; await pg.waitForTimeout(400); }
    await pg.keyboard.press('Escape').catch(() => {});
    await E(() => window.__cb && window.__cb.silence(900, 5000));
    return E(() => window.__cb && window.__cb.cle());
  };
  // La loupe « Tout sur le N° » ouverte par un geste n'est pas une couche de la clé : refermée avant l'essai suivant (sinon elle
  // reste posée et prend le doigt des contrôles d'après — un faux « recouvert »).
  const fermerRecherche = async () => {
    for (let i = 0; i < 3; i++) {
      const f = await E(() => { const z = document.querySelector('[data-n-recherche-ouverte]') || document.querySelector('[data-recherche-ouverte="1"]'); if (!z) return null; const b = [...z.querySelectorAll('button')].reverse().find((x) => /^(Fermer|Annuler)$/i.test((x.textContent || '').trim()) || /^Fermer/i.test(x.getAttribute('aria-label') || '')); if (!b) return { esc: true }; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      if (!f) return;
      if (f.esc) await pg.keyboard.press('Escape').catch(() => {}); else await toucher(f.x, f.y);
      await pg.waitForTimeout(350);
    }
  };
  const fermerTout = async (k0) => {
    await fermerRecherche();
    for (let i = 0; i < 4; i++) {
      const c = await E(() => window.__cb && window.__cb.cle()); if (!c) return false;
      if (!c.n && cleTexte(c) === k0) return true;
      if (c.n) { const f = await E(() => window.__cb.fermeture()); if (f) await toucher(f.x, f.y); else await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(350); continue; }
      return false;
    }
    return false;
  };

  const vusEcran = new Set(), vusCoque = new Set();
  for (const tab of ECRANS) {
    for (let essai = 0; essai < 2; essai++) {
      if (mort || pg.isClosed()) { console.log(`⚠️ [${vue}] page tuée (mémoire ?) : une neuve prend la suite`); await naitre().catch(() => {}); }
      const r0 = await jouerEcran(tab).catch((err) => ({ vue, tab, ecran: '', teste: 0, morts: [], grises: 0, hors: 0, sautes: 0, monte: false, panne: String(err && err.message || err).slice(0, 200) }));
      if (r0 && r0.panne && essai === 0) { console.log(`⚠️ [${vue}] ${tab} : ${r0.panne} — rejoué sur une page neuve`); mort = true; continue; }
      if (r0 && r0.panne) r0.morts.push({ cause: 'banc', lib: '(écran)', detail: 'le banc n’a pas pu jouer l’écran : ' + r0.panne });
      if (r0) R.push(r0);
      break;
    }
  }
  async function jouerEcran(tab) {
    const r0 = { vue, tab, ecran: '', teste: 0, morts: [], grises: 0, hors: 0, sautes: 0, monte: true };
    errs.length = 0;
    net.ecoute = true;
    let c0 = await ouvrirEcran(tab);
    if ((!c0 || !c0.ecran) && (mort || pg.isClosed())) throw new Error('page tuée au chargement');   // la machine, pas l'écran
    if (!c0 || !c0.ecran) {
      const gf = await E(() => document.body.innerText.slice(0, 120).replace(/\s+/g, ' '));
      r0.monte = false; r0.morts.push({ cause: 'K5 écran', lib: '(écran)', detail: 'pas de #vrm-contenu — « ' + (gf || '') + ' »', capture: await capture(tab + '-ecran') });
      console.log(`❌ [${vue}] ${tab} : l'écran ne monte pas`); return r0;
    }
    r0.ecran = c0.ecran;
    if (vusEcran.has(c0.ecran + '|' + c0.titre)) { console.log(`↪ [${vue}] ${tab} → ${c0.ecran} (déjà joué)`); return null; }
    const cleEcran = c0.ecran + '|' + c0.titre;
    if (errs.length) r0.morts.push({ cause: 'K3 écran', lib: '(chargement)', detail: errs.slice(0, 2).join(' | ') });
    const k0 = cleTexte(c0);
    let liste = [], emp = '';
    for (let i = 0; i < 6; i++) { liste = (await E(() => window.__cb.recenser())) || []; const em = liste.map((x) => x.sig).join('\n'); if (em === emp && liste.length) break; emp = em; await pg.waitForTimeout(500); }
    const parFam = new Map(); const aFaire = [];
    for (const x of liste) {
      if (x.zone === 'coque') { if (vusCoque.has(x.sig)) continue; vusCoque.add(x.sig); }
      if (INTOUCHABLE.test(x.lib) || (SEUL && !SEUL.test(x.lib))) { r0.sautes++; continue; }
      if (x.nFam > 25) { const n = parFam.get(x.fam) || 0; parFam.set(x.fam, n + 1); if (n >= SEMBLABLES) { r0.sautes++; continue; } }
      aFaire.push(x);
    }
    for (const x of aFaire) {
      if (mort || pg.isClosed()) throw new Error('page tuée pendant l’écran');
      // Revenir à l'écran de départ (feuille refermée ; sinon l'écran rechargé).
      if (!(await fermerTout(k0))) {
        // D'abord le chemin de l'app (`vrm:aller`, comme un lien interne), sinon l'écran rechargé.
        await E((t) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + t })); } catch (_) {} }, tab);
        await pg.waitForTimeout(700); await E(() => window.__cb && window.__cb.silence(400, 2500));
        if (!(await fermerTout(k0))) c0 = await ouvrirEcran(tab);
      }
      if (!(await E((s) => window.__cb.trouver(s), x.sig))) { await ouvrirEcran(tab); if (!(await E((s) => window.__cb.trouver(s), x.sig))) { r0.hors++; continue; } }
      let e = await E((t) => window.__cb.examiner(t), tactile);
      // Recouvert : peut-être un reste du geste d'avant (un panneau, un menu sans rôle). L'écran rechargé propre, on regarde encore.
      if (e && e.recouvert) { await ouvrirEcran(tab); if (await E((s) => window.__cb.trouver(s), x.sig)) e = await E((t) => window.__cb.examiner(t), tactile); }
      if (!e || e.horsEcran) { r0.hors++; continue; }
      // Un bouton réservé au CLAVIER (masqué à l'œil, 1 × 1 px rogné, il apparaît au focus) n'est pas un contrôle visible au doigt.
      if (e.l <= 2 && e.h <= 2) { r0.clavier = (r0.clavier || 0) + 1; continue; }
      if (e.grise) { r0.grises++; if (!e.raison) r0.morts.push({ cause: 'K4 grisé muet', lib: x.lib, detail: 'désactivé sans raison dite', capture: await capture(tab + '-' + x.lib) }); continue; }
      r0.teste++;
      if (e.recouvert) { r0.morts.push({ cause: 'K1 recouvert', lib: x.lib, detail: 'au centre : ' + e.par, capture: await capture(tab + '-' + x.lib) }); continue; }
      // Toucher et regarder : `null` si l'écran n'est plus celui de départ au moment du geste (rien n'est jugé).
      const mesurer = async (e) => {
        net.ecoute = true; await E(() => window.__cb.silence(400, 2500)); net.ecoute = false;
        await E(() => window.__cb.armer());
        const avant = await E(INSTANT);
        if (!avant || cleTexte(avant.cle) !== k0) { net.ecoute = true; return null; }
        const n0 = net.n, s0 = JSON.stringify(sorties), nErr = errs.length;
        await toucher(e.x, e.y);
        let apres = null, effet = '';
        for (let t = 0; t < 1800; t += 150) {
          await pg.waitForTimeout(150);
          apres = await E(INSTANT);
          if (!apres) { effet = 'navigation (page rechargée)'; break; }
          if (apres.url !== avant.url) { effet = 'navigation ' + apres.url.replace(/^https?:\/\/[^/]+/, ''); break; }
          if (cleTexte(apres.cle) !== cleTexte(avant.cle)) { effet = 'écran/feuille → ' + cleTexte(apres.cle).slice(0, 80); break; }
          if (apres.evts > avant.evts) { effet = 'sortie (fenêtre, impression, copie, partage, lien)'; break; }
          if (JSON.stringify(sorties) !== s0) { effet = 'sortie ' + JSON.stringify(sorties); break; }
          if (apres.n > 0) { effet = 'DOM ' + apres.detail.join(' ; '); break; }
          if (apres.foc !== avant.foc && /INPUT|TEXTAREA|SELECT/.test(apres.foc)) { effet = 'focus ' + apres.foc; break; }
          if (apres.defile !== avant.defile) { effet = 'défilement'; break; }
          if (net.n > n0) { effet = 'requête ' + (net.ecrits.slice(-1)[0] || 'lecture'); break; }
        }
        if (!effet && apres && apres.foc !== avant.foc) effet = 'focus ' + apres.foc;
        // Un segment, un onglet ou un interrupteur DÉJÀ choisi : le toucher ne change rien, c'est voulu.
        if (!effet && e.attrs && ['aria-checked', 'aria-selected', 'aria-pressed', 'aria-current'].some((a) => /^(true|page)$/.test(String(e.attrs[a])))) effet = 'déjà choisi';
        return { effet, nouvelles: errs.slice(nErr) };
      };
      let m = await mesurer(e);
      // Rien vu, ou l'écran n'était plus le bon : CONFIRMÉ sur l'écran rechargé propre avant d'être dit mort (un retour d'écran
      // encore en route pendant le geste d'avant ne fait pas un faux mort).
      if (!m || !m.effet) {
        await ouvrirEcran(tab);
        if (await E((s) => window.__cb.trouver(s), x.sig)) { const e2 = await E((t) => window.__cb.examiner(t), tactile); if (e2 && !e2.horsEcran && !e2.recouvert && !e2.grise) { e = e2; const m2 = await mesurer(e); if (m2) m = m2; } }
        if (!m) { r0.hors++; r0.teste--; continue; }
      }
      const { effet, nouvelles } = m;
      net.ecoute = true;
      if (nouvelles.length) r0.morts.push({ cause: 'K3 erreur', lib: x.lib, detail: nouvelles.slice(0, 2).join(' | '), capture: await capture(tab + '-err-' + x.lib) });
      if (!effet && (mort || pg.isClosed())) throw new Error('page tuée pendant un geste');
      if (!effet) r0.morts.push({ cause: 'K2 mort', lib: x.lib, detail: `${x.tag}${x.role ? '[' + x.role + ']' : ''} ${e.l}×${e.h} à (${Math.round(e.x)},${Math.round(e.y)}) — rien d'observable en 1,8 s`, capture: await capture(tab + '-mort-' + x.lib) });
      if (process.env.JOURNAL) console.log(`   · ${x.lib.slice(0, 40)} → ${effet || '∅'}`);
    }
    console.log(`${r0.morts.length ? '❌' : '✅'} [${vue}] ${tab} (${r0.ecran}) : ${r0.teste} touchés, ${r0.grises} grisés, ${r0.hors} hors d'atteinte, ${r0.sautes} sautés — ${r0.morts.length} mort(s)`);
    for (const m of r0.morts) console.log(`     ${m.cause} « ${String(m.lib).slice(0, 50)} » — ${m.detail}${m.capture ? ' [' + m.capture + ']' : ''}`);
    vusEcran.add(cleEcran);   // joué JUSQU'AU BOUT (une page tuée en route le fait rejouer)
    return r0;
  }
  await o.ctx.close().catch(() => {});
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const lancer = () => pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  const nav = { b: await lancer() };
  nav.relancer = async () => { console.log('⚠️ navigateur relancé'); await Promise.race([nav.b.close().catch(() => {}), new Promise((ok) => setTimeout(ok, 10000))]); nav.b = await lancer(); };
  const R = [];
  try { for (const W of LARGEURS) await parcourirLargeur(nav, W, R); }
  catch (e) { console.log('⚠️ le banc a rencontré : ' + (e && e.stack || e)); R.push({ vue: '?', tab: '(banc)', morts: [{ cause: 'banc', lib: '', detail: String(e && e.message || e) }] }); }
  await nav.b.close().catch(() => {});
  P.srv.close();
  const morts = R.reduce((s, r) => s + r.morts.length, 0), testes = R.reduce((s, r) => s + (r.teste || 0), 0);
  fs.writeFileSync(path.join(SORTIE, 'clics-partout.json'), JSON.stringify(R, null, 1));
  const md = ['| vue | écran | touchés | grisés (raison dite) | morts |', '|---|---|---|---|---|', ...R.map((r) => `| ${r.vue} | ${r.tab}${r.ecran && r.ecran !== r.tab ? ' (' + r.ecran + ')' : ''} | ${r.teste || 0} | ${r.grises || 0} | ${r.morts.length} |`), '',
    ...R.flatMap((r) => r.morts.map((m) => `- [${r.vue}] **${r.tab}** ${m.cause} « ${m.lib} » — ${m.detail}${m.capture ? ' (`' + m.capture + '`)' : ''}`))];
  fs.writeFileSync(path.join(SORTIE, 'clics-partout.md'), md.join('\n'));
  console.log(`\nclics-partout : ${testes} contrôles touchés sur ${R.length} écrans × largeurs — ${morts} mort(s). Rapport : ${SORTIE}`);
  process.exit(morts ? 1 : 0);
})();
