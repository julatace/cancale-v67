// ── « ANNONCE RECONNUE · N° 12 SUR VINTED » (9 déc., lot atelier-vente) ─────────────────────────────────────────────
// Julien : il poste lui-même les photos marquées ; VRM reconnaît l'annonce et son N° SEUL par la marque, et le DIT.
// La numérotation (src/ecrans/Comptabilite.jsx, bloc <numerotation-passage>) relie une annonce à SA fiche en attente par
// une identité (`eaReconnues`, `par: 'marque'` quand c'est la marque lue sur la photo) ; ici, on le dit UNE fois par annonce :
// une notification si l'app est en arrière-plan (`alerteLocale`, jamais en double d'une notification du serveur), sinon un
// toast. Seules les reconnaissances PAR LA MARQUE (le parcours de l'atelier) parlent ; les autres ont déjà leur rangée.
// Le « déjà dit » est noté sur CET appareil (l'appareil qui numérote est celui qui dit, comme les N° neufs).
export const CLE_DITES = 'vrm_atv_reconnues_dites';
const MAX_DITES = 400;

const lireDites = (st) => { try { const a = JSON.parse(st.getItem(CLE_DITES) || '[]'); return Array.isArray(a) ? a : []; } catch (_) { return []; } };

// liste : [{ cible: 'annonce:<id>', sorte, numero, par, titre }] ; outils : { alerte(titre, corps), toast(texte), tr, stockage }.
// Rend les reconnaissances dites (pour les audits).
export function notifierReconnues(liste, { alerte = null, toast = null, tr, stockage = (typeof localStorage !== 'undefined' ? localStorage : null) } = {}) {
  const l = (Array.isArray(liste) ? liste : []).filter((x) => x && x.par === 'marque' && x.sorte === 'annonce' && x.cible && x.numero);
  if (!l.length || typeof tr !== 'function') return [];
  const dites = stockage ? lireDites(stockage) : [];
  const deja = new Set(dites);
  const neuves = l.filter((x) => !deja.has(String(x.cible)));
  if (!neuves.length) return [];
  if (stockage) { try { stockage.setItem(CLE_DITES, JSON.stringify([...dites, ...neuves.map((x) => String(x.cible))].slice(-MAX_DITES))); } catch (_) {} }
  for (const x of neuves) {
    const titre = tr('atv.notif.titre');
    const corps = x.titre ? tr('atv.notif.corps', { n: x.numero, titre: String(x.titre).slice(0, 60) }) : tr('atv.notif.corpsSansTitre', { n: x.numero });
    Promise.resolve(alerte ? alerte(titre, corps) : false).then((parti) => { if (!parti && toast) { try { toast(titre + ' · ' + corps); } catch (_) {} } }, () => { if (toast) { try { toast(titre + ' · ' + corps); } catch (_) {} } });
  }
  return neuves;
}
