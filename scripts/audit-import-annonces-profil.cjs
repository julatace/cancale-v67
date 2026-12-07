#!/usr/bin/env node
// audit-import-annonces-profil — 7 déc. (5.563) : l'import du dressing (`importerAnnonces`) ne lit la penderie qu'avec l'id de
//    PROFIL rangé du compte (`profilIdRange`), jamais avec l'account_id du jeton en repli. Avant, un profil pas rangé ou une base
//    muette (« pas su ») faisait lire `/wardrobe/{account_id}/items` : Vinted rend 0 annonce pour ce mauvais id, et la liste VIDE
//    était rangée comme une lecture COMPLÈTE qui fait foi (toutes les annonces « disparues »).
//    Exécute le VRAI background.js (`_fond-vm.cjs`).
//    P1 profil pas rangé ⇒ aucune lecture de la penderie, rien rangé
//    P2 base muette sur le profil (« pas su ») ⇒ aucune lecture, rien rangé
//    P3 profil rangé ⇒ la penderie de CE profil lue et rangée
//    --src <fichier> : lancer sur un autre background.js (preuve sur le code d'avant).
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const path = require('path');
const argSrc = (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : null; })();
const SRC = argSrc || (cheminSource ? cheminSource() : path.join(__dirname, '..', 'vinted-sync-extension', 'background.js'));
const UID = '111', PID = '98765';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };
const ANNONCES = [{ id: 7001, title: 'A', price: { amount: '50.0', currency_code: 'EUR' } }, { id: 7002, title: 'B', price: { amount: '60.0', currency_code: 'EUR' } }];
const vinted = (r) => {
  const u = new URL('https://x' + r.chemin);
  const m = /^\/api\/v2\/wardrobe\/([^/]+)\/items$/.exec(u.pathname);
  if (!m) return { status: 404, body: {} };
  // Comme Vinted : l'id d'un autre (ici l'account_id) ⇒ 0 annonce, sans erreur.
  const items = m[1] === PID ? ANNONCES : [];
  return { status: 200, body: { items, pagination: { current_page: 1, total_entries: items.length, total_pages: items.length ? 1 : 0 } } };
};
const ACC = { vinted_user_id: UID, domain: 'www.vinted.fr' };
const penderie = (f) => f.j.vinted.filter((x) => /\/wardrobe\//.test(x.chemin)).map((x) => x.chemin);
(async () => {
  const LISTE = { capturedAt: new Date(Date.now() - 3600000).toISOString(), nItems: 2, payload: { items: ANNONCES, pagination: { total_entries: 2 } } };
  {
    const f = faireFond({ src: SRC, vinted, connecte: UID, lignes: { [`harvest_${UID}_listings`]: LISTE } });
    const st = { annonces: { lus: 0, total: null, fini: false } };
    await f.ctx.importerAnnonces(UID, ACC, st).catch((e) => dit(false, 'P1 a levé', e && e.stack));
    const l = f.lignes[`harvest_${UID}_listings`];
    dit(penderie(f).length === 0 && l && l.payload && l.payload.items.length === 2, 'P1 profil pas rangé ⇒ la penderie n’est PAS lue avec l’account_id, la liste rangée reste intacte', JSON.stringify({ lu: penderie(f), n: l && l.payload && l.payload.items.length }));
  }
  {
    const f = faireFond({ src: SRC, vinted, connecte: UID, lignes: { [`harvest_${UID}_listings`]: LISTE, [`harvest_${UID}_profile`]: { payload: { user: { id: Number(PID) } } } } });
    f.ctx.profilIdRange = async () => null;   // la base n'a pas répondu
    const st = { annonces: { lus: 0, total: null, fini: false } };
    await f.ctx.importerAnnonces(UID, ACC, st).catch((e) => dit(false, 'P2 a levé', e && e.stack));
    const l = f.lignes[`harvest_${UID}_listings`];
    dit(penderie(f).length === 0 && l && l.payload && l.payload.items.length === 2, 'P2 base muette sur le profil (« pas su ») ⇒ rien lu, rien rangé', JSON.stringify({ lu: penderie(f), n: l && l.payload && l.payload.items.length }));
  }
  {
    const f = faireFond({ src: SRC, vinted, connecte: UID, lignes: { [`harvest_${UID}_profile`]: { payload: { user: { id: Number(PID) } } } } });
    const st = { annonces: { lus: 0, total: null, fini: false } };
    await f.ctx.importerAnnonces(UID, ACC, st).catch((e) => dit(false, 'P3 a levé', e && e.stack));
    const l = f.lignes[`harvest_${UID}_listings`];
    dit(penderie(f).length === 1 && penderie(f)[0].includes(`/wardrobe/${PID}/`) && l && l.payload && l.payload.items.length === 2, 'P3 profil rangé ⇒ la penderie de CE profil lue et rangée', JSON.stringify({ lu: penderie(f), l: l && l.payload && l.payload.items && l.payload.items.length }));
  }
  console.log(ko ? `❌ audit-import-annonces-profil : ${ko} rouge(s), ${ok} vert(s)` : `✅ audit-import-annonces-profil : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})();
