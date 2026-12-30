// ── L'OBJECTIF DU MOIS SUR AUJOURD'HUI (17 déc., objectif-mois-17dec) ─────────────────────────────────────────────────────
// Julien : « Objectif du mois » — sobre, peu de mots, comme le reste de la v4. UNE tuile à taille FIXE (rien ne bouge) : un anneau
// (la part atteinte, le pourcentage au centre), le montant du mois « sur » la cible, les jours qui restent, et — seulement si le
// total est partiel — UNE ligne de couverture dessous, sans « ≥ » (décision du 10 déc.). Pas su ⇒ « — » partout, jamais « 0 % ».
// AUCUN CALCUL ICI (§5, un propriétaire par chiffre) : l'objet `objectif` vient de src/aujourdhui/Branche.jsx (`progressionObjectif`
// sur `valeurChiffre('vendu' | …, 'mois')` = VENDU `ventesFaites`, les quatre sites, les comptes choisis ; `joursRestantsMois`).
// Rendu SEULEMENT quand un objectif est posé (sinon rien : l'entrée discrète est dans Réglages → Affichage et dans Argent, §2.10).
// Toucher la tuile ouvre SA feuille (montant, Enregistrer, Retirer) : rien n'est écrit sans son geste (`enregistrer`/`retirer` du
// propriétaire, src/objectifMois.js `objectifAEnregistrer`, le réglage synchronisé `vrm_objectif_mois`).
// Chargé À PART (lazySur, AujourdhuiV4Plus) avec ses textes (`ajouterTextes`, 5 langues) : rien de plus au démarrage.
import React from 'react';
import { tr, nombre, localeCourante, ajouterTextes } from '../../i18n/index.js';
import { Feuille, Champ, Bouton, Groupe, Rangee } from '../index.js';
import fr from '../../i18n/langues/fr/objectifAnneau.js';
import en from '../../i18n/langues/en/objectifAnneau.js';
import es from '../../i18n/langues/es/objectifAnneau.js';
import it from '../../i18n/langues/it/objectifAnneau.js';
import de from '../../i18n/langues/de/objectifAnneau.js';
import './objectif-mois.css';

ajouterTextes({ fr, en, es, it, de });

const R = 38, TOUR = 2 * Math.PI * R;
const nomMois = (t) => { try { return new Date(t).toLocaleDateString(localeCourante(), { month: 'long' }); } catch (_) { return ''; } };

export default function ObjectifMoisAnneau({ objectif: o, montant = (x) => String(x), maintenant = null }) {
  const [ouvert, setOuvert] = React.useState(false);
  const [saisie, setSaisie] = React.useState('');
  const [ko, setKo] = React.useState(false);
  if (!o || o.etat === 'aucun' || o.cible == null) return null;
  const quand = maintenant || Date.now();
  const mois = nomMois(quand);
  const enVentes = o.type === 'ventes';
  // Un montant à l'euro près dès 100 € (la règle des indicateurs juste dessous, IndicateursJournee.jsx) : « 1 355 € sur 3 000 € »
  // tient sur la ligne, jamais coupé (vu le 17 déc. : « 649,73 € sur 3 000… »).
  const eur = (v) => (Math.abs(v) >= 100 ? montant(Math.round(v)).replace(/[,.]00(?=\D*$)/, '') : montant(v));
  const q = (v) => (enVentes ? tr('oma.nVentes', { n: v }) : eur(v));
  const lu = o.etat === 'lu' && o.valeur != null && Number.isFinite(o.pct);
  const lecture = o.etat === 'encours';
  const pct = lu ? Math.max(0, Math.min(100, o.pct)) : null;
  const jours = Number.isFinite(o.jours) ? o.jours : null;
  const joursTexte = jours == null ? '' : jours <= 1 ? tr('oma.dernier') : tr('oma.jours', { n: jours });
  // La couverture : nommée (les sites ou comptes pas lus), sinon « total partiel ». Jamais « ≥ » ni « au moins » devant le montant.
  const manque = Array.isArray(o.manque) ? o.manque.filter(Boolean) : [];
  const couverture = lu && o.partiel ? (manque.length ? tr('oma.pasLu', { quoi: manque.join(', ') }) : tr('oma.partiel')) : !lu ? (lecture ? tr('oma.lecture') : tr('oma.pasSu')) : '';
  const fait = lu ? q(o.valeur) : '—';
  // (17 déc., revue) Le grand chiffre est CE QUI RESTE à faire : le vendu du mois est déjà écrit dans « CA » juste dessous, et un même
  // nombre ne s'écrit jamais deux fois sur un écran (CLAUDE.md §7). Atteint ⇒ « Atteint ». Pas su ⇒ « — ».
  const reste = lu ? Math.max(0, o.cible - o.valeur) : null;
  const atteint = lu && (o.atteint || reste <= 0);
  const grand = !lu ? '—' : atteint ? tr('oma.atteintCourt') : q(reste);
  // Rien vendu encore : « 3 000 € à faire » dit déjà la cible ; « sur 3 000 € » l'écrirait une seconde fois.
  const ligne3 = [lu && reste === o.cible ? '' : tr('oma.sur', { cible: q(o.cible) }), joursTexte].filter(Boolean).join(' · ');
  const centre = lu ? nombre(pct) + '\u00a0%' : '—';
  // (29 déc., revue Aujourd'hui) la saisie pré-remplie avec le séparateur décimal de la LANGUE (« 1500.5 » en anglais), sans groupement
  // (`lireSaisieObjectif` lit la virgule comme le point).
  const enLangue = (v) => { try { return new Intl.NumberFormat(localeCourante(), { useGrouping: false, maximumFractionDigits: 2 }).format(Number(v)); } catch (_) { return String(v); } };
  const ouvrir = () => { setSaisie(enLangue(o.cible)); setKo(false); setOuvert(true); };
  const enregistrer = () => { if (typeof o.enregistrer === 'function' && o.enregistrer(saisie)) setOuvert(false); else setKo(true); };
  return (
    <>
      <button type="button" className="n-oma" onClick={ouvrir}
        data-oma="" data-oma-etat={lu ? (o.atteint ? 'atteint' : 'lu') : o.etat} data-oma-type={o.type}
        data-oma-cible={enVentes ? String(o.cible) : String(Math.round(o.cible * 100))}
        data-oma-valeur={lu ? (enVentes ? String(o.valeur) : String(Math.round(o.valeur * 100))) : ''}
        data-oma-pct={lu ? String(pct) : ''} data-oma-afaire={reste == null ? '' : enVentes ? String(reste) : String(Math.round(reste * 100))} data-oma-jours={jours == null ? '' : String(jours)} data-oma-partiel={lu && o.partiel ? '1' : '0'}
        aria-label={tr('oma.aria', { mois, fait, cible: q(o.cible), pct: centre, jours: [joursTexte, couverture].filter(Boolean).join('. ') })}>
        <span className="n-oma-rond" aria-hidden="true">
          <svg viewBox="0 0 96 96" width="76" height="76">
            <circle className="n-oma-piste" cx="48" cy="48" r={R} fill="none" strokeWidth="8"/>
            {pct ? <circle className="n-oma-fait" cx="48" cy="48" r={R} fill="none" strokeWidth="8" strokeLinecap="round"
              strokeDasharray={`${(TOUR * pct) / 100} ${TOUR}`} transform="rotate(-90 48 48)"/> : null}
          </svg>
          <b className="n-oma-pct" data-oma-centre="">{centre}</b>
        </span>
        <span className="n-oma-txt">
          <span className="n-oma-titre">{tr('oma.titre', { mois })}</span>
          <span className="n-oma-montant"><b data-oma-grand="" className={lu ? undefined : 'n-oma-inconnu'}>{grand}</b>{lu && !atteint ? <small>{tr('oma.aFaire')}</small> : null}</span>
          <span className="n-oma-jours" data-oma-reste="">{ligne3 || '\u00a0'}</span>
          {/* (29 déc., revue Aujourd'hui) Deux manques ou plus : la tuile (220 px) dit leur NOMBRE ; les noms sont dans l'étiquette du bouton
              (au lecteur d'écran) et au survol — « Pas encore lu : vanessa5723, Le… » coupait le site manquant. */}
          <span className="n-oma-couv" data-oma-couverture={couverture ? '1' : '0'} title={lu && o.partiel && manque.length >= 2 ? couverture : undefined}>{(lu && o.partiel && manque.length >= 2 ? tr('oma.pasLuN', { n: manque.length }) : couverture) || '\u00a0'}</span>
        </span>
      </button>
      <Feuille ouverte={ouvert} onFermer={() => setOuvert(false)} titre={tr('oma.feuille')} detente="moitie" attrs={{ 'data-oma-feuille': '' }}
        pied={<Bouton variante="plein" onClick={enregistrer} attrs={{ 'data-oma-enregistrer': '' }}>{tr('oma.enregistrer')}</Bouton>}>
        <Champ libelle={tr('oma.libelle.' + (['ca', 'recu', 'benefice', 'ventes'].includes(o.type) ? o.type : 'ca'))} valeur={saisie}
          onChange={(v) => { setSaisie(v); setKo(false); }} inputMode={enVentes ? 'numeric' : 'decimal'} suffixe={enVentes ? '' : '€'} attrs={{ 'data-oma-saisie': '' }}/>
        <Groupe pied={ko ? tr(enVentes ? 'oma.invalideVentes' : 'oma.invalide') : tr('oma.pied')}/>
        {typeof o.retirer === 'function' ? <Groupe><Rangee titre={tr('oma.retirer')} onClick={() => { o.retirer(); setOuvert(false); }} attrs={{ 'data-oma-retirer': '' }}/></Groupe> : null}
      </Feuille>
    </>
  );
}
