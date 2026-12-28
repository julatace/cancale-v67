// ════════════════════════════════════════════════════════════════════════════
// LA NOTIFICATION DE FIN D'UN LOT D'AUTOMATISATION (23 déc., ext. 5.791) — le texte, en cinq langues
// ════════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « quand je fais des envois de messages aux favoris, des choses comme ça, ouais, je voudrais bien une
// petite notif ». UNE notification par lot terminé (jamais une par message), seulement si au moins un geste est parti ou a
// échoué ; les chiffres sont ceux du bilan serveur (`bilanFavoris`, src/favorisProgression.js ; les issues relues de
// chaque commande d'une série) ; « pas su » ⇒ aucun chiffre inventé.
//   · favoris : « Favoris : 12 messages envoyés · 2 non envoyés » / « texte refusé par Vinted · 1 à vérifier sur Vinted » ;
//   · une série de republications : « 8 articles republiés, 1 pas fait » / « N°103 : … ».
// Règles PURES (aucune lecture) : api/_lib/favoris.js et api/_lib/distance-notif.js en tirent leur repli français, et
// api/_lib/notif-redaction.js (sortes `finFavoris`, `finLot`) le texte dans la langue du compte.
import { TITRE_MAX, couperMot, montantClair, nomCourt } from './notif-redaction.js';   // lus dans une fonction seulement (import circulaire, voir notif-sortes.js)
const L = ['fr', 'en', 'es', 'it', 'de'];
const lg = (l) => (L.includes(l) ? l : 'fr');
const ent = (x) => (Number.isInteger(x) && x >= 0 ? x : null);

// Les raisons COURTES (un mot ou deux) des refus et des sauts les plus fréquents ; une autre ⇒ le mot générique.
const RAISONS = {
  texte_refuse: ['texte refusé par Vinted', 'text refused by Vinted', 'texto rechazado por Vinted', 'testo rifiutato da Vinted', 'Text von Vinted abgelehnt'],
  texte_interdit: ['texte interdit (lien, e-mail…)', 'text not allowed (link, e-mail…)', 'texto no permitido (enlace, e-mail…)', 'testo non consentito (link, e-mail…)', 'Text nicht erlaubt (Link, E-Mail…)'],
  offre_refusee: ['offre refusée par Vinted', 'offer refused by Vinted', 'oferta rechazada por Vinted', 'offerta rifiutata da Vinted', 'Angebot von Vinted abgelehnt'],
  vinted_robot: ['vérification anti-robot de Vinted', 'Vinted anti-bot check', 'verificación anti-robot de Vinted', 'verifica anti-robot di Vinted', 'Vinted-Robotercheck'],
  pause_vinted: ['Vinted demande de ralentir', 'Vinted asks to slow down', 'Vinted pide ir más despacio', 'Vinted chiede di rallentare', 'Vinted bittet zu bremsen'],
  annonce_indisponible: ['articles vendus ou indisponibles', 'items sold or unavailable', 'artículos vendidos o no disponibles', 'articoli venduti o non disponibili', 'Artikel verkauft oder nicht verfügbar'],
  conversation_deja_contactee: ['déjà en conversation', 'already in a conversation', 'ya en conversación', 'già in conversazione', 'schon im Gespräch'],
  offre_sous_plancher: ['offre sous le prix mini', 'offer below minimum price', 'oferta bajo el precio mínimo', 'offerta sotto il prezzo minimo', 'Angebot unter Mindestpreis'],
  acheteur_a_repondu: ['l’acheteur a répondu', 'the buyer replied', 'el comprador respondió', 'l’acquirente ha risposto', 'Käufer hat geantwortet'],
  favori_trop_ancien: ['favoris trop anciens', 'favourites too old', 'favoritos demasiado antiguos', 'preferiti troppo vecchi', 'Favoriten zu alt'],
  contacte_30j: ['déjà contactés ce mois-ci', 'already contacted this month', 'ya contactados este mes', 'già contattati questo mese', 'diesen Monat schon kontaktiert'],
  quota_extension: ['limite d’actions de l’heure', 'hourly action limit', 'límite de acciones por hora', 'limite di azioni orario', 'Aktionslimit pro Stunde'],
  // 28 déc. (favauto2) : pourquoi la série automatique ne peut plus envoyer (les favoris restent EN FILE, rien n'est perdu).
  quota_jour: ['limite du jour atteinte', 'daily limit reached', 'límite diario alcanzado', 'limite giornaliero raggiunto', 'Tageslimit erreicht'],
  jour: ['limite d’actions du jour', 'daily action limit', 'límite de acciones del día', 'limite di azioni del giorno', 'Aktionslimit des Tages'],
  hors_horaires: ['hors de tes horaires', 'outside your hours', 'fuera de tu horario', 'fuori dai tuoi orari', 'außerhalb deiner Zeiten'],
  pause: ['pause de sécurité de VRM', 'VRM safety pause', 'pausa de seguridad de VRM', 'pausa di sicurezza di VRM', 'VRM-Sicherheitspause'],
  onglet: ['aucun onglet Vinted ouvert', 'no Vinted tab open', 'ninguna pestaña de Vinted abierta', 'nessuna scheda Vinted aperta', 'kein Vinted-Tab offen'],
  session: ['session Vinted à renouveler', 'Vinted session to renew', 'sesión de Vinted por renovar', 'sessione Vinted da rinnovare', 'Vinted-Sitzung erneuern'],
  verification: ['vérification demandée par Vinted', 'Vinted asks for a check', 'Vinted pide una verificación', 'Vinted chiede una verifica', 'Vinted verlangt eine Prüfung'],
  compte: ['autre compte dans l’onglet Vinted', 'another account in the Vinted tab', 'otra cuenta en la pestaña de Vinted', 'altro account nella scheda Vinted', 'anderes Konto im Vinted-Tab'],
  autre: ['refusés', 'refused', 'rechazados', 'rifiutati', 'abgelehnt'],
};
export const raisonCourte = (code, langue) => (RAISONS[code] || RAISONS.autre)[L.indexOf(lg(langue))];

const W = {
  fr: { enFile: (n) => `${n} en file`, envC: (n) => `${n} envoyé${n > 1 ? 's' : ''}`, reprise: (h) => `reprise ${h}`, regr: (n) => `${n} favori${n > 1 ? 's' : ''} regroupé${n > 1 ? 's' : ''} (même acheteur)`, fav: 'Favoris', env: (n) => `${n} message${n > 1 ? 's' : ''} envoyé${n > 1 ? 's' : ''}`, envSur: (n, t) => `${n} message${n > 1 ? 's' : ''} envoyé${n > 1 ? 's' : ''} sur ${t}`, non: (n) => `${n} non envoyé${n > 1 ? 's' : ''}`, verif: (n) => `${n} à vérifier sur Vinted`, stop: 'file interrompue, ouvre VRM pour voir pourquoi', fini: 'Série terminée', ok: 'Tout est parti.',
    repub: (n) => `${n} article${n > 1 ? 's' : ''} republié${n > 1 ? 's' : ''}`, pas: (n) => `${n} pas fait${n > 1 ? 's' : ''}`, tout: 'Tout est fait, vérifié par l’extension.', voir: 'ouvre VRM pour voir pourquoi' },
  en: { enFile: (n) => `${n} queued`, envC: (n) => `${n} sent`, reprise: (h) => `resumes ${h}`, regr: (n) => `${n} favourite${n > 1 ? 's' : ''} grouped (same buyer)`, fav: 'Favourites', env: (n) => `${n} message${n > 1 ? 's' : ''} sent`, envSur: (n, t) => `${n} of ${t} message${t > 1 ? 's' : ''} sent`, non: (n) => `${n} not sent`, verif: (n) => `${n} to check on Vinted`, stop: 'queue stopped, open VRM to see why', fini: 'Batch finished', ok: 'Everything went out.',
    repub: (n) => `${n} item${n > 1 ? 's' : ''} relisted`, pas: (n) => `${n} not done`, tout: 'All done, checked by the extension.', voir: 'open VRM to see why' },
  es: { enFile: (n) => `${n} en cola`, envC: (n) => `${n} enviado${n > 1 ? 's' : ''}`, reprise: (h) => `se reanuda ${h}`, regr: (n) => `${n} favorito${n > 1 ? 's' : ''} agrupado${n > 1 ? 's' : ''} (mismo comprador)`, fav: 'Favoritos', env: (n) => `${n} mensaje${n > 1 ? 's' : ''} enviado${n > 1 ? 's' : ''}`, envSur: (n, t) => `${n} de ${t} mensaje${t > 1 ? 's' : ''} enviado${t > 1 ? 's' : ''}`, non: (n) => `${n} sin enviar`, verif: (n) => `${n} por revisar en Vinted`, stop: 'cola interrumpida, abre VRM para ver por qué', fini: 'Serie terminada', ok: 'Todo ha salido.',
    repub: (n) => `${n} artículo${n > 1 ? 's' : ''} republicado${n > 1 ? 's' : ''}`, pas: (n) => `${n} sin hacer`, tout: 'Todo hecho, comprobado por la extensión.', voir: 'abre VRM para ver por qué' },
  it: { enFile: (n) => `${n} in coda`, envC: (n) => `${n} inviat${n > 1 ? 'i' : 'o'}`, reprise: (h) => `riprende ${h}`, regr: (n) => `${n} preferit${n > 1 ? 'i' : 'o'} raggruppat${n > 1 ? 'i' : 'o'} (stesso acquirente)`, fav: 'Preferiti', env: (n) => `${n} messagg${n > 1 ? 'i' : 'io'} inviat${n > 1 ? 'i' : 'o'}`, envSur: (n, t) => `${n} messagg${n > 1 ? 'i' : 'io'} inviat${n > 1 ? 'i' : 'o'} su ${t}`, non: (n) => `${n} non inviat${n > 1 ? 'i' : 'o'}`, verif: (n) => `${n} da verificare su Vinted`, stop: 'coda interrotta, apri VRM per vedere perché', fini: 'Serie terminata', ok: 'È partito tutto.',
    repub: (n) => `${n} articol${n > 1 ? 'i' : 'o'} ripubblicat${n > 1 ? 'i' : 'o'}`, pas: (n) => `${n} non fatt${n > 1 ? 'i' : 'o'}`, tout: 'Tutto fatto, verificato dall’estensione.', voir: 'apri VRM per vedere perché' },
  de: { enFile: (n) => `${n} wartend`, envC: (n) => `${n} gesendet`, reprise: (h) => `weiter ${h}`, regr: (n) => `${n} Favorit${n > 1 ? 'en' : ''} gebündelt (gleicher Käufer)`, fav: 'Favoriten', env: (n) => `${n} Nachricht${n > 1 ? 'en' : ''} gesendet`, envSur: (n, t) => `${n} von ${t} gesendet`, non: (n) => `${n} nicht gesendet`, verif: (n) => `${n} auf Vinted prüfen`, stop: 'Warteschlange gestoppt, öffne VRM für den Grund', fini: 'Serie beendet', ok: 'Alles ist raus.',
    repub: (n) => `${n} neu eingestellt`, pas: (n) => `${n} nicht erledigt`, tout: 'Alles erledigt, von der Erweiterung geprüft.', voir: 'öffne VRM für den Grund' },
};

// La plus fréquente d'un compte par code ({ code: n }), sinon null.
const premiere = (o) => { const e = Object.entries(o && typeof o === 'object' ? o : {}).filter(([, n]) => Number(n) > 0).sort((a, b) => b[1] - a[1]); return e.length ? e[0][0] : null; };

// Les nombres d'une file de favoris finie, tirés du bilan serveur (`fin.bilan` = bilanFavoris du lot). Sans bilan, les
// compteurs de la fin (`envoyes`, `interrompus`, `incertains`) — lus, jamais devinés ; rien de lu ⇒ null partout.
export function nombresFinFavoris(fin) {
  const f = fin && typeof fin === 'object' ? fin : {};
  const b = f.bilan && typeof f.bilan === 'object' ? f.bilan : null;
  if (b) {
    const envoyes = ent(b.envoyes), refuses = ent(b.refuses) || 0, sautes = ent(b.sautes) || 0, incertains = ent(b.incertains) || 0;
    // 28 déc. : une file ARRÊTÉE (plafond, Vinted…) laisse des favoris en attente : ils ne sont pas partis, ils comptent dans les
    //   « non envoyés », avec la raison de l'arrêt (« 12 messages envoyés sur 15 » / « 3 non envoyés : limite d’actions de l’heure »).
    const restent = f.interrompue === true ? ent(b.attente) || 0 : 0;
    // 28 déc. (« lance tout ») : les favoris d'une personne déjà écrite dans la série sont « regroupés (même acheteur) » — un
    //   message par acheteur, ce n'est pas un échec : ils sortent des « non envoyés » et du total des messages, et sont dits à part.
    const regroupes = ent(b.parSaut && b.parSaut.meme_acheteur) || 0, parSaut = { ...(b.parSaut || {}) }; delete parSaut.meme_acheteur;
    const raison = (f.interrompue === true && RAISONS[f.arret] ? f.arret : null) || premiere(b.parRefus) || premiere(parSaut);
    // 28 déc. (favauto2) : la série automatique ARRÊTÉE avec des favoris qui attendent (`enFile`) : ni « Fait » ni « non envoyés » — en file, la raison, l'heure de reprise.
    const enFile = ent(f.enFile) || 0, reprise = Number.isSafeInteger(f.reprise) && f.reprise > 0 ? f.reprise : 0;
    if (enFile > 0) return { envoyes, non: 0, echecs: 0, incertains, raison: RAISONS[f.arret] ? f.arret : null, interrompue: false, enFile, ...(reprise ? { reprise, ...(Number.isSafeInteger(f.dit) ? { maintenant: f.dit } : {}) } : {}) };
    return { envoyes, non: refuses + sautes - regroupes + restent, echecs: refuses + restent, incertains, raison, interrompue: f.interrompue === true, ...(regroupes ? { regroupes } : {}), ...(ent(f.total) ? { total: ent(f.total) - regroupes } : {}) };
  }
  const envoyes = ent(f.envoyes), interrompus = ent(f.interrompus), incertains = ent(f.incertains) || 0;
  return { envoyes, non: interrompus, echecs: interrompus || 0, incertains, raison: null, interrompue: f.interrompue === true };
}
// Faut-il une notification ? Au moins un message PARTI, ou un ÉCHEC (refus, à vérifier, file interrompue avec un refus).
// Un lot dont rien n'est parti ni n'a échoué (tout sauté, ou rien lu) ne sonne pas.
export const finFavorisDitQuelqueChose = (n) => !!n && ((n.envoyes || 0) > 0 || (n.echecs || 0) > 0 || (n.incertains || 0) > 0 || ((n.enFile || 0) > 0 && !!n.raison));   // 28 déc. : des favoris EN FILE et la raison d'attendre se disent aussi

// { title, body, ligne } ou null.
export function redigerFinFavoris(d, langue = 'fr') {
  const n = d && d.nombres ? d.nombres : nombresFinFavoris(d);
  if (!finFavorisDitQuelqueChose(n)) return null;
  const T = W[lg(langue)];
  const sep = lg(langue) === 'fr' ? ' : ' : ': ';
  // Le titre tient en 40 caractères (« Favoris : 12 messages envoyés ») ; les « non envoyés » ouvrent le corps, avec leur raison.
  // 28 déc. (Julien : « tu me dis que tous les messages ont été envoyés ») : « 15 envoyés sur 15 » quand le total de la série est su
  //   (envoyés = relus « envoyé » chez Vinted, jamais un envoi incertain) ; sinon le nombre seul.
  // 28 déc. (favauto2) : des favoris attendent ⇒ « Favoris : 3 envoyés · 12 en file » / « aucun onglet Vinted ouvert · reprise 20:15 » — jamais ✅ ni « Fait ».
  if (ent(n.enFile)) {
    // L'heure de reprise à Paris ; un autre jour que maintenant ⇒ le jour aussi (« reprise lun. 11:53 »).
    const jourP = (t) => new Intl.DateTimeFormat('fr', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t));
    const autreJour = Number(n.reprise) > 0 && jourP(Number(n.reprise)) !== jourP(Number(n.maintenant) > 0 ? Number(n.maintenant) : Date.now());
    const h = Number(n.reprise) > 0 ? new Intl.DateTimeFormat(lg(langue), { timeZone: 'Europe/Paris', ...(autreJour ? { weekday: 'short' } : {}), hour: '2-digit', minute: '2-digit' }).format(new Date(Number(n.reprise))) : '';
    const tete2 = `${T.envC(n.envoyes || 0)} · ${T.enFile(n.enFile)}`;
    return { title: `${T.fav}${sep}${tete2}`, body: [n.raison ? raisonCourte(n.raison, langue) : null, h ? T.reprise(h) : null, n.incertains ? T.verif(n.incertains) : null].filter(Boolean).join(' · ') || T.voir, ligne: tete2 };
  }
  const tot = ent(n.total), tete = n.envoyes == null ? '' : tot && tot >= n.envoyes ? T.envSur(n.envoyes, tot) : T.env(n.envoyes);
  const corps = [n.non ? `${T.non(n.non)}${n.raison ? sep + raisonCourte(n.raison, langue) : ''}` : null, n.incertains ? T.verif(n.incertains) : null, n.interrompue ? T.stop : null, ent(n.regroupes) ? T.regr(n.regroupes) : null].filter(Boolean);
  return { title: `${n.non || n.incertains || n.interrompue ? '' : '✅ '}${T.fav}${sep}${tete || T.fini}`, body: corps.length ? corps.join(' · ') : T.ok, ligne: [tete, n.non ? T.non(n.non) : ''].filter(Boolean).join(' · ') };
}

// Une série de republications finie : `faits`, `pas` (nombres lus de chaque commande), `noms` = [{ num, raison }] (2 au plus,
// la raison en français est dite en français seulement ; ailleurs le N° et « ouvre VRM »).
export function redigerFinLot(d, langue = 'fr') {
  const faits = ent(d && d.faits), pas = ent(d && d.pas);
  if (faits == null || pas == null || faits + pas === 0) return null;
  const l = lg(langue), T = W[l];
  const tete = `${T.repub(faits)}${pas ? `, ${T.pas(pas)}` : ''}`;
  if (!pas) return { title: `✅ ${tete}`, body: T.tout, ligne: tete };
  const noms = (Array.isArray(d.noms) ? d.noms : []).slice(0, 2);
  const nums = noms.map((x) => (x && x.num ? 'N°' + String(x.num).slice(0, 12) : null));
  const body = l === 'fr'
    ? noms.map((x, i) => `${nums[i] || 'un article'} : ${String((x && x.raison) || 'refusé').slice(0, 60)}`).join(' · ') + (pas > 2 ? ` · +${pas - 2}` : '')
    : [nums.filter(Boolean).join(', '), T.voir].filter(Boolean).join(' · ');
  return { title: tete, body, ligne: tete };
}

// (27 déc.) UN message aux favoris parti (api/_lib/favoris.js `notifierFavoriEnvoye`) : « Message envoyé à lea.b » · « Veste en jean
// · avec offre 25 € » ; un lot : « Lot de 3 articles ». Ce qui n'est pas su n'est pas dit. Le prix : celui de l'offre FAITE.
const E = {
  fr: { reste: (n) => `encore ${n} en file`, a: (q) => `Message envoyé à ${q}`, sans: 'Message envoyé à un favori', offre: (p) => `avec offre ${p}`, lot: (n) => `Lot de ${n} articles`, vide: 'Messages aux favoris' },
  en: { reste: (n) => `${n} more queued`, a: (q) => `Message sent to ${q}`, sans: 'Message sent to a favouriter', offre: (p) => `with offer ${p}`, lot: (n) => `Bundle of ${n} items`, vide: 'Messages to favourites' },
  es: { reste: (n) => `${n} más en cola`, a: (q) => `Mensaje enviado a ${q}`, sans: 'Mensaje enviado a un favorito', offre: (p) => `con oferta ${p}`, lot: (n) => `Lote de ${n} artículos`, vide: 'Mensajes a favoritos' },
  it: { reste: (n) => `altri ${n} in coda`, a: (q) => `Messaggio inviato a ${q}`, sans: 'Messaggio inviato a un preferito', offre: (p) => `con offerta ${p}`, lot: (n) => `Lotto di ${n} articoli`, vide: 'Messaggi ai preferiti' },
  de: { reste: (n) => `noch ${n} wartend`, a: (q) => `Nachricht an ${q} gesendet`, sans: 'Nachricht an Favorit gesendet', offre: (p) => `mit Angebot ${p}`, lot: (n) => `Paket mit ${n} Artikeln`, vide: 'Nachrichten an Favoriten' },
};
export function redigerFavoriEnvoye(d, langue = 'fr') {
  const l = lg(langue), T = E[l], x = d && typeof d === 'object' ? d : {};
  const place = TITRE_MAX - T.a('').length;
  const qui = x.qui ? couperMot(String(x.qui), place) : '';
  const prix = montantClair(x.prix, l);
  const objet = x.lot ? T.lot(x.lot) : x.article ? nomCourt(x.article, 60) : '';
  // 28 déc. (favauto2) : d'autres attendent encore ⇒ c'est dit (« encore 12 en file ») : un message parti n'est pas « tout est fait ».
  const reste = ent(x.reste) ? T.reste(x.reste) : '';
  const body = [objet, prix ? T.offre(prix) : '', reste].filter(Boolean).join(' · ') || T.vide;
  return { title: qui ? T.a(qui) : T.sans, body, ligne: [qui, objet].filter(Boolean).join(' · ') };
}

// (27 déc. au soir) Des achats NOUVEAUX lus sur l'outil de ses comptes d'achat (api/_lib/achats-outil-notif.js). Le nombre vient de la ligne relue.
export const OUTILS_ACHATS = Object.freeze({ t1: 'Kops', t3: 'Kops', t2: 'V-Tools', t4: 'Souk' });
const A = {
  fr: { n: (o, n) => (n === 1 ? `${o} : 1 nouvel achat ajouté` : `${o} : ${n} nouveaux achats ajoutés`), ou: 'Dans tes achats, sur VRM' },
  en: { n: (o, n) => (n === 1 ? `${o}: 1 new purchase added` : `${o}: ${n} new purchases added`), ou: 'In your purchases, on VRM' },
  es: { n: (o, n) => (n === 1 ? `${o}: 1 compra nueva añadida` : `${o}: ${n} compras nuevas añadidas`), ou: 'En tus compras, en VRM' },
  it: { n: (o, n) => (n === 1 ? `${o}: 1 nuovo acquisto` : `${o}: ${n} nuovi acquisti`), ou: 'Nei tuoi acquisti, su VRM' },
  de: { n: (o, n) => (n === 1 ? `${o}: 1 neuer Kauf` : `${o}: ${n} neue Käufe`), ou: 'In deinen Käufen, in VRM' },
};
export function redigerAchatsOutil(d, langue = 'fr') {
  const T = A[lg(langue)], x = d && typeof d === 'object' ? d : {}, nom = OUTILS_ACHATS[x.outil], n = ent(x.n);
  if (!nom || !n) return null;
  const title = T.n(nom, n), body = n === 1 && x.article ? nomCourt(x.article, 60) : T.ou;
  return { title, body, ligne: title };
}
