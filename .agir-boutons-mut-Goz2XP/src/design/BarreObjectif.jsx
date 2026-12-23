// ── LA BARRE DE L'OBJECTIF ── sortie de ./CarteStats.jsx le 10 déc. (budget-vitesse, lot budget-main-vert), texte inchangé :
// l'instantané de Ma journée (src/JourneeInstantanee.jsx) et src/InstantaneCommun.jsx la rendent au démarrage ; la carte des
// chiffres entière (CarteStats, ChoixPeriode, l'anneau) n'y part plus. CarteStats la ré-exporte.
import React from 'react';
import { montant } from '../format.js';
import { tr } from '../i18n/index.js';
import { TYPES_OBJECTIF, estEuros, resteObjectif, phraseResteObjectif, rythmeObjectif, phraseRythme } from '../objectifMois.js';

const euros = (v) => montant(v, { centimes: 'jamais' });

// ── LA BARRE DE L'OBJECTIF (4 nov.) ─────────────────────────────────────────
// Fine, sous les cases : « Objectif » à gauche, « 1 240 / 2 000 € » à droite,
// la piste remplie au pourcentage. Pas su ⇒ « — » et piste vide ; partiel ⇒
// « au moins » dans le titre (§5). Aucun objectif ⇒ la barre n'existe pas.
// (9 nov., Julien) « 1 240 € sur 2 000 € · encore 760 € · ≈ 35 €/jour d'ici le 30 » : la ligne
// du haut dit où il en est, la piste neutre se remplit de l'accent (la part faite, seule en
// couleur), la ligne du bas dit ce qui reste et le rythme (src/objectifMois.js, `resteObjectif`).
// Atteint ⇒ « Objectif atteint », sans fête. Touchée (`onOuvrir`) ⇒ le réglage de l'objectif.
// `prefixe` : les attributs `data-*` de la barre (l'instantané de Ma journée pose `data-ji-objectif` : un
// chiffre ancien ne se lit jamais comme un chiffre relu, src/JourneeInstantanee.jsx).
export function BarreObjectif({ prog, fmt, onOuvrir = null, maintenant = null, prefixe = 'data-objectif' }) {
  if (!prog) return null;
  const eur = estEuros(prog.type);
  const montre = (v) => (eur ? euros(v) : String(v));
  const cible = montre(prog.objectif);
  const quand = maintenant || Date.now();
  const r = resteObjectif(prog, quand);
  const bas = phraseResteObjectif(prog, montre, quand);
  // (11 nov., lot objectifs-mois) « 2 000 € vendus ce mois · tu en es à 1 340 € » + le rythme.
  const ry = rythmeObjectif(prog, quand);
  const rythme = phraseRythme(ry, prog.type, montre);
  const def = TYPES_OBJECTIF[prog.type] || TYPES_OBJECTIF.ca;
  const tete = `${eur ? cible : `${prog.objectif} ventes`} ${TYPES_OBJECTIF[prog.type] ? tr('ac.obj.ceMois.' + prog.type) : def.ceMois}`;
  const manque = [prog.partiel && prog.manque.length ? `${prog.manque.join(', ')} pas lu` : '', prog.couverture ? `prix d’achat connu pour ${prog.couverture} ventes` : ''].filter(Boolean).join(' · ');
  const titre = prog.valeur == null ? `${tete} : pas su`
    : `${tete} · tu en es à ${prog.partiel ? 'au moins ' : ''}${eur ? fmt(prog.valeur) : prog.valeur}${manque ? ` · ${manque}` : ''}`;
  const P = prefixe;
  const attrs = {
    className: 'vrm-fu-objectif' + (onOuvrir ? ' is-touchable' : ''), [P]: prog.type, [P + '-cible']: eur ? String(Math.round(prog.objectif * 100)) : String(prog.objectif),
    [P + '-valeur']: prog.valeur == null ? '' : (eur ? String(Math.round(prog.valeur * 100)) : String(prog.valeur)),
    [P + '-pct']: prog.pct == null ? '' : String(prog.pct), [P + '-partiel']: prog.partiel ? '1' : undefined, [P + '-atteint']: prog.atteint ? '1' : undefined,
    [P + '-reste']: r && !r.atteint ? (eur ? String(Math.round(r.reste * 100)) : String(r.reste)) : undefined,
    [P + '-par-jour']: r && !r.atteint && r.parJour != null ? (eur ? String(Math.round(r.parJour * 100)) : String(r.parJour)) : undefined,
    [P + '-jours']: r && !r.atteint ? String(r.jours) : undefined,
    [P + '-rythme']: ry ? ry.etat : undefined, [P + '-ecart']: ry && ry.etat !== 'dans' ? (eur ? String(Math.round(ry.ecart * 100)) : String(ry.ecart)) : undefined,
    [P + '-couverture']: prog.couverture || undefined,
    title: titre,
  };
  const corps = (
    <>
      <span className="vrm-fu-objectif-ligne">
        <span {...{ [P + '-tete']: '' }}>{tete}</span>
        <b>{prog.valeur == null ? '—' : <>{prog.partiel ? <span className="vrm-fu-objectif-sur">au moins </span> : null}{montre(prog.valeur)}</>}</b>
      </span>
      <span className="vrm-fu-objectif-piste" role="progressbar" aria-label={tr('v2.obj.titre')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={prog.pct == null ? undefined : prog.pct}>
        {prog.pct ? <span style={{ width: `${prog.pct}%` }} /> : null}
      </span>
      <span className="vrm-fu-objectif-bas">
        <span className={'vrm-fu-objectif-reste' + (prog.atteint ? ' is-atteint' : '')} {...{ [P + '-phrase']: '' }}>{bas}</span>
        {rythme ? <span className={'vrm-fu-objectif-rythme is-' + ry.etat} {...{ [P + '-rythme-phrase']: '' }}>{rythme}</span> : null}
      </span>
    </>
  );
  return onOuvrir
    ? <button type="button" {...attrs} data-objectif-ouvrir="" aria-label={`${titre} — ${bas}${rythme ? ` · ${rythme}` : ''}. Régler l’objectif`} onClick={onOuvrir}>{corps}</button>
    : <div {...attrs}>{corps}</div>;
}
