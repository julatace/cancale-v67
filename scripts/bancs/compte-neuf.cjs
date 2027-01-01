// ── scripts/bancs/compte-neuf.cjs — LE PARCOURS D'UN NOUVEL UTILISATEUR (24 déc., nouvel-utilisateur) ─────────────────────────
// Un compte NEUF : des comptes Vinted connus (leur profil vu une fois), AUCUN dressing, aucune vente, aucun achat rangé, aucun autre
// site. La règle (CLAUDE.md §5) : « rien lu » ne vaut ni « rien » ni « raté » — un compte neuf ne voit jamais un « 0 » qui veut dire
// « pas su », ni une heure de mise à jour qui n'a pas eu lieu, ni un ✓ sans preuve, ni la même phrase deux fois.
//   N1 Aujourd'hui : l'état « Rien n'est encore lu », LE plein = le premier geste (Brancher l'extension), aucun « Mis à jour »,
//      aucun « Imprimer les bordereaux », ni porte-monnaie ni « Dernières ventes » vides, aucun graphique.
//   (24 déc., nouveau-client D1/D2) Trois SCÉNARIOS de compte neuf (SCENARIOS=…) : `vinted` (des comptes Vinted vus, rien lu —
//      geste « Brancher »/« Ouvrir Vinted »), `ebay` (UN compte eBay relié, AUCUNE commande lue, aucun Vinted — l'état « rien lu »
//      PROPRE à eBay, geste « Ouvrir eBay », JAMAIS « Brancher l'extension », et surtout aucun « 0,00 € · 0 vente · CA » pris pour
//      du réel), `vinted-ebay` (Vinted + eBay, l'offre 24,99 € — l'écran d'accueil « compte neuf », pas un Aujourd'hui rempli de
//      faux). Avant la correction (src/rienLu.js), un compte relié sur eBay comptait comme une lecture : D1/D2 étaient rouges.
//   N2 Annonces : UN SEUL « Pas encore lu » + SON geste ; jamais « VRM n'a pas pu lire » ; aucun « 0 », aucune heure, aucune puce « V — ».
//   N3 Argent : « Rien n'est encore lu » + le geste ; jamais « Ouvre Ventes une fois » ; « Ventes en cours de lecture » ne le redit pas.
//   N4 Premiers pas : « Un onglet vinted.fr par compte » n'est pas « fait » (le profil seul ne prouve pas une lecture).
//   N5 Paramètres : la ligne du compte n'est pas coupée (l'adresse passe à la ligne).
//   N6 (1512) « Créer une nouvelle annonce » en tête de colonne : entier, dans la colonne.
//   N7 Avec données (la base de démonstration) : aucun de ces états vides ne s'affiche (rien ne régresse).
// Vues : 390 sombre/clair, Samsung 360 × 780, 1512 sombre/clair (VUES=… pour en choisir). Captures : SHOTS=<dossier>.
// Lancer : BANC_DIST=<dist> BANC_PORT=<port> node scripts/bancs/compte-neuf.cjs
'use strict';
const path = require('path'), fs = require('fs');
const B = __dirname, REPO = path.join(B, '..', '..');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(path.join(REPO, 'scripts', '_horloge-notif.cjs'));
require(path.join(B, '_porte-banc.cjs'));
require('./_garde-reseau.cjs');   // (24 déc., audit-garde-bancs G1) la garde réseau chargée par le banc lui-même
const P = require(path.join(B, 'design-passe.cjs'));
const J = require(path.join(B, '_comme-julien.cjs'));
const MS = require(path.join(B, '_base-messages-stock.cjs'));
const pw = require(path.join(REPO, 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const VUES = String(process.env.VUES || '390s,390c,s24,1512s,1512c').split(',').filter(Boolean);
const UA_SAMSUNG = 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36';
const ECRANS = [['journee', '/?tab=journee'], ['annonces', '/?tab=annonces'], ['argent', '/?tab=compta'], ['premiers', '/?tab=premierspas'], ['param', '/?tab=settings']].filter(([n]) => !process.env.ECRANS || process.env.ECRANS.split(',').includes(n));

// (24 déc., nouveau-client D1/D2) Les scénarios de compte neuf (par défaut les trois). Un compte neuf avec données (`!vide`) reste
// le scénario Vinted, comme avant (N7).
const SCENARIOS = String(process.env.SCENARIOS || 'vinted,ebay,vinted-ebay').split(',').map((x) => x.trim()).filter(Boolean);
const COMPTE_EBAY = { id: 'ebay_comptes', data: { comptes: [{ principal: true, pseudo: 'vendeur_essai', type: 'particulier', site: 'FR' }] } };
// Le compte NEUF : seules les lignes de profil (comptes vus une fois), de l'appareil et de facturation restent.
//   · `vinted`      : des comptes Vinted vus (profil), rien lu — l'extension lit, le geste est Vinted ;
//   · `ebay`        : UN compte eBay relié, AUCUNE commande lue (pas de ligne `ebay_orders`), aucun Vinted, aucune extension ;
//   · `vinted-ebay` : Vinted (profils vus) + eBay relié, rien lu — l'offre 24,99 €.
function base(scenario, vide) {
  const b = J.base();
  if (scenario === 'ebay') { b.accounts = []; b.rows = [{ ...COMPTE_EBAY }]; b.main[0].data.vrm_plateformes_affichees = { sites: ['ebay'], at: new Date().toISOString() }; return b; }
  if (vide) b.rows = b.rows.filter((r) => /_profile$|^ext_appareil_|_billing$/.test(r.id));
  if (scenario === 'vinted-ebay') b.rows.push({ ...COMPTE_EBAY });
  return b;
}

const juger = {
  journee: (m, vide, scenario) => vide ? [
    ['N1 état « Rien n’est encore lu »', m.rienLu === 1],
    // (24 déc., D1/D2) Le geste SUIT le site : eBay seul ⇒ « Ouvrir eBay » (jamais « Brancher l’extension », faux pour eBay) ;
    // Vinted (ou Vinted + eBay) ⇒ « Brancher »/« Ouvrir Vinted ».
    ['N1 le plein = le geste du bon site', (scenario === 'ebay' ? /^ebay$/ : /^(brancher|ouvrir)$/).test(m.rienLuGeste || '')],
    ['N1 aucun « Mis à jour »', !/Mis à jour/.test(m.texte)],
    ['N1 aucun « Imprimer les bordereaux »', !m.imprimer],
    ['N1 ni porte-monnaie ni « Dernières ventes » vides', !m.pm && !/Dernières ventes/.test(m.texte)],
    ['N1 aucun graphique de 7 barres vides', !/barres sans donnée/.test(m.texte)],
    // (24 déc., D1) Un compte neuf ne montre JAMAIS « 0,00 € · 0 vente · CA 0,00 € » pris pour du réel (§5 : « rien lu » ≠ 0).
    ['N1 aucun « 0 vente » ni « 0,00 € · … · CA » faux', !/0\s*vente/i.test(m.texte) && !/CA\s*0,00/i.test(m.texte)],
  ] : [['N7 Aujourd’hui avec données : pas d’état vide', m.rienLu === 0]],
  annonces: (m, vide) => vide ? [
    // (1er janv.) La phrase est devenue « Tes annonces ne sont pas encore lues » : la règle (dit UNE fois) se juge sur les deux tournures.
    ['N2 « pas encore lu » une seule fois', (m.texte.match(/pas encore lue?s?\b/gi) || []).length === 1],
    ['N2 son geste', /^(brancher|ouvrir)$/.test(m.jamaisGeste || '')],
    ['N2 jamais « VRM n’a pas pu lire »', !/pas pu lire/.test(m.texte)],
    ['N2 aucun « 0 » (compteurs, « 0 annonce »)', !/\b0 annonce|En ligne 0|Brouillons 0|Toutes 0/.test(m.texte) && !m.segZero],
    ['N2 aucune heure de lecture', !/À l’instant|Mis à jour/.test(m.texte)],
    ['N2 aucune puce « V — »', !m.puceTiret],
    ['N2 un seul plein, et c’est le geste de lecture', m.pleins.length === 1 && m.pleins[0] === 'jamais'],
  ] : [['N7 Annonces avec données : pas d’état vide', m.jamais === 0]],
  argent: (m, vide) => vide ? [
    ['N3 « Rien n’est encore lu » + le geste', m.rienLuArgent === 1],
    ['N3 jamais « Ouvre Ventes une fois »', !/Ouvre Ventes une fois/.test(m.texte)],
    ['N3 « Ventes en cours de lecture » ne le redit pas', !/Ventes en cours de lecture/.test(m.texte)],
  ] : [['N7 Argent avec données : pas d’état vide', m.rienLuArgent === 0]],
  premiers: (m, vide) => vide ? [['N4 l’onglet vinted.fr n’est pas « fait » sans lecture', m.ppVinted !== 'fait']] : [],
  param: (m) => [['N5 la ligne du compte n’est pas coupée', m.moiCoupe === 0]],
};

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  const lignes = []; let ko = 0;
  try {
    for (const vide of [true, false]) for (const scenario of SCENARIOS) for (const vue of VUES) {
      if (!vide && scenario !== 'vinted') continue;   // avec données : seul le scénario Vinted (N7)
      if (!vide && !/^(390s|1512c)$/.test(vue)) continue;   // avec données : deux vues suffisent (N7)
      const s24 = vue === 's24'; const W = s24 ? 360 : Number(vue.replace(/[sc]$/, '')); const sombre = s24 || /s$/.test(vue);
      const contexte = s24 ? { viewport: { width: 360, height: 780 }, deviceScaleFactor: 3, userAgent: UA_SAMSUNG, isMobile: true, hasTouch: true } : W < 600 ? J.contexte(390, pw) : null;
      for (const [nom, url] of ECRANS) {
        if (!vide && (nom === 'premiers' || nom === 'param')) continue;
        // (24 déc., D1/D2) eBay seul et Vinted + eBay : l'audit porte sur Aujourd'hui (l'état « rien lu » du bon site) ; le scénario
        // Vinted garde tous les écrans (N2-N6).
        if (vide && scenario !== 'vinted' && nom !== 'journee') continue;
        for (let essai = 1; essai <= 2; essai++) {
        let o = null;
        try {
        o = await P.ouvrir(nav, { W: s24 ? 390 : W, sombre, dsf: s24 ? 3 : 2, b: base(scenario, vide), url: '/manifest.webmanifest', api: MS.apiVolume, ls: J.ls({}), vignette: J.vignette, contexte });
        try {
          await o.pg.goto(`http://localhost:${P.PORT}${url}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
          await o.pg.waitForSelector('.vrm-main, main, #root > *', { timeout: 25000 }).catch(() => {});
          await o.pg.waitForTimeout(Number(process.env.ATTENTE || 6000));
          if (P.pret) await P.pret(o.pg);
          if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `${nom}-${vue}-${vide ? scenario : 'donnees'}.png`) }).catch(() => {});
          const m = await o.pg.evaluate(() => {
            const main = document.querySelector('.vrm-main') || document.body;
            const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden'; };
            const q = (s) => [...document.querySelectorAll(s)].filter(vis);
            const imprimer = q('[data-v2-geste-jour="imprimer"],[data-v2-geste-jour="rien"],[data-v2-geste-jour="passu"],[data-v2-geste-jour="lecture"]').length > 0;
            const rl = q('[data-v4-rien-lu]')[0];
            const vv = q('[data-v4-vide="rien-lu"]');
            const moi = q('.vrm-pm-moi-mail, .vrm-pm-moi-sous');
            const seg = q('[data-eg-segment-n="0"]');
            const puce = q('[data-fsc-haut] *').some((e) => !e.children.length && /^—$/.test(e.textContent.trim()));
            const pp = document.querySelector('[data-pp-etape="vinted"]');
            const creer = document.querySelector('[data-na-creer="colonne"]'); const col = creer && creer.closest('.n-laterale');
            let creerHors = 0;
            if (creer && col && vis(creer)) { const a = creer.getBoundingClientRect(), c = col.getBoundingClientRect(); creerHors = a.right > c.right + 0.5 || a.left < c.left - 0.5 ? 1 : 0; }
            return {
              texte: main.innerText.replace(/\s+/g, ' '),
              rienLu: rl ? 1 : 0, rienLuGeste: (q('[data-v4-vide="rien-lu"]')[0] || { getAttribute: () => '' }).getAttribute('data-v4-rien-lu-geste'),
              rienLuArgent: vv.length ? 1 : 0, imprimer, pm: q('[data-pm-case]').length > 0,
              jamais: q('[data-eg-jamais-lu]').length + (q('[data-eg-jamais-geste]').length ? 0 : 0), jamaisGeste: (q('[data-eg-jamais-geste]')[0] || { getAttribute: () => '' }).getAttribute('data-eg-jamais-geste'),
              pleins: q('[data-n-variante="plein"]').map((e) => (e.closest('[data-eg-jamais-geste]') || e.matches('[data-eg-jamais-geste]') || e.querySelector('[data-eg-jamais-geste]') ? 'jamais' : (e.textContent || '').trim().slice(0, 30))),
              segZero: seg.length > 0, puceTiret: puce, ppVinted: pp ? pp.getAttribute('data-pp-etat') : null,
              moiCoupe: moi.filter((e) => e.scrollWidth > e.clientWidth + 1).length, creerHors,
            };
          });
          if (nom === 'annonces' && vide && !m.jamais && m.texte.match(/Pas encore lu/)) m.jamais = 1;
          const verdicts = [...(juger[nom] ? juger[nom](m, vide, scenario) : [])];
          if (/^1512/.test(vue)) verdicts.push(['N6 « Créer une nouvelle annonce » dans la colonne', m.creerHors === 0]);
          for (const [lib, ok] of verdicts) { if (!ok) ko++; lignes.push(`${ok ? '✅' : '❌'} ${nom} · ${vue} · ${vide ? scenario : 'données'} · ${lib}`); }
          if (o.erreurs && o.erreurs.length) { ko++; lignes.push(`❌ ${nom} · ${vue} · ${vide ? scenario : 'données'} · erreurs : ${o.erreurs.slice(-2).join(' | ').slice(0, 200)}`); }
        } finally { await o.ctx.close().catch(() => {}); }
        break;
        } catch (e) {   // une page tuée (mémoire du conteneur) : rejouée une fois, puis dite — jamais tue
          if (o) await o.ctx.close().catch(() => {});
          if (essai === 2) { ko++; lignes.push(`❌ ${nom} · ${vue} · non jugé : ${String(e.message).slice(0, 120)}`); }
        }
        }
      }
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(lignes.join('\n'));
  console.log(ko ? `\n❌ compte neuf : ${ko} défaut(s)` : '\n✅ compte neuf : tout est juste');
  process.exit(ko ? 1 : 0);
})();
