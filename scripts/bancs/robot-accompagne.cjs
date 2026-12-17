// ════════════════════════════════════════════════════════════════════════════
//  BANC — LE ROBOT ACCOMPAGNE : « MAINTENANT », SA SUITE, ET LES PREMIERS PAS (17 déc., ext. 5.680.0, robot-accompagne)
//
//  Julien (17 déc.) : « Je veux que le robot parle plus, qu'il donne un peu plus d'infos, que tout soit beaucoup plus accompagné
//  pour l'utilisateur. Je veux vraiment que tout soit parfaitement fait. » Le VRAI Accueil (fenêtre de l'icône : popup.html +
//  vrm-accueil.js ; grand panneau : vrm-badge.js) et le VRAI robot des pages (vrm-capte.js), reliés au VRAI fond (background.js
//  en vm, `_pont-panneau.cjs`), base inventée (dépôt public). Chaque état est posé par la vraie fonction du fond quand elle
//  existe (`poserPauseVinted`, `poserToutArrete`) ; sinon par le stockage que le fond relit (la file, la version servie, la
//  dernière réponse « abonnement »), jamais par le dessin.
//   S1  premier jour (compte relié, rien encore rangé) : les PREMIERS PAS en tête sous le robot, « 2 sur 3 faits », l'étape 3
//       « Maintenant », l'étape facultative mène à « Mes sites » de VRM ; « × » les range pour de bon (relu après réouverture) ;
//   S2  tout est fait (une écriture rangée) : les premiers pas disparaissent seuls ; le robot « Rien en cours · tout va bien »
//       + « Rien à faire : je veille sur tes onglets » ;
//   S3  pause 429 ⇒ « En pause jusqu'à HH:MM · trop de requêtes » (l'heure POSÉE) + « Rien à faire : ça reprend seul » ;
//   S4  « Tout arrêter » ⇒ « Tout est arrêté (ton choix) » + « Touche « Reprendre » dans le panneau VRM » ;
//   S5  file : un message à un favori prévu ⇒ « Prochaine : Message à un favori à HH:MM » + « Laisse le navigateur
//       ouvert, je m'en occupe » ;
//   S6  une version plus récente servie ⇒ « Nouvelle version de l'extension prête » + « Installe-la : VRM → Extension » ;
//   S7  abonnement fini (dernière réponse de la base, ce compte VRM) ⇒ « Abonnement VRM fini : je n'agis plus » + « Reprends-le … » ;
//   S8  le fond ne répond pas sur le robot ⇒ « Ce que je fais : pas su » (jamais « tout va bien ») ;
//   F   à place fixe : le haut du bloc « Connecté » est au même pixel dans tous les états (le robot ne pousse rien) ;
//       chaque phrase et chaque suite tiennent en ≤ 8 mots ; cibles ≥ 44 px ; aucune couleur orange ni violette ;
//   P   le robot des pages (fiche « Maintenant ») : vérification Vinted (captcha) ⇒ « Fais-la dans l'onglet vinted.fr, puis
//       reviens » ; limite du jour ⇒ « Rien à faire : je reprends demain ».
//  Images : --sortie=<dossier> — fenêtre 390 et panneau 1512, sombre et clair ; robot des pages 1512 et 390.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : le code d'avant ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const P = require('./_pont-panneau.cjs');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SORTIE = arg('sortie') || path.join(__dirname, 'captures', 'robot-accompagne');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`); } };
const H = 3600000, MIN = 60000;
const hm = (ms) => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const mots = (t) => (String(t).replace(/(\d\d):(\d\d)/g, '$1h$2').replace(/[→·:«»“”„()]/g, ' ').match(/[\p{L}\p{N}{}’'.\-]+/gu) || []).length;

const LIRE = () => {
  const h = document.getElementById('vrm-badge'); const r = (h && h.shadowRoot) || document;
  const q = (s) => r.querySelector(s), qa = (s) => Array.from(r.querySelectorAll(s));
  const rb = q('[data-ac-robot]'), lien = q('[data-ac-lien]'), pp = q('[data-ac-premiers]');
  const css = (el) => { if (!el) return ''; const c = getComputedStyle(el); return [c.color, c.backgroundColor, c.borderColor].join(' '); };
  return {
    robot: rb ? rb.getAttribute('data-ac-robot') : null, robotTon: rb ? rb.getAttribute('data-ac-robot-ton') : null,
    texte: (q('[data-ac-robot-texte]') || {}).textContent || '', geste: ((q('[data-ac-robot-geste]') || {}).textContent || '').trim(),
    gesteCle: (q('[data-ac-robot-geste]') || { getAttribute: () => '' }).getAttribute('data-ac-robot-geste'),
    lienHaut: lien && rb ? Math.round(lien.getBoundingClientRect().top - rb.getBoundingClientRect().top) : null, lienEtat: lien ? lien.getAttribute('data-ac-lien') : null,
    robotH: rb ? Math.round(rb.getBoundingClientRect().height) : 0,
    premiers: pp ? pp.getAttribute('data-ac-premiers') : null, ppTexte: pp ? pp.textContent.replace(/\s+/g, ' ').trim() : '',
    etapes: qa('[data-ac-pp]').map((x) => [x.getAttribute('data-ac-pp'), x.getAttribute('data-etat')]),
    ppLien: (q('[data-ac-pp-lien]') || { getAttribute: () => '' }).getAttribute('href'),
    croix: (() => { const x = q('[data-ac-pp-fermer]'); if (!x) return null; const b = x.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height), x.getAttribute('aria-label') || '']; })(),
    couleurs: [css(rb), css(pp), ...qa('[data-ac-pp] .ac-pp-n').map(css)].join(' | '),
    charge: !!q('[data-ac-charge]'),
  };
};
async function attendre(pg, cond, max = 9000) {
  const fin = Date.now() + max; let e = null;
  while (Date.now() < fin) { e = await pg.evaluate(LIRE).catch(() => null); if (e && cond(e)) return e; await pg.waitForTimeout(80); }
  return e;
}
const photo = async (pg, nom, plein = true) => { fs.mkdirSync(SORTIE, { recursive: true }); await pg.screenshot({ path: path.join(SORTIE, nom + '.png'), fullPage: plein }); };
const JOURNAL = (T0) => [1, 2].map((i) => ({ p: 'vinted', c: P.UID, s: 'ventes', id: '9910' + i, t: T0 - 30 * MIN + i }));
// Un vendeur relié, onglet vinted.fr ouvert, la version servie = la sienne. `neuf` : rien encore rangé (premier jour).
const STORE = (T0, theme, neuf, extra) => Object.assign({ vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - 864e5 } }, vrmApparence: theme },
  neuf ? {} : { vrmAccueilVu: { precedent: T0 - 26 * H, courant: T0 - 2 * H }, vrmCapteJournal: JOURNAL(T0), vrmFlux: { vinted: { okAt: T0 - 4 * MIN } } }, extra || {});
async function monde(T0, theme, neuf, extra, servie, url) {
  const m = await P.monde(Object.assign({ store: STORE(T0, theme, neuf, extra) }, url ? { url } : {}));
  const v = String(m.f.ctx.chrome.runtime.getManifest().version || '');
  await m.f.ctx.chrome.storage.local.set({ vrmVersionServie: { v: servie || v, at: Date.now() } });
  const fe = m.f.ctx.fetch;
  m.f.ctx.fetch = (u, o) => (/extension-version\.json/.test(String(u)) ? Promise.resolve({ ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => ({ version: servie || v }) }) : fe(u, o));
  return m;
}
const ETATS = [
  { id: 's2-repos', poser: async () => {}, cle: 'm_repos', texte: () => 'Rien en cours · tout va bien', geste: 'Rien à faire : je veille sur tes onglets' },
  { id: 's3-pause', poser: async (m) => { await m.f.ctx.poserPauseVinted(429, 'api'); }, cle: 'm_pause_429', texte: (p) => `En pause jusqu’à ${hm(p.jusqua)} · trop de requêtes`, geste: 'Rien à faire : ça reprend seul' },
  { id: 's4-arret', poser: async (m) => { await m.f.ctx.poserToutArrete(true); }, cle: 'm_arrete', texte: () => 'Tout est arrêté (ton choix)', geste: 'Touche « Reprendre » dans le panneau VRM' },
  { id: 's5-favori', poser: async (m) => { await m.f.ctx.chrome.storage.local.set({ vrmFile: { v: 1, pause: '', entrees: [{ id: 'f1', etat: 'attente', sorte: 'favori', site: 'vinted', uid: P.UID, num: '', prevu: Date.now() + 3 * MIN }], faites: [] } }); },
    cle: 'm_prochaine', texte: () => null, geste: 'Laisse le navigateur ouvert, je m’en occupe', re: /^Prochaine : Message à un favori à \d\d:\d\d$/ },
  { id: 's6-version', servie: '9.0.0', poser: async () => {}, cle: 'm_depassee', texte: () => 'Nouvelle version de l’extension prête', geste: 'Installe-la : VRM → Extension' },
  { id: 's7-abonnement', poser: async (m) => { const s = await m.f.ctx.loadSession(); await m.f.ctx.chrome.storage.local.set({ vrmAboCoupe: { owner: String(s.user_id), v: true, at: Date.now() - MIN } }); },
    cle: 'm_abonnement', texte: () => 'Abonnement VRM fini : je n’agis plus', geste: 'Reprends-le : VRM → Paramètres → Abonnement' },
];

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    // `BANC_THEMES=sombre` / `BANC_PARTIES=fenetre,panneau,page` : un morceau (machine chargée : un navigateur à la fois).
    const PARTIES = (process.env.BANC_PARTIES || 'fenetre,panneau,page').split(',');
    for (const theme of (process.env.BANC_THEMES || 'sombre,clair').split(',')) {
      const scheme = theme === 'sombre' ? 'dark' : 'light';
      if (PARTIES.includes('fenetre')) {
      console.log(`\n── fenêtre 390 · ${theme}`);
      // ── S1 premier jour
      { const T0 = Date.now(); const m = await monde(T0, theme, true);
        let t = await P.ouvrirFenetre(nav, m, { largeur: 390, hauteur: 900, scheme });
        const e = await attendre(t.pg, (x) => !!x.robot && x.robot !== 'charge' && !x.charge && !!x.premiers);
        dit(e && e.premiers === '2' && /Premiers pas · 2 sur 3 faits/.test(e.ppTexte) && /Je lis tes sites et range tout dans VRM/.test(e.ppTexte), `${theme} · S1 premier jour : « Premiers pas · 2 sur 3 faits », le robot dit ce qu'il va faire`, e && e.ppTexte);
        dit(e && JSON.stringify(e.etapes) === JSON.stringify([['1', 'fait'], ['2', 'fait'], ['3', 'cours'], ['4', 'afaire']]) && /Maintenant · Je range ventes, achats, messages/.test(e.ppTexte), `${theme} · S1 étapes cochées sur ce qui est LU : lien ✓, compte Vinted ✓, « Maintenant » : laisser l'onglet ouvert`, e && JSON.stringify(e.etapes));
        dit(e && /tab=premierspas/.test(e.ppLien || ''), `${theme} · S1 l'étape facultative mène à « Mes sites » de VRM (pas un doublon ici)`, e && e.ppLien);
        dit(e && e.croix && e.croix[0] >= 44 && e.croix[1] >= 44 && e.croix[2] === 'Ranger les premiers pas', `${theme} · S1 « × » : 44 px, nom accessible`, e && JSON.stringify(e.croix));
        await t.pg.waitForTimeout(250); await photo(t.pg, `390-${theme}-s1-premier-jour`);
        await t.pg.click('[data-ac-pp-fermer]');
        const e2 = await attendre(t.pg, (x) => !x.premiers, 6000);
        dit(e2 && !e2.premiers, `${theme} · S1 « × » touché ⇒ rangés`);
        await t.fermer();
        t = await P.ouvrirFenetre(nav, m, { largeur: 390, hauteur: 900, scheme });
        const e3 = await attendre(t.pg, (x) => !!x.robot && x.robot !== 'charge' && !x.charge, 8000);
        await t.pg.waitForTimeout(600);
        const e4 = await t.pg.evaluate(LIRE);
        dit(e3 && e4 && !e4.premiers, `${theme} · S1 rouverte : toujours rangés (pour de bon)`, e4 && e4.premiers);
        dit(t.erreurs.length === 0, `${theme} · S1 aucune erreur de page`, t.erreurs.join(' | '));
        await t.fermer(); }
      // ── S2–S7
      const hauts = [];
      for (const S of ETATS) {
        const T0 = Date.now(); const m = await monde(T0, theme, false, {}, S.servie);
        await S.poser(m);
        const p = (await m.f.ctx.chrome.storage.local.get('vrmPauseVinted')).vrmPauseVinted || {};
        const t = await P.ouvrirFenetre(nav, m, { largeur: 390, hauteur: 900, scheme });
        const e = await attendre(t.pg, (x) => x.robot === S.cle && !x.charge, 9000);
        const tx = S.texte(p);
        dit(e && e.robot === S.cle && (S.re ? S.re.test(e.texte) : e.texte === tx) && e.geste === S.geste, `${theme} · ${S.id} « ${S.re ? 'Prochaine : Message à un favori à HH:MM' : tx} » + « ${S.geste} »`, e && JSON.stringify([e.robot, e.texte, e.geste]));
        dit(e && mots(e.texte) <= 8 && mots(e.geste) <= 8, `${theme} · ${S.id} phrase et suite ≤ 8 mots`, e && [mots(e.texte), mots(e.geste)].join('/'));
        dit(e && !e.premiers, `${theme} · ${S.id} tout fait ⇒ aucun « Premiers pas »`, e && e.premiers);
        dit(e && !/rgb\((2[0-5]\d), (1[0-9]\d|[5-9]\d), ([0-6]?\d)\)/.test(e.couleurs) && !/rgb\((1[2-9]\d|2[0-5]\d), ([0-9]\d?), (1[5-9]\d|2[0-5]\d)\)/.test(e.couleurs), `${theme} · ${S.id} ni orange ni violet sur le robot`, e && e.couleurs);
        if (e) hauts.push([S.id, e.lienHaut, e.robotH]);
        await t.pg.waitForTimeout(200); await photo(t.pg, `390-${theme}-${S.id}`, false);
        dit(t.erreurs.length === 0, `${theme} · ${S.id} aucune erreur de page`, t.erreurs.join(' | '));
        await t.fermer();
      }
      dit(hauts.length === ETATS.length && new Set(hauts.map((x) => x[1])).size === 1, `${theme} · F le bloc « Connecté » reste au même pixel sous le robot dans les ${ETATS.length} états (le robot ne pousse rien)`, JSON.stringify(hauts));
      // ── S8 le fond ne répond pas pour le robot ⇒ « pas su »
      { const T0 = Date.now(); const m = await monde(T0, theme, false);
        m.f.ctx.robotAccueil = async () => null;
        const t = await P.ouvrirFenetre(nav, m, { largeur: 390, hauteur: 900, scheme });
        const e = await attendre(t.pg, (x) => x.robot === 'passu' && !x.charge, 9000);
        dit(e && e.texte === 'Ce que je fais : pas su' && e.geste === 'Rouvre cette fenêtre dans un instant', `${theme} · S8 robot pas lu ⇒ « Ce que je fais : pas su » + « Rouvre cette fenêtre dans un instant »`, e && JSON.stringify([e.robot, e.texte, e.geste]));
        await photo(t.pg, `390-${theme}-s8-pas-su`, false);
        await t.fermer(); }
      }
      // ── Le grand panneau à 1512 (premier jour, puis pause)
      if (PARTIES.includes('panneau')) console.log(`\n── panneau 1512 · ${theme}`);
      for (const [nom, neuf, poser] of !PARTIES.includes('panneau') ? [] : [['s1-premier-jour', true, async () => {}], ['s3-pause', false, async (m) => { await m.f.ctx.poserPauseVinted(429, 'api'); }]]) {
        const T0 = Date.now(); const m = await monde(T0, theme, neuf);
        await poser(m);
        const t = await P.ouvrir(nav, m, { largeur: 1512, hauteur: 900, scheme });
        await t.montrer();
        const e = await attendre(t.pg, (x) => !!x.robot && x.robot !== 'charge' && !x.charge, 9000);
        dit(e && (neuf ? e.premiers === '2' : e.robot === 'm_pause_429' && e.geste === 'Rien à faire : ça reprend seul'), `${theme} 1512 · ${nom} : le panneau montre le même robot${neuf ? ' et les premiers pas' : ' (pause + suite)'}`, e && JSON.stringify([e.robot, e.texte, e.geste, e.premiers]));
        await t.pg.waitForTimeout(300); await photo(t.pg, `1512-${theme}-panneau-${nom}`, false);
        dit(t.erreurs.length === 0, `${theme} 1512 · ${nom} aucune erreur de page`, t.erreurs.join(' | '));
        await t.fermer();
      }
    }
    // ── R les interrupteurs du robot (Paramètres → Affichage) : « Me dire quoi faire ensuite » (allumé), « Me dire chaque action » (éteint)
    for (const theme of !PARTIES.includes('reglages') ? [] : (process.env.BANC_THEMES || 'sombre,clair').split(',')) {
      const scheme = theme === 'sombre' ? 'dark' : 'light';
      for (const V of [{ nom: '1512', largeur: 1512, hauteur: 900 }, { nom: '390', largeur: 390, hauteur: 844, mobile: true }]) {
        const T0 = Date.now(); const m = await monde(T0, theme, false);
        const t = await P.ouvrir(nav, m, { largeur: V.largeur, hauteur: V.hauteur, mobile: !!V.mobile, scheme });
        await t.montrer(); await t.pg.waitForTimeout(500);
        const clic = (sel) => t.pg.evaluate((q) => { const r = document.getElementById('vrm-badge').shadowRoot; const b = [...r.querySelectorAll(q)].find((x) => x.getClientRects().length) || r.querySelector(q); if (b) b.click(); return !!b; }, sel);
        await clic('[data-onglet-b="parametres"]'); await t.pg.waitForTimeout(500);
        await clic('[data-par-sous-b="affichage"]'); await t.pg.waitForTimeout(500);
        const lire = () => t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const sec = r.querySelector('[data-robot-reglage]'); if (!sec) return null; sec.scrollIntoView({ block: 'center' });
          return [...sec.querySelectorAll('[data-robot-sw]')].map((b) => { const z = b.getBoundingClientRect(), l = b.closest('[data-robot-int]').getBoundingClientRect(); return { k: b.getAttribute('data-robot-sw'), on: b.getAttribute('aria-checked'), role: b.getAttribute('role'), nom: b.getAttribute('aria-label'), h: Math.round(l.height), w: Math.round(z.width), bh: Math.round(z.height) }; }); });
        const a = await lire();
        const page = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const pa = r.querySelector('[data-par-affichage]'); if (!pa) return null;
          const vis = (x) => x.getClientRects().length > 0;
          const gestes = [...pa.querySelectorAll('button, a')].filter(vis);
          const horsGroupe = gestes.filter((b) => !b.closest('.grp7-g')).map((b) => b.textContent.trim());
          const petits = gestes.filter((b) => b.closest('.grp7-g') && b.getBoundingClientRect().height < 44 && !b.classList.contains('sw7')).map((b) => b.textContent.trim());
          const retours = [...r.querySelectorAll('[data-par-retour]')].filter(vis);
          const segs = [...pa.querySelectorAll('.seg6 button')].map((b) => ({ t: b.textContent, coupe: b.scrollWidth > b.clientWidth + 1, h: Math.round(b.getBoundingClientRect().height) }));
          const pq = [...pa.querySelectorAll('.pq7')].filter(vis).map((d) => !!(d.previousElementSibling && d.previousElementSibling.classList.contains('grp7-g')));
          const rayon = [...pa.querySelectorAll('.grp7-g')].map((g) => getComputedStyle(g).borderTopLeftRadius);
          return { horsGroupe, petits, retours: retours.length, retourTexte: retours.map((x) => x.textContent.trim()).join('|'), titre: (r.querySelector('.par7-tete h2') || {}).textContent || '', segs, pq, rayon }; });
        dit(page && !page.horsGroupe.length && !page.petits.length, `${theme} ${V.nom} · R chaque geste est une rangée d’un groupe (≥ 44 px), aucun texte flottant`, JSON.stringify(page && [page.horsGroupe, page.petits]));
        dit(page && page.retours === 1 && page.retourTexte === '' && page.titre === 'Affichage', `${theme} ${V.nom} · R UN retour (chevron, sans mot redit) + le titre « Affichage »`, JSON.stringify(page && [page.retours, page.retourTexte, page.titre]));
        dit(page && page.segs.length === 4 && page.segs.every((x) => !x.coupe && x.h <= 48), `${theme} ${V.nom} · R « Le robot parle » sur une ligne, aucun libellé coupé ni sur deux lignes`, JSON.stringify(page && page.segs));
        dit(page && page.pq.length >= 2 && page.pq.every(Boolean) && page.rayon.every((x) => x === '22px'), `${theme} ${V.nom} · R « Pourquoi ? » sous son groupe ; groupes arrondis 22 (comme l’Accueil)`, JSON.stringify(page && [page.pq, page.rayon]));
        // L'en-tête (titre, compte, « Mis à jour ») ne recouvre jamais la page qui défile : sous lui, rien ne passe.
        const tete = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const h = r.querySelector('.tete6'), pa = r.querySelector('[data-par-affichage]'); if (!h || !pa) return null;
          let sc = pa.parentElement; while (sc && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight)) sc = sc.parentElement;
          if (sc) sc.scrollTop = 140;
          const hb = h.getBoundingClientRect(), maj = r.querySelector('.tete6 .maj6'), mb = maj ? maj.getBoundingClientRect() : null;
          const x = Math.round(hb.left + 40), dessous = [hb.bottom - 3, mb ? mb.top + mb.height / 2 : hb.bottom - 3].map((y) => { const el = r.elementFromPoint(x, y); return el ? !!el.closest('.tete6') : null; });
          const fond = getComputedStyle(h).backgroundColor;
          return { haut: Math.round(hb.bottom), majDedans: !mb || (mb.bottom <= hb.bottom + 0.5 && mb.top >= hb.top - 0.5), dessous, fond, opaque: !/rgba\(0, 0, 0, 0\)|transparent/.test(fond) && !/, 0\)$/.test(fond) }; });
        dit(tete && tete.majDedans && tete.dessous.every((v) => v === true) && tete.opaque, `${theme} ${V.nom} · R l’en-tête (« Mis à jour » compris) est opaque et rien ne passe dessous en défilant`, JSON.stringify(tete));
        const seg = await t.pg.evaluate(() => [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-robot-reglage] .seg6 button')].map((b) => [b.getAttribute('aria-pressed'), getComputedStyle(b).backgroundColor]));
        const choisie = seg.filter((x) => x[0] === 'true'), autres = seg.filter((x) => x[0] !== 'true');
        dit(choisie.length === 1 && autres.length === 3 && autres.every((x) => x[1] !== choisie[0][1]), `${theme} ${V.nom} · R « Le robot parle » : la case choisie se VOIT (fond différent des 3 autres)`, JSON.stringify(seg));
        dit(Array.isArray(a) && a.length === 2 && a[0].k === 'vrmRobotSuite' && a[0].on === 'true' && a[1].k === 'vrmRobotActions' && a[1].on === 'false' && a.every((x) => x.role === 'switch' && x.nom && x.h >= 44), `${theme} ${V.nom} · R deux interrupteurs : « Me dire quoi faire ensuite » allumé, « Me dire chaque action » éteint, rangées ≥ 44 px`, JSON.stringify(a));
        await t.pg.evaluate(() => { const h = document.getElementById('vrm-badge').shadowRoot.querySelector('.par7-tete'); if (h) h.scrollIntoView({ block: 'start' }); });
        await t.pg.waitForTimeout(250); await photo(t.pg, `${V.nom}-${theme}-reglages-robot`, false);
        await clic('[data-robot-sw="vrmRobotActions"]'); await t.pg.waitForTimeout(400);
        const st = await m.f.ctx.chrome.storage.local.get('vrmRobotActions');
        const b = await lire();
        dit(st.vrmRobotActions === true && b && b[1].on === 'true', `${theme} ${V.nom} · R toucher « Me dire chaque action » ⇒ allumé, rangé (vrmRobotActions = true)`, JSON.stringify([st, b && b[1]]));
        await photo(t.pg, `${V.nom}-${theme}-reglages-robot-actions`, false);
        dit(t.erreurs.length === 0, `${theme} ${V.nom} · R aucune erreur de page`, t.erreurs.join(' | '));
        await t.fermer();
      }
    }
    // ── G chaque segment du panneau montre sa case choisie (une règle « .corps6 .vu-btn » de vrm-ui.js l'effaçait partout)
    for (const theme of !PARTIES.includes('segments') ? [] : (process.env.BANC_THEMES || 'sombre,clair').split(',')) {
      const scheme = theme === 'sombre' ? 'dark' : 'light';
      const T0 = Date.now(); const m = await monde(T0, theme, false);
      const t = await P.ouvrir(nav, m, { largeur: 1512, hauteur: 900, scheme });
      await t.montrer(); await t.pg.waitForTimeout(500);
      const clic = (sel) => t.pg.evaluate((q) => { const r = document.getElementById('vrm-badge').shadowRoot; const b = [...r.querySelectorAll(q)].find((x) => x.getClientRects().length); if (b) b.click(); return !!b; }, sel);
      const liste = (sel) => t.pg.evaluate((q) => [...new Set([...document.getElementById('vrm-badge').shadowRoot.querySelectorAll(q)].map((x) => x.getAttribute(q.slice(1, -1))))], sel);
      const LIRE = (ou) => t.pg.evaluate((o) => [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('.seg6, .vu-seg')].filter((g) => g.getClientRects().length).map((g) => {
        const bs = [...g.querySelectorAll(':scope > button')].filter((b) => b.getClientRects().length);
        const ch = bs.filter((b) => b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-selected') === 'true');
        const fond = (b) => getComputedStyle(b).backgroundColor + '|' + getComputedStyle(b).color;
        return { ou: o, nom: (g.getAttribute('aria-label') || bs.map((b) => b.textContent.trim()).join('/')).slice(0, 50), corps6: !!g.closest('.corps6'), n: bs.length, choisies: ch.length, voit: ch.length === 1 && bs.filter((b) => b !== ch[0]).every((b) => fond(b) !== fond(ch[0])) };
      }).filter((x) => x.choisies === 1), ou);
      const vus = [];
      const ONGLETS = ['accueil', 'messages', 'annonces', 'favoris', 'ventes', 'parametres'];
      for (const o of ONGLETS) { if (await clic(`[data-onglet-b="${o}"]`)) { await t.pg.waitForTimeout(600); vus.push(...await LIRE(o)); } }
      await clic('[data-onglet-b="parametres"]'); await t.pg.waitForTimeout(500);
      for (const g of await liste('[data-auto-groupe]')) { await clic('[data-onglet-b="parametres"]'); await t.pg.waitForTimeout(300); if (await clic(`[data-auto-groupe="${g}"]`)) { await t.pg.waitForTimeout(500); vus.push(...await LIRE('auto:' + g)); } }
      await clic('[data-onglet-b="parametres"]'); await t.pg.waitForTimeout(400);
      for (const k of await liste('[data-par-sous-b]')) { await clic('[data-onglet-b="parametres"]'); await t.pg.waitForTimeout(300); if (await clic('[data-par-retour]')) await t.pg.waitForTimeout(300); if (await clic(`[data-par-sous-b="${k}"]`)) { await t.pg.waitForTimeout(500); vus.push(...await LIRE('par:' + k)); } }
      const caches = vus.filter((x) => !x.voit);
      dit(vus.length >= 3 && vus.some((x) => x.corps6) && !caches.length, `${theme} 1512 · G chaque segment du panneau montre sa case choisie (${vus.length} segments vus, dont ${vus.filter((x) => x.corps6).length} sous .corps6)`, JSON.stringify(caches.length ? caches : vus.map((x) => x.ou + ':' + x.nom)));
      dit(t.erreurs.length === 0, `${theme} 1512 · G aucune erreur de page`, t.erreurs.join(' | '));
      await t.fermer();
    }
    // ── P le robot des pages : vérification Vinted et limite du jour (fiche « Maintenant » + « Ensuite »)
    const LIREF = () => { const h = document.querySelector('vrm-robot'); const r = h && h.shadowRoot; if (!r) return null; const f = r.querySelector('[data-rj]');
      return { fiche: !!f && !f.hidden, cle: f ? f.getAttribute('data-rj-cle') : '', m: (r.querySelector('[data-rj-maintenant]') || {}).textContent || '', g: (r.querySelector('[data-rj-geste] span:last-child') || {}).textContent || '', parle: r.querySelector('[data-coin]').hasAttribute('data-parle') }; };
    for (const V of !PARTIES.includes('page') ? [] : [{ nom: '1512', largeur: 1512, hauteur: 900, scheme: 'light' }, { nom: '390-sombre', largeur: 390, hauteur: 844, mobile: true, scheme: 'dark' }]) {
      for (const [raison, cle, mt, g] of [['captcha', 'm_verification', 'Vinted demande une vérification', 'Fais-la dans l’onglet vinted.fr, puis reviens'], ['plafond_jour', 'm_plafond_jour', 'Limite du jour atteinte', 'Rien à faire : je reprends demain']]) {
        const T0 = Date.now(); const m = await monde(T0, V.scheme === 'dark' ? 'sombre' : 'clair', false, { vrmCapteAllume: { vinted: T0, leboncoin: T0, vestiaire: T0, ebay: T0 }, vrmCaptureComplete: { [P.UID]: T0 - 25 * 60000 } }, null, 'https://www.vinted.fr/member/111');
        m.f.ctx.santeComptes = async () => ({ comptes: [{ uid: P.UID, sante: { etat: 'stop', raison }, h: 12, maxH: 50, j: raison === 'plafond_jour' ? 300 : 40, maxJ: 300, complet: true }] });
        const t = await P.ouvrir(nav, m, Object.assign({ robot: true, url: 'https://www.vinted.fr/member/111' }, V));
        let e = null; const fin = Date.now() + 15000; let vu = false;
        // comme robot-journal : attendre que le robot ait parlé (salutation), puis qu'il se taise
        while (Date.now() < fin) { e = await t.pg.evaluate(LIREF).catch(() => null); if (e && e.parle) vu = true; if (e && vu && !e.parle) break; await t.pg.waitForTimeout(100); }
        await t.pg.waitForTimeout(400);
        await t.pg.evaluate(() => document.querySelector('vrm-robot').shadowRoot.querySelector('[data-bot]').click());
        const fin2 = Date.now() + 8000;
        while (Date.now() < fin2) { e = await t.pg.evaluate(LIREF).catch(() => null); if (e && e.fiche && e.cle === cle) break; await t.pg.waitForTimeout(80); }
        dit(e && e.cle === cle && e.m === mt && e.g === g, `P ${V.nom} · ${raison} : fiche « ${mt} » + « Ensuite · ${g} »`, e && JSON.stringify(e));
        await t.pg.waitForTimeout(350); await photo(t.pg, `page-${V.nom}-${raison}`, false);
        dit(t.erreurs.length === 0, `P ${V.nom} · ${raison} aucune erreur de page`, t.erreurs.join(' | '));
        await t.fermer();
      }
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} robot-accompagne : ${ok} vert(s), ${ko} rouge(s) — images : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
