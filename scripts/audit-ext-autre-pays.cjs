#!/usr/bin/env node
// LE COMPTE EST CELUI DE L'ONGLET, QUEL QUE SOIT LE PAYS DE VINTED (27 déc., dernier passage avant l'ouverture)
//  A. un onglet vinted.fr où personne n'est connecté ne cache plus le compte ouvert sur vinted.be ;
//  B. deux comptes à la fois (vinted.fr et vinted.be) : chaque demande du panneau est jugée sur le compte de SON onglet ;
//  C. vinted.fr seul : rien n'a changé ; D. les liens du panneau restent sur le pays de l'onglet.
//  Le vrai background.js (scripts/_fond-vm.cjs), `--src` pour le code d'avant. Données inventées.
'use strict';
const fs = require('fs'), path = require('path');
const { faireFond } = require('./_fond-vm.cjs');
let ko = 0; const dit = (c, m, d) => { console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || !d ? '' : ' — ' + d)); if (!c) ko++; };
const fond = (cookies) => {
  const f = faireFond({ onglets: Object.keys(cookies).map((h, i) => ({ id: 7 + i, url: `https://${h}/`, status: 'complete' })),
    comptes: [{ vinted_user_id: '111', login: 'compte_fr', domain: 'www.vinted.fr' }, { vinted_user_id: '555', login: 'compte_be', domain: 'www.vinted.be' }] });
  f.ctx.activeAccountId = async (d) => cookies[d] || null; f.ctx.activeUidForDomain = f.ctx.activeAccountId;
  return f;
};
(async () => {
  const FR = 'www.vinted.fr', BE = 'www.vinted.be';
  const a = fond({ [FR]: null, [BE]: '555' });
  dit(await a.ctx.compteConnecte(FR) === '555', 'A. vinted.fr ouvert sans compte : le compte de vinted.be est vu', String(await a.ctx.compteConnecte(FR)));
  dit(await fond({ [FR]: '111', [BE]: '555' }).ctx.compteConnecte(FR) === '111', 'A. les deux connectés : vinted.fr reste vinted.fr');
  dit(await fond({ [FR]: '111' }).ctx.compteConnecte(FR) === '111', 'C. vinted.fr seul : inchangé');
  dit(await fond({ [FR]: null }).ctx.compteConnecte(FR) === null, 'C. personne de connecté : personne');
  // B. les gestes et les lectures du panneau, envoyés depuis l'onglet vinted.be
  const DEM = [{ action: 'analyseFavoris' }, { action: 'exempleFavoriIa', itemId: '7001' }, { action: 'atelierVerifier', ids: ['1'], tous: ['1'] }, { action: 'publierAussiApercu', id: '7001' },
    { action: 'favorisPerso', quoi: 'lire' }, { action: 'etiquetteBordereau', quoi: 'apercu' }, { action: 'membresExclus' }, { action: 'filVintedCarte', conv: '9001' }, { action: 'noteAcheteur', acheteur: '901' },
    { action: 'offreCarte', conv: '9001', quoi: 'accept', confirme: true }, { action: 'publierCarte', confirme: true, id: '1' }, { action: 'sauvegardeReglages', quoi: 'lire' }, { action: 'bordereauxUnPdf', txs: ['91'] }];
  for (const m of DEM) {
    const f = fond({ [FR]: '111', [BE]: '555' }), vus = []; const vrai = f.ctx.activeAccountId;
    f.ctx.activeAccountId = async (d) => { const u = await vrai(d); vus.push(u); return u; };
    f.ctx.chrome.runtime.id = 'x';
    let r = null; try { r = await Promise.race([f.envoyer(Object.assign({ from: 'vrm-badge' }, m), { id: 'x', frameId: 0, url: `https://${BE}/`, origin: `https://${BE}`, tab: { id: 8, url: `https://${BE}/`, active: true } }), new Promise((ok) => setTimeout(() => ok('tard'), 4000))]); } catch (e) { r = String(e); }
    dit(!vus.includes('111'), `B. ${m.action} : jamais le compte de l'autre onglet${vus.length ? '' : ' (compte pas demandé)'}`, JSON.stringify(vus));
  }
  const badge = fs.readFileSync(path.join(process.argv.includes('--src') ? path.dirname(path.resolve(process.argv[process.argv.indexOf('--src') + 1])) : path.join(__dirname, '..', 'vinted-sync-extension'), 'vrm-badge.js'), 'utf8').replace(/\/\/ .*$/gm, '');
  const durs = [...badge.matchAll(/href="https:\/\/www\.vinted\.fr\/|`https:\/\/www\.vinted\.fr\/(?:items|member|transactions|inbox)/g)].length;
  dit(durs === 0, 'D. aucun lien du panneau ne force vinted.fr', durs + ' liens');
  console.log(ko ? `\n${ko} contrôle(s) en échec` : '\nLe compte est celui de l’onglet, dans chaque pays.'); process.exit(ko ? 1 : 0);
})();
