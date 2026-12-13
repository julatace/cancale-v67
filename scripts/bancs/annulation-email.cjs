// ════════════════════════════════════════════════════════════════════════════
//  BANC « L'ACHETEUR A ANNULÉ », LU DANS L'E-MAIL (13 déc., annulation-email)
//  Récit : docs/passation/2026-12-13-annulation-email.md ; règle : api/_lib/annulation-email-regle.js ;
//  audit : scripts/audit-annulation-email.cjs. Données INVENTÉES (le dépôt est public) : le jeu du banc
//  `nouveau-vendeur` (la vente 62000 du compte 111, « Bordereau envoyé au vendeur », liste relue il y a 14 min,
//  son bordereau reçu par e-mail) + la ligne `vente_annulee_email_62000` que le serveur range, servie par SON harnais
//  (`meta->>` comme PostgREST). Il MESURE (data-*, jamais un libellé) :
//   A1 e-mail d'annulation PLUS RÉCENT que la liste ⇒ la case « Annulées » compte 1, aucun bordereau à imprimer ;
//   A2 témoin : sans la ligne, Annulées 0 et « Imprimer 1 bordereau » ;
//   A3 e-mail PLUS VIEUX que la liste relue (qui la dit active) ⇒ la liste gagne : Annulées 0, 1 bordereau.
//  Réglages : `BANC_PORT` (9787 par défaut), `BANC_DIST` (un autre dist/), `LARGEURS=390`, `THEMES=sombre`, `SHOTS=<dossier>` (captures à REGARDER).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_PORT = process.env.BANC_PORT || '9787';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const NV = require('./nouveau-vendeur.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390').map(Number);
const THEMES = liste('THEMES', 'sombre');
const SHOTS = process.env.SHOTS || '';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ko = 0;
const dit = (bon, cle, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${cle} ${quoi}${!bon && det ? ' — ' + String(det).slice(0, 500) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: false }).catch(() => {}); };

const now = Date.now(), iso = (j) => new Date(now - j * 86400000).toISOString();
const TX = '62000';
const jeu = (variante) => {
  const l = JSON.parse(JSON.stringify(NV.JEU_LIGNES));
  if (variante === 'annulee') l.push({ id: 'vente_annulee_email_' + TX, data: { type: 'vente-annulee-email', tx: TX, uid: '111', conv: '84999', article: 'libellé', emailAt: iso(0.001), receivedAt: iso(0.001) } });
  if (variante === 'vieille') l.push({ id: 'vente_annulee_email_' + TX, data: { type: 'vente-annulee-email', tx: TX, uid: '111', conv: '84999', article: 'libellé', emailAt: iso(0.05), receivedAt: iso(0.05) } });
  return l;
};
async function ouvrir(nav, { W, theme, variante }) {
  const base = { lignes: jeu(variante), comptes: NV.JEU_COMPTES, ecritures: 0 };
  const o = await NV.ouvrir(nav, { W, sombre: theme === 'sombre', base, tab: 'journee' });
  await o.pg.goto(`http://localhost:${NV.PORT}/?tab=cat_ventes`, { waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('[data-vq-case="annulees"]', { timeout: 20000 }).catch(() => {});
  await attendre(1500);
  const r = await o.pg.evaluate(() => {
    const n = (c) => { const e = document.querySelector('[data-vq-case="' + c + '"]'); return e ? e.getAttribute('data-colis-onglet-n') : null; };
    const p = document.querySelector('[data-vn-plein]');
    return { annulees: n('annulees'), enCours: n('encours') ?? n('en_cours'), imprimer: p ? p.getAttribute('data-vn-plein') : '0', cases: [...document.querySelectorAll('[data-vq-case]')].map((e) => e.getAttribute('data-vq-case') + '=' + e.getAttribute('data-colis-onglet-n')).join(' '), debord: document.documentElement.scrollWidth > window.innerWidth + 1 };
  });
  await attendre(300);
  return { ...o, r };
}
(async () => {
  await new Promise((ok) => NV.srv.listen(NV.PORT, ok));
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  for (const W of LARGEURS) for (const theme of THEMES) {
    const T = `[${W}px ${theme}]`;
    const a = await ouvrir(nav, { W, theme, variante: 'annulee' });
    dit(a.r.annulees === '1' && a.r.imprimer === '0' && !a.r.debord, 'A1', `${T} annulée par l’e-mail (plus récent que la liste) : comptée dans Annulées, aucun bordereau à imprimer`, JSON.stringify(a.r));
    dit(!a.journal.erreurs.length, 'A0', `${T} aucune erreur JS`, a.journal.erreurs.join(' ¦ '));
    await capture(a.pg, `annulation-email-${W}-${theme}`);
    await a.ctx.close().catch(() => {});
    const t = await ouvrir(nav, { W, theme, variante: 'temoin' });
    dit(t.r.annulees === '0' && t.r.imprimer === '1', 'A2', `${T} témoin sans e-mail : la même vente est à envoyer (son bordereau à imprimer), aucune annulée`, JSON.stringify(t.r));
    await capture(t.pg, `annulation-email-temoin-${W}-${theme}`);
    await t.ctx.close().catch(() => {});
    const v = await ouvrir(nav, { W, theme, variante: 'vieille' });
    dit(v.r.annulees === '0' && v.r.imprimer === '1', 'A3', `${T} e-mail plus vieux que la liste relue : la liste gagne (à envoyer)`, JSON.stringify(v.r));
    await v.ctx.close().catch(() => {});
  }
  await nav.close();
  NV.srv.close();
  console.log(`\n${ko ? 'KO' : 'OK'} banc annulation-email : ${ko} défaut(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('KO banc annulation-email a levé : ' + String((e && e.stack) || e).slice(0, 400)); process.exit(1); });
