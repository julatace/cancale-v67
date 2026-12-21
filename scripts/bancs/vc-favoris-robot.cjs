// ════════════════════════════════════════════════════════════════════════════
//  BANC — VESTIAIRE · J'AIME : QUI A AIMÉ, LE REFUS 400 DIT, ET LE ROBOT QUI DIT CE QU'IL A LU (12 déc., ext. 5.621)
//
//  Julien (12 déc., Mac Chrome, 5.620, panneau ouvert sur SA page Vestiaire) :
//   · « Envoi arrêté : 0 envoyés, 0 sautés, sur 3. Rien n'est parti (refus 400). » — sans dire quoi faire ;
//   · « Un acheteur » sur chaque rangée (des rangées qui semblent en double) ;
//   · le robot de la page ne dit rien de ce qu'il capte.
//  Ici le VRAI panneau (vrm-ui, vrm-badge, vc-favoris-panneau) et le VRAI robot (vrm-capte.js) parlent au VRAI fond
//  (background.js en vm, `_pont-panneau.cjs`), base inventée (dépôt public) :
//   W1  la cloche lue AU PASSAGE (le message que vc.js relaie, `vcAimes`) range les j'aime ⇒ le robot dit
//       « Lu, dans VRM : 3 j’aime (+3) » (nombres seulement), puis la même relecture ⇒ rien de nouveau, rien de redit ;
//   W2  le tableau J'aime : le pseudo lu au passage sur chaque rangée qui en a un ; sans pseudo ⇒ « Pseudo non lu » (gris)
//       (la fin de SON identifiant, jamais deux rangées identiques) ;
//   W3  SON envoi (tout cocher ⇒ confirmer) : la page répond comme vc.js relaie un refus — conversation refusée (400) pour
//       la 1re personne ⇒ SA rangée dit pourquoi, la suivante est tentée ; messagerie qui refuse (400, connexion) ⇒ la série
//       s'arrête : UNE phrase (« Envoi arrêté · 0 envoyé sur 3 »), la raison sous « Pourquoi ? », le bouton « Recharger la
//       page » qui recharge ; la rangée : « Pas parti · Vestiaire a refusé » + « Pourquoi ? » ;
//   W5  Santé du panneau : le dernier refus (étape, adresse en modèle, code HTTP, code d'erreur du serveur), sans identifiant ;
//   W4  Vinted : des annonces rangées ⇒ « Lu, dans VRM : … annonces (+…) ».
//  Les portes de rythme (discrétion, sécurité, attente entre deux personnes) sont ouvertes ICI pour aller vite : elles sont
//  jugées, avec la vraie page (vc-inject.js), par scripts/audit-vc-favoris-messages.cjs. Rien ne part chez Vestiaire : la
//  réponse de la page est servie par le banc.
//  Images : --sortie=<dossier> (défaut scripts/bancs/captures/vc-favoris-robot), 1512 clair et 390.
//  `BANC_EXT=<arbre>/vinted-sync-extension` : le code d'avant (rouge attendu).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const P = require('./_pont-panneau.cjs');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SORTIE = arg('sortie') || path.join(__dirname, 'captures', 'vc-favoris-robot');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`); } };
const photo = async (pg, n) => { fs.mkdirSync(SORTIE, { recursive: true }); await pg.screenshot({ path: path.join(SORTIE, n + '.png') }); };

// Tout est inventé : un compte Vestiaire, deux articles, trois personnes (l'une sans pseudo lu).
const MOI = '7700001', ART = '55500001', ART2 = '55500002';
const P1 = '33300001', P2 = '33300002', P3 = '33300003';
const URL_VC = 'https://fr.vestiairecollective.com/members/profile-7700001.shtml';
const ilYa = (h) => new Date(Date.now() - h * 3600000).toISOString();
const AIMES = [
  { produit: ART, acheteur: P1, at: ilYa(1), pseudo: 'Marie D.' },
  { produit: ART, acheteur: P2, at: ilYa(2), pseudo: '' },
  { produit: ART2, acheteur: P3, at: ilYa(3), pseudo: 'paul_banc' },
];

const LIRE_ROBOT = () => {
  const h = document.querySelector('vrm-robot'); const r = h && h.shadowRoot;
  if (!r) return null;
  const q = (s) => r.querySelector(s);
  return { parle: q('[data-coin]').hasAttribute('data-parle'), dit: (q('[data-dit]') || {}).textContent || '', coche: !!q('[data-dit] .ok') };
};
async function attendreRobot(pg, cond, max = 9000) {
  const fin = Date.now() + max; let e = null;
  while (Date.now() < fin) { e = await pg.evaluate(LIRE_ROBOT).catch(() => null); if (e && cond(e)) return e; await pg.waitForTimeout(60); }
  return e;
}
async function ecouter(pg, ms) {
  const vus = new Set(); const fin = Date.now() + ms;
  while (Date.now() < fin) { const e = await pg.evaluate(LIRE_ROBOT).catch(() => null); if (e && e.parle && e.dit) vus.add(e.dit); await pg.waitForTimeout(80); }
  return [...vus];
}
const LIRE_TABLE = () => {
  const r = document.getElementById('vrm-badge') && document.getElementById('vrm-badge').shadowRoot;
  if (!r) return null;
  const rangs = Array.from(r.querySelectorAll('[data-vf-table] .rangs > li[data-vf-cle]'));
  const q = (s) => r.querySelector(s);
  return {
    rangees: rangs.map((li) => ({ cle: li.getAttribute('data-vf-cle'), etat: li.getAttribute('data-vf-etat'), texte: li.innerText.replace(/\s+/g, ' ').trim(),
      gris: !!li.querySelector('[data-vf-sans-pseudo]'), raison: ((li.querySelector('[data-vf-raison] > p') || {}).textContent || ''), court: !!li.querySelector('[data-vf-court="refus"]') })),
    envoi: q('[data-vf-envoi]') ? { k: q('[data-vf-envoi]').getAttribute('data-vf-envoi'), texte: q('[data-vf-envoi]').innerText.replace(/\s+/g, ' ').trim(),
      court: ((q('[data-vf-envoi-court]') || {}).textContent || ''), raison: ((q('[data-vf-envoi-raison] > p') || {}).textContent || ''), recharger: !!q('[data-vf-recharger]') } : null,
    diag: q('[data-vcf-diag]') ? { etape: q('[data-vcf-diag]').getAttribute('data-vcf-diag-etape'), statut: q('[data-vcf-diag]').getAttribute('data-vcf-diag-statut'), code: q('[data-vcf-diag]').getAttribute('data-vcf-diag-code'), texte: q('[data-vcf-diag]').innerText.replace(/\s+/g, ' ') } : null,
  };
};
const clicVf = async (pg, sel) => { await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); }, sel); await pg.waitForTimeout(300); };
const cocherVf = async (pg, sel) => { await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) { b.checked = !b.checked; b.dispatchEvent(new Event('change', { bubbles: true })); } }, sel); await pg.waitForTimeout(300); };

async function monde(url) {
  const T0 = Date.now();
  const m = await P.monde({ url, store: {
    vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - P.J } },
    vrmSession: { access_token: 'jeton.banc', refresh_token: 'r', user_id: P.OWNER, email: 'banc@vrm.test', expires_at: T0 + 3600e3 },
    vrmCapteAllume: { vinted: T0, leboncoin: T0, vestiaire: T0, ebay: T0 },
    vrmVcOnglets: { 7: { compte: MOI, at: T0 } },
  }, lignes: {
    vc_listings: { items: {
      [ART]: { compte: MOI, titre: 'Sac cabas cuir noir', photo: `https://images.vestiairecollective.com/produit/${ART}-1_2.jpg`, prix: { valeur: 240, cle: 'price', devise: 'EUR' }, statut: 'published' },
      [ART2]: { compte: MOI, titre: 'Mocassins cuir marron 40', photo: `https://images.vestiairecollective.com/produit/${ART2}-1_2.jpg`, prix: { valeur: 180, cle: 'price', devise: 'EUR' }, statut: 'published' },
    } },
    vrm_crm_exclus: { liste: [] },
  } });
  return m;
}
const senderVc = { tab: { id: 7, url: URL_VC, active: true, windowId: 1 }, frameId: 0, url: URL_VC, origin: 'https://fr.vestiairecollective.com', id: 'x' };

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const c of [{ largeur: 1512, hauteur: 900 }, { largeur: 390, hauteur: 844, mobile: true }]) {
      const L = c.largeur;
      const m = await monde(URL_VC);
      // Les portes de rythme ouvertes (jugées par l'audit) ; la page répond comme vc.js relaie (`vcfavresultat`).
      m.f.ctx.porteDiscretion = async () => null;
      m.f.ctx.secuGeste = async () => null;
      m.f.ctx.tenirAttenteVcFav = async () => ({ ok: true });
      const ordres = [];
      { const sm = m.f.ctx.chrome.tabs.sendMessage; m.f.ctx.chrome.tabs.sendMessage = (id, msg, o, cb) => {
        if (msg && msg.action === 'vcFav' && msg.quoi === 'envoi') {
          ordres.push(msg.acheteur);
          const rep = msg.acheteur === P1 ? { ok: true, etape: 'channel', erreur: 'refus', statut: 400, motif: 'eligibilite', code: 'bad_request', trace: ['channel'], message: false }
            : { ok: true, etape: 'watch', erreur: 'refus', statut: 400, motif: 'connexion', code: '4', trace: ['channel', 'token', 'watch', 'stream', 'watch'], message: false };
          if (typeof cb === 'function') { cb(rep); return; } return Promise.resolve(rep);
        }
        return sm(id, msg, o, cb);
      }; }
      const t = await P.ouvrir(nav, m, Object.assign({ url: URL_VC, robot: true, vcf: true, corps: '<h1>Mon profil Vestiaire</h1>' }, c));
      try {
        await t.pg.waitForTimeout(1500); await attendreRobot(t.pg, (x) => !x.parle, 9000);
        // ── W1 la cloche lue au passage (le message de vc.js)
        const r1 = await m.f.envoyer({ from: 'cancale-vc', action: 'vcAimes', aimes: AIMES, moi: MOI }, senderVc);
        const e1 = await attendreRobot(t.pg, (x) => /Lu, dans VRM/.test(x.dit) && /3 personnes intéressées \(\+3\)/.test(x.dit), 9000);
        dit(r1 && r1.ok === true && !!e1 && /Lu, dans VRM/.test(e1.dit) && /3 personnes intéressées \(\+3\)/.test(e1.dit), `W1 ${L} : cloche lue au passage ⇒ le robot dit « Lu, dans VRM : 3 personnes intéressées (+3) » (20 déc. : le mot de Vestiaire)`, JSON.stringify({ r1, dit: e1 && e1.dit }));
        await t.pg.waitForTimeout(150); await photo(t.pg, `w1-${L}-robot-jaime`);
        const base = JSON.stringify(m.f.lignes.vc_aimes || {});
        dit(![P1, P2, P3, 'Marie D.', 'paul_banc'].some((x) => base.includes(x)), `W1 ${L} : la base ne reçoit ni identifiant de personne ni pseudo`, base.slice(0, 200));
        await attendreRobot(t.pg, (x) => !x.parle, 9000);
        await m.f.envoyer({ from: 'cancale-vc', action: 'vcAimes', aimes: AIMES, moi: MOI }, senderVc);
        const vus = await ecouter(t.pg, 2500);
        dit(!vus.some((x) => /j’aime|intéress/.test(x)), `W1 ${L} : la même cloche relue ⇒ rien de redit`, JSON.stringify(vus));
        // ── W6 (20 déc.) Vestiaire a renommé l'adresse de sa cloche : le robot le dit en UNE ligne, une fois ; la page s'appelle « Intéressés ».
        await m.f.ctx.robotAvis('vestiaire', MOI, 'cloche_reapprise');
        const e6 = await attendreRobot(t.pg, (x) => /adresse réapprise/.test(x.dit), 9000);
        dit(!!e6 && /^Vestiaire a changé sa cloche : adresse réapprise\.$/.test(String(e6.dit).trim()), `W6 ${L} : adresse de la cloche réapprise ⇒ le robot le dit en une ligne`, JSON.stringify(e6 && e6.dit));
        await t.pg.waitForTimeout(150); await photo(t.pg, `w6-${L}-robot-reappris`);
        await attendreRobot(t.pg, (x) => !x.parle, 9000);
        const vus6 = await ecouter(t.pg, 1500);
        dit(!vus6.some((x) => /réapprise/.test(x)), `W6 ${L} : l'avis n'est pas redit`, JSON.stringify(vus6));
        // ── W2 le tableau J'aime
        await t.montrer();
        await clicVf(t.pg, '[data-onglet-b="favoris"]'); await t.pg.waitForTimeout(700);
        const lib = await t.pg.evaluate(() => { const h = document.getElementById('vrm-badge'); const r = h && h.shadowRoot; const b = r && r.querySelector('[data-onglet-b="favoris"]'); const t1 = r && r.querySelector('[data-vx-titre]'); return { b: b ? b.textContent.trim() : null, t: t1 ? t1.textContent.trim() : null }; });
        dit(lib && /Intéressés/.test(lib.b || '') && !/Favoris/.test(lib.b || ''), `W2 ${L} : sur Vestiaire la page s'appelle « Intéressés » (son mot), plus « Favoris »`, JSON.stringify(lib));
        const a = await t.pg.evaluate(LIRE_TABLE);
        const ligne = (p) => ((a && a.rangees) || []).find((x) => x.cle && x.cle.startsWith(p + '-')) || { texte: '' };
        dit(/Marie D\./.test(ligne(P1).texte) && /paul_banc/.test(ligne(P3).texte), `W2 ${L} : le pseudo lu au passage sur la rangée (« Marie D. », « paul_banc »)`, JSON.stringify(a && a.rangees));
        dit(ligne(P2).gris && /Pseudo non lu/.test(ligne(P2).texte) && !/Un acheteur/.test(ligne(P2).texte), `W2 ${L} : sans pseudo lu ⇒ « Pseudo non lu », en gris`, JSON.stringify(ligne(P2)));
        await photo(t.pg, `w2-${L}-panneau-jaime`);
        // ── W3 SON envoi, refusé par Vestiaire
        await cocherVf(t.pg, 'input[data-vf-tout="tous"]');
        await clicVf(t.pg, '[data-vf-envoyer]');
        await clicVf(t.pg, '[data-vf-confirmer-oui]');
        let b = null; for (let i = 0; i < 80; i++) { b = await t.pg.evaluate(LIRE_TABLE); if (b && b.envoi && b.envoi.k !== 'actif') break; await t.pg.waitForTimeout(150); }
        const r1l = ((b && b.rangees) || []).find((x) => x.cle === `${P1}-${ART}`) || { texte: '' };
        dit(ordres[0] === P1 && ordres.length === 2, `W3 ${L} : la 1re personne refusée (conversation, 400) est sautée, la suivante est tentée`, JSON.stringify(ordres));
        dit(r1l.court && /Pas parti/.test(r1l.texte) && /Vestiaire a refusé/.test(r1l.texte) && /Pourquoi/.test(r1l.texte) && !/ne permet pas/.test(r1l.texte) && /ne permet pas d’écrire à cette personne/.test(r1l.raison) && /\(400\)/.test(r1l.raison), `W3 ${L} : SA rangée : « Pas parti · Vestiaire a refusé » + « Pourquoi ? » (la raison entière dessous, repliée)`, JSON.stringify(r1l));
        const mots = (t) => String(t).trim().split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
        dit(b && b.envoi && b.envoi.court === 'Envoi arrêté · 0 envoyé sur 3' && mots(b.envoi.court) <= 8 && /messagerie de Vestiaire a refusé/.test(b.envoi.raison) && !/messagerie/.test(b.envoi.texte) && b.envoi.recharger, `W3 ${L} : « Envoi arrêté · 0 envoyé sur 3 » (≤ 8 mots), la raison sous « Pourquoi ? », le bouton « Recharger la page »`, b && JSON.stringify(b.envoi));
        dit(!m.f.store.vrmPauseVc, `W3 ${L} : un 400 n’est ni 403 ni 429 : aucune pause inventée`, JSON.stringify(m.f.store.vrmPauseVc));
        await t.pg.waitForTimeout(200); await photo(t.pg, `w3-${L}-refus-400-dit`);
        // « Pourquoi ? » ouvert (la raison entière), puis Santé (le diagnostic), puis « Recharger la page » qui recharge.
        await t.pg.evaluate(() => { const d = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-vf-envoi-raison]'); if (d) d.open = true; });
        await t.pg.waitForTimeout(200); await photo(t.pg, `w3-${L}-pourquoi-ouvert`);
        await clicVf(t.pg, '[data-onglet-b="sante"]'); await t.pg.waitForTimeout(900);
        let dg = null; for (let i = 0; i < 30; i++) { dg = await t.pg.evaluate(LIRE_TABLE); if (dg && dg.diag) break; await t.pg.waitForTimeout(150); }
        dit(dg && dg.diag && dg.diag.etape === 'watch' && dg.diag.statut === '400' && dg.diag.code === '4' && /\/channels\/messaging\/\{conversation\}\/query \(watch\)/.test(dg.diag.texte) && ![P1, P2, MOI, ART, 'Marie D.'].some((x) => dg.diag.texte.includes(x)), `W5 ${L} : Santé dit le dernier refus (watch, 400, code 4, adresse en modèle), sans identifiant`, dg && JSON.stringify(dg.diag));
        await t.pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-vcf-diag]'); if (x) x.scrollIntoView({ block: 'start' }); });
        await t.pg.waitForTimeout(200); await photo(t.pg, `w5-${L}-sante-diagnostic`);
        await clicVf(t.pg, '[data-onglet-b="favoris"]'); await t.pg.waitForTimeout(600);
        const nav0 = new Promise((res) => { t.pg.once('framenavigated', () => res(true)); setTimeout(() => res(false), 5000); });
        await clicVf(t.pg, '[data-vf-recharger]');
        dit(await nav0, `W3 ${L} : « Recharger la page » recharge la page`);
        dit(t.erreurs.length === 0, `W ${L} : aucune erreur de page`, t.erreurs.join(' | '));
      } finally { await t.fermer(); }
    }
    // ── W4 Vinted : des annonces rangées ⇒ le robot dit ce qu'il a lu
    { const m = await monde('https://www.vinted.fr/member/111'); const t = await P.ouvrir(nav, m, { url: 'https://www.vinted.fr/member/111', robot: true, largeur: 1512, hauteur: 900, corps: '<h1>Mon dressing</h1>' });
      try {
        await t.pg.waitForTimeout(1500); await attendreRobot(t.pg, (x) => !x.parle, 9000);
        const items = Array.from({ length: 12 }, (_, i) => ({ id: 111500 + i, created_at_ts: Math.floor(Date.now() / 1000) - (i + 1) * 86400 }));
        await m.f.ctx.capteVinted(P.UID, 'listings', { items });
        const e = await attendreRobot(t.pg, (x) => /Lu, dans VRM/.test(x.dit) && /12 annonces/.test(x.dit), 9000);
        dit(!!e && /Lu, dans VRM/.test(e.dit) && /12 annonces/.test(e.dit), 'W4 Vinted : 12 annonces rangées ⇒ « Lu, dans VRM : 12 annonces (…) »', e && e.dit);
        await t.pg.waitForTimeout(150); await photo(t.pg, 'w4-1512-robot-annonces-vinted');
        dit(t.erreurs.length === 0, 'W4 : aucune erreur de page', t.erreurs.join(' | '));
      } finally { await t.fermer(); } }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} vc-favoris-robot : ${ok} vert(s), ${ko} rouge(s) — images : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
