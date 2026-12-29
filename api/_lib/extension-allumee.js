// api/_lib/extension-allumee.js
// ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// (19 déc., Julien : « si l'extension est allumée, ça sert à rien d'envoyer le mail en double ».)
// L'E-MAIL SE TAIT QUAND L'EXTENSION DIT DÉJÀ LA MÊME CHOSE. Une règle PURE (`decisionPushEmail`) et sa lecture
// (`faitsPushEmail`), appelées par api/email-inbound.js pour les offres et les messages Vinted (les ventes partagent
// déjà la clé `sale-tx{tx}` avec l'extension : une vente ne sonne qu'une fois, par l'une ou l'autre).
//   1. PAR IDENTITÉ d'abord : l'extension a DÉJÀ sonné CETTE conversation (registre `push_serveur_vu`, `capteMsgAt`
//      pour un message, `capteOffreAt` pour une offre, écrits par api/_lib/push-capte.js) dans les 45 min ⇒ rien ;
//   2. L'EXTENSION ALLUMÉE SUR CE COMPTE : une présence (`presence_*`, écrite chaque minute par l'extension) fraîche de
//      moins de 4 min (« allumée » < 3 min + 1 min de tolérance technique — pas une fenêtre arbitraire) qui porte CE
//      compte Vinted (son uid, jamais un nom), ET SON réglage « Sur mon téléphone » de cette sorte allumé (`capteActif` :
//      offres oui par défaut, messages non) ⇒ c'est l'extension qui sonnera, l'e-mail se tait ;
//   3. « PAS SU » (une lecture ratée, aucune présence lisible) ⇒ L'E-MAIL SONNE : jamais avalé en silence.
// L'e-mail lui-même est TOUJOURS rangé (§5 Emails) : seule la notification est sautée.
// ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
import { proprietaireCourant } from './owner.js';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { prefsDuVendeur } from './push.js';
import { capteActif } from './notif-textes.js';
import { estConv, cleRegistreConv } from './conv-vinted.js';   // (27 déc.) son n° OU son uuid

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const cle = () => process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY || '';
export const PRESENCE_TOLERANCE_MS = 3 * 60000 + 60000;
export const IDENTITE_FENETRE_MS = 45 * 60000;
const RE_N = /^\d{1,20}$/;
const SORTE_CAPTE = { offre: 'offres', message: 'messages', vente: 'ventes' };
const CHAMP_REGISTRE = { offre: 'capteOffreAt', message: 'capteMsgAt' };

// PUR. true = une extension allumée porte CE compte · false = aucune · null = pas su.
export function extensionPorteCompte(presences, uid, maintenant = Date.now()) {
  if (!Array.isArray(presences)) return null;
  const u = String(uid || '');
  if (!RE_N.test(u)) return null;
  return presences.some((p) => {
    const at = Number(p && p.atMs);
    if (!(at > 0) || maintenant - at >= PRESENCE_TOLERANCE_MS || at > maintenant + 120000) return false;
    return Array.isArray(p.comptes) && p.comptes.some((c) => c && (c.site || 'vinted') === 'vinted' && String(c.id) === u);
  });
}

// PUR. `registre` : l'entrée `push_serveur_vu.c.k{conv}` (undefined = absente, null = pas su).
// Rend { sonner: bool, raison }.
export function decisionPushEmail({ sorte, uid, presences, prefs, registre, tx, maintenant = Date.now() }) {
  // (22 déc., décision de Julien : « on se base sur les mails si l'extension est éteinte ») UNE VENTE AUSSI. L'e-mail
  // n'est que le SECOURS : extension allumée sur ce compte (et SON réglage « ventes » allumé) ⇒ l'e-mail se tait ;
  // éteinte ou pas su ⇒ il sonne, sous la clé de SA transaction (`sale-tx{tx}`, la même que l'extension : jamais deux).
  // Sans n° de transaction (identité inconnue) : il ne sonne QUE si l'extension est PROUVÉE éteinte (rien ne pourrait
  // alors sonner deux fois) ; allumée ou pas su ⇒ rien (la vente est rangée, l'écran la montre).
  if (sorte === 'vente') {
    const porte = extensionPorteCompte(presences, uid, maintenant);
    const aTx = /^\d{3,20}$/.test(String(tx || ''));
    if (!aTx) return porte === false ? { sonner: true, raison: 'sans transaction, extension éteinte — l’e-mail sonne' } : { sonner: false, raison: 'sans transaction et extension pas prouvée éteinte — rien' };
    if (porte !== true) return { sonner: true, raison: porte === null ? 'présence pas sue — l’e-mail sonne' : 'extension éteinte sur ce compte' };
    if (!prefs || typeof prefs !== 'object') return { sonner: true, raison: 'réglages pas sus — l’e-mail sonne' };
    if (!capteActif(prefs, 'ventes')) return { sonner: true, raison: 'l’extension ne sonne pas les ventes' };
    return { sonner: false, raison: 'extension allumée sur ce compte — elle sonne' };
  }
  const champ = CHAMP_REGISTRE[sorte];
  if (!champ) return { sonner: true, raison: 'sorte non concernée' };
  const at = registre && typeof registre === 'object' ? Number(registre[champ]) || 0 : 0;
  if (at > 0 && maintenant - at < IDENTITE_FENETRE_MS && at <= maintenant + 60000) return { sonner: false, raison: 'déjà sonné par l’extension (même conversation)' };
  const porte = extensionPorteCompte(presences, uid, maintenant);
  if (porte !== true) return { sonner: true, raison: porte === null ? 'présence pas sue — l’e-mail sonne' : 'extension éteinte sur ce compte' };
  if (!prefs || typeof prefs !== 'object') return { sonner: true, raison: 'réglages pas sus — l’e-mail sonne' };
  if (!capteActif(prefs, SORTE_CAPTE[sorte])) return { sonner: true, raison: 'l’extension ne sonne pas cette sorte' };
  return { sonner: false, raison: 'extension allumée sur ce compte — elle sonne' };
}

async function lire(chemin) {
  const owner = proprietaireCourant();
  if (!owner || !cle()) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/${chemin}${chemin.includes('?') ? '&' : '?'}owner=eq.${encodeURIComponent(owner)}`, { headers: { ...sbCle(cle()) } });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? j : null;
  } catch (_) { return null; }
}

// Les faits (projections scalaires, §4.4), puis la décision. Toute erreur ⇒ l'e-mail sonne.
export async function pushEmailDecide({ sorte, uid, conv, tx, maintenant = Date.now() }) {
  try {
    const c = String(conv || '');
    const [presences, reg, prefs] = await Promise.all([
      lire('app_data?id=like.presence_*&select=atMs:meta->>atMs,comptes:data->comptes&limit=50'),
      estConv(c) ? lire(`app_data?id=eq.push_serveur_vu&select=v:data->c->${cleRegistreConv(c)}`) : Promise.resolve([]),
      prefsDuVendeur().catch(() => null),
    ]);
    const registre = reg === null ? null : reg[0] && reg[0].v && typeof reg[0].v === 'object' ? reg[0].v : undefined;
    return decisionPushEmail({ sorte, uid, presences, prefs, registre, tx, maintenant });
  } catch (_) { return { sonner: true, raison: 'erreur — l’e-mail sonne' }; }
}
