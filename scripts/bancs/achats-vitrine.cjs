// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LA VITRINE D'ACHATS » (4 déc., chantier A2 — Julien : « Le c est bien »). src/natif/ecrans/AchatsVitrine.jsx.
//  Vendeur INVENTÉ (_base-volume.cjs, `qr: true` : de vrais suivis Chronopost au point de retrait, code et QR), trois cas :
//    aucun     — aucun colis au point ;
//    un        — UN colis au point ⇒ la paire en grand (code en gros, QR à côté), pas de carte résumé ;
//    plusieurs — trois colis au MÊME point ⇒ UNE carte « 3 colis au … » + « Codes », qui ouvre le comptoir existant.
//  Au téléphone (390, sombre) et à l'ordinateur (1512, sombre), il exige :
//    V1 la ligne du mois « {Mois} · … » ; V2 les pastilles n'existent que si leur nombre > 0, la rangée disparaît quand une seule
//       catégorie a quelque chose ; V3 « À retirer » de la vitrine = le nombre publié pour le widget (`vrm_colis_retirer.total`) —
//       un seul nombre ; V4 un/plusieurs comme ci-dessus ; « Codes » ouvre le comptoir ; V5 la grille : 2 colonnes à 390, 5 à 1512 ;
//    V6 la page grise de Ma journée (#22262B), jamais noire ; V7 aucune erreur JS.
//  SHOTS=<dossier> : garde les captures (regarde-les).  BANC_DIST=<dist d'avant> : doit être ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const LIEU = 'Relais Rivoli\n12 rue des Lilas\n35000 Rennes';
function base(cas) {
  const b = B.fabriquer({ qr: true });
  const garder = cas === 'aucun' ? 0 : cas === 'un' ? 1 : 3;
  let k = 0;
  for (const r of b.rows) {
    if (!/^email_track_chronopost_/.test(r.id) || !r.data || r.data.status !== 'available') continue;
    if (k < garder) { r.data.lieu = LIEU; k++; }
    else { r.data.status = 'delivered'; r.data.statusLabel = 'Livré / retiré'; r.data.subject = r.data.subject.replace('est disponible', 'a été retiré'); }
  }
  return b;
}
(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('achats-vitrine');
  for (const vue of ['tel-sombre', 'ordi-sombre']) for (const cas of ['aucun', 'un', 'plusieurs']) {
    const nom = `${vue} ${cas}`;
    const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, base(cas));
    try {
      await B.demarrer(pg, ICI, 'achats');
      const vu = await pg.waitForSelector('[data-av]', { timeout: 30000 }).then(() => true).catch(() => false);
      J.dit(nom, 'la vitrine est l’écran d’Achats', vu);
      if (!vu) continue;
      await pg.waitForFunction(() => document.querySelector('[data-av]').getAttribute('data-av-retirer') !== '', null, { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(1500);
      const m = await pg.evaluate(() => {
        const r = document.querySelector('[data-av]');
        const past = [...r.querySelectorAll('[data-av-pastille]')].map((b) => ({ cle: b.getAttribute('data-av-pastille'), n: Number(b.getAttribute('data-av-n')) }));
        const g = r.querySelector('[data-av-grille]');
        const cols = g ? getComputedStyle(g).gridTemplateColumns.split(' ').filter(Boolean).length : 0;
        let pub = null; try { pub = JSON.parse(localStorage.getItem('vrm_colis_retirer') || 'null'); } catch (_) {}
        const main = document.querySelector('.vrm-main[data-ecran="achats"]');
        return { mois: (r.querySelector('[data-av-mois]') || {}).textContent || '', retirer: r.getAttribute('data-av-retirer'), route: Number(r.getAttribute('data-av-route')), relier: Number(r.getAttribute('data-av-relier')),
          past, cols, seul: r.getAttribute('data-av-seul'), cartes: r.querySelectorAll('[data-av-point]').length, codeGrand: (r.querySelector('[data-av-code-grand]') || {}).textContent || '',
          qr: !!r.querySelector('.achv-seul-qr img'), pub: pub && Number.isFinite(pub.total) ? pub.total : null, fond: main ? getComputedStyle(main).backgroundColor : '' };
      });
      J.dit(nom, 'V1 la ligne du mois', /·/.test(m.mois) && m.mois.length > 4, m.mois);
      const nonVides = [['retirer', Number(m.retirer) || 0], ['route', m.route], ['relier', m.relier]].filter(([, n]) => n > 0);
      J.dit(nom, 'V2 une pastille par catégorie non vide, aucune si une seule', nonVides.length > 1 ? (m.past.length === nonVides.length && m.past.every((p) => p.n > 0)) : m.past.length === 0, JSON.stringify({ past: m.past, nonVides }));
      J.dit(nom, 'V3 « À retirer » = le nombre publié pour le widget (un seul nombre)', m.pub != null && Number(m.retirer) === m.pub, JSON.stringify({ vitrine: m.retirer, publie: m.pub }));
      const attendu = { aucun: 0, un: 1, plusieurs: 3 }[cas];
      J.dit(nom, `V3b ${attendu} colis à retirer`, Number(m.retirer) === attendu, m.retirer);
      if (cas === 'un') J.dit(nom, 'V4 un seul colis : la paire en grand, son code en gros, son QR, pas de carte résumé', m.seul === '1' && m.cartes === 0 && /\d{4,}/.test(m.codeGrand) && m.qr, JSON.stringify(m));
      if (cas === 'plusieurs') {
        J.dit(nom, 'V4 plusieurs : une carte par point, pas de paire en grand', m.seul === '0' && m.cartes === 1, JSON.stringify({ seul: m.seul, cartes: m.cartes }));
        await pg.locator('[data-av-codes]').first().click();
        const g = await pg.waitForSelector('.n-gc[role="dialog"]', { timeout: 8000 }).then(() => true).catch(() => false);
        J.dit(nom, 'V4b « Codes » ouvre le comptoir des codes', g);
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-vitrine-${vue}-${cas}-codes.png`) });
        await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500);
      }
      if (cas === 'aucun') J.dit(nom, 'V4 aucun colis : ni carte ni paire en grand', m.seul === '0' && m.cartes === 0);
      J.dit(nom, `V5 la grille a ${/tel/.test(vue) ? 2 : 5} colonnes`, m.cols === (/tel/.test(vue) ? 2 : 5), String(m.cols));
      J.dit(nom, 'V6 la page grise de Ma journée (#22262B), pas noire', m.fond === 'rgb(34, 38, 43)', m.fond);
      J.dit(nom, 'V7 aucune erreur JS', !Jp.erreurs.filter((e) => /pageerror/.test(e)).length, Jp.erreurs.slice(0, 2).join(' | '));
      if (SHOTS) { await pg.evaluate(() => window.scrollTo(0, 0)); await pg.screenshot({ path: path.join(SHOTS, `achats-vitrine-${vue}-${cas}.png`) }); }
    } catch (e) { J.dit(nom, 'le banc a levé', false, String(e && e.message || e)); }
    await ctx.close().catch(() => {});
  }
  await nav.close(); srv.close();
  const ko = J.l.filter((x) => !x.ok).length; J.fin(); process.exit(ko ? 1 : 0);
})();
