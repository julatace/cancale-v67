require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « REGARD DE REVENDEUR — LES CAS LIMITES » (22 déc., Julien : « pense à tous les cas possibles, toutes
//  les utilisations possibles »). Récit : docs/passation/2026-12-22-regard-revendeur.md.
//  Base INVENTÉE (design-passe), garde réseau, vrai `dist/`. Chaque cas ouvre un écran (Aujourd'hui par défaut)
//  et exige la RÈGLE, jamais un libellé :
//   C1 aucune erreur JS ; C2 pas d'écran blanc (≥ 12 mots lisibles, `.vrm-main` ou l'écran de connexion) ;
//   C3 ni « NaN », ni « undefined », ni « null », ni « [object » à l'écran ;
//   C4 base en panne / hors ligne : aucun « 0,00 € » ni « 0 € » inventé ;
//   C5 rien ne déborde à droite (aucune barre de défilement horizontale de la page).
//  `CAS=id,id` · `SHOTS=` (une capture par cas, à REGARDER) · `BANC_DIST`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const D2 = require('./design-passe-2.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-regard-cas');
fs.mkdirSync(SHOTS, { recursive: true });
const VOULUS = String(process.env.CAS || '').split(',').map((x) => x.trim()).filter(Boolean);

const sansExt = (b) => { b.rows = b.rows.filter((r) => !/^ext_appareil_/.test(r.id)); return b; };
const vieilleExt = (b) => { for (const r of b.rows) if (/^ext_appareil_/.test(r.id)) { r.data.ver = '5.300.0'; r.data.code = '5.300.0'; } return b; };
const plan = (abonnement) => (b) => { b.abonnement = abonnement; return b; };
const sombre = true;
const CAS = [
  { id: 'aucun-compte', nom: 'Aucun compte relié', b: () => D2.baseNeuve(false) },
  { id: 'sans-extension', nom: 'Extension pas installée', b: () => sansExt(P.base({ comptes: 1 })) },
  { id: 'vieille-extension', nom: 'Extension ancienne', b: () => vieilleExt(P.base({ comptes: 1 })) },
  { id: 'hors-ligne', nom: 'Hors ligne (après ouverture)', b: () => P.base({ comptes: 1 }), horsLigne: true, sansZero: true },
  { id: 'base-panne', nom: 'Base injoignable', b: () => { const b = P.base({ comptes: 1 }); b.refuser = /app_data|vinted_accounts/; return b; }, sansZero: true },
  { id: 'abonnement-fini', nom: 'Abonnement résilié', b: () => plan({ ok: true, acces: false, statut: 'canceled', plan: 'pro', configure: true, prixConforme: true, mentionsCompletes: true })(P.base({ comptes: 1 })) },
  { id: 'gratuit', nom: 'Offre Gratuit', b: () => plan({ ok: true, acces: true, statut: null, plan: 'gratuit', configure: true })(P.base({ comptes: 1 })) },
  { id: 'zero-article', nom: '0 article', b: () => { const b = P.base({ comptes: 1 }); for (const r of b.rows) if (/_listings$/.test(r.id) && r.data.payload) r.data.payload.items = []; return b; }, url: '/?tab=annonces' },
  { id: 'cinq-mille', nom: '5 000 articles', b: () => P.base({ comptes: 3, annonces: 5000 }), url: '/?tab=annonces' },
  { id: 'anglais', nom: 'Langue anglaise', b: () => P.base({ comptes: 2 }), ls: { vrm_langue: 'en' } },
  { id: 'sombre', nom: 'Mode sombre', b: () => P.base({ comptes: 2 }), sombre },
  { id: 'texte-agrandi', nom: 'Texte agrandi (130 %)', b: () => P.base({ comptes: 2 }), agrandi: true },
  { id: 'ipad', nom: 'iPad (820 × 1180)', b: () => P.base({ comptes: 2 }), contexte: { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true } },
  { id: 'grand-ecran', nom: 'Grand écran (2560)', b: () => P.base({ comptes: 2 }), W: 1512, contexte: { viewport: { width: 2560, height: 1440 } } },
  { id: 'ordi-1512', nom: 'Ordinateur 1512', b: () => P.base({ comptes: 2 }), W: 1512 },
  { id: 'ventes-1512', nom: 'Ventes 1512', b: () => D2.sites(P.base({ comptes: 3 })), W: 1512, url: '/?tab=ventes' },
  { id: 'reglages', nom: 'Réglages', b: () => D2.sites(P.base({ comptes: 3 })), url: '/?tab=settings' },
];

(async () => {
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  let rouges = 0;
  const table = [];
  for (const c of CAS) {
    if (VOULUS.length && !VOULUS.includes(c.id)) continue;
    let o;
    try {
      o = await P.ouvrir(nav, { W: c.W || 390, sombre: !!c.sombre, b: c.b(), url: c.url || '/?tab=journee', api: D2.api, ls: c.ls || null, contexte: c.contexte || null });
      await P.pret(o.pg);
      // Texte agrandi : l'app écrit ses tailles en px — Safari « Aa 130 % » agrandit la PAGE entière ; on fait pareil.
      if (c.agrandi) { await o.pg.evaluate(() => { document.body.style.zoom = '1.3'; }); await o.pg.waitForTimeout(800); }
      if (c.horsLigne) { await o.ctx.setOffline(true); await o.pg.evaluate(() => window.dispatchEvent(new Event('offline'))); await o.pg.waitForTimeout(2500); }
      await o.pg.waitForTimeout(1500);
      const r = await o.pg.evaluate(() => {
        const t = (document.body.innerText || '');
        const mots = t.split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length;
        return { mots, bizarre: (t.match(/\bNaN\b|\bundefined\b|\bnull\b|\[object/g) || []).slice(0, 3), zeros: (t.match(/(^|\s)0(,00)?\s?€/g) || []).length, deborde: document.documentElement.scrollWidth > innerWidth + 1, debut: t.replace(/\s+/g, ' ').slice(0, 160) };
      });
      const defauts = [];
      if (o.erreurs.length) defauts.push('C1 erreur : ' + o.erreurs[0]);
      if (r.mots < 12) defauts.push('C2 écran presque vide (' + r.mots + ' mots)');
      if (r.bizarre.length) defauts.push('C3 ' + r.bizarre.join(', '));
      if (c.sansZero && r.zeros) defauts.push(`C4 ${r.zeros} montant(s) à 0 €`);
      if (r.deborde) defauts.push('C5 la page déborde à droite');
      await o.pg.screenshot({ path: path.join(SHOTS, `cas-${c.id}.png`) });
      if (defauts.length) rouges++;
      table.push({ id: c.id, nom: c.nom, defauts, debut: r.debut });
      console.log(`${defauts.length ? '✗' : '✓'} ${c.id.padEnd(18)} ${defauts.join(' · ') || 'juste'}   « ${r.debut.slice(0, 90)} »`);
    } catch (e) {
      rouges++; console.log(`✗ ${c.id.padEnd(18)} erreur du banc : ${String(e.message || e).slice(0, 160)}`);
    } finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  fs.writeFileSync(path.join(SHOTS, 'cas.json'), JSON.stringify(table, null, 1));
  await nav.close(); P.srv.close();
  console.log(rouges ? `\n✗ ROUGE — ${rouges} cas` : '\n✓ VERT — chaque cas reste juste');
  console.log('captures :', SHOTS);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
