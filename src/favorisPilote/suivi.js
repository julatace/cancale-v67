// ── src/favorisPilote/suivi.js — LE SUIVI DES MESSAGES AUX FAVORIS (1er janv. 2027) ──
// Julien : « que l'on puisse activer l'envoi des messages aux favoris automatique depuis l'application et qu'on puisse avoir un vrai suivi ».
// RÈGLE PURE. Cinq réponses, tirées de ce que l'écran a DÉJÀ lu : la file du serveur (`vue`), les personnes de l'aperçu (./centre.js) et les
// réponses publiées par l'extension. `n: null` = pas su (jamais 0) ; `l` = les personnes qu'on peut nommer, la plus récente d'abord.
//   cours    le message que Vinted reçoit en ce moment (la file dit « réservé ») ;
//   attente  SES envois en file + les favoris que l'automatique doit encore examiner (`auto.aVenir`, compté par le serveur) ;
//   jour     envoyés aujourd'hui, RELUS chez Vinted (heure de Paris) : file et journal réunis, une personne une fois ;
//   repondu  ils ont répondu, fait une offre ou accepté la nôtre (lu par l'extension) ;
//   echec    pas partis, ou à vérifier sur Vinted — chacun avec sa raison.
import { jourParis } from '../dateParis.js';

export const CLES_SUIVI = Object.freeze(['cours', 'attente', 'jour', 'repondu', 'echec']);
const tri = (l) => l.sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0));
const ligne = (x, at, plus) => ({ cle: x.cle, pseudo: x.pseudo || '', titre: x.titre || '', photo: x.photo || '', itemId: x.itemId || '', at: Number(at) || 0, ...(plus || {}) });

export function autoAllume(vue) { return vue === undefined || vue === null ? null : !!(vue.auto && vue.auto.reglages && vue.auto.reglages.actif === true); }

export function suiviFavoris({ vue, personnes = [], lecture = false, pasSu = false, reponses, maintenant = Date.now() } = {}) {
  const P = Array.isArray(personnes) ? personnes : [], rien = { n: null, l: [] };
  const sansListe = lecture || (pasSu && !P.length);
  const r = { cours: rien, attente: rien, jour: rien, repondu: rien, echec: rien };
  const parId = new Map(P.map((x) => [String(x.id), x]));
  if (!sansListe) {
    const pas = P.filter((x) => x.etat === 'pas' || x.etat === 'verifier');
    r.echec = { n: pas.length, l: tri(pas.map((x) => ligne(x, x.heure || x.recu, { raison: x.raison || '', verifier: x.etat === 'verifier' }))) };
    const rep = P.filter((x) => x.resultat);
    // Aucune ligne publiée par l'extension : on ne SAIT pas si quelqu'un a répondu.
    r.repondu = Array.isArray(reponses) && reponses.length ? { n: rep.length, l: tri(rep.map((x) => ligne(x, x.heure || x.recu, { resultat: x.resultat }))) } : rien;
  }
  if (vue) {
    const jobs = Array.isArray(vue.jobs) ? vue.jobs : [], auto = vue.auto || {}, J = jourParis(maintenant);
    const nom = (j) => parId.get(String(j.notificationId)) || { cle: 'job:' + String(j.notificationId || j.id || ''), pseudo: String(j.nom || ''), itemId: String(j.itemId || '') };
    const cours = jobs.filter((j) => j && j.etat === 'reserve');
    r.cours = { n: cours.length, l: cours.map((j) => ligne(nom(j), 0)) };
    const file = jobs.filter((j) => j && j.etat === 'attente'), siens = file.filter((j) => j.auto !== true);
    const allume = autoAllume(vue) === true, aVenir = allume ? (Number.isInteger(auto.aVenir) ? Math.max(auto.aVenir, file.length - siens.length) : null) : 0;
    r.attente = { n: aVenir === null ? null : siens.length + aVenir, l: file.map((j, i) => ligne(nom(j), i === 0 && vue.active ? Number(vue.prochain) || 0 : 0)), siens: siens.length, aVenir };
    // Une personne une fois, qu'elle soit dans la file, dans le journal ou dans les deux.
    const m = new Map();
    for (const j of jobs) if (j && j.etat === 'envoye' && Number(j.envoyeLe) > 0 && jourParis(Number(j.envoyeLe)) === J) m.set(String(j.notificationId), ligne(nom(j), j.envoyeLe));
    for (const x of Array.isArray(auto.journal) ? auto.journal : []) if (x && x.etat === 'envoye' && Number(x.at) > 0 && jourParis(Number(x.at)) === J && !m.has(String(x.notificationId))) m.set(String(x.notificationId), ligne(nom(x), x.at));
    const compte = auto.jour && auto.jour.j === J ? Number(auto.jour.envoyes) || 0 : 0;   // le bilan du serveur : son journal garde moins de lignes que lui
    r.jour = { n: Math.max(m.size, compte), l: tri([...m.values()]) };
  }
  return r;
}
