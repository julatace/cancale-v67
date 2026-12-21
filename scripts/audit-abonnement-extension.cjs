// ═════════════════════════════════════════════════════════════════════════════
//  L'OFFRE DÉCIDE CE QUE L'EXTENSION FAIT (12 déc. 2026, lot abonnement ; refait le 20 déc., offres 10/15/20)
//  Exécute le VRAI vinted-sync-extension/background.js (scripts/_fond-vm.cjs). Depuis le 20 déc. (CLAUDE.md §3
//  « Offres ») le SERVEUR décide chaque geste (`/api/compte?mode=permis`, `permisGeste`) : offre, plateforme, quotas
//  du Gratuit ; une fin d'abonnement coupe le geste suivant. La base (`rpc/vrm_acces`) ne sert qu'en secours.
//    A1 refusé par le serveur : un geste AUTOMATIQUE (offre, favori, baisse, republication programmée) est refusé,
//       la raison dite, rien ne part chez Vinted ;
//    A2 refusé par le serveur : un geste de SON clic (republier une annonce, une réponse, un favori Vestiaire) aussi ;
//    A3 une LECTURE ne demande rien au serveur et passe ;
//    A4 abonné, ou propriétaire de l'installation : rien n'est refusé ;
//    A5 serveur muet : la dernière réponse de CETTE plateforme (un oui payant de moins de 15 min) vaut, un non récent
//       tient ; sinon la base dit « pas exigé » ou « propriétaire » ⇒ passe ; sinon rien ne part (un quota sans
//       compteur ne vaut rien) ; jamais la réponse d'un AUTRE compte VRM ; sans session VRM, rien ne part ;
//    A6 une VÉRIFICATION (`sansPrendre`) est gardée 60 s (une demande, pas une par regard) ; un geste qui part demande
//       à chaque fois, avec sa clé.
//  `--src <background.js>` : une autre copie. `--prouve` : origin/main et 7 mutations doivent être ROUGES.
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
    ['« pas su » passe', muter('passu', "    return { ok: false, raison: 'pas-su', error: (r && r.message) || PHRASES_PERMIS['pas-su'] };\n  }", "    return { ok: true, plan: null };\n  }")],
    ['clic épargné (gardeStricte sans permis)', muter('clic', "if (!opts.lecture && !opts.sorte) { const pm = await permisGeste('clic', 'vinted', {}); if (!pm.ok) return refusPermis(pm); }", '')],
    ['lecture demandée aussi', muter('lecture', "if (!opts.lecture && !opts.sorte) { const pm", "if (!opts.sorte) { const pm")],
    ['sans mémoire des vérifications', muter('cache', 'if (opts.verifier && vu && Date.now() - Number(vu.at || 0) < PERMIS_VERIF_TTL_MS) return vu.r;', '')],
    ['secours de toute plateforme', muter('pf', 'x.owner === owner && x.pf === pf && x.r', 'x.owner === owner && x.r')],
    ['secours sur le dernier oui (un non récent oublié)', muter('dernier', 'x.owner === owner && x.pf === pf && x.r)', 'x.owner === owner && x.pf === pf && x.r && x.r.ok)')],
    ['base muette ⇒ passe', muter('base', "if (base && (base.obligatoire === false || base.proprietaire === true))", "if (!base || base.obligatoire === false || base.proprietaire === true)")],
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

// Un fond neuf. `perm(n, corps)` = la réponse du serveur au n-ième permis ({status, body} | 'jette' | null = muet 502) ;
// `base(n)` = la réponse de `rpc/vrm_acces` (secours).
function fond(perm, base = BASE_EXIGEE, store = {}) {
  const f = faireFond({ src: cheminSource(), store, vrm: async (e) => {
    if (e.mode !== 'permis') return null;
    f.permis.push(e.corps || {});
    const r = perm(f.permis.length, e.corps || {});
    if (r === 'jette') return { reseau: true };
    return r || { status: 502, body: '<html>502</html>' };
  } });
  const fetch0 = f.ctx.fetch;
  f.permis = []; f.rpc = 0;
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
const NON = () => ({ status: 403, body: { ok: false, plan: 'gratuit', raison: 'plan', message: 'Ce geste fait partie des offres payantes : rien n’est parti. L’offre Extension (10 €) l’ouvre sans limite.' } });
const OUI = () => ({ status: 200, body: { ok: true, plan: 'pro', quota: null } });
const PROPRIO_OUI = () => ({ status: 200, body: { ok: true, plan: 'pro', quota: null } });
const MUET = () => null;
const BASE_EXIGEE = () => ({ status: 200, body: { obligatoire: true, proprietaire: false, acces: false, lecture: true } });
const BASE_LIBRE = () => ({ status: 200, body: { obligatoire: false, proprietaire: false, acces: false, lecture: true } });
const BASE_PROPRIO = () => ({ status: 200, body: { obligatoire: true, proprietaire: true, acces: false, lecture: true } });
const BASE_MUETTE = () => ({ status: 522, body: '<html>522</html>' });
const REFUS = /^(plan|quota|plateforme|pas-su)$/;
const coupe = (r) => !!(r && r.ok === false && r.quoi === 'offre' && REFUS.test(String(r.raison || '')));
const raisonDite = (r) => coupe(r) && /rien n’est parti/.test(String(r.error || ''));
const appelle = async (f, nom, ...a) => { try { return await f.ctx[nom](...a); } catch (e) { return { exception: String(e && e.message || e) }; } };
// (21 déc., offres finales) Une réponse est gardée PAR COMPTE VINTED (les places de l'offre) : `compte` = le compte du geste (111).
const memo = (entrees) => ({ vrmPermisGeste: Object.fromEntries(entrees.map((e, i) => [`${e.owner || 'owner-banc'}|${e.sorte || 'offre'}|${e.pf}#${i}`, { owner: e.owner || 'owner-banc', pf: e.pf, compte: e.compte !== undefined ? e.compte : (e.pf === 'vinted' ? '111' : ''), at: Date.now() - e.il, r: e.r }])) });
const PAYE = { ok: true, plan: 'solo', quota: null };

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
  console.log('── A1-A3 · refusé par le serveur');
  for (const [nom, sorte, g] of GESTES) {
    const f = fond(NON); const r = await g(f);
    if (sorte === 'lecture') dit(!coupe(r) && f.permis.length === 0, `A3 · ${nom} : PASSE, sans rien demander au serveur`, JSON.stringify(r) + ` · permis=${f.permis.length}`);
    else dit(raisonDite(r) && f.permis.length >= 1, `${sorte === 'auto' ? 'A1' : 'A2'} refusé · ${nom} : REFUSÉ, la raison dite`, JSON.stringify(r));
    if (sorte !== 'lecture') dit(!f.j.vinted.some((x) => x.methode !== 'GET'), `   … et rien n’est parti chez Vinted`, JSON.stringify(f.j.vinted));
  }
  {
    const f = fond(NON); await GESTES[3][2](f);
    dit(f.permis[0] && f.permis[0].site === 'leboncoin' && f.permis[0].sorte === 'baisse_prix', 'A1 la demande nomme le site (Leboncoin) et la sorte du geste', JSON.stringify(f.permis[0]));
  }
  console.log('\n── A4 · abonné, propriétaire');
  for (const [etat, perm] of [['abonné', OUI], ['propriétaire', PROPRIO_OUI]]) {
    for (const [nom, , g] of GESTES) { const f = fond(perm); const r = await g(f); dit(!coupe(r), `A4 ${etat} · ${nom} : pas refusé par l’offre`, JSON.stringify(r)); }
  }
  console.log('\n── A5 · serveur muet');
  const G = GESTES[0][2];
  for (const [etat, perm] of [['serveur muet (502)', MUET], ['réseau coupé', () => 'jette'], ['autre forme', () => ({ status: 200, body: { autre: 'forme' } })]]) {
    const f = fond(perm); const r = await G(f);
    dit(raisonDite(r) && r.raison === 'pas-su' && f.rpc >= 1, `A5 ${etat}, abonnement exigé, rien en mémoire : rien ne part`, JSON.stringify(r) + ` · rpc=${f.rpc}`);
    dit(!f.j.vinted.some((x) => x.methode !== 'GET'), '   … et rien n’est parti chez Vinted', JSON.stringify(f.j.vinted));
  }
  { const f = fond(MUET, BASE_LIBRE); const r = await G(f); dit(!coupe(r), 'A5 serveur muet, base « abonnement pas exigé » : passe', JSON.stringify(r)); }
  { const f = fond(MUET, BASE_PROPRIO); const r = await G(f); dit(!coupe(r), 'A5 serveur muet, base « propriétaire » : passe', JSON.stringify(r)); }
  { const f = fond(MUET, BASE_MUETTE); const r = await G(f); dit(raisonDite(r) && r.raison === 'pas-su', 'A5 serveur et base muets : rien ne part', JSON.stringify(r));
    // Décision 3 (20 déc.) : le refus dit POURQUOI et QUOI FAIRE, en une ligne.
    const e = String(r.error || ''); dit(/ne répond pas/.test(e) && /(Vérifie|réessaie)/.test(e) && !/\n/.test(e), 'A5 … le refus dit pourquoi (VRM ne répond pas) et quoi faire, en une ligne', e); }
  { const f = fond(MUET, BASE_EXIGEE, memo([{ pf: 'vinted', il: 5 * 60000, r: PAYE }])); const r = await G(f); dit(!coupe(r), 'A5 oui payant de CETTE plateforme il y a 5 min : passe (un hoquet ne coupe pas un abonné)', JSON.stringify(r)); }
  { const f = fond(MUET, BASE_EXIGEE, memo([{ pf: 'vinted', compte: '222', il: 5 * 60000, r: PAYE }])); const r = await G(f); dit(coupe(r), 'A5 (21 déc.) oui payant d’un AUTRE compte Vinted (222) : ne vaut pas pour 111, rien ne part', JSON.stringify(r)); }
  { const f = fond(MUET, BASE_EXIGEE, memo([{ pf: 'vinted', il: 20 * 60000, r: PAYE }])); const r = await G(f); dit(coupe(r), 'A5 oui payant il y a 20 min : trop vieux, rien ne part', JSON.stringify(r)); }
  { const f = fond(MUET, BASE_EXIGEE, memo([{ pf: 'leboncoin', il: 60000, r: PAYE }])); const r = await G(f); dit(coupe(r), 'A5 oui payant d’une AUTRE plateforme (Leboncoin) : rien ne part sur Vinted', JSON.stringify(r)); }
  { const f = fond(MUET, BASE_EXIGEE, memo([{ pf: 'vinted', il: 10 * 60000, r: PAYE }, { pf: 'vinted', il: 2 * 60000, r: { ok: false, plan: 'gratuit', raison: 'plan' } }])); const r = await G(f); dit(coupe(r), 'A5 oui il y a 10 min puis NON il y a 2 min (abonnement fini) : le non tient', JSON.stringify(r)); }
  { const f = fond(MUET, BASE_EXIGEE, memo([{ pf: 'vinted', il: 60000, r: { ok: true, plan: 'gratuit', quota: null } }])); const r = await G(f); dit(coupe(r), 'A5 oui du Gratuit il y a 1 min : ne vaut pas sans compteur, rien ne part', JSON.stringify(r)); }
  { const f = fond(MUET, BASE_EXIGEE, memo([{ owner: 'un-autre-compte', pf: 'vinted', il: 60000, r: PAYE }])); const r = await G(f); dit(coupe(r), 'A5 la réponse d’un AUTRE compte VRM n’est pas reprise', JSON.stringify(r)); }
  { const f = fond(OUI, BASE_EXIGEE, { __sansSession: true }); const r = await G(f); dit(coupe(r) && f.permis.length === 0, 'A5 sans session VRM : rien ne part, rien demandé', JSON.stringify(r) + ` · permis=${f.permis.length}`); }
  console.log('\n── A6 · vérifier, prendre');
  {
    const f = fond(OUI); for (let i = 0; i < 4; i++) await appelle(f, 'porteDiscretion', 'lbc:42', 'baisse_prix', { sansPrendre: true });
    dit(f.permis.length === 1 && f.permis[0].verifier === true, 'A6 quatre vérifications de suite : UNE demande (verifier), gardée 60 s', JSON.stringify(f.permis));
    const g = fond(OUI); for (let i = 0; i < 3; i++) await appelle(g, 'porteDiscretion', 'lbc:42', 'baisse_prix', { cle: 'b' + i });
    dit(g.permis.length === 3 && g.permis.every((x, i) => x.cle === 'b' + i && !x.verifier), 'A6 trois gestes qui partent : trois demandes, chacune avec sa clé', JSON.stringify(g.permis));
    const h = fond(NON, BASE_EXIGEE, { vrmPermisGeste: { 'un-autre-compte|baisse_prix|leboncoin': { owner: 'un-autre-compte', pf: 'leboncoin', at: Date.now(), r: { ok: true, plan: 'pro' } } } });
    const r = await appelle(h, 'porteDiscretion', 'lbc:42', 'baisse_prix', { sansPrendre: true });
    dit(coupe(r) && h.permis.length === 1, 'A6 une vérification rangée d’un AUTRE compte VRM n’est pas reprise : redemandée, refusée', JSON.stringify(r));
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
