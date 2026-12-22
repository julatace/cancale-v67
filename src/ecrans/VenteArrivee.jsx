// ── src/ecrans/VenteArrivee.jsx — LA FEUILLE « NOUVELLE VENTE » À L'OUVERTURE (9 déc.) ─────────────────────────────────
// Julien (9 déc., une vente Vestiaire — un sac) : « je veux que ça s'affiche en pop-up quand j'ouvre VRM. Pour la première
// fois, je veux voir l'animation de la captation de la vente. Je veux le bordereau dans l'application, dans les ventes […]
// design minimaliste et sobre » (le v4 validé, src/natif/v4.jsx).
//   · QUELLES ventes : src/venteArrivee.js (prouvée par Vestiaire, identité = l'article, récente, jamais montrée) ;
//   · QUAND : une fois le nuage chargé (le mémo est synchronisé), sans feuille ni confirmation déjà ouverte ;
//   · CE QU'ELLE MONTRE : la photo de l'article, le site, le titre, le N° (sa règle d'identité, `numVcVente`), ce que
//     Vestiaire verse (`montantRecuVc` ; pas sûr ⇒ « — » et la raison), la date limite d'envoi lue ; « Imprimer le
//     bordereau » est LE bouton blanc (le PDF rapatrié par l'extension, tamponné du N° et du titre — `imprimerBordereauVc`,
//     jamais un bordereau acheté) ; sans bordereau rangé, le bouton reste à sa place, éteint, et la ligne dit le geste ;
//     « Voir la vente » ouvre Ventes → Toutes sur CETTE vente ;
//   · L'ANIMATION (la 1re fois de sa vie seulement, ≤ 1,4 s) : la vente entre en tête d'une liste (les lignes d'avant
//     glissent dessous et s'effacent), le montant monte jusqu'à sa valeur, la coche se trace. `prefers-reduced-motion` :
//     rien ne bouge, tout est là d'emblée. Ensuite, la feuille seule.
import React from 'react';
import { tr, monnaie, date as dateLoc } from '../i18n/index.js';
import { Feuille } from '../natif/Feuille.jsx';
import { BoutonBlanc } from '../natif/v4.jsx';
import { cx, mouvementReduit } from '../natif/outils.js';
import { montantRecuVc } from '../../api/_lib/vestiaire-regle.js';
import { ventesAMontrer, marquerMontrees, animationDejaVue, CLE_VENTES_MONTREES } from '../venteArrivee.js';
import { AUTH, Icon, imprimerBordereauVc, isCloudReady, load, onCloudReady, save, urlPhotoVc, useVentesVestiaireBrut, ventesVcDeMemo } from '../App.jsx';
import '../natif/v4.css';

const NOM_SITE_VA = { vestiaire: 'Vestiaire Collective' };
const DUREE_COMPTE = 800;

// Une feuille ou une confirmation est déjà ouverte : on attend (jamais par-dessus un geste en cours).
// (21 déc.) Et la fête du robot (src/ecrans/FeteVente.jsx) : la fête d'abord, la feuille ensuite — jamais l'une sur l'autre ; tant que la
// coque de la fête n'a pas décidé (`__vrmFeteDecidee`), la feuille patiente (au plus ~10 s, voir `essayer`).
const autreFeuilleOuverte = () => { try { return !!document.querySelector('.n-feuille-couche[data-n-etat="ouverte"], .n-feuille-couche[data-n-etat="entree"], [role="dialog"][aria-modal="true"], [data-fete-vente]'); } catch (_) { return false; } };
const feteIndecise = () => { try { return window.__vrmFeteDecidee !== true; } catch (_) { return false; } };

// Le montant qui monte (requestAnimationFrame, ease-out) ; `actif` faux ⇒ la valeur tout de suite.
function useCompte(fin, actif, delai = 0) {
  const [v, setV] = React.useState(actif && fin != null ? 0 : fin);
  React.useEffect(() => {
    if (!actif || fin == null) { setV(fin); return undefined; }
    let raf = 0, t0 = 0;
    const tic = (t) => { if (!t0) t0 = t; const p = Math.min(1, Math.max(0, (t - t0 - delai) / DUREE_COMPTE)); const e = 1 - Math.pow(1 - p, 3); setV(Math.round(fin * e * 100) / 100); if (p < 1) raf = requestAnimationFrame(tic); };
    raf = requestAnimationFrame(tic);
    return () => cancelAnimationFrame(raf);
  }, [fin, actif, delai]);
  return v;
}

export function FeuilleVenteArrivee({ entree, autres = 0, animer = false, onFermer, onVoir, imprimer = imprimerBordereauVc }) {
  const v = (entree && entree.v) || {};
  const recu = montantRecuVc(v);
  const montant = useCompte(recu.eur, animer, 380);
  const [etat, setEtat] = React.useState('');
  const [photoKo, setPhotoKo] = React.useState(false);
  const photo = photoKo ? '' : urlPhotoVc(v.photo || '');
  const bord = v.bordereau && v.bordereau.id ? v.bordereau : null;
  const limiteT = Date.parse(String(v.limite || ''));
  const limite = v.aExpedier && Number.isFinite(limiteT) ? tr('va.limite', { date: dateLoc(limiteT, { day: 'numeric', month: 'long' }) }) : '';
  const num = v.num ? tr('va.num', { n: v.num }) : tr('va.sansNum');
  const titre = String(v.titre || v.title || '').trim() || tr('va.titre');
  const site = NOM_SITE_VA[entree && entree.site] || '';
  const imprimerClic = async () => {
    if (etat === 'lecture' || !bord) return;
    setEtat('lecture');
    let r = null; try { r = await imprimer({ bordId: bord.id, num: v.num || '', titre, venteId: v.id || (entree && entree.id) }); } catch (_) { r = { etat: 'refus' }; }
    setEtat(r && r.etat === 'refus' ? 'refus' : '');
  };
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('va.titre')} className="n-va"
      attrs={{ 'data-vente-arrivee': entree ? entree.cle : '', 'data-va-anim': animer ? 'oui' : 'non', 'data-va-site': entree ? entree.site : '' }}
      pied={<div className="n-va-pied">
        <BoutonBlanc icone={<Icon name="printer" size={19}/>} onClick={bord && etat !== 'lecture' ? imprimerClic : null}
          attrs={{ 'data-va-imprimer': bord ? 'pret' : 'absent', 'aria-busy': etat === 'lecture' ? 'true' : undefined }}>{tr('va.imprimer')}</BoutonBlanc>
        <button type="button" className="n-va-lien" data-va-voir="" onClick={onVoir}>{tr('va.voir')}{autres > 0 ? <span className="n-va-autres"> · {tr('va.autres', { n: autres })}</span> : null}</button>
      </div>}>
      <div className={cx('n-va-scene', animer && 'is-anim')} aria-live="polite">
        {animer ? <><div className="n-va-fantome" aria-hidden="true"><i/><b/></div><div className="n-va-fantome n-va-fantome-2" aria-hidden="true"><i/><b/></div></> : null}
        <div className="n-va-rangee" data-va-rangee="">
          <span className="n-va-photo" data-va-photo={photo ? 'photo' : 'vide'}>{photo ? <img src={photo} alt="" decoding="async" referrerPolicy="no-referrer" onError={() => setPhotoKo(true)}/> : <svg viewBox="0 0 40 20" aria-hidden="true"><path d="M2 16c6 0 9-9 15-9 3 0 4 3 9 4 5 1 12 1 12 5z"/></svg>}</span>
          <span className="n-va-texte">
            <span className="n-va-site">{site ? `${tr('va.capte')} · ${site}` : tr('va.capte')}</span>
            <span className="n-va-titre">{titre}</span>
            <span className="n-va-num" data-va-num={v.num || ''}>{num}</span>
          </span>
          <svg className="n-va-coche" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" pathLength="1"/><path d="M7.5 12.4l3 3 6-6.4" pathLength="1"/></svg>
        </div>
      </div>
      <div className="n-va-chiffre">
        <p className="n-v4-lab">{tr('va.pourToi')}</p>
        <div className="n-va-gros" data-va-montant={recu.eur == null ? '' : String(recu.eur)} aria-label={recu.eur == null ? tr('va.pasSu') : monnaie(recu.eur)}>
          <span aria-hidden="true">{recu.eur == null ? '—' : monnaie(montant == null ? recu.eur : montant)}</span>
        </div>
        <p className="n-va-sous">{recu.eur == null ? tr('va.pasSu') : (limite || ' ')}</p>
      </div>
      {!bord ? <p className="n-va-note" data-va-sans-bordereau="">{tr('va.sansBordereau')} — {tr('va.sansBordereauPourquoi')}</p> : null}
      {etat === 'refus' ? <p className="n-va-note" role="alert">{tr('va.imprimeErreur')}</p> : null}
    </Feuille>
  );
}

// La coque : montée une fois dans AppCoeur, elle lit les ventes Vestiaire (la liste partagée), attend le nuage, et ouvre la
// feuille pour la vente la plus récente pas encore montrée.
export default function VenteArriveeCoque() {
  const ventes = ventesVcDeMemo(useVentesVestiaireBrut());
  const [pret, setPret] = React.useState(() => isCloudReady());
  React.useEffect(() => (pret ? undefined : onCloudReady(() => setPret(true))), [pret]);
  const [ouverte, setOuverte] = React.useState(null);   // { entree, autres, animer, cles }
  const owner = AUTH.user && AUTH.user.id;
  React.useEffect(() => {
    if (!pret || ouverte || !owner || !Array.isArray(ventes)) return undefined;
    let vus = {}; try { vus = load(CLE_VENTES_MONTREES, {}) || {}; } catch (_) { vus = {}; }
    const l = ventesAMontrer(ventes, vus);
    if (!l.length) return undefined;
    let t = 0, n = 0, attente = 0;
    const essayer = () => {
      if (feteIndecise() && attente++ < 14) { t = setTimeout(essayer, 700); return; }
      if (autreFeuilleOuverte() && n++ < 40) { t = setTimeout(essayer, 1500); return; }
      setOuverte({ entree: l[0], autres: l.length - 1, animer: !animationDejaVue(vus) && !mouvementReduit(), cles: l.map((x) => x.cle) });
    };
    t = setTimeout(essayer, 600);
    return () => clearTimeout(t);
  }, [pret, ventes, ouverte, owner]);
  // Montrée = rangée dans le mémo dès l'ouverture (une vente ne revient jamais, même si la feuille est fermée de force).
  React.useEffect(() => {
    if (!ouverte) return;
    let vus = {}; try { vus = load(CLE_VENTES_MONTREES, {}) || {}; } catch (_) { vus = {}; }
    try { save(CLE_VENTES_MONTREES, marquerMontrees(vus, ouverte.cles, Date.now(), { anim: true })); } catch (_) {}
  }, [ouverte]);
  if (!ouverte) return null;
  const fermer = () => setOuverte(false);
  const voir = () => {
    const cle = ouverte.entree.cle;
    setOuverte(false);
    try { window.__vrmVenteAOuvrir = { cle, at: Date.now() }; } catch (_) {}
    try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=ventes&site=vestiaire' })); } catch (_) {}
    try { setTimeout(() => window.dispatchEvent(new CustomEvent('vrm:ouvrir-vente', { detail: { cle } })), 350); } catch (_) {}
  };
  return ouverte ? <FeuilleVenteArrivee entree={ouverte.entree} autres={ouverte.autres} animer={ouverte.animer} onFermer={fermer} onVoir={voir}/> : null;
}
