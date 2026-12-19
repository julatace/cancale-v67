#!/usr/bin/env node
// audit-publier-relier.cjs — lot « publier, relier, gestes » (18 déc. 2026, audit d'usage n°3 et n°8).
// Exécute les deux règles pures : la file « À distance » lue (src/agir/enFile.js `enFileDe`) et l'ordre de la série
// « achats arrivés sans vente » (src/relier/serieSurs.js `serieSursDabord`). Le parcours complet se rejoue au banc
// (harnais d'usage) ; ici, la règle. Rien d'inventé : des lignes de file et des propositions fabriquées sur place.
'use strict';
const path = require('path');
const { pathToFileURL } = require('url');
const SRC = path.join(__dirname, '..', 'src');
let rouge = 0;
const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) rouge++; };

(async () => {
  let F, S;
  try { F = await import(pathToFileURL(path.join(SRC, 'agir', 'enFile.js')).href); } catch (e) { ok(false, 'src/agir/enFile.js introuvable : ' + e.message); }
  try { S = await import(pathToFileURL(path.join(SRC, 'relier', 'serieSurs.js')).href); } catch (e) { ok(false, 'src/relier/serieSurs.js introuvable : ' + e.message); }
  if (F) {
    const t = 1_800_000_000_000;
    const l = (id, etat, cle, expire) => ({ id, etat, cle, expire: expire == null ? null : String(expire) });
    const lignes = [
      l('cmd_dist_aaaaaaaa01', 'attente', 'leboncoin:moi:publier:111', t + 60000),
      l('cmd_dist_aaaaaaaa02', 'pris', 'leboncoin:moi:publier:222', t - 1),
      l('cmd_dist_aaaaaaaa03', 'attente', 'leboncoin:moi:publier:333', t - 1),
      l('cmd_dist_aaaaaaaa04', 'fait', 'leboncoin:moi:publier:444', null),
      l('cmd_dist_aaaaaaaa05', 'attente', 'ebay:moi:publier:555', null),
      l('cmd_dist_aaaaaaaa06', 'attente', 'leboncoin:moi:supprimer:666', null),
      l('autre_ligne_777', 'attente', 'leboncoin:moi:publier:777', null),
    ];
    const r = F.enFileDe(lignes, { site: 'leboncoin', ids: ['111', '222', '333', '444', '555', '666', '777', '888'], maintenant: t });
    ok(r && r['111'] === 'attente', 'une commande qui attend ⇒ « en file »');
    ok(r && r['222'] === 'pris', 'une commande prise par l’ordinateur ⇒ « en cours »');
    ok(r && !('333' in r), 'une commande périmée n’est plus « en file »');
    ok(r && !('444' in r), 'une commande faite n’éteint plus le bouton');
    ok(r && !('555' in r) && !('666' in r), 'autre site ou autre geste : rien');
    ok(r && !('777' in r), 'une ligne qui n’est pas de la file : rien');
    ok(r && !('888' in r), 'aucune commande ⇒ rien n’est deviné');
    ok(F.enFileDe(null, { ids: ['111'] }) === null, 'lecture ratée ⇒ null (pas su), jamais « rien en file »');
    ok(Object.keys(F.enFileDe(lignes, { ids: ['999'], maintenant: t })).length === 0, 'seuls les articles demandés');
  }
  if (S) {
    const par = { t2: [{ key: 'a:2', niveau: 'tres-probable' }], t4: [{ key: 'a:4', niveau: 'tres-probable' }], t3: [{ key: 'a:3', niveau: 'probable' }] };
    ok(JSON.stringify(S.serieSursDabord(['t1', 't2', 't3', 't4'], par)) === '["t2","t4","t1","t3"]', 'les « très probable » d’abord, chaque groupe dans l’ordre reçu');
    ok(JSON.stringify(S.serieSursDabord(['t1', 't2', 't4'], par, (k) => k !== 'a:4')) === '["t2","t1","t4"]', 'une proposition dont l’article n’est pas montrable ne passe pas devant');
    ok(JSON.stringify(S.serieSursDabord(['t1', 't2'], null)) === '["t1","t2"]', 'affectation pas sue ⇒ ordre reçu, tel quel');
    ok(S.serieSursDabord(['t1', 't2'], par).length === 2, 'rien n’est retiré ni ajouté');
  }
  console.log(rouge ? `\n${rouge} rouge(s)` : '\ntout est vert');
  process.exit(rouge ? 1 : 0);
})();
