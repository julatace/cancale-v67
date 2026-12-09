// ═════════════════════════════════════════════════════════════════════════════
//  « TITRES AU MAXIMUM » — la feuille d'eBay → Annonces (9 déc. 2026, lot ebay-fiche-texte)
// ═════════════════════════════════════════════════════════════════════════════
// Pour chaque annonce eBay RELIÉE (N° lu dans SON SKU, jamais par titre) : le titre d'avant, le titre composé par
// la règle (./titre.js), sa longueur sur 80 et la table de pointure utilisée. Rien ne part sans SON toucher :
// « Envoyer » sur une annonce, ou « Envoyer N titres » (une confirmation qui les nomme). L'envoi passe par la route
// existante `modifierannonce` (api/_lib/ebay-gestion.js) avec le TITRE seul et le titre vu (`expectedTitle`) :
// le prix n'est jamais envoyé, donc jamais touché.
// Trois états : genres en cours (« … »), une annonce sans fiche (« pas reliée », rien proposé), le titre proposé.
// ═════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { Feuille } from '../natif/Feuille.jsx';
import { Groupe } from '../natif/Groupe.jsx';
import { Rangee } from '../natif/Rangee.jsx';
import { Bouton } from '../natif/Bouton.jsx';
import { propositionTitre, TITRE_EBAY_MAX } from './titre.js';
import { genresDePaires, paireDuNum, ficheTitre } from './titreSources.js';
import { TABLES } from './pointures.js';
import { vendCourant } from '../profilVendeur.js';

// Les lignes de la feuille (règle pure, exécutée par l'audit) : { it, num, etat: 'sans-fiche'|'propose'|'pareil'|'vide', prop }.
export function lignesTitres(items, paires, { numDe, genres, langueDe } = {}) {
  return (Array.isArray(items) ? items : []).filter((it) => it && it.itemId).map((it) => {
    const num = numDe ? numDe(it) : '';
    const p = num ? paireDuNum(paires, num) : null;
    if (!p) return { it, num, etat: 'sans-fiche', prop: null };
    const g = genres ? genres.get(String(p.id)) : undefined;
    const prop = propositionTitre(it.title || '', ficheTitre(p, g || ''), { max: TITRE_EBAY_MAX, langue: langueDe ? langueDe(it) : 'fr' });
    return { it, num, etat: prop.etat, prop, genreEnCours: g === undefined };
  });
}
const nomTable = (cle) => { const t = TABLES[cle]; return t ? tr('ebft.table', { marque: t.marque, genre: tr('ebft.genre.' + t.genre) }) : ''; };
export const cleLigne = (l) => `${l.it._compte || 'principal'}:${l.it.itemId}`;

export default function TitresEbay({ ouverte, onFermer, items, paires, numDe, langueDe, envoyer, confirmer }) {
  const [genres, setGenres] = React.useState(null);   // null : en cours · Map (id → genre, '' pas su)
  const [choix, setChoix] = React.useState(() => new Set());
  const [issues, setIssues] = React.useState(() => new Map());   // cle → { etat: 'envoi'|'ok'|'ko', msg }
  const touche = React.useRef(false);
  React.useEffect(() => { if (!ouverte) return undefined; let vivant = true;
    genresDePaires(paires).then((m) => { if (vivant) setGenres(m); }).catch(() => { if (vivant) setGenres(new Map()); });
    return () => { vivant = false; }; }, [ouverte, paires]);
  const lignes = React.useMemo(() => lignesTitres(items, paires, { numDe, genres: genres || new Map((paires || []).map((p) => [String(p.id), undefined])), langueDe }), [items, paires, numDe, genres, langueDe]);
  const proposees = lignes.filter((l) => l.etat === 'propose' && !(issues.get(cleLigne(l)) || {}).etat?.match(/^(ok|envoi)$/));
  const pareil = lignes.filter((l) => l.etat === 'pareil').length, sansFiche = lignes.filter((l) => l.etat === 'sans-fiche').length;
  // Toutes cochées d'office à l'arrivée des genres ; ensuite c'est LUI qui coche (rien ne se recoche seul).
  React.useEffect(() => { if (genres && !touche.current) setChoix(new Set(proposees.map(cleLigne))); }, [genres]);   // eslint-disable-line react-hooks/exhaustive-deps
  const cochees = proposees.filter((l) => choix.has(cleLigne(l)));
  const poser = (k, v) => setIssues((m) => new Map(m).set(k, v));
  const envoyerUne = async (l) => {
    const k = cleLigne(l);
    poser(k, { etat: 'envoi' });
    let r = null; try { r = await envoyer(l.it, l.prop.titre); } catch (_) { r = { ok: false, incertain: true }; }
    poser(k, r && r.ok ? { etat: 'ok' } : { etat: 'ko', msg: (r && r.msg) || tr(r && r.incertain ? 'ebft.incertain' : 'ebft.refus') });
    return !!(r && r.ok);
  };
  const envoyerChoix = async (liste) => {
    if (!liste.length) return '';
    const desc = liste.slice(0, 6).map((l) => `N°${l.num} · ${l.prop.titre}`).join('\n') + (liste.length > 6 ? `\n${tr('ebft.etAutres', { n: String(liste.length - 6) })}` : '') + `\n${tr('ebft.confirmerPrix')}`;
    const ok = await confirmer({ title: tr('ebft.confirmerTitre', { n: liste.length }), desc, ok: tr('ebft.confirmerOk'), cancel: tr('ebft.annuler') });
    if (!ok) return '';
    let n = 0; for (const l of liste) if (await envoyerUne(l)) n++;   // une à la fois (une requête à la fois chez eBay)
    return tr('ebft.envoyes', { n, total: liste.length });
  };
  const pied = <Bouton variante="plein" indisponible={!genres || !cochees.length} raison={!genres ? tr('ebft.enCours') : !cochees.length ? tr('ebft.rienCoche') : ''}
    attrs={{ 'data-ebft-envoyer-tout': cochees.length }} onClick={() => envoyerChoix(cochees)}>{tr('ebft.envoyerN', { n: cochees.length })}</Bouton>;
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('ebft.titre')} detente="pleine" pied={pied} attrs={{ 'data-ebft-feuille': lignes.length }}>
      <Groupe titre={tr('ebft.groupe')} pied={[pareil ? tr('ebft.dejaBons', { n: pareil }) : '', sansFiche ? tr('ebft.sansFiche', { n: sansFiche }) : ''].filter(Boolean).join(' · ')}>
        {!proposees.length && <Rangee titre={!genres ? tr('ebft.enCours') : tr('ebft.rien')} attrs={{ 'data-ebft-vide': genres ? '1' : 'encours' }}/>}
        {lignes.filter((l) => l.etat === 'propose').map((l) => {
          const k = cleLigne(l), is = issues.get(k) || null, conv = l.prop.conversion;
          const note = [`${l.prop.longueur}/${TITRE_EBAY_MAX}`, vendCourant() !== 'sneakers' ? '' : conv && conv.etat === 'ok' ? nomTable(conv.table) : l.genreEnCours ? '…' : tr(`ebft.conv.sans.${conv ? conv.raison : 'taille'}`),
            is && is.etat === 'ok' ? tr('ebft.fait') : is && is.etat === 'ko' ? is.msg : ''].filter(Boolean).join(' · ');
          return <Rangee key={k} titre={l.prop.titre} lignes={2} sousTitre={tr('ebft.avant', { titre: l.prop.avant || '—' })} sousLignes={2} note={note}
            attrs={{ 'data-ebft-ligne': l.it.itemId, 'data-ebft-num': l.num, 'data-ebft-longueur': l.prop.longueur, 'data-ebft-table': conv && conv.etat === 'ok' ? conv.table : '', 'data-ebft-issue': is ? is.etat : '' }}
            selection={is && (is.etat === 'ok' || is.etat === 'envoi') ? null : { cochee: choix.has(k), libelle: tr('ebft.cocher', { num: l.num }), onChange: (v) => { touche.current = true; setChoix((s) => { const n = new Set(s); if (v) n.add(k); else n.delete(k); return n; }); } }}
            pied={is && is.etat === 'ok' ? null : <Bouton variante="teinte" taille="compact" indisponible={!genres || (is && is.etat === 'envoi')} raison={!genres ? tr('ebft.enCours') : ''}
              attrs={{ 'data-ebft-envoyer': l.it.itemId }} onClick={() => envoyerChoix([l])}>{tr('ebft.envoyerUne')}</Bouton>}/>;
        })}
      </Groupe>
    </Feuille>
  );
}
