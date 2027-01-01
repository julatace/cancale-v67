import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { fusionnerConversation } from "../../src/conversations.js";
import {
  retourReponseVinted,
  cleReponseVinted,
} from "../../src/reponseVinted.js";
import { createRequire as creerRequireSourceApp } from 'node:module';
creerRequireSourceApp(import.meta.url)('../_source-app.cjs').brancher(); // (8 nov.) App.jsx découpé : sa lecture texte rend aussi src/ecrans/*.jsx
const s = fs.readFileSync(
  new URL("../../src/App.jsx", import.meta.url),
  "utf8",
);
const extraire = (a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const fil = (body = "ancien") => ({
  id: "91",
  messages: [{ id: "1", entity_type: "message", entity: { body } }],
});
function lecteur({
  harvest = () => ({ conversation: fil() }),
  exec = () => ({ ok: false }),
  proxy = () => ({ ok: false, status: 503 }),
  extension = "ok",
} = {}) {
  const d = {
    fetchHarvestConversation: harvest,
    vmrExec: exec,
    vintedApiCall: proxy,
    extSait: () => extension,
    fusionnerConversation,
  };
  return new Function(
    ...Object.keys(d),
    extraire(
      "const fetchVintedConversationDetail = async",
      "// Aplati les entites",
    ) + ";return fetchVintedConversationDetail;",
  )(...Object.values(d));
}
test("une lecture forcée repliée sur l’archive ne prétend pas être actualisée", async () => {
  const r = await lecteur()({ vinted_user_id: "7" }, "91", { force: true });
  assert.equal(r.ok, true);
  assert.equal(r.source, "harvest");
  assert.equal(r.actualisationNonConfirmee, true);
});
test("une extension interrompue conserve le fil archivé et signale la lecture non confirmée", async () => {
  const r = await lecteur({
    exec: () => {
      throw Error("Interruption");
    },
  })({ vinted_user_id: "7" }, "91", { force: true });
  assert.equal(r.ok, true);
  assert.equal(r.actualisationNonConfirmee, true);
  assert.equal(r.conversation.messages.length, 1);
});
test("une archive indisponible n’empêche pas une lecture native réussie", async () => {
  const r = await lecteur({
    harvest: () => {
      throw Error("Archive");
    },
    exec: () => ({ ok: true, data: { conversation: fil("natif") } }),
  })({ vinted_user_id: "7" }, "91", { force: true });
  assert.equal(r.ok, true);
  assert.equal(r.source, "extension");
  assert.ok(!r.actualisationNonConfirmee);
});
test("sans aucun canal disponible le lecteur rend une erreur exploitable", async () => {
  const r = await lecteur({
    harvest: () => null,
    exec: () => {
      throw Error("Interruption");
    },
    proxy: () => {
      throw Error("Réseau");
    },
  })({ vinted_user_id: "7" }, "91", { force: true });
  assert.equal(r.ok, false);
  assert.match(r.error, /conversation|lecture/i);
});
function interfaceFil(fetch) {
  const AUTH = { user: { id: "owner-a" } },
    lectureConversationRequest = { current: 0 };
  const state = {
    value: {
      owner: "owner-a",
      request: 1,
      acc: { vinted_user_id: "7" },
      convId: "91",
      loading: false,
      conversation: fil(),
      messages: ["ancien"],
    },
  };
  const d = {
    AUTH,
    lectureConversationRequest,
    fusionnerConversation,
    fetchVintedConversationDetail: fetch,
    filAvecOffres: (c) => c,
    normalizeConversationMessages: (c) => c.messages,
    setOpenConv: (f) => {
      state.value = typeof f === "function" ? f(state.value) : f;
    },
  };
  const lecture = () =>
    new Function(
      ...Object.keys(d),
      "openConv",
      extraire(
        "  const actualiserConversation=async()=>{",
        // (1er janv.) La fonction jugée s'arrête avant `openConvRef` (30 déc.), un crochet React posé entre elle et l'envoi.
        "  const openConvRef = React.useRef",
      ) + ";return actualiserConversation;",
    )(...Object.values(d), state.value)();
  return { state, d, lecture };
}
test("deux actualisations croisées gardent la réponse la plus récente", async () => {
  const attentes = [];
  const x = interfaceFil(() => new Promise((r) => attentes.push(r)));
  const a = x.lecture(),
    b = x.lecture();
  attentes[1]({ ok: true, conversation: fil("récent") });
  await b;
  attentes[0]({ ok: true, conversation: fil("périmé") });
  await a;
  assert.equal(x.state.value.conversation.messages[0].entity.body, "récent");
  assert.equal(x.state.value.refreshing, false);
});
test("une panne d’actualisation garde le fil visible et annonce comment continuer", async () => {
  const x = interfaceFil(() => {
    throw Error("Panne");
  });
  await x.lecture();
  assert.equal(x.state.value.error, undefined);
  assert.equal(x.state.value.conversation.messages[0].entity.body, "ancien");
  assert.equal(x.state.value.refreshing, false);
  assert.match(x.state.value.refreshError, /actualis|relire|Vinted/i);
});
test("le retour d’une lecture ne se publie pas après changement de propriétaire", async () => {
  let fin;
  const x = interfaceFil(() => new Promise((r) => (fin = r)));
  const a = x.lecture();
  x.d.AUTH.user.id = "owner-b";
  fin({ ok: true, conversation: fil("privé-a") });
  await a;
  assert.equal(x.state.value.conversation.messages[0].entity.body, "ancien");
});
test("une nouvelle capture invalide une lecture plus ancienne du même fil", async () => {
  let fin;
  const x = interfaceFil(() => new Promise((r) => (fin = r)));
  const a = x.lecture();
  x.d.lectureConversationRequest.current++;
  x.state.value = {
    ...x.state.value,
    conversation: fil("capture récente"),
    refreshing: false,
  };
  fin({ ok: true, conversation: fil("périmé") });
  await a;
  assert.equal(
    x.state.value.conversation.messages[0].entity.body,
    "capture récente",
  );
});

test("un repli archivé ne rétrograde pas un fil déjà plus récent", async () => {
  const x = interfaceFil(() => ({
    ok: true,
    source: "harvest",
    actualisationNonConfirmee: true,
    conversation: fil("archive ancienne"),
  }));
  x.state.value = {
    ...x.state.value,
    conversation: fil("dernier message confirmé"),
  };
  await x.lecture();
  assert.equal(
    x.state.value.conversation.messages[0].entity.body,
    "dernier message confirmé",
  );
  assert.match(x.state.value.refreshError, /non confirmée/);
});
test("un fil dont l’identité contredit le fil demandé n’est jamais affiché", async () => {
  const autre = { ...fil("autre conversation"), id: "92" };
  const r = await lecteur({
    harvest: () => ({ conversation: autre }),
    exec: () => ({ ok: true, data: { conversation: autre } }),
    proxy: () => ({ ok: true, data: { conversation: autre } }),
  })({ vinted_user_id: "7" }, "91", { force: true });
  assert.equal(r.ok, false);
  assert.equal(r.conversation, null);
});
test("une réponse vide ou mal formée ne se fait pas passer pour un fil complet", async () => {
  for (const c of [{ id: "91" }, { id: "91", messages: null }]) {
    const r = await lecteur({
      harvest: () => ({ conversation: c }),
      exec: () => ({ ok: true, data: { conversation: c } }),
    })({ vinted_user_id: "7" }, "91", { force: true });
    assert.equal(r.ok, false);
  }
});

test("le repli conserve aussi un message confirmé pas encore recapturé avec son identifiant natif", async () => {
  const x = interfaceFil(() => ({
    ok: true,
    source: "harvest",
    actualisationNonConfirmee: true,
    conversation: fil(),
  }));
  x.state.value.messages.push({
    kind: "message",
    mine: true,
    body: "Réponse confirmée",
  });
  await x.lecture();
  assert.equal(x.state.value.messages.at(-1).body, "Réponse confirmée");
});
// (21 nov., ci-offres-panneau) Ce test extrayait `sendReply` de src/App.jsx. Répondre se fait désormais dans le
// panneau de l'extension (décision de Julien du 20 nov. ; `sendReply` est un geste vide dans l'app) et le panneau ne
// recopie pas le fil (il reste sur Vinted, « Ouvrir ») : il n'y a plus de lecture de l'app à protéger d'un accusé.
// La garantie qui reste sur le chemin de la réponse : un accusé n'est « parti » que s'il est CONFIRMÉ par Vinted —
// jugé sur le VRAI background.js (`repondreCarte`, scripts/_fond-vm.cjs). Avant le 21 nov. la porte rendait la
// réponse de Vinted sous `data` et `repondreCarte` lisait `json` : un HTTP 200 qui portait un refus était dit « parti ».
test("un accusé de réponse n’est « parti » que si Vinted l’a confirmé (panneau de l’extension)", async () => {
  const { faireFond } = creerRequireSourceApp(import.meta.url)("../_fond-vm.cjs");
  const SRC = process.env.BG_SRC || new URL("../../vinted-sync-extension/background.js", import.meta.url).pathname;
  const ONGLET = { tab: { id: 7, url: "https://www.vinted.fr/inbox/301" } };
  const essai = async (reponse) => {
    const f = faireFond({ src: SRC, connecte: "111",
      lignes: { main: {}, harvest_111_inbox: { type: "inbox", payload: { conversations: [{ id: 301 }] } } },
      vinted: (e) => (e.methode === "GET" ? { status: 200, body: {} } : reponse) });
    f.ctx.compteConnecte = async () => "111";
    f.ctx.marquerLuCommeBleam = async () => null;
    f.ctx.attendreEcriture = async () => ({ ok: true });
    f.ctx.attendreApresLu = async () => {};
    const r = await f.envoyer({ from: "vrm-badge", action: "repondreCarte", conv: "301", texte: "Bonjour", confirme: true }, ONGLET);
    return { r, envois: f.j.vinted.filter((x) => x.methode === "POST" && /\/conversations\/301\/replies$/.test(x.chemin)).length };
  };
  const bon = await essai({ status: 200, body: { code: 0 } });
  assert.equal(bon.envois, 1, "la réponse est partie : " + JSON.stringify(bon.r));
  assert.equal(bon.r.ok, true);
  const refus = await essai({ status: 200, body: { code: 99, message: "Refus natif" } });
  assert.equal(refus.envois, 1);
  assert.equal(refus.r.ok, false, "un HTTP 200 qui porte un refus n’est pas « parti »");
  assert.equal(refus.r.raison, "Refus natif");
  const panne = await essai({ status: 503, body: {} });
  assert.equal(panne.r.ok, false);
  assert.equal(panne.r.code, "incertain", "une panne n’est ni « parti » ni « refusé » : à vérifier sur Vinted");
});

test("une autorisation de réenvoi confirmée après changement de propriétaire ne déverrouille rien", async () => {
  const AUTH = { user: { id: "a" } },
    oc = { owner: "a", request: 1, acc: { vinted_user_id: "7" }, convId: "91" };
  let changements = 0;
  const d = {
    AUTH,
    openConv: oc,
    cleReponseVinted,
    conversationRequest: { current: 1 },
    askConfirm: async () => {
      AUTH.user.id = "b";
      return true;
    },
    setReponsesIncertaines: () => changements++,
    setReplyErr: () => changements++,
    setReplyNotice: () => changements++,
  };
  const autoriser = new Function(
    ...Object.keys(d),
    extraire(
      "  const autoriserNouvelleReponse=async()=>{",
      "  // ── LES GESTES D'OFFRE",
    ) + ";return autoriserNouvelleReponse;",
  )(...Object.values(d));
  await autoriser();
  assert.equal(changements, 0);
});
