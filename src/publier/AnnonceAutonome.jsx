// ════════════════════════════════════════════════════════════════════════════
//  L'ANNONCE AUTONOME — les morceaux visibles (22 déc. 2026, annonce-complete ; décisions de Julien du 22 déc.)
//  · `BoutonDictee` : décrire l'article EN PARLANT (reconnaissance du NAVIGATEUR, src/dicteeNavigateur.js ; aucun serveur, aucune
//    clé). Pas de reconnaissance ici ⇒ pas de bouton, une ligne « Pourquoi ? ».
//  · `CarteDefauts` : chaque défaut VU sur une photo (src/publier/defauts.js), la vignette avec la zone entourée, la phrase,
//    « Garder » / « Retirer » — une phrase n'entre dans l'annonce que gardée.
//  · `PrixPropose` : le prix de départ de la RÈGLE (src/publier/prixDepart.js, SES ventes comparables), marqué « proposé »,
//    « Pourquoi ? » liste les ventes ; jamais posé sur un prix qu'il a tapé.
//  · `PretAPublier` : le résumé « Prêt à publier » + « Modifier », et la SEULE question quand VRM bute.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { Bouton, Glyphe, Pourquoi } from '../natif/index.js';
import { tr } from '../i18n/index.js';
import { IaClair } from '../ia/IaClair.jsx';
import { voixDisponible, ecouter, annulerVoix } from '../dicteeNavigateur.js';

const CANAL = 'annonce';

export function BoutonDictee({ onTexte, w = (typeof window !== 'undefined' ? window : null) }) {
  const [ecoute, setEcoute] = React.useState(false);
  const [direct, setDirect] = React.useState('');
  React.useEffect(() => () => { try { annulerVoix(CANAL); } catch (_) {} }, []);
  const dispo = (() => { try { return !!w && voixDisponible(); } catch (_) { return false; } })();
  if (!dispo) return (
    <div className="na-dictee" data-na-dictee="absente">
      <Pourquoi libelle={tr('na.dictee.pourquoiAbsente')}>{tr('na.dictee.absente')}</Pourquoi>
    </div>);
  const parler = () => {
    if (ecoute) { try { annulerVoix(CANAL); } catch (_) {} setEcoute(false); return ''; }
    setEcoute(true); setDirect('');
    ecouter({ canal: CANAL, onDirect: (t) => setDirect(String(t || '')), onFinal: (t) => { setEcoute(false); setDirect(''); if (String(t || '').trim() && onTexte) onTexte(String(t).trim()); },
      onErreur: () => setEcoute(false), onFin: () => setEcoute(false) });
    return '';
  };
  return (
    <div className="na-dictee" data-na-dictee={ecoute ? 'ecoute' : 'pret'}>
      <Bouton variante="teinte" large icone={<Glyphe nom="mic" taille={18}/>} onClick={parler} attrs={{ 'data-na-dicter': '', 'aria-pressed': ecoute ? 'true' : 'false' }}>
        {ecoute ? tr('na.dictee.ecoute') : tr('na.dictee.parler')}</Bouton>
      <p className="na-note" role="status" aria-live="polite">{ecoute ? (direct || tr('na.dictee.exemple')) : tr('na.dictee.sous')}</p>
    </div>);
}

// La vignette : la photo entière, la zone entourée (coordonnées 0..1). Sans zone : la photo entière sans cercle.
function Vignette({ src, zone }) {
  return (
    <span className="na-defaut-vignette" aria-hidden="true">
      {src ? <img src={src} alt="" loading="lazy"/> : null}
      {zone ? <span className="na-defaut-zone" style={{ left: (zone.x * 100) + '%', top: (zone.y * 100) + '%', width: (zone.w * 100) + '%', height: (zone.h * 100) + '%' }}/> : null}
    </span>);
}

// `defauts` : [{ id, phrase, photo, zone, statut: 'propose'|'garde'|'retire' }] ; `photos` : [src] ; `onDecider(id, statut)`.
export function CarteDefauts({ defauts = [], photos = [], onDecider, incoherence = false }) {
  const visibles = (defauts || []).filter((d) => d && d.statut !== 'retire');
  if (!visibles.length) return null;
  return (
    <div className="na-carte na-defauts" data-na-defauts={String(visibles.length)}>
      <p className="na-prop-tete"><Glyphe nom="info" taille={14}/><span>{tr('na.defaut.titre')}</span></p>
      {visibles.map((d) => (
        <div key={d.id} className="na-defaut" data-na-defaut={d.id} data-na-defaut-statut={d.statut} data-na-defaut-photo={String(d.photo)}>
          <Vignette src={photos[d.photo] || null} zone={d.zone}/>
          <span className="na-defaut-txt"><b>{d.phrase}</b><small>{d.statut === 'garde' ? tr('na.defaut.garde') : tr('na.defaut.photo', { n: d.photo + 1 })}</small></span>
          {d.statut === 'propose' ? (
            <span className="na-defaut-actions">
              <Bouton variante="teinte" onClick={() => { onDecider && onDecider(d.id, 'garde'); return ''; }} attrs={{ 'data-na-defaut-garder': d.id }}>{tr('na.defaut.garder')}</Bouton>
              <Bouton variante="teinte" onClick={() => { onDecider && onDecider(d.id, 'retire'); return ''; }} attrs={{ 'data-na-defaut-retirer': d.id }}>{tr('na.defaut.retirer')}</Bouton>
            </span>) : (
            <Bouton variante="teinte" onClick={() => { onDecider && onDecider(d.id, 'retire'); return ''; }} attrs={{ 'data-na-defaut-retirer': d.id }}>{tr('na.defaut.retirer')}</Bouton>)}
        </div>))}
      {incoherence ? <p className="na-note" role="status" data-na-incoherence="">{tr('na.defaut.incoherent')}</p> : null}
      <Pourquoi>{tr('na.defaut.pourquoi')}</Pourquoi>
    </div>);
}

// `p` : la sortie de prixDepart ; `tape` : il a déjà écrit un prix (rien n'est posé, la proposition reste lisible) ; `onPrendre`.
export function PrixPropose({ p, tape = false, onPrendre }) {
  if (!p) return null;
  if (p.prix == null) return (
    <p className="na-prix-peu" data-na-prix-propose="peu" data-na-prix-n={String(p.n || 0)}>{tr('na.prix.peu')}</p>);
  // (22 déc. soir) Règle 2 (achat × SA marge) et règle 3 (estimation, « à vérifier » — le moteur jamais nommé).
  const pqPrix = [p.source === 'ia' ? tr('na.prix.estimePq') : '', p.plancher ? tr('na.prix.plancherSeul', { prix: p.plancher }) : ''].filter(Boolean).join(' ');   // UN « Pourquoi ? » par carte
  if (p.source === 'marge' || p.source === 'ia') return (
    <div className="na-carte na-prop" data-na-prix-propose={String(p.prix)} data-na-prix-source={p.source} data-na-prix-verifier={p.aVerifier ? '1' : '0'} data-na-prix-confiance={p.confiance || ''}>
      <p className="na-prop-tete"><Glyphe nom={p.source === 'ia' ? 'info' : 'spark'} taille={14}/><span>{p.source === 'ia' ? tr('na.prix.estime', { prix: p.prix }) : tr('na.prix.marge', { prix: p.prix, x: String(p.marge).replace('.', ',') })}</span></p>
      {/* (24 déc., ia-prix-propose) le prix choisi par l'IA : sa raison en une ligne, la fourchette, « Confiance faible » si rien ne l'étaye */}
      {p.source === 'ia' && p.raison && p.raison !== 'estimation' ? <p className="na-note" data-na-prix-raison="">{p.raison}</p> : null}
      {p.source === 'ia' && p.max > p.min ? <p className="na-note" data-na-prix-fourchette={`${p.min}-${p.max}`}>{tr('na.cp.fourchette', { min: p.min, max: p.max })}</p> : null}
      {p.source === 'ia' && p.confiance === 'faible' ? <p className="na-note" data-na-prix-faible="">{tr('na.cp.faible')}</p> : null}
      {!tape && onPrendre ? <Bouton variante="teinte" onClick={() => { onPrendre(p.prix); return ''; }} attrs={{ 'data-na-prix-prendre': String(p.prix) }}>{tr('na.prix.prendre', { prix: p.prix })}</Bouton> : null}
      {p.source === 'ia' ? <IaClair lieu="prix" sobre pqPlus={pqPrix}/> : <Pourquoi>{pqPrix}</Pourquoi>}
    </div>);
  return (
    <div className="na-carte na-prop" data-na-prix-propose={String(p.prix)} data-na-prix-source="ventes" data-na-prix-n={String(p.n)} data-na-prix-min={String(p.min)} data-na-prix-max={String(p.max)}>
      <p className="na-prop-tete"><Glyphe nom="spark" taille={14}/><span>{tr('na.prix.propose', { n: p.n })}</span></p>
      <p className="na-note">{tr('na.prix.preuve', { n: p.n, mediane: p.mediane, min: p.min, max: p.max })}</p>
      {!tape && onPrendre ? <Bouton variante="teinte" onClick={() => { onPrendre(p.prix); return ''; }} attrs={{ 'data-na-prix-prendre': String(p.prix) }}>{tr('na.prix.prendre', { prix: p.prix })}</Bouton> : null}
      <Pourquoi>
        <span className="na-prix-preuve" data-na-prix-preuve={String(p.preuve.length)}>
          {p.plancher ? <span className="na-note">{tr('na.prix.plancherSeul', { prix: p.plancher })}</span> : null}
          {p.preuve.map((v, i) => (
            <span key={`${v.numero}|${v.prix}|${v.photo}|${v.titre}`} className="na-prix-vente" data-na-prix-vente={String(v.prix)}>
              {v.photo ? <img src={v.photo} alt="" loading="lazy"/> : <span className="na-prix-vente-vide" aria-hidden="true"/>}
              <span>{v.titre || (v.numero ? 'N° ' + v.numero : '')}</span><b>{v.prix} €</b>
            </span>))}
        </span>
      </Pourquoi>
    </div>);
}

// `resume` : [{ cle, libelle, valeur }] ; `question` : celle du plan (src/publier/autonomie.js) ou null ; `prix` (texte) ;
// `onModifier()` ; `onRepondre(champ, valeur)` (catégorie) ; `onEtiquette()` (photo de l'étiquette) ; la question « défaut » se
// répond dans la `CarteDefauts` montrée juste dessous.
export function PretAPublier({ resume = [], question = null, onModifier, onRepondre, onEtiquette }) {
  return (
    <div className="na-carte na-pret" data-na-pret={question ? 'question' : 'pret'} data-na-question={question ? question.type : ''}>
      <p className="na-prop-tete"><Glyphe nom={question ? 'info' : 'check'} taille={14}/><span>{question ? tr('na.pret.question') : tr('na.pret.titre')}</span></p>
      {question && question.type === 'etiquette' ? (
        <div className="na-pret-q" data-na-q-champs={(question.champs || [question.champ]).join(',')}>
          <p className="na-note">{tr('na.pret.etiquette')}</p>
          {onEtiquette ? <Bouton variante="teinte" icone={<Glyphe nom="camera" taille={18}/>} onClick={() => { onEtiquette(); return ''; }} attrs={{ 'data-na-q-etiquette': '' }}>{tr('na.pret.etiquetteBouton')}</Bouton> : null}
        </div>) : null}
      {question && (question.type === 'choix-categorie' || question.type === 'categorie' || question.type === 'marque-dite') ? (
        <div className="na-pret-q" data-na-q-choix={String((question.propositions || []).length)}>
          <p className="na-note">{question.type === 'marque-dite' ? tr('na.pret.marqueDite') : tr('na.pret.categorie')}</p>
          {(question.propositions || []).map((x) => (
            <Bouton key={x} variante="teinte" onClick={() => { onRepondre && onRepondre(question.champ, x); return ''; }} attrs={{ 'data-na-q-valeur': x }}>{x}</Bouton>))}
        </div>) : null}
      {question && question.type === 'defaut' ? <p className="na-note" data-na-q-defaut="">{tr('na.pret.defaut')}</p> : null}
      <dl className="na-pret-liste">
        {resume.filter((r) => r && String(r.valeur || '').trim()).map((r) => (
          <div key={r.cle} className="na-pret-ligne" data-na-pret-champ={r.cle}><dt>{r.libelle}</dt><dd>{r.valeur}</dd></div>))}
      </dl>
      {onModifier ? <Bouton variante="teinte" icone={<Glyphe nom="pencil" taille={18}/>} onClick={() => { onModifier(); return ''; }} attrs={{ 'data-na-modifier': '' }}>{tr('na.pret.modifier')}</Bouton> : null}
    </div>);
}

// (22 déc., coût — Julien) LA 2e REQUÊTE de l'IA en ligne, et elle seule : montrée seulement si un champ obligatoire est resté
// vide après la requête unique ; lancée seulement par SON toucher, une fois (src/iaEnLigne.js `completer`, même génération).
// `etat` : 'pret' | 'encours' | 'rien' ; `manquants` : les clés des champs (catégorie, marque, taille, état).
export function CompleterIA({ etat = 'pret', manquants = [], onCompleter, dejaDit = false }) {
  if (!manquants.length && etat !== 'rien') return null;
  const noms = manquants.map((k) => tr('atvp.champ.' + k)).join(', ');
  return (
    <div className="na-carte na-completer" data-na-completer={etat} data-na-manquants={manquants.join(',')}>
      {dejaDit && etat !== 'rien' ? null : <p className="na-prop-tete"><Glyphe nom="info" taille={14}/><span>{etat === 'rien' ? tr('na.completer.rien') : tr('na.completer.manque', { champs: noms })}</span></p>}
      {etat !== 'rien' && onCompleter ? <Bouton variante="teinte" icone={<Glyphe nom="spark" taille={18}/>} onClick={() => { if (etat === 'pret') onCompleter(); return ''; }}
        attrs={{ 'data-na-completer-bouton': '', 'aria-busy': etat === 'encours' ? 'true' : undefined, disabled: etat === 'encours' ? true : undefined }}>
        {etat === 'encours' ? tr('na.completer.encours') : tr('na.completer.bouton')}</Bouton> : null}
      <Pourquoi>{tr('na.completer.pourquoi')}</Pourquoi>
    </div>);
}
