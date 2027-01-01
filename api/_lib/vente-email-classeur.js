// ─────────────────────────────────────────────────────────────────────────────
// RECONNAÎTRE UN E-MAIL DE VENTE SANS DÉPENDRE DE SON GABARIT (10 déc. 2026)
//
// Julien (10 déc.) : « J'ai une vente sur Vestiaire Collective. Je n'ai pas encore chargé
// l'extension dessus, mais je veux déjà que tu puisses lire le mail de la vente. […] ça ne
// sert à rien que je t'envoie le modèle du mail, il est sûrement amené à changer […] Tu
// dois faire quelque chose de vraiment intelligent qui reconnaît le mail de la vente.
// Fais pareil pour Leboncoin, pareil pour eBay. »
//
// ⇒ Aucun gabarit. Un FAISCEAU d'indices indépendants de la mise en page, chacun lu sur
//   le texte nettoyé (balises, entités, tableaux retirés) ou sur des choses plus stables
//   que le texte (le domaine d'expédition, le CHEMIN d'un lien, les données structurées) :
//     · l'EXPÉDITEUR : domaine EXACT de la plateforme (ou relais « Masquer mon adresse »
//       d'Apple de la forme exacte), signature DKIM/DMARC quand l'en-tête est transmis ;
//       un nom affiché ou un domaine qui IMITE la plateforme ⇒ jamais une vente ;
//     · le SUJET d'abord (la règle de la maison, CLAUDE.md §5), en cinq langues ;
//       le corps seulement s'il ne désigne rien, phrase par phrase (une condition
//       « si … », un futur « sera annulée » ne constatent rien) ;
//     · l'IDENTITÉ : n° de commande au format de la plateforme ou derrière son libellé,
//       identifiant d'annonce lu dans le CHEMIN d'un lien du site, `orderNumber` des
//       données schema.org (JSON-LD / microdonnées) — deux valeurs différentes ⇒ aucune ;
//     · un montant en devise derrière un libellé (net / prix / total), une date limite.
//   Trois issues : `sure` (rangée comme une vente), `probable` (montrée « à confirmer »,
//   hors de tout total), `inconnu` (gardé entier, jamais jeté) — et `exclu` pour ce qui
//   n'est PAS une vente (offre, « aime », mise en vente, marketing, message, achat, faux
//   expéditeur) : chacun nommé à part.
//
// Règles de la maison tenues ici :
//   · l'expéditeur ne choisit que la LECTURE ; le vendeur est décidé avant, par l'adresse
//     de RÉCEPTION (§5) ;
//   · l'identité n'est JAMAIS le titre (§5) : le titre n'est qu'un libellé d'affichage ;
//   · chaque champ est facultatif : « pas su » (`null` / '') plutôt qu'un faux ;
//   · aucune IA, aucune clé (§2.9) : des règles et un score.
// Pur : aucune lecture, aucune écriture. Banc : scripts/audit-ventes-email-plateformes.cjs
// (exécute la vraie route avec des e-mails INVENTÉS).
// ─────────────────────────────────────────────────────────────────────────────
import { lireAuthentification, relaisAppleAutorise } from './expediteur-authentifie.js';
import { anneeProche } from './vestiaire-email.js';

const str = (v) => String(v == null ? '' : v);

// ── LES PLATEFORMES : domaines EXACTS (sous-domaines permis) ────────────────
const TLD_EBAY = ['com', 'fr', 'de', 'it', 'es', 'be', 'nl', 'at', 'ch', 'ie', 'co.uk', 'com.au', 'ca', 'pl'];
const TLD_VINTED = ['fr', 'com', 'de', 'es', 'it', 'be', 'nl', 'pl', 'lt', 'cz', 'sk', 'at', 'pt', 'co.uk', 'ie', 'lu', 'se', 'dk', 'fi', 'ro', 'hu', 'hr', 'gr'];
export const PLATEFORMES = Object.freeze({
  vestiaire: Object.freeze({ domaines: Object.freeze(['vestiairecollective.com']), jeton: /vestiaire/i, nom: 'Vestiaire' }),
  leboncoin: Object.freeze({ domaines: Object.freeze(['leboncoin.fr']), jeton: /le\s*bon\s*coin|leboncoin/i, nom: 'Leboncoin' }),
  ebay: Object.freeze({ domaines: Object.freeze(TLD_EBAY.map((t) => 'ebay.' + t)), jeton: /(?:^|[^a-z])e-?bay(?:[^a-z]|$)/i, nom: 'eBay' }),
  vinted: Object.freeze({ domaines: Object.freeze([...TLD_VINTED.map((t) => 'vinted.' + t), 'vintedgo.com']), jeton: /vinted/i, nom: 'Vinted' }),
});
export const SITES_CLASSES = Object.freeze(['vestiaire', 'leboncoin', 'ebay']);
const domaineDe = (adr) => { const m = /@([a-z0-9.-]+)\s*$/i.exec(str(adr).trim()); return m ? m[1].toLowerCase().replace(/\.$/, '') : ''; };
const domaineEst = (d, x) => d === x || d.endsWith('.' + x);
export function siteDuDomaine(domaine) {
  const d = str(domaine).toLowerCase();
  if (!d) return '';
  for (const [s, p] of Object.entries(PLATEFORMES)) if (p.domaines.some((x) => domaineEst(d, x))) return s;
  return '';
}

// Les adresses d'un champ « From » : celle entre chevrons (ou nue), et celle qu'un
// collecteur a écrite à côté entre parenthèses (`normalizeInbound` : « alias (vrai) »).
function adressesDuFrom(from) {
  const f = str(from);
  const out = [];
  const chevrons = /<([^<>\s]+@[^<>\s]+)>/.exec(f);
  if (chevrons) out.push(chevrons[1]);
  const nues = f.replace(/<[^>]*>/g, ' ').replace(/"[^"]*"/g, ' ').match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || [];
  for (const a of nues) if (!out.includes(a)) out.push(a);
  return out.map((a) => a.toLowerCase());
}
const nomAffiche = (from) => { const f = str(from); const i = f.indexOf('<'); return (i > 0 ? f.slice(0, i) : '').replace(/["']/g, '').trim(); };

// Un TRANSFERT écrit par lui (« TR: », « Fwd: »…) : le site est celui de l'en-tête « De : »
// recopié dans le corps — une lecture pour l'aider, jamais une vente sûre (il l'a écrit).
const PREFIXE_TRANSFERT = /^\s*(?:(?:tr|fwd?|fw|wg|rv|i)\s*:\s*)+/i;
const ENTETE_TRANSFERT = /(?:-{2,}\s*(?:Forwarded message|Message transf[ée]r[ée]|Original Message|Message d[’']origine|Weitergeleitete Nachricht|Messaggio inoltrato|Mensaje reenviado)\s*-{2,}|D[ée]but du message r[ée]exp[ée]di[ée]|Begin forwarded message)/i;
function siteTransfere(texte) {
  const t = str(texte);
  const i = t.search(ENTETE_TRANSFERT);
  if (i < 0) return '';
  const de = /(?:^|\n)\s*\*?(?:De|From|Von|Da)\s*:\*?\s*([^\n]{3,200})/i.exec(t.slice(i, i + 800));
  if (!de) return '';
  for (const a of adressesDuFrom(de[1])) { const s = siteDuDomaine(domaineDe(a)); if (s) return s; }
  return '';
}

// L'EXPÉDITEUR. Rend { site, verdict } :
//   'authentifie' domaine exact ET signature DKIM/DMARC « pass » de ce domaine ;
//   'domaine'     domaine exact (en-tête d'authentification absent : « pas su ») ;
//   'relais'      alias Apple de la forme EXACTE d'une plateforme ;
//   'transfert'   un transfert écrit par lui (site lu dans l'en-tête recopié) ;
//   'imite'       le nom, l'adresse ou le domaine se réclament d'une plateforme sans en être
//                 (ou DMARC « fail » pour son domaine) — JAMAIS une vente ;
//   ''            aucune plateforme.
export function verdictExpediteurSite(from, authentification = '', { sujet = '', texte = '' } = {}) {
  const adresses = adressesDuFrom(from);
  const auth = lireAuthentification(authentification);
  const brut = sansCommentairesAuth(authentification);
  for (const a of adresses) {
    const d = domaineDe(a);
    const site = siteDuDomaine(d);
    if (!site) continue;
    const doms = PLATEFORMES[site].domaines;
    if (auth.lu && new RegExp('dmarc\\s*=\\s*fail\\b[^;]*header\\.from\\s*=\\s*([^\\s;]+)', 'i').test(brut)) {
      const m = /dmarc\s*=\s*fail\b[^;]*header\.from\s*=\s*([^\s;]+)/i.exec(brut);
      if (m && doms.some((x) => domaineEst(String(m[1]).toLowerCase(), x))) return { site, verdict: 'imite', raison: 'dmarc-echec' };
    }
    const signe = auth.lu && auth.domaines.some((x) => doms.some((y) => domaineEst(x, y)));
    return { site, verdict: signe ? 'authentifie' : 'domaine' };
  }
  if (relaisAppleAutorise(from)) {
    // Le domaine encodé dans l'alias (« noreply_at_vestiairecollective_com_<jeton>@… ») : celui d'une plateforme, suivi des jetons.
    const f = str(from).toLowerCase();
    for (const [s, p] of Object.entries(PLATEFORMES)) {
      if (p.domaines.some((x) => new RegExp('_at_(?:[a-z0-9-]+_)*' + x.replace(/[.-]/g, (c) => (c === '.' ? '_' : '\\-')) + '(?:_[a-z0-9]+){1,2}@').test(f))) return { site: s, verdict: 'relais' };
    }
  }
  // Un transfert écrit par lui-même : « TR: » ET un en-tête de transfert qui nomme le site.
  if (PREFIXE_TRANSFERT.test(str(sujet))) { const s = siteTransfere(texte); if (s) return { site: s, verdict: 'transfert' }; }
  // L'IMITATION : un nom affiché, une partie locale ou un domaine qui porte le nom d'une plateforme.
  const nom = nomAffiche(from);
  for (const [s, p] of Object.entries(PLATEFORMES)) {
    if (p.jeton.test(nom) || adresses.some((a) => p.jeton.test(a.split('@')[0]) || p.jeton.test(domaineDe(a)))) return { site: s, verdict: 'imite', raison: 'nom-ou-domaine' };
  }
  return { site: '', verdict: '' };
}
function sansCommentairesAuth(t) {
  let s = str(Array.isArray(t) ? t[0] : t).replace(/"(?:[^"\\]|\\.)*"/g, '""'), avant;
  do { avant = s; s = s.replace(/\([^()]*\)/g, ' '); } while (s !== avant);
  return s.replace(/\s+/g, ' ');
}

// ── LE TEXTE : sans accents, apostrophes droites, minuscules ────────────────
export const plat = (s) => str(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`´‘]/g, "'").replace(/[  ]/g, ' ').toLowerCase();

// ── LES FAMILLES, en cinq langues (fr, en, es, it, de) ──────────────────────
// Chaque motif se lit sur un texte `plat` (sans accents). L'ORDRE compte : la première
// famille qui reconnaît le sujet gagne (une annulation de vente est une annulation).
const F = {
  // Lui, ACHETEUR : jamais une vente (le chemin des achats le lit).
  achat: /\b(?:vous avez achete|tu as achete|merci pour (?:votre|ton) (?:achat|commande)|confirmation de (?:votre|ta) commande|you bought|you've bought|thanks for your (?:purchase|order)|your order (?:is|has been) confirmed|order confirmed|sie haben [^.]{0,60}gekauft|danke fur ihren (?:kauf|einkauf)|hai acquistato|grazie per (?:il tuo|l') acquisto|has comprado|gracias por tu compra)\b/,
  annulation: /\b(?:annule(?:e|es|s)?|annulation|cancel(?:l)?ed|cancel(?:l)?ation|storniert|stornierung|annullat[aoie]|annullamento|cancelad[ao]s?|cancelacion)\b/,
  retour: /\b(?:rembourse(?:e|ment)?s?|refund(?:ed)?|ruckerstattung|erstattet|rimbors[oaie]\w*|reembols\w*|retour(?:ne)?s?|return (?:request|opened|started)|returned|rucksendung|reso|devolucion|litige|dispute|case (?:opened|ouvert)|reclamation|reklamation|reclamo|contestation)\b/,
  // Les familles qui ne sont pas une vente.
  offre: /\b(?:offre|contre-offre|offer|counteroffer|counter offer|best offer|angebot|gegenangebot|preisvorschlag|offerta|controfferta|oferta|contraoferta)\b/,
  aime: /\b(?:aime(?:nt)?|a ajoute[^.]{0,40}favoris|en favori|favoris|liked|likes|watching|watchlist|gefallt|merkliste|beobachtet|piace|preferiti|me gusta|favoritos)\b/,
  annonce: /\b(?:mis(?:e)? en vente|mis(?:e)? en ligne|est en ligne|est en vente|publiee?|nouvelle annonce|annonce (?:validee|acceptee|refusee|expiree|a besoin)|listed|listing (?:is live|confirmed|ended)|now live|is live|eingestellt|angebot ist online|messo in vendita|pubblicat[oa]|publicad[oa]|ya esta a la venta)\b/,
  message: /\b(?:nouveau message|vous avez (?:un|reçu un) message|t'a envoye un message|a repondu|new message|sent you a message|neue nachricht|nuovo messaggio|nuevo mensaje)\b/,
  // Les étapes d'une VENTE (chacune prouve qu'une vente existe).
  etiquette: /\b(?:etiquette(?:s)?(?: d'(?:envoi|expedition))?|bordereau|shipping label|label (?:is )?ready|versandetikett|etichetta|etiqueta|code qr|qr code|qr-code)\b/,
  recu: /\b(?:authentifie(?:e)?|authentification|authenticated|authentication|controle qualite|recu par nos experts|bien recu par|received (?:by|at) (?:our|the)|arrive(?:e)? (?:chez|a) (?:nos experts|vestiaire)|verifie par|gepruft|authentifiziert|autenticat[oa]|autenticad[oa])\b/,
  paiement: /\b(?:versement|virement|paiement (?:a ete )?(?:envoye|effectue|verse|transfere|est en route)|vous avez ete paye|payout|payment sent|funds (?:are )?available|you(?:'ve| have) been paid|auszahlung|zahlung (?:gesendet|uberwiesen)|pagamento (?:inviato|effettuato|accreditato)|pago (?:enviado|realizado)|transferencia)\b/,
  rappel: /\b(?:rappel|n'oubliez pas|pensez a (?:expedier|envoyer)|reminder|don't forget|remember to ship|erinnerung|vergessen sie nicht|promemoria|ricordati|recordatorio|no olvides)\b/,
  vente: /(?:\bvendu(?:e|es|s)?\b|\bnouvelle vente\b|\bvous avez (?:une )?(?:nouvelle )?vente\b|\bvous avez vendu\b|\btu as vendu\b|\bbonne nouvelle[^.]{0,40}vend|\bsold\b|\byou(?:'ve| have)? (?:just )?sold\b|\bnew sale\b|\bmade a sale\b|\bverkauft\b|\bneuer verkauf\b|\bvenduto\b|\bhai venduto\b|\bnuova vendita\b|\bvendido\b|\bhas vendido\b|\bnueva venta\b|\ba expedier\b|\bexpediez\b|\bexpedie(?:z|r) (?:votre|ton|l')|\bship (?:your item|it|by|now|the item)\b|\bready to ship\b|\bzu versenden\b|\bbitte versenden\b|\bda spedire\b|\bspedisci\b|\bpor enviar\b|\benvia (?:tu|el) articulo\b|\bl'acheteur a (?:paye|regle)\b|\bbuyer (?:has )?paid\b|\bpaiement (?:de l'acheteur )?recu\b|\bpaiement securise\b[^.]{0,60}\b(?:vente|acheteur)\b|\bcommande a (?:expedier|envoyer)\b)/,
  // (28 déc., mail-ebay — Julien : « Erreur ») LA NÉGATION et LE CONSEIL : « Cet objet n'a pas encore été vendu ? Voici quelques
  // idées » (eBay, 28 déc. 12:41) est le CONTRAIRE d'une vente — il était lu « vendu » et rangé « à expédier ». Une négation
  // (« pas encore vendu », « not sold yet », « noch nicht verkauft », « non ancora venduto », « aún no se ha vendido »), un
  // invendu, une remise en vente ou un conseil pour mieux vendre ne sont JAMAIS une vente, en cinq langues.
  invendu: /(?:\b(?:pas|plus|jamais)\s+(?:(?:encore|ete|toujours)\s+){0,3}vendu|\binvendu|\bnot\s+(?:yet\s+)?(?:been\s+)?sold\b|\b(?:hasn't|has not|haven't|have not|didn't|did not|isn't|is not|wasn't|was not|hasnt|didnt|isnt)\s+(?:yet\s+)?(?:been\s+)?(?:sold|sell)\b|\bunsold\b|\b(?:nicht|nie)\s+(?:mehr\s+)?verkauft|\bunverkauft|\bnon\s+(?:(?:e|sono|ancora|piu|mai|stat[oaie])\s+){0,4}vendut|\binvendut|\bno\s+(?:(?:se|ha|han|sido|lo|la|te|has|hemos|aun|todavia)\s+){0,4}vendid|\bsin vender\b|\bsenza (?:essere )?vendut)/,
  conseil: /(?:\bvoici (?:quelques|nos|des) (?:idees|conseils|astuces)|\bquelques idees\b|\bnos conseils\b|\bastuces?\b|\bameliorer\b|\b(?:remettre|remettez|remets) (?:en vente|en ligne)|\bvendre plus vite\b|\bvendez plus\b|\bboost(?:ez|er)? (?:vos|tes) ventes\b|\brelist\b|\bsell (?:it )?faster\b|\bsell more\b|\b(?:tips|ideas) (?:to|for)\b|\bhere are (?:some|a few) (?:ideas|tips)\b|\bimprove (?:your|the) (?:listing|chances)\b|\b(?:tipps|ideen) (?:fur|zum)\b|\bschneller verkaufen\b|\berneut einstellen\b|\bconsigli\b|\bsuggerimenti\b|\bidee per\b|\bvendi(?:ere)? piu (?:velocemente|in fretta)\b|\brimetti in vendita\b|\bconsejos\b|\bideas para\b|\bvende(?:r)? mas rapido\b|\bvuelve a poner a la venta\b)/,
  marketing: /(?:-?\d{1,2}\s?%|\bpromo|\breduction|\bsoldes\b|\bboost|\bdecouvr|\bnouveaute|\bnewsletter|\bbon plan|\bdeal|\bsale\b|\bjusqu'a\b|\bderniere chance|\bshoppez|\bprofitez|\bgagnez\b|\bconcours|\bsaisissez|\brendez-vous\b|\blive(?:s)?\b|\bcoupon)/,
};
// Les familles qui PROUVENT une vente (une ligne de vente peut en naître).
export const FAMILLES_VENTE = Object.freeze(['vente', 'etiquette', 'rappel', 'recu', 'paiement']);
// Les familles qui la défont (rattachées à une vente CONNUE par son identité, jamais créées).
export const FAMILLES_FIN = Object.freeze(['annulation', 'retour']);
// Les familles qui ne sont PAS une vente.
export const FAMILLES_EXCLUES = Object.freeze(['achat', 'offre', 'aime', 'annonce', 'message', 'marketing', 'invendu']);

// (28 déc., mail-ebay) LES VRAIS AVIS DE VENTE D'eBAY, par leur SUJET, en cinq langues (texte `plat`). Sur eBay, une vente ne
// naît « sûre » que d'un de ces sujets ET d'une identité (n° de commande 12-34567-89012 ou n° d'objet) ; tout autre e-mail
// d'eBay qui dit « vendu » (lettre d'information, conseil, rappel générique) n'est au mieux qu'« à vérifier » — jamais à expédier.
export const VENTE_EBAY = /(?:\bvous avez vendu\b|\btu as vendu\b|\b(?:votre|ton) (?:objet|article)\b[^.!?]{0,140}\b(?:a ete|est) vendu|\b(?:objet|article) vendu\s*[:!-]|^vendu\s*[:!-]|\bexpediez\b|\bn'oubliez pas d'expedier\b|\bl'acheteur a (?:paye|regle)\b|\bcommande a expedier\b|\byou(?:'ve| have)? (?:just )?sold\b|\byour item\b[^.!?]{0,140}\b(?:has )?sold\b|\bitem sold\s*[:!-]|^sold\s*[:!-]|\bship (?:your item|it now|now|by|the item)\b|\bremember to ship\b|\b(?:the )?buyer (?:has )?paid\b|\bready to ship\b|\bsie haben\b[^.!?]{0,140}\bverkauft\b|\bihr artikel\b[^.!?]{0,140}\bwurde verkauft\b|\bartikel verkauft\s*[:!-]|^verkauft\s*[:!-]|\b(?:bitte|jetzt) versenden\b|\bkaufer hat bezahlt\b|\bhai venduto\b|\bil tuo oggetto\b[^.!?]{0,140}\be stato venduto\b|\boggetto venduto\s*[:!-]|^venduto\s*[:!-]|\bspedisci\b|\bl'acquirente ha pagato\b|\bhas vendido\b|\btu articulo\b[^.!?]{0,140}\bse ha vendido\b|\barticulo vendido\s*[:!-]|^vendido\s*[:!-]|\benvia (?:tu|el) articulo\b|\bel comprador ha pagado\b)/;
export function estAvisVenteEbay(sujet) {
  const s = plat(sujet).replace(PREFIXE_TRANSFERT, '').trim();
  return !!s && VENTE_EBAY.test(s) && !F.invendu.test(s);
}

// LA FAMILLE D'UN SUJET (l'ordre compte).
// · une annulation / un remboursement d'une vente se disent avant la vente ;
// · « vendu » gagne sur « offre » (« Offre acceptée : votre article est vendu »), mais « mis en vente »
//   n'est jamais une vente ; « soldes » n'est jamais « sold » (\b) ;
// · un rappel, une étiquette, un colis reçu, un versement : des étapes de vente.
export function familleDuTexte(t) {
  const s = plat(t).replace(PREFIXE_TRANSFERT, '');
  if (!s.trim()) return '';
  if (F.achat.test(s)) return 'achat';
  if (F.annulation.test(s)) return 'annulation';
  if (F.retour.test(s)) return 'retour';
  // (28 déc.) Une négation ou un invendu gagne toujours ; un conseil aussi, sauf devant un vrai avis de vente d'eBay.
  if (F.invendu.test(s)) return 'invendu';
  if (F.conseil.test(s) && !VENTE_EBAY.test(s)) return 'invendu';
  if (F.annonce.test(s)) return 'annonce';
  const vente = F.vente.test(s);
  if (F.paiement.test(s)) return 'paiement';
  if (F.recu.test(s)) return 'recu';
  if (F.rappel.test(s) && (vente || F.etiquette.test(s) || /\b(?:expedi|envoy|ship|versend|sped|envi)/.test(s))) return 'rappel';
  if (F.etiquette.test(s) && !F.offre.test(s)) return 'etiquette';
  if (vente) return 'vente';
  if (F.offre.test(s)) return 'offre';
  if (F.aime.test(s)) return 'aime';
  if (F.message.test(s)) return 'message';
  if (F.marketing.test(s)) return 'marketing';
  return '';
}

// LE CORPS, PHRASE PAR PHRASE : seulement ce qu'il CONSTATE. Une phrase conditionnelle
// (« si vous n'expédiez pas… »), au futur (« votre vente sera annulée »), une question ou
// une citation de l'acheteur ne décide rien. Les 2 500 premiers caractères.
const CONDITION = /^(?:si|s'il|sinon|if|unless|otherwise|wenn|falls|sonst|se|altrimenti|si no|en caso)\b/;
const FUTUR = /\b(?:sera|seront|serait|pourra|pourrait|will be|would be|could be|wird|wurde|werden|sara|saranno|potrebbe|seran|podria)\b/;
// Dans le CORPS, une fin ne compte que CONSTATÉE (« a été annulée », « demande de retour ») : un corps de vente
// parle de « retours acceptés », de « politique de remboursement » sans que rien soit défait.
const FIN_CONSTATEE = /\b(?:a ete annule(?:e)?|est annule(?:e)?|annule(?:e)? par|has been cancel(?:l)?ed|was cancel(?:l)?ed|wurde storniert|e stat[ao] annullat[ao]|ha sido cancelad[ao]|a ete rembourse(?:e)?|vous avez ete rembourse|has been refunded|wurde erstattet|e stat[ao] rimborsat[ao]|ha sido reembolsad[ao]|demande de retour|return request|retour (?:ouvert|demande)|litige (?:ouvert|a ete ouvert)|case (?:was )?opened|rucksendung (?:angefordert|beantragt)|reso richiesto|devolucion solicitada)\b/;
export function familleDuCorps(texte) {
  const t = plat(texte).slice(0, 2500);
  const phrases = t.replace(/([.!?])\s+/g, '$1\n').split(/\n+/).map((p) => p.trim()).filter((p) => p.length >= 6 && p.length <= 400);
  const vues = new Set();
  for (const p of phrases) {
    if (CONDITION.test(p) || /\?\s*$/.test(p) || /^["«“]/.test(p)) continue;
    const f = familleDuTexte(p);
    if (!f || f === 'marketing') continue;
    if (FAMILLES_FIN.includes(f) && (FUTUR.test(p) || !FIN_CONSTATEE.test(p))) continue;
    vues.add(f);
  }
  // Une fin CONSTATÉE gagne ; puis l'achat (lui, acheteur) ; puis les étapes de vente ; puis le reste.
  for (const f of ['annulation', 'retour', 'achat', 'vente', 'etiquette', 'rappel', 'recu', 'paiement', 'offre', 'aime', 'annonce', 'message']) if (vues.has(f)) return f;
  return '';
}

// ── LES NOMBRES ─────────────────────────────────────────────────────────────
// « 1 234,56 » · « 1.234,56 » · « 1,234.56 » · « 120 » · « 120.5 ». Rend un nombre ou null.
export function nombre(s) {
  let t = str(s).replace(/[\s  ']/g, '');
  if (!/^\d[\d.,]*$/.test(t)) return null;
  const v = t.lastIndexOf(','), p = t.lastIndexOf('.');
  if (v > -1 && p > -1) t = v > p ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (v > -1) t = /,\d{1,2}$/.test(t) ? t.replace(/\.(?=\d{3})/g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (p > -1 && !/\.\d{1,2}$/.test(t)) t = t.replace(/\./g, '');
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 && n < 1e7 ? Math.round(n * 100) / 100 : null;
}
const DEVISES = { '€': 'EUR', eur: 'EUR', euro: 'EUR', euros: 'EUR', '£': 'GBP', gbp: 'GBP', '$': 'USD', usd: 'USD', 'us$': 'USD', chf: 'CHF' };
const RE_DEV = "(€|eur(?:os?)?\\b|£|gbp\\b|us\\$|\\$|usd\\b|chf\\b)";
const RE_NB = '(\\d{1,3}(?:[ .\\u00a0\\u202f,]\\d{3})*(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)';
// Tous les montants en devise d'un texte : [{ i, valeur, devise }].
export function montantsDe(texte) {
  const t = plat(texte);
  const out = [];
  const re = new RegExp(RE_NB + '\\s?' + RE_DEV + '|' + RE_DEV + '\\s?' + RE_NB, 'gi');
  let m;
  while ((m = re.exec(t))) {
    const nb = m[1] != null ? m[1] : m[4];
    const dv = (m[2] != null ? m[2] : m[3]).toLowerCase();
    const valeur = nombre(nb);
    if (valeur == null) continue;
    out.push({ i: m.index, fin: m.index + m[0].length, valeur, devise: DEVISES[dv] || DEVISES[dv.replace(/s$/, '')] || '' });
  }
  return out;
}
// Les LIBELLÉS d'un montant (ce qu'il est), en cinq langues.
const LIBELLES = {
  net: /(?:vous gagnez|tu gagnes|vous recevrez|tu recevras|vous allez recevoir|montant (?:net|a recevoir|que vous recevrez|verse)|revenu net|pour toi|vos gains|you(?:'ll)? (?:earn|receive|get)|your earnings|net (?:amount|proceeds|payout|earnings)|payout amount|sie erhalten|ihr (?:erlos|verdienst)|auszahlungsbetrag|riceverai|guadagni|importo netto|recibiras|ganas|importe neto)\s*:?\s*$/,
  prix: /(?:prix de vente|votre prix|vendu (?:pour|a)|prix(?: de l'article)?|sale price|sold for|item price|price|verkaufspreis|verkauft fur|preis|prezzo(?: di vendita)?|venduto (?:per|a)|precio(?: de venta)?|vendido por)\s*:?\s*$/,
  total: /(?:total(?: de la commande| commande| paye)?|montant total|order total|grand total|gesamt(?:betrag|summe)?|totale|importe total)\s*:?\s*$/,
};
// LE MONTANT DERRIÈRE SON LIBELLÉ : la fin du texte qui PRÉCÈDE le montant (≤ 60 caractères,
// la même ligne) dit ce qu'il est. Deux valeurs différentes sous le même libellé ⇒ null.
export function montantsEtiquetes(texte) {
  const t = plat(texte);
  const r = { net: undefined, prix: undefined, total: undefined };
  for (const m of montantsDe(texte)) {
    const avant = t.slice(Math.max(0, m.i - 60), m.i).split(/\n/).pop().replace(/[|•·]/g, ' ').replace(/\s+/g, ' ');
    for (const k of Object.keys(LIBELLES)) {
      if (!LIBELLES[k].test(avant.trimEnd() + ' ') && !LIBELLES[k].test(avant.trimEnd())) continue;
      if (r[k] === undefined) r[k] = { valeur: m.valeur, devise: m.devise };
      else if (r[k] && (r[k].valeur !== m.valeur || r[k].devise !== m.devise)) r[k] = null;   // deux valeurs : pas su
      break;
    }
  }
  for (const k of Object.keys(r)) if (r[k] === undefined) r[k] = null;
  return r;
}

// ── LES DONNÉES STRUCTURÉES (schema.org Order, JSON-LD ou microdonnées) ─────
export function donneesStructurees(html) {
  const h = str(html);
  const commandes = [];
  const re = /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  const visiter = (o, prof = 0) => {
    if (!o || typeof o !== 'object' || prof > 6) return;
    if (Array.isArray(o)) { for (const x of o.slice(0, 40)) visiter(x, prof + 1); return; }
    const type = [].concat(o['@type'] || []).map((x) => str(x).replace(/^https?:\/\/schema\.org\//i, ''));
    if (type.includes('Order')) commandes.push(o);
    for (const k of ['@graph', 'mainEntity', 'itemListElement']) if (o[k]) visiter(o[k], prof + 1);
  };
  while ((m = re.exec(h))) { try { visiter(JSON.parse(m[1].replace(/<!--|-->/g, ''))); } catch (_) { /* un bloc illisible ne dit rien */ } }
  // Microdonnées : itemtype="…schema.org/Order" … itemprop="orderNumber" content="…" (ou le texte).
  if (/itemtype\s*=\s*["']https?:\/\/schema\.org\/Order["']/i.test(h)) {
    const num = /itemprop\s*=\s*["']orderNumber["'][^>]*?(?:content\s*=\s*["']([^"']{3,40})["'][^>]*>|>\s*([^<]{3,40})<)/i.exec(h);
    const prix = /itemprop\s*=\s*["']price["'][^>]*?content\s*=\s*["']([\d.,]{1,12})["']/i.exec(h);
    const dev = /itemprop\s*=\s*["']priceCurrency["'][^>]*?content\s*=\s*["']([A-Z]{3})["']/i.exec(h);
    const nom = /itemprop\s*=\s*["']name["'][^>]*?(?:content\s*=\s*["']([^"']{2,160})["']|>\s*([^<]{2,160})<)/i.exec(h);
    commandes.push({ orderNumber: num ? (num[1] || num[2] || '').trim() : '', price: prix ? prix[1] : '', priceCurrency: dev ? dev[1] : '', acceptedOffer: { itemOffered: { name: nom ? (nom[1] || nom[2] || '').trim() : '' } } });
  }
  const o = commandes[0] || null;
  if (!o) return null;
  const offre = [].concat(o.acceptedOffer || [])[0] || {};
  const objet = offre.itemOffered || {};
  const prix = nombre(str(offre.price != null ? offre.price : o.price).replace(/[^\d.,]/g, ''));
  const devise = str(offre.priceCurrency || o.priceCurrency || (o.priceSpecification && o.priceSpecification.priceCurrency)).toUpperCase();
  return {
    commande: str(o.orderNumber).trim().slice(0, 40),
    statut: str(o.orderStatus).replace(/^https?:\/\/schema\.org\//i, '').slice(0, 40),
    titre: str(objet.name || '').replace(/\s+/g, ' ').trim().slice(0, 160),
    montant: prix != null && /^[A-Z]{3}$/.test(devise) ? { valeur: prix, devise } : null,
    url: str(o.url || objet.url || '').slice(0, 400),
    plusieurs: commandes.length > 1 && commandes.some((c) => str(c.orderNumber) !== str(o.orderNumber)),
  };
}

// ── LES LIENS : le CHEMIN est plus stable que le texte ──────────────────────
const RE_URL = /https?:\/\/[^\s"'<>()]{4,600}/gi;
export function liensDuSite(texte, html, site) {
  const p = PLATEFORMES[site];
  if (!p) return [];
  const brut = (str(html) + '\n' + str(texte)).replace(/&amp;/g, '&');
  const out = [];
  for (const u of brut.match(RE_URL) || []) {
    let url; try { url = new URL(u); } catch (_) { continue; }
    if (!p.domaines.some((d) => domaineEst(url.hostname.toLowerCase(), d))) continue;
    out.push(url);
    if (out.length >= 200) break;
  }
  return out;
}
// L'IDENTITÉ lue dans les liens : la page de COMMANDE (n°) et la page de l'ANNONCE (id).
const MOTIFS_LIENS = {
  ebay: {
    commande: [(u) => u.searchParams.get('orderid') || u.searchParams.get('orderId') || u.searchParams.get('ordernumber'), (u) => (/\/(?:ord|order)s?\/(?:details\/)?(\d{2}-\d{5}-\d{5})\b/i.exec(u.pathname) || [])[1]],
    estCommande: (u) => /\/(?:mesh|sh|vod)\/(?:ord|lst\/sold|fetchorderdetails)|\/ord\/details|orderid=/i.test(u.pathname + u.search),
    annonce: [(u) => (/\/itm\/(?:[^/?#]+\/)?(\d{9,14})\b/.exec(u.pathname) || [])[1], (u) => { const x = u.searchParams.get('item') || u.searchParams.get('itemid') || u.searchParams.get('itemId'); return /^\d{9,14}$/.test(str(x)) ? x : ''; }],
  },
  leboncoin: {
    commande: [(u) => (/\/transactions?\/(\d{5,20})\b/.exec(u.pathname) || [])[1], (u) => { const x = u.searchParams.get('purchase_id') || u.searchParams.get('transaction_id'); return /^\d{5,20}$/.test(str(x)) ? x : ''; }],
    estCommande: (u) => /\/transactions?\/|\/mes-transactions|\/compte\/part\/(?:transaction|ventes)/i.test(u.pathname),
    annonce: [(u) => (/\/ad\/[^/]+\/(\d{6,13})\b/.exec(u.pathname) || [])[1], (u) => (/\/vi\/(\d{6,13})\.htm/.exec(u.pathname) || [])[1], (u) => (/\/(?:annonce|ad)\/(\d{6,13})\b/.exec(u.pathname) || [])[1]],
  },
  vestiaire: {
    commande: [(u) => { const x = u.searchParams.get('orderId') || u.searchParams.get('order_id') || u.searchParams.get('order'); return /^\d{5,15}$/.test(str(x)) ? x : ''; }, (u) => (/\/orders?\/(\d{5,15})\b/i.exec(u.pathname) || [])[1]],
    estCommande: (u) => /\/(?:account|my-?account|mon-compte|members)\/[^?#]*(?:sales|ventes|sold|orders?|commandes?)|\/sales?\/|\/sold|\/orders?\//i.test(u.pathname),
    annonce: [(u) => (/-(\d{6,12})\.shtml\b/.exec(u.pathname) || [])[1], (u) => { const x = u.searchParams.get('productId') || u.searchParams.get('product') || u.searchParams.get('id_product'); return /^\d{5,15}$/.test(str(x)) ? x : ''; }, (u) => (/\/(?:products?|items?)\/(\d{6,12})\b/i.exec(u.pathname) || [])[1]],
  },
};
// Les valeurs DISTINCTES rendues par les motifs sur les liens.
function lire(liens, motifs) {
  const v = new Set();
  for (const u of liens) for (const f of motifs) { let x = ''; try { x = str(f(u)).trim(); } catch (_) { x = ''; } if (x) v.add(x); }
  return [...v];
}

// ── L'IDENTITÉ ÉCRITE DANS LE TEXTE (derrière son libellé, ou au format de la plateforme) ──
const LIB_COMMANDE = "(?:n[°ºo.]?\\s*(?:de\\s+)?(?:la\\s+)?(?:commande|transaction)|num[eé]ro\\s+(?:de\\s+)?(?:la\\s+)?(?:commande|transaction)|r[eé]f[eé]rence\\s+(?:de\\s+)?(?:la\\s+)?(?:commande|transaction|vente)|commande|order\\s*(?:number|no\\.?|n[°º]|#|id)?|bestell(?:ung|nummer|-?nr\\.?)|auftragsnummer|(?:numero\\s+(?:dell'?\\s*)?)?ordine|n(?:u|ú)mero\\s+de\\s+pedido|pedido)";
export function identitesDuTexte(texte, sujet, site) {
  const t = str(texte) + '\n' + str(sujet);
  const commandes = new Set(), annonces = new Set();
  if (site === 'ebay') {
    for (const m of t.matchAll(/\b(\d{2}-\d{5}-\d{5})\b/g)) commandes.add(m[1]);
    for (const m of t.matchAll(/(?:n[°º]?\s*(?:de\s+)?l'objet|num[eé]ro\s+de\s+l'objet|item\s*(?:number|no\.?|#|id)|artikelnummer|numero\s+oggetto|n(?:u|ú)mero\s+de\s+art(?:i|í)culo)\s*[:#]?\s*(\d{9,14})\b/gi)) annonces.add(m[1]);
  }
  const reLib = new RegExp(LIB_COMMANDE + '\\s*[:#]?\\s*#?\\s*([A-Z0-9][A-Z0-9-]{4,30})\\b', 'gi');
  for (const m of t.matchAll(reLib)) { const x = m[1].toUpperCase(); if (/\d{4,}/.test(x) && (site !== 'ebay' || /^\d{2}-\d{5}-\d{5}$/.test(x))) commandes.add(x); }
  if (site === 'vestiaire') {
    // « (#72987282) » du sujet, « Réf : 72987282 » du corps : l'identifiant de l'ARTICLE (productId), la clé de `vc_ventes`.
    for (const m of str(sujet).matchAll(/#\s*(\d{6,12})\b/g)) annonces.add(m[1]);
    for (const m of t.matchAll(/\br[eé]f(?:[eé]rence)?\.?\s*(?:de l'article|article|produit|product|item)?\s*[:#]?\s*#?\s*(\d{6,12})\b/gi)) annonces.add(m[1]);
  }
  if (site === 'leboncoin') {
    for (const m of t.matchAll(/(?:r[eé]f[eé]rence\s+(?:de\s+l')?annonce|annonce\s*n[°º]?|n[°º]\s*d'annonce)\s*[:#]?\s*(\d{6,13})\b/gi)) annonces.add(m[1]);
  }
  return { commandes: [...commandes], annonces: [...annonces] };
}

// ── LA DATE LIMITE D'ENVOI ──────────────────────────────────────────────────
const MOIS = { janvier: 1, janv: 1, january: 1, jan: 1, januar: 1, gennaio: 1, enero: 1, fevrier: 2, fevr: 2, february: 2, feb: 2, februar: 2, febbraio: 2, febrero: 2, mars: 3, march: 3, mar: 3, marz: 3, maerz: 3, marzo: 3, avril: 4, avr: 4, april: 4, apr: 4, aprile: 4, abril: 4, mai: 5, may: 5, maggio: 5, mayo: 5, juin: 6, june: 6, jun: 6, juni: 6, giugno: 6, junio: 6, juillet: 7, juil: 7, july: 7, jul: 7, juli: 7, luglio: 7, julio: 7, aout: 8, august: 8, aug: 8, agosto: 8, septembre: 9, sept: 9, september: 9, sep: 9, settembre: 9, septiembre: 9, octobre: 10, oct: 10, october: 10, oktober: 10, ottobre: 10, octubre: 10, novembre: 11, nov: 11, november: 11, noviembre: 11, decembre: 12, dec: 12, december: 12, dezember: 12, dicembre: 12, diciembre: 12 };
const FMT = (() => { try { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }); } catch (_) { return null; } })();
function partsParis(ms) {
  if (!FMT || !Number.isFinite(ms)) return null;
  const p = {}; for (const x of FMT.formatToParts(new Date(ms))) p[x.type] = x.value;
  return { a: +p.year, m: +p.month, j: +p.day, h: +p.hour % 24, mi: +p.minute, s: +p.second };
}
const deux = (n) => String(n).padStart(2, '0');
function decalageParis(a, m, j) {
  const midi = Date.UTC(a, m - 1, j, 12, 0, 0);
  const p = partsParis(midi);
  if (!p) return null;
  const min = Math.round((Date.UTC(p.a, p.m - 1, p.j, p.h, p.mi, p.s) - midi) / 60000);
  return (min >= 0 ? '+' : '-') + deux(Math.floor(Math.abs(min) / 60)) + ':' + deux(Math.abs(min) % 60);
}
const jourValide = (a, m, j) => { const d = new Date(Date.UTC(a, m - 1, j)); return d.getUTCFullYear() === a && d.getUTCMonth() === m - 1 && d.getUTCDate() === j; };
const AVANT_LE = "(?:avant le|avant|d'ici le|au plus tard le|jusqu'au|ship by|before|by|no later than|bis (?:zum|spatestens)?|spatestens (?:am|bis)|entro (?:il)?|antes del?|a mas tardar el)";
// « expédiez avant le lundi 9 novembre » · « ship by Dec 12, 2026 » · « bis zum 12.12.2026 » · « entro il 12/12 » → ISO Paris 23:59:59.
export function limiteEnvoi(texte, emailAt) {
  const t = plat(texte);
  const at = Date.parse(str(emailAt));
  const base = Number.isFinite(at) ? partsParis(at) : null;
  if (!base) return '';
  const jours = '(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|wed|thu|fri|sat|sun|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|lunedi|martedi|mercoledi|giovedi|venerdi|sabato|domenica|lunes|martes|miercoles|jueves|viernes|sabado|domingo)?,?\\s*';
  const cible = new RegExp('(?:expedi|envoy|ship|send|post|versend|sped|envi|depos)[^.\\n]{0,80}?' + AVANT_LE + '\\s*' + jours + '(?:(\\d{1,2})(?:er|st|nd|rd|th|o|º|°)?\\.?\\s+(?:de\\s+)?([a-z]{3,10})\\.?(?:\\s+(?:de\\s+)?(\\d{4}))?|([a-z]{3,10})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?(?:\\s+(\\d{4}))?|(\\d{1,2})[./](\\d{1,2})(?:[./](\\d{2,4}))?|(\\d{4})-(\\d{2})-(\\d{2}))', 'i');
  const m = cible.exec(t);
  if (!m) return '';
  let j, mo, a;
  if (m[1]) { j = +m[1]; mo = MOIS[m[2]]; a = m[3] ? +m[3] : 0; }
  else if (m[4]) { mo = MOIS[m[4]]; j = +m[5]; a = m[6] ? +m[6] : 0; }
  else if (m[7]) { j = +m[7]; mo = +m[8]; a = m[9] ? (m[9].length === 2 ? 2000 + +m[9] : +m[9]) : 0; }
  else { a = +m[10]; mo = +m[11]; j = +m[12]; }
  if (!mo || !j) return '';
  if (!a) a = anneeProche(mo, j, base);   // (31 déc.) dans les deux sens : décembre relu en janvier
  if (!jourValide(a, mo, j)) return '';
  // Une limite plus de 60 jours avant ou après l'e-mail n'est pas une limite d'envoi.
  const ms = Date.UTC(a, mo - 1, j);
  if (Math.abs(ms - Date.UTC(base.a, base.m - 1, base.j)) > 60 * 86400000) return '';
  const dec = decalageParis(a, mo, j);
  return dec ? `${a}-${deux(mo)}-${deux(j)}T23:59:59${dec}` : '';
}

// ── LE TITRE (affichage SEULEMENT, jamais une identité) ─────────────────────
export function titreDuSujet(sujet) {
  const s = str(sujet).replace(PREFIXE_TRANSFERT, '').replace(/^[^\p{L}\p{N}«"“]+/u, '').trim();
  const q = /[«"“]\s*([^»"”]{2,120}?)\s*[»"”]/.exec(s);
  if (q) return q[1].trim();
  const pats = [
    /^(?:l'objet|l’objet|votre article|ton article|votre objet|l'article|l’article)\s+(.{2,120}?)\s+(?:a ét[ée]|vient d|est)\b/i,
    /^(?:vous avez vendu|tu as vendu|you(?:'ve| have)? sold|sie haben|hai venduto|has vendido)\s*:?\s*(.{2,120}?)(?:\s+(?:verkauft|venduto|vendido))?\s*!?$/i,
    /^(?:vendu|sold|verkauft|venduto|vendido)\s*[:!-]\s*(.{2,120})$/i,
    /^(?:.{0,40}?(?:vendu|sold|verkauft|venduto|vendido|exp[ée]diez|ship)[^:]{0,40}):\s*(.{2,120})$/i,
  ];
  // Un mot générique (« un objet », « your item ») n'est pas un titre : rien plutôt qu'un faux libellé.
  const GENERIQUE = /^(?:(?:un|une|votre|ton|vos|tes|des|deux|an?|your|this|ein(?:en)?|ihr(?:en)?|il tuo|un|tu|el|la)\s+)?(?:objets?|articles?|items?|artikel|articol[oi]|art[ií]culos?|commande|order)\b[\s!.]*$/i;
  for (const re of pats) { const m = re.exec(s); if (m && m[1] && !/\d{2}-\d{5}-\d{5}/.test(m[1])) { const x = m[1].replace(/\s*\(#?\d{4,15}\)\s*$/, '').replace(/[.!]+$/, '').trim(); return GENERIQUE.test(x) ? '' : x; } }
  return '';
}

// ── LE CLASSEUR ─────────────────────────────────────────────────────────────
// `mail` : { from, subject, text, html, authentification } — `texte` : le texte UTILE de l'e-mail
// (HTML nettoyé, `texteUtile` de la route) ; `emailAt` : sa date ISO.
// Rend { site, expediteur, evenement, issue, score, indices, raison, champs }.
export const SEUIL_PROBABLE = 5;
const EXP_SURS = ['authentifie', 'domaine', 'relais'];
export function classerEmailVente(mail, texte, emailAt) {
  const m = mail || {};
  const sujet = str(m.subject);
  const t = str(texte);
  const exp = verdictExpediteurSite(m.from, m.authentification, { sujet, texte: t });
  const indices = [];
  const rendu = (issue, extra = {}) => ({ site: exp.site, expediteur: exp.verdict, evenement: '', issue, score: 0, indices, raison: '', champs: null, ...extra });
  if (!exp.site) return rendu('inconnu', { raison: 'aucune plateforme' });
  if (exp.verdict === 'imite') return rendu('exclu', { evenement: 'faux-expediteur', raison: 'expéditeur qui imite ' + PLATEFORMES[exp.site].nom + (exp.raison === 'dmarc-echec' ? ' (DMARC en échec)' : '') });
  indices.push('exp:' + exp.verdict);
  const fs = familleDuTexte(sujet);
  const fc = fs ? '' : familleDuCorps(t);
  const evenement = fs || fc;
  if (fs) indices.push('sujet:' + fs); else if (fc) indices.push('corps:' + fc);
  if (!evenement) return rendu('inconnu', { raison: 'ni le sujet ni le corps ne disent une vente' });
  if (FAMILLES_EXCLUES.includes(evenement)) return rendu('exclu', { evenement, raison: evenement === 'achat' ? 'un achat (tu es l’acheteur)' : 'pas une vente : ' + evenement });

  // L'IDENTITÉ : texte, liens, données structurées. Deux valeurs différentes d'une même sorte ⇒ aucune.
  const site = exp.site;
  const liens = liensDuSite(t, m.html, site);
  const motifs = MOTIFS_LIENS[site] || null;
  const ld = donneesStructurees(m.html);
  const it = identitesDuTexte(t, sujet, site);
  const cmdLiens = motifs ? lire(liens, motifs.commande) : [];
  const annLiens = motifs ? lire(liens, motifs.annonce) : [];
  const toutesCmd = new Set([...it.commandes, ...cmdLiens, ...(ld && ld.commande && /\d{4,}/.test(ld.commande) ? [ld.commande.toUpperCase()] : [])].map((x) => str(x).toUpperCase()));
  const toutesAnn = new Set([...it.annonces, ...annLiens]);
  const lienCommande = !!(motifs && liens.some((u) => motifs.estCommande(u)));
  let commande = toutesCmd.size === 1 ? [...toutesCmd][0] : '';
  let annonce = toutesAnn.size === 1 ? [...toutesAnn][0] : '';
  if (toutesCmd.size > 1 || (ld && ld.plusieurs)) indices.push('commande:ambigue');
  if (toutesAnn.size > 1) indices.push('annonce:ambigue');
  // Vestiaire : le n° du sujet EST l'article ; un « n° de commande » qui le répète n'est pas une seconde identité.
  if (site === 'vestiaire' && commande && commande === annonce) commande = '';
  if (commande) indices.push('commande'); if (annonce) indices.push('annonce');
  if (lienCommande) indices.push('lien-commande');
  if (ld) indices.push('schema-order');

  const montants = montantsEtiquetes(t);
  if (ld && ld.montant && !montants.prix) montants.prix = ld.montant;
  const nbMontants = montantsDe(t).length;
  if (montants.net || montants.prix || montants.total) indices.push('montant-etiquete'); else if (nbMontants) indices.push('montant');
  const limite = FAMILLES_VENTE.includes(evenement) ? limiteEnvoi(t, emailAt) : '';
  if (limite) indices.push('limite');
  const marketing = /\b(?:se desabonner|desinscri|unsubscribe|abmelden|annulla l'iscrizione|darse de baja)\b/.test(plat(t)) && F.marketing.test(plat(sujet));
  if (marketing) indices.push('marketing');

  // LE SCORE (affichage du faisceau ; la décision « sûre » est une RÈGLE, pas un seuil).
  let score = { authentifie: 3, domaine: 2, relais: 2, transfert: 1 }[exp.verdict] || 0;
  score += fs ? 4 : 2;
  if (commande) score += 2; if (annonce) score += 1; if (lienCommande) score += 1; if (ld) score += 1;
  if (indices.includes('montant-etiquete')) score += 2; else if (nbMontants) score += 1;
  if (limite) score += 1;
  if (marketing) score -= 3;
  const identite = !!(commande || annonce);
  const corpsAppuye = lienCommande || !!ld || indices.includes('montant-etiquete');
  // (28 déc., mail-ebay — « Cet objet n'a pas encore été vendu ? » rangé « à expédier ») eBay : un lien d'objet se trouve dans TOUTE
  // lettre d'information d'eBay, il ne prouve rien seul. « Sûre » seulement : un VRAI avis de vente (`estAvisVenteEbay`, le sujet)
  // avec une identité, OU un n° de COMMANDE eBay (12-34567-89012 : jamais dans une publicité) sous un sujet ou un corps de vente.
  // « À confirmer » (à vérifier, hors totaux) : la même chose sans identité, seulement sous un vrai avis de vente. Sinon RIEN :
  // l'e-mail suit son chemin et reste gardé (§5 : on ne jette aucun e-mail).
  const avisEbay = site === 'ebay' && estAvisVenteEbay(sujet);
  if (site === 'ebay' && !avisEbay) indices.push('sujet:pas-un-avis-de-vente');
  const preuveEbay = site !== 'ebay' || (avisEbay && identite) || !!commande;
  const sure = EXP_SURS.includes(exp.verdict) && identite && !marketing && preuveEbay && (!!fs || (!!fc && corpsAppuye));
  // « À confirmer » : un faisceau suffisant ET (le sujet qui le dit, ou une identité) — un corps seul sans identité
  // (une lettre d'information qui parle d'« articles vendus ») n'est jamais une vente, même à confirmer.
  const peutConfirmer = site === 'ebay' ? !marketing && (avisEbay || !!commande) : (!!fs || identite);
  const issue = sure ? 'sure' : score >= SEUIL_PROBABLE && peutConfirmer ? 'probable' : 'inconnu';
  const titre = (ld && ld.titre) || titreDuSujet(sujet) || '';
  return {
    site, expediteur: exp.verdict, evenement, issue, score, indices,
    raison: sure ? '' : site === 'ebay' && !peutConfirmer ? 'pas un avis de vente d’eBay' : !identite ? 'aucun n° de commande ni d’annonce sûr' : !EXP_SURS.includes(exp.verdict) ? 'transféré par toi : à confirmer' : 'indices insuffisants',
    champs: {
      commande, annonce,
      montant: { net: montants.net, prix: montants.prix, total: montants.total },
      titre: titre.replace(/\s+/g, ' ').slice(0, 160),
      // (28 déc.) Le SUJET de l'e-mail, pour l'affichage seulement (« à vérifier » le montre) — jamais une identité.
      sujet: sujet.replace(PREFIXE_TRANSFERT, '').replace(/\s+/g, ' ').trim().slice(0, 160),
      limite,
      lienCommande,
    },
  };
}

// ── L'IDENTITÉ D'UNE VENTE REÇUE PAR E-MAIL : SA ligne ─────────────────────
// `vente_email_{site}_c{commande}` (le n° de commande) sinon `…_a{annonce}` (l'annonce) ;
// sans identité : `…_m{empreinte du Message-ID}` (une ligne = un e-mail, « à confirmer »).
export const PREFIXE_VENTE_EMAIL = 'vente_email_';
const propreId = (x) => str(x).toUpperCase().replace(/[^A-Z0-9]/g, '_').slice(0, 40);
export function idsVenteEmail(site, champs) {
  const c = champs || {};
  const out = [];
  if (c.commande) out.push(`${PREFIXE_VENTE_EMAIL}${site}_c${propreId(c.commande)}`);
  if (c.annonce) out.push(`${PREFIXE_VENTE_EMAIL}${site}_a${propreId(c.annonce)}`);
  return out;
}

// (29 déc., revue e-mails #1 #35) LA LIGNE DÉJÀ RANGÉE d'une vente, trouvée par les champs qu'elle PORTE (`commande`, `annonce`),
// quand son id est l'autre identité. `lignes` : `{ id, commande, annonce }` projetées. Règle (identité seule, §5) :
//   · l'e-mail porte une commande ⇒ la ligne de la MÊME commande ; sinon une ligne SANS commande de la même annonce, si elle est seule ;
//   · l'e-mail ne porte que l'annonce ⇒ la ligne de cette annonce si elle est SEULE (deux commandes d'une même annonce ⇒ '' : rien deviné).
export function ligneVenteParIdentite(lignes, champs) {
  const c = champs || {}, s = (v) => String(v == null ? '' : v).trim();
  const L = (Array.isArray(lignes) ? lignes : []).filter((l) => l && s(l.id).startsWith(PREFIXE_VENTE_EMAIL));
  const cmd = s(c.commande), ann = s(c.annonce);
  if (cmd) {
    const m = L.filter((l) => s(l.commande) === cmd);
    if (m.length) return s(m[0].id);
    const sans = ann ? L.filter((l) => !s(l.commande) && s(l.annonce) === ann) : [];
    return sans.length === 1 ? s(sans[0].id) : '';
  }
  if (!ann) return '';
  const m = L.filter((l) => s(l.annonce) === ann);
  return m.length === 1 ? s(m[0].id) : '';
}

// LA FUSION d'un e-mail dans SA ligne (comparer-et-échanger côté route). Rend la nouvelle
// donnée, ou `undefined` si rien ne change (un rejeu du même e-mail ne change rien).
//   · une valeur connue n'est jamais remplacée par une autre (un vide ne remplace rien) ;
//   · une issue « sûre » ne redescend jamais à « probable » ;
//   · chaque évènement daté une fois (le premier e-mail qui le dit) ;
//   · une fin (annulation, retour) ne naît jamais seule : sans vente connue, elle est gardée
//     dans la ligne mais la ligne n'est pas une vente (`vente: false`).
export function fusionVenteEmail(cur, lu, { messageId = '', emailAt = '', recuLe = '' } = {}) {
  const prev = cur && typeof cur === 'object' ? cur : null;
  const c = lu.champs || {};
  const n = prev ? JSON.parse(JSON.stringify(prev)) : {
    site: lu.site, commande: '', annonce: '', titre: '', limite: '', montant: { net: null, prix: null, total: null },
    issue: lu.issue, evenements: {}, messages: [], premierAt: emailAt || recuLe, vente: false,
  };
  const vide = (v) => v == null || v === '';
  for (const k of ['commande', 'annonce', 'titre', 'limite', 'sujet']) if (vide(n[k]) && !vide(c[k])) n[k] = c[k];
  n.montant = n.montant || { net: null, prix: null, total: null };
  for (const k of ['net', 'prix', 'total']) if (!n.montant[k] && c.montant && c.montant[k]) n.montant[k] = c.montant[k];
  if (n.issue !== 'sure' && lu.issue === 'sure') n.issue = 'sure';
  n.evenements = n.evenements || {};
  if (!n.evenements[lu.evenement]) n.evenements[lu.evenement] = emailAt || recuLe;
  if (FAMILLES_VENTE.includes(lu.evenement)) { n.vente = true; if (!n.venduLe) n.venduLe = emailAt || recuLe; }
  n.lienCommande = !!(n.lienCommande || c.lienCommande);
  n.expediteur = n.expediteur === 'authentifie' ? n.expediteur : (lu.expediteur || n.expediteur || '');
  const mid = str(messageId).slice(0, 300);
  if (mid && !(n.messages || []).includes(mid)) n.messages = [...(n.messages || []), mid].slice(-20);
  if (prev && JSON.stringify(n) === JSON.stringify(prev)) return undefined;
  n.majLe = recuLe || emailAt;
  return n;
}

// VESTIAIRE · une ANNULATION sûre (même article) défait une vente connue PAR E-MAIL SEULEMENT (`sources: ['email']`) :
// plus « à expédier », l'état dit l'annulation (`vcVenteAnnulee` la lit). Une vente lue par l'extension n'est jamais
// touchée (elle relit l'état chez Vestiaire). Rend la nouvelle donnée ou `undefined` (rien à changer).
export function annulerVenteEmailVc(cur, productId, maintenant = new Date().toISOString()) {
  const d = cur && typeof cur === 'object' ? cur : null;
  if (!d || !d.ventes || typeof d.ventes !== 'object') return undefined;
  const pid = str(productId);
  const cle = d.ventes[pid] ? pid : Object.keys(d.ventes).find((k) => d.ventes[k] && str(d.ventes[k].productId) === pid);
  const v = cle ? d.ventes[cle] : null;
  if (!v || typeof v !== 'object') return undefined;
  const src = Array.isArray(v.sources) ? v.sources : [];
  if (!(src.length === 1 && src[0] === 'email')) return undefined;
  if (v.aExpedier === false && /annul/i.test(str(v.etat))) return undefined;
  return { ...d, ventes: { ...d.ventes, [cle]: { ...v, aExpedier: false, etat: 'Annulée (e-mail de Vestiaire)', annuleeLe: maintenant } } };
}
