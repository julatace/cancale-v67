#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT — « VOIR COMME » DANS LE PANNEAU DE L'EXTENSION (5.800.0, `voircommeext`, 24 déc.). Julien : « un mode gratuit,
//  9,99, 19,99 et 24,99 […] on est que sur mon compte administrateur ». Le VRAI background.js (scripts/_fond-vm.cjs), un faux
//  VRM qui répond comme api/_lib/voir-comme.js (train app 7) : l'en-tête `x-vrm-voir-comme` n'est accepté que du propriétaire.
//   V1 sans vue : aucun en-tête ne part (offre, permis) ;
//   V2 propriétaire ⇒ la vue se pose, l'en-tête part sur l'offre ET sur le permis, `applique` = ce que le serveur renvoie ;
//   V3 un client (le serveur dit proprietaire: false) ⇒ « réservé », rien n'est posé, aucun en-tête ensuite (V3b : même face à
//      un serveur d'avant le guichet, qui ignore l'en-tête) ;
//   V4 le serveur refuse la vue (403 `voir-comme`) ⇒ elle est effacée ;
//   V5 serveur muet pendant la vue : le repli « propriétaire de la base » ne s'ouvre PAS (sans vue, il s'ouvre : témoin) ;
//   V6 pendant la vue rien ne se paie : une route POST d'offres n'est pas appelée ;
//   V7 la vue d'un AUTRE compte VRM, ou expirée, ne vaut rien (effacée) ;
//   V8 un serveur qui ne renvoie pas `voirComme` ⇒ `applique: false` (« pas su » ne vaut pas « oui ») ;
//   V9 le panneau : le choix n'apparaît que si le serveur a dit propriétaire (ou pendant la vue), textes en 5 langues.
//  `--prouve` : chaque mutation doit rendre l'audit ROUGE.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const R = path.join(__dirname, '..');
const { faireFond } = require('./_fond-vm.cjs');
const BG = path.join(R, 'vinted-sync-extension', 'background.js');
const BADGE = path.join(R, 'vinted-sync-extension', 'vrm-badge.js');
const UI = path.join(R, 'vinted-sync-extension', 'vrm-ui.js');

const MUTATIONS = {
  'permis-sans-entete': [BG, "headers: Object.assign({ Authorization: `Bearer ${s.access_token}`, 'Content-Type': 'application/json' }, vcEnt),", "headers: { Authorization: `Bearer ${s.access_token}`, 'Content-Type': 'application/json' },"],
  'offre-sans-entete': [BG, "headers: Object.assign({ Authorization: `Bearer ${s.access_token}` }, vcEnt), cache: 'no-store', signal: signalDelai(SB_DELAI_LECTURE_MS) });", "headers: { Authorization: `Bearer ${s.access_token}` }, cache: 'no-store', signal: signalDelai(SB_DELAI_LECTURE_MS) });"],
  'repli-base-garde': [BG, 'const base = vcVue ? null : await accesBaseExt(s);', 'const base = await accesBaseExt(s);'],
  'poser-sans-proprietaire': [BG, "if (j.proprietaire !== true) { await effacerVoirCommeExt(); return { ok: false, code: 'reserve' }; }", ''],
  'autre-compte-garde': [BG, '&& owner && v.owner === owner &&', '&&'],
  'paiement-pendant-vue': [BG, "if (vcEnt['x-vrm-voir-comme'] && methode !== 'GET') return", "if (false) return"],
  'refus-ignore': [BG, "if (status === 403 && j && typeof j === 'object' && (j.raison === 'voir-comme'", "if (false && (j.raison === 'voir-comme'"],
  'applique-suppose': [BG, "applique: !!(o && o.etat === 'lu' && o.voirComme === enCours.vue)", 'applique: true'],
  'panneau-pour-tous': [BADGE, "return !!(e && (e.voirComme || (e.offre && e.offre.etat === 'lu' && e.offre.proprietaire === true)));", 'return true;'],
};

const DROITS = { plateformes: ['vinted'], kops: false, filigrane: false, numerosVrm: false, achatsRelies: false };
// Le faux VRM : la règle du serveur (api/_lib/voir-comme.js) — propriétaire seul, la vue rend le plan simulé.
function fauxVrm({ proprietaire = true, echo = true, refusPermis = false, muet = false, ancien = false } = {}) {
  return async (e) => {
    if (muet) return { reseau: true };
    // `ancien` : un serveur d'avant le guichet (la production tant que le train app 7 n'est pas en ligne) ignore l'en-tête.
    const vue = ancien ? null : e.headers && (e.headers['x-vrm-voir-comme'] || e.headers['X-Vrm-Voir-Comme']);
    if (vue && !proprietaire) return { status: 403, body: { ok: false, erreur: 'voir-comme', raison: 'voir-comme', message: '« Voir comme » est réservé au propriétaire de VRM.' } };
    if (e.mode === 'abonnement') {
      const plan = vue || 'pro';
      return { status: 200, body: { ok: true, plan, obligatoire: true, droits: DROITS, quotas: {}, offres: {}, proprietaire: vue ? false : proprietaire, ...(echo && vue ? { voirComme: vue } : {}) } };
    }
    if (e.mode === 'permis') {
      if (vue && refusPermis) return { status: 403, body: { ok: false, raison: 'voir-comme' } };
      return { status: 200, body: { ok: true, plan: vue || 'pro', quota: null } };
    }
    if (e.mode === 'checkout') return { status: 200, body: { ok: true, url: 'https://checkout.stripe.com/c/x' } };
    return null;
  };
}

async function juger(mutation) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (!mutation) console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : ' — ' + JSON.stringify(d))); };
  let src = BG, badgeSrc = BADGE;
  if (mutation) {
    const [f, a, b] = MUTATIONS[mutation]; const s = fs.readFileSync(f, 'utf8');
    if (!s.includes(a)) throw new Error('mutation non applicable : ' + mutation);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-voir-comme-ext-'));
    const cible = path.join(dir, path.basename(f)); fs.writeFileSync(cible, s.replace(a, b));
    if (f === BG) src = cible; else badgeSrc = cible;
  }
  const fond = (opts) => faireFond({ src, vrm: fauxVrm(opts) });
  const entete = (e) => (e && e.headers ? e.headers['x-vrm-voir-comme'] || null : null);
  const derniers = (f, mode) => f.j.vrmApi.filter((e) => e.mode === mode);

  // V1 — sans vue : aucun en-tête.
  {
    const f = fond({});
    await f.ctx.offrePanneau({ frais: true });
    await f.ctx.permisGeste('republication', 'vinted', {});
    const tous = f.j.vrmApi.filter((e) => e.mode === 'abonnement' || e.mode === 'permis');
    dit(tous.length >= 2 && tous.every((e) => !entete(e)), 'V1 sans vue : aucun en-tête x-vrm-voir-comme ne part', tous.map(entete));
  }
  // V2 — propriétaire : la vue se pose, part partout, appliquée par le serveur.
  for (const vue of ['gratuit', 'extension', 'pro', 'illimite']) {
    const f = fond({ proprietaire: true });
    const r = await f.ctx.voirCommeMessage({ quoi: 'poser', vue });
    await f.ctx.offrePanneau({ frais: true });
    const pm = await f.ctx.permisGeste('republication', 'vinted', {});
    const ab = derniers(f, 'abonnement'), pe = derniers(f, 'permis');
    dit(r && r.ok === true && r.vue === vue && r.applique === true, `V2 ${vue} : posée et appliquée par le serveur`, r);
    dit(entete(ab[ab.length - 1]) === vue && entete(pe[pe.length - 1]) === vue && pm && pm.plan === vue, `V2 ${vue} : l'en-tête part sur l'offre et sur le permis`, { ab: entete(ab[ab.length - 1]), pe: entete(pe[pe.length - 1]), pm });
    dit(!entete(ab[0]), `V2 ${vue} : la vérification « propriétaire » part SANS l'en-tête`, entete(ab[0]));
    const fin = await f.ctx.voirCommeMessage({ quoi: 'arreter' });
    f.j.vrmApi.length = 0;
    await f.ctx.offrePanneau({ frais: true });
    dit(fin && fin.ok && fin.vue === null && derniers(f, 'abonnement').every((e) => !entete(e)), `V2 ${vue} : « Revenir à mon compte » ⇒ plus d'en-tête`);
  }
  // V3 — un client : réservé, rien posé.
  {
    const f = fond({ proprietaire: false });
    const r = await f.ctx.voirCommeMessage({ quoi: 'poser', vue: 'pro' });
    f.j.vrmApi.length = 0;
    await f.ctx.offrePanneau({ frais: true });
    await f.ctx.permisGeste('republication', 'vinted', {});
    dit(r && r.ok === false && r.code === 'reserve' && !f.store.vrm_voir_comme, 'V3 un client ⇒ « réservé », rien n’est posé', { r, s: f.store.vrm_voir_comme });
    dit(f.j.vrmApi.every((e) => !entete(e)), 'V3 un client ⇒ aucun en-tête ensuite');
  }
  // V3b — un client face à un serveur d'avant le guichet (qui ignore l'en-tête) : la vérification de l'extension suffit.
  {
    const f = fond({ proprietaire: false, ancien: true });
    const r = await f.ctx.voirCommeMessage({ quoi: 'poser', vue: 'pro' });
    f.j.vrmApi.length = 0;
    await f.ctx.permisGeste('republication', 'vinted', {});
    dit(r && r.ok === false && r.code === 'reserve' && !f.store.vrm_voir_comme && f.j.vrmApi.every((e) => !entete(e)), 'V3b un client, serveur d’avant le guichet ⇒ rien posé, aucun en-tête', { r, s: f.store.vrm_voir_comme });
  }
  // V4 — le serveur refuse la vue (403 voir-comme) ⇒ effacée.
  {
    const f = fond({ proprietaire: true, refusPermis: true });
    await f.ctx.voirCommeMessage({ quoi: 'poser', vue: 'extension' });
    const pm = await f.ctx.permisGeste('republication', 'vinted', {});
    dit(pm && pm.ok === false && !f.store.vrm_voir_comme, 'V4 403 « voir-comme » du serveur ⇒ rien ne part et la vue est effacée', { pm, s: f.store.vrm_voir_comme });
  }
  // V5 — serveur muet : pas de repli propriétaire pendant la vue (témoin : sans vue il s'ouvre).
  {
    const sansVue = fond({ muet: true });
    sansVue.ctx.accesBaseExt = async () => ({ obligatoire: true, proprietaire: true });
    const a = await sansVue.ctx.permisGeste('republication', 'vinted', {});
    const f = fond({ proprietaire: true });
    await f.ctx.voirCommeMessage({ quoi: 'poser', vue: 'gratuit' });
    f.ctx.accesBaseExt = async () => ({ obligatoire: true, proprietaire: true });
    // le serveur devient muet
    const muet = fauxVrm({ muet: true });
    f.store.vrmPermisGeste = {};
    const vieux = f.ctx.fetch;
    f.ctx.fetch = async (u, o) => (/vrm\.center\/api\/compte\?mode=permis/.test(String(u)) ? Promise.reject(new TypeError('Failed to fetch')) : vieux(u, o));
    const b = await f.ctx.permisGeste('republication', 'vinted', {});
    void muet;
    dit(a && a.ok === true && a.repli === 'base', 'V5 témoin : sans vue, serveur muet + base « propriétaire » ⇒ le repli s’ouvre', a);
    dit(b && b.ok === false, 'V5 pendant la vue, serveur muet ⇒ le repli propriétaire ne s’ouvre PAS', b);
  }
  // V6 — pendant la vue rien ne se paie.
  {
    const f = fond({ proprietaire: true });
    await f.ctx.voirCommeMessage({ quoi: 'poser', vue: 'gratuit' });
    f.j.vrmApi.length = 0;
    const r = await f.ctx.routeCompteVrm('checkout', 'POST', { plan: 'pro' });
    dit(r && r.ok === false && r.code === 'voir-comme' && !derniers(f, 'checkout').length, 'V6 pendant la vue : la route de paiement n’est pas appelée', { r, n: derniers(f, 'checkout').length });
  }
  // V7 — autre compte VRM, ou expirée.
  {
    const f = fond({ proprietaire: true });
    f.store.vrm_voir_comme = { vue: 'pro', owner: 'un-autre', jusqua: Date.now() + 3600e3 };
    const v1 = await f.ctx.voirCommeExt();
    dit(v1 === null && !f.store.vrm_voir_comme, 'V7 la vue d’un autre compte VRM ne vaut rien (effacée)', { v1, s: f.store.vrm_voir_comme });
    f.store.vrm_voir_comme = { vue: 'pro', owner: 'owner-banc', jusqua: Date.now() - 1000 };
    const v2 = await f.ctx.voirCommeExt();
    dit(v2 === null && !f.store.vrm_voir_comme, 'V7 une vue expirée ne vaut rien (effacée)', v2);
  }
  // V8 — le serveur n'applique pas la vue (pas de `voirComme` dans sa réponse).
  {
    const f = fond({ proprietaire: true, echo: false });
    const r = await f.ctx.voirCommeMessage({ quoi: 'poser', vue: 'extension' });
    dit(r && r.ok === true && r.applique === false, 'V8 serveur qui ne renvoie pas la vue ⇒ « pas encore appliquée »', r);
  }
  // V9 — le panneau.
  {
    const badge = fs.readFileSync(badgeSrc, 'utf8'), ui = fs.readFileSync(UI, 'utf8');
    const m = /function voirCommeVisible8\(e\) \{([^\n]*)\}/.exec(badge);
    let visible = null;
    try { visible = m ? new Function('e', m[1]) : null; } catch (_) { visible = null; }
    const cas = visible ? [visible({ offre: { etat: 'lu', proprietaire: true } }), visible({ offre: { etat: 'lu', proprietaire: false } }), visible({ offre: { etat: 'pas-su' } }), visible({ voirComme: { vue: 'pro' }, offre: { etat: 'lu', proprietaire: false } })] : [];
    dit(cas.join() === 'true,false,false,true', 'V9 le choix : propriétaire SU, ou pendant la vue ; jamais un client ni « pas su »', cas);
    dit(/parSec6\('voircomme', voirCommeHtml8\(e\)/.test(badge) && /voirCommeBandeHtml8\(e\)/.test(badge), 'V9 rangée dans Paramètres → L’extension, bande en tête des pages');
    const cles = ['vc8_titre', 'vc8_note', 'vc8_moi', 'vc8_applique', 'vc8_pas_applique', 'vc8_bande', 'vc8_revenir', 'vc8_reserve', 'vc8_pas_su', 'vc8_pourquoi'];
    const manque = cles.filter((k) => { const l = ui.split('\n').find((x) => x.trim().startsWith(k + ':')) || ''; return !['fr', 'en', 'es', 'it', 'de'].every((lg) => new RegExp('\\b' + lg + ':\\s*"[^"]+"').test(l)); });
    dit(!manque.length, 'V9 chaque texte du panneau en 5 langues', manque);
  }
  return ko;
}

(async () => {
  if (process.argv.some((a) => a === '--prouve' || a.startsWith('--prouve='))) {
    let ok = true;
    const une = (process.argv.find((a) => a.startsWith('--prouve=')) || '').slice(9);   // `--prouve=nom` : une seule mutation
    for (const mu of Object.keys(MUTATIONS).filter((m) => !une || m === une)) { const k = await juger(mu); console.log((k > 0 ? '✅ mutation ' : '❌ mutation SANS effet ') + mu + ' ⇒ ' + k + ' rouge(s)'); if (!k) ok = false; }
    process.exit(ok ? 0 : 1);
  }
  const ko = await juger(null);
  console.log(ko ? `❌ audit-voir-comme-extension : ${ko} rouge(s)` : '✅ audit-voir-comme-extension : tout est vert');
  process.exit(ko ? 1 : 0);
})();
