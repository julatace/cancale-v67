// ── src/natif/ecrans/LotAchete.jsx — « Suivi du lot » (17 déc. 2026, lot lots-achetes ; maquette des cases) ──────────
// Julien : « Suivi des lots achetés ». Un lot de 4 = 4 cases. En tête le récupéré en euros ronds (« 160 € »), « sur 300 € »,
// la barre, « Encore 140 € pour rembourser le lot » (ou « Remboursé ✓ » + « Bénéfice +60 € » quand tout est connu). Puis la
// grille des cases : un article relié (photo, N°, état), une vente de plusieurs articles (UNE tuile large, comptée une fois),
// une case vide en pointillé (« Case 4 · à relier »). Le prix du lot n'est JAMAIS réparti par article (src/lotsAchetes.js).
// Une VUE chargée à la demande (`aLaDemande`, src/ecrans/Comptabilite.jsx) : elle ne lit rien, n'écrit rien.
//
// Props :
//   ouverte, onFermer, Icon, Photo(src)
//   nom          « Lot de 4 · Nike »
//   lot          { tx, titre, photo, date, compte }
//   suivi        `suiviLot(...)` : { etat: 'encours' | 'passu' | 'lu', tuiles, nCases, remplies, … }
//   prixSource   'recu' | 'commande' | null
//   fichesLibres [{ cle, numero, titre, photo, taille, at }] — ses articles numérotés sans achat ; candidats : `candidatsMemeAchat`
//   onRelier(f, caseK) · onCases(n) · onDetails() · onFiche(numero)
import React from 'react';
import { tr, monnaie } from '../../i18n/index.js';
import { Feuille, Groupe, Rangee, Vignette, Plaque, Bouton, BoutonIcone, Pourquoi, Progression, Pastille } from '../index.js';
import '../lot-achat.css';
import { pctRecupere, filtrerLibres } from '../../lotsAchetes.js';

const eur = (c) => (Number.isSafeInteger(c) ? monnaie(c / 100) : '—');
const rond = (c, sens = 'bas') => (Number.isSafeInteger(c) ? monnaie(sens === 'haut' ? Math.ceil(c / 100) : Math.floor(c / 100), 'EUR', { maximumFractionDigits: 0, minimumFractionDigits: 0 }) : '—');
const signe = (c) => (Number.isSafeInteger(c) ? (c > 0 ? '+' : c < 0 ? '−' : '') + rond(Math.abs(c), 'bas') : '—');
const LIMITE_LISTE = 60;
// La taille à côté du N° seulement si le titre ne la dit pas déjà (« … taille 36 » puis « 36 » : une fois suffit).
const tailleEnPlus = (f) => { const t = String((f && f.taille) || '').trim(); if (!t) return ''; const titre = String((f && f.titre) || '').toLowerCase(); return new RegExp('(^|[^0-9a-z])' + t.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^0-9a-z]|$)').test(titre) ? '' : t; };

function etatArticle(l) {
  if (l.etat === 'vendu') return l.argent === 'recu' ? tr('lotsuivi.etat.recu', { montant: eur(l.recuC) }) : l.argent === 'attente' ? tr('lotsuivi.etat.attente') : tr('lotsuivi.etat.sansMontant');
  if (l.etat === 'enLigne') return l.afficheC != null ? tr('lotsuivi.etat.enLigne', { prix: eur(l.afficheC) }) : tr('lotsuivi.etat.enLigneSeul');
  if (l.etat === 'pasEnLigne') return tr('lotsuivi.etat.pasEnLigne');
  return tr('lotsuivi.etat.pasSu');
}
const argentTexte = (argent, recuC) => (argent === 'recu' ? tr('lotsuivi.etat.recuSeul', { montant: eur(recuC) }) : argent === 'attente' ? tr('lotsuivi.etat.attente') : tr('lotsuivi.etat.sansMontant'));
const listeCases = (cases) => { const c = cases.map(String); return c.length < 2 ? c.join('') : c.slice(0, -1).join(', ') + tr('lotsuivi.et') + c[c.length - 1]; };

function Image({ src, Photo }) {
  return <span className="n-lot-tuile-photo" aria-hidden="true">{src && Photo ? Photo(src) : <Vignette src={src || ''} alt="" taille={56}/>}</span>;
}

function Tuile({ t, Photo, Icon, onFiche, onVide }) {
  if (t.type === 'vide') {
    const k = t.cases[0];
    return <button type="button" className="n-lot-tuile n-lot-tuile-vide" onClick={() => onVide(k)} data-lot-tuile="vide" data-lot-case={String(k)} aria-label={tr('lotsuivi.caseVide', { k })}>
      <span className="n-lot-plus" aria-hidden="true">{Icon ? <Icon name="plus" size={26}/> : '+'}</span>
      <span className="n-lot-tuile-texte">{tr('lotsuivi.caseVide', { k })}</span>
    </button>;
  }
  if (t.type === 'ensemble') {
    const nums = t.lignes.map((l) => l.numero).filter(Boolean);
    return <div className="n-lot-tuile n-lot-tuile-large" role="group" data-lot-tuile="ensemble" data-lot-case={t.cases.join('+')} data-lot-vente={t.venteId} data-lot-tuile-argent={t.argent} data-lot-tuile-recu={t.recuC != null ? String(t.recuC) : ''}
      aria-label={tr('lotsuivi.ensemble', { cases: listeCases(t.cases) })}>
      <span className="n-lot-photos">{t.lignes.slice(0, 3).map((l) => <Image key={l.cle} src={l.photo} Photo={Photo}/>)}</span>
      <span className="n-lot-tuile-corps">
        <span className="n-lot-tuile-titre">{tr('lotsuivi.ensemble', { cases: listeCases(t.cases) })}</span>
        <span className="n-lot-tuile-etat">{argentTexte(t.argent, t.recuC)}</span>
        {nums.length ? <span className="n-lot-plaques">{nums.map((n) => <Plaque key={n} numero={n}/>)}</span> : null}
      </span>
    </div>;
  }
  if (t.type === 'vente') {
    const k = t.cases[0];
    return <div className="n-lot-tuile" role="group" data-lot-tuile="vente" data-lot-case={String(k)} data-lot-vente={t.venteId} data-lot-tuile-argent={t.argent}>
      <span className="n-lot-tuile-corps"><span className="n-lot-tuile-titre">{tr('lotsuivi.caseVente', { k })}</span><span className="n-lot-tuile-etat">{argentTexte(t.argent, t.recuC)}</span></span>
    </div>;
  }
  const l = t.ligne, k = t.cases[0];
  const corps = <>
    <Image src={l.photo} Photo={Photo}/>
    {/* (30 déc., « je veux le détail de mes articles ») le titre et la taille de CET article du lot (lus sur sa fiche, jamais devinés) */}
    {l.titre ? <span className="n-lot-tuile-art" data-lot-article-titre="">{l.titre}{tailleEnPlus(l) ? ' · ' + tailleEnPlus(l) : ''}</span> : null}
    <span className="n-lot-tuile-bas">
      {l.numero ? <Plaque numero={l.numero}/> : null}
      <span className="n-lot-tuile-etat">{etatArticle(l)}</span>
    </span>
  </>;
  const attrs = { 'data-lot-tuile': 'article', 'data-lot-case': String(k), 'data-lot-article': l.cle, 'data-lot-article-etat': l.etat || 'passu', 'data-lot-article-argent': l.argent || '' };
  return l.numero && onFiche
    ? <button type="button" className="n-lot-tuile" onClick={() => onFiche(l.numero)} aria-label={[tr('lotsuivi.fiche.case', { k }), l.titre, 'N°' + l.numero, etatArticle(l)].filter(Boolean).join(' · ')} {...attrs}>{corps}</button>
    : <div className="n-lot-tuile" role="group" aria-label={[tr('lotsuivi.fiche.case', { k }), l.titre, etatArticle(l)].filter(Boolean).join(' · ')} {...attrs}>{corps}</div>;
}

// « Relier la case N » : chercher (N°, modèle, taille), « Du même achat » (Sûr) d'abord, puis ses articles sans lot.
function Relier({ k, ouverte, onFermer, fichesLibres, candidats, onRelier, Photo }) {
  const [q, setQ] = React.useState('');
  const [choix, setChoix] = React.useState('');
  const surs = (candidats || []).filter((c) => c && c.sur);
  const clesSurs = new Set(surs.map((c) => c.cle));
  const liste = filtrerLibres((fichesLibres || []).filter((f) => !clesSurs.has(f.cle)), q);
  const choisi = [...surs, ...(fichesLibres || [])].find((f) => f.cle === choix) || null;
  const ligne = (f, sur) => <Rangee key={f.cle} vignette={f.photo && Photo ? <span className="n-lot-vignette">{Photo(f.photo)}</span> : <Vignette src={f.photo || ''} alt="" taille={44}/>}
    titre={f.titre || '—'} sousTitre={tailleEnPlus(f)} plaque={f.numero ? <Plaque numero={f.numero}/> : null}
    pastille={sur ? <Pastille ton="neutre">{tr('lotsuivi.sur.badge')}</Pastille> : null} fin={choix === f.cle ? 'coche' : null} selectionnee={choix === f.cle}
    onClick={() => setChoix(choix === f.cle ? '' : f.cle)} attrs={{ 'data-lot-libre': f.cle, 'data-lot-libre-sur': sur ? '1' : undefined, 'aria-pressed': choix === f.cle ? 'true' : 'false' }}/>;
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('lotsuivi.relierTitre', { k })} detente="pleine" attrs={{ 'data-lot-relier': String(k) }}
      pied={<Bouton variante="plein" large indisponible={!choisi} onClick={() => { if (choisi) { onRelier(choisi, k); onFermer(); } }} attrs={{ 'data-lot-relier-ok': choisi ? choisi.cle : '' }}>
        {choisi ? tr('lotsuivi.relierNum', { num: choisi.numero }) : tr('lotsuivi.choisis')}</Bouton>}>
      <div className="n-lot-chercher"><input type="search" className="n-lot-chercher-champ" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('lotsuivi.chercher')} aria-label={tr('lotsuivi.chercher')} autoComplete="off" data-lot-chercher=""/></div>
      {surs.length ? <Groupe titre={tr('lotsuivi.memeAchat')} attrs={{ 'data-lot-meme-achat': String(surs.length) }}>{surs.map((f) => ligne(f, true))}</Groupe> : null}
      <Groupe titre={tr('lotsuivi.sansLot')} attrs={{ 'data-lot-sans-lot': String(liste.length) }}
        pied={liste.length > LIMITE_LISTE ? tr('lotsuivi.affiner', { n: liste.length - LIMITE_LISTE }) : ''}>
        {liste.length ? liste.slice(0, LIMITE_LISTE).map((f) => ligne(f, false)) : <Rangee titre={(fichesLibres || []).length ? tr('lotsuivi.rienTrouve') : tr('lotsuivi.aucunLibre')} attrs={{ 'data-lot-libre-vide': '' }}/>}
      </Groupe>
    </Feuille>
  );
}

// « Modifier » le nombre de cases : − N +, jamais moins que les articles reliés.
function Cases({ ouverte, onFermer, depart, min, onCases, Icon }) {
  const [n, setN] = React.useState(depart);
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('lotsuivi.casesTitre')} attrs={{ 'data-lot-cases-modifier': String(n) }}
      pied={<Bouton variante="plein" large onClick={() => { onCases(n); onFermer(); }} attrs={{ 'data-lot-cases-ok': String(n) }}>{tr('lotsuivi.enregistrer')}</Bouton>}>
      <Groupe>
        <Rangee titre={tr('lotsuivi.lesCases', { n })} sousTitre={tr('lotsuivi.casesAide')} valeur={String(n)} valeurForte attrs={{ 'data-lot-cases-n': String(n) }}
          pied={<span className="n-lot-pas">
            <BoutonIcone libelle={tr('lotsuivi.moins')} icone={Icon ? <Icon name="minus" size={20}/> : '−'} indisponible={n <= min} raison={tr('lotsuivi.minCases')} onClick={() => setN(Math.max(min, n - 1))} attrs={{ 'data-lot-cases-moins': '' }}/>
            <BoutonIcone libelle={tr('lotsuivi.plus')} icone={Icon ? <Icon name="plus" size={20}/> : '+'} indisponible={n >= 50} raison={tr('lotsuivi.maxCases')} onClick={() => setN(Math.min(50, n + 1))} attrs={{ 'data-lot-cases-plus': '' }}/>
          </span>}/>
      </Groupe>
    </Feuille>
  );
}

export default function LotAchete({ ouverte = false, onFermer, nom = '', lot = null, suivi = null, prixSource = null, fichesLibres = [], candidats = [], onRelier = null, onCases = null, onDetails = null, onFiche = null, Icon = null, Photo = null }) {
  const [relier, setRelier] = React.useState(0);     // la case à relier (0 : aucune)
  const [modifier, setModifier] = React.useState(false);
  const s = suivi || { etat: 'encours' };
  const lu = s.etat === 'lu';
  const pct = pctRecupere(s);
  const attrs = { 'data-lot-suivi': s.etat, 'data-lot-tx': lot ? lot.tx : '', 'data-lot-prix': Number.isSafeInteger(s.prixC) ? String(s.prixC) : '',
    'data-lot-recupere': lu ? String(s.recupereC) : '', 'data-lot-rembourse': lu && s.rembourse != null ? (s.rembourse ? '1' : '0') : '',
    'data-lot-vendus': lu ? String(s.vendus) : '', 'data-lot-stock': lu ? String(s.enStock) : '', 'data-lot-pas-en-ligne': lu ? String(s.pasEnLigne) : '',
    'data-lot-sans-montant': lu ? String(s.sansMontant) : '', 'data-lot-attente': lu ? String(s.attente) : '',
    'data-lot-benefice': lu && s.beneficeC != null ? String(s.beneficeC) : '', 'data-lot-n': lu ? String(s.n) : '',
    'data-lot-cases': lu ? String(s.nCases) : '', 'data-lot-remplies': lu ? String(s.remplies) : '' };
  const manques = lu ? [s.sansMontant ? tr('lotsuivi.sansMontant', { n: s.sansMontant }) : '', s.attente ? tr('lotsuivi.attente', { n: s.attente }) : ''].filter(Boolean).join(' · ') : '';

  if (relier) return <Relier k={relier} ouverte={ouverte} onFermer={() => setRelier(0)} fichesLibres={fichesLibres} candidats={candidats} Photo={Photo} onRelier={(f, k) => onRelier && onRelier(f, k)}/>;
  if (modifier && lu) return <Cases ouverte={ouverte} onFermer={() => setModifier(false)} depart={s.nCases} min={Math.max(1, s.remplies)} onCases={(n) => onCases && onCases(n)} Icon={Icon}/>;

  const beneficeDit = s.beneficeC != null ? <span className="n-lot-benefice" data-lot-benefice-dit="">{tr('lotsuivi.benefice', { montant: signe(s.beneficeC) })}</span> : null;
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={nom || tr('lotsuivi.titre')} detente="pleine" attrs={attrs}>
      <section className="n-lot-heros" data-lot-heros="" aria-live="polite">
        {lu ? <>
          <p className="n-lot-grand" data-lot-grand="">{rond(s.recupereC, 'bas')}</p>
          <p className="n-lot-sur">{Number.isSafeInteger(s.prixC) ? tr('lotsuivi.sur', { prix: rond(s.prixC, 'bas') }) : tr('lotsuivi.prixPasSu')}</p>
          <Progression pct={pct} className="n-lot-barre" attrs={{ 'data-lot-progression': pct == null ? '' : String(pct) }}/>
          {s.rembourse === true ? <p className="n-lot-etat" data-lot-rembourse-dit=""><Pastille ton="accent">{tr('lotsuivi.rembourse')}</Pastille>{beneficeDit}</p>
            : s.rembourse === false ? <p className="n-lot-etat n-lot-reste">{tr('lotsuivi.encore', { reste: rond(s.resteC, 'haut') })}</p> : null}
          {s.rembourse !== true && beneficeDit ? <p className="n-lot-etat">{beneficeDit}</p> : null}
          {manques ? <p className="n-lot-manques" data-lot-manques="">{manques}</p> : null}
        </> : <p className="n-lot-sur">{s.etat === 'passu' ? tr('lotsuivi.passu') : tr('lotsuivi.lecture')}</p>}
      </section>
      {lu ? <Groupe titre={tr('lotsuivi.lesCases', { n: s.nCases })} action={onCases ? <Bouton variante="texte" onClick={() => setModifier(true)} attrs={{ 'data-lot-modifier': '' }}>{tr('lotsuivi.modifier')}</Bouton> : null} nu attrs={{ 'data-lot-grille': String(s.tuiles.length) }}>
        <div className="n-lot-cases">
          {s.tuiles.map((t) => <Tuile key={t.type + ':' + t.cases.join('+')} t={t} Photo={Photo} Icon={Icon} onFiche={onFiche} onVide={(k) => setRelier(k)}/>)}
        </div>
      </Groupe> : null}
      {onDetails ? <Groupe><Rangee titre={tr('lotsuivi.details')} sousTitre={lot ? [lot.date, lot.compte].filter(Boolean).join(' · ') : ''} fin="chevron" onClick={onDetails} attrs={{ 'data-lot-details': '' }}/></Groupe> : null}
      <Pourquoi attrs={{ 'data-lot-pourquoi': '' }}>
        <p>{tr('lotsuivi.pourquoi')}</p>
        <p>{tr('lotsuivi.pourquoiBenefice')}</p>
        <p>{prixSource === 'recu' ? tr('lotsuivi.prixRecu') : prixSource === 'commande' ? tr('lotsuivi.prixCommande') : tr('lotsuivi.prixPasSu')}</p>
      </Pourquoi>
    </Feuille>
  );
}
