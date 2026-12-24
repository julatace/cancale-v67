// api/_lib/notif-discrete.js
// ────────────────────────────────────────────────────────────────────────────
// (24 déc., proposition 259) « NOTIFICATIONS DISCRÈTES » : le téléphone posé sur la table, au travail ou en famille, ne
// montre pas les chiffres. Le mode stream cache les montants DANS l'app ; ce réglage les cache sur l'ÉCRAN VERROUILLÉ.
// Réglage : `push_prefs.discretes === true` (éteint par défaut ; Réglages → Notifications). Allumé, ce qui part vers ses
// appareils ne dit que la SORTE : « Nouvelle vente » · « Ouvre VRM pour voir le détail. » — ni montant, ni pseudo, ni
// titre d'article, ni photo. Un résumé dit « 3 notifications ». La cloche de VRM (dans l'app, derrière sa session) garde
// le texte entier : seul ce qui s'affiche sur le téléphone change. L'adresse ouverte au toucher ne change pas.
// Appliqué dans api/_lib/push.js juste avant l'envoi (`pousserAuxAppareils`) : AUCUN émetteur ne peut l'oublier.
// Pur : aucune lecture, aucune écriture.
// ────────────────────────────────────────────────────────────────────────────
import { langueNotif } from './notif-redaction.js';

export const discretesActives = (prefs) => !!(prefs && typeof prefs === 'object' && prefs.discretes === true);

const T = {
  fr: { corps: 'Ouvre VRM pour voir le détail.', n: (k) => `${k} notifications`, autre: 'Nouvelle notification',
    f: { ventes: 'Nouvelle vente', offres: 'Nouvelle offre', messages: 'Nouveau message', poster: 'Colis à poster', arrives: 'Colis à retirer', envois: 'Suivi d’un colis', colisdanger: 'Un colis à surveiller', doublevente: 'Double vente', rappels: 'Rappel', pannes: 'À vérifier dans VRM', comptes: 'Un compte à vérifier', avis: 'Nouvel avis', bilan: 'Ton bilan', alertesebay: 'Nouveauté eBay', communaute: 'Communauté', parrainage: 'Parrainage', test: 'Notification d’essai' } },
  en: { corps: 'Open VRM to see the details.', n: (k) => `${k} notifications`, autre: 'New notification',
    f: { ventes: 'New sale', offres: 'New offer', messages: 'New message', poster: 'Parcel to ship', arrives: 'Parcel to collect', envois: 'Parcel update', colisdanger: 'A parcel to watch', doublevente: 'Double sale', rappels: 'Reminder', pannes: 'To check in VRM', comptes: 'An account to check', avis: 'New review', bilan: 'Your summary', alertesebay: 'eBay update', communaute: 'Community', parrainage: 'Referral', test: 'Test notification' } },
  es: { corps: 'Abre VRM para ver el detalle.', n: (k) => `${k} notificaciones`, autre: 'Nueva notificación',
    f: { ventes: 'Nueva venta', offres: 'Nueva oferta', messages: 'Nuevo mensaje', poster: 'Paquete por enviar', arrives: 'Paquete por recoger', envois: 'Seguimiento de un paquete', colisdanger: 'Un paquete a vigilar', doublevente: 'Venta doble', rappels: 'Recordatorio', pannes: 'Por revisar en VRM', comptes: 'Una cuenta por revisar', avis: 'Nueva valoración', bilan: 'Tu resumen', alertesebay: 'Novedad de eBay', communaute: 'Comunidad', parrainage: 'Recomendación', test: 'Notificación de prueba' } },
  it: { corps: 'Apri VRM per vedere i dettagli.', n: (k) => `${k} notifiche`, autre: 'Nuova notifica',
    f: { ventes: 'Nuova vendita', offres: 'Nuova offerta', messages: 'Nuovo messaggio', poster: 'Pacco da spedire', arrives: 'Pacco da ritirare', envois: 'Aggiornamento di un pacco', colisdanger: 'Un pacco da controllare', doublevente: 'Doppia vendita', rappels: 'Promemoria', pannes: 'Da controllare in VRM', comptes: 'Un account da controllare', avis: 'Nuova recensione', bilan: 'Il tuo riepilogo', alertesebay: 'Novità eBay', communaute: 'Community', parrainage: 'Invito', test: 'Notifica di prova' } },
  de: { corps: 'Öffne VRM, um die Details zu sehen.', n: (k) => `${k} Benachrichtigungen`, autre: 'Neue Benachrichtigung',
    f: { ventes: 'Neuer Verkauf', offres: 'Neues Angebot', messages: 'Neue Nachricht', poster: 'Paket zu versenden', arrives: 'Paket abzuholen', envois: 'Paket-Update', colisdanger: 'Ein Paket im Blick behalten', doublevente: 'Doppelverkauf', rappels: 'Erinnerung', pannes: 'In VRM prüfen', comptes: 'Ein Konto prüfen', avis: 'Neue Bewertung', bilan: 'Deine Übersicht', alertesebay: 'eBay-Neuigkeit', communaute: 'Community', parrainage: 'Empfehlung', test: 'Testbenachrichtigung' } },
};
export const TEXTES_DISCRETS = T;

// La notification telle qu'elle part en mode discret. `famille` : la famille de la notification (notif-textes.js) ;
// `nombre` : un résumé de N choses (N > 1 ⇒ « N notifications »). L'adresse, l'étiquette et les gestes sont gardés.
export function discretiser(n, { famille = null, langue = 'fr', nombre = 1 } = {}) {
  const L = T[langueNotif(langue)] || T.fr;
  const { image: _i, ...reste } = n && typeof n === 'object' ? n : {};
  const title = nombre > 1 ? L.n(nombre) : (famille && L.f[famille]) || L.autre;
  return { ...reste, title, body: L.corps };
}
