// ═══════════════════════════════════════════════════════════════════════════
// RELANCER LES ACHETEURS · TRIER LES CONVERSATIONS — LA RÈGLE (21 nov., ext. 5.425)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (21 nov.), « parfait et irréprochable » :
//  46 — « Acheteurs qui ne finalisent pas, ou ne vont pas chercher le colis » : deux listes
//       (a) colis LIVRÉ, commande pas confirmée depuis ≥ 2 jours (réglable) ;
//       (b) colis AU POINT RELAIS, pas retiré depuis ≥ N jours (réglable, 3 par défaut),
//       avec ce qui reste de la garde ; un message poli prêt (modèles éditables, versions au
//       hasard, 5 langues selon la langue de la conversation), envoyé sur SON toucher ; une
//       relance par commande et par motif (une 2ᵉ seulement s'il l'autorise, jamais plus) ;
//       « automatique » éteint par défaut ; statuts PROUVÉS seulement ; litige / retour ⇒ jamais.
//  48 — « Tri des conversations » : À répondre · Offre en attente · Litige / retour · En attente
//       de l'acheteur · Traité, les urgentes d'abord avec la raison ; lecture seule.
//
// MESURÉ sur sa base (lecture seule, 21 nov.) — ce qui PROUVE, et ce qui ne prouve pas :
//  · la liste des ventes (`my_orders[].status`, la plus fraîche) : « Commande livrée ! »
//    (`transaction_user_status` waiting : l'acheteur n'a pas encore confirmé), « La livraison n'a
//    pas encore eu lieu - colis déposé en bureau de Poste ou point relais » (au point : la règle
//    `isAtRelayStatus` / `AT_RELAY`, passée par l'appelant en `auRelais`) ; « finalisée » ⇒ fini ;
//  · le détail de transaction rangé est souvent PLUS ANCIEN que la liste (230 « paiement validé »
//    sur des ventes livrées) : il ne sert qu'à PROUVER un litige (430 / 440) ou une fin (450) ;
//  · la DATE : la liste ne la porte pas (`date` = jour de la vente). Elle vient du fil de la
//    conversation côté vendeur : « Commande livrée ! — L'acheteur a reçu sa commande… » et
//    « Ton colis est arrivé ! — Le colis est arrivé au point relais » (`created_at_ts`) ; sinon
//    le moment où l'extension a VU le statut pour la première fois (`vuLe`, une borne basse :
//    « depuis au moins »). Rien des deux ⇒ « depuis » pas su ⇒ JAMAIS de relance ;
//  · la date limite de garde n'est écrite nulle part pour un colis VENDU (les e-mails « à
//    retirer » vont à l'acheteur) : elle s'ESTIME par la garde mesurée de SON transporteur
//    (api/_lib/retrait-colis.js `GARDE_PAR_TRANSPORTEUR`, recopiée ici et comparée par l'audit),
//    se dit « estimée », et n'entre JAMAIS dans un message (`{date_limite}` exige une date LUE).
//
// Le bloc entre les balises est RECOPIÉ tel quel dans vinted-sync-extension/background.js
// (`node scripts/audit-relances.cjs --recopie`), jamais réécrit à la main là-bas.
// ═══════════════════════════════════════════════════════════════════════════

// <relances-regle>
const RL_MOTIFS = ['livre', 'relais', 'offre', 'merci', 'avis', 'dispo'];
// (19 déc., Julien : « la relance pour une personne à qui on a fait une offre, ou dont l'offre a été acceptée, et qui n'a
// pas acheté » · « un message après qu'on ait reçu l'argent » · « quand il y a une vente finalisée, faire une évaluation »
// · « toujours disponible ? ») — quatre règles de plus, UNE seule fois chacune (jamais une 2ᵉ) :
//   offre  : SON offre (ou l'offre de l'acheteur qu'il a acceptée) toujours courante, la transaction de la conversation
//            relue encore à l'état 1 (pas achetée) APRÈS le délai, l'article PROUVÉ en vente (ni vendu ni réservé) ;
//   merci  : vente PROUVÉE et FINALISÉE (450 / « Commande finalisée »), jamais si SA facture automatique est partie pour
//            CETTE vente (la facture porte déjà le merci) ;
//   avis   : la même preuve, l'évaluation de l'acheteur (note 5, SON commentaire) ;
//   dispo  : la DERNIÈRE question écrite de l'acheteur est « toujours disponible ? » (liste FERMÉE de tournures, 5 langues,
//            jamais d'IA), l'article PROUVÉ en ligne, ni vendu ni réservé ; une réponse par conversation.
const RL_UNIQUES = ['offre', 'merci', 'avis', 'dispo'];
const RL_REGLES_DEFAUT = { livre: true, relais: true, offre: true, merci: false, avis: false, dispo: false };
// Le délai de chaque règle unique : unité, bornes, défaut (l'offre : 24 h après l'offre ou son acceptation).
// (21 déc., Julien : « une vente où on a accepté l'offre… quelques heures, au moins 12 heures ») : l'offre acceptée pas payée
// part au plus tôt 12 h après l'acceptation (12 h par défaut, 7 jours au plus) ; un ancien réglage sous 12 h revient au défaut.
const RL_DELAIS = { offre: { u: 'h', min: 12, max: 168, d: 12 }, merci: { u: 'h', min: 0, max: 72, d: 1 }, avis: { u: 'h', min: 0, max: 72, d: 2 }, dispo: { u: 'min', min: 1, max: 240, d: 10 } };
const RL_UNITE_MS = { h: 3600000, min: 60000 };
const RL_RECENT_MS = 30 * 864e5;    // une règle unique ne regarde jamais plus loin que 30 jours
const RL_LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const RL_GARDE = { mondialrelay: 5, vinted: 6, chronopost: 4 };   // = GARDE_PAR_TRANSPORTEUR (api/_lib/retrait-colis.js)
const RL_JOUR = 86400000;
const RL_MAX_ENVOIS = 2;            // une relance, puis une 2ᵉ s'il l'autorise : JAMAIS plus
const RL_TEXTE_MAX = 2000, RL_VERSIONS_MAX = 5;
// Les modèles proposés (il les remplace par les siens) : polis, courts, sans reproche.
const RL_MODELES_DEFAUT = {
  livre: {
    fr: ['Bonjour {pseudo}, j’espère que {article} te plaît ! Si tout est en ordre, pense à confirmer la commande sur Vinted (« Tout est OK »). Merci beaucoup et bonne journée !',
      'Coucou {pseudo} 🙂 Le colis est bien arrivé d’après Vinted. Quand tu as un moment, peux-tu confirmer la réception ? Merci, et n’hésite pas si tu as la moindre question.',
      'Bonjour {pseudo}, merci encore pour ton achat ! Si {article} te convient, il ne reste plus qu’à confirmer la commande sur Vinted. Belle journée !'],
    en: ['Hi {pseudo}, I hope you like {article}! If everything is fine, could you confirm the order on Vinted (“Everything is OK”)? Thanks a lot and have a nice day!',
      'Hello {pseudo} 🙂 Vinted says the parcel was delivered. When you have a moment, could you confirm you received it? Thanks, and let me know if you have any question.'],
    es: ['¡Hola {pseudo}! Espero que te guste {article}. Si todo está bien, ¿podrías confirmar el pedido en Vinted («Todo está bien»)? ¡Muchas gracias y buen día!',
      'Hola {pseudo} 🙂 Según Vinted el paquete ya se entregó. Cuando puedas, ¿confirmas la recepción? Gracias, y dime si tienes cualquier duda.'],
    it: ['Ciao {pseudo}, spero che {article} ti piaccia! Se è tutto a posto, potresti confermare l’ordine su Vinted («È tutto ok»)? Grazie mille e buona giornata!',
      'Ciao {pseudo} 🙂 Secondo Vinted il pacco è stato consegnato. Quando hai un momento, puoi confermare la ricezione? Grazie, e scrivimi per qualsiasi domanda.'],
    de: ['Hallo {pseudo}, ich hoffe, {article} gefällt dir! Wenn alles in Ordnung ist, bestätige bitte die Bestellung auf Vinted („Alles in Ordnung“). Vielen Dank und einen schönen Tag!',
      'Hallo {pseudo} 🙂 Laut Vinted wurde das Paket zugestellt. Wenn du kurz Zeit hast, bestätige bitte den Empfang. Danke, und melde dich gern bei Fragen.'],
  },
  relais: {
    fr: ['Bonjour {pseudo}, ton colis ({article}) t’attend au point relais. Pense à aller le chercher avant qu’il ne reparte. Merci et bonne journée !',
      'Coucou {pseudo} 🙂 Petit rappel : ta commande est arrivée au point relais{point}. N’oublie pas d’aller la récupérer, sinon elle me sera renvoyée. Merci !',
      'Bonjour {pseudo}, ta commande est disponible au point relais{point} avant le {date_limite}. Bonne journée !'],
    en: ['Hi {pseudo}, your parcel ({article}) is waiting for you at the pick-up point. Please collect it before it is sent back. Thanks and have a nice day!',
      'Hello {pseudo} 🙂 Just a reminder: your order has arrived at the pick-up point{point}. Don’t forget to collect it, otherwise it will be returned to me. Thanks!'],
    es: ['¡Hola {pseudo}! Tu paquete ({article}) te espera en el punto de recogida. Recuerda ir a buscarlo antes de que lo devuelvan. ¡Gracias y buen día!',
      'Hola {pseudo} 🙂 Un pequeño recordatorio: tu pedido ya está en el punto de recogida{point}. No olvides recogerlo, si no me lo devolverán. ¡Gracias!'],
    it: ['Ciao {pseudo}, il tuo pacco ({article}) ti aspetta al punto di ritiro. Ricordati di ritirarlo prima che venga rispedito. Grazie e buona giornata!',
      'Ciao {pseudo} 🙂 Un piccolo promemoria: il tuo ordine è arrivato al punto di ritiro{point}. Non dimenticare di ritirarlo, altrimenti tornerà a me. Grazie!'],
    de: ['Hallo {pseudo}, dein Paket ({article}) wartet im Paketshop auf dich. Bitte hol es ab, bevor es zurückgeschickt wird. Danke und einen schönen Tag!',
      'Hallo {pseudo} 🙂 Kleine Erinnerung: deine Bestellung ist im Paketshop{point} angekommen. Bitte vergiss nicht, sie abzuholen, sonst geht sie an mich zurück. Danke!'],
  },
  offre: {
    fr: ['Bonjour {pseudo}, l’offre sur {article} est toujours valable ; si vous achetez aujourd’hui, j’expédie rapidement. Belle journée !',
      'Bonjour {pseudo} 🙂 L’offre tient toujours. Si vous validez l’achat aujourd’hui, le colis part très vite. Bonne journée !',
      'Bonjour {pseudo}, petit message : l’offre est toujours valable, et j’expédie rapidement après l’achat. Merci !'],
    en: ['Hi {pseudo}, the offer on {article} is still valid; if you buy today, I will ship quickly. Have a nice day!',
      'Hello {pseudo} 🙂 The offer still stands. If you complete the purchase today, the parcel leaves very soon. Have a nice day!'],
    es: ['Hola {pseudo}, la oferta de {article} sigue siendo válida; si compras hoy, lo envío rápidamente. ¡Buen día!',
      'Hola {pseudo} 🙂 La oferta sigue en pie. Si completas la compra hoy, el paquete sale muy pronto. ¡Buen día!'],
    it: ['Ciao {pseudo}, l’offerta per {article} è ancora valida; se acquisti oggi, spedisco rapidamente. Buona giornata!',
      'Ciao {pseudo} 🙂 L’offerta è ancora valida. Se completi l’acquisto oggi, il pacco parte prestissimo. Buona giornata!'],
    de: ['Hallo {pseudo}, das Angebot für {article} gilt noch; wenn du heute kaufst, verschicke ich schnell. Einen schönen Tag!',
      'Hallo {pseudo} 🙂 Das Angebot steht noch. Wenn du heute kaufst, geht das Paket sehr bald raus. Einen schönen Tag!'],
  },
  merci: {
    fr: ['Bonjour {pseudo}, merci beaucoup pour votre achat ! Ravi que tout se soit bien passé. Si vous avez un moment, une évaluation m’aiderait beaucoup. Belle journée !',
      'Bonjour {pseudo} 🙂 Merci encore pour votre confiance ! Au plaisir, et n’hésitez pas à laisser une évaluation si tout vous convient.'],
    en: ['Hi {pseudo}, thank you very much for your purchase! Glad everything went well. If you have a moment, a review would help me a lot. Have a nice day!',
      'Hello {pseudo} 🙂 Thanks again for your trust! Feel free to leave a review if you are happy with it.'],
    es: ['Hola {pseudo}, ¡muchas gracias por tu compra! Me alegra que todo haya ido bien. Si tienes un momento, una valoración me ayudaría mucho. ¡Buen día!',
      'Hola {pseudo} 🙂 ¡Gracias de nuevo por tu confianza! No dudes en dejar una valoración si todo te convence.'],
    it: ['Ciao {pseudo}, grazie mille per l’acquisto! Sono contento che sia andato tutto bene. Se hai un momento, una recensione mi aiuterebbe molto. Buona giornata!',
      'Ciao {pseudo} 🙂 Grazie ancora per la fiducia! Lascia pure una recensione se sei soddisfatto.'],
    de: ['Hallo {pseudo}, vielen Dank für deinen Kauf! Schön, dass alles geklappt hat. Wenn du kurz Zeit hast, würde mir eine Bewertung sehr helfen. Einen schönen Tag!',
      'Hallo {pseudo} 🙂 Danke nochmals für dein Vertrauen! Über eine Bewertung freue ich mich, wenn alles passt.'],
  },
  avis: {
    fr: ['Acheteur au top, paiement rapide et échange parfait. Merci !', 'Très bonne transaction, merci beaucoup !', 'Super acheteur, je recommande !'],
    en: ['Great buyer, quick payment and perfect exchange. Thank you!', 'Very smooth transaction, thanks a lot!'],
    es: ['¡Comprador genial, pago rápido y trato perfecto. Gracias!', '¡Muy buena transacción, muchas gracias!'],
    it: ['Acquirente top, pagamento rapido e scambio perfetto. Grazie!', 'Ottima transazione, grazie mille!'],
    de: ['Super Käufer, schnelle Zahlung und perfekter Ablauf. Danke!', 'Sehr angenehme Abwicklung, vielen Dank!'],
  },
  dispo: {
    fr: ['Bonjour {pseudo}, oui, {article} est toujours disponible ! N’hésitez pas si vous avez une question.', 'Bonjour {pseudo} 🙂 Oui, toujours disponible. Je peux expédier rapidement après l’achat.'],
    en: ['Hi {pseudo}, yes, {article} is still available! Let me know if you have any question.', 'Hello {pseudo} 🙂 Yes, still available. I can ship quickly after the purchase.'],
    es: ['Hola {pseudo}, ¡sí, {article} sigue disponible! Dime si tienes cualquier duda.', 'Hola {pseudo} 🙂 Sí, sigue disponible. Puedo enviarlo rápido tras la compra.'],
    it: ['Ciao {pseudo}, sì, {article} è ancora disponibile! Scrivimi per qualsiasi domanda.', 'Ciao {pseudo} 🙂 Sì, ancora disponibile. Posso spedire subito dopo l’acquisto.'],
    de: ['Hallo {pseudo}, ja, {article} ist noch verfügbar! Melde dich gern bei Fragen.', 'Hallo {pseudo} 🙂 Ja, noch verfügbar. Ich kann nach dem Kauf schnell verschicken.'],
  },
};
// Ce qui PROUVE un litige / un retour : le statut lu de Vinted (liste ou transaction 430 / 440),
// un message d'état de Vinted dans le fil (« Problème après la livraison », « Retour… »), ou les
// mots de l'ACHETEUR dans ses derniers messages (5 langues). Un doute penche vers « litige » :
// une relance de trop sur un litige est la pire erreur ; une relance manquée ne coûte rien.
const RL_STATUT_LITIGE = /litige|r[ée]clamation|probl[èe]me|retour|retourn|rembours|annul|suspend|non\s+r[ée]clam|[ée]chou|[ée]chec|refus|issue|dispute|complaint|return/i;
const RL_MOTS_LITIGE = /probl[èe]me|abim|abîm|cass[ée]|d[ée]chir|tach[ée]|faux|fake|contrefa|pas\s+(?:la\s+bonne|conforme|re[çc]u|authentique)|jamais\s+re[çc]u|rembours|retour|litige|arnaque|escroc|damaged|broken|refund|not\s+(?:received|as\s+described)|scam|counterfeit|problema|reembolso|devoluci[óo]n|rimborso|reso|falso|rotto|kaputt|besch[äa]digt|r[üu]ckerstattung|zur[üu]ck|f[äa]lschung/i;
const RL_MOTS_LANGUE = {
  fr: /\b(bonjour|bonsoir|merci|je|vous|est|pour|avec|pas|colis|oui|salut|bien)\b/gi,
  en: /\b(hello|hi|thanks|thank|the|you|is|my|please|yes|got|parcel|item)\b/gi,
  es: /\b(hola|gracias|el|que|por|para|es|muy|s[ií]|pedido|paquete|buenas)\b/gi,
  it: /\b(ciao|grazie|il|che|per|sono|buongiorno|molto|pacco|ordine|s[ìi])\b/gi,
  de: /\b(hallo|danke|ich|und|ist|nicht|das|bitte|paket|ja|gut)\b/gi,
};
// Un instant de Vinted : chaîne ISO (« 2026-10-16T16:59:37+02:00 ») ou secondes / millisecondes.
function rlTs(v) {
  if (v == null || v === '') return null;
  const n = Number(v);
  if (Number.isFinite(n) && n > 0) return n < 1e12 ? n * 1000 : n;
  const t = Date.parse(String(v));
  return Number.isFinite(t) ? t : null;
}
const rlTitre = (m) => String((m && m.entity && (m.entity.title || m.entity.body)) || (m && m.title) || '');
const rlSous = (m) => String((m && m.entity && (m.entity.subtitle || m.entity.body)) || '');
const rlQuand = (m) => rlTs(m && (m.created_at_ts != null ? m.created_at_ts : m.entity && m.entity.created_at_ts));
// Les messages ÉCRITS (pas les messages d'état), du plus ancien au plus récent.
function rlEcrits(msgs) {
  return (Array.isArray(msgs) ? msgs : []).filter((m) => m && m.entity_type === 'message' && m.entity && m.entity.user_id != null)
    .map((m) => ({ de: String(m.entity.user_id), texte: String(m.entity.body || ''), at: rlQuand(m) }))
    .sort((a, b) => (a.at || 0) - (b.at || 0));
}
// (30 déc., Julien, photo : « Colis envoyé à l'acheteur. » · « Vérifie ta commande avant le 01 jan… » marqués « À répondre »)
// LE DERNIER MESSAGE EST DE VINTED ⇒ rien à répondre. D'abord les CHAMPS MACHINE du message : un type qui n'est ni un message
// écrit ni une offre (status_message, action_message, portal_message de l'équipe…), ou un message sans auteur (`user_id`
// absent) ; seulement quand rien de tout ça n'est lu (aperçu de la boîte), les tournures FERMÉES de Vinted, 5 langues.
const RL_SYSTEME_TXT = [
  'colis envoye a l acheteur', 'colis envoye', 'verifie ta commande', 'verifiez votre commande', 'ta commande a ete', 'votre commande a ete', 'ton colis a ete', 'votre colis a ete', 'commande finalisee', 'paiement recu', 'paiement effectue', 'laisse une evaluation', 'laisse un avis', 'bordereau d envoi', 'l equipe vinted', 'confirme que tout va bien', 'a ete expedie', 'a ete livre', 'a ete depose', 'offre acceptee', 'offre refusee', 'transaction annulee', 'commande annulee',
  'parcel sent to the buyer', 'parcel sent', 'check your order', 'your order has been', 'your parcel has been', 'order completed', 'payment received', 'leave a review', 'leave feedback', 'shipping label', 'the vinted team', 'has been shipped', 'has been delivered', 'offer accepted', 'offer declined', 'order cancelled', 'order canceled',
  'paquete enviado al comprador', 'paquete enviado', 'revisa tu pedido', 'comprueba tu pedido', 'tu pedido ha sido', 'tu paquete ha sido', 'pedido completado', 'pago recibido', 'deja una valoracion', 'etiqueta de envio', 'el equipo de vinted', 'ha sido enviado', 'ha sido entregado', 'oferta aceptada', 'pedido cancelado',
  'pacco spedito all acquirente', 'pacco spedito', 'controlla il tuo ordine', 'il tuo ordine e stato', 'il tuo pacco e stato', 'ordine completato', 'pagamento ricevuto', 'lascia una recensione', 'etichetta di spedizione', 'il team di vinted', 'e stato spedito', 'e stato consegnato', 'offerta accettata', 'ordine annullato',
  'paket an den kaufer gesendet', 'paket versendet', 'prufe deine bestellung', 'uberprufe deine bestellung', 'deine bestellung wurde', 'dein paket wurde', 'bestellung abgeschlossen', 'zahlung erhalten', 'hinterlasse eine bewertung', 'versandetikett', 'das vinted team', 'wurde versendet', 'wurde zugestellt', 'angebot angenommen', 'bestellung storniert',
];
const RL_TYPES_ECRITS = ['message', 'offer_message', 'offer_request_message'];
// Un message de Vinted, par ses champs : true · false · null (pas su : rien de lisible).
function rlEstSysteme(m) {
  if (!m || typeof m !== 'object') return null;
  const t = String(m.entity_type || '');
  if (!t) return null;
  if (!RL_TYPES_ECRITS.includes(t)) return true;
  if (t === 'message') return !(m.entity && m.entity.user_id != null && String(m.entity.user_id) !== '');
  return false;
}
// L'aperçu (texte seul, aucun champ machine) : il COMMENCE par une tournure FERMÉE de Vinted (un acheteur commence par « Bonjour »…).
function rlTexteSysteme(texte) {
  const n = ' ' + String(texte == null ? '' : texte).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`´]/g, ' ').replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  return n.trim() !== '' && RL_SYSTEME_TXT.some((p) => n.startsWith(' ' + p + ' '));
}
// Le DERNIER élément du fil (par sa date, à égalité l'ordre du fil) est-il de Vinted ? true · false · null (fil vide / pas su).
function rlDernierSysteme(msgs) {
  const l = Array.isArray(msgs) ? msgs : [];
  let d = null, dAt = -Infinity;
  l.forEach((m) => { if (!m || typeof m !== 'object' || !m.entity_type) return; const at = rlQuand(m); const v = at == null ? -Infinity : at; if (v >= dAt) { d = m; dAt = v; } });
  return d ? rlEstSysteme(d) : null;
}
// LITIGE / RETOUR PROUVÉ (jamais déduit d'une absence) : { oui, raison }.
function rlLitige({ statut, txStatus, msgs, opp } = {}) {
  if (RL_STATUT_LITIGE.test(String(statut || ''))) return { oui: true, raison: 'statut' };
  if ([430, 440].includes(Number(txStatus))) return { oui: true, raison: 'transaction' };
  for (const m of Array.isArray(msgs) ? msgs : []) {
    if (!m || m.entity_type !== 'status_message') continue;
    if (/probl[èe]me|litige|retour|retourn|rembours|annul|issue|dispute|return|refund/i.test(rlTitre(m))) return { oui: true, raison: 'vinted' };
  }
  const o = opp == null ? '' : String(opp);
  const siens = rlEcrits(msgs).filter((m) => o && m.de === o).slice(-3);
  if (siens.some((m) => RL_MOTS_LITIGE.test(m.texte))) return { oui: true, raison: 'mots' };
  return { oui: false, raison: '' };
}
// OÙ EN EST LA VENTE (prouvé) : { motif: 'livre' | 'relais' | null, depuis, preuve, litige, fini, raison }.
// `v` = { statut (liste des ventes), tus, txStatus, complete, auRelais (règle `isAtRelayStatus` sur
// `statut`), msgs (fil), opp, vu: { livre, relais } (1re fois vu par l'extension, ms) }.
function rlEtatVente(v) {
  const x = v && typeof v === 'object' ? v : {};
  const st = String(x.statut || ''), tus = String(x.tus || '').toLowerCase();
  const out = { motif: null, depuis: null, preuve: '', litige: false, fini: false, raison: '' };
  if (!st) { out.raison = 'pas-une-vente'; return out; }   // une conversation n'est pas une vente (§5)
  const l = rlLitige({ statut: st, txStatus: x.txStatus, msgs: x.msgs, opp: x.opp });
  if (l.oui) { out.litige = true; out.raison = 'litige-' + l.raison; return out; }
  if (/finalis/i.test(st) || tus === 'completed' || tus === 'failed' || Number(x.txStatus) === 450 || x.complete === true) { out.fini = true; out.raison = 'finie'; return out; }
  const msgs = Array.isArray(x.msgs) ? x.msgs : [];
  const dernier = (re, sous) => { let t = null; for (const m of msgs) { if (!m || m.entity_type !== 'action_message') continue; if (!re.test(rlTitre(m)) || (sous && !sous.test(rlSous(m)))) continue; const q = rlQuand(m); if (q != null && (t == null || q > t)) t = q; } return t; };
  const tLivre = dernier(/^\s*commande\s+livr[ée]e/i, null);
  const tRelais = dernier(/colis\s+est\s+arriv/i, /point\s+relais|bureau\s+de\s+poste|casier|consigne|locker|point\s+de\s+retrait/i);
  const vu = x.vu && typeof x.vu === 'object' ? x.vu : {};
  if (/commande\s+livr[ée]e/i.test(st)) {
    out.motif = 'livre';
    if (tLivre != null) { out.depuis = tLivre; out.preuve = 'fil'; } else if (rlTs(vu.livre) != null) { out.depuis = rlTs(vu.livre); out.preuve = 'vu'; }
    return out;
  }
  if (x.auRelais === true) {
    out.motif = 'relais';
    if (tRelais != null && !(tLivre != null && tLivre >= tRelais)) { out.depuis = tRelais; out.preuve = 'fil'; } else if (rlTs(vu.relais) != null) { out.depuis = rlTs(vu.relais); out.preuve = 'vu'; }
    return out;
  }
  out.raison = 'ni-livree-ni-au-point';
  return out;
}
// Le réglage des relances, toujours complet (la section `relances` de <reglages-auto-ligne>).
function rlReglage(r) {
  const o = r && typeof r === 'object' ? r : {};
  const ent = (v, a, b, d) => { const n = Number(v); return Number.isInteger(n) && n >= a && n <= b ? n : d; };
  // (19 déc.) une case par règle (`regles`), un « automatique » par règle (`auto`, éteint par défaut ; l'ancien `actif`
  // vaut pour « livrée » et « au point relais », comme avant), le délai des règles uniques (`delais`) et le moment où
  // chaque automatique a été allumé (`allumeLe` : l'automatique n'écrit jamais pour ce qui est arrivé AVANT).
  const r0 = o.regles && typeof o.regles === 'object' ? o.regles : {}, a0 = o.auto && typeof o.auto === 'object' ? o.auto : {};
  const d0 = o.delais && typeof o.delais === 'object' ? o.delais : {}, al0 = o.allumeLe && typeof o.allumeLe === 'object' ? o.allumeLe : {};
  const regles = {}, auto = {}, delais = {}, allumeLe = {};
  for (const m of RL_MOTIFS) {
    regles[m] = typeof r0[m] === 'boolean' ? r0[m] : RL_REGLES_DEFAUT[m];
    auto[m] = typeof a0[m] === 'boolean' ? a0[m] : (m === 'livre' || m === 'relais') ? o.actif === true : false;
    const n = Number(al0[m]); if (Number.isFinite(n) && n > 0) allumeLe[m] = n;
  }
  for (const m of RL_UNIQUES) delais[m] = ent(d0[m], RL_DELAIS[m].min, RL_DELAIS[m].max, RL_DELAIS[m].d);
  const actif = RL_MOTIFS.some((m) => regles[m] && auto[m]);
  // (21 déc.) les CONDITIONS de l'offre acceptée pas payée : la note minimale de l'acheteur (en dixièmes d'étoile, 0 = aucune ;
  // une note pas lue avec une condition posée ⇒ jamais) et « pas sur un compte précieux » (oui par défaut).
  return { actif, livreJours: ent(o.livreJours, 1, 14, 2), relaisJours: ent(o.relaisJours, 1, 14, 3), deuxieme: o.deuxieme === true, regles, auto, delais, allumeLe, modeles: o.modeles && typeof o.modeles === 'object' ? o.modeles : {},
    offreNoteMin: ent(o.offreNoteMin, 0, 50, 0), offrePrecieux: o.offrePrecieux !== false };
}
// Le délai d'une règle, en millisecondes.
function rlDelaiMs(R, motif) {
  if (motif === 'livre') return R.livreJours * RL_JOUR;
  if (motif === 'relais') return R.relaisJours * RL_JOUR;
  const d = RL_DELAIS[motif]; return d ? R.delais[motif] * RL_UNITE_MS[d.u] : null;
}
// L'AUTOMATIQUE peut-il partir pour cette ligne ? Sa règle allumée ET son automatique ; pour une règle unique, l'événement
// est arrivé APRÈS l'allumage de l'automatique (jamais aux acheteurs du passé).
function rlAutoPermis(ligne, reglage) {
  const R = rlReglage(reglage), m = ligne && ligne.motif;
  if (!RL_MOTIFS.includes(m) || !R.regles[m] || !R.auto[m]) return false;
  if (!(ligne.eligible && ligne.eligible.ok)) return false;
  if (RL_UNIQUES.includes(m)) { const a = R.allumeLe[m]; if (!(a > 0) || !(Number(ligne.depuis) >= a)) return false; }
  return true;
}
// ÉLIGIBLE ? `envois` = les instants des relances DÉJÀ parties (ou notées « en vol ») pour CETTE commande et CE motif,
// le rappel « 24 h après l'arrivée au relais » de l'après-vente compris (sans doublon). Rend { ok, rang, raison, jours, seuil }.
function rlEligible({ etat, reglage, envois, maintenant } = {}) {
  const t = Number.isFinite(maintenant) ? maintenant : Date.now();
  const R = rlReglage(reglage);
  const e = etat || {};
  const res = (ok, raison, plus) => Object.assign({ ok, raison, rang: 0, jours: null, seuil: null }, plus || {});
  if (e.litige) return res(false, 'litige');
  if (RL_UNIQUES.includes(e.motif)) {
    // Les règles UNIQUES (19 déc.) : une seule, jamais une 2ᵉ ; « pas su » ⇒ jamais.
    if (!R.regles[e.motif]) return res(false, 'regle-eteinte');
    const sMs = rlDelaiMs(R, e.motif);
    if (!Number.isFinite(e.depuis) || e.depuis <= 0 || e.depuis > t) return res(false, 'depuis-pas-su');
    if (t - e.depuis > RL_RECENT_MS) return res(false, 'trop-vieux');
    const l = (Array.isArray(envois) ? envois : []).map(Number).filter((x) => Number.isFinite(x) && x > 0);
    if (l.length) return res(false, 'deja');
    if (t - e.depuis < sMs) return res(false, 'trop-tot', { quand: e.depuis + sMs });
    // « Pas acheté », « toujours en ligne » : PROUVÉ par une lecture faite APRÈS le délai (jamais devinée).
    if (e.motif === 'offre' && !(Number(e.relu) >= e.depuis + sMs)) return res(false, 'relire');
    // (21 déc.) SA note minimale : la note LUE de l'acheteur (0 à 5) ; pas lue ⇒ jamais (« pas su » ne vaut pas « oui »).
    if (e.motif === 'offre' && R.offreNoteMin > 0) { const n = Number(e.note); if (e.note == null || e.note === '' || !Number.isFinite(n)) return res(false, 'note-pas-su'); if (n * 10 < R.offreNoteMin) return res(false, 'note-basse'); }
    if (e.motif === 'merci' && e.facture !== false) return res(false, e.facture === true ? 'facture' : 'facture-pas-su');
    return res(true, '', { rang: 1 });
  }
  if (e.fini) return res(false, 'finie');
  if (!RL_MOTIFS.includes(e.motif)) return res(false, 'pas-de-motif');
  if (R.regles[e.motif] === false) return res(false, 'regle-eteinte');
  const seuil = e.motif === 'livre' ? R.livreJours : R.relaisJours;
  if (!Number.isFinite(e.depuis) || e.depuis <= 0 || e.depuis > t) return res(false, 'depuis-pas-su', { seuil });
  const jours = Math.floor((t - e.depuis) / RL_JOUR);
  const l = (Array.isArray(envois) ? envois : []).map(Number).filter((x) => Number.isFinite(x) && x > 0).sort((a, b) => a - b);
  if (l.length >= RL_MAX_ENVOIS) return res(false, 'deja-deux', { jours, seuil });
  if (t - e.depuis < seuil * RL_JOUR) return res(false, 'trop-tot', { jours, seuil });
  if (l.length === 0) return res(true, '', { rang: 1, jours, seuil });
  if (!R.deuxieme) return res(false, 'deja', { jours, seuil });
  if (t - l[l.length - 1] < seuil * RL_JOUR) return res(false, 'trop-tot-2', { jours, seuil });
  return res(true, '', { rang: 2, jours, seuil });
}
// ══ 19 déc. — LES ÉTATS DES RÈGLES UNIQUES (prouvés, jamais déduits d'une absence) ══════════════════════════
// Forme MESURÉE sur sa base (lecture seule, 19 déc.) : l'offre du VENDEUR est un `offer_message` (user_id = lui, `current`,
// ni statut ni identifiant d'offre : l'identité est le message `id`) ; l'offre de l'ACHETEUR est un `offer_request_message`
// (status 10 en attente · 20 acceptée · 30 refusée · 40 annulée, `current`) ; la transaction de la conversation est à 1
// tant que rien n'est acheté (230 = payée, 500 = close).
// `c` = { msgs, opp, moi, txStatus, cap (heure de la lecture du fil, ms), vendue (true | false | null), article
// ('en_vente' | 'vendue' | 'reservee' | … | 'pas_su'), statut, vuAcc (21 déc. : 1re lecture du fil montrant l'offre acceptée, ms) }
// → { motif: 'offre' | null, depuis, relu, cle, prix, sorte, raison }.
function rlEtatOffre(c) {
  const x = c && typeof c === 'object' ? c : {};
  const out = { motif: null, depuis: null, relu: null, cle: '', prix: null, sorte: '', raison: '' };
  const fin = (r) => Object.assign(out, { raison: r });
  if (!Array.isArray(x.msgs)) return fin('pas-lu');
  const opp = x.opp == null ? '' : String(x.opp), moi = x.moi == null ? '' : String(x.moi);
  if (!opp || !moi) return fin('pas-su');
  let i0 = -1;
  x.msgs.forEach((m, i) => { if (m && (m.entity_type === 'offer_message' || m.entity_type === 'offer_request_message')) i0 = i; });
  if (i0 < 0) return fin('sans-offre');
  const m = x.msgs[i0], e = m.entity || {}, de = String(e.user_id == null ? '' : e.user_id);
  if (e.current === false) return fin('plus-courante');
  if (de === opp) {
    if (!(m.entity_type === 'offer_request_message' && (Number(e.status) === 20 || /accept/i.test(String(e.status_title || ''))))) return fin('offre-acheteur');   // en attente : à LUI de répondre ; refusée : la relance des offres
    out.sorte = 'acceptee';
  } else if (de === moi) {
    if (m.entity_type === 'offer_request_message' && ![10, 20].includes(Number(e.status))) return fin('offre-close');
    out.sorte = 'vendeur';
  } else return fin('pas-su');
  const tAcc = out.sorte === 'acceptee' ? rlTs(e.status_updated_at_ts != null ? e.status_updated_at_ts : e.accepted_at_ts) : null;
  // (21 déc.) L'OFFRE ACCEPTÉE se compte depuis l'ACCEPTATION, jamais depuis l'offre (plus ancienne : la relance partirait trop
  // tôt). L'heure lue de l'acceptation, sinon la PREMIÈRE lecture du fil qui la montre acceptée (`vuAcc` : l'acceptation est
  // forcément d'avant, le délai compté de là n'est jamais trop court) ; ni l'une ni l'autre ⇒ on attend, rien ne part.
  if (out.sorte === 'acceptee') { const va = rlTs(x.vuAcc); out.depuis = tAcc != null ? tAcc : va; out.preuveAcc = tAcc != null ? 'lue' : va != null ? 'vue' : ''; if (out.depuis == null) return fin('acceptation-pas-sure'); }
  else out.depuis = rlQuand(m);
  if (out.depuis == null) return fin('depuis-pas-su');
  out.cle = /^[1-9]\d{0,19}$/.test(String(m.id == null ? '' : m.id)) ? 'm' + m.id : '';
  if (!out.cle) return fin('pas-su');
  const p = Number(e.price && typeof e.price === 'object' ? e.price.amount : e.price); out.prix = Number.isFinite(p) && p > 0 ? p : null;
  // Il a déjà écrit après l'offre (à la main, ou VRM depuis un autre navigateur) : jamais une relance de plus.
  if (rlEcrits(x.msgs).some((w) => w.de === moi && w.at != null && w.at > out.depuis)) return fin('deja-ecrit');
  if (rlLitige({ statut: x.statut, txStatus: x.txStatus, msgs: x.msgs, opp }).oui) { out.litige = true; return fin('litige'); }
  if (Number(x.txStatus) !== 1) return fin(Number(x.txStatus) === 230 ? 'achetee' : 'transaction-' + (x.txStatus == null ? 'pas-su' : String(x.txStatus)));
  if (x.vendue !== false) return fin(x.vendue === true ? 'vendue' : 'vente-pas-su');
  if (x.article !== 'en_vente') return fin('article-' + String(x.article || 'pas_su'));
  out.relu = rlTs(x.cap);
  out.motif = 'offre';
  return out;
}
// UNE VENTE FINIE (merci, avis) : `v` = { statut (liste des ventes), txStatus, prouvee (<preuve-vente-regle>), litige, msgs, opp,
// vu: { fin } } → { fini, depuis, preuve, litige, raison }. Finalisée = 450 ou « Commande finalisée » (§5) ; annulée,
// remboursée, retour, litige ⇒ jamais ; « pas su » ⇒ jamais.
function rlEtatFin(v) {
  const x = v && typeof v === 'object' ? v : {};
  const st = String(x.statut || '');
  const out = { fini: false, depuis: null, preuve: '', litige: false, raison: '' };
  if (!st && x.txStatus == null) return Object.assign(out, { raison: 'pas-une-vente' });
  if (x.prouvee !== true) return Object.assign(out, { raison: 'pas-prouvee' });
  if (x.litige === true || rlLitige({ statut: st, txStatus: x.txStatus, msgs: x.msgs, opp: x.opp }).oui) return Object.assign(out, { litige: true, raison: 'litige' });
  if (!(Number(x.txStatus) === 450 || /finalis/i.test(st))) return Object.assign(out, { raison: 'pas-finie' });
  out.fini = true;
  let t = null;
  for (const m of Array.isArray(x.msgs) ? x.msgs : []) { if (!m || !['action_message', 'status_message'].includes(m.entity_type) || !/finalis/i.test(rlTitre(m))) continue; const q = rlQuand(m); if (q != null && (t == null || q > t)) t = q; }
  const vu = x.vu && typeof x.vu === 'object' ? rlTs(x.vu.fin) : null;
  if (t != null) { out.depuis = t; out.preuve = 'fil'; } else if (vu != null) { out.depuis = vu; out.preuve = 'vu'; } else out.raison = 'depuis-pas-su';
  return out;
}
// « TOUJOURS DISPONIBLE ? » — une liste FERMÉE de tournures (texte sans accents, en minuscules), aucune IA. Une question
// qui parle AUSSI d'autre chose (prix, taille, lot, échange, photos, envoi, état, authenticité) n'est PAS reconnue : elle
// attend SA réponse. Trop longue (> 120 signes) ⇒ pas reconnue non plus.
const RL_DISPO = {
  fr: ['toujours dispo', 'toujours disponible', 'encore dispo', 'encore disponible', 'est ce dispo', 'est ce disponible', 'c est dispo', 'c est disponible', 'est il dispo', 'est elle dispo', 'est il disponible', 'est elle disponible', 'est il encore dispo', 'est elle encore dispo', 'est il toujours dispo', 'est elle toujours dispo', 'toujours en vente', 'encore en vente', 'dispo ?', 'disponible ?'],
  en: ['still available', 'is it available', 'is this available', 'is it still available', 'is this still available', 'still for sale', 'do you still have it', 'available ?'],
  es: ['sigue disponible', 'aun disponible', 'todavia disponible', 'esta disponible', 'sigue a la venta', 'disponible ?'],
  it: ['ancora disponibile', 'e ancora disponibile', 'e disponibile', 'ancora in vendita', 'disponibile ?'],
  de: ['noch verfugbar', 'noch da', 'noch zu haben', 'noch erhaltlich', 'ist es noch verfugbar', 'verfugbar ?'],
};
const RL_DISPO_AUTRE = /\b(prix|price|precio|prezzo|preis|taille|tailles|pointure|size|talla|taglia|grosse|lot|bundle|echange|exchange|tausch|scambio|cambio|photo|photos|foto|fotos|envoi|envoyer|shipping|livraison|envio|spedizione|versand|dernier|negoci|reduc|rabais|baisse|offre|offer|oferta|offerta|angebot|authentique|authentic|vrai|fake|real|original|etat|condition|zustand|defaut|mesure|measure|cm|euros?|€)\b/;
function rlNorm(t) { return String(t == null ? '' : t).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`´]/g, ' ').replace(/\?/g, ' ? ').replace(/[^a-z0-9?€]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function rlEstDispo(texte) {
  const n = rlNorm(texte);
  if (!n || n.length > 120 || RL_DISPO_AUTRE.test(n)) return null;
  const b = ' ' + n + ' ';
  // Les tournures propres à une langue d'abord, puis le mot seul suivi de « ? » (« disponible ? » se dit en fr et en es).
  for (const generique of [false, true]) for (const lg of RL_LANGUES) for (const p of RL_DISPO[lg]) if (p.endsWith('?') === generique && b.includes(' ' + p + ' ')) return lg;
  return null;
}
// `c` = { msgs, opp, moi, txStatus, cap, article } → { motif: 'dispo' | null, depuis, cle, langue, raison }.
function rlEtatDispo(c) {
  const x = c && typeof c === 'object' ? c : {};
  const out = { motif: null, depuis: null, cle: '', langue: null, raison: '' };
  if (!Array.isArray(x.msgs)) return Object.assign(out, { raison: 'pas-lu' });
  const opp = x.opp == null ? '' : String(x.opp), moi = x.moi == null ? '' : String(x.moi);
  if (!opp || !moi) return Object.assign(out, { raison: 'pas-su' });
  const ecr = rlEcrits(x.msgs), der = ecr[ecr.length - 1];
  if (!der || der.de !== opp) return Object.assign(out, { raison: der ? 'deja-repondu' : 'sans-message' });
  const lg = rlEstDispo(der.texte);
  if (!lg) return Object.assign(out, { raison: 'pas-la-question' });
  if (der.at == null) return Object.assign(out, { raison: 'depuis-pas-su' });
  if (rlLitige({ txStatus: x.txStatus, msgs: x.msgs, opp }).oui) return Object.assign(out, { raison: 'litige', litige: true });
  if (Number(x.txStatus) !== 1) return Object.assign(out, { raison: 'transaction-' + (x.txStatus == null ? 'pas-su' : String(x.txStatus)) });
  if (x.article !== 'en_vente') return Object.assign(out, { raison: 'article-' + String(x.article || 'pas_su') });
  return Object.assign(out, { motif: 'dispo', depuis: der.at, langue: lg });
}
// LE COMPTE EST-IL PRO ? Les données de VRM seulement (le profil Vinted lu : `business`, rangé par l'extension dans
// `panel_comptes_etat`) — jamais deviné. true · false · null (pas su ⇒ traité en particulier, et c'est dit).
function rlComptePro(pro) { return pro === true || pro === 'true' ? true : pro === false || pro === 'false' ? false : null; }
// CE QUI RESTE DE LA GARDE : une date LUE gagne ; sinon l'arrivée + la garde mesurée de SON transporteur (estimée) ;
// transporteur inconnu ou arrivée inconnue ⇒ null (« pas su », jamais la garde d'un autre).
function rlLimite({ depuis, transporteur, limiteLue, maintenant } = {}) {
  const t = Number.isFinite(maintenant) ? maintenant : Date.now();
  const lue = rlTs(limiteLue);
  if (lue != null) return { at: lue, reste: Math.ceil((lue - t) / RL_JOUR), estimee: false };
  const g = RL_GARDE[String(transporteur || '').toLowerCase().trim()];
  if (!Number.isFinite(g) || !Number.isFinite(depuis) || depuis <= 0) return null;
  const at = depuis + g * RL_JOUR;
  return { at, reste: Math.ceil((at - t) / RL_JOUR), estimee: true, garde: g };
}
// La langue de la conversation : les messages de L'ACHETEUR (mots courants des 5 langues). Pas assez ⇒ null.
function rlLangue(msgs, opp) {
  const o = opp == null ? '' : String(opp);
  const texte = rlEcrits(msgs).filter((m) => o && m.de === o).map((m) => m.texte).join(' ').slice(0, 4000);
  if (!texte.trim()) return null;
  const sc = RL_LANGUES.map((k) => [k, (texte.match(RL_MOTS_LANGUE[k]) || []).length]).sort((a, b) => b[1] - a[1]);
  return sc[0][1] >= 2 && sc[0][1] > sc[1][1] ? sc[0][0] : null;
}
// Les versions de SES modèles pour un motif et une langue (les siennes d'abord, sinon celles proposées).
function rlVersions(modeles, motif, langue) {
  const m = modeles && typeof modeles === 'object' ? modeles[motif] : null;
  const siennes = m && typeof m === 'object' && Array.isArray(m[langue]) ? m[langue].filter((x) => typeof x === 'string' && x.trim() && x.length <= RL_TEXTE_MAX).slice(0, RL_VERSIONS_MAX) : [];
  if (siennes.length) return { versions: siennes, siennes: true };
  return { versions: ((RL_MODELES_DEFAUT[motif] || {})[langue] || []).slice(), siennes: false };
}
// LE MESSAGE PRÊT : une version tirée au hasard (jamais la même que la dernière fois), variables remplacées par ce
// qui est SU. Une version qui demande une variable pas sue est écartée ({pseudo} : retiré poliment ; {point} : retiré
// avec sa virgule ; {date_limite} : seulement une date LUE). Rend { texte, n, langue } ou { texte: null, raison }.
function rlTexte({ modeles, motif, langue, vars, derniere, hasard } = {}) {
  const L = RL_LANGUES.includes(langue) ? langue : 'fr';
  const { versions } = rlVersions(modeles, motif, L);
  const V = vars && typeof vars === 'object' ? vars : {};
  const su = (k) => typeof V[k] === 'string' && V[k].trim() !== '';
  const possibles = versions.map((x, i) => ({ x, n: i + 1 })).filter(({ x }) => !/\{date_limite\}/.test(x) || su('date_limite')).filter(({ x }) => !/\{article\}/.test(x) || su('article')).filter(({ x }) => !/\{prix\}/.test(x) || su('prix'));
  if (!possibles.length) return { texte: null, raison: 'variable-pas-sue' };
  const h = typeof hasard === 'function' ? hasard : Math.random;
  const autres = possibles.length > 1 ? possibles.filter((p) => p.n !== Number(derniere)) : possibles;
  const p = autres[Math.min(autres.length - 1, Math.floor(h() * autres.length))];
  let s = p.x;
  s = s.replace(/\{pseudo\}/g, su('pseudo') ? V.pseudo.trim() : '').replace(/\{article\}/g, su('article') ? V.article.trim() : '')
    .replace(/\{prix\}/g, su('prix') ? V.prix.trim() : '').replace(/\{point\}/g, su('point') ? ' ' + V.point.trim() : '').replace(/\{date_limite\}/g, su('date_limite') ? V.date_limite.trim() : '');
  s = s.replace(/\s+([,.])/g, '$1').replace(/^(Bonjour|Coucou|Hi|Hello|Hola|Ciao|Hallo)\s*,/i, '$1,').replace(/\s{2,}/g, ' ').trim().slice(0, RL_TEXTE_MAX);
  return s ? { texte: s, n: p.n, langue: L } : { texte: null, raison: 'vide' };
}
// ══ 48 — LE TRI D'UNE CONVERSATION (lecture seule) ══════════════════════════
// `c` = { conv, msgs (fil rangé ; absent ⇒ pas lu), opp, uid, txStatus, complete, offre (règle
// `derniereOffreEnAttente`, calculée par l'appelant), venteStatut, auRelais }.
// Rend { groupe: 'repondre'|'offre'|'litige'|'attente'|'traite'|'passu', urgent, raison, at }.
// Les urgentes : litige, offre en attente, colis au point relais (la raison le dit).
const RL_GROUPES = ['repondre', 'offre', 'litige', 'attente', 'traite', 'passu'];
function rlClasser(c, maintenant) {
  const x = c && typeof c === 'object' ? c : {};
  const t = Number.isFinite(maintenant) ? maintenant : Date.now();
  if (!Array.isArray(x.msgs)) return { groupe: 'passu', urgent: false, raison: 'pas-lu', at: null };
  const opp = x.opp == null ? '' : String(x.opp), moi = x.uid == null ? '' : String(x.uid);
  const ecrits = rlEcrits(x.msgs);
  const der = ecrits.length ? ecrits[ecrits.length - 1] : null;
  const l = rlLitige({ statut: x.venteStatut, txStatus: x.txStatus, msgs: x.msgs, opp });
  const fini = Number(x.txStatus) === 450 || x.complete === true || /finalis/i.test(String(x.venteStatut || ''));
  const auPoint = x.auRelais === true && !fini;
  if (l.oui && !(fini && l.raison === 'mots')) return { groupe: 'litige', urgent: true, raison: 'litige-' + l.raison, at: der ? der.at : null };
  if (x.offre && x.offre.oid) {
    let at = null; for (const m of x.msgs) if (m && m.entity_type === 'offer_request_message' && m.entity && String(m.entity.offer_request_id) === String(x.offre.oid)) at = rlQuand(m);
    return { groupe: 'offre', urgent: true, raison: 'offre', prix: Number(x.offre.prix) || null, at, heures: at != null ? Math.max(0, Math.floor((t - at) / 3600000)) : null };
  }
  // (30 déc.) le dernier message est de Vinted (colis envoyé, commande à vérifier, paiement, avis…) : rien à répondre.
  if (der && opp && der.de === opp && rlDernierSysteme(x.msgs) !== true) return { groupe: 'repondre', urgent: auPoint, raison: auPoint ? 'colis-point' : 'message', at: der.at };
  if (fini) return { groupe: 'traite', urgent: false, raison: 'finie', at: der ? der.at : null };
  if (der && moi && der.de === moi) return { groupe: 'attente', urgent: auPoint, raison: auPoint ? 'colis-point' : 'ta-reponse', at: der.at };
  if (auPoint) return { groupe: 'attente', urgent: true, raison: 'colis-point', at: null };
  return { groupe: 'traite', urgent: false, raison: 'rien-a-faire', at: der ? der.at : null };
}
// Ordre : urgentes d'abord, puis du plus récent ; compteur par groupe.
function rlTrier(lignes) {
  const l = (Array.isArray(lignes) ? lignes : []).slice().sort((a, b) => (b.urgent === true) - (a.urgent === true) || (Number(b.at) || 0) - (Number(a.at) || 0));
  const compte = Object.fromEntries(RL_GROUPES.map((g) => [g, 0]));
  for (const x of l) if (compte[x.groupe] != null) compte[x.groupe]++;
  return { lignes: l, compte };
}
// </relances-regle>

export { RL_UNIQUES, RL_REGLES_DEFAUT, RL_DELAIS, RL_DISPO, rlDelaiMs, rlAutoPermis, rlEtatOffre, rlEtatFin, rlEstDispo, rlEtatDispo, rlComptePro, RL_MOTIFS, RL_LANGUES, RL_GARDE, RL_MAX_ENVOIS, RL_MODELES_DEFAUT, RL_GROUPES, rlTs, rlLitige, rlEtatVente, rlReglage, rlEligible, rlLimite, rlLangue, rlVersions, rlTexte, rlClasser, rlTrier, rlEstSysteme, rlTexteSysteme, rlDernierSysteme, RL_SYSTEME_TXT };
