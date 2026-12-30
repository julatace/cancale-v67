// ════════════════════════════════════════════════════════════════════════
//  BANC « LE DESSIN DE LA PAGE FAVORIS » DU PANNEAU (29 déc., Julien : « le truc le plus important » ; « plus de visuels, des icônes,
//  des photos, des animations » ; « la file qui fait que s'afficher en bas, c'est horrible » ; « les 30 messages » doivent se replier).
//  Le VRAI vrm-badge.js + vrm-ui.js sur une FAUSSE page vinted.fr (faux `chrome`), données INVENTÉES. Un envoi de favoris EN COURS
//  (la file : 1 en cours, 4 en attente, 1 envoyé, 1 à vérifier) et l'onglet de travail occupé. On juge :
//   Q1 aucune file en bas : l'île du pied du panneau est vide/cachée sur la page Favoris ; l'onglet de travail est dit par la pastille d'activité de l'en-tête (30 déc.) ;
//   B1 la bannière est EN HAUT pendant l'envoi : photo, @pseudo, « offre −N % · X € », et les 3 suivants en petites cartes ;
//   R1 la ligne de résumé : allumé, par heure, aujourd'hui, l'âge des favoris ;
//   P1 les replis (messages, réglages, exclusions) fermés d'abord, s'ouvrent au toucher, hauteur animée ;
//   C1 une étiquette d'état par rangée, les bons états ; T1 la coche saute une fois quand une rangée devient « Envoyé » ;
//   D1 44 px, aucun débordement, aucune couleur interdite (orange, violet, vert, gris bannis) ;
//   M1 mouvement réduit : plus aucune animation qui bouge ou qui boucle — des fondus de 200 ms au plus.
//  390 (tactile), 1512 clair et sombre, 1512 mouvement réduit, puis l'automatique seul (son prochain dans la bannière).
//  Captures : scripts/bancs/captures/ext-favoris-design.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const RACINE = process.env.BANC_RACINE ? path.resolve(process.env.BANC_RACINE) : path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI = fs.existsSync(path.join(EXT, 'vrm-ui.js')) ? fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8') : '';
const LOGO = fs.readFileSync(path.join(__dirname, '..', '..', 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-favoris-design') : path.join(__dirname, 'captures', 'ext-favoris-design');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 700) : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${String(e && e.message).slice(0, 260)}`); return null; } };
const MIN = 60000, H = 3600000, J = 86400000, T0 = Date.now();
const MODELES = ['Nike Air Max 90 blanches', 'Adidas Samba OG noires', 'New Balance 550 crème', 'Puma Suede bleues', 'Asics Gel-Kayano 14 argent', 'Nike Dunk Low Panda'];
const img = (c) => `https://images1.vinted.net/banc/${c}.jpg`;
// Des vignettes DESSINÉES (aucune image réelle) : un aplat doux et une silhouette de basket au trait.
const TEINTES = ['#D9E4EC', '#E8E1D6', '#DCE8DF', '#E4DDE8', '#E9E4D2', '#D8E6E8', '#E6DADA', '#DDE2E9', '#E2E6D8', '#D9DDE6'];
const vignetteSvg = (c) => { const k = Math.abs([...c].reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7)) % TEINTES.length;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${TEINTES[k]}"/><path d="M10 40c6 0 10-3 14-9l5 3c3 2 7 3 11 3h10c3 0 5 2 5 5v2H10z" fill="#fff" stroke="#3a4048" stroke-width="2" stroke-linejoin="round"/><path d="M10 44h45" stroke="#3a4048" stroke-width="2"/></svg>`; };
const ANN = Array.from({ length: 10 }, (_, i) => ({ id: String(7000 + i), titre: `${MODELES[i % 6]} ${39 + (i % 6)}`, prix: 55 + i * 5, photo: img('a' + i), photos: [img('a' + i)], num: String(120 + i), jours: i * 3, favoris: i % 5, depuis: T0 - i * 3 * J,
  taille: String(39 + (i % 6)), marque: require('./_marque-banc.cjs')(MODELES[i % 6]), etat: 'Très bon état', vues: 30 + i * 7, description: 'Portées quelques fois.', mini: null, achat: null, statut: 'en_vente' }));
const SPEC = { 4: { envoi: 'envoye', offreFaite: true }, 7: { envoi: 'envoye' }, 9: { raison: 'non_prouve' }, 12: { envoi: 'a_verifier' }, 15: { raisonFiltre: 'note' } };
const FAV = Array.from({ length: 18 }, (_, k) => { const a = ANN[k % 10]; const s = SPEC[k] || {}; const cochable = !s.envoi && !s.raison && !s.raisonFiltre;
  return Object.assign({ id: 'f' + k, itemId: a.id, pseudo: 'acheteur_' + k, titre: a.titre, prix: a.prix, date: new Date(T0 - (k * 41 + 3) * MIN).toISOString(), photo: img('a' + (k % 10)), num: a.num, envoi: s.envoi || 'a_envoyer', cochable },
    cochable || [0, 1, 2, 3, 5].includes(k) ? { offre: Math.round(a.prix * 95) / 100, texte: `Bonjour acheteur_${k}, une offre pour toi !` } : {}, s.offreFaite ? { offreFaite: true } : {}, s.raison ? { raison: s.raison } : {}, s.raisonFiltre ? { cochable: false, raisonFiltre: s.raisonFiltre } : {}); });
const AP = { etat: 'pret', total: FAV.filter((x) => x.cochable).length, nonProuves: 1, ecartes: 0, selection: [], liste: FAV.filter((x) => x.cochable), tous: FAV, totalTous: FAV.length, retires: 0, max: 15,
  message: { versions: 3, offre: { mode: 'pct', valeur: 5, arrondi: false }, intervalleMinutes: 1, intervalleMaxMinutes: 2, rythme: 'normal' }, reglages: { version: 1, message: 'Bonjour {pseudo}', pourcentage: 5, offreMode: 'pct' } };
const LOT = { at: T0 - H, ia: 'ecrit', defaut: true, offre: true, style: { adresse: 'vous' }, textes: Array.from({ length: 30 }, (_, i) => `Bonjour {pseudo}, merci pour votre favori (${i + 1}). Je vous propose « {article} » à {prix_offre}.`) };
const AUTO = { cadence: { favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 20, pauseMax: 60, poses: [] }, offres: { actif: false }, paliers: { actif: false }, baisse: { actif: false },
  favoris: { regle: true, versions: 3, rythme: 'normal', textes: ['Bonjour {pseudo}, une offre rien que pour vous.'], offre: { mode: 'pct', pct: 5, valeur: null, arrondi: false }, style: { adresse: 'vous' },
    auto: { actif: true, parHeure: 15, parJour: 30, attenteMin: 5, attenteMax: 30, heureDebut: 0, heureFin: 24, lot: true, ia: true } } };
const LISTES = { ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_sophie' }, offres: [],
  annonces: { lu: T0 - 20 * MIN, aConfirmer: false, total: ANN.length, liste: ANN, toutes: ANN, nTous: ANN.length, statuts: { en_vente: 10 } }, automatisations: AUTO, notifications: { vu: T0, liste: [] }, ventes: { lu: T0 - 10 * MIN, total: 0, liste: [] }, messages: { lu: T0 - 5 * MIN, liste: [] }, autres: null };
const FILE = { actif: true, uid: '111', enCours: true, cours: 'f0', prochain: T0 + 42000, limite: 15, jobs: [['f0', 'reserve'], ['f1', 'attente'], ['f2', 'attente'], ['f3', 'attente'], ['f5', 'attente'], ['f4', 'envoye', '', true], ['f12', 'incertain'], ['f9', 'refuse', 'article_vendu']], file: { total: 7, envoyes: 1, active: true } };
const AGENT = { envoyes: 4, pause: false, journal: [{ at: T0 - 12 * MIN, etat: 'envoye', n: 'f7', item: '7007', px: 0, t: 'Bonjour acheteur_7, merci pour votre favori.' }],
  avance: { etat: 'marche', code: 'prochain', envoyes: 4, avenir: 9, ecartes: 1, total: 14, pct: 28, verifier: 0, sautes: [], prochain: { n: 'f6', at: T0 + 95000 } } };
const etat = (file) => ({ ok: true, plateforme: 'vinted', capte: true, version: '5.821.0', code: '5.821.0', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr', cloisonne: true }, offre: { etat: 'libre' },
  site: { id: '111', nom: 'shop_sophie', choix: 'oui', jauge: { h: 12, maxH: 50, j: 40, maxJ: 200, complet: true }, favoris: { apercu: { at: T0 - MIN, etat: 'pret', total: AP.total }, file, agent: AGENT, faits: { f4: { m: 1, o: 1, px: 57 }, f7: { m: 1 } } } },
  secu: { niveau: 'ok', texte: 'Tout va bien sur ce compte' }, toutArrete: false, flux: { okAt: T0 - 3 * MIN }, liens: [], capteCoupe: false });

async function ouvrir(nav, { scheme = 'light', largeur = 1512, hauteur = 900, mobile = false, reduit = false, file = FILE } = {}) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, reducedMotion: reduit ? 'reduce' : 'no-preference', viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO });
    const m = u.match(/vinted\.net\/banc\/(\w+)\.jpg/); if (m) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: vignetteSvg(m[1]) });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff;font-family:sans-serif"><header style="height:64px;border-bottom:1px solid #ddd;padding:20px">Une page Vinted</header><main style="padding:20px;height:2000px">Annonces…</main></body></html>' });
  });
  await pg.goto('https://www.vinted.fr/catalog');
  await pg.evaluate(({ e, js, ui, ap, L, lot }) => {
    window.__envoyes = []; window.open = () => null; window.__etat = e;
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.chrome = {
      runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
        sendMessage: (msg, cb) => {
          window.__envoyes.push(copie(msg));
          let rep = { ok: true };
          if (msg.action === 'etat') rep = copie(window.__etat);
          else if (msg.action === 'carteListes') rep = copie(L);
          else if (msg.action === 'capteLot') rep = { ok: true, lot: null };
          else if (msg.action === 'favorisCarte' && msg.quoi === 'apercu') rep = { ok: true, uid: '111', apercu: copie(ap) };
          else if (msg.action === 'favorisLot') rep = msg.quoi === 'etat' ? { ok: true, chrome: { etat: 'prete' }, vrm: { etat: 'prete', reste: 200, total: 300 }, ia: 'ecrit', choisie: true } : { ok: true, lot: copie(lot), source: 'ecrit' };
          else if (msg.action === 'membresExclus') rep = { ok: true, l: [{ site: 'vinted', id: '501' }, { site: 'vinted', id: '502' }] };
          else if (msg.action === 'commeBleamLire') rep = { ok: true, reglages: { methode: 'formulaire', favoris: true }, onglet: { tabId: 9, chemin: '/member/111/favourites', etape: 'champ', travaille: true, maj: Date.now() } };
          setTimeout(() => cb && cb(rep), 0);
        } },
      // La liste du lancement (`vrmFavDernier`) : pendant un envoi, le panneau relit la liste qu'il a lancée, pas l'aperçu.
      // L'apparence : « clair » quand le banc joue le clair (le panneau s'ouvre en sombre sans choix posé).
      storage: { local: { get: (k, cb) => { const v = (k === 'vrmFavDernier' || (Array.isArray(k) && k.includes('vrmFavDernier'))) ? { vrmFavDernier: { 111: { a: copie(ap), at: Date.now() } } } : Array.isArray(k) && k.includes('vrmApparence') ? { vrmApparence: matchMedia('(prefers-color-scheme: light)').matches ? 'clair' : 'sombre' } : {}; if (cb) setTimeout(() => cb(v), 0); return Promise.resolve(v); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener(f) { (window.__ecoutes = window.__ecoutes || []).push(f); } } },
    };
    if (ui) { const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u); }
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: etat(file), js: BADGE, ui: UI, ap: AP, L: LISTES, lot: LOT });
  await pg.waitForTimeout(250);
  return { ctx, pg, erreurs };
}
const R = 'document.getElementById("vrm-badge").shadowRoot';
const clic = async (pg, sel) => { await pg.evaluate(([r, s]) => { const b = eval(r).querySelector(s); if (b) b.click(); }, [R, sel]); await pg.waitForTimeout(260); };
const montrer = async (pg, mobile) => {
  const b = await pg.evaluate((r) => { const x = eval(r).querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; }, R);
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
  await pg.waitForTimeout(400);
};
const cap = async (pg, nom) => { try { await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); } catch (_) {} };
const allerFavoris = async (pg, mobile) => { await montrer(pg, mobile); await clic(pg, '.side6 [data-onglet-b="messages"]'); await clic(pg, '.om17 [data-onglet-b="favoris"]'); await clic(pg, '[data-onglet-b="favoris"]'); await pg.waitForTimeout(1200); };
// Ce qu'on mesure sur la page, dans la page.
const mesurer = (pg) => pg.evaluate((r) => {
  const ra = eval(r), vis = (el) => { if (!el) return false; const b = el.getBoundingClientRect(), cs = getComputedStyle(el); return b.width > 0 && b.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const ile = ra.querySelector('.ile7'), ban = ra.querySelector('[data-fv29-ban]'), panneau = ra.querySelector('.vx6') || ra.querySelector('.carte');
  const pb = panneau ? panneau.getBoundingClientRect() : { top: 0, right: innerWidth, left: 0 };
  const lignes = Array.from(ra.querySelectorAll('[data-fav-liste] > li[data-fav-qui]'));
  const puces = {}; lignes.forEach((li) => { const p = Array.from(li.querySelectorAll('[data-fv29-chip]')).find(vis) || null; puces[li.getAttribute('data-fav-qui')] = p ? p.getAttribute('data-fv29-chip') : null; });
  const cours = ban && ban.querySelector('[data-fv29-cours]');
  const plis = Array.from(ra.querySelectorAll('[data-fv29-pli]')).map((d) => d.getAttribute('data-fv29-pli') + ':' + (d.open ? 'ouvert' : 'ferme'));
  // 44 px : chaque cible de la nouvelle page (bannière, résumé, replis) ; les étiquettes ne sont pas des boutons.
  const cibles = Array.from(ra.querySelectorAll('.fv29-haut button, .fv29-haut summary, .fv29-res button, [data-fv29-pli] > summary, .fv29-pc button')).filter(vis).map((b) => [b.textContent.trim().slice(0, 30), Math.round(b.getBoundingClientRect().height)]).filter((x) => x[1] < 44);
  // Débordement : rien de la page Favoris ne sort du panneau ; la zone qui défile ne défile pas de côté.
  // (une bande qui défile de côté — les 3 suivants au téléphone — coupe ce qu'elle cache : c'est la bande qui doit tenir dans le panneau)
  const dehors = (b) => b.right > pb.right + 1 || b.left < pb.left - 1;
  const coupe = (x) => { for (let p = x.parentElement; p; p = p.parentElement) { const ox = getComputedStyle(p).overflowX; if (['auto', 'scroll', 'hidden', 'clip'].includes(ox) && !dehors(p.getBoundingClientRect())) return true; } return false; };
  const deb = Array.from(ra.querySelectorAll('.fv29-haut *, .fv29-res *, [data-fv29-pli] > summary *, [data-fv29-chip]')).filter(vis).filter((x) => dehors(x.getBoundingClientRect()) && !coupe(x)).map((x) => x.className || x.tagName).slice(0, 5);
  const defile = Array.from(ra.querySelectorAll('.gestes, .panneau')).filter((x) => x.scrollWidth > x.clientWidth + 1).length;
  // Couleurs : orange, violet, vert (une hausse seulement), gris bannis — sur la nouvelle page.
  const BANNIS = ['rgb(46, 51, 57)', 'rgb(34, 38, 43)', 'rgb(56, 62, 69)'];
  const teinte = (c) => { const m = String(c).match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); if (!m || (m[4] !== undefined && Number(m[4]) < 0.08)) return null; const [R0, G, B] = [m[1], m[2], m[3]].map((v) => Number(v) / 255), mx = Math.max(R0, G, B), mn = Math.min(R0, G, B), l = (mx + mn) / 2, d = mx - mn; if (!d) return { h: 0, s: 0 }; const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === R0 ? ((G - B) / d) % 6 : mx === G ? (B - R0) / d + 2 : (R0 - G) / d + 4; h = (h * 60 + 360) % 360; return { h, s }; };
  const mauvaises = [];
  for (const el of Array.from(ra.querySelectorAll('.fv29-haut, .fv29-haut *, .fv29-res, .fv29-res *, [data-fv29-pli], [data-fv29-pli] *, [data-fv29-chip], [data-fv29-chip] *, .fv29-ht *')).filter(vis)) {
    const cs = getComputedStyle(el);
    for (const c of [cs.color, cs.backgroundColor, cs.borderTopColor]) { if (BANNIS.includes(c)) { mauvaises.push('gris ' + c); continue; } const t = teinte(c); if (!t || t.s < 0.35) continue; if (t.h >= 15 && t.h <= 50) mauvaises.push('orange ' + c); else if (t.h >= 255 && t.h <= 320) mauvaises.push('violet ' + c); else if (t.h >= 90 && t.h <= 160) mauvaises.push('vert ' + c); }
  }
  // Le mouvement : chaque animation de la nouvelle page, son nom, sa durée, ses répétitions.
  const anims = Array.from(ra.querySelectorAll('.fv29-haut, .fv29-haut *, .fv29-res *, [data-fv29-chip], [data-fv29-chip] *, [data-fv29-pli] *')).filter(vis).map((el) => { const cs = getComputedStyle(el); return { n: cs.animationName, d: parseFloat(cs.animationDuration) || 0, it: cs.animationIterationCount, c: String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className).slice(0, 24) }; }).filter((a) => a.n && a.n !== 'none');
  return { ileVisible: vis(ile) && ile.textContent.trim().length > 0, ileTexte: ile ? ile.textContent.trim().slice(0, 60) : '',
    ban: !!ban && vis(ban), banType: ban ? ban.getAttribute('data-fv29-ban') : null, banHaut: ban ? Math.round(ban.getBoundingClientRect().top - pb.top) : null, banAnim: ban ? getComputedStyle(ban).animationName : null,
    // 30 déc. : l'onglet de travail n'est plus une bande : la pastille d'activité de l'en-tête le dit (« en cours ») et sa fenêtre le montre
    pastille: (ra.querySelector('.tete6 [data-act30]') || { getAttribute: () => null }).getAttribute('data-act30-etat'), banIle: !!(ban && ban.querySelector('[data-onglet-travail]')),
    coursPhoto: !!(cours && cours.querySelector('img.vig')), coursTexte: cours ? cours.textContent.replace(/\s+/g, ' ').trim() : '', suivants: ban ? ban.querySelectorAll('[data-fv29-suivant]').length : 0, suivantsPhotos: ban ? ban.querySelectorAll('[data-fv29-suivant] img.vig').length : 0,
    resume: Array.from(ra.querySelectorAll('[data-fv29-r]')).map((x) => x.getAttribute('data-fv29-r') + '=' + x.textContent.replace(/\s+/g, ' ').trim()),
    plis, lignes: lignes.length, puces, cibles, deb, defile, mauvaises: [...new Set(mauvaises)].slice(0, 6), anims };
}, R);
const hauteurPli = (pg, k) => pg.evaluate(([r, k]) => { const d = eval(r).querySelector(`[data-fv29-pli="${k}"]`); if (!d) return null; const c = d.querySelector('.fv29-pc'); return { open: d.open, h: Math.round(d.getBoundingClientRect().height), s: Math.round(d.querySelector('summary').getBoundingClientRect().height), c: c ? Math.round(c.getBoundingClientRect().height) : 0 }; }, [R, k]);
const toucherPli = (pg, k) => pg.evaluate(([r, k]) => { const s = eval(r).querySelector(`[data-fv29-pli="${k}"] > summary`); if (s) { s.scrollIntoView({ block: 'center' }); s.click(); } return !!s; }, [R, k]);

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  for (const o of [{ T: '390', largeur: 390, hauteur: 844, mobile: true, scheme: 'light' }, { T: '1512 clair', largeur: 1512, scheme: 'light' }, { T: '1512 sombre', largeur: 1512, scheme: 'dark' }, { T: '1512 reduit', largeur: 1512, scheme: 'light', reduit: true }, { T: '390 sombre reduit', largeur: 390, hauteur: 844, mobile: true, scheme: 'dark', reduit: true }]) {
    const T = o.T, N = (s) => T.replace(/ /g, '-') + '-' + s; console.log('\n' + T);
    const t = await ouvrir(nav, o);
    await essaie(T, async () => {
      await allerFavoris(t.pg, o.mobile);
      const m = await mesurer(t.pg);
      await cap(t.pg, N('1-envoi'));
      dit(!m.ileVisible, `${T} Q1 — aucune file posée en bas de la page Favoris`, JSON.stringify({ ile: m.ileTexte }));
      dit(m.ban && m.banType === 'file' && m.banHaut != null && m.banHaut < 240, `${T} B1 — la bannière de l'envoi est EN HAUT de la page`, JSON.stringify({ ban: m.ban, type: m.banType, haut: m.banHaut }));
      dit(m.coursPhoto && /@acheteur_0/.test(m.coursTexte) && /offre −\d+ % · \d+,\d\d/.test(m.coursTexte), `${T} B1 — l'envoi en cours : photo, @pseudo, « offre −N % · X € »`, JSON.stringify(m.coursTexte));
      dit(m.suivants === 3 && m.suivantsPhotos === 3, `${T} B1 — les 3 suivants en petites cartes (photo)`, JSON.stringify({ n: m.suivants, ph: m.suivantsPhotos }));
      await clic(t.pg, '[data-act30]'); await t.pg.waitForTimeout(500);
      const ot = await t.pg.evaluate((r) => { const ra = eval(r), p = ra.querySelector('[data-act30-p]'), o = p && p.querySelector('[data-onglet-travail]'); return !!(o && o.getBoundingClientRect().height > 0); }, R);
      await t.pg.keyboard.press('Escape'); await t.pg.waitForTimeout(300);
      dit(m.pastille === 'cours' && ot && !m.banIle && !m.ileVisible, `${T} Q1 — « VRM travaille dans un onglet » : dit par la pastille de l'en-tête (en cours), montré dans sa fenêtre, aucune bande sur la page`, JSON.stringify({ pastille: m.pastille, fenetre: ot, ban: m.banIle }));
      const res = m.resume.join(' | ');
      dit(/auto=Automatique allumé/.test(res) && /rythme=15 par heure · pas de limite par jour(?: |$)/.test(res) && !/\d+ par jour|par 24 h/.test(res) && /Aujourd’hui : 4 envoyés · dernier il y a \d+ min/.test(res) && /Favoris de moins de 3 semaines · réglable/.test(res), `${T} R1 — la ligne de résumé (allumé · 15 par heure · pas de limite par jour · aujourd'hui · 3 semaines) — aucun chiffre par jour`, res);
      dit(['messages:ferme', 'reglages:ferme', 'exclus:ferme'].every((x) => m.plis.includes(x)), `${T} P1 — messages, réglages, exclusions : repliés d'abord`, JSON.stringify(m.plis));
      const p = m.puces;
      const rv = await t.pg.evaluate((r) => { const ra = eval(r), vis = (el) => el && el.getBoundingClientRect().height > 0;
        const reg = Array.from(ra.querySelectorAll('.fv29 button, .fv29 summary')).filter(vis).filter((b) => /^\s*Réglages\s*$/.test(b.textContent)).length;
        const phrase = Array.from(ra.querySelectorAll('[data-fav-liste] > li')).filter((li) => /a ajouté ton article/.test(li.textContent)).length;
        const pq = ra.querySelector('[data-fav6-pourquoi]'), ou = ra.querySelector('.fav6-barre');
        return { reg, phrase, entete: ra.querySelectorAll('[data-fv29-entete]').length, ordre: !!(pq && ou && (pq.compareDocumentPosition(ou) & Node.DOCUMENT_POSITION_FOLLOWING)), pause: ra.querySelectorAll('[data-fa11] [data-ag-pause]').length }; }, R);
      dit(rv.reg === 1, `${T} V40 — un seul « Réglages » (celui de la barre d'outils)`, JSON.stringify(rv));
      dit(!rv.phrase && rv.entete === 1 && rv.ordre, `${T} V41-42 — « a ajouté ton article » dit UNE fois, en tête du groupe ; le titre au-dessus des onglets et de la recherche`, JSON.stringify(rv));
      dit(rv.pause === 1, `${T} V39 — le moteur tourne : « Pause » est là`, JSON.stringify(rv));
      dit(m.lignes >= 10 && Object.values(p).every(Boolean), `${T} C1 — une étiquette d'état par rangée (${m.lignes})`, JSON.stringify(p));
      dit(p.f0 === 'encours' && p.f1 === 'attente' && p.f4 === 'envoye' && p.f12 === 'verifier' && p.f9 === 'saute' && p.f6 === 'nouveau', `${T} C1 — les bons états (en cours, en attente, envoyé, à vérifier, sauté, nouveau)`, JSON.stringify({ f0: p.f0, f1: p.f1, f4: p.f4, f12: p.f12, f9: p.f9, f6: p.f6 }));
      // P1 : le repli des messages s'ouvre au toucher, sa hauteur s'anime (sauf mouvement réduit : elle apparaît en fondu)
      const h0 = await hauteurPli(t.pg, 'messages');
      // Les hauteurs vues pendant 300 ms, relevées à chaque image dans la page : au moins une entre fermé et ouvert (une animation).
      await t.pg.evaluate(([r]) => { window.__hs = []; const d = eval(r).querySelector('[data-fv29-pli="messages"]'); const t0 = performance.now(); const f = () => { const x = eval(r).querySelector('[data-fv29-pli="messages"]'); if (x) window.__hs.push(Math.round(x.getBoundingClientRect().height)); if (performance.now() - t0 < 320) requestAnimationFrame(f); }; requestAnimationFrame(f); }, [R]);
      await toucherPli(t.pg, 'messages'); await t.pg.waitForTimeout(500);
      const hs = await t.pg.evaluate(() => window.__hs || []);
      const h1 = await hauteurPli(t.pg, 'messages');
      dit(h0 && h1 && !h0.open && h1.open && h1.h > h0.h + 200, `${T} P1 — « Tes 30 messages » s'ouvre au toucher`, JSON.stringify({ h0, h1 }));
      const entre = h0 && h1 ? hs.filter((h) => h > h0.h + 4 && h < h1.h - 4).length : 0;
      if (!o.reduit) dit(entre >= 1, `${T} P1 — la hauteur s'anime (${entre} images entre fermé et ouvert)`, JSON.stringify({ h0: h0 && h0.h, hs: hs.slice(0, 24), h1: h1 && h1.h }));
      else dit(h0 && h1 && entre === 0, `${T} M1 — mouvement réduit : la hauteur ne glisse pas (${entre} image entre les deux)`, JSON.stringify({ hs: hs.slice(0, 24), h1: h1 && h1.h }));
      await cap(t.pg, N('2-messages-ouverts'));
      await toucherPli(t.pg, 'messages'); await t.pg.waitForTimeout(450);
      const h2 = await hauteurPli(t.pg, 'messages');
      dit(h2 && !h2.open && h2.h <= h0.h + 1, `${T} P1 — et se referme`, JSON.stringify(h2));
      for (const k of ['reglages', 'exclus']) { await toucherPli(t.pg, k); await t.pg.waitForTimeout(450); const hk = await hauteurPli(t.pg, k); dit(hk && hk.open && hk.c > 40, `${T} P1 — « ${k} » s'ouvre`, JSON.stringify(hk)); }
      await cap(t.pg, N('3-reglages-exclus'));
      const m2 = await mesurer(t.pg);
      dit(!m2.cibles.length, `${T} D1 — chaque cible fait 44 px au moins`, JSON.stringify(m2.cibles));
      dit(!m2.deb.length && !m2.defile, `${T} D1 — rien ne déborde du panneau`, JSON.stringify({ deb: m2.deb, defile: m2.defile }));
      dit(!m2.mauvaises.length, `${T} D1 — aucune couleur interdite (orange, violet, vert, gris bannis)`, JSON.stringify(m2.mauvaises));
      if (o.reduit) {
        const bougent = m2.anims.filter((a) => a.n !== 'fv29-fondu' || a.d > 0.2 || a.it === 'infinite');
        dit(m.banAnim === 'fv29-fondu' && !bougent.length, `${T} M1 — mouvement réduit : seulement des fondus de 200 ms, rien qui boucle`, JSON.stringify({ ban: m.banAnim, bougent }));
      } else {
        dit(m.banAnim === 'fv29-entre' && m2.anims.some((a) => a.it === 'infinite'), `${T} M1 — la bannière glisse en entrant, le cœur bat`, JSON.stringify({ ban: m.banAnim, n: m2.anims.length }));
      }
      // T1 : f1 devient « Envoyé » (relu chez le fond) ⇒ sa coche saute une fois
      await t.pg.evaluate(() => { const e = window.__etat; e.site.favoris.file.jobs = e.site.favoris.file.jobs.map((j) => (j[0] === 'f1' ? ['f1', 'envoye'] : j[0] === 'f0' ? ['f0', 'envoye'] : j[0] === 'f2' ? ['f2', 'reserve'] : j)); e.site.favoris.file.cours = 'f2'; e.site.favoris.file.file.envoyes = 3; e.site.favoris.faits.f1 = { m: 1, o: 1 }; e.site.favoris.faits.f0 = { m: 1, o: 1 };
        (window.__ecoutes || []).forEach((f) => { try { f({ vrmFavorisCarte: { newValue: { at: Date.now() } } }, 'local'); } catch (_) {} }); });   // le fond écrit `vrmFavorisCarte` : le panneau relit
      let pop = null;
      for (let i = 0; i < 24 && !pop; i++) { await t.pg.waitForTimeout(250); pop = await t.pg.evaluate((r) => { const li = eval(r).querySelector('li[data-fav-qui="f1"][data-fv29-pop]'); const c = li && Array.from(li.querySelectorAll('[data-fv29-chip]')).find((x) => x.getBoundingClientRect().width > 0); return c ? { chip: c.getAttribute('data-fv29-chip'), anim: getComputedStyle(c).animationName } : null; }, R); }
      if (!pop) { await clic(t.pg, '[data-onglet-b="favoris"]'); await t.pg.waitForTimeout(400); pop = await t.pg.evaluate((r) => { const li = eval(r).querySelector('li[data-fav-qui="f1"][data-fv29-pop]'); const c = li && Array.from(li.querySelectorAll('[data-fv29-chip]')).find((x) => x.getBoundingClientRect().width > 0); return c ? { chip: c.getAttribute('data-fv29-chip'), anim: getComputedStyle(c).animationName } : null; }, R); }
      dit(pop && pop.chip === 'envoye' && pop.anim === (o.reduit ? 'fv29-fondu' : 'fv29-saute'), `${T} T1 — la rangée devient « Envoyé ✓ » : la coche ${o.reduit ? 'apparaît en fondu' : 'saute une fois'}`, JSON.stringify(pop));
      await t.pg.waitForTimeout(1100);
      await t.pg.evaluate(() => (window.__ecoutes || []).forEach((f) => { try { f({ vrmFavorisCarte: { newValue: { at: Date.now() } } }, 'local'); } catch (_) {} })); await t.pg.waitForTimeout(900);   // un rendu de plus : la coche ne ressaute pas
      const plus = await t.pg.evaluate((r) => !!eval(r).querySelector('li[data-fav-qui="f1"][data-fv29-pop]'), R);
      const m3 = await mesurer(t.pg);
      dit(!plus && /@acheteur_2/.test(m3.coursTexte), `${T} T1 — une fois seulement ; la bannière passe au suivant (@acheteur_2)`, JSON.stringify({ plus, cours: m3.coursTexte }));
      await cap(t.pg, N('4-suivant'));
      await t.pg.evaluate((r) => { const z = eval(r).querySelector('[data-fv29-entete]'); if (z) z.scrollIntoView({ block: 'start' }); }, R); await t.pg.waitForTimeout(250);
      await cap(t.pg, N('5-liste'));
      dit(!t.erreurs.length, `${T} — aucune erreur de page`, t.erreurs.join(' | '));
    });
    await t.ctx.close();
  }
  // L'automatique seul (aucune file à la main) : la bannière montre SON prochain ; la file finie, la bannière ressort.
  { const T = '1512 auto'; console.log('\n' + T);
    const t = await ouvrir(nav, { largeur: 1512, scheme: 'light', file: null });
    await essaie(T, async () => {
      await allerFavoris(t.pg, false);
      const m = await mesurer(t.pg);
      dit(m.ban && m.banType === 'auto' && /@acheteur_6/.test(m.coursTexte) && m.coursPhoto && m.suivants === 0, `${T} B2 — l'automatique : son prochain dans la bannière (photo, @pseudo), aucune suite devinée`, JSON.stringify({ type: m.banType, cours: m.coursTexte, n: m.suivants }));
      await cap(t.pg, '1512-auto-1');
      // V39 — le moteur pas encore lu : l'état seul, aucun « Pause »
      await t.pg.evaluate(() => { const e = window.__etat; e.site.favoris.agent = { envoyes: 0, journal: [], avance: { etat: 'passu', code: 'passu', envoyes: 0, avenir: null, ecartes: 0, total: 0, pct: 0, verifier: 0, sautes: [] } }; (window.__ecoutes || []).forEach((f) => { try { f({ vrmFavorisCarte: { newValue: { at: Date.now() } } }, 'local'); } catch (_) {} }); });
      await t.pg.waitForTimeout(1200);
      const pz = await t.pg.evaluate((r) => ({ pause: eval(r).querySelectorAll('[data-fa11] [data-ag-pause]').length, etat: (eval(r).querySelector('[data-av17-code]') || {}).getAttribute ? eval(r).querySelector('[data-av17-code]').getAttribute('data-av17-code') : null }), R);
      dit(pz.pause === 0 && pz.etat === 'passu', `${T} V39 — moteur pas lu : aucun « Pause »`, JSON.stringify(pz));
      await cap(t.pg, '1512-auto-2-pas-lu');
      dit(!t.erreurs.length, `${T} — aucune erreur de page`, t.erreurs.join(' | '));
    });
    await t.ctx.close(); }
  await nav.close();
  console.log(`\nbanc ext-favoris-design : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
