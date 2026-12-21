// ═════════════════════════════════════════════════════════════════════════════
//  ABONNEMENT FINI ⇒ L'EXTENSION N'AGIT PLUS (12 déc. 2026, lot abonnement)
//  Exécute le VRAI vinted-sync-extension/background.js (scripts/_fond-vm.cjs) ; la base répond à `rpc/vrm_acces`
//  comme la vraie (migration 027 : `{ obligatoire, proprietaire, acces, lecture }`).
//  La règle (CLAUDE.md §3 « Sans abonnement » : aucune action, aucune écriture ; src/abonnement/apercu.js : tout clic est
//  arrêté) — dans l'extension :
//    A1 abonnement fini : un geste AUTOMATIQUE (offre, favori, baisse, republication programmée) est refusé, raison dite ;
//    A2 abonnement fini : un geste de SON clic (republier une annonce, une réponse, un favori Vestiaire `manuel`) aussi ;
//    A3 abonnement fini : une LECTURE passe (ses données ; la base les lui laisse lire) ;
//    A4 abonnement en cours, ou propriétaire de l'installation : rien n'est refusé pour l'abonnement ;
//    A5 « pas su » (base muette, autre forme, pas de session VRM) : rien n'est refusé — sauf une réponse « fini » de la
//       base de moins d'une heure, qui tient ;
//    A6 une lecture de la base par 10 min au plus (pas une par geste), et jamais la réponse d'un AUTRE compte VRM.
//  `--src <background.js>` : une autre copie. `--prouve` : origin/main et 4 mutations doivent être ROUGES.
//  Aucune donnée réelle : tout est inventé.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

if (process.argv.includes('--prouve')) {
  const ici = path.join(__dirname, '..');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-abo-ext-'));
  const vrai = fs.readFileSync(cheminSource([]), 'utf8');
  const lancer = (f) => cp.spawnSync(process.execPath, [__filename, '--src', f], { encoding: 'utf8' });
  const ecrire = (nom, txt) => { const f = path.join(tmp, nom + '.js'); fs.writeFileSync(f, txt); return f; };
  const muter = (nom, de, vers) => { const t = vrai.replace(de, vers); if (t === vrai) { console.log(`❌ la mutation « ${nom} » ne trouve pas son texte`); process.exit(1); } return ecrire(nom, t); };
  const cas = [
    ['origin/main', ecrire('main', cp.execSync(`git -C "${ici}" show origin/main:vinted-sync-extension/background.js`, { encoding: 'utf8', maxBuffer: 64 << 20 }))],
    ['« pas su » coupe', muter('passu', 'const repli = () => !!(connu && connu.v === true && Date.now() - Number(connu.at || 0) < ABO_COUPE_GARDE_MS);', 'const repli = () => true;')],
    ['clic épargné (gardeStricte sans porte)', muter('clic', "if (!opts.lecture && await abonnementCoupeExt()) return { ok: false, code: 'abonnement', error: PHRASE_ABO_COUPE };", '')],
    ['lecture coupée aussi', muter('lecture', "if (!opts.lecture && await abonnementCoupeExt())", 'if (await abonnementCoupeExt())')],
    ['sans cache (une lecture par geste)', muter('cache', 'if (connu && Date.now() - Number(connu.at || 0) < (connu.v ? ABO_COUPE_TTL_OUI_MS : ABO_COUPE_TTL_NON_MS)) return connu.v;', '')],
  ];
  let bon = true;
  for (const [nom, f] of cas) {
    const r = lancer(f); const n = (r.stdout.match(/❌/g) || []).length;
    const ok = r.status !== 0; if (!ok) bon = false;
    console.log(`${ok ? '✅' : '❌'} sur ${nom} : ROUGE (${n} en échec)`);
  }
  const r = lancer(cheminSource([]));
  console.log(`${r.status === 0 ? '✅' : '❌'} sur ce code : VERT`);
  process.exit(bon && r.status === 0 ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d ? ' — ' + d : ''}`); };
const ACC = { vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', access_token: 'jeton' };

// Un fond neuf ; `base(n)` = la réponse de `rpc/vrm_acces` au n-ième appel ({status, body}).
function fond(base, store = {}) {
  const f = faireFond({ src: cheminSource(), store });
  const fetch0 = f.ctx.fetch;
  f.rpc = 0;
  f.ctx.fetch = async (url, opts = {}) => {
    if (/\/rest\/v1\/rpc\/vrm_acces(\?|$)/.test(String(url))) {
      f.rpc++;
      const r = base(f.rpc, opts);
      if (r === 'jette') throw new Error('réseau');
      const corps = typeof r.body === 'string' ? r.body : JSON.stringify(r.body);
      return { ok: r.status >= 200 && r.status < 300, status: r.status, headers: { get: () => 'application/json' }, json: async () => JSON.parse(corps), text: async () => corps };
    }
    return fetch0(url, opts);
  };
  return f;
}
const FINI = () => ({ status: 200, body: { obligatoire: true, proprietaire: false, acces: false, lecture: true } });
const ACTIF = () => ({ status: 200, body: { obligatoire: true, proprietaire: false, acces: true, lecture: true } });
const PROPRIO = () => ({ status: 200, body: { obligatoire: true, proprietaire: true, acces: false, lecture: true } });
const MUET = () => ({ status: 522, body: '<html>522</html>' });
const FORME = () => ({ status: 200, body: { autre: 'forme' } });
const coupe = (r) => !!(r && r.ok === false && (r.code === 'abonnement' || r.quoi === 'abonnement'));
const raisonDite = (r) => coupe(r) && /abonnement/i.test(String(r.error || '')) && /Rien n’est parti/.test(String(r.error || ''));
const appelle = async (f, nom, ...a) => { try { return await f.ctx[nom](...a); } catch (e) { return { exception: String(e && e.message || e) }; } };

// Les gestes jugés : [nom, sorte (auto | clic | lecture), appel]
const GESTES = [
  ['offre acceptée par le moteur (garde, rythme)', 'auto', (f) => appelle(f, 'garde', '111', ACC, { compter: false, sorte: 'offre', rythme: true })],
  ['message aux favoris en série (garde)', 'auto', (f) => appelle(f, 'garde', '111', ACC, { compter: false, sorte: 'favori', rythme: true })],
  ['baisse par règle (gardeStricte, programme)', 'auto', (f) => appelle(f, 'gardeStricte', '111', ACC, { reserve: 5, sorte: 'baisse_prix', rythme: true, secu: { sorte: 'baisse', mode: 'auto' } })],
  ['baisse Leboncoin (porteDiscretion)', 'auto', (f) => appelle(f, 'porteDiscretion', 'lbc:42', 'baisse_prix', { sansPrendre: true })],
  ['favori Vestiaire en série (porteDiscretion)', 'auto', (f) => appelle(f, 'porteDiscretion', 'vc:42', 'favori')],
  ['republier UNE annonce de son clic (gardeStricte, clic)', 'clic', (f) => appelle(f, 'gardeStricte', '111', ACC, { reserve: 5, actions: 1, sorte: 'republier', secu: { sorte: 'republication', mode: 'clic' } })],
  ['répondre à un message de son clic (gardeStricte, sans sorte)', 'clic', (f) => appelle(f, 'gardeStricte', '111', ACC, { reserve: 5, secu: { sorte: 'reponse', mode: 'clic' } })],
  ['favori Vestiaire de son toucher (porteDiscretion, manuel)', 'clic', (f) => appelle(f, 'porteDiscretion', 'vc:42', 'favori', { manuel: true })],
  ['lecture de ses ventes (gardeStricte, lecture)', 'lecture', (f) => appelle(f, 'gardeStricte', '111', ACC, { lecture: true })],
];

(async () => {
  console.log('── A1-A3 · abonnement fini');
  for (const [nom, sorte, g] of GESTES) {
    const f = fond(FINI); const r = await g(f);
    if (sorte === 'lecture') dit(!coupe(r) && f.rpc === 0, `A3 fini · ${nom} : PASSE (une lecture ne demande pas l’abonnement)`, JSON.stringify(r) + ` · rpc=${f.rpc}`);
    else dit(raisonDite(r), `${sorte === 'auto' ? 'A1' : 'A2'} fini · ${nom} : REFUSÉ, la raison dite`, JSON.stringify(r));
    if (sorte !== 'lecture') dit(!f.j.vinted.some((x) => x.methode !== 'GET'), `   … et rien n’est parti chez Vinted`, JSON.stringify(f.j.vinted));
  }
  console.log('\n── A4 · abonnement en cours, propriétaire');
  for (const [etat, base] of [['en cours', ACTIF], ['propriétaire', PROPRIO]]) {
    for (const [nom, , g] of GESTES) { const f = fond(base); const r = await g(f); dit(!coupe(r), `A4 ${etat} · ${nom} : pas refusé pour l’abonnement`, JSON.stringify(r)); }
  }
  console.log('\n── A5 · « pas su » ne coupe jamais');
  for (const [etat, base] of [['base muette (522)', MUET], ['réseau coupé', () => 'jette'], ['autre forme', FORME]]) {
    const f = fond(base); const r = await GESTES[0][2](f); dit(!coupe(r) && f.rpc >= 1, `A5 ${etat} : l’offre n’est PAS refusée pour l’abonnement`, JSON.stringify(r) + ` · rpc=${f.rpc}`);
  }
  {
    const f = fond(FINI, { __sansSession: true }); const r = await GESTES[0][2](f);
    dit(!coupe(r) && f.rpc === 0, 'A5 sans session VRM : pas refusé pour l’abonnement, aucune lecture de la base', JSON.stringify(r) + ` · rpc=${f.rpc}`);
  }
  {
    // « fini » lu il y a 20 min (au-delà des 15 min), base muette ⇒ la réponse de moins d'une heure tient.
    const f = fond(MUET, { vrmAboCoupe: { owner: 'owner-banc', v: true, at: Date.now() - 20 * 60000 } }); const r = await GESTES[0][2](f);
    dit(coupe(r) && f.rpc === 1, 'A5 « fini » lu il y a 20 min, base muette : la dernière réponse (moins d’une heure) tient', JSON.stringify(r) + ` · rpc=${f.rpc}`);
    const g = fond(MUET, { vrmAboCoupe: { owner: 'owner-banc', v: true, at: Date.now() - 2 * 3600e3 } }); const r2 = await GESTES[0][2](g);
    dit(!coupe(r2), 'A5 « fini » lu il y a 2 h, base muette : pas su ⇒ pas refusé', JSON.stringify(r2));
  }
  console.log('\n── A6 · une lecture par 10 min, par compte VRM');
  {
    const f = fond(ACTIF); for (let i = 0; i < 6; i++) await GESTES[i % 3][2](f);
    dit(f.rpc === 1, 'A6 six gestes de suite : UNE lecture de `vrm_acces`', `rpc=${f.rpc}`);
    const g = fond(FINI); for (let i = 0; i < 4; i++) await GESTES[0][2](g);
    dit(g.rpc === 1, 'A6 fini, quatre gestes : UNE lecture', `rpc=${g.rpc}`);
    const h = fond(ACTIF, { vrmAboCoupe: { owner: 'un-autre-compte', v: true, at: Date.now() } }); const r = await GESTES[0][2](h);
    dit(!coupe(r) && h.rpc === 1, 'A6 la réponse rangée d’un AUTRE compte VRM n’est pas reprise : relue, en cours ⇒ pas refusé', JSON.stringify(r) + ` · rpc=${h.rpc}`);
    const k = fond(FINI, { vrmAboCoupe: { owner: 'owner-banc', v: false, at: Date.now() - 11 * 60000 } }); const r3 = await GESTES[0][2](k);
    dit(coupe(r3) && k.rpc === 1, 'A6 « en cours » lu il y a 11 min : relu, fini ⇒ refusé', JSON.stringify(r3) + ` · rpc=${k.rpc}`);
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
