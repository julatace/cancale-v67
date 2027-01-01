// ══════════════════════════════════════════════════════════════════════════
// vrm.center/combien-je-declare — « COMBIEN JE DÉCLARE ? » (15 déc. 2026, page publique, sans compte)
// ══════════════════════════════════════════════════════════════════════════
// Une calculette pour un vendeur particulier ou micro-entrepreneur. Tout le calcul est dans
// src/declare/regleDeclare.js, qui IMPORTE les règles de l'app (profil fiscal, frais par site, DAC7, URSSAF,
// seuils) : ici, seulement la saisie et le rendu. Aucun nombre de seuil ni de taux n'est écrit dans ce fichier
// (scripts/audit-combien-declare.cjs le refuse). Rien de ce qui est saisi ne part : ni envoi, ni stockage.
// (15 déc., 2e jet — Julien : « ça ne doit pas demander le relevé », « c'est éteint, c'est moche ») :
//   · AUCUN champ « reçu d'après ton relevé » : Vinted (compte particulier) et Leboncoin ne prennent rien au vendeur ⇒ reçu =
//     montant ; eBay, Vestiaire et un compte Vinted Pro : frais non vérifiés, DITS (capsule), rien demandé ;
//   · le résultat est un GRAND CHIFFRE héros (« À déclarer à l'URSSAF »), les sites des cartes à leur marque (LogoSite),
//     les états des capsules ; une phrase visible de 8 mots au plus par bloc, le reste sous « Pourquoi ? » ;
//   · UN bouton plein : « Remplir tout seul avec VRM » (l'inscription, puis l'essai gratuit).
// Un morceau à part (chargé seulement sur cette adresse) ; ses textes aussi (`ajouterTextes`, 5 langues).
// CSP : aucun script en ligne ; le titre et la description sont posés par le script de la page.
// ══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, monnaie, nombre, date, ajouterTextes } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import ChoixLangue from '../i18n/ChoixLangue.jsx';
import { LogoSite } from '../natif/LogoSite.jsx?copie-page';
import { useEtatOffres } from '../abonnement/mentionPro.js?copie-page';   // la MÊME copie que offrePublique.js : une seule lecture du paiement
import { phraseEssaiPrix } from '../offrePublique.js?copie-page';   // (18 déc., B4) l'essai et le prix : la phrase de l'accueil et de /tarifs
import { calculDeclare, STATUTS, TAUX_PROPOSES, COMPTES_VINTED, detailTauxStandard, lireTaux, DAC7, SOURCES_FRAIS, SOURCES_OFFICIELLES, SOURCES_SEUILS, SITES } from './regleDeclare.js';
import fr from '../i18n/langues/fr/declare.js';
import en from '../i18n/langues/en/declare.js';
import es from '../i18n/langues/es/declare.js';
import it from '../i18n/langues/it/declare.js';
import de from '../i18n/langues/de/declare.js';
import './declare.css';

ajouterTextes({ fr, en, es, it, de });

const NOMS_SITES = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire Collective' };
const LEGAL = [['legal.cgv', '/legal/cgv.html'], ['legal.confidentialite', '/legal/confidentialite.html'], ['legal.mentions', '/legal/mentions-legales.html']];
const eur = (c) => (c == null ? '—' : monnaie(c / 100));
const pct = (v) => nombre(v, { maximumFractionDigits: 1 });
// Un taux à écrire dans le champ : la virgule de la langue, sans séparateur de milliers.
const tauxSaisi = (v) => nombre(v, { maximumFractionDigits: 1, useGrouping: false });
// Le grand chiffre : les euros en entier quand il n'y a pas de centimes (« 2 480 € »), sinon au centime.
const grand = (v) => monnaie(v, 'EUR', Math.round(v * 100) % 100 === 0 ? { maximumFractionDigits: 0 } : {});

function poserMeta() {
  try {
    document.title = tr('cd.titrePage');
    let m = document.querySelector('meta[name="description"]');
    if (!m) { m = document.createElement('meta'); m.setAttribute('name', 'description'); document.head.appendChild(m); }
    m.setAttribute('content', tr('cd.description'));
  } catch (_) {}
}

// « Pourquoi ? » : le détail replié (une phrase visible par bloc, le reste ici).
function Pq({ children, attrs = null }) {
  return (
    <details className="cd-pq" data-cd-pq="" {...(attrs || {})}>
      <summary>{tr('cd.pourquoi')}</summary>
      <div className="cd-pq-texte">{children}</div>
    </details>
  );
}

// Une capsule d'état : neutre (gris) par défaut ; encre = à savoir (transmis, dépassé). Jamais de vert : en VRM le vert
// est réservé à une hausse (5 déc.).
function Capsule({ ton = 'gris', children, attrs = null }) {
  return <span className="cd-capsule" data-ton={ton} {...(attrs || {})}>{children}</span>;
}

function Champ({ id, label, valeur, onChange, mode = 'decimal', erreur = false, msgErreur = '', suffixe = '' }) {
  const idErr = `${id}-err`;
  return (
    <div className="cd-champ">
      <label htmlFor={id}>{label}</label>
      <div className="cd-champ-boite">
        <input id={id} type="text" inputMode={mode} autoComplete="off" value={valeur} onChange={(e) => onChange(e.target.value)} placeholder="0"
          aria-invalid={erreur ? 'true' : undefined} aria-describedby={erreur ? idErr : undefined} data-cd-champ={id}/>
        {suffixe ? <span className="cd-champ-suffixe" aria-hidden="true">{suffixe}</span> : null}
      </div>
      {erreur ? <p id={idErr} className="cd-erreur" data-cd-erreur={id}>{msgErreur}</p> : null}
    </div>
  );
}

function Source({ s }) {
  const texte = s.releve ? tr('cd.source', { titre: s.titre, date: date(s.releve + 'T12:00:00') }) : s.titre;
  return s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{texte}</a> : <span>{texte}</span>;
}

// L'état des frais d'un site, en une capsule (la règle : `fraisDuSite`, celle de l'app).
function capsuleFrais(frais) {
  if (frais.regle === 'aucune') return { ton: 'gris', cle: 'cd.frais.aucuns', etat: 'aucuns' };
  if (frais.raison === 'statutPasSu') return { ton: 'gris', cle: 'cd.frais.selonCompte', etat: 'selonCompte' };
  if (frais.raison === 'pro') return { ton: 'gris', cle: 'cd.frais.pro', etat: 'pro' };
  return { ton: 'gris', cle: 'cd.frais.nonVerifies', etat: 'nonVerifies' };
}

function Jauge({ valeur, etat }) {
  const w = Math.max(0, Math.min(100, Number(valeur) || 0));
  return <span className="cd-jauge" data-etat={etat} aria-hidden="true"><span style={{ width: `${w}%` }}/></span>;
}

export default function CombienDeclare() {
  const langue = useLangue();
  useEtatOffres();   // la phrase de l'essai suit le paiement ouvert ou fermé
  const [statut, setStatut] = React.useState(null);
  const [sites, setSites] = React.useState({});
  const [compteVinted, setCompteVinted] = React.useState(null);
  const [taux, setTaux] = React.useState(() => tauxSaisi(TAUX_PROPOSES[0].taux));
  React.useEffect(poserMeta, [langue]);
  const r = React.useMemo(() => calculDeclare({ statut, sites, taux, compteVinted }), [statut, sites, taux, compteVinted, langue]);
  const poser = (site, champ) => (v) => setSites((s) => ({ ...s, [site]: { ...(s[site] || {}), [champ]: v } }));
  const det = detailTauxStandard();
  const regime = r.statut && r.statut !== 'inconnu' ? r.statut : null;
  const choixCompte = regime && regime !== 'particulier';

  const calcule = !!regime;
  const utilisees = r.lignes.filter((l) => l.utilise);

  // ── Le héros : LE chiffre du résultat ──
  let heros = null;
  if (!r.statut) heros = <p className="cd-attente" data-cd-etat="aChoisir">{tr('cd.res.choisis')}</p>;
  else if (r.statut === 'inconnu') heros = (
    <div data-cd-etat="inconnu">
      <p className="cd-attente">{tr('cd.inconnu.court')}</p>
      <Pq>{[1, 2, 3].map((i) => <p key={i}>{tr(`cd.inconnu.${i}`)}</p>)}
        <p className="cd-liens">{SOURCES_OFFICIELLES.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.nom}</a>)}</p></Pq>
    </div>
  );
  else if (r.erreur) heros = <p className="cd-attente" data-cd-etat="erreur">{tr('cd.res.erreur')}</p>;
  else if (!r.utilises) heros = <p className="cd-attente" data-cd-etat="vide">{tr('cd.res.vide')}</p>;
  else if (r.statut === 'particulier') heros = (
    <div className="cd-heros-corps" data-cd-urssaf="rien">
      <p className="cd-heros-lab">{tr('cd.heros.urssaf')}</p>
      <p className="cd-heros-chiffre" data-cd-heros="0">{grand(0)}</p>
      <p className="cd-heros-sous"><Capsule>{tr('cd.particulier.court')}</Capsule></p>
      <Pq><p>{tr('cd.particulier.urssaf')}</p></Pq>
    </div>
  );
  else if (r.statut === 'societe') heros = (
    <div className="cd-heros-corps" data-cd-societe="">
      <p className="cd-heros-lab">{tr('cd.heros.urssaf')}</p>
      <p className="cd-heros-chiffre" data-cd-heros="">—</p>
      <p className="cd-heros-sous"><Capsule>{tr('cd.societe.court')}</Capsule></p>
      <Pq><p>{tr('cd.societe')}</p></Pq>
    </div>
  );
  else if (r.urssaf) heros = (
    <div className="cd-heros-corps" data-cd-urssaf="micro">
      <p className="cd-heros-lab">{tr('cd.heros.ca')}</p>
      {r.urssaf.ca != null && r.urssaf.partiel ? <p className="cd-heros-aumoins">{tr('cd.auMoinsSeul')}</p> : null}
      <p className="cd-heros-chiffre" data-cd-heros={r.urssaf.ca == null ? '' : r.urssaf.ca}
        data-cd-ca={r.urssaf.ca == null ? '' : r.urssaf.ca} data-cd-partiel={r.urssaf.partiel ? '1' : '0'}>{r.urssaf.ca == null ? '—' : grand(r.urssaf.ca)}</p>
      <p className="cd-heros-sous">
        <Capsule ton="encre" attrs={{ 'data-cd-apayer': r.urssaf.aPayer == null ? '' : r.urssaf.aPayer }}>
          {r.urssaf.aPayer == null ? tr('cd.micro.cotisSansMontant') : tr(r.urssaf.partiel ? 'cd.micro.cotisAuMoins' : 'cd.micro.cotis', { montant: monnaie(r.urssaf.aPayer), taux: r.urssaf.taux == null ? '—' : pct(r.urssaf.taux) })}
        </Capsule>
        {r.urssaf.partiel ? <Capsule attrs={{ 'data-cd-manquent': r.urssaf.manquent.join(',') }}>{tr(r.urssaf.manquent.length > 1 ? 'cd.micro.manquePl' : 'cd.micro.manque', { sites: r.urssaf.manquent.map((s) => NOMS_SITES[s]).join(', ') })}</Capsule> : null}
      </p>
      <Pq><p>{tr('cd.micro.recu')}</p>{r.urssaf.partiel ? <p>{tr('cd.micro.manque.pq')}</p> : null}</Pq>
    </div>
  );

  // ── Site par site : ce qu'on touche et DAC7 ──
  const parSite = calcule && !r.erreur && utilisees.length ? (
    <section className="cd-bloc" aria-labelledby="cd-touche">
      <h3 id="cd-touche" className="cd-h3">{tr('cd.touche.titre')}</h3>
      <ul className="cd-rangees">
        {utilisees.map((l) => {
          const v = l.dac7 && l.dac7.verdict;
          return (
            <li key={l.site} className="cd-rangee" data-cd-touche={l.site} data-cd-touche-etat={l.touche.etat}
              data-cd-dac7={r.profil.dac7 ? l.site : undefined} data-cd-dac7-verdict={r.profil.dac7 ? (v || 'passu') : undefined}>
              <span className="cd-rangee-logo"><LogoSite site={l.site} taille={20}/></span>
              <span className="cd-rangee-nom"><b>{NOMS_SITES[l.site]}</b>
                {l.n != null ? <small>{tr(l.n === 1 ? 'cd.touche.vente' : 'cd.touche.ventes', { n: nombre(l.n) })}</small> : null}</span>
              <span className="cd-rangee-valeur">
                <b data-cd-centimes={l.touche.cTouche == null ? '' : l.touche.cTouche}>{eur(l.touche.cTouche)}</b>
                {l.touche.etat === 'inconnu' ? <small>{tr(l.touche.raison === 'montant' ? 'cd.touche.montant' : l.touche.raison === 'statutPasSu' ? 'cd.touche.statutPasSu' : 'cd.touche.nonVerifie')}</small> : null}
                {r.profil.dac7 ? (v === 'atteint' ? <Capsule ton="encre">{tr('cd.dac7.atteint')}</Capsule>
                  : v === 'sous' ? <Capsule>{tr('cd.dac7.sous')}</Capsule>
                  : <Capsule>{tr('cd.dac7.pasSu')}</Capsule>) : null}
              </span>
            </li>
          );
        })}
      </ul>
      {r.profil.dac7 ? <Pq attrs={{ 'data-cd-dac7-regle': '' }}><p>{tr('cd.dac7.regle', { n: DAC7.ventes, montant: monnaie(DAC7.centimes / 100, 'EUR', { maximumFractionDigits: 0 }) })}</p></Pq> : null}
    </section>
  ) : null;

  // ── Les seuils de l'année (micro-entreprise) ──
  const seuils = r.profil.cotisations && r.urssaf && r.urssaf.ca != null && !r.erreur ? (
    r.seuils ? (
      <section className="cd-bloc" aria-labelledby="cd-seuils">
        <h3 id="cd-seuils" className="cd-h3">{tr('cd.seuils.titre', { annee: String(r.seuils.annee) })}</h3>
        <ul className="cd-rangees">
          <li className="cd-rangee cd-rangee-seuil" data-cd-seuil="plafond" data-cd-seuil-etat={r.seuils.plafond.etat}>
            <span className="cd-rangee-nom"><b>{tr('cd.seuils.plafond')}</b><small>{monnaie(r.seuils.plafond.seuil, 'EUR', { maximumFractionDigits: 0 })}</small></span>
            <span className="cd-rangee-valeur"><b>{r.seuils.partiel ? tr('cd.seuils.auMoins', { pct: pct(r.seuils.plafond.pct) }) : tr('cd.seuils.pct', { pct: pct(r.seuils.plafond.pct) })}</b>
              {r.seuils.plafond.etat === 'depasse' ? <Capsule ton="encre">{tr('cd.seuils.plafondDepasse')}</Capsule> : null}</span>
            <Jauge valeur={r.seuils.plafond.pct} etat={r.seuils.plafond.etat}/>
          </li>
          <li className="cd-rangee cd-rangee-seuil" data-cd-seuil="tva" data-cd-seuil-etat={r.seuils.tva.etat}>
            <span className="cd-rangee-nom"><b>{tr('cd.seuils.tva')}</b><small>{tr('cd.seuils.tvaSeuils', { seuil: monnaie(r.seuils.tva.seuil, 'EUR', { maximumFractionDigits: 0 }), majore: monnaie(r.seuils.tva.majore, 'EUR', { maximumFractionDigits: 0 }) })}</small></span>
            <span className="cd-rangee-valeur"><b>{r.seuils.partiel ? tr('cd.seuils.auMoins', { pct: pct(r.seuils.tva.pct) }) : tr('cd.seuils.pct', { pct: pct(r.seuils.tva.pct) })}</b>
              {r.seuils.tva.etat === 'base_depasse' ? <Capsule ton="encre">{tr('cd.seuils.tvaBase')}</Capsule> : r.seuils.tva.etat === 'majore_depasse' ? <Capsule ton="encre">{tr('cd.seuils.tvaMajore')}</Capsule> : null}</span>
            <Jauge valeur={r.seuils.tva.pct} etat={r.seuils.tva.etat}/>
          </li>
        </ul>
        <Pq><p className="cd-liens">{SOURCES_SEUILS.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{tr(s.cle)}</a>)}</p></Pq>
      </section>
    ) : <p className="cd-attente cd-attente-petit" data-cd-seuils="pasVerifies">{tr('cd.seuils.pasVerifies', { annee: String(r.annee) })}</p>
  ) : null;

  return (
    <div className="cd" data-combien-declare="" data-cd-statut={r.statut || ''}>
      <header className="cd-nav">
        <a className="cd-marque" href="/"><img src="/vrm-logo-v7-96.png" srcSet="/vrm-logo-v7-96.png 1x, /vrm-logo-v7-192.png 2x" alt="" width="28" height="28"/><b>VRM</b></a>
      </header>
      <main className="cd-in">
        <section className="cd-hero">
          <p className="cd-surtitre">{tr('cd.surtitre')}</p>
          <h1 className="cd-h1">{tr('cd.titre')}</h1>
          <p className="cd-chapo">{tr('cd.chapo')}</p>
          <Pq><p>{tr('cd.chapo.pq')}</p></Pq>
        </section>

        <div className="cd-grille">
          <form className="cd-form" onSubmit={(e) => e.preventDefault()} noValidate>
            <fieldset className="cd-carte">
              <legend className="cd-h2"><span className="cd-etape" aria-hidden="true">1</span>{tr('cd.statut.titre')}</legend>
              <div className="cd-statuts">
                {STATUTS.map((s) => (
                  <label key={s} className="cd-statut" data-cd-statut-choix={s}>
                    <input type="radio" name="cd-statut" value={s} checked={statut === s} onChange={() => setStatut(s)}/>
                    <span><b>{tr(`cd.statut.${s}`)}</b><small>{tr(`cd.statut.${s}.sous`)}</small></span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="cd-carte">
              <legend className="cd-h2"><span className="cd-etape" aria-hidden="true">2</span>{tr('cd.ventes.titre', { annee: String(r.annee) })}</legend>
              <div className="cd-sites">
                {r.lignes.map((l) => {
                  const v = sites[l.site] || {};
                  const cap = capsuleFrais(l.frais);
                  return (
                    <div key={l.site} className="cd-site" data-cd-site={l.site} data-cd-frais={cap.etat}>
                      <div className="cd-site-tete">
                        <span className="cd-site-logo"><LogoSite site={l.site} taille={20}/></span>
                        <h3>{NOMS_SITES[l.site]}</h3>
                        <Capsule ton={cap.ton} attrs={{ 'data-cd-capsule-frais': cap.etat }}>{tr(cap.cle)}</Capsule>
                      </div>
                      {l.site === 'vinted' && choixCompte ? (
                        <div className="cd-segment" role="radiogroup" aria-label={tr('cd.vinted.compte')} data-cd-compte-vinted={compteVinted || ''}>
                          <span className="cd-segment-lab">{tr('cd.vinted.compte')}</span>
                          <div className="cd-segment-piste">
                            {COMPTES_VINTED.map((c) => (
                              <button key={c} type="button" role="radio" aria-checked={compteVinted === c ? 'true' : 'false'} className="cd-segment-choix"
                                onClick={() => setCompteVinted(compteVinted === c ? null : c)} data-cd-compte-choix={c}>{tr(`cd.vinted.${c}`)}</button>
                            ))}
                          </div>
                        </div>
                      ) : null}
                      <div className="cd-site-champs">
                        <Champ id={`cd-${l.site}-n`} label={tr('cd.ventes.n')} mode="numeric" valeur={v.n || ''} onChange={poser(l.site, 'n')} erreur={l.erreurs.n} msgErreur={tr('cd.erreur.nombre')}/>
                        <Champ id={`cd-${l.site}-montant`} label={tr('cd.ventes.montant')} valeur={v.montant || ''} onChange={poser(l.site, 'montant')} erreur={l.erreurs.montant} msgErreur={tr('cd.erreur.montant')} suffixe="€"/>
                      </div>
                    </div>
                  );
                })}
              </div>
              <Pq attrs={{ 'data-cd-frais-pq': '' }}>
                <p>{tr('cd.frais.pq')}</p>
                <p className="cd-liens">{SITES.flatMap((s) => (SOURCES_FRAIS[s] || []).filter((x) => x.url).map((x) => <Source key={x.url} s={x}/>))}</p>
              </Pq>
            </fieldset>

            {r.profil.cotisations ? (
              <fieldset className="cd-carte" data-cd-taux="">
                <legend className="cd-h2"><span className="cd-etape" aria-hidden="true">3</span>{tr('cd.taux.titre')}</legend>
                <div className="cd-taux">
                  <div className="cd-pilules" role="group" aria-label={tr('cd.taux.proposes')}>
                    {TAUX_PROPOSES.map((t) => (
                      <button key={t.id} type="button" className="cd-pilule" aria-pressed={lireTaux(taux).v === t.taux ? 'true' : 'false'}
                        onClick={() => setTaux(tauxSaisi(t.taux))} data-cd-taux-propose={t.id}><span>{tr(`cd.taux.${t.id}`)}</span><b>{pct(t.taux)} %</b></button>
                    ))}
                  </div>
                  <Champ id="cd-taux" label={tr('cd.taux.label')} valeur={taux} onChange={setTaux} erreur={r.urssaf ? r.urssaf.tauxErreur : false} msgErreur={tr('cd.taux.erreur')} suffixe="%"/>
                </div>
                <Pq><p>{tr('cd.taux.pq', { taux: pct(TAUX_PROPOSES[0].taux), cot: pct(det[0].taux), form: pct(det[1].taux) })}</p></Pq>
              </fieldset>
            ) : null}
          </form>

          <aside className="cd-colonne">
            <section className="cd-resultat" aria-labelledby="cd-res" aria-live="polite" data-cd-calcule={calcule ? '1' : '0'}>
              <h2 id="cd-res" className="cd-visuel-cache">{tr('cd.res.titre')}</h2>
              <div className="cd-heros">{heros}</div>
              {parSite}
              {seuils}
            </section>

            <section className="cd-cta" aria-labelledby="cd-cta-titre">
              <h2 id="cd-cta-titre" className="cd-cta-titre">{tr('cd.cta.titre')}</h2>
              {/* (18 déc., revue des experts, B4 — remplace le « Gratuit pour l'instant » du 16 déc.) Les pages publiques disent UNE
                  chose : l'essai, « sans carte » tant que l'inscription ne passe par aucun paiement, puis le prix Solo (src/offrePublique.js). */}
              <p className="cd-cta-sous" data-offre-essai="">{phraseEssaiPrix(tr, (p) => monnaie(Number(String(p).replace(',', '.'))))}</p>
              <a className="cd-plein" href="/?inscription" data-cta="inscription-declare">{tr('cd.essayer')}</a>
            </section>
          </aside>
        </div>

        <section className="cd-fin">
          <p className="cd-mention" data-cd-mention="">{tr('cd.mention')}</p>
          <p className="cd-prive">{tr('cd.prive')}</p>
          <Pq attrs={{ 'data-cd-officielles': '' }}><p>{tr('cd.mention.pq')}</p>
            <p className="cd-liens">{SOURCES_OFFICIELLES.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.nom}</a>)}</p></Pq>
        </section>
      </main>
      <footer className="cd-pied">
        <nav aria-label={tr('cd.pied')}>
          <a href="/">{tr('cd.accueil')}</a>
          <a href="/tarifs">{tr('cd.tarifs')}</a>
          {LEGAL.map(([l, h]) => <a key={h} href={h}>{tr(l)}</a>)}
        </nav>
        <ChoixLangue className="cd-langue"/>
      </footer>
    </div>
  );
}
