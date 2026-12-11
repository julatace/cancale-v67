// ═════════════════════════════════════════════════════════════════════════════
//  BANC « AUCUNE FEUILLE NE S'OUVRE SEULE » (4 déc., Julien, mot pour mot : « J'avais demandé d'arrêter les pop-up de
//  merde comme ça. » — la feuille du bas « Depuis ta dernière visite », vue sur Argent à l'iPhone).
//  Règle : arriver sur un écran (ouverture de VRM sur cet écran, OU passage d'un écran à l'autre, OU retour sur l'onglet)
//  n'ouvre AUCUNE feuille, aucun dialogue, aucune fenêtre modale. Une information utile reste à sa place dans l'écran.
//  Seule exception, demandée par Julien le 9 déc. : la feuille « Nouvelle vente » d'une vente Vestiaire PROUVÉE, une fois
//  (src/ecrans/VenteArrivee.jsx, banc vestiaire-vente-arrivee). La base de ce banc n'en porte aucune.
//
//  Vrai `dist/`, vendeur inventé (`_base-volume.cjs`) AUGMENTÉ de ce qui faisait s'ouvrir la feuille d'arrivée : un
//  journal de l'extension (`capte_journal_*`, forme réelle `{ e: [...] }`) avec des nouveautés APRÈS le marqueur « vu »
//  synchronisé (`main.vrm_capte_vu`). 390 tactile et 1512.
//  Pour chaque écran : (A) VRM ouvert directement dessus ; (B) arrivé depuis Aujourd'hui ; (C) onglet caché puis
//  revenu (le « retour sur l'app ») — 7 s d'attente, puis aucune feuille visible.
//  `ECRANS=a,b` pour restreindre ; `BANC_DIST=<dist d'avant>` : rouge sur origin/main (la feuille s'ouvre).
// ═════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'sans-feuille-seule');
fs.mkdirSync(SORTIE, { recursive: true });
const ECRANS = String(process.env.ECRANS || 'journee,annonces,ventes,achats,messages,favoris,argent,stats,argent_declarer,invoices,menu,settings,garage').split(',').map((x) => x.trim()).filter(Boolean);
const VUES = String(process.env.VUES || 'tel,ordi').split(',').map((x) => x.trim()).filter(Boolean);
const ATTENTE = Number(process.env.ATTENTE || 7000);
const { dit, fin } = B.journal('sans-feuille-seule');

const T0 = Date.now(), H = 3600000;
function base() {
  const b = B.fabriquer();
  const m = b.main.find((r) => r.id === 'main');
  // Le marqueur « vu » : 10 h avant. Tout ce qui suit est « du neuf depuis ta dernière visite ».
  m.data.vrm_capte_vu = { at: T0 - 10 * H };
  const c = String((b.accounts[0] && (b.accounts[0].vinted_user_id || b.accounts[0].uid || b.accounts[0].id)) || '111');
  b.compteBanc = c;
  b.rows.push({ id: 'capte_journal_aaaaaaaaaaaaaaaa', data: { e: [
    { p: 'vinted', c, s: 'ventes', id: '91000000001', t: T0 - H },
    { p: 'vinted', c, s: 'messages', id: '60000@2026', t: T0 - 2 * H },
    { p: 'vinted', c, s: 'offres', id: '60001@2026', t: T0 - 3 * H },
    { p: 'vinted', c, s: 'refus', id: 'pause@1', q: 'pause', t: T0 - 4 * H },
  ] } });
  return b;
}

// Ce qui est ouvert : la feuille / le dialogue VISIBLE, et son nom (pour dire laquelle).
const ouvertes = (pg) => pg.evaluate(() => [...document.querySelectorAll('.n-feuille, [role="dialog"], [role="alertdialog"], [aria-modal="true"]')]
  .filter((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 40 && r.height > 40 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05 && !e.closest('[hidden],[inert]'); })
  .map((e) => (e.getAttribute('aria-label') || (e.querySelector('h1,h2,h3,[class*=titre]') || {}).textContent || e.className || '').toString().trim().slice(0, 60) + (e.hasAttribute('data-capte-arrivee') ? ' [data-capte-arrivee]' : ''))).catch(() => ['(page illisible)']);

async function main() {
  const { srv, ICI } = await B.serveur();
  const nav = await B.navigateur();
  try {
    for (const vue of VUES) {
      // (A) Ouverture de VRM directement sur l'écran.
      for (const e of ECRANS) {
        const { ctx, pg } = await B.ouvrir(nav, vue, base());
        try {
          await B.demarrer(pg, ICI, e);
          await pg.waitForTimeout(ATTENTE);
          const o = await ouvertes(pg);
          dit(vue, `ouverture de VRM sur « ${e} » : aucune feuille ouverte seule`, o.length === 0, o.join(' · '));
          if (o.length) await pg.screenshot({ path: path.join(SORTIE, `A-${vue}-${e}.png`) }).catch(() => {});
        } finally { await ctx.close().catch(() => {}); }
      }
      // (B) Arrivée depuis Aujourd'hui, écran par écran, puis (C) retour sur l'onglet après l'avoir quitté.
      const bB = base();
      const { ctx, pg } = await B.ouvrir(nav, vue, bB);
      try {
        await B.demarrer(pg, ICI, 'journee');
        // Ce qui se serait ouvert au démarrage est jugé en (A) ; ici on part d'un écran sans feuille.
        for (let i = 0; i < 3 && (await ouvertes(pg)).length; i++) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500); }
        for (const e of ECRANS) {
          if (e === 'journee') continue;
          await B.aller(pg, e, ATTENTE);
          const o = await ouvertes(pg);
          dit(vue, `arrivée sur « ${e} » depuis un autre écran : aucune feuille ouverte seule`, o.length === 0, o.join(' · '));
          if (o.length) { await pg.screenshot({ path: path.join(SORTIE, `B-${vue}-${e}.png`) }).catch(() => {}); for (let i = 0; i < 3 && (await ouvertes(pg)).length; i++) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500); } }
        }
        await B.aller(pg, 'argent', 2500);
        for (let i = 0; i < 3 && (await ouvertes(pg)).length; i++) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500); }
        // Pendant qu'il est ailleurs, l'extension range une vente neuve (le journal change) : c'est ce qui rouvrait la feuille.
        bB.rows.find((r) => r.id === 'capte_journal_aaaaaaaaaaaaaaaa').data.e.push({ p: 'vinted', c: bB.compteBanc, s: 'ventes', id: '91000000009', t: Date.now() + 60000 });
        // L'onglet caché 3 min (horloge avancée) puis revenu : le « retour sur l'app ».
        await pg.evaluate(() => {
          const poser = (v) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => v === 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); };
          poser('hidden');
          const n0 = Date.now; const d = 3 * 60000; Date.now = () => n0() + d;
          setTimeout(() => poser('visible'), 200);
        });
        await pg.waitForTimeout(ATTENTE);
        const o = await ouvertes(pg);
        dit(vue, 'retour sur l’onglet VRM après 3 min ailleurs : aucune feuille ouverte seule', o.length === 0, o.join(' · '));
        if (o.length) await pg.screenshot({ path: path.join(SORTIE, `C-${vue}.png`) }).catch(() => {});
      } finally { await ctx.close().catch(() => {}); }
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  process.exitCode = fin(SORTIE) ? 1 : 0;
}
main().catch((e) => { console.error('sans-feuille-seule : ' + (e && e.stack || e)); process.exitCode = 2; });
