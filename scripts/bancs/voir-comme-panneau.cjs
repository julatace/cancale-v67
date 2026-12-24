// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « VOIR COMME » DANS LE PANNEAU (24 déc., ext. 5.800 `voircommeext`) — le VRAI vrm-badge.js + vrm-ui.js (harnais de
//  grand-panneau.cjs), 390 au doigt (sombre) et 1512 (clair). Données INVENTÉES (le dépôt est public).
//   P1 propriétaire (le serveur l'a dit) : Paramètres → L'extension → « Voir comme un client », 5 choix (Mon compte, Gratuit,
//      Essentiel, Tout VRM, Illimité), « Mon compte » enfoncé ; toucher « Essentiel » ⇒ message `voirComme · poser · extension` ;
//   P2 client (proprietaire: false) et offre « pas su » : la rangée n'existe pas ;
//   P3 pendant la vue (appliquée) : la bande « Vue : client … » en tête, « Revenir à mon compte » ⇒ `voirComme · arreter` ;
//      vue NON appliquée par le serveur ⇒ la bande le dit ;
//  Mesuré : cibles ≥ 44 px dans la section, aucun débordement, aucune erreur de page. Captures (BANC_CAPTURES) à REGARDER.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : rouge attendu.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
let pw; try { require('./_porte-banc.cjs'); pw = require('playwright'); } catch (_) { pw = require(path.join(process.env.PW_RACINE || '/home/user/cancale-v67', 'node_modules', 'playwright')); }
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'voir-comme-panneau') : path.join(__dirname, 'captures', 'voir-comme-panneau');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : '')); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${String(e && e.message).slice(0, 220)}`); return null; } };

const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const i0 = GP.indexOf('const MIN = 60000'), i1 = GP.indexOf('const lire = (pg)');
const { ouvrir, LISTES, ETAT } = new Function('BADGE', 'UI', 'LOGO', 'require', GP.slice(i0, i1) + '\nreturn { ouvrir, LISTES, ETAT };')(BADGE, UI, LOGO, require);
const ETAT0 = JSON.parse(JSON.stringify(ETAT));
const offre = (proprietaire, plan = 'pro') => ({ etat: 'lu', plan, quotas: null, prix: { extension: '9,99 € / mois', pro: '19,99 € / mois', illimite: '24,99 € / mois' }, comptes: null,
  droits: { plateformes: null, kops: true, filigrane: true, numerosVrm: true, achatsRelies: true }, at: Date.now(), proprietaire, ouvertes: ['vinted'] });

const R = (pg, fn, arg) => pg.evaluate(fn, arg);
const montrer = async (pg, mobile) => {
  const b = await R(pg, () => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
  await pg.waitForTimeout(600);
};
const clic = async (pg, sel) => { const o = await R(pg, (s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); return !!b; }, sel); await pg.waitForTimeout(450); return o; };
const mesure = (pg, sel) => R(pg, (sel) => {
  const r = document.getElementById('vrm-badge').shadowRoot, zone = r.querySelector(sel);
  const vis = (el) => { if (!el || !el.getClientRects().length) return false; const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
  const petits = [];
  if (zone) for (const el of zone.querySelectorAll('button, a[href], summary')) { if (!vis(el)) continue; const b = el.getBoundingClientRect(); if (b.height < 43.5) petits.push(Math.round(b.width) + 'x' + Math.round(b.height) + ':' + el.innerText.slice(0, 24)); }
  const debords = [r.querySelector('.carte'), zone].filter((x) => x && vis(x) && x.scrollWidth > x.clientWidth + 1).map((x) => x.className);
  return { la: !!zone && vis(zone), texte: zone ? zone.innerText : '', petits, debords, presses: zone ? [...zone.querySelectorAll('[aria-pressed="true"]')].map((b) => b.getAttribute('data-voir-comme-vue')) : [],
    choix: zone ? [...zone.querySelectorAll('[data-voir-comme-vue]')].map((b) => b.getAttribute('data-voir-comme-vue')) : [] };
}, sel);
const envoyes = (pg) => R(pg, () => window.__envoyes.filter((m) => m.action === 'voirComme').map((m) => [m.quoi, m.vue || '']));

async function scene(nav, { nom, largeur, hauteur, mobile, scheme, etat }) {
  Object.keys(ETAT).forEach((k) => delete ETAT[k]); Object.assign(ETAT, JSON.parse(JSON.stringify(ETAT0)), etat);
  const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile, L: LISTES, apparence: scheme === 'light' ? 'clair' : 'sombre' });
  await montrer(t.pg, mobile);
  return t;
}

(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const cap = async (pg, n) => { try { await pg.screenshot({ path: path.join(SORTIE, n + '.png') }); } catch (_) {} };
  const jeux = [['390-sombre', { largeur: 390, hauteur: 844, mobile: true, scheme: 'dark' }], ['1512-clair', { largeur: 1512, hauteur: 900, mobile: false, scheme: 'light' }]];
  try {
    for (const [T, o] of jeux) {
      await essaie(T + ' P1', async () => {
        const t = await scene(nav, Object.assign({ nom: T, etat: { offre: offre(true) } }, o));
        await clic(t.pg, '[data-onglet-b="parametres"]');
        const rangee = await clic(t.pg, '[data-par-sous-b="voircomme"]');
        const m = await mesure(t.pg, '[data-voir-comme]');
        dit(rangee && m.la && m.choix.join() === 'moi,gratuit,extension,pro,illimite', `${T} · P1 propriétaire : la page « Voir comme un client » et ses 5 choix`, m.choix);
        dit(m.presses.join() === 'moi', `${T} · P1 « Mon compte » enfoncé hors de la vue`, m.presses);
        dit(!m.petits.length && !m.debords.length, `${T} · P1 cibles ≥ 44 px, aucun débordement`, m);
        dit(/9,99/.test(m.texte) && /24,99/.test(m.texte), `${T} · P1 les prix sont ceux que le serveur a lus`, m.texte);
        await cap(t.pg, `${T}-p1-choix`);
        await clic(t.pg, '[data-voir-comme-vue="extension"]');
        const e = await envoyes(t.pg);
        dit(e.some((x) => x[0] === 'poser' && x[1] === 'extension'), `${T} · P1 « Essentiel » ⇒ voirComme · poser · extension`, e);
        dit(!t.erreurs.length, `${T} · P1 aucune erreur de page`, t.erreurs);
        await t.ctx.close();
      });
      await essaie(T + ' P2', async () => {
        for (const [quoi, of] of [['client', offre(false, 'extension')], ['pas su', { etat: 'pas-su', plan: null }]]) {
          const t = await scene(nav, Object.assign({ nom: T, etat: { offre: of } }, o));
          await clic(t.pg, '[data-onglet-b="parametres"]');
          const la = await R(t.pg, () => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-par-sous-b="voircomme"], [data-voir-comme], [data-voir-comme-bande]'));
          dit(!la, `${T} · P2 ${quoi} : aucune trace de « Voir comme »`);
          if (quoi === 'client') await cap(t.pg, `${T}-p2-client-parametres`);
          await t.ctx.close();
        }
      });
      await essaie(T + ' P3', async () => {
        const t = await scene(nav, Object.assign({ nom: T, etat: { offre: offre(false, 'extension'), voirComme: { vue: 'extension', jusqua: Date.now() + 3600e3, applique: true } } }, o));
        const b = await mesure(t.pg, '[data-voir-comme-bande]');
        dit(b.la && /Essentiel|Extension/.test(b.texte) && /Revenir à mon compte/.test(b.texte) && !/pas encore/.test(b.texte), `${T} · P3 la bande « Vue : client … » et « Revenir à mon compte »`, b.texte);
        dit(!b.petits.length && !b.debords.length, `${T} · P3 bande : cibles ≥ 44 px, aucun débordement`, b);
        await cap(t.pg, `${T}-p3-bande`);
        await clic(t.pg, '[data-onglet-b="parametres"]'); await clic(t.pg, '[data-par-sous-b="voircomme"]');
        const m = await mesure(t.pg, '[data-voir-comme]');
        dit(m.la && m.presses.join() === 'extension', `${T} · P3 pendant la vue le choix reste (pour revenir), « Essentiel » enfoncé`, m.presses);
        await cap(t.pg, `${T}-p3-choix`);
        await clic(t.pg, '[data-voir-comme-revenir]');
        const e = await envoyes(t.pg);
        dit(e.some((x) => x[0] === 'arreter'), `${T} · P3 « Revenir à mon compte » ⇒ voirComme · arreter`, e);
        dit(!t.erreurs.length, `${T} · P3 aucune erreur de page`, t.erreurs);
        await t.ctx.close();
        const t2 = await scene(nav, Object.assign({ nom: T, etat: { offre: offre(false, 'pro'), voirComme: { vue: 'pro', jusqua: Date.now() + 3600e3, applique: false } } }, o));
        const b2 = await mesure(t2.pg, '[data-voir-comme-bande]');
        dit(b2.la && /pas encore/.test(b2.texte), `${T} · P3 vue que le serveur n’applique pas : la bande le dit`, b2.texte);
        await cap(t2.pg, `${T}-p3-pas-appliquee`);
        await t2.ctx.close();
      });
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} voir-comme-panneau : ${ok} verts, ${ko} rouges — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
