// ═══════════════════════════════════════════════════════════════════════════
// « VENDRE PARTOUT, 1 FICHE » — LA FEUILLE (17 déc., lot vendre-partout ; la règle : src/vendrePartout/regle.js)
// ═══════════════════════════════════════════════════════════════════════════
// Depuis la fiche d'un article : Leboncoin, Vestiaire, eBay — une rangée par site, son interrupteur, et ce qui manque NOMMÉ
// (« Il manque : Univers »). Toucher la rangée ouvre la feuille du site (sa catégorie dans l'arbre RÉEL du site, puis SES champs :
// src/publier/FicheSites.jsx `FeuilleSite`) — un toucher pour remplir. Puis UN bouton : « Publier sur N sites ».
//   · Leboncoin, Vestiaire ⇒ la file par site (l'extension publie quand un onglet du site est ouvert ; « En ligne » seulement VU) ;
//   · eBay ⇒ un brouillon `VRM-{N°}` (livraison gérée par eBay, jamais « livraison gratuite », aucune étiquette achetée).
// Un site déjà porteur de l'article (par identité) est dit « Déjà en ligne » et ne repart jamais ; « pas su » ne part pas.
import React from 'react';
import { createPortal } from 'react-dom';
import { portailNatif } from '../natif/outils.js';
import './vendre-partout.css';
import { tr } from '../i18n/index.js';
import { Feuille, Groupe, Rangee, Bouton, Plaque, Vignette } from '../natif/index.js';
import { LogoSite } from '../natif/LogoSite.jsx';
import { FeuilleSite, useChampsSite, phraseEtat } from '../publier/FicheSites.jsx';
import { useFaitsAgir, agirMaintenant } from '../agir/porte.js';
import { texteRaison } from '../agir/Agir.jsx';
import { useFileAussi } from '../enAttente/fileAussiApp.js';
import { estPropose, parmiProposes } from '../plateformesOuvertesApp.js';   // (27 déc., Julien) Leboncoin et Vestiaire ne sont plus PROPOSÉS, à lui non plus
import { SITES_VP, CLE_VP, fichePartout, poserSite, avecFiche, etatsVendre, sitesPartants, demandesVendre, ebayVendre } from './regle.js';

// Les sites OFFERTS ici (la règle : PLATEFORMES_POUR_TOUS). Un site fermé n'est montré que s'il porte DÉJÀ l'article, ou sa publication
// lancée (« Déjà en ligne », « En file ») — sans interrupteur.
const OFFERTS = parmiProposes(SITES_VP);
const NOMS = { leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };
// Le prix en euros, à la façon de la langue de l'app (« 85,00 € ») ; pas su ⇒ « — ».
const prixTexte = (v) => { const n = Number(v); if (!(n > 0)) return '—'; try { return new Intl.NumberFormat((typeof document !== 'undefined' && document.documentElement.lang) || 'fr-FR', { style: 'currency', currency: 'EUR' }).format(n); } catch (_) { return n.toFixed(2).replace('.', ',') + ' €'; } };
const MODE_PASSAGER = /^(aucune|pas-ouvert|autre-compte|ici-absente|ici-seulement|nav-[a-z-]+|captcha|pause|session|lecture|passu)$/;
// Les comptes connus d'un site (jamais deviné) : ceux que l'extension a vus dans ses onglets (Leboncoin, Vestiaire), le registre eBay.
export function comptesSite(faits, site) {
  const F = faits || {};
  if (site === 'ebay') return Object.keys(F.ebay && typeof F.ebay === 'object' ? F.ebay : {});
  const ids = new Set(Object.keys((F.noms && F.noms[site]) || {}));
  for (const p of Array.isArray(F.presences) ? F.presences : []) for (const c of (p && p.comptes) || []) if (c && c.site === site && c.id) ids.add(String(c.id).replace(/^(lbc-account|vc):/i, ''));
  return [...ids];
}

// La phrase courte d'un site (à droite de sa rangée).
export function phraseSite(e) {
  if (!e) return tr('fs.lecture');
  if (e.etat === 'deja') return tr('vp.deja');
  if (e.etat === 'en-file') return tr('vp.enFile');
  if (e.etat === 'lecture') return tr('fs.lecture');
  if (e.etat === 'pret') return tr('fs.prete');
  const m = e.manque[0] || {};
  if (m.cle === 'numero') return tr('vp.manqueNumero');
  if (m.cle === 'deja' || m.cle === 'file') return tr('vp.pasSu');
  return phraseEtat({ pret: false, manque: e.manque });
}

export default function VendrePartout({ M, source, sur = {}, ebayBrouillon = false, onFermer, onUneAUne = null }) {   // (29 déc., revue) absent = aucun brouillon ; 'lecture' / null passés par l'hôte = en lecture / pas su
  const faits = useFaitsAgir();
  const FA = useFileAussi(M);
  const cle = (M && M.cleNum) || ((v) => String(v == null ? '' : v).trim().toUpperCase());
  // La fiche « partout » de CET article : reprise si elle existe (SES choix de catégorie gardés), sinon bâtie de l'article.
  const lire = () => (M && M.load ? M.load(CLE_VP, {}) : {}) || {};
  const [fiche, setFiche] = React.useState(() => { const r = fichePartout(source, { fiches: lire(), cle }); return r.ok ? r.fiche : null; });
  const refus = React.useMemo(() => { const r = fichePartout(source, { fiches: lire(), cle }); return r.ok ? '' : r.raison; }, [source]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [ouvert, setOuvert] = React.useState('');
  const [coches, setCoches] = React.useState(() => OFFERTS.filter((s) => sur[s] !== true));
  const [envoi, setEnvoi] = React.useState(false);
  const [issue, setIssue] = React.useState(null);   // { [site]: { ok, cle (phrase) } }
  const [champsLbc] = useChampsSite('leboncoin', fiche && fiche.sites && fiche.sites.leboncoin && fiche.sites.leboncoin.categorie && fiche.sites.leboncoin.categorie.id, M);
  const [champsEbay] = useChampsSite('ebay', fiche && fiche.sites && fiche.sites.ebay && fiche.sites.ebay.categorie && fiche.sites.ebay.categorie.id, M);
  const etats = fiche ? etatsVendre({ fiche, sur, champs: { leboncoin: champsLbc, ebay: champsEbay }, taches: FA.taches, ebayBrouillon, cle }) : {};
  // La porte : Leboncoin et Vestiaire passent par la file par site (`publierpartout`) ; eBay par son API (`publier`).
  // Le compte de chaque site : celui que l'extension sert maintenant, sinon celui qu'elle servira à l'allumage (un compte par site).
  const choix = React.useMemo(() => {
    const out = {};
    for (const site of SITES_VP) {
      const v = comptesSite(faits, site).map((c) => ({ c, v: site === 'ebay' ? agirMaintenant('ebay', c, 'publier') : agirMaintenant(site, c, 'publierpartout', '') }));
      const ok = v.find((x) => x.v && x.v.ok), tard = site !== 'ebay' && v.find((x) => x.v && MODE_PASSAGER.test(String(x.v.raison || '')));
      out[site] = ok ? { compte: ok.c, v: ok.v, mode: 'ok' } : tard ? { compte: tard.c, v: tard.v, mode: 'plustard' }
        : { compte: '', v: v[0] ? v[0].v : agirMaintenant(site, '', site === 'ebay' ? 'publier' : 'publierpartout', ''), mode: '' };
    }
    return out;
  }, [faits]);
  const verdict = (site) => choix[site].v;
  const mode = (site) => choix[site].mode;
  const partants = sitesPartants(etats, coches).filter((s) => estPropose(s) && mode(s));
  const montres = parmiProposes(SITES_VP, (s) => !!etats[s] && (etats[s].etat === 'deja' || etats[s].etat === 'en-file'));
  const unSeul = OFFERTS.length === 1;   // un seul site : son nom dans le titre et le bouton, la rangée s'ouvre — pas d'interrupteur à une position
  const enregistrer = (f) => { if (!M || !M.save) return false; M.save(CLE_VP, avecFiche(lire(), f)); if (M.emettreClesRelues) M.emettreClesRelues([CLE_VP]); return true; };
  const changerSite = (site, part) => { setFiche((f) => { const g = poserSite(f, site, part); enregistrer(g); return g; }); };

  const publier = async () => {
    if (!fiche || !partants.length || envoi) return;
    setEnvoi(true);
    const out = {};
    if (!enregistrer(fiche)) { setEnvoi(false); setIssue({ tout: { ok: false, cle: 'vp.pasEcrit' } }); return; }
    const file = partants.filter((s) => s !== 'ebay');
    if (file.length) {
      const r = await FA.mettre(demandesVendre(fiche, file, champsLbc).map((d) => ({ ...d, compte: choix[d.site].compte })));
      for (const s of file) out[s] = r && r.ok ? { ok: true, cle: mode(s) === 'ok' ? 'vp.issue.file' : 'vp.issue.plusTard' } : { ok: false, cle: r && r.raison === 'deja' ? 'vp.issue.deja' : 'vp.pasEcrit' };
    }
    if (partants.includes('ebay')) {
      const e = ebayVendre(fiche, champsEbay);
      let x = null;
      try { const m = typeof M.preparerEbayEnAttente === 'function' ? M : await import('../enAttente/sites.js'); x = e ? await m.preparerEbayEnAttente(M, fiche, { categorie: e.categorie, aspects: e.aspects }) : null; } catch (_) { x = null; }
      out.ebay = x && x.ok ? { ok: true, cle: x.deja ? 'vp.issue.ebayDeja' : 'vp.issue.ebay' } : { ok: false, cle: 'vp.issue.ebayRefus', detail: (x && (x.detail || x.raison)) || '' };
    }
    setEnvoi(false);
    setIssue(out);
  };

  const nb = partants.length;
  const pied = issue
    ? <Bouton variante="plein" large onClick={onFermer} attrs={{ 'data-vp-fini': '' }}>{tr('vp.fini')}</Bouton>
    : <Bouton variante="plein" large onClick={publier} chargement={envoi} indisponible={!nb} raison={nb ? '' : refus ? tr('vp.refus.' + refus) : tr('vp.rienAPublier')} attrs={{ 'data-vp-publier': partants.join(',') }}>
      {nb && !unSeul ? tr('vp.publierN', { n: nb }) : tr('vp.publier')}</Bouton>;
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('vp.titre')} detente="auto" pied={pied}
      attrs={{ 'data-vp-feuille': fiche ? String(fiche.numero) : '', 'data-vp-refus': refus }}>
      {refus ? <Groupe attrs={{ 'data-vp-raison': refus, role: 'status' }}><Rangee titre={tr('vp.refus.' + refus)}/></Groupe> : null}
      {/* (17 déc., revue) QUEL article : sa photo, son titre, SA plaque de N° (celle d'Annonces), son prix. */}
      {fiche ? (
        <Groupe attrs={{ 'data-vp-article': String(fiche.numero) }}>
          <Rangee vignette={<Vignette src={(fiche.photosOrigine && fiche.photosOrigine[0]) || ''} alt="" taille={56}/>} plaque={<Plaque numero={fiche.numero}/>}
            titre={fiche.titre || ''} lignes={2} valeur={prixTexte(fiche.prix)} attrs={{ 'data-vp-prix': String(fiche.prix) }}/>
        </Groupe>
      ) : null}
      {fiche ? (
        <Groupe titre={montres.length > 1 ? tr('vp.sites') : ''} pied={issue ? '' : tr('vp.note')} attrs={{ 'data-vp-sites': '' }}>
          {montres.map((site) => {
            const e = etats[site];
            const m = mode(site);
            const v = verdict(site);
            const peut = e && e.etat === 'pret';
            const coche = coches.includes(site) && e && e.etat !== 'deja' && e.etat !== 'en-file';
            const ditPorte = peut && !m ? texteRaison(v) : '';
            const r = issue && issue[site];
            return (
              <Rangee key={site} titre={NOMS[site]} icone={<LogoSite site={site} taille={22}/>}
                // (17 déc.) « Il manque : … » en SOUS-TITRE (toute la largeur) : à droite, à 390 px, il était coupé (« la catég… »). Après
                // « Publier », l'issue seule, en sous-titre ; plus d'état à droite (« Prête » d'un site déjà parti se contredisait).
                sousTitre={r ? tr(r.cle) : e && e.etat === 'manque' ? phraseSite(e) : ditPorte || (peut && m === 'plustard' ? tr('vp.plusTard', { site: NOMS[site] }) : '')}
                sousLignes={2}
                valeur={r || (e && e.etat === 'manque') ? '' : phraseSite(e)}
                onClick={e && (e.etat === 'deja' || e.etat === 'en-file') ? null : () => setOuvert(site)}
                fin={unSeul && !issue && e && e.etat !== 'deja' && e.etat !== 'en-file' ? 'chevron' : undefined}
                interrupteur={!unSeul && e && e.etat !== 'deja' && e.etat !== 'en-file' && !issue ? { actif: coche, libelle: tr('vp.cocher', { site: NOMS[site] }),
                  onChange: (on) => setCoches((l) => (on ? [...new Set([...l, site])] : l.filter((x) => x !== site))), attrs: { 'data-vp-coche': site } } : null}
                attrs={{ 'data-vp-site': site, 'data-vp-etat': e ? e.etat : '', 'data-vp-manque': e ? e.manque.map((x) => x.cle).join(',') : '', 'data-vp-mode': m, 'data-vp-issue': r ? (r.ok ? 'ok' : 'non') : '' }}/>
            );
          })}
        </Groupe>
      ) : null}
      {/* « Site par site » : une rangée qui OUVRE l'ancien parcours (chevron), pas un titre sans rien dessous. */}
      {onUneAUne && !issue ? <Groupe><Rangee titre={tr('vp.uneAUne')} fin="chevron" onClick={onUneAUne} attrs={{ 'data-vp-une': '' }}/></Groupe> : null}
      {/* (29 déc., Julien : « Moche et pas pratique ») La feuille du site s'ouvre AU-DESSUS de celle-ci, dans sa propre couche (elle était
          posée DANS la feuille, à plat, collée au bord) ; sans catégorie, le toucher ouvre directement la liste des catégories. */}
      {ouvert && fiche && portailNatif() ? createPortal(<div className="vp-hote-site" data-vp-hote={ouvert}><FeuilleSite direct M={M} article={{ titre: fiche.titre, marque: fiche.marque, modele: fiche.modele, description: fiche.description, taille: fiche.taille, etat: fiche.etat, photo: (fiche.photosOrigine && fiche.photosOrigine[0]) || '' }} site={ouvert} s={(fiche.sites && fiche.sites[ouvert]) || null} onChanger={(p) => changerSite(ouvert, p)} onFermer={() => setOuvert('')}/></div>, portailNatif()) : null}
    </Feuille>
  );
}
