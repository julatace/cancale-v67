// ════════════════════════════════════════════════════════════════════════════
//  LA CARTE « INVITE UN VENDEUR » (1er déc. 2026, lot parrainage-visible)
//  Julien : « il ne doit pas y avoir de frictions », peu de texte, beaux boutons. Le parrainage a son écran
//  (./EcranParrainage.jsx, 25 nov.) ; cette carte le MET EN AVANT là où on passe (Aujourd'hui, Paramètres → Compte et abonnement → Abonnement) :
//    · la VRAIE règle, lue du serveur (`regle` de /api/compte?mode=parrainage : pourcent, remise) — jamais écrite ici ;
//    · « Partager mon lien » en UN toucher : partage natif (iPhone), sinon le lien copié ;
//    · le suivi en trois nombres : invités · payants · gagné (des NOMBRES, jamais qui) ; pas su ⇒ « — » ;
//    · toucher la carte ouvre l'écran Parrainage.
//  Programme fermé (ou pas su) : rien — sauf au propriétaire, qui garde la rangée vers l'écran. Aucune règle de gain ici.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, monnaie } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Groupe, Rangee, Bouton, BoutonIcone, Glyphe } from '../natif/index.js';
import { etatCarteParrainage } from './parrainage.js';
import './parrainage.css';

// La lecture (la même route que l'écran, sans emporter l'écran ni son QR au démarrage d'Aujourd'hui). `enTete()` : les
// en-têtes de SA session (passés par l'app). Une panne ⇒ null (rien n'est promis).
async function lireParrainage(enTete, fetcher) {
  try {
    const r = await (fetcher || fetch)('/api/compte?mode=parrainage', { headers: enTete ? enTete() : {}, cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    return j && j.ok ? j : null;
  } catch (_) { return null; }
}
// Une lecture partagée (Aujourd'hui et Paramètres la demandent au même moment) : gardée 60 s.
let memo = null;
export function lireParrainageCarte(enTete, fetcher) {
  const t = Date.now();
  if (memo && t - memo.t < 60000) return memo.p;
  const p = lireParrainage(enTete, fetcher).then((j) => { if (!j) memo = null; return j; });
  memo = { t, p };
  return p;
}
export const oublierParrainageCarte = () => { memo = null; };

const eur = (c) => (Number.isFinite(c) ? monnaie(c / 100, 'EUR') : '—');
const n = (v) => (Number.isFinite(v) ? String(v) : '—');

export default function CarteParrainage({ onOuvrir, onMasquer = null, proprio = null, Icon = null, toast = null, enTete = null, fetcher = undefined }) {
  useLangue();
  const [j, setJ] = React.useState(undefined);
  const [copie, setCopie] = React.useState(false);
  React.useEffect(() => { let vivant = true; lireParrainageCarte(enTete, fetcher).then((x) => { if (vivant) setJ(x || null); }); return () => { vivant = false; }; }, [enTete, fetcher]);
  if (j === undefined) return null;   // lecture : rien ne saute (la carte n'a pas de place réservée tant qu'on ne sait pas qu'elle existe)
  const e = etatCarteParrainage(j);
  if (!e) {
    // Fermé : le propriétaire garde son chemin vers l'écran ; personne d'autre ne voit de promesse.
    return proprio === true && onOuvrir ? (
      <Groupe titre={tr('parrain.titre')} attrs={{ 'data-parrainage-entree': '' }}>
        <Rangee icone={Icon ? <Icon name="cadeau" size={22}/> : null} titre={tr('parrain.titre')} sousTitre={tr('parrain.entree.desc')} fin="chevron" onClick={onOuvrir}/>
      </Groupe>
    ) : null;
  }
  const copier = async () => {
    try { await navigator.clipboard.writeText(e.lien); setCopie(true); if (toast) toast(tr('parrain.partager.copie')); setTimeout(() => setCopie(false), 1800); }
    catch (_) { if (toast) toast(tr('parrain.partager.copieImpossible')); }
  };
  const partager = async () => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return copier();
    try { await navigator.share({ title: tr('parrain.partager.titrePartage'), text: tr('parrain.partager.texte'), url: e.lien }); }
    catch (err) { if (!(err && err.name === 'AbortError')) copier(); }
  };
  return (
    <Groupe titre={tr('parrain.titre')}
      action={onMasquer ? <BoutonIcone libelle={tr('parrain.carte.masquer')} icone={<Glyphe nom="close" taille={16}/>} onClick={onMasquer} attrs={{ 'data-pc-masquer': '' }}/> : null}
      attrs={{ 'data-parrainage-carte': '', 'data-pc-invites': e.invites ?? '', 'data-pc-payants': e.payants ?? '', 'data-pc-gains': e.gainsCentimes ?? '', 'data-pc-pct': e.pct, 'data-pc-remise': e.remise }}>
      <button type="button" className="vrm-pc-tete" onClick={onOuvrir} data-pc-ouvrir="">
        <span className="vrm-pc-ic" aria-hidden="true">{Icon ? <Icon name="cadeau" size={22}/> : null}</span>
        <span className="vrm-pc-textes">
          <span className="vrm-pc-titre">{tr('parrain.carte.titre', { pct: e.pct })}</span>
          <span className="vrm-pc-phrase">{tr('parrain.carte.phrase', { remise: e.remise })}</span>
        </span>
        <Glyphe nom="chevron" taille={16}/>
      </button>
      <dl className="vrm-pc-chiffres" data-pc-chiffres="">
        <div><dt>{tr('parrain.carte.invites')}</dt><dd data-pc-n="invites">{n(e.invites)}</dd></div>
        <div><dt>{tr('parrain.carte.payants')}</dt><dd data-pc-n="payants">{n(e.payants)}</dd></div>
        <div><dt>{tr('parrain.carte.gagne')}</dt><dd data-pc-n="gains">{eur(e.gainsCentimes)}</dd></div>
      </dl>
      <div className="vrm-pc-pied">
        <Bouton variante="teinte" large icone={Icon ? <Icon name={copie ? 'check' : 'send'} size={18}/> : null} onClick={partager} attrs={{ 'data-pc-partager': '' }}>{copie ? tr('parrain.partager.copie') : tr('parrain.carte.partager')}</Bouton>
      </div>
    </Groupe>
  );
}
