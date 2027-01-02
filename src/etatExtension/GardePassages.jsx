// ── src/etatExtension/GardePassages.jsx — la garde de ./passages.js : elle écoute les présences déjà lues et prévient (v25-direct) ──
// Elle ne rend rien. Un passage ⇒ une entrée dans le centre de notifications et un message discret, selon SES réglages de notification :
// le type « Comptes » coupé ⇒ rien du tout ; heures ou jours calmes, ou réglages illisibles ⇒ l'entrée seule, sans message.
import React from 'react';
import { tr } from '../i18n/index.js';
import { useFaitsAgir } from '../agir/porte.js';
import { montrerIle } from '../natif/ile.js';
import { decisionNotif, dansHeuresCalmes } from '../../api/_lib/notif-textes.js';
import { noterPassages, lirePassages, ecrirePassages, marquerPassages } from './passages.js';
import { quandVu } from './quand.js';

const CAT = 'compte';   // la famille « Comptes » des réglages de notification
export const EVT_PASSAGES = 'vrm:ext-passages';
const prevenir = () => { try { window.dispatchEvent(new Event(EVT_PASSAGES)); } catch (_) {} };
export const nomNavigateur = (nom) => { const [a, b] = String(nom || '').split(' · '); return a && b ? `${a} (${b})` : a || tr('voy.nav.sansNom'); };
const texteDe = (e) => (e.depuis ? tr('extl.depuis', { nav: nomNavigateur(e.nom), quand: quandVu(e.depuis, e.t) }) : tr('extl.premiere', { nav: nomNavigateur(e.nom) }));

// Les entrées locales, à la forme du centre de notifications (`local` : lu sur cet appareil, jamais dans le journal du serveur).
export function entreesPassages(owner) {
  const v = lirePassages(owner); if (!v) return [];
  return v.entrees.filter((e) => e && !e.muet).map((e) => ({ seq: e.id, t: e.t, famille: 'comptes', titre: tr('extl.titre'), texte: texteDe(e), genre: null, url: '/?tab=extension', etat: e.calme ? 'calme' : 'envoyee', local: true, lue: e.lu === true }));
}
export function marquerLusLocaux(owner, ids) { const v = lirePassages(owner); if (v) { ecrirePassages(marquerPassages(v, ids)); prevenir(); } }

export default function GardePassages({ owner, lirePrefs }) {
  const F = useFaitsAgir();
  const presences = F && F.presences, luA = Number(F && F.presencesA) || 0;
  React.useEffect(() => {
    if (!owner) return;
    // Lu, jugé et rangé d'un trait : un second onglet qui relit la même présence trouve le passage déjà noté.
    const avant = lirePassages(owner), { etat, nouveaux } = noterPassages(avant, { presences, luA, owner });
    if (etat && etat !== avant && !ecrirePassages(etat)) return;   // pas rangé ⇒ pas annoncé : il serait redit à chaque lecture
    if (!nouveaux.length) return;
    (async () => {
      const p = await Promise.resolve().then(lirePrefs).catch(() => null), lues = !!p && typeof p === 'object';
      const ids = nouveaux.map((e) => e.id), muet = lues && !decisionNotif(p, CAT), calme = lues && dansHeuresCalmes(p, CAT);
      if (muet || calme) { const v = lirePassages(owner); if (v) ecrirePassages({ ...v, entrees: v.entrees.map((e) => (ids.includes(e.id) ? { ...e, ...(muet ? { muet: true } : { calme: true }) } : e)) }); }
      prevenir();
      if (!lues || muet || calme) return;
      const e = nouveaux[0];
      montrerIle({ cle: 'ext-en-ligne', t0: tr('extl.titre'), t1: nouveaux.length > 1 ? tr('voy.nav.plusieurs', { n: nouveaux.length }) : nomNavigateur(e.nom), icone: 'ordi', attendre: true, attrs: { 'data-ext-en-ligne': String(nouveaux.length) },
        ouvrir: () => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=extension' })); } catch (_) {} } });
    })();
  }, [presences, luA, owner]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
