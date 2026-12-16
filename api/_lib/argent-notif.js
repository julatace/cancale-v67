// api/_lib/argent-notif.js
// ────────────────────────────────────────────────────────────────────────────
// (15 nov., lot argent-plus) LES TEXTES DE DEUX NOTIFICATIONS D'ARGENT, 5 langues :
//   · `bilanMois` — le 1er du mois, le bilan du mois écoulé : « Ton bilan d’octobre »
//     / « Vendu 1 240 € · reçu au moins 980 € · URSSAF ≈ 121 € · 12 qui dorment » ;
//   · `seuil` — un seuil de l'année à 80 % ou 100 % (src/alertesSeuils.js `texteSeuil`,
//     la MÊME phrase que l'alerte de l'écran Argent).
// Les DONNÉES viennent des règles (src/bilanFinMois.js `donneesNotifBilan`, et
// `alertesSeuils`) : ici on n'écrit que des mots. La règle de rédaction
// (api/_lib/notif-redaction.js, sortes `bilanMois` et `seuil`) coupe à 40 / 90 et
// retire tout identifiant. « Pas su » : la partie n'est pas écrite (jamais « 0 € »),
// et « au moins 0 » ne se dit jamais. Jamais « encaissé ». Pur : aucun module Node.
// ────────────────────────────────────────────────────────────────────────────
import { texteSeuil } from '../../src/alertesSeuils.js';

const LOC = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' };
const MOIS = {
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  it: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
  de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
};
const langue = (l) => (LOC[String(l || '').slice(0, 2)] ? String(l).slice(0, 2) : 'fr');
// « 1 240 € », « 980,50 € » (« €1,240 » en anglais) ; zéro s'écrit « 0 € » (un vrai zéro).
export function eurosNotif(x, l = 'fr') {
  const n = Number(x);
  if (!Number.isFinite(n)) return '';
  const entier = Math.round(n * 100) % 100 === 0;
  try { return new Intl.NumberFormat(LOC[langue(l)], { style: 'currency', currency: 'EUR', minimumFractionDigits: entier ? 0 : 2, maximumFractionDigits: entier ? 0 : 2 }).format(n).replace(/ /g, ' '); }
  catch (_) { return `${n} €`; }
}
const T = {
  fr: { titre: (m) => `Ton bilan ${/^[aeiouyàâéèêîôû]/i.test(m) ? 'd’' : 'de '}${m}`, vendu: (e, am) => `Vendu ${am ? 'au moins ' : ''}${e}`, recu: (e, am) => `reçu ${am ? 'au moins ' : ''}${e}`,
    urssaf: (e, am) => `URSSAF ${am ? 'au moins ' : '≈ '}${e}`, regime: 'URSSAF : choisis ton régime', dorment: (n, am) => `${am ? 'au moins ' : ''}${n} qui dor${n > 1 ? 'ment' : 't'}`, voir: 'Le détail est dans Argent.' },
  en: { titre: (m) => `Your ${m} summary`, vendu: (e, am) => `Sold ${am ? 'at least ' : ''}${e}`, recu: (e, am) => `received ${am ? 'at least ' : ''}${e}`,
    urssaf: (e, am) => `URSSAF ${am ? 'at least ' : '≈ '}${e}`, regime: 'URSSAF: choose your status', dorment: (n, am) => `${am ? 'at least ' : ''}${n} not selling`, voir: 'Details in Money.' },
  es: { titre: (m) => `Tu balance de ${m}`, vendu: (e, am) => `Vendido ${am ? 'al menos ' : ''}${e}`, recu: (e, am) => `recibido ${am ? 'al menos ' : ''}${e}`,
    urssaf: (e, am) => `URSSAF ${am ? 'al menos ' : '≈ '}${e}`, regime: 'URSSAF: elige tu régimen', dorment: (n, am) => `${am ? 'al menos ' : ''}${n} sin venderse`, voir: 'El detalle está en Dinero.' },
  it: { titre: (m) => `Il tuo bilancio di ${m}`, vendu: (e, am) => `Venduto ${am ? 'almeno ' : ''}${e}`, recu: (e, am) => `ricevuto ${am ? 'almeno ' : ''}${e}`,
    urssaf: (e, am) => `URSSAF ${am ? 'almeno ' : '≈ '}${e}`, regime: 'URSSAF: scegli il tuo regime', dorment: (n, am) => `${am ? 'almeno ' : ''}${n} ferm${n > 1 ? 'i' : 'o'}`, voir: 'Il dettaglio è in Denaro.' },
  de: { titre: (m) => `Deine Bilanz ${m}`, vendu: (e, am) => `Verkauft ${am ? 'mindestens ' : ''}${e}`, recu: (e, am) => `erhalten ${am ? 'mindestens ' : ''}${e}`,
    urssaf: (e, am) => `URSSAF ${am ? 'mindestens ' : '≈ '}${e}`, regime: 'URSSAF: wähle deinen Status', dorment: (n, am) => `${am ? 'mindestens ' : ''}${n} liegen`, voir: 'Details unter Geld.' },
};
// Les morceaux dans l'ordre d'importance ; on garde ceux qui TIENNENT (90), jamais un
// morceau coupé au milieu.
const assembler = (parts, max) => { let out = ''; for (const p of parts.filter(Boolean)) { const x = out ? `${out} · ${p}` : p; if (x.length <= max) out = x; } return out; };

export function redigerBilanMois(d, { langue: lg = 'fr', max = 90 } = {}) {
  const l = langue(lg), t = T[l];
  const m = /^(\d{4})-(\d{2})$/.exec(String(d && d.ym || ''));
  if (!m) return null;
  const nom = `${MOIS[l][Number(m[2]) - 1]}${l === 'de' || l === 'en' ? ` ${m[1]}` : ''}`;
  const e = (x) => eurosNotif(x, l);
  const parts = [
    d.vendu ? t.vendu(e(d.vendu.eur), d.vendu.auMoins) : '',
    d.recu ? t.recu(e(d.recu.eur), d.recu.auMoins) : '',
    d.urssaf ? (d.urssaf.etat === 'su' ? t.urssaf(e(d.urssaf.apayer), d.urssaf.auMoins) : d.urssaf.etat === 'regime' ? t.regime : '') : '',
    d.dorment && d.dorment.n > 0 ? t.dorment(d.dorment.n, d.dorment.auMoins) : '',
  ];
  const corps = assembler(parts, max);
  if (!corps) return null;
  return { title: t.titre(nom), body: corps.charAt(0).toUpperCase() + corps.slice(1), ligne: assembler(parts.slice(0, 2), max - 20) };
}

// `d` = une alerte de `alertesADire` (src/alertesSeuils.js), sans rien d'autre.
export function redigerSeuil(d, { langue: lg = 'fr' } = {}) {
  const x = texteSeuil(d, langue(lg));
  if (!x) return null;
  return { title: x.titre, body: x.court, ligne: x.ou };
}

// (7 déc., fix-mails-bilan-masse) LE BILAN DE LA SEMAINE (la notification du dimanche soir, rattrapage lundi → mercredi) :
// les DONNÉES viennent de `calculerBilan` (api/_lib/bilan-semaine.js), les mots d'ici, dans la langue du compte.
// Avant, le texte français de `texteBilan` (4 phrases) passait tel quel : coupé à 90 caractères, il perdait « À expédier »
// — le seul geste — derrière « Vendu : au moins … — sans shop_x (lu samedi), … », et un compte allemand le lisait en
// français. L'ORDRE est celui de l'importance : le geste d'abord (les colis à envoyer), puis vendu, reçu, qui dorment ;
// on garde les morceaux ENTIERS qui tiennent, jamais un morceau coupé. Les comptes pas relus ne sont pas nommés ici
// (l'écran « Ma semaine » les nomme) : « ventes pas toutes lues » le dit. Aucun site nommé (un vendeur sans Vinted).
//   d = { lundi, dimanche (AAAA-MM-JJ), colis: { n, auMoins } | null, vendu: { n, eur, auMoins } | { pasLu: true } | null,
//         recu: { eur, auMoins } | null, dorment: { n, auMoins } | null }
const TS = {
  fr: { titre: (a, b) => `Ta semaine du ${a} au ${b}`, colis: (n, am) => `${am ? 'au moins ' : ''}${n} colis à envoyer`, rienColis: 'rien à envoyer',
    vendu: (n, e, am) => `vendu ${am ? 'au moins ' : ''}${e} (${n} vente${n > 1 ? 's' : ''})`, aucune: 'aucune vente', pasLu: 'ventes pas toutes lues',
    benef: (e, c, n) => `bénéfice brut ${e}${c < n ? ` (${c} sur ${n})` : ''}`, gestes: (n) => `${n} geste${n > 1 ? 's' : ''} à faire`, autres: (n) => `+${n} geste${n > 1 ? 's' : ''}` },
  en: { titre: (a, b) => `Your week, ${a} – ${b}`, colis: (n, am) => `${am ? 'at least ' : ''}${n} parcel${n > 1 ? 's' : ''} to send`, rienColis: 'nothing to send',
    vendu: (n, e, am) => `sold ${am ? 'at least ' : ''}${e} (${n} sale${n > 1 ? 's' : ''})`, aucune: 'no sale', pasLu: 'sales not all read',
    benef: (e, c, n) => `gross profit ${e}${c < n ? ` (${c} of ${n})` : ''}`, gestes: (n) => `${n} thing${n > 1 ? 's' : ''} to do`, autres: (n) => `+${n} to do` },
  es: { titre: (a, b) => `Tu semana del ${a} al ${b}`, colis: (n, am) => `${am ? 'al menos ' : ''}${n} paquete${n > 1 ? 's' : ''} por enviar`, rienColis: 'nada que enviar',
    vendu: (n, e, am) => `vendido ${am ? 'al menos ' : ''}${e} (${n} venta${n > 1 ? 's' : ''})`, aucune: 'ninguna venta', pasLu: 'ventas no leídas del todo',
    benef: (e, c, n) => `beneficio bruto ${e}${c < n ? ` (${c} de ${n})` : ''}`, gestes: (n) => `${n} tarea${n > 1 ? 's' : ''} por hacer`, autres: (n) => `+${n} tarea${n > 1 ? 's' : ''}` },
  it: { titre: (a, b) => `La tua settimana ${a} – ${b}`, colis: (n, am) => `${am ? 'almeno ' : ''}${n} pacc${n > 1 ? 'hi' : 'o'} da spedire`, rienColis: 'niente da spedire',
    vendu: (n, e, am) => `venduto ${am ? 'almeno ' : ''}${e} (${n} vendit${n > 1 ? 'e' : 'a'})`, aucune: 'nessuna vendita', pasLu: 'vendite non tutte lette',
    benef: (e, c, n) => `utile lordo ${e}${c < n ? ` (${c} su ${n})` : ''}`, gestes: (n) => `${n} cos${n > 1 ? 'e' : 'a'} da fare`, autres: (n) => `+${n} da fare` },
  de: { titre: (a, b) => `Deine Woche ${a} – ${b}`, colis: (n, am) => `${am ? 'mindestens ' : ''}${n} Paket${n > 1 ? 'e' : ''} zu versenden`, rienColis: 'nichts zu versenden',
    vendu: (n, e, am) => `verkauft ${am ? 'mindestens ' : ''}${e} (${n} Verk${n > 1 ? 'äufe' : 'auf'})`, aucune: 'kein Verkauf', pasLu: 'Verkäufe nicht alle gelesen',
    benef: (e, c, n) => `Bruttogewinn ${e}${c < n ? ` (${c} von ${n})` : ''}`, gestes: (n) => `${n} Aufgabe${n > 1 ? 'n' : ''}`, autres: (n) => `+${n} Aufgabe${n > 1 ? 'n' : ''}` },
};
const jourCourtNotif = (ymd, l) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ymd || ''))) return '';
  try { return new Date(`${ymd}T12:00:00Z`).toLocaleDateString(LOC[l], { timeZone: 'Europe/Paris', day: 'numeric', month: 'short' }); } catch (_) { return ymd; }
};
export function redigerBilanSemaine(d, { langue: lg = 'fr', max = 90 } = {}) {
  const l = langue(lg), t = T[l], s = TS[l];
  if (!d || typeof d !== 'object') return null;
  const a = jourCourtNotif(d.lundi, l), b = jourCourtNotif(d.dimanche, l);
  if (!a || !b) return null;
  const e = (x) => eurosNotif(x, l);
  const n = (x) => (Number.isInteger(Number(x)) && Number(x) >= 0 ? Number(x) : null);
  const c = d.colis && n(d.colis.n) != null ? d.colis : null;
  const v = d.vendu;
  // (15 déc., « Bilan du dimanche », choix de Julien) À L'ÉCRAN : vendu, bénéfice brut, les colis, les gestes de la semaine
  // (leur NOMBRE : l'écran qu'ouvre la notification les nomme), ce qui dort, le reçu. À 90 caractères on garde par
  // PRIORITÉ (§2.7, la règle du 7 déc. « le geste d'abord ») : les colis à envoyer, puis vendu, bénéfice, gestes, qui
  // dorment, reçu — chaque morceau ENTIER, jamais coupé. Colis nommés ⇒ les autres gestes disent « +2 gestes ».
  // Le bénéfice : jamais « au moins » (src/beneficeNoms.js), sa couverture « (4 sur 5) » ; absent ⇒ pas écrit (jamais 0 €).
  const be = d.benefice && Number.isFinite(Number(d.benefice.eur)) && n(d.benefice.n) > 0 && n(d.benefice.nCout) != null ? d.benefice : null;
  const ng = n(d.gestes);
  const colisTxt = c ? (c.n > 0 ? s.colis(c.n, !!c.auMoins) : (c.auMoins ? '' : s.rienColis)) : '';
  const colisNomme = !!(c && c.n > 0);
  const P = [   // [priorité, ordre à l'écran, texte]
    [1, 3, colisNomme ? colisTxt : ''],
    [2, 1, v && v.pasLu ? s.pasLu : v && n(v.n) != null ? (v.n > 0 ? s.vendu(v.n, e(v.eur), !!v.auMoins) : s.aucune) : ''],
    [3, 2, be ? s.benef(e(be.eur), be.nCout, be.n) : ''],
    [4, 4, ng > 0 ? (colisNomme ? (ng > 1 ? s.autres(ng - 1) : '') : s.gestes(ng)) : ''],
    [5, 5, d.dorment && n(d.dorment.n) > 0 ? t.dorment(d.dorment.n, !!d.dorment.auMoins) : ''],
    [6, 3, colisNomme ? '' : colisTxt],
    // « Au moins 0 € » ne se dit jamais (§5) : un reçu partiel nul n'est pas écrit.
    [7, 6, d.recu && Number.isFinite(Number(d.recu.eur)) && !(d.recu.auMoins && !(Number(d.recu.eur) > 0)) ? t.recu(e(d.recu.eur), !!d.recu.auMoins) : ''],
  ].filter((x) => x[2]);
  const pris = [];
  const joint = (xs) => [...xs].sort((a, b) => a[1] - b[1] || a[0] - b[0]).map((x) => x[2]).join(' · ');
  for (const x of [...P].sort((a, b) => a[0] - b[0])) if (joint([...pris, x]).length <= max) pris.push(x);
  const parts = [...pris].sort((a, b) => a[1] - b[1] || a[0] - b[0]).map((x) => x[2]);
  const corps = assembler(parts, max);
  if (!corps) return null;
  return { title: s.titre(a, b), body: corps.charAt(0).toUpperCase() + corps.slice(1), ligne: assembler(parts.slice(0, 2), max - 20) };
}
