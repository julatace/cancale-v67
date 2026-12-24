// ── src/ebay/VigilanceEbay.jsx — eBAY A RETIRÉ UNE ANNONCE · ÉVALUATION NÉGATIVE OU NEUTRE (24 déc. 2026, lot ebay-europe-24dec) ──
// Julien a validé le 24 déc. (propositions 67 et 68). Deux cartes dans Ma journée, sous les avis Vinted :
//   · « eBay a retiré 1 annonce » : la raison telle qu'eBay la donne, quoi faire, l'article n'est plus en ligne sur eBay
//     (la règle : api/_lib/ebay-vigilance.js — seulement une fin DÉCIDÉE PAR eBAY, jamais déduite d'une absence) ;
//     « J'ai compris » la range (sur cet appareil) ;
//   · « Évaluation négative sur eBay » : le texte de l'acheteur, et « Répondre » — SA réponse (80 caractères, la limite
//     d'eBay), confirmée (une réponse publique ne se retire pas), envoyée par la route qui relit l'évaluation d'abord.
//     « Fait » seulement relu chez eBay ; « Plus tard » la range pour cet appareil.
// Lecture : l'action `vigilance` de chaque compte eBay actif, au plus toutes les 30 min (gardée sur l'appareil). Aucun
// compte eBay ⇒ aucune requête, aucune carte. « Pas su » ⇒ aucune carte (jamais « tout va bien »).
import React from 'react';
import { tr, date as dateTr } from '../i18n/index.js';
import { Feuille, Groupe, Rangee, Bouton, Pourquoi } from '../natif/index.js';
import { appelEbay, corpsCompteEbay, lireComptesEbay, askConfirm, toast } from '../App.jsx';

const CLE_CACHE = 'vrm_ebay_vigilance';
const CLE_VUES = 'vrm_ebay_vigilance_vues';
export const RELIRE_MS = 30 * 60 * 1000;
export const REPONSE_MAX = 80;
const lireJson = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (_) { return d; } };
const ecrireJson = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* rien */ } };

// LA RÈGLE DES CARTES (pure, exécutée par l'audit). `lus` : [{ ref, pseudo, retirees, avis }] ; `vues` : { r:{id:1}, a:{id:1} }.
export function cartesVigilance(lus, vues = {}) {
  const vr = (vues && vues.r) || {}, va = (vues && vues.a) || {};
  const retirees = [], avis = [];
  for (const c of (Array.isArray(lus) ? lus : [])) {
    for (const x of (Array.isArray(c.retirees) ? c.retirees : [])) if (x && x.itemId && !vr[x.itemId]) retirees.push({ ...x, ref: c.ref, pseudo: c.pseudo || '' });
    for (const x of (Array.isArray(c.avis) ? c.avis : [])) if (x && x.id && !va[x.id]) avis.push({ ...x, ref: c.ref, pseudo: c.pseudo || '' });
  }
  const out = [];
  if (retirees.length) out.push({ cle: 'ebay-retirees', sorte: 'retirees', liste: retirees });
  if (avis.length) out.push({ cle: 'ebay-avis', sorte: 'avis', liste: avis });
  return out;
}

export function useVigilanceEbay(actif) {
  const [lus, setLus] = React.useState(() => { const c = lireJson(CLE_CACHE, null); return c && Array.isArray(c.lus) ? c.lus : []; });
  const [vues, setVues] = React.useState(() => lireJson(CLE_VUES, { r: {}, a: {} }));
  const [tour, setTour] = React.useState(0);
  React.useEffect(() => {
    if (!actif) return undefined;
    const c = lireJson(CLE_CACHE, null);
    if (!tour && c && Number(c.at) > Date.now() - RELIRE_MS) return undefined;
    let mort = false;
    (async () => {
      const comptes = await lireComptesEbay();
      if (!Array.isArray(comptes) || !comptes.length || mort) return;
      const out = [];
      for (const cpt of comptes) {
        const { code, j } = await appelEbay({ action: 'vigilance', ...corpsCompteEbay(cpt.ref) });
        if (code !== 200 || !j || j.ok !== true) continue;   // pas su : rien de dit pour ce compte
        out.push({ ref: cpt.ref, pseudo: cpt.pseudo || '', retirees: Array.isArray(j.retirees) ? j.retirees : [], avis: Array.isArray(j.avis) ? j.avis : [] });
      }
      if (mort) return;
      ecrireJson(CLE_CACHE, { at: Date.now(), lus: out });
      setLus(out);
    })();
    return () => { mort = true; };
  }, [actif, tour]);
  const marquerVu = React.useCallback((sorte, ids) => {
    setVues((v) => { const n = { r: { ...(v.r || {}) }, a: { ...(v.a || {}) } }; for (const id of ids) n[sorte === 'retirees' ? 'r' : 'a'][id] = 1; ecrireJson(CLE_VUES, n); return n; });
  }, []);
  const cartes = React.useMemo(() => cartesVigilance(lus, vues), [lus, vues]);
  return { cartes, marquerVu, relire: () => setTour((t) => t + 1) };
}

// LA CARTE de Ma journée (la même forme que les autres : `vrm-day-task`) et SA feuille.
export function CarteVigilanceEbay({ c, vig, className = '', ...attrs }) {
  const [ouverte, setOuverte] = React.useState(false);
  const n = c.liste.length;
  const titre = c.sorte === 'retirees' ? tr('ebv.retirees.titre', { n }) : tr(c.liste.some((a) => a.type === 'Negative') ? 'ebv.avis.titreNeg' : 'ebv.avis.titreNeutre', { n });
  const detail = c.sorte === 'retirees' ? (c.liste[0].titre || ('#' + c.liste[0].itemId)) : `« ${String(c.liste[0].texte || '').slice(0, 90)} »`;
  return (
    <>
      <button type="button" className={'vrm-day-task vrm-fu-tache ' + className} data-journee-ebay-vigilance={c.sorte} data-n={String(n)} {...attrs}
        title={`${titre}\n${detail}`} aria-label={`${titre} — ${detail}`} onClick={() => setOuverte(true)}>
        <span className="vrm-day-task-textes"><span className="vrm-day-task-title">{titre}</span><span className="vrm-day-task-note is-urgent">{detail}</span></span>
        <span className="vrm-day-task-action"><span className="vrm-day-task-action-mot">{tr('ebv.voir')}</span></span>
      </button>
      {ouverte ? (c.sorte === 'retirees'
        ? <FeuilleRetirees liste={c.liste} onFermer={() => setOuverte(false)} onVu={(ids) => { vig.marquerVu('retirees', ids); setOuverte(false); }}/>
        : <FeuilleAvis liste={c.liste} onFermer={() => setOuverte(false)} onVu={(ids) => vig.marquerVu('avis', ids)} onRelire={vig.relire}/>) : null}
    </>
  );
}

function FeuilleRetirees({ liste, onFermer, onVu }) {
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('ebv.retirees.feuille')} attrs={{ 'data-ebv-feuille': 'retirees' }}
      pied={<Bouton variante="plein" large onClick={() => onVu(liste.map((x) => x.itemId))} attrs={{ 'data-ebv-compris': '1' }}>{tr('ebv.compris')}</Bouton>}>
      <Groupe titre={tr('ebv.retirees.groupe')} pied={tr('ebv.retirees.pied')}>
        {liste.map((x) => (
          <Rangee key={x.ref + ':' + x.itemId} titre={x.titre || ('#' + x.itemId)} lignes={2} sousLignes={3}
            sousTitre={[x.motif ? tr('ebv.retirees.motif', { motif: x.motif }) : tr('ebv.retirees.sansMotif'), x.fin ? tr('ebv.retirees.le', { date: dateTr(x.fin, { day: 'numeric', month: 'short' }) }) : '', x.pseudo ? 'eBay · ' + x.pseudo : ''].filter(Boolean).join(' · ')}
            attrs={{ 'data-ebv-retiree': x.itemId }}/>
        ))}
      </Groupe>
      <Groupe titre={tr('ebv.retirees.faire')}>
        <Rangee titre={tr('ebv.retirees.faire1')} lignes={3}/>
        <Rangee titre={tr('ebv.retirees.faire2')} lignes={3}/>
        <Rangee titre={tr('ebv.retirees.faire3')} lignes={3}/>
      </Groupe>
      <Pourquoi>{tr('ebv.retirees.pourquoi')}</Pourquoi>
    </Feuille>
  );
}

function FeuilleAvis({ liste, onFermer, onVu, onRelire }) {
  const [texte, setTexte] = React.useState({});
  const [occupe, setOccupe] = React.useState('');
  const [faits, setFaits] = React.useState({});
  const envoyer = async (a) => {
    const t = String(texte[a.id] || '').replace(/\s+/g, ' ').trim();
    if (!t || t.length > REPONSE_MAX) return;
    const ok = await askConfirm({ title: tr('ebv.avis.confirmer'), desc: tr('ebv.avis.confirmerDesc', { texte: t }), ok: tr('ebv.avis.envoyer'), cancel: tr('ebv.annuler') });
    if (!ok) return;
    setOccupe(a.id);
    const { code, j } = await appelEbay({ action: 'repondreavis', feedbackId: a.id, de: a.de, texte: t, confirme: true, ...corpsCompteEbay(a.ref) });
    setOccupe('');
    if (code === 200 && j && j.ok) {
      setFaits((f) => ({ ...f, [a.id]: j.fait ? 'fait' : 'envoye' }));
      toast(j.fait ? tr('ebv.avis.fait') : tr('ebv.avis.envoye'));
      onVu([a.id]); onRelire();
    } else toast((j && j.error) || (code === 0 || code === 504 ? tr('ebv.avis.incertain') : tr('ebv.avis.refus')));
  };
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('ebv.avis.feuille')} attrs={{ 'data-ebv-feuille': 'avis' }}>
      {liste.map((a) => {
        const t = String(texte[a.id] || '');
        const long = t.replace(/\s+/g, ' ').trim().length;
        return (
          <Groupe key={a.ref + ':' + a.id} titre={tr(a.type === 'Negative' ? 'ebv.avis.neg' : 'ebv.avis.neutre') + (a.date ? ' · ' + dateTr(a.date, { day: 'numeric', month: 'short' }) : '')}
            pied={faits[a.id] ? tr(faits[a.id] === 'fait' ? 'ebv.avis.fait' : 'ebv.avis.envoye') : tr('ebv.avis.limite', { n: long, max: REPONSE_MAX })} attrs={{ 'data-ebv-avis': a.id, 'data-ebv-avis-type': a.type }}>
            <Rangee titre={`« ${a.texte || '—'} »`} lignes={4} sousTitre={[a.de, a.titre].filter(Boolean).join(' · ')} sousLignes={2}/>
            <label className="n-champ" data-ebv-reponse={a.id}>
              <span className="n-champ-libelle">{tr('ebv.avis.taReponse')}</span>
              <textarea className="n-champ-saisie" rows={2} maxLength={REPONSE_MAX} value={t} onChange={(e) => setTexte((x) => ({ ...x, [a.id]: e.target.value }))} disabled={!!faits[a.id]}/>
            </label>
            <div className="vrm-ebv-gestes">
              <Bouton variante="teinte" chargement={occupe === a.id} indisponible={!long || long > REPONSE_MAX || !!occupe || !!faits[a.id]}
                raison={!long ? tr('ebv.avis.vide') : ''} onClick={() => envoyer(a)} attrs={{ 'data-ebv-repondre': a.id }}>{tr('ebv.avis.repondre')}</Bouton>
              <Bouton variante="texte" onClick={() => onVu([a.id])} attrs={{ 'data-ebv-plus-tard': a.id }}>{tr('ebv.avis.plusTard')}</Bouton>
            </div>
          </Groupe>
        );
      })}
      <Pourquoi>{tr('ebv.avis.pourquoi')}</Pourquoi>
    </Feuille>
  );
}
