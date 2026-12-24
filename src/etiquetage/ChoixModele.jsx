// ── LE CHOIX DU MODÈLE DE NUMÉROS (24 déc. 2026, lot etiquetage-depart) ─────────────────────────────────────────────
// Julien : « on propose juste une énorme panoplie d'étiquetages différents ». Chaque modèle montre SON aperçu, calculé par la
// MÊME règle que les N° neufs (src/etiquetage/modeles.js `exempleModele`) — jamais un texte écrit à la main qui pourrait mentir.
// Ici aucune écriture : `onChange(choix)` rend le choix (id + lettre/mot) ; l'appelant écrit par `ecrituresModele`.
// Props : valeur (le modèle lu, `lireModele`) · onChange(choix) · archive (la lettre des anciens N°, refusée) · comptes ([{ uid, nom }]).
import React from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee } from '../natif/index.js';
import { MODELES, exempleModele, lireModele, lettresDe, prefixeRefus, PREFIXES_FAMILLES } from './modeles.js';
import './etiquetage.css';

// Les préfixes proposés pour « par compte » : CA, CC, CD… (jamais la lettre de l'archive, jamais deux fois le même).
export function prefixesComptes(comptes, archive = 'B') {
  const out = {}; const lettres = 'ACDEFGHJKLMNPQRSTUVWXYZ'.split('').filter((l) => l !== String(archive || '').toUpperCase());
  (Array.isArray(comptes) ? comptes : []).forEach((c, i) => { const u = String((c && c.uid) || ''); if (/^\d{1,20}$/.test(u)) out[u] = 'C' + (lettres[i % lettres.length] || 'A') + (i >= lettres.length ? 'Z' : ''); });
  return out;
}

export default function ChoixModele({ valeur, onChange, archive = 'B', comptes: comptesDonnes = [], compact = false }) {
  // Sans comptes donnés (Paramètres) : ceux rangés sur l'appareil (`vinted_accounts`) — un compte inconnu garde les chiffres.
  const comptes = Array.isArray(comptesDonnes) && comptesDonnes.length ? comptesDonnes : (() => { try { const l = JSON.parse(localStorage.getItem('vinted_accounts') || '[]'); return Array.isArray(l) ? l.map((c) => ({ uid: String((c && c.vinted_user_id) || ''), nom: (c && c.login) || '' })) : []; } catch (_) { return []; } })();
  const m = valeur && valeur.id ? valeur : lireModele(null);
  const [lettre, setLettre] = React.useState(m.lettre && m.id !== 'annee' ? m.lettre : 'A');
  const [mot, setMot] = React.useState(m.mot || 'BAC');
  const arch = String(archive || 'B');
  const choixDe = (id) => {
    if (id === 'lettre' || id === 'lettreZeros') return { id, lettre };
    if (id === 'bac') return { id, mot };
    if (id === 'categorie') return { id, familles: { ...PREFIXES_FAMILLES, ...(m.familles || {}) } };
    if (id === 'compte') return { id, comptes: { ...prefixesComptes(comptes, arch), ...(m.comptes || {}) } };
    return { id };
  };
  const premier = comptes && comptes[0] ? String(comptes[0].uid || '') : '';
  const apercu = (id) => {
    const c = lireModele({ ...choixDe(id) });
    const art = id === 'categorie' ? { famille: 'chaussures' } : id === 'compte' ? { uid: premier } : {};
    const e = exempleModele(c, { archive: arch, article: art });
    if (e.refus) return { texte: tr('edp.refus.' + e.refus, { l: arch }), refus: e.refus };
    let ex = e.exemples.join(', ') + '…';
    if (id === 'categorie') { const v = exempleModele(c, { archive: arch, article: { famille: 'vetements' }, n: 1 }); if (!v.refus) ex = `${e.exemples[0]}, ${v.exemples[0]}…`; }
    return { texte: tr('edp.ex', { ex }), refus: null };
  };
  const refusLettre = prefixeRefus(lettre, arch), refusMot = prefixeRefus(mot, arch);
  return (
    <Groupe titre={tr('edp.modele.titre')} pied={tr('edp.modele.pied')} attrs={{ 'data-choix-modele': m.id }}>
      {MODELES.map((d) => {
        const a = apercu(d.id);
        const choisi = m.id === d.id;
        return (
          <React.Fragment key={d.id}>
            <Rangee titre={tr('edp.m.' + d.id)} sousTitre={a.texte} fin={choisi ? 'coche' : null} indisponible={!!a.refus && !(d.id === 'lettre' || d.id === 'lettreZeros' || d.id === 'bac')}
              onClick={() => { if (!a.refus) onChange(choixDe(d.id)); }}
              attrs={{ 'data-modele': d.id, 'data-modele-exemple': a.refus ? '' : a.texte, 'aria-pressed': choisi ? 'true' : 'false' }}/>
            {choisi && (d.id === 'lettre' || d.id === 'lettreZeros') && !compact ? (
              <label className="etq-champ" data-modele-lettre="">
                <span className="etq-champ-nom">{tr('edp.laLettre')}</span>
                <input className="etq-entree" value={lettre} maxLength={3} autoCapitalize="characters" autoComplete="off" aria-label={tr('edp.laLettre')}
                  onChange={(e) => setLettre(lettresDe(e.target.value))} onBlur={() => { if (!refusLettre) onChange({ id: d.id, lettre }); }} data-modele-lettre-champ=""/>
                {refusLettre ? <span className="etq-refus" role="alert" data-modele-refus={refusLettre}>{tr('edp.refus.' + refusLettre, { l: arch })}</span> : null}
              </label>) : null}
            {choisi && d.id === 'bac' && !compact ? (
              <label className="etq-champ" data-modele-mot="">
                <span className="etq-champ-nom">{tr('edp.leMot')}</span>
                <input className="etq-entree" value={mot} maxLength={3} autoCapitalize="characters" autoComplete="off" aria-label={tr('edp.leMot')}
                  onChange={(e) => setMot(lettresDe(e.target.value))} onBlur={() => { if (!refusMot) onChange({ id: 'bac', mot }); }} data-modele-mot-champ=""/>
                {refusMot ? <span className="etq-refus" role="alert" data-modele-refus={refusMot}>{tr('edp.refus.' + refusMot, { l: arch })}</span> : null}
              </label>) : null}
          </React.Fragment>
        );
      })}
    </Groupe>
  );
}
