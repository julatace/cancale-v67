// ── « PUBLIER AUSSI SUR… » DEPUIS « EN ATTENTE » (28 nov. ; 30 nov., ext. 5.472.0 `aussifile`) — la règle : src/enAttente/fileAussi.js ──
// Un article « En attente » (son N° réservé à sa création, src/enAttente/) vers Leboncoin et Vestiaire : la feuille avant / après (la règle de « Publier aussi »,
// src/publier/aussi.js), SES réponses aux champs « à choisir », puis « Mettre en file » : une tâche PAR SITE, que
// l'extension lance seule quand un onglet de ce site est ouvert et connecté — sans limite de temps, jamais deux fois.
import React from 'react';
import { phraseRefusFile } from '../filigranePhrase.js';   // (1er janv. 2027) un envoi arrêté par le filigrane se dit
import { Feuille, Groupe, Rangee, Bouton, Actions, Pastille } from '../natif/index.js';
import { tr } from '../i18n/index.js';
import { feuilleAussi, NOM_SITE_AUSSI, friseAussi } from '../publier/aussi.js';
import { FA_SITES_AUSSI, faCle, faEntree } from './fileAussi.js';
import { estPropose, parmiProposes } from '../plateformesOuvertesApp.js';
import '../depot/preparer.css';
import { MarqueSite } from '../plateformes/MarqueSite.jsx';
import { ProposerOffre, RangeeVerrou } from '../abonnement/ProposerOffre.jsx';   // (21 déc. nuit) LA proposition d'offre
import { siteFermeIci } from '../abonnement/plateformeOffre.js';
// Un refus DIT quoi faire (§2.7) : les codes connus ont leur phrase ; un autre code garde la phrase générale.
const REFUS_DITS = ['sans-photo', 'sans-titre', 'prix-pas-lu', 'sans-numero', 'sous-plancher', 'marque-hors-liste'];
const texteRefus = (code) => (REFUS_DITS.includes(String(code)) ? tr('fa.refus.' + code) : tr('fa.refus', { code: String(code || '') }));   // les styles du dépôt (aucun nouveau fichier CSS)

const OUVRIR = { leboncoin: 'https://www.leboncoin.fr/', vestiaire: 'https://fr.vestiairecollective.com/' };
const cleRep = (q) => (q.site ? q.site + '|' + q.champ : q.champ);
// La phrase d'une tâche (une par site).
export function texteTache(j) {
  if (!j) return '';
  const site = NOM_SITE_AUSSI[j.site] || j.site;
  if (j.etat === 'attente') return tr('fa.attente', { site });
  if (j.etat === 'en-cours') return tr('fa.enCours', { site });
  if (j.etat === 'fait') return tr('fa.fait', { site });
  if (j.etat === 'a-choisir') return tr('fa.aChoisir', { site });
  if (j.etat === 'pas-su') return tr('fa.pasSu', { site });
  if (j.etat === 'annule') return tr('fa.annule', { site });
  return tr('fa.arrete', { site });
}

// La valeur courte de la rangée d'un site (« En file », « Publiée »…).
export function texteCourtTache(j) {
  if (!j) return '';
  const k = { attente: 'attente', 'en-cours': 'enCours', fait: 'fait', 'a-choisir': 'aChoisir', 'pas-su': 'pasSu', annule: 'annule' }[j.etat] || 'arrete';
  return tr('fa.c.' + k);
}

// (19 déc., ext. 5.722.0 `gesteappris`) LA PROGRESSION PAS À PAS d'une tâche : l'extension date chaque étape sur sa PREUVE
// (`etapes` de la tâche partagée) ; « Annonce vue en ligne » n'est cochée que quand le site a rendu l'identifiant. Une tâche
// arrêtée garde l'étape où elle s'est arrêtée (« arrêtée »), avec SA raison dessous.
export function etapesTache(j) {
  if (!j || typeof j !== 'object') return null;
  const e = j.etapes && typeof j.etapes === 'object' && !Array.isArray(j.etapes) ? j.etapes : {};
  if (j.etat !== 'en-cours' && !Object.keys(e).length) return null;
  const fin = j.etat === 'arrete' || j.etat === 'pas-su' || j.etat === 'annule';
  return friseAussi(e).map((x) => ({ ...x, etat: x.etat === 'en-cours' && fin ? 'arret' : j.etat === 'fait' && x.k === 'retenue' ? 'fait' : x.etat }));
}
// L'arrêt dit sans jargon (le code de la tâche, jamais la phrase technique de l'extension) et SON geste : une page que VRM ne
// sait pas lire ⇒ la publier UNE fois à la main avec VRM Apprentie allumée (VRM apprendra) ; une vérification ⇒ la faire.
const ARRET_PAGE = ['bouton-absent', 'champ-absent', 'champ-ambigu', 'pas-avance', 'champ-obligatoire', 'option-absente'];
const ARRET_DITS = ARRET_PAGE.concat(['verification', 'option-payante', 'relecture', 'photos', 'autre-compte']);
const GESTE_CLE = { apprendre: 'fa.geste.apprendre', verifier: 'fa.geste.verifier', regarder: 'fa.geste.regarder', relancer: 'fa.geste.relancer' };
export function arretDit(j, site = 'leboncoin') {
  const c = String((j && j.code) || '');
  const quoi = j && j.etat === 'pas-su' ? 'pasSu' : ARRET_DITS.includes(c) ? c : 'autre';
  const geste = ARRET_PAGE.includes(c) ? 'apprendre' : c === 'verification' ? 'verifier' : j && j.etat === 'pas-su' ? 'regarder' : 'relancer';
  const base = site === 'vestiaire' ? 'https://fr.vestiairecollective.com/' : 'https://www.leboncoin.fr/';
  const lien = geste === 'apprendre' ? '/VRM-Apprentie.zip' : base + (site === 'vestiaire' ? '' : geste === 'regarder' ? 'mes-annonces' : 'deposer-une-annonce');
  return { quoi, geste, lien };
}
function ProgressionTache({ site, j }) {
  const l = etapesTache(j);
  if (!l) return null;
  const nom = NOM_SITE_AUSSI[site] || site;
  return (
    <Groupe titre={tr('fa.progression', { site: nom })} attrs={{ 'data-fa-progression': site, 'data-fa-progression-etat': j.etat }}>
      {l.map((x) => <Rangee key={x.k} titre={tr('fa.etape.' + x.k)}
        pastille={x.etat === 'fait' ? <Pastille ton="accent">{tr('fa.etape.fait')}</Pastille> : x.etat === 'en-cours' ? <Pastille>{tr('fa.etape.enCours')}</Pastille> : x.etat === 'arret' ? <Pastille>{tr('fa.c.arrete')}</Pastille> : null}
        attrs={{ 'data-fa-etape': x.k, 'data-fa-etape-etat': x.etat, 'aria-current': x.etat === 'en-cours' ? 'step' : undefined }}/>)}
      {j.etat === 'arrete' || j.etat === 'pas-su' ? (() => { const a = arretDit(j, site);
        return <>
          <Rangee titre={tr('fa.arret.' + a.quoi, { site: nom })} lignes={2} sousTitre={tr(j.etat === 'pas-su' ? 'fa.arret.peutEtre' : 'fa.arret.rien')} sousLignes={2} attrs={{ 'data-fa-progression-raison': a.quoi }}/>
          <Rangee titre={tr(GESTE_CLE[a.geste] || 'fa.geste.relancer', { site: nom })} lignes={2} fin="chevron" onClick={() => { try { window.open(a.lien, '_blank', 'noopener'); } catch (_) {} }} attrs={{ 'data-fa-progression-geste': a.geste, 'data-fa-lien': a.lien }}/>
        </>; })() : null}
    </Groupe>
  );
}

export default function PublierAussi({ seul = null, brouillon, photosN = 0, taches: taches0 = {}, cleNum, onMettre, onFermer }) {
  const b = brouillon || {};
  const taches = taches0 && typeof taches0 === 'object' ? taches0 : {};
  // (27 déc., Julien) Les sites PROPOSÉS, plus celui où une publication est DÉJÀ lancée : son suivi reste, sans « Publier ».
  const FA_SITES = parmiProposes(FA_SITES_AUSSI, (s) => !!taches[faCle(s, b.numero, cleNum)]);
  // (21 déc. nuit) Leboncoin, Vestiaire, eBay : Tout VRM seul — un site que SON offre lue exclut est une rangée au cadenas.
  const fermes = FA_SITES.filter((s) => siteFermeIci(s));
  const [sites, setSites] = React.useState(() => FA_SITES.filter((s) => (!seul || s === seul) && estPropose(s)).filter((s) => !fermes.includes(s)).filter((s) => { const j = taches[faCle(s, b.numero, cleNum)]; return !j || ['arrete', 'annule', 'a-choisir'].includes(j.etat); }));
  const [rep, setRep] = React.useState(() => { const o = {}; for (const s of FA_SITES) { const j = taches[faCle(s, b.numero, cleNum)]; if (j && j.reponses) Object.assign(o, j.reponses); } return o; });
  const [envoi, setEnvoi] = React.useState(false);
  const [dit, setDit] = React.useState('');
  // L'aperçu : la MÊME feuille que l'extension (photos comptées seulement ; la marque de Vestiaire est relue par l'extension).
  const photos = Array.from({ length: Math.max(0, Math.min(20, photosN)) }, (_, i) => 'data:image/jpeg;base64,AAAA' + 'A'.repeat(i));   // distinctes : comptées, pas fusionnées
  const entree = faEntree(b, photos);
  const f = sites.length ? feuilleAussi(entree, { sites, reponses: rep, pct: {}, deja: Object.fromEntries(sites.map((s) => [s, false])), marqueVc: entree.marque ? { etat: 'listee', valeur: entree.marque } : null }) : null;
  const libres = FA_SITES.filter((s) => (!seul || s === seul) && estPropose(s)).filter((s) => !fermes.includes(s)).filter((s) => { const j = taches[faCle(s, b.numero, cleNum)]; return !j || ['arrete', 'annule', 'a-choisir'].includes(j.etat); });
  const pret = !!(f && f.ok && f.pret && sites.length);
  const mettre = async () => {
    if (!pret || envoi) return;
    setEnvoi(true); setDit('');
    const r = await onMettre(sites.map((s) => ({ site: s, brouillon: String(b.id), numero: String(b.numero), reponses: rep, pct: 0 })));
    setEnvoi(false);
    if (r && r.ok) onFermer && onFermer(); else setDit(phraseRefusFile(r, tr('fa.pasEcrit')));
  };
  return (
    <Feuille ouverte onFermer={onFermer} titre={seul ? tr('fa.titreSeul', { n: String(b.numero || ''), site: NOM_SITE_AUSSI[seul] || seul }) : tr('fa.titre', { n: String(b.numero || '') })} detente="pleine" attrs={{ 'data-fa-feuille': String(b.id || ''), 'data-fa-pret': pret ? '1' : '0' }}
      pied={!FA_SITES.some(estPropose) ? null : <Bouton variante="plein" large onClick={mettre} indisponible={!pret} raison={pret ? '' : !libres.length ? tr('fa.toutEnFile') : tr('fa.pasPret')} attrs={{ 'data-fa-mettre': sites.join(',') }}>{seul || sites.length === 1 ? tr('fa.publierSur', { site: NOM_SITE_AUSSI[seul || sites[0]] || seul || sites[0] }) : tr('fa.mettre', { n: String(sites.length) })}</Bouton>}>
      {FA_SITES.filter((s) => !seul || s === seul).every((s) => fermes.includes(s)) ? <ProposerOffre raison="sites"/> : null}
      <Groupe titre={tr('fa.sites')}>
        {FA_SITES.filter((s) => !seul || s === seul).map((s) => { if (fermes.includes(s)) return <RangeeVerrou key={s} raison="sites" titre={NOM_SITE_AUSSI[s]} attrs={{ 'data-fa-site': s, 'data-fa-ferme': '' }}/>;
          const j = taches[faCle(s, b.numero, cleNum)]; const libre = libres.includes(s);
          return <Rangee key={s} titre={NOM_SITE_AUSSI[s]} icone={<MarqueSite site={s} taille={24} forme="tuile" ton="encre" nom={NOM_SITE_AUSSI[s]} attrs={{ 'data-fa-logo': s }}/>} sousTitre={j ? texteTache(j) : ''} fin={libre && sites.includes(s) && !(j && ['arrete', 'annule', 'pas-su'].includes(j.etat)) ? 'coche' : null}
            onClick={libre ? () => setSites((l) => (l.includes(s) ? l.filter((x) => x !== s) : [...l, s])) : null} indisponible={!libre} raison={!libre && j ? texteTache(j) : ''}
            attrs={{ 'data-fa-site': s, 'aria-pressed': sites.includes(s) ? 'true' : 'false', 'data-fa-choisi': sites.includes(s) ? '1' : '0', 'data-fa-etat': j ? j.etat : '' }}/>; })}
      </Groupe>
      {FA_SITES.filter((s) => !seul || s === seul).map((s) => <ProgressionTache key={'p-' + s} site={s} j={taches[faCle(s, b.numero, cleNum)]}/>)}
      {f && f.ok ? sites.map((s) => { const S = f.sites[s]; if (!S) return null;
        return <Groupe key={s} titre={tr('fa.ceQuiPart', { site: NOM_SITE_AUSSI[s] })} attrs={{ 'data-fa-apercu': s, 'data-fa-apercu-etat': S.etat }}>
          {S.etat === 'refus' ? <Rangee titre={texteRefus((S.refus && S.refus.code) || '')} attrs={{ 'data-fa-refus': String((S.refus && S.refus.code) || '') }}/> : (S.lignes || []).map((l) => (
            <Rangee key={l.champ} titre={tr('fa.champ.' + (['titre', 'description', 'categorie', 'univers', 'type', 'marque', 'taille', 'etat', 'couleur', 'prix', 'photos'].includes(l.champ) ? l.champ : 'autre'))}
              sousTitre={l.etat === 'ok' ? String(l.site).slice(0, 80) : tr('fa.aChoisirCourt')} attrs={{ 'data-fa-ligne': l.champ, 'data-fa-ligne-etat': l.etat }}/>))}
        </Groupe>; }) : f ? <Groupe><Rangee titre={texteRefus(f.code || '')} attrs={{ 'data-fa-apercu-refus': String(f.code || '') }}/></Groupe> : null}
      {f && f.ok ? (() => { const qs = []; const vus = new Set(); for (const s of sites) for (const q of ((f.sites[s] || {}).questions || [])) { const k = cleRep(q); if (vus.has(k) || q.raison === 'marques-vc-pas-lues') continue; vus.add(k); qs.push(q); }
        return qs.length ? <Groupe titre={tr('fa.questions')} attrs={{ 'data-fa-questions': String(qs.length) }}>
          {qs.map((q) => <label key={cleRep(q)} className="prep-desc" data-fa-question={cleRep(q)}>
            <span className="n-champ-libelle">{tr('fa.champ.' + (['categorie', 'univers', 'type', 'marque', 'taille', 'etat', 'couleur', 'pointure'].includes(q.champ) ? q.champ : 'autre'))}{q.site ? ' · ' + NOM_SITE_AUSSI[q.site] : ''}</span>
            <select className="prep-texte" value={rep[cleRep(q)] || ''} onChange={(e) => setRep((o) => ({ ...o, [cleRep(q)]: e.target.value }))} aria-label={q.champ}>
              <option value="">{tr('fa.choisir')}</option>
              {(q.choix || []).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>)}
        </Groupe> : null; })() : null}
      {dit ? <p className="dap-etat" role="status">{dit}</p> : null}
      <div className="dap-actions"><Actions elements={FA_SITES.filter((s) => { const j = taches[faCle(s, b.numero, cleNum)]; return j && j.etat === 'attente'; }).map((s) => ({ cle: 'ouvrir-' + s, libelle: tr('fa.ouvrir', { site: NOM_SITE_AUSSI[s] }),
        onClick: () => { try { window.open(OUVRIR[s], '_blank', 'noopener'); } catch (_) {} }, attrs: { 'data-fa-ouvrir': s } }))}/></div>
    </Feuille>
  );
}
