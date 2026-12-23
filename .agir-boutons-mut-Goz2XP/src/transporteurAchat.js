// ════════════════════════════════════════════════════════════════════════════
//  LE TRANSPORTEUR DE CHAQUE ACHAT — UNE règle (1er déc. 2026, lot achats-suivi-complet)
//  Julien : « Dans les achats, il n'y a pas tous les transporteurs. Je veux vraiment tous les transporteurs pour chaque
//  annonce. »
//
//  MESURÉ (base de production, lecture seule, nombres seulement — docs/passation/2026-12-01-achats-suivi-complet.md) :
//  la ligne de suivi Vinted d'un achat (`harvest_{uid}_suivi_{tx}`) écrit des CODES de trajet — « MONDIAL », « CHRONOPOST »,
//  « BRT-SHOP-IT », « SEUR-SHOP-ES », « PRO-CARRIER » — ou RIEN (19 lignes sur 52), le transporteur étant alors celui qui a
//  répondu pour SON n° (`transp_{c}_{n°}`) ou celui de l'e-mail du MÊME n°. Avant ce lot, BRT et SEUR n'étaient connus de
//  personne (aucun logo : la case restait « — »), « PRO-CARRIER » était recopié comme un nom, et un achat sans aucune
//  source ne disait rien du tout sur sa rangée.
//
//  LA RÈGLE (par IDENTITÉ seulement — §5 ; jamais le titre, le vendeur, le prix) :
//    1. la règle commune `transporteurDuColis` (src/transporteursVisuels.js) sur SON n° : la ligne du transporteur qui a
//       RÉPONDU, puis ce que la plateforme ÉCRIT pour CET achat (sa ligne de suivi Vinted, le colis relié par SA transaction
//       ou SA conversation — « autre », l'e-mail de Vinted, n'en est pas un), puis l'e-mail du MÊME n°, puis la FORME du n° ;
//    2. rien de tout ça ⇒ « Transporteur pas encore dit », AVEC sa raison : `pas-expedie` (Vinted n'a pas encore de colis),
//       `suivi-pas-lu` (aucun n° lu pour cet achat), `muet` (un n° est lu mais aucune source ne nomme son transporteur).
//  La transaction Vinted d'un achat ne nomme pas le transporteur (MESURÉ : `shipment` = id, status, status_title,
//  status_updated_at) : elle ne sert ici à rien, et ce n'est pas inventé.
// ════════════════════════════════════════════════════════════════════════════
import { transporteurDuColis, cleStatTransporteur } from './transporteursVisuels.js';

const str = (v) => (v == null ? '' : String(v).trim());
const nomme = (c) => { const s = str(c); return s && !/^autre$/i.test(s) ? s : ''; };

// declares : les textes écrits par les sources reliées à CET achat, du plus sûr au moins sûr (le premier qui nomme gagne,
// la règle commune départage ensuite avec la ligne du transporteur et l'e-mail du n°).
// suivi : SON n° ; transp, suivisEmail : ceux de `transporteurDuColis` ; etape : `etapeAchat` (step 0 annulé, 1 payé…).
export function transporteurAchat({ declares = [], suivi = '', transp = null, suivisEmail = null, etape = null } = {}) {
  const declare = (Array.isArray(declares) ? declares : [declares]).map(nomme).find(Boolean) || '';
  const t = transporteurDuColis({ declare, suivi: str(suivi), transp, suivisEmail });
  if (t && (t.cle || t.nom)) return { ...t, dit: true, raison: '', cleStat: cleStatTransporteur(t) };
  const step = etape && Number.isFinite(Number(etape.step)) ? Number(etape.step) : null;
  const raison = str(suivi) ? 'muet' : step != null && step <= 1 ? 'pas-expedie' : 'suivi-pas-lu';
  return { cle: null, nom: '', source: null, dit: false, raison, cleStat: 'pas-lu' };
}

// Combien d'achats d'une liste ont un transporteur DIT, et pourquoi les autres non (une phrase par raison, jamais par ligne).
export function couvertureTransporteurs(resultats) {
  const L = Array.isArray(resultats) ? resultats.filter(Boolean) : [];
  const raisons = {};
  for (const r of L) if (!r.dit) raisons[r.raison] = (raisons[r.raison] || 0) + 1;
  return { total: L.length, dits: L.filter((r) => r.dit).length, raisons };
}
