// (4 déc., audit-site-3) Julien, Messages à l'ordinateur : l'en-tête d'une conversation disait « Prix accepté · Paiement
// pas encore confirmé » alors que le fil portait « Ton colis est arrivé ! — Le colis est arrivé au point relais » (vente
// payée et livrée). La règle : l'état d'une négociation n'est dit que s'il n'existe AUCUNE preuve plus récente de la vente
// (src/suiviMessagerieVinted.js). Données inventées. Rouge sur origin/main (« Prix accepté » partout).
import test from "node:test";
import assert from "node:assert/strict";
import { suiviNegociationVinted } from "../../src/suiviMessagerieVinted.js";
import { etatOffreVinted } from "../../src/offresVinted.js";

const T = Date.parse("2026-11-28T10:00:00Z"), J = 86400000;
const offre = (user, status, t = T) => ({ entity_type: "offer_request_message", created_at_ts: t == null ? undefined : t / 1000, entity: { user_id: user, status, current: true, transaction_id: 77, offer_request_id: 5 } });
const ACCEPTEE = (t) => offre(2, 20, t);   // statut 20 = acceptée (src/offresVinted.js)
const etat = (titre, sous, t) => ({ entity_type: "action_message", created_at_ts: t / 1000, entity: { title: titre, subtitle: sous } });
const conv = (messages, transaction = { id: 77, status: 1 }) => ({ opposite_user: { id: 2 }, transaction, messages });
const suivi = (c, vente) => suiviNegociationVinted(c, 1, etatOffreVinted, vente);

test("l'offre acceptée de référence se lit « Prix accepté » (sinon le reste ne prouve rien)", () => {
  assert.equal(etatOffreVinted(ACCEPTEE(T).entity).etat, "acceptee");
  assert.equal(suivi(conv([ACCEPTEE(T)]))?.libelle, "Prix accepté");
});

test("un colis arrivé au point relais APRÈS l'acceptation : l'en-tête le dit, plus « Prix accepté »", () => {
  const s = suivi(conv([ACCEPTEE(T), etat("Ton colis est arrivé !", 'Le colis est arrivé au <a class="msg-status__link">point relais</a>', T + 3 * J)]));
  assert.equal(s?.libelle, "Ton colis est arrivé !");
  assert.match(s?.detail || "", /point relais/);
  assert.doesNotMatch(s?.detail || "", /</);
});

test("le statut de la VENTE (liste des ventes, par identité) gagne sur tout", () => {
  const s = suivi(conv([ACCEPTEE(T), etat("Ton colis est arrivé !", "Le colis est arrivé au point relais", T + 3 * J)]), { libelle: "Commande livrée !" });
  assert.equal(s?.libelle, "Commande livrée !");
  assert.equal(suivi(conv([ACCEPTEE(T)]), { libelle: "Commande livrée !" })?.libelle, "Commande livrée !");
});

test("un message d'état PLUS ANCIEN que l'acceptation ne la remplace pas", () => {
  assert.equal(suivi(conv([etat("Article réservé", "", T - J), ACCEPTEE(T)]))?.libelle, "Prix accepté");
});

test("transaction payée ou au-delà : ses mots, ou rien — jamais « paiement pas confirmé »", () => {
  assert.equal(suivi(conv([ACCEPTEE(T)], { id: 77, status: 230, status_title: "Paiement validé" }))?.libelle, "Paiement validé");
  assert.equal(suivi(conv([ACCEPTEE(T)], { id: 77, status: 400 })), null);
});

test("offre sans date face à un message d'état daté : on ne sait pas lequel est le plus récent ⇒ rien", () => {
  assert.equal(suivi(conv([ACCEPTEE(null), etat("Ton colis est arrivé !", "", T)])), null);
});

test("une offre reçue suivie d'une vente prouvée n'est plus « Offre reçue »", () => {
  assert.equal(suivi(conv([offre(2, 10, T)]))?.libelle, "Offre reçue");
  assert.equal(suivi(conv([offre(2, 10, T), etat("Commande livrée !", "L'acheteur a reçu sa commande", T + J)]))?.libelle, "Commande livrée !");
});
