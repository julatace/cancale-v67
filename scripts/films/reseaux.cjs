// ════════════════════════════════════════════════════════════════════════════
//  LES VIDÉOS DES RÉSEAUX (23 déc.) — Julien : « je voudrais des vidéos comme ça
//  avec VRM sur le téléphone et sur l'ordinateur » (référence : une vidéo de motion
//  design dont la légende dit « Coupez le son… chaque mot doit se lire, et bouger au
//  bon moment »).
//
//  Format : 1080 × 1920, 30 i/s, H.264, SANS SON, 15 à 30 s. Typographie cinétique
//  (de grands mots qui entrent au rythme, une idée par plan) + VRM filmé en VRAI dans
//  un téléphone et un ordinateur dessinés ici (génériques : aucune marque de tiers).
//
//  Deux temps :
//   1. LES RUSHES — la vraie app construite (`dist/`), servie avec le monde INVENTÉ des
//      films (`_monde.cjs` : pseudos, codes, montants fabriqués — dépôt public, §2.3),
//      filmée à la taille de l'appareil (téléphone 390 × 797 tactile, ordinateur
//      1512 × 945), image par image : l'horloge de la page est figée et avance de 1/30 s
//      par image, ses animations CSS du même pas. Les gestes sont de vrais touchers.
//      Chaque rush tourne dans SON processus (une horloge figée ne se rembobine pas).
//   2. LE MONTAGE — une page de 540 × 960 px CSS (rendue × 2) dessine le fond, les
//      appareils (les images du rush posées dans leur écran) et les mots ; son état
//      est une fonction du temps (rien ne dépend de l'image d'avant), capturée image
//      par image et poussée dans ffmpeg.
//
//  Le script d'une vidéo est un JSON (`scripts/films/reseaux/<video>.json`) :
//    rushes : { id: { appareil: 'telephone'|'ordinateur', tab, local?, gestes: [...] } }
//      gestes : { jouer: s } · { toucher: sel } · { cliquer: sel } (sans indicateur) ·
//               { attendre: sel } · { defilerVers: sel, marge?, duree? } ·
//               { defiler: sel|null, y, duree? } · { photos: [chemins], sel } ·
//               { taper: texte, sel } · { marque: nom } · { survol: sel }
//    scenes : [{ duree, plan: 'texte'|'telephone'|'ordinateur'|'les-deux',
//                rush?, depuis?: marque, vitesse?, tel?/pc?: placement, texte: clé,
//                style: 'geant'|'haut'|'bas', sous?: clé }]
//    fin    : { texte: clé, prix?: clé }   (le prix n'est montré qu'avec PRIX=1)
//  Les textes viennent de `scripts/films/reseaux/textes/<langue>.json` (fr en de es it).
//  « *mot* » = le mot surligné (la seule couleur d'accent) ; « | » = à la ligne.
//
//    npm run build                                    # ⚠️ jamais pendant un tournage
//    node scripts/films/reseaux.cjs robot-annonce      # une vidéo (fr, sans prix)
//    LANGUE=de PRIX=1 node scripts/films/reseaux.cjs republier
//    BROUILLON=1 …                                     # 10 i/s, pour régler un plan vite
//    RUSHES=0 …                                        # remonte sans retourner les rushes
//  Sortie : VIDEOS_SORTIE (défaut : /tmp/vrm-reseaux) — JAMAIS dans le dépôt.
//  ffmpeg est exigé (libx264) : sans lui, le script s'arrête et le dit.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const { spawn, execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { demarrerServeur, fermerServeur, servirBase, PORT } = require('./_commun.cjs');
const { monde: fabriqueMonde } = require('./_monde.cjs');

const IPS = process.env.BROUILLON ? 10 : 30;
const SORTIE = process.env.VIDEOS_SORTIE || '/tmp/vrm-reseaux';
const LANGUES = ['fr', 'en', 'de', 'es', 'it'];
const DOSSIER_SCRIPTS = path.join(__dirname, 'reseaux');
const W = 540, H = 960, ECHELLE = 2;   // 1080 × 1920
const APPAREILS = {
  telephone: { w: 390, h: 797, dsf: 2, mobile: true, barre: 47 },
  ordinateur: { w: 1512, h: 945, dsf: 1.25, mobile: false },
};

function verifierFfmpeg() {
  try { const v = execFileSync('ffmpeg', ['-hide_banner', '-encoders'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString(); if (!/libx264/.test(v)) throw new Error('libx264 absent'); }
  catch (e) { console.error('❌ ffmpeg (avec libx264) est introuvable : installez-le (apt-get install -y ffmpeg). Rien n’a été tourné.'); process.exit(2); }
}
const lancer = () => chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--hide-scrollbars', '--no-proxy-server', '--disable-gpu-compositing', '--font-render-hinting=none'] });

// ── 1. LES RUSHES ───────────────────────────────────────────────────────────
// Le pointeur (un doigt sur le téléphone, une flèche sur l'ordinateur) est dessiné DANS
// la page de l'app, au-dessus de tout, sans jamais recevoir de clic.
const POINTEUR = `(() => { if (document.getElementById('__rs_p')) return; const d = document.createElement('div'); d.id = '__rs_p';
  d.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none;opacity:0';
  d.innerHTML = window.__rsMobile
    ? '<div id="__rs_r" style="position:absolute;left:-26px;top:-26px;width:52px;height:52px;border-radius:50%;border:2px solid rgba(255,255,255,.7);opacity:0"></div><div id="__rs_d" style="position:absolute;left:-22px;top:-22px;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.28);box-shadow:0 0 0 2px rgba(255,255,255,.92),0 4px 14px rgba(0,0,0,.35)"></div>'
    : '<div id="__rs_r" style="position:absolute;left:-22px;top:-22px;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.22);opacity:0"></div><svg id="__rs_d" width="26" height="34" viewBox="0 0 26 34" style="position:absolute;left:-3px;top:-2px;filter:drop-shadow(0 2px 4px rgba(0,0,0,.45))"><path d="M3 2 L3 26 L9.5 20 L14 31 L18.5 29 L14 18.5 L23 18.5 Z" fill="#111" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>';
  document.documentElement.appendChild(d); })()`;

class Rush {
  constructor(def, dossier, langue) {
    this.def = def; this.dossier = dossier; this.langue = langue;
    this.A = APPAREILS[def.appareil];
    this.i = 0; this.marques = {}; this.p = null; this.pAnim = null;
  }
  async demarrer(nav) {
    await demarrerServeur();
    const A = this.A, m = this.monde = fabriqueMonde();
    this.ctx = await nav.newContext({ viewport: { width: A.w, height: A.h }, deviceScaleFactor: A.dsf, isMobile: A.mobile, hasTouch: A.mobile, locale: 'fr-FR', timezoneId: 'Europe/Paris', colorScheme: 'dark', serviceWorkers: 'block' });
    await this.ctx.clock.install({ time: new Date(m.maintenant) });
    // L'abonnement : servi « actif » (sinon l'app dit « ton offre n'a pas pu être lue » sur chaque écran du tournage).
    const apiMonde = m.api;
    m.api = async (u, meth, corps) => (/mode=abonnement/.test(u) ? { body: { ok: true, plan: 'pro', acces: true, statut: 'active', obligatoire: true } } : apiMonde ? apiMonde(u, meth, corps) : undefined);
    // Ses habitudes (deux fiches d'accord sur la catégorie et le colis) : ce que le moteur par règles relit (src/enAttente/remplirFiche.js).
    await servirBase(this.ctx, m);
    const session = { access_token: m.jeton, refresh_token: 'r', expires_at: Date.parse(m.maintenant) + 864e5, user: { id: m.uid, email: m.email } };
    await this.ctx.addInitScript(([s, local, langue, mobile]) => {
      try {
        window.__rsMobile = mobile;
        if (langue !== 'fr') globalThis.__vrmBancLangues = true;   // le choix de langue est caché en production (18 déc.) : le tournage l'ouvre
        if (!sessionStorage.getItem('rs_init')) {
          localStorage.setItem('vrm_session', JSON.stringify(s));
          localStorage.setItem('vrm_local_owner', s.user.id);
          localStorage.setItem('vinted_dark', 'true');
          localStorage.setItem('vrm_langue', langue);
          localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'film' }));
          localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'film' }));
          for (const k in local) localStorage.setItem(k, typeof local[k] === 'string' ? local[k] : JSON.stringify(local[k]));
          sessionStorage.setItem('rs_init', '1');
        }
        window.__filmQ = (sel) => {
          const vis = (e) => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
          if (sel.startsWith('texte:')) { const t = sel.slice(6); let best = null; for (const e of document.querySelectorAll('body *')) { if (!vis(e) || !(e.innerText || '').includes(t)) continue; if (!best || best.contains(e)) best = e; } return best; }
          const mm = /^(\d+)@(.+)$/.exec(sel); if (mm) return [...document.querySelectorAll(mm[2])].filter(vis)[+mm[1]] || null;
          return [...document.querySelectorAll(sel)].find(vis) || null;
        };
        const st = document.createElement('style');
        st.textContent = "html:root,html:root body{--vrm-police:'Inter',-apple-system,BlinkMacSystemFont,sans-serif !important;--n-police:'Inter',-apple-system,sans-serif !important}*{scrollbar-width:none!important}::-webkit-scrollbar{display:none!important}";
        (document.head || document.documentElement).appendChild(st);
      } catch (_) {}
    }, [session, this.def.local || {}, this.langue, A.mobile]);
    // L'IA de Chrome (API Prompt, sur l'appareil, ordinateur seulement) n'existe pas dans le navigateur du tournage :
    // `ia` la REMPLACE par une réponse type, servie au rythme d'un vrai modèle (`iaMs`). Dit dans le rapport du tournage.
    if (this.def.ia) await this.ctx.addInitScript(([sortie, ms]) => {
      const rep = JSON.stringify(sortie);
      const session = { prompt: () => new Promise((ok) => setTimeout(() => ok(rep), ms)), promptStreaming: undefined, destroy() {}, clone() { return session; } };
      window.LanguageModel = { availability: async () => 'available', params: async () => ({ defaultTopK: 3, maxTopK: 8, defaultTemperature: 1 }), create: async () => session };
    }, [this.def.ia, this.def.iaMs || 1800]);
    // L'EXTENSION n'est pas installée dans le navigateur du tournage : `pont` joue son rôle (comme les bancs
    // republier-*.cjs) — connectée, à jour, un onglet vinted.fr sur le compte `uid` ; chaque republication est
    // « faite » après `ms` (aucune requête vers Vinted : le tournage est hors ligne). Dit dans le rapport.
    if (this.def.pont) {
      const version = (/EXT_ATTENDUE = '([\d.]+)'/.exec(fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8')) || [])[1] || '5.747.0';
      await this.ctx.addInitScript((o) => {
        const post = (m) => window.postMessage(m, '*');
        window.addEventListener('message', (e) => {
          const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
          if (d.__vmr === 'ping') post({ __vmr: 'ready', version: o.version });
          if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version: o.version, code: o.version, ext: 'film-ext', vrm: { ok: true, connecte: true, email: '' }, vinted: { uid: o.uid, login: o.login }, cmds: {}, repub: { onglet: true, frein: null } } });
          if (d.__vmr === 'cmd' && d.cmd === 'recreerVinted') setTimeout(() => post({ __vmr: 'cmd:result', reqId: d.reqId, resp: { accepte: true, etape: 'fait', nouvelId: String(99000 + Number(d.id) % 1000), nouveau: d.prix } }), o.ms);
          else if (d.__vmr === 'cmd') post({ __vmr: 'cmd:result', reqId: d.reqId, resp: { accepte: true, etape: 'recent' } });
        });
        post({ __vmr: 'ready', version: o.version });
      }, { version, uid: this.def.pont.uid || '4101', login: this.def.pont.login || 'vendeur_1', ms: this.def.pont.ms || 900 });
    }
    this.pg = await this.ctx.newPage();
    this.erreurs = [];
    this.pg.on('pageerror', (e) => this.erreurs.push(String(e.message || e).slice(0, 160)));
    this.cdp = await this.ctx.newCDPSession(this.pg);
    await this.pg.goto(`http://127.0.0.1:${PORT}/?tab=${this.def.tab || 'journee'}`, { waitUntil: 'load' });
    await this.pg.waitForSelector('.vrm-main', { timeout: 90000 });
    for (let k = 0; k < 30; k++) { await this.pg.clock.runFor(100); await this.pg.waitForTimeout(80); }
    await this.pg.evaluate(POINTEUR);
    // La couleur de la barre d'état du téléphone : le fond du haut de l'app.
    this.fondHaut = await this.pg.evaluate(() => { for (let e = document.elementFromPoint(195, 4); e; e = e.parentElement) { const b = getComputedStyle(e).backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b; } return getComputedStyle(document.body).backgroundColor; });
    // L'horloge s'arrête : désormais elle n'avance qu'image par image.
    const tp = await this.pg.evaluate(() => Date.now());
    for (const pas of [400, 5e3, 6e4, 36e5]) { try { await this.pg.clock.pauseAt(new Date(tp + pas)); break; } catch (e) { if (!/past/i.test(String(e && e.message))) throw e; } }
    fs.mkdirSync(this.dossier, { recursive: true });
  }
  async image() {
    const dt = 1000 / IPS;
    if (this.pAnim) this.pAnim(this.i / IPS);
    await this.pg.evaluate((dt) => {
      const vus = window.__rsVus || (window.__rsVus = new WeakSet());
      for (const a of document.getAnimations()) {
        if (!vus.has(a)) { vus.add(a); try { a.pause(); a.currentTime = 0; } catch (_) {} continue; }
        try { a.pause(); a.currentTime = (Number(a.currentTime) || 0) + dt; } catch (_) {}
      }
    }, dt).catch(() => {});
    await this.pg.clock.runFor(Math.round((this.i + 1) * dt) - Math.round(this.i * dt));
    const { data } = await this.cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 82, optimizeForSpeed: true, clip: { x: 0, y: 0, width: this.A.w, height: this.A.h, scale: this.A.dsf } });
    fs.writeFileSync(path.join(this.dossier, String(this.i).padStart(5, '0') + '.jpg'), Buffer.from(data, 'base64'));
    this.i++;
  }
  async jouer(s) { for (let k = 0, n = Math.round(s * IPS); k < n; k++) await this.image(); }
  async centre(sel) {
    return this.pg.evaluate((sel) => { const e = window.__filmQ(sel); if (!e) return null; e.scrollIntoView({ block: 'nearest', behavior: 'instant' }); const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, sel);
  }
  poser(etat) { return this.pg.evaluate((e) => { const d = document.getElementById('__rs_p'); if (!d) return; d.style.opacity = e.o; d.style.transform = `translate(${e.x}px,${e.y}px)`; const p = document.getElementById('__rs_d'), r = document.getElementById('__rs_r'); if (p) p.style.transform = `scale(${e.k})`; if (r) { r.style.opacity = e.ro; r.style.transform = `scale(${e.rk})`; } }, etat); }
  // Le pointeur glisse jusqu'à la cible (0,45 s), appuie, l'onde s'ouvre ; puis le VRAI toucher.
  async toucher(sel, { cliquer = false } = {}) {
    const c = await this.attendre(sel, 6);
    if (!c) { console.log(`   (rush ${this.def.appareil} : « ${sel} » introuvable, geste sauté)`); return; }
    await this.pg.evaluate(POINTEUR);
    const de = this.p || { x: c.x + (this.A.mobile ? 40 : 160), y: c.y + (this.A.mobile ? 120 : 90) };
    const n = Math.round(0.45 * IPS);
    for (let k = 1; k <= n; k++) { const q = easeInOut(k / n); await this.poser({ x: de.x + (c.x - de.x) * q, y: de.y + (c.y - de.y) * q, o: this.p ? 1 : Math.min(1, k / (n * 0.5)), k: 1, ro: 0, rk: 1 }); await this.image(); }
    for (let k = 1; k <= 3; k++) { await this.poser({ x: c.x, y: c.y, o: 1, k: 1 - 0.14 * (k / 3), ro: 0, rk: 1 }); await this.image(); }
    if (this.A.mobile) await this.pg.touchscreen.tap(c.x, c.y); else await this.pg.mouse.click(c.x, c.y);
    if (cliquer) void 0;
    const m = Math.round(0.4 * IPS);
    for (let k = 1; k <= m; k++) { const q = easeOut(k / m); await this.poser({ x: c.x, y: c.y, o: this.A.mobile ? 1 - q * 0.9 : 1, k: 0.86 + 0.14 * q, ro: 0.9 * (1 - q), rk: 1 + 1.3 * q }); await this.image(); }
    this.p = { x: c.x, y: c.y };
    if (this.A.mobile) { await this.poser({ x: c.x, y: c.y, o: 0, k: 1, ro: 0, rk: 1 }); this.p = null; }
  }
  async attendre(sel, max = 6) {
    for (let k = 0; k < max * IPS; k++) { const c = await this.centre(sel).catch(() => null); if (c) return c; await this.image(); }
    // Un morceau chargé à la demande arrive en temps RÉEL : on attend sans tourner d'image.
    for (let k = 0; k < 100; k++) { await this.pg.waitForTimeout(100); await this.pg.clock.runFor(16); const c = await this.centre(sel).catch(() => null); if (c) return c; }
    return null;
  }
  async defiler(sel, y, duree = 1) {
    const y0 = await this.pg.evaluate((sel) => { const e = sel ? window.__filmQ(sel) : document.scrollingElement; return e ? e.scrollTop : 0; }, sel);
    const n = Math.max(1, Math.round(duree * IPS));
    for (let k = 1; k <= n; k++) { const v = y0 + (y - y0) * easeInOut(k / n); await this.pg.evaluate(([sel, v]) => { const e = sel ? window.__filmQ(sel) : document.scrollingElement; if (e) e.scrollTo({ top: v, behavior: 'instant' }); }, [sel, v]); await this.image(); }
  }
  async defilerVers(sel, { marge = 140, duree = 1 } = {}) {
    await this.attendre(sel, 4);
    const info = await this.pg.evaluate(([sel, marge]) => {
      const el = window.__filmQ(sel); if (!el) return null;
      let c = el.parentElement; while (c && c !== document.body) { const s = getComputedStyle(c); if (/(auto|scroll)/.test(s.overflowY) && c.scrollHeight > c.clientHeight + 2) break; c = c.parentElement; }
      const sc = !c || c === document.body ? document.scrollingElement : c;
      if (sc !== document.scrollingElement) sc.setAttribute('data-rs-defile', '1');
      const top = el.getBoundingClientRect().top - (sc === document.scrollingElement ? 0 : sc.getBoundingClientRect().top) + sc.scrollTop - marge;
      return { sel: sc === document.scrollingElement ? null : '[data-rs-defile="1"]', y: Math.max(0, Math.min(top, sc.scrollHeight - sc.clientHeight)) };
    }, [sel, marge]);
    if (info) await this.defiler(info.sel, info.y, duree);
  }
  async taper(sel, texte) {
    await this.toucher(sel);
    for (const ch of texte) { await this.pg.keyboard.type(ch); await this.image(); await this.image(); }
  }
  async gestes(liste) {
    for (const g of liste) {
      if (g.jouer != null) await this.jouer(g.jouer);
      else if (g.toucher) await this.toucher(g.toucher);
      else if (g.cliquer) { const c = await this.attendre(g.cliquer, 6); if (c) { if (this.A.mobile) await this.pg.touchscreen.tap(c.x, c.y); else await this.pg.mouse.click(c.x, c.y); } else console.log(`   (rush : « ${g.cliquer} » introuvable)`); await this.image(); }
      else if (g.attendre) { const ok = await this.attendre(g.attendre, g.max || 8); if (!ok) console.log(`   (rush : attendu en vain « ${g.attendre} »)`); }
      else if (g.defilerVers) await this.defilerVers(g.defilerVers, g);
      else if ('defiler' in g) await this.defiler(g.defiler, g.y, g.duree || 1);
      else if (g.photos) {
        const fichiers = g.photos.map((p) => path.join(RACINE, p));
        // `via` : le bouton touché ouvre le sélecteur de fichiers du système ; la photo y est choisie.
        if (g.via) { const choix = this.pg.waitForEvent('filechooser', { timeout: 15000 }); await this.toucher(g.via); (await choix).setFiles(fichiers); }
        else await this.pg.setInputFiles(g.sel || 'input[data-ea-fichiers]', fichiers);
        await this.image();
      }
      else if (g.taper != null) await this.taper(g.sel, g.taper);
      else if (g.marque) this.marques[g.marque] = this.i;
      else if (g.survol) { const c = await this.attendre(g.survol, 4); if (c) await this.pg.mouse.move(c.x, c.y); }
      else throw new Error('geste inconnu : ' + JSON.stringify(g));
    }
  }
}
const bez = (x1, y1, x2, y2) => (x) => {
  if (x <= 0) return 0; if (x >= 1) return 1;
  let t = x; for (let k = 0; k < 8; k++) { const cx = 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3 - x; const d = 3 * x1 * (1 - t) ** 2 + 6 * (x2 - x1) * t * (1 - t) + 3 * (1 - x2) * t * t; if (Math.abs(d) < 1e-6) break; t -= cx / d; t = Math.max(0, Math.min(1, t)); }
  return 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
};
const easeOut = bez(0.23, 1, 0.32, 1), easeInOut = bez(0.77, 0, 0.175, 1);

async function tournerRush(video, id, langue) {
  const script = lireScript(video);
  const def = script.rushes[id];
  const dossier = path.join(travail(video, langue), id);
  fs.rmSync(dossier, { recursive: true, force: true });
  const nav = await lancer();
  const t0 = Date.now();
  try {
    const r = new Rush(def, dossier, langue);
    await r.demarrer(nav);
    r.marques.debut = 0;
    await r.gestes(def.gestes || []);
    await r.jouer(def.queue != null ? def.queue : 1.5);
    fs.writeFileSync(path.join(dossier, 'rush.json'), JSON.stringify({ appareil: def.appareil, n: r.i, ips: IPS, marques: r.marques, fondHaut: r.fondHaut, erreurs: r.erreurs }));
    console.log(`   rush ${id} (${def.appareil}) : ${(r.i / IPS).toFixed(1)} s, marques ${JSON.stringify(r.marques)}, ${Math.round((Date.now() - t0) / 1000)} s${r.erreurs.length ? ' — erreurs de page : ' + r.erreurs.join(' | ') : ''}`);
  } finally { await nav.close(); fermerServeur(); }
}

// ── 2. LE MONTAGE ───────────────────────────────────────────────────────────
// Le fond : l'ardoise de VRM la nuit (#22262B, src/natif/jetons.css), éclairée d'en haut.
// L'accent : l'ardoise claire de VRM la nuit (#C9D6E3, --n-accent) — la SEULE couleur :
// le mot surligné, encre sombre sur ce pâle. Police : Inter Display (la parente d'Inter, la police de l'app).
const COMPO_HTML = `<!doctype html><html><head><meta charset="utf-8"><style>
:root{--fond:#22262B;--encre:#F4F5F7;--gris:#A9B1BA;--accent:#C9D6E3;--accent-encre:#16181D}
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:var(--fond);color:var(--encre);
  font-family:'Inter Display','Inter',sans-serif;-webkit-font-smoothing:antialiased;text-rendering:geometricPrecision}
#fond{position:absolute;inset:0;background:radial-gradient(120% 60% at 50% 0%,#343A42 0%,#262A30 45%,#1C1F23 100%)}
#lueur{position:absolute;left:-40%;top:30%;width:180%;height:70%;border-radius:50%;background:radial-gradient(closest-side,rgba(201,214,227,.10),rgba(201,214,227,0));will-change:transform}
.app{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform,opacity}
/* LE TÉLÉPHONE (générique) : coque arrondie, bord fin, un point de caméra, la barre d'accueil. */
#tel .coque{position:absolute;inset:0;border-radius:58px;background:linear-gradient(150deg,#4A4F57,#1E2125 38%,#2C3036);
  box-shadow:0 0 0 1.5px #0B0C0E inset,0 0 0 4px #3A3F46 inset,0 50px 90px -30px rgba(0,0,0,.65),0 20px 40px -20px rgba(0,0,0,.5)}
#tel .ecran{position:absolute;left:12px;top:12px;width:390px;height:844px;border-radius:47px;overflow:hidden;background:#22262B}
#tel .barre{position:absolute;left:0;top:0;width:390px;height:47px;display:flex;align-items:center;justify-content:space-between;padding:0 30px 0 40px;box-sizing:border-box;font:600 16px/1 'Inter',sans-serif;color:#fff}
#tel .cam{position:absolute;left:50%;top:15px;width:13px;height:13px;margin-left:-6.5px;border-radius:50%;background:#050506;box-shadow:0 0 0 2px #15171A}
#tel img.vue{position:absolute;left:0;top:47px;width:390px;height:797px;display:block}
#tel .accueil{position:absolute;left:50%;bottom:8px;width:134px;height:5px;margin-left:-67px;border-radius:3px;background:rgba(255,255,255,.85)}
/* L'ORDINATEUR PORTABLE (générique) : un écran à bord fin, le socle. */
#pc .cadre{position:absolute;left:0;top:0;width:1560px;height:1003px;border-radius:30px 30px 0 0;background:#0D0E10;box-shadow:0 0 0 3px #3A3F46 inset}
#pc .cam{position:absolute;left:50%;top:12px;width:9px;height:9px;margin-left:-4.5px;border-radius:50%;background:#26292E}
#pc img.vue{position:absolute;left:24px;top:34px;width:1512px;height:945px;display:block;border-radius:4px}
#pc .socle{position:absolute;left:-90px;top:1003px;width:1740px;height:44px;border-radius:0 0 26px 26px;background:linear-gradient(180deg,#5B616A 0%,#3B4047 55%,#24272C 100%)}
#pc .socle i{position:absolute;left:50%;top:0;width:240px;height:14px;margin-left:-120px;border-radius:0 0 14px 14px;background:#2A2E34}
#pc .ombre{position:absolute;left:-60px;top:1040px;width:1680px;height:60px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.55),rgba(0,0,0,0))}
/* LES MOTS */
.bloc{position:absolute;left:28px;right:28px;text-align:center}
.ligne{display:block;white-space:nowrap;transform-origin:50% 60%}
.mot{display:inline-block;overflow:hidden;vertical-align:top;padding:0 .04em .08em;margin:0 -.04em -.08em}
.mot>span{display:inline-block;position:relative;will-change:transform}
.mot .sur{position:absolute;left:-.08em;right:-.08em;top:.1em;bottom:.02em;border-radius:.14em;background:var(--accent);transform-origin:0 50%;z-index:-1}
.mot .tx{font-weight:inherit;position:relative}
.mot.acc>span{z-index:0;isolation:isolate}
.mot.acc .tx{-webkit-background-clip:text;background-clip:text;color:transparent;background-image:linear-gradient(90deg,var(--accent-encre) 0%,var(--encre) 0%)}
.t{font-weight:800;letter-spacing:-.035em;line-height:1.02;margin:0}
.s{font-family:'Inter',sans-serif;font-weight:500;color:var(--gris);letter-spacing:-.01em;line-height:1.3;font-size:21px;margin:16px 0 0}
.s .mot>span{will-change:opacity,transform}
#voile{position:absolute;left:0;right:0;top:0;height:330px;background:linear-gradient(180deg,rgba(24,27,31,.96) 0%,rgba(24,27,31,.9) 45%,rgba(24,27,31,0) 100%);opacity:0;pointer-events:none}
#fin{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;opacity:0}
#fin img{width:120px;height:120px;border-radius:28px;box-shadow:0 24px 50px -18px rgba(0,0,0,.6)}
#fin .url{font-weight:800;letter-spacing:-.04em;font-size:62px}
#fin .phrase{font-family:'Inter',sans-serif;font-weight:500;color:var(--gris);font-size:22px;text-align:center;max-width:460px;line-height:1.35;text-wrap:balance}
#fin .prix{font-family:'Inter',sans-serif;font-weight:600;font-size:22px;color:var(--accent-encre);background:var(--accent);padding:10px 18px;border-radius:14px}
</style></head><body>
<div id="fond"></div><div id="lueur"></div>
<div class="app" id="pc" style="width:1560px;height:1003px;opacity:0"><div class="ombre"></div><div class="cadre"><div class="cam"></div><img class="vue" alt=""></div><div class="socle"><i></i></div></div>
<div class="app" id="tel" style="width:414px;height:868px;opacity:0"><div class="coque"></div><div class="ecran"><div class="barre" id="barre"><span>9:41</span><span style="display:flex;gap:6px;align-items:center">
  <svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" fill="currentColor"/><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="currentColor"/><rect x="10" y="3" width="3" height="9" rx="1" fill="currentColor"/><rect x="15" y="0" width="3" height="12" rx="1" fill="currentColor"/></svg>
  <svg width="26" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="22" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".45"/><rect x="2" y="2" width="16" height="9" rx="2" fill="currentColor"/></svg></span></div>
  <div class="cam"></div><img class="vue" alt=""><div class="accueil"></div></div></div>
<div id="voile"></div><div id="mots"></div>
<div id="fin"><img src="/logo.png" alt=""><div class="url">vrm.center</div><div class="phrase" id="finphrase"></div><div class="prix" id="finprix" style="display:none"></div></div>
<script>
const blocs={};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const bez=(x1,y1,x2,y2)=>(x)=>{if(x<=0)return 0;if(x>=1)return 1;let t=x;for(let k=0;k<8;k++){const cx=3*x1*t*(1-t)**2+3*x2*t*t*(1-t)+t**3-x;const d=3*x1*(1-t)**2+6*(x2-x1)*t*(1-t)+3*(1-x2)*t*t;if(Math.abs(d)<1e-6)break;t-=cx/d;t=clamp(t);}return 3*y1*t*(1-t)**2+3*y2*t*t*(1-t)+t**3;};
const sortie=bez(.23,1,.32,1), dedans=bez(.77,0,.175,1), accel=bez(.5,0,.75,0);
// Ressort sobre (bounce ≈ 0,2) : un léger dépassement, posé en ~0,6 s.
const ressort=(x)=>{if(x<=0)return 0;if(x>=1)return 1;const w=11,z=.62;return 1-Math.exp(-z*w*x)*Math.cos(w*Math.sqrt(1-z*z)*x);};
// Un texte : « *mot* » surligné, « | » à la ligne. Chaque mot est un masque (le mot monte dedans).
function fabriquer(id,b){
  const el=document.createElement('div');el.className='bloc';
  const t=document.createElement('p');t.className='t';t.style.fontSize=b.taille+'px';
  b.texte.split('|').forEach((l)=>{const li=document.createElement('span');li.className='ligne';
    l.trim().split(/\\s+/).forEach((w,i)=>{if(i)li.appendChild(document.createTextNode(' '));
      const acc=/^\\*.*\\*[.,;:!?…]*$/.test(w);const m=document.createElement('span');m.className='mot'+(acc?' acc':'');
      const s=document.createElement('span');const tx=document.createElement('b');tx.className='tx';tx.textContent=w.replace(/\\*/g,'').replace(/~/g,'\\u00a0');s.appendChild(tx);
      if(acc){const sur=document.createElement('i');sur.className='sur';s.prepend(sur);}
      m.appendChild(s);li.appendChild(m);});
    t.appendChild(li);});
  el.appendChild(t);
  if(b.sous){const s=document.createElement('p');s.className='s';b.sous.split(/\\s+/).forEach((w,i)=>{if(i)s.appendChild(document.createTextNode(' '));const m=document.createElement('span');m.className='mot';const x=document.createElement('span');x.textContent=w.replace(/~/g,'\\u00a0');m.appendChild(x);s.appendChild(m);});el.appendChild(s);}
  document.getElementById('mots').appendChild(el);
  // Rien n'est jamais coupé : une ligne trop large rapetisse tout le bloc (≤ 484 px).
  const lignes=[...t.querySelectorAll('.ligne')];const larg=Math.max(...lignes.map((l)=>l.getBoundingClientRect().width));
  if(larg>484)t.style.fontSize=(b.taille*484/larg).toFixed(2)+'px';
  const h=el.getBoundingClientRect().height;
  el.style.top=(b.style==='haut'?Math.max(60,b.y-h/2):b.style==='bas'?(b.y-h/2):(b.y-h/2))+'px';
  blocs[id]={el,mots:[...t.querySelectorAll('.mot')],lignes,sous:[...el.querySelectorAll('.s .mot>span')]};
  return blocs[id];
}
function poserMots(liste){
  const vus=new Set();
  for(const b of liste){
    vus.add(b.id);const B=blocs[b.id]||fabriquer(b.id,b);
    const a=b.age, r=b.restant, n=B.mots.length;
    const pas=Math.min(.085,.5/Math.max(1,n));
    B.mots.forEach((m,i)=>{const s=m.firstChild;
      const k=ressort(clamp((a-.05-i*pas)/.62));
      // la sortie : les mots repartent vers le haut, en cascade rapide.
      const ks=accel(clamp((.34-(r-i*.025))/.3));
      const y=(1-k)*105-ks*110;
      s.style.transform='translateY('+y.toFixed(2)+'%)';
      // Le surlignage balaie le mot de gauche à droite ; l'encre du mot change EXACTEMENT sous lui (jamais sombre sur sombre).
      const sur=s.querySelector('.sur');if(sur){const ks=sortie(clamp((a-.32-i*pas)/.45));sur.style.transform='scaleX('+ks.toFixed(4)+')';
        const p=(ks*116-8).toFixed(2);s.querySelector('.tx').style.backgroundImage='linear-gradient(90deg,var(--accent-encre) '+p+'%,var(--encre) '+p+'%)';}});
    // la ligne qui porte UN seul mot géant : un petit coup d'échelle à l'arrivée.
    if(b.punch)B.lignes.forEach((l,j)=>{const k=sortie(clamp((a-j*.12)/.55));l.style.transform='scale('+(1.18-.18*k).toFixed(4)+')';});
    const d0=.2+n*pas;
    B.sous.forEach((s,i)=>{const k=sortie(clamp((a-d0-i*.03)/.45));const ks=accel(clamp((.3-r)/.25));s.style.opacity=(k*(1-ks)).toFixed(3);s.style.transform='translateY('+((1-k)*10-ks*6).toFixed(2)+'px)';});
  }
  for(const id in blocs)if(!vus.has(id)){blocs[id].el.remove();delete blocs[id];}
}
function poserAppareil(el,p,base){
  if(!p||p.o<=0.001){el.style.opacity=0;return;}
  // p : centre (x, y) de l'écran sur la page, largeur d'écran affichée w, rotation r, point visé (fx, fy).
  const s=p.w/base.ew, fx=(p.fx??.5)*base.ew, fy=(p.fy??.5)*base.eh;
  const tx=p.x-(base.ex+fx)*s, ty=p.y-(base.ey+fy)*s;
  el.style.transformOrigin=(base.ex+fx)+'px '+(base.ey+fy)+'px';
  el.style.transform='translate('+tx.toFixed(3)+'px,'+ty.toFixed(3)+'px) scale('+s.toFixed(5)+') rotate('+(p.r||0).toFixed(3)+'deg)';
  el.style.transformOrigin='0 0';
  el.style.transform='translate('+tx.toFixed(3)+'px,'+ty.toFixed(3)+'px) scale('+s.toFixed(5)+')'+(p.r?' rotate('+p.r.toFixed(3)+'deg)':'');
  el.style.opacity=p.o;
}
const BASE={tel:{ex:12,ey:12,ew:390,eh:844},pc:{ex:24,ey:34,ew:1512,eh:945}};
function charger(img,src){ if(!src){return Promise.resolve();} if(img.dataset.src===src)return Promise.resolve(); img.dataset.src=src; img.src=src; return Promise.race([img.decode().catch(()=>{}),new Promise((r)=>setTimeout(r,4000))]); }
window.__rendre=async(e)=>{
  document.getElementById('lueur').style.transform='translate('+(Math.sin(e.t*.35)*30).toFixed(2)+'px,'+(Math.cos(e.t*.27)*24).toFixed(2)+'px)';
  poserAppareil(document.getElementById('tel'),e.tel,BASE.tel);
  poserAppareil(document.getElementById('pc'),e.pc,BASE.pc);
  if(e.barre)document.getElementById('barre').style.background=e.barre;
  document.getElementById('voile').style.opacity=e.voile||0;
  poserMots(e.mots);
  const f=document.getElementById('fin');f.style.opacity=e.fin.k;f.style.transform='scale('+(0.94+0.06*e.fin.k).toFixed(4)+')';
  if(e.fin.phrase!=null)document.getElementById('finphrase').textContent=e.fin.phrase;
  const p=document.getElementById('finprix');if(e.fin.prix){p.textContent=e.fin.prix;p.style.display='';}else p.style.display='none';
  await Promise.all([charger(document.querySelector('#tel img.vue'),e.telSrc),charger(document.querySelector('#pc img.vue'),e.pcSrc)]);
};
</script></body></html>`;

// Les placements nommés des appareils (centre de l'écran x, y ; largeur d'écran affichée w).
const PLACEMENTS = {
  tel: {
    centre: { x: 270, y: 640, w: 292 }, bas: { x: 270, y: 700, w: 280 }, gros: { x: 270, y: 640, w: 340 },
    droite: { x: 392, y: 700, w: 186, r: 0 }, cache: { x: 270, y: 1500, w: 292, o: 0 }, entree: { x: 270, y: 1350, w: 292 },
  },
  pc: {
    centre: { x: 270, y: 610, w: 500 }, gros: { x: 270, y: 620, w: 860 }, haut: { x: 250, y: 560, w: 470 },
    cache: { x: 270, y: 1400, w: 500, o: 0 }, entree: { x: 270, y: 1300, w: 500 },
  },
};
function placement(quel, v) {
  if (!v) return null;
  const base = typeof v === 'string' ? PLACEMENTS[quel][v] : { ...(PLACEMENTS[quel][v.de || 'centre']), ...v };
  return { o: 1, r: 0, fx: 0.5, fy: 0.5, ...base };
}
const lerpP = (a, b, k) => {
  if (!a && !b) return null;
  const A = a || { ...b, y: b.y + 700, o: 0 }, B = b || { ...a, y: a.y + 700, o: 0 };
  const o = {}; for (const c of ['x', 'y', 'w', 'r', 'fx', 'fy', 'o']) o[c] = (A[c] ?? 0) + ((B[c] ?? 0) - (A[c] ?? 0)) * k;
  return o;
};

function lireScript(video) { return JSON.parse(fs.readFileSync(path.join(DOSSIER_SCRIPTS, video + '.json'), 'utf8')); }
function lireTextes(langue) { return JSON.parse(fs.readFileSync(path.join(DOSSIER_SCRIPTS, 'textes', langue + '.json'), 'utf8')); }
function travail(video, langue) { return path.join(SORTIE, '.travail', `${video}-${langue}`); }

async function monter(video, langue, { prix }) {
  const script = lireScript(video), T = lireTextes(langue);
  const txt = (k) => { if (!k) return ''; if (!(k in T)) throw new Error(`texte « ${k} » absent de textes/${langue}.json`); return T[k]; };
  const tw = travail(video, langue);
  const rushes = {};
  for (const id of Object.keys(script.rushes || {})) rushes[id] = JSON.parse(fs.readFileSync(path.join(tw, id, 'rush.json'), 'utf8'));
  // La ligne du temps : chaque scène, son début, et pour chaque appareil le rush qui joue.
  let t = 0; const plans = [];
  for (const sc of script.scenes) { plans.push({ ...sc, t0: t, t1: t + sc.duree }); t += sc.duree; }
  const finDuree = script.fin ? (script.fin.duree || 2.6) : 0;
  const total = t + finDuree;
  // Où en est chaque appareil dans son rush : un appareil garde son rush tant qu'une scène le montre.
  const etatAppareil = (quel, sc, age) => {
    const id = sc[quel === 'tel' ? 'rushTel' : 'rushPc'] || (sc.rush && rushes[sc.rush] && (rushes[sc.rush].appareil === 'telephone') === (quel === 'tel') ? sc.rush : null);
    if (!id) return null;
    const R = rushes[id]; const dep = sc[quel === 'tel' ? 'depuisTel' : 'depuisPc'] || sc.depuis;
    const i0 = (dep != null ? (typeof dep === 'number' ? Math.round(dep * R.ips) : (R.marques[dep] ?? (console.log(`   (marque « ${dep} » absente du rush ${id})`), 0))) : 0) + Math.round((sc.decalage || 0) * R.ips);
    const i = Math.min(R.n - 1, Math.max(0, i0 + Math.floor(age * (sc.vitesse || 1) * R.ips)));
    return { src: `/rush/${id}/${String(i).padStart(5, '0')}.jpg`, barre: R.fondHaut };
  };
  // Le placement d'un appareil À L'INSTANT `age` de sa scène : « tel »/« pc » au début, « telVers »/« pcVers » à la fin
  // (la caméra avance pendant toute la scène, en douceur : un zoom, un panoramique sur la zone d'action).
  const placementDe = (sc, quel, age = 0) => {
    const v = sc[quel];
    let p;
    if (v) p = placement(quel, v);
    else {
      const montre = sc.plan === 'les-deux' || (quel === 'tel' ? sc.plan === 'telephone' : sc.plan === 'ordinateur');
      if (!montre) return null;
      p = placement(quel, sc.plan === 'les-deux' ? (quel === 'tel' ? 'droite' : 'haut') : 'centre');
    }
    const vers = sc[quel + 'Vers'];
    if (!vers) return p;
    const q = placement(quel, typeof vers === 'string' ? vers : { de: typeof v === 'string' ? v : (v && v.de) || 'centre', ...(typeof v === 'object' ? v : {}), ...vers });
    return lerpP(p, q, easeInOut(Math.min(1, Math.max(0, (age - (sc.versDepuis || 0)) / ((sc.versDuree || sc.duree) - 0.0001)))));
  };
  const etat = (t) => {
    let k = plans.findIndex((p) => t >= p.t0 && t < p.t1); if (k < 0) k = plans.length - 1;
    const sc = plans[k], age = t - sc.t0, enFin = t >= plans[plans.length - 1].t1;
    const prec = plans[k - 1];
    const trans = sc.transition != null ? sc.transition : 0.7;
    const kk = enFin ? 1 : ressortJs(Math.min(1, age / trans));
    const e = { t, mots: [], fin: { k: 0 } };
    for (const quel of ['tel', 'pc']) {
      const cible = placementDe(sc, quel, age), avant = prec ? placementDe(prec, quel, prec.duree) : null;
      let p = enFin ? null : lerpP(avant, cible, avant || cible ? kk : 1);
      if (!avant && cible && !prec) p = lerpP({ ...cible, y: cible.y + 760, o: 1 }, cible, kk);
      // Un appareil qui ne joue plus garde la dernière image de sa scène pendant qu'il sort.
      let a = cible ? etatAppareil(quel, sc, age) : (prec && avant ? etatAppareil(quel, prec, prec.duree) : null);
      if (enFin) { const dern = plans[plans.length - 1]; const pd = placementDe(dern, quel, dern.duree); const q = dedansJs(Math.min(1, (t - dern.t1) / 0.6)); p = pd ? lerpP(pd, { ...pd, y: pd.y + 40, w: pd.w * 0.92, o: 0 }, q) : null; a = pd ? etatAppareil(quel, dern, dern.duree) : null; }
      e[quel] = p; if (a) { e[quel + 'Src'] = a.src; if (quel === 'tel') e.barre = a.barre; }
    }
    e.telSrc = e.telSrc || null; e.pcSrc = e.pcSrc || null;
    if (!enFin && sc.texte) {
      const style = sc.style || (sc.plan === 'texte' ? 'geant' : 'haut');
      const taille = sc.taille || (style === 'geant' ? 84 : 50);
      const y = sc.y || (style === 'geant' ? 470 : style === 'haut' ? 165 : 860);
      if (style === 'haut') e.voile = Math.min(1, (enFin ? 0 : 1)) * Math.min(1, ((prec && prec.texte && (prec.style || 'haut') === 'haut') ? 1 : age / 0.35)) * Math.min(1, (k === plans.length - 1 ? (sc.t1 - t) / 0.4 : 1));
      e.mots.push({ id: 's' + k, texte: txt(sc.texte), sous: txt(sc.sous), style, taille, y, punch: !!sc.punch, age, restant: sc.garde ? 99 : sc.t1 - t });
    }
    if (enFin) {
      const a = t - plans[plans.length - 1].t1;
      e.fin = { k: easeOut(Math.min(1, Math.max(0, (a - 0.35) / 0.6))), phrase: txt(script.fin.texte), prix: prix && script.fin.prix ? txt(script.fin.prix) : '' };
    }
    return e;
  };
  // La page de montage, ses images (rushes, logo) servies sur place.
  const nav = await lancer();
  const ctx = await nav.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: ECHELLE });
  await ctx.route('http://montage.local/**', (route) => {
    const u = new URL(route.request().url()).pathname;
    if (u === '/') return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: COMPO_HTML });
    if (u === '/logo.png') return route.fulfill({ status: 200, contentType: 'image/png', body: fs.readFileSync(path.join(RACINE, 'public', 'vrm-logo-v4-192.png')) });
    const m = /^\/rush\/([\w-]+)\/(\d+\.jpg)$/.exec(u);
    if (m) { const f = path.join(tw, m[1], m[2]); if (fs.existsSync(f)) return route.fulfill({ status: 200, contentType: 'image/jpeg', body: fs.readFileSync(f) }); console.log(`   ⚠️ image absente : ${m[1]}/${m[2]}`); }
    return route.fulfill({ status: 404, body: '' });
  });
  const pg = await ctx.newPage();
  await pg.goto('http://montage.local/');
  await pg.evaluate(() => document.fonts.ready);
  const cdp = await ctx.newCDPSession(pg);
  fs.mkdirSync(SORTIE, { recursive: true });
  const base = path.join(SORTIE, `vrm-${video}-${langue}${prix ? '-prix' : ''}`);
  const fichier = base + '-sans-voix.mp4';
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(IPS), '-c:v', 'mjpeg', '-i', '-',
    '-vf', `scale=${W * ECHELLE}:${H * ECHELLE},format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', process.env.CRF || '20', '-profile:v', 'high', '-level', '4.2',
    '-g', String(IPS * 2), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', '-r', String(IPS), fichier], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round(total * IPS);
  const t0 = Date.now();
  const DEBUT = Math.round(Number(process.env.DEBUT || 0) * IPS);
  const garde = (p, quoi) => Promise.race([p, new Promise((_, ko) => setTimeout(() => ko(new Error(`image ${quoi} : bloquée plus de 20 s`)), 20000))]);
  for (let i = DEBUT; i < n; i++) {
    await garde(pg.evaluate((e) => window.__rendre(e), etat(i / IPS)), `${i} (rendu)`);
    const { data } = await garde(cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 93, clip: { x: 0, y: 0, width: W, height: H, scale: ECHELLE } }), `${i} (capture)`);
    const buf = Buffer.from(data, 'base64');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 150 === 149) process.stdout.write(`   ${i + 1}/${n} images\n`);
  }
  await new Promise((r) => { ff.on('close', r); ff.stdin.end(); });
  await nav.close();
  const duree = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', fichier]).toString().trim());
  const taille = fs.statSync(fichier).size;
  console.log(`✅ ${fichier} : ${duree.toFixed(1)} s, ${(taille / 1048576).toFixed(1)} Mo, monté en ${Math.round((Date.now() - t0) / 1000)} s`);
  // LA VOIX : chaque phrase posée à SON instant (la voix pilote le rythme : les scènes sont minutées sur elle),
  // normalisée (−14 LUFS, la norme des réseaux), puis réunie à l'image. Sans voix (VOIX=aucune) : le fichier muet seul.
  const lignes = (script.voix || []).map((v) => ({ ...v, texte: txt(v.texte) }));
  fs.writeFileSync(base + '-voix.txt', `Voix off — ${script.titre || video} (${langue}) — à lire sur l'image, chaque phrase à son instant.\n\n` +
    lignes.map((v) => `${v.a.toFixed(1).padStart(5)} s  ${v.texte}`).join('\n') + `\n\nDurée de la vidéo : ${duree.toFixed(1)} s\n`);
  if (!lignes.length || process.env.VOIX === 'aucune') return { fichier, duree };
  const { phrase } = require('./_voix.cjs');
  const morceaux = [];
  for (const v of lignes) { const r = await phrase(v.texte, langue); morceaux.push({ ...v, ...r }); console.log(`   voix ${v.a.toFixed(1)} s → ${(v.a + r.duree).toFixed(1)} s : ${v.texte}`); }
  for (let k = 1; k < morceaux.length; k++) if (morceaux[k].a < morceaux[k - 1].a + morceaux[k - 1].duree) console.log(`   ⚠️ la phrase ${k + 1} commence avant la fin de la précédente (${morceaux[k].a} s < ${(morceaux[k - 1].a + morceaux[k - 1].duree).toFixed(2)} s)`);
  const avecVoix = base + '.mp4';
  const entrees = []; morceaux.forEach((m) => entrees.push('-i', m.fichier));
  const filtre = morceaux.map((m, k) => `[${k + 1}:a]aresample=48000,adelay=${Math.round(m.a * 1000)}|${Math.round(m.a * 1000)}[v${k}]`).join(';') +
    ';' + morceaux.map((_, k) => `[v${k}]`).join('') + `amix=inputs=${morceaux.length}:normalize=0,apad,atrim=0:${duree.toFixed(3)},highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,loudnorm=I=-14:TP=-1.5:LRA=9[a]`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', fichier, ...entrees, '-filter_complex', filtre, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', '-shortest', avecVoix]);
  console.log(`✅ ${avecVoix} (avec la voix)`);
  return { fichier: avecVoix, muet: fichier, duree };
}
function ressortJs(x) { if (x <= 0) return 0; if (x >= 1) return 1; const w = 11, z = 0.7; return 1 - Math.exp(-z * w * x) * Math.cos(w * Math.sqrt(1 - z * z) * x); }
const dedansJs = easeInOut;

// ── La planche : 8 images extraites du MP4, pour REGARDER le résultat. ────────
function planche(fichier, nb = 8) {
  const duree = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', fichier]).toString().trim());
  const dossier = fichier.replace(/\.mp4$/, '-images'); fs.mkdirSync(dossier, { recursive: true });
  const instants = process.env.INSTANTS ? process.env.INSTANTS.split(',').map(Number) : Array.from({ length: nb }, (_, i) => ((i + 0.5) / nb) * duree);
  instants.forEach((s, i) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', s.toFixed(2), '-i', fichier, '-frames:v', '1', '-vf', 'scale=540:960', '-q:v', '4', path.join(dossier, `${String(i + 1).padStart(2, '0')}-${s.toFixed(1)}s.jpg`)]));
  return dossier;
}

if (require.main === module) {
  (async () => {
    const [video, quoi, id] = process.argv.slice(2);
    const langue = process.env.LANGUE || 'fr';
    if (!LANGUES.includes(langue)) throw new Error('langue inconnue : ' + langue + ' (fr, en, de, es, it)');
    if (quoi === '--rush') { await tournerRush(video, id, langue); return; }
    if (quoi === '--planche') { console.log(planche(id)); return; }
    if (!video) { console.log('usage : node scripts/films/reseaux.cjs <video> (' + fs.readdirSync(DOSSIER_SCRIPTS).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', '')).join(', ') + ')'); return; }
    verifierFfmpeg();
    if (!fs.existsSync(path.join(RACINE, 'dist', 'index.html'))) throw new Error('dist/ absent : lancez « npm run build » d’abord');
    const script = lireScript(video);
    if (process.env.RUSHES !== '0') {
      const voulus = process.env.RUSH ? process.env.RUSH.split(',') : Object.keys(script.rushes || {});
      for (const r of voulus) execFileSync(process.execPath, [__filename, video, '--rush', r], { stdio: 'inherit', env: process.env });
    }
    const avecPrix = process.env.PRIX === '1' ? [true] : process.env.PRIX === 'les-deux' ? [false, true] : [false];
    for (const prix of avecPrix) { const r = await monter(video, langue, { prix }); if (process.env.PLANCHE !== '0') console.log('   planche : ' + planche(r.fichier)); }
    if (process.env.GARDER !== '1') fs.rmSync(travail(video, langue), { recursive: true, force: true });
  })().catch((e) => { console.error(e); process.exit(1); });
}
module.exports = { PLACEMENTS, LANGUES, Rush, lancer, IPS, COMPO_HTML };
