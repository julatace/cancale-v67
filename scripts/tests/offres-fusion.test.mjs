import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { fusionnerConversation } from "../../src/conversations.js";
import {
  offreVintedEnAttente,
  etatOffreVinted,
} from "../../src/offresVinted.js";
import { suiviNegociationVinted } from "../../src/suiviMessagerieVinted.js";
const m = (status = 10, current = true, extra = {}) => ({
  id: 5,
  entity_type: "offer_request_message",
  entity: {
    transaction_id: 90,
    offer_request_id: 8,
    user_id: 2,
    status,
    current,
    price: { amount: "45", currency: "EUR" },
    ...extra,
  },
});
const c = (...messages) => ({
  id: 7,
  transaction: { id: 90 },
  opposite_user: { id: 2 },
  messages,
});
const worker = fs.readFileSync(
  new URL("../../vinted-sync-extension/background.js", import.meta.url),
  "utf8",
);
const code = worker
  .split("// BEGIN CONVERSATION PARTAGEE")[1]
  .split("// END CONVERSATION PARTAGEE")[0];
const ctx = vm.createContext({});
vm.runInContext(code, ctx);
for (const [nom, fusion] of [
  ["app", fusionnerConversation],
  ["extension", ctx.fusionnerConversation],
]) {
  test(
    nom +
      " : une capture périmée ne réouvre pas une offre acceptée, refusée ou précédente",
    () => {
      for (const offre of [m(20), m(30), m(10, false), m(10,true,{status_title:"Expirée"})]) {
        const avant = c(offre),
          snapshot = JSON.stringify(avant),
          r = fusion(avant, c(m()));
        assert.equal(offreVintedEnAttente(r), null);
        assert.notEqual(
          suiviNegociationVinted(r, 1, etatOffreVinted)?.libelle,
          "Offre reçue",
        );
        assert.equal(r.messages.length, 1);
        assert.equal(JSON.stringify(avant), snapshot);
      }
    },
  );
  test(nom + " : une vraie évolution en fin d’offre reste permise", () => {
    for (const status of [20, 30])
      assert.equal(
        fusion(c(m(10, false)), c(m(status))).messages[0].entity.status,
        status,
      );
  });
  test(nom + " : deux offres différentes restent distinctes", () => {
    const r = fusion(
      c(m(20)),
      c({ ...m(10, true, { offer_request_id: 9 }), id: 6 }),
    );
    assert.equal(offreVintedEnAttente(r).oid, "9");
    assert.equal(r.messages.length, 2);
  });
  test(
    nom + " : une identité contradictoire pour le même message est refusée",
    () => {
      for (const extra of [{ transaction_id: 91 }, { offer_request_id: 9 }])
        assert.equal(fusion(c(m(20)), c(m(10, true, extra))), null);
    },
  );
  // (29 déc., revue messages n° 4) la règle « n° OU uuid » du 27 déc. : un fil rangé sous son uuid, relu avec son n°, est le MÊME fil.
  test(nom + " : une conversation nommée par son uuid puis par son n° reste la même", () => {
    const r = fusion({ id: "a1b2-uuid", uuid: "a1b2-uuid", messages: [] }, { id: 123456, uuid: "a1b2-uuid", messages: [m(10)] });
    assert.notEqual(r, null);
    assert.equal(r.messages.length, 1);
    assert.equal(fusion({ id: 1, uuid: "x", messages: [] }, { id: 2, uuid: "y", messages: [] }), null);
  });
  // (29 déc., revue messages n° 26) un message sans identifiant (status_message de Vinted) n'est jamais recopié à chaque fusion.
  test(nom + " : un évènement sans identifiant n'est pas doublé par la fusion", () => {
    const ev = () => ({ entity_type: "status_message", created_at_ts: 1700000000, entity: { title: "Commande finalisée" } });
    const r1 = fusion(c(ev()), c(ev())), r2 = fusion(r1, c(ev()));
    assert.equal(r1.messages.length, 1);
    assert.equal(r2.messages.length, 1);
    const autre = fusion(c(ev()), c({ ...ev(), entity: { title: "Colis déposé" } }));
    assert.equal(autre.messages.length, 2);
  });
}
// (29 déc., revue messages n° 4) les DEUX copies sont identiques : le bloc du worker est celui de src/conversations.js
// (node scripts/sync-conversations.cjs) — une copie restée en arrière ne passe plus.
test("le bloc CONVERSATION PARTAGEE du worker est src/conversations.js tel quel", () => {
  const src = fs.readFileSync(new URL("../../src/conversations.js", import.meta.url), "utf8").replace(/^\/\/.*\n/, "").replace(/^export /, "").trim();
  assert.equal(code.trim(), src);
});
