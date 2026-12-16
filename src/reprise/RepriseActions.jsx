// ── src/reprise/RepriseActions.jsx — l'île de l'action reprise après un rechargement (14 déc., reprise-apres-rechargement) ──
// Monté UNE fois dans le cœur de l'app (après la session). Au chargement, après le nuage (§5 `onCloudReady`), il lit ce qui
// tournait AVANT (./actions.js `actionsAuChargement`) et le dit dans L'ÎLE (src/natif/ile.js), la même que les gestes :
//   une commande de la file : son état RELU (`suivreCommande`, src/agir/porte.js) — en cours (fil qui avance), fait,
//   refusé + raison, « pas su » ; l'île reste tant que c'est en cours, puis se referme le temps de lire l'issue ;
//   un geste de la page : « interrompu, rien relancé ».
// Plusieurs actions : UNE île qui les compte (« 2 en cours · 1 faite »), dépliable ligne par ligne. Rien n'est rejoué.
import React from 'react';
import { tr } from '../i18n/index.js';
import { montrerIle, majIle, dureeIle } from '../natif/ile.js';
import { suivreCommande } from '../agir/porte.js';
import { actionsAuChargement, oublierAction, etatReprise, bilanReprise, repriseFinie } from './actions.js';
import { repriseDeps } from './feuilles.js';

const GESTES_CONNUS = ['republier', 'supprimer', 'prix', 'masquer', 'message', 'offre', 'favoris', 'bordereau', 'modifier', 'publier'];
const nomGeste = (g) => { const x = String(g || '').split('.')[0]; return tr(`reprise.geste.${GESTES_CONNUS.includes(x) ? x : 'autre'}`); };
function ligne(e, et) {
  const quoi = [nomGeste(e.g), e.n ? tr('reprise.num', { num: e.n }) : ''].filter(Boolean).join(' · ');
  const t1 = et.interrompu ? tr('reprise.etat.interrompu')
    : et.etat === 'refuse' ? (et.raison ? tr('reprise.etat.refuse', { raison: et.raison }) : tr('reprise.etat.refuseSans'))
    : tr(`reprise.etat.${et.etat}`);
  return { quoi, t1 };
}
const ICONE = { lecture: 'sync', encours: 'sync', attente: 'sync', fait: 'check', refuse: 'alert', passu: 'info' };

export default function RepriseActions() {
  React.useEffect(() => {
    let vivant = true; const arrets = []; let ile = null;
    const depart = () => {
      if (!vivant) return;
      const liste = actionsAuChargement();
      if (!liste.length) return;
      const etats = liste.map((e) => etatReprise(e, undefined));
      const montrer = () => {
        if (!vivant) return;
        const fini = repriseFinie(etats);
        let e;
        if (liste.length === 1) {
          const { quoi, t1 } = ligne(liste[0], etats[0]);
          e = { t0: [tr('reprise.t0'), quoi].join(' · '), t1, icone: ICONE[etats[0].etat] || 'info' };
        } else {
          const b = bilanReprise(etats);
          const parts = ['encours', 'attente', 'fait', 'refuse', 'passu'].filter((k) => b[k]).map((k) => tr(`reprise.n.${k}`, { n: b[k] }));
          e = { t0: tr('reprise.t0'), t1: parts.length ? parts.join(' · ') : tr('reprise.etat.lecture'), icone: fini ? (b.refuse || b.passu ? 'info' : 'check') : 'sync',
            detail: liste.map((x, i) => { const l = ligne(x, etats[i]); return { cle: x.id, t0: l.quoi, t1: l.t1, attrs: { 'data-reprise-ligne': x.id, 'data-reprise-etat': etats[i].etat } }; }) };
        }
        const attrs = { 'data-reprise-action': liste.length === 1 ? etats[0].etat : 'groupe', 'data-reprise-n': String(liste.length),
          'data-reprise-etats': etats.map((x) => x.etat).join(','), 'data-reprise-ids': liste.map((x) => x.id).join(',') };
        const champs = { ...e, cle: 'reprise:actions', sorte: 'acc', enPlace: true, attrs,
          ...(fini ? { garder: false, progres: undefined, duree: dureeIle(e.t1, { erreur: etats.some((x) => x.etat !== 'fait') }) } : { garder: true, progres: true }) };
        if (ile == null || !majIle(ile, champs)) ile = montrerIle({ ...champs, onFin: () => { ile = null; } });
        if (fini) for (const x of liste) oublierAction(x.id);
      };
      liste.forEach((x, i) => {
        if (x.k !== 'cmd') return;
        arrets.push(suivreCommande(x.id, (v) => {
          const n = etatReprise(x, v);
          if (n.etat === etats[i].etat && n.raison === etats[i].raison) return;
          etats[i] = n; montrer();
        }));
      });
      montrer();
    };
    const off = repriseDeps().pret(depart);
    return () => { vivant = false; if (typeof off === 'function') off(); arrets.forEach((f) => { try { f(); } catch (_) {} }); };
  }, []);
  return null;
}
