// ── LE CHOIX DU MODÈLE DE NUMÉROS (24 déc. 2026, lot etiquetage-depart ; refait le 24 déc., lot etiquetage-design) ────
// Julien : « on propose juste une énorme panoplie d'étiquetages différents » ; puis « c'est pas exceptionnel pour les numéros, c'est
// pas très compréhensible ». Chaque modèle est une GRANDE CARTE qui montre trois VRAIS N° qui se suivent (« A1 · A2 · A3 »,
// « S1 · V1 · AC1 » avec la catégorie dessous), calculés par la MÊME règle que les N° neufs (src/etiquetage/modeles.js
// `exempleModele`) — jamais un texte écrit à la main qui pourrait mentir. Le modèle conseillé est pré-choisi et marqué.
// Deux colonnes au téléphone, trois à l'ordinateur. Ici aucune écriture : `onChange(choix)` rend le choix (id + lettre/mot) ;
// l'appelant écrit par `ecrituresModele`.
// Props : valeur (le modèle lu, `lireModele`) · onChange(choix) · archive (la lettre des anciens N°, refusée) · comptes ([{ uid, nom }])
//         · titre (false = sans titre de groupe, la question de départ le porte déjà).
import React from 'react';
import { tr } from '../i18n/index.js';
import { Glyphe } from '../natif/index.js';
import { MODELES, exempleModele, lireModele, lettresDe, prefixeRefus, PREFIXES_FAMILLES } from './modeles.js';
import './etiquetage.css';

export const MODELE_CONSEILLE = 'simple';

// Les préfixes proposés pour « par compte » : CA, CC, CD… (jamais la lettre de l'archive, jamais deux fois le même).
export function prefixesComptes(comptes, archive = 'B') {
  const out = {}; const lettres = 'ACDEFGHJKLMNPQRSTUVWXYZ'.split('').filter((l) => l !== String(archive || '').toUpperCase());
  (Array.isArray(comptes) ? comptes : []).forEach((c, i) => { const u = String((c && c.uid) || ''); if (/^\d{1,20}$/.test(u)) out[u] = 'C' + (lettres[i % lettres.length] || 'A') + (i >= lettres.length ? 'Z' : ''); });
  return out;
}

// (24 déc.) L'aperçu « par catégorie » montre des familles de TOUT vendeur (VRM n'est pas un outil de sneakers, §2.11) :
// la famille « chaussures » existe (src/etiquetage/modeles.js) mais n'est pas un exemple imposé à tous.
const FAMILLES_APERCU = ['vetements', 'accessoires', 'sacs'];

export default function ChoixModele({ valeur, onChange, archive = 'B', comptes: comptesDonnes = [], compact = false, titre = true }) {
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
  // L'APERÇU : trois N° (et, catégorie / compte, ce que chacun désigne dessous). `texte` : la même chose en une ligne (lecteur d'écran, banc).
  const apercu = (id) => {
    const c = lireModele({ ...choixDe(id) });
    if (id === 'categorie') {
      const l = FAMILLES_APERCU.map((f) => ({ n: (exempleModele(c, { archive: arch, article: { famille: f }, n: 1 }).exemples || [])[0] || '', sous: tr('edp.fam.' + f) }));
      if (l.some((x) => !x.n)) return { refus: 'forme', n: [], texte: '' };
      return { n: l, texte: tr('edp.ex', { ex: l.map((x) => x.n).join(', ') + '…' }), refus: null };
    }
    if (id === 'compte') {
      // Trois comptes ou plus : le 1er N° de chacun (CA1 · CC1 · CD1) ; moins : les trois premiers N° du premier compte (CA1 · CA2 · CA3).
      const cs = comptes.length ? comptes.slice(0, 3) : [{ uid: '1' }];
      const pre = { ...prefixesComptes(cs, arch), ...(comptes.length ? (c.comptes || {}) : {}) };
      const mc = lireModele({ id: 'compte', comptes: pre });
      // Le NOM du compte (son pseudo) ; un compte sans nom lu n'a pas de légende (jamais « Compte 1 », un bouche-trou).
      const nomDe = (x) => x.nom || '';
      const l = cs.length >= 3
        ? cs.map((x, i) => ({ n: (exempleModele(mc, { archive: arch, article: { uid: x.uid }, n: 1 }).exemples || [])[0] || '', sous: nomDe(x, i) }))
        : (exempleModele(mc, { archive: arch, article: { uid: cs[0].uid }, n: 3 }).exemples || []).map((n, i) => ({ n, sous: i === 0 ? nomDe(cs[0], 0) : '' }));
      return { n: l, texte: tr('edp.ex', { ex: l.map((x) => x.n).join(', ') + '…' }), refus: null };
    }
    const e = exempleModele(c, { archive: arch, article: {} });
    if (e.refus) return { refus: e.refus, n: [], texte: tr('edp.refus.' + e.refus, { l: arch }) };
    return { n: e.exemples.map((x) => ({ n: x })), texte: tr('edp.ex', { ex: e.exemples.join(', ') + '…' }), refus: null };
  };
  const refusLettre = prefixeRefus(lettre, arch), refusMot = prefixeRefus(mot, arch);
  const editeLettre = !compact && (m.id === 'lettre' || m.id === 'lettreZeros');
  const editeMot = !compact && m.id === 'bac';
  return (
    <div className="etq-modeles" data-choix-modele={m.id} role="group" aria-label={tr('edp.modele.titre')}>
      {titre ? <p className="etq-modeles-titre">{tr('edp.modele.titre')}</p> : null}
      <div className="etq-grille">
        {MODELES.map((d) => {
          const a = apercu(d.id);
          const choisi = m.id === d.id;
          const conseille = d.id === MODELE_CONSEILLE;
          const fermee = !!a.refus && !(d.id === 'lettre' || d.id === 'lettreZeros' || d.id === 'bac');
          return (
            <button key={d.id} type="button" className="etq-carte" data-modele={d.id} data-modele-exemple={a.refus ? '' : a.texte} aria-pressed={choisi ? 'true' : 'false'}
              aria-disabled={fermee ? 'true' : undefined} aria-label={tr('edp.m.' + d.id) + (conseille ? ' · ' + tr('edp.conseille') : '') + ' · ' + a.texte}
              onClick={() => { if (!a.refus) onChange(choixDe(d.id)); }}>
              {(() => {
                // Une seule légende (un compte : CA1 · CA2 · CA3) : dessous la rangée, pas sous la 1ʳᵉ plaque (les plaques restent serrées).
                const sous = a.n.filter((x) => x.sous); const une = sous.length === 1 ? sous[0].sous : '';
                return <span className="etq-carte-ex-bloc" aria-hidden="true">
                  <span className="etq-carte-ex" data-avec-sous={sous.length > 1 ? '1' : undefined}>
                    {a.n.length ? a.n.map((x) => (
                      <span key={(x.sous || '') + ':' + x.n} className="etq-carte-n"><span className="etq-pl">{x.n}</span>{x.sous && !une ? <span className="etq-pl-sous">{x.sous}</span> : null}</span>))
                      : <span className="etq-carte-refus">{a.texte}</span>}
                  </span>
                  {une ? <span className="etq-pl-sous">{une}</span> : null}
                </span>;
              })()}
              <span className="etq-carte-pied">
                <span className="etq-carte-nom">{tr('edp.m.' + d.id)}</span>
                {conseille ? <span className="etq-carte-conseil" data-modele-conseille="">{tr('edp.conseille')}</span> : null}
              </span>
              {choisi ? <span className="etq-carte-coche" aria-hidden="true"><Glyphe nom="check" taille={14}/></span> : null}
            </button>
          );
        })}
      </div>
      {editeLettre ? (
        <label className="etq-champ" data-modele-lettre="">
          <span className="etq-champ-nom">{tr('edp.laLettre')}</span>
          <input className="etq-entree" value={lettre} maxLength={3} autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" aria-label={tr('edp.laLettre')}
            onChange={(e) => setLettre(lettresDe(e.target.value))} onBlur={() => { if (!refusLettre) onChange({ id: m.id, lettre }); }} data-modele-lettre-champ=""/>
          {refusLettre ? <span className="etq-refus" role="alert" data-modele-refus={refusLettre}>{tr('edp.refus.' + refusLettre, { l: arch })}</span> : null}
        </label>) : null}
      {editeMot ? (
        <label className="etq-champ" data-modele-mot="">
          <span className="etq-champ-nom">{tr('edp.leMot')}</span>
          <input className="etq-entree" value={mot} maxLength={3} autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" aria-label={tr('edp.leMot')}
            onChange={(e) => setMot(lettresDe(e.target.value))} onBlur={() => { if (!refusMot) onChange({ id: 'bac', mot }); }} data-modele-mot-champ=""/>
          {refusMot ? <span className="etq-refus" role="alert" data-modele-refus={refusMot}>{tr('edp.refus.' + refusMot, { l: arch })}</span> : null}
        </label>) : null}
      <p className="etq-modeles-pied">{tr('edp.modele.pied')}</p>
    </div>
  );
}
