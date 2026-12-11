// ── src/decisions/FeuilleDecisions.jsx — « VRM A DÉCIDÉ » : LA FEUILLE (11 déc. 2026, lot decisions-expliquees) ────────────
// Le dialogue v4 (src/natif/V4Dialogue.jsx : portail, voile, `FermeAuRetour`, Échap, focus rendu) avec le robot partagé
// (src/robot/Robot.jsx), dans la lignée de « Vendue sur Vinted » (src/retrait/FeuilleRetrait.jsx) et du pop-up des factures.
// UNE feuille pour tout ce qui est arrivé ensemble, en groupes : Partis · Retirés ailleurs · N° changés · À vérifier.
// Chaque ligne dit QUOI (photo, N°, titre court), CE QUE VRM A FAIT (« Retiré de À envoyer », « Masquée sur Vinted »,
// « N° 280 → 312 »), POURQUOI avec la preuve (« Suivi Chronopost · déposé à 14 h 12 », « Vendue ailleurs, vente lue »), et
// un geste quand il existe : « Pas parti ? » (ouvre la vente) sur un colis, « Voir » ailleurs. Le n° de suivi d'un colis est
// caché derrière la ligne : la toucher le montre. Ce n'est PAS une confirmation (§2.10) : un seul bouton, « OK ».
import React from 'react';
import { tr, heure as heureLoc, langueCourante } from '../i18n/index.js';
import { V4Dialogue } from '../natif/V4Dialogue.jsx';
import { Plaque } from '../natif/Plaque.jsx';
import Robot from '../robot/Robot.jsx';
import { grouper } from './regle.js';
import './decisions.css';

const NOM_TRANSP = { mondialrelay: 'Mondial Relay', chronopost: 'Chronopost', vinted: 'Vinted Go', colissimo: 'Colissimo', relaiscolis: 'Relais Colis', ups: 'UPS', dpd: 'DPD', dhl: 'DHL', gls: 'GLS' };
const nomTransp = (c) => NOM_TRANSP[String(c || '').toLowerCase()] || '';
const ETAT_EMAIL = { transit: 'enRoute', available: 'auRelais', delivered: 'livre', retour: 'reparti' };
const ETAT_VINTED = { 300: 'expedie', 310: 'depose', 350: 'expedie', 400: 'livre', 600: 'reparti' };

// L'heure de Paris, et « hier » quand ce n'était pas aujourd'hui (la feuille ne parle que des 48 dernières heures).
function quand(at, maintenant = Date.now()) {
  if (!Number.isFinite(at)) return '';
  // « 14 h 12 » en français (l'heure écrite comme Julien l'écrit) ; les autres langues gardent leur forme.
  const h0 = heureLoc(at, { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
  const h = langueCourante() === 'fr' ? String(h0).replace(/^0?(\d{1,2}):(\d{2})$/, '$1 h $2') : h0;
  const jour = (t) => { try { return new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date(t)); } catch (_) { return ''; } };
  if (jour(at) === jour(maintenant)) return tr('dec.aHeure', { h });
  if (jour(at) === jour(maintenant - 864e5)) return tr('dec.hier', { h });
  let j = ''; try { j = new Intl.DateTimeFormat(langueCourante() || 'fr', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }).format(new Date(at)); } catch (_) { j = ''; }
  return tr('dec.leJour', { j, h });
}

// CE QUE VRM A FAIT (une ligne courte).
export function texteFait(d) {
  if (d.type === 'colis_parti') return tr('dec.fait.colis');
  if (d.type === 'colis_a_verifier') return tr('dec.fait.colisVerifier');
  if (d.type === 'annonce_masquee') return tr('dec.fait.masquee');
  if (d.type === 'annonce_demasquee') return tr('dec.fait.demasquee');
  if (d.type === 'ebay_retrait') return tr('dec.fait.ebay');
  if (d.type === 'lbc_pause_auto') return tr('dec.fait.lbc');
  if (d.type === 'numero_reattribue') return d.de ? tr('dec.fait.numeroDe', { de: d.de, num: d.num }) : tr('dec.fait.numero', { num: d.num });
  return '';
}
// POURQUOI, avec la preuve (la source de la déduction, en quelques mots).
export function textePourquoi(d) {
  if (d.type === 'colis_parti' || d.type === 'colis_a_verifier') {
    const s = d.depart || {}; const t = nomTransp(s.carrier);
    if (s.cle === 'suivi') return s.heure && Number.isFinite(s.at) ? tr('dec.src.suiviDepose', { t: t || tr('dec.transporteur'), h: quand(s.at) }) : tr('dec.src.suivi', { t: t || tr('dec.transporteur') });
    if (s.cle === 'email-depot') return t ? tr('dec.src.emailDepot', { t }) : tr('dec.src.emailDepotSeul');
    if (s.cle === 'email') return tr('dec.src.email', { t: t || tr('dec.transporteur'), etat: tr('dec.etat.' + (ETAT_EMAIL[s.etat] || 'enRoute')) });
    if (s.cle === 'vinted') return tr('dec.src.vinted', { etat: tr('dec.etat.' + (ETAT_VINTED[s.etat] || 'expedie')) });
    if (s.cle === 'finalisee') return tr('dec.src.finalisee');
    if (s.cle === 'email-vinted') return tr('dec.src.emailVinted');
    return '';
  }
  if (d.type === 'annonce_masquee' || d.type === 'ebay_retrait') return tr('dec.pq.vendueAilleurs');
  if (d.type === 'lbc_pause_auto') return tr('dec.pq.memeArticle');
  if (d.type === 'annonce_demasquee') return tr('dec.pq.annulee');
  if (d.type === 'numero_reattribue') return tr('dec.pq.doublon');
  return '';
}
// Le titre : une famille ⇒ ce qu'elle dit (« 3 colis partis ») ; plusieurs ⇒ « Ce que VRM a fait seul ».
export function titreFeuille(groupes) {
  if (groupes.length !== 1) return tr('dec.titre.mixte');
  const g = groupes[0]; const n = g.lignes.length;
  // « retirées » seulement si TOUTES l'ont été (une remise en vue n'est pas un retrait).
  if (g.id === 'retraits' && g.lignes.some((d) => d.type === 'annonce_demasquee')) return tr('dec.titre.retraitsMaj', { n });
  return tr('dec.titre.' + g.id, { n });
}

function Ligne({ d, quoi, onOuvrir }) {
  const [vu, setVu] = React.useState(false);
  const [photoKo, setPhotoKo] = React.useState(false);
  const colis = d.type === 'colis_parti' || d.type === 'colis_a_verifier';
  const photo = !photoKo && quoi.photo ? quoi.photo : '';
  const corps = (
    <>
      <span className="n-dec-photo" data-dec-photo={photo ? 'photo' : 'vide'}>{photo ? <img src={photo} alt="" width="44" height="44" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setPhotoKo(true)}/> : <svg viewBox="0 0 40 20" aria-hidden="true"><path d="M2 16c6 0 9-9 15-9 3 0 4 3 9 4 5 1 12 1 12 5z"/></svg>}</span>
      <span className="n-dec-texte">
        <span className="n-dec-haut">{quoi.num ? <Plaque numero={quoi.num}/> : null}<span className="n-dec-titre">{quoi.titre || tr('dec.article')}</span></span>
        <span className="n-dec-fait" data-dec-fait="">{texteFait(d)}</span>
        <span className="n-dec-pourquoi" data-dec-pourquoi={d.depart ? d.depart.cle : d.type}>{textePourquoi(d)}</span>
        {colis && vu && d.suivi ? <span className="n-dec-suivi" data-dec-suivi="">{tr('dec.suiviN', { n: d.suivi })}</span> : null}
      </span>
    </>
  );
  return (
    <li className="n-dec-ligne" data-dec-ligne={d.type} data-dec-cle={d.cleDecision}>
      {colis && d.suivi
        ? <button type="button" className="n-dec-corps" aria-expanded={vu} onClick={() => setVu((x) => !x)} data-dec-montrer-suivi="">{corps}</button>
        : <div className="n-dec-corps">{corps}</div>}
      <button type="button" className="sb-lien n-dec-geste" onClick={() => onOuvrir(d, quoi)} data-dec-geste={colis ? 'pas-parti' : 'voir'}>{colis ? tr('dec.pasParti') : tr('dec.voir')}</button>
    </li>
  );
}

// `dites` : les décisions (src/decisions/regle.js `aDire`) ; `quoiDe(d)` : { num, titre, photo } par IDENTITÉ (la porte le
// fournit) ; `onOuvrir(d, quoi)` : ouvrir la vente / l'article ; `onFermer` : « OK ».
export default function FeuilleDecisions({ dites, quoiDe, onOuvrir, onFermer }) {
  const groupes = grouper(dites);
  if (!groupes.length) return null;
  const n = dites.length;
  return (
    <V4Dialogue ouverte onFermer={onFermer} icone={<Robot attitude="bien" taille={40}/>} titre={titreFeuille(groupes)} texte={tr('dec.texte')}
      principal={{ libelle: tr('dec.ok'), onClick: onFermer, attrs: { 'data-dec-ok': '' } }}
      className="n-dec" attrs={{ 'data-decisions': n, 'data-dec-groupes': groupes.map((g) => g.id).join(' ') }}>
      <div className="n-dec-liste">
        {groupes.map((g) => (
          <section key={g.id} className="n-dec-groupe" data-dec-groupe={g.id} aria-label={tr('dec.groupe.' + g.id, { n: g.lignes.length })}>
            {groupes.length > 1 || g.id === 'a_verifier' ? <h3 className="n-dec-entete">{tr('dec.groupe.' + g.id, { n: g.lignes.length })}</h3> : null}
            <ul>{g.lignes.map((d) => <Ligne key={d.cleDecision} d={d} quoi={quoiDe(d)} onOuvrir={onOuvrir}/>)}</ul>
          </section>
        ))}
      </div>
    </V4Dialogue>
  );
}
