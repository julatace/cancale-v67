// ── src/GestesPartout.jsx — « PARTOUT » SUR LA FICHE D'UN ARTICLE (3 déc. 2026, lot gestes-partout) ─────────────────────
// Julien : « un geste dans VRM, et chaque site le fait à sa façon, y compris eBay ». Les sites où CET article est en vente
// (par identité : `partoutDuNumero`, src/gestesSites.js) et, en un endroit, les quatre gestes : le prix, écrire aux
// intéressés, retirer / mettre en pause, republier. Chaque rangée (site × geste) est :
//   · le geste (une rangée qui se touche) — il part par le chemin EXISTANT que nomme `GESTES_SITES` ;
//   · « pas sur {site} » en petit gris sous le groupe (le site n'a pas ce geste : jamais un bouton mort) ;
//   · éteinte, avec la raison en une ligne (la porte `peutAgir`, ou l'état de l'annonce).
// Les confirmations des chemins existants sont TOUTES gardées ; la suppression d'une annonce Vinted n'est jamais ici
// (« Retirer » sur Vinted = masquer, réversible). eBay : aucune étiquette achetée, aucune livraison gratuite (rien ici
// ne touche à la livraison ; le prix part par la feuille existante qui envoie le prix vu).
// Forme : les composants natifs (`Groupe`, `Rangee`) — le style vient de l'app (aucune couleur ici).
import React from 'react';
import { tr } from './i18n/index.js';
import { Groupe, Rangee, Glyphe } from './natif/index.js';
import { usePeutAgir, envoyerSerie, republierDansApp, agirOuPanneau } from './agir/porte.js';
import { texteRaison, issueTexte, pauseLbcAgir } from './agir/Agir.jsx';
import { ouvrirPanneau } from './ouvrirPanneau.js';
import { GESTES_PARTOUT, SITES_PARTOUT, gesteDe, celluleGeste, porteDe } from './gestesSites.js';
import { askConfirm, askChoix, toast, appelEbay, corpsCompteEbay } from './App.jsx';

const NOM = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };
const ICONE = { prix: 'tag', ecrire: 'chat', retirer: 'eyeOff', republier: 'sync' };
const eur = (c) => (Number.isInteger(c) ? `${(c / 100).toFixed(c % 100 ? 2 : 0).replace('.', ',')} €` : '—');
const REMISES = [10, 15, 20];

// LES ENVOIS — chacun le chemin existant que nomme la table (src/gestesSites.js), sur SON toucher.
export function faireGeste(geste, a, { num = '', nomCompte = () => '', onPrix } = {}) {
  const site = a.site;
  if (geste === 'prix') { if (onPrix) onPrix(); return Promise.resolve(); }
  if (geste === 'ecrire') {
    if (site === 'vinted') return agirOuPanneau({ site: 'vinted', compte: a.compte, geste: 'favoris', distGeste: 'favoris', args: { ids: [] }, num,
      confirmer: () => askConfirm({ title: tr('agir.favoris.titre', { compte: nomCompte(a.compte, a.site) || '' }), desc: tr('agir.favoris.desc'), ok: tr('agir.favoris.oui') }), textes: { issue: issueTexte } });
    if (site === 'leboncoin' || site === 'vestiaire') { ouvrirPanneau({ site, page: 'favoris', action: 'envoyer', compte: a.compte, ids: [String(a.id)] }); return Promise.resolve(); }
    if (site === 'ebay') return (async () => {
      const remise = await askChoix({ title: tr('gp.ebay.remise'), options: REMISES.map((r) => [String(r), tr('gp.ebay.remiseN', { n: r, prix: eur(Math.round(a.prixC * (100 - r) / 100)) })]), cancel: tr('gp.annuler') });
      if (!remise) return;
      const ok = await askConfirm({ title: tr('gp.ebay.offreTitre', { n: remise }), desc: tr('gp.ebay.offreDesc', { prix: eur(a.prixC) }), ok: tr('gp.ebay.offreOui'), cancel: tr('gp.annuler') });
      if (!ok) return;
      const r = await appelEbay({ action: 'offre', listingId: String(a.id), remise: Number(remise), confirme: true, prixVu: (a.prixC / 100).toFixed(2), ...corpsCompteEbay(a.compte) });
      toast(r.j && r.j.ok ? tr('gp.ebay.offreFaite', { n: Number(r.j.envoyees) || 0 }) : ((r.j && r.j.error) || tr('gp.ebay.pasDeReponse')), r.j && r.j.ok ? undefined : 'err');
    })();
  }
  if (geste === 'retirer') {
    if (site === 'vinted') return envoyerSerie('masquer', 'masquer', [{ site: 'vinted', compte: a.compte, id: a.id, args: { id: String(a.id) }, num }])
      .then((r) => toast(r.n ? tr('gp.masquer.fait') : issueTexte({ ok: false, raison: r.deja ? 'deja' : 'base', verdict: r.verdict }), r.n ? undefined : 'err'));
    if (site === 'leboncoin') return pauseLbcAgir({ id: a.id, compte: a.compte, numero: num }, {});
    if (site === 'ebay') return (async () => {
      const ok = await askConfirm({ title: tr('gp.ebay.retirerTitre'), desc: tr('gp.ebay.retirerDesc'), ok: tr('gp.ebay.retirerOui'), cancel: tr('gp.annuler'), danger: true });
      if (!ok) return;
      const r = await appelEbay({ action: 'retirer', itemId: String(a.id), confirme: true, ...corpsCompteEbay(a.compte) });
      toast(r.j && r.j.ok ? tr('gp.ebay.retireFait') : ((r.j && r.j.error) || tr('gp.ebay.pasDeReponse')), r.j && r.j.ok ? undefined : 'err');
    })();
  }
  if (geste === 'republier' && site === 'vinted') {
    return republierDansApp([{ compte: a.compte, id: a.id, num }], () => askConfirm({ title: tr('gp.republier.titre', { num }), desc: tr('agir.republier.confirmer'), ok: tr('agir.republier.oui'), cancel: tr('gp.annuler') }))
      .then((r) => { if (r && !r.annule) toast(r.ok ? tr('gp.republier.fait') : issueTexte({ ok: false, verdict: r.verdict }), r.ok ? undefined : 'err'); });
  }
  return Promise.resolve();
}

// UNE rangée (site × geste). La porte est lue ici (un composant par rangée : les crochets restent dans le même ordre).
function Cellule({ geste, a, num, nomCompte, onPrix }) {
  const p = porteDe(a.site, geste) || { geste: 'x', par: '' };
  const v = usePeutAgir(a.site, a.compte, p.geste, p.par);
  const c = celluleGeste(a.site, geste, a, v);
  const compte = nomCompte(a.compte, a.site) || '';
  const attrs = { 'data-gp-site': a.site, 'data-gp-geste': geste, 'data-gp-cellule': c.sorte, 'data-gp-id': String(a.id), 'data-gp-raison': c.sorte === 'eteint' ? c.raison : undefined };
  const titre = tr('gp.' + geste + '.' + a.site);
  if (c.sorte === 'eteint') {
    const raison = c.porte ? texteRaison({ ok: false, cle: c.cle, vars: c.vars }) : tr(c.cle, { site: NOM[a.site] });
    return <Rangee icone={<Glyphe nom={ICONE[geste]} taille={22}/>} titre={titre} indisponible raison={raison} valeur={geste === 'prix' ? eur(a.prixC) : null} attrs={attrs}/>;
  }
  return <Rangee icone={<Glyphe nom={ICONE[geste]} taille={22}/>} titre={titre} sousTitre={[NOM[a.site], compte].filter(Boolean).join(' · ')} valeur={geste === 'prix' ? eur(a.prixC) : null} fin="chevron"
    onClick={() => { faireGeste(geste, a, { num, nomCompte, onPrix }).catch(() => toast(tr('gp.ebay.pasDeReponse'), 'err')); }} attrs={attrs}/>;
}

export default function GestesPartout({ annonces = [], pasLus = [], num = '', nomCompte = () => '', onPrix = null, lecture = false }) {
  const l = (Array.isArray(annonces) ? annonces : []).filter((a) => a && SITES_PARTOUT.includes(a.site) && a.id);
  const sites = [...new Set(l.map((a) => a.site))];
  const pasLu = (Array.isArray(pasLus) ? pasLus : []).filter((s) => !sites.includes(s));
  const nPrix = l.filter((a) => a.prixC != null).length;
  return (
    <section className="nf-section" aria-label={tr('gp.titre')} data-gp={l.length} data-gp-sites={sites.join(',')} data-gp-pas-lus={pasLu.join(',') || undefined}>
      <h3 className="nf-section-titre">{tr('gp.titre')}</h3>
      {!l.length ? <p className="nf-vide" data-gp-vide={lecture ? 'lecture' : 'aucune'}>{lecture ? tr('gp.lecture') : tr('gp.aucune')}</p> : GESTES_PARTOUT.map((geste) => {
        const avec = l.filter((a) => gesteDe(a.site, geste));
        const sans = sites.filter((s) => !gesteDe(s, geste));
        const pied = sans.map((s) => tr('gp.pasSur', { site: NOM[s] })).join(' · ');
        // Aucun site de cet article n'a ce geste : une ligne grise, jamais une carte vide ni un bouton mort.
        if (!avec.length) return <p key={geste} className="nf-vide" data-gp-groupe={geste} data-gp-pas-sur={sans.join(',')}><b>{tr('gp.g.' + geste)}</b>{' · ' + pied}</p>;
        return (
          <Groupe key={geste} niveau={4} titre={tr('gp.g.' + geste)} pied={pied} attrs={{ 'data-gp-groupe': geste, 'data-gp-pas-sur': sans.join(',') || undefined }}>
            {geste === 'prix' && nPrix ? <Rangee icone={<Glyphe nom="tag" taille={22}/>} titre={tr('gp.prix.tout')} sousTitre={tr('gp.prix.sous', { n: nPrix })} fin="chevron" onClick={() => { if (onPrix) onPrix(); }}
              attrs={{ 'data-gp-prix-tout': String(nPrix) }}/> : null}
            {avec.map((a) => <Cellule key={a.site + ':' + a.id} geste={geste} a={a} num={num} nomCompte={nomCompte} onPrix={onPrix}/>)}
          </Groupe>
        );
      })}
      {pasLu.length ? <p className="nf-vide" data-gp-pas-lu={pasLu.join(',')}>{tr('gp.pasLus', { sites: pasLu.map((s) => NOM[s]).join(', ') })}</p> : null}
    </section>
  );
}
