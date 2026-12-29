// ── src/ventes/VentesEmailSites.jsx — les ventes Leboncoin, eBay, Vestiaire connues PAR E-MAIL seulement (10 déc.) ─────────
// Un groupe en tête de « À envoyer » : chaque vente avec le logo de SON site, son titre, son montant (« — » s'il n'est pas lu),
// « avant le … » / « Par e-mail » ou « À confirmer · hors totaux », la date limite LUE ; la phrase du geste UNE fois sous le groupe (≤ 8 mots)
// (§7 : une même phrase sur chaque ligne est UNE phrase). La règle de ce qui se montre : src/ventesEmailSites.js.
// Toucher une vente ouvre SA page sur le site (le n° lu dans l'e-mail), dans un nouvel onglet — rien n'est écrit.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { ListeGroupee, LigneListe } from '../natif/v3.jsx';
import { LogoSite } from '../natif/LogoSite.jsx';
import { NOM_SITE, lienVenteSite, aMontrer } from '../ventesEmailSites.js';

const euros = (n) => { try { return new Intl.NumberFormat(localeCourante(), { style: 'currency', currency: 'EUR', maximumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n); } catch (_) { return `${n} €`; } };
const jourCourt = (iso) => { const t = Date.parse(iso || ''); if (!Number.isFinite(t)) return ''; try { return new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };

const ouvrirEmails = () => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=emails' })); } catch (_) {} };

// (28 déc., mail-ebay) « À vérifier » : ni montant, ni article, ni n° de commande — le SUJET de son e-mail à la place du titre, et
// le toucher ouvre E-mails dans VRM (l'e-mail y est gardé), jamais une page de vente qui n'existe peut-être pas. Dans SON groupe :
// le titre « N ventes reçues par e-mail » ne compte jamais ce qui n'est pas une vente.
function LigneAVerifier({ x }) {
  const sujet = x.sujet || tr('vem.sansTitre', { site: NOM_SITE[x.site] });
  return (
    <LigneListe image={<span className="n-vem-logo"><LogoSite site={x.site} taille={22} nom={NOM_SITE[x.site]}/></span>}
      titre={sujet} sous={tr('vem.aVerifier')} valeur={null} fin="chevron" onClick={ouvrirEmails}
      attrs={{ 'data-vem-ligne': x.site, 'data-vem-issue': 'a-verifier', 'data-vem-a-verifier': '' }} attrsCorps={{ 'aria-label': tr('vem.ouvrirEmail', { sujet }) }}/>
  );
}

export function VentesEmailSites({ liste }) {
  const tous = aMontrer(liste);
  if (!tous.length) return null;
  const ventes = tous.filter((x) => x && !x.aVerifier);
  const aVerifier = tous.filter((x) => x && x.aVerifier);
  const sites = [...new Set(ventes.map((x) => NOM_SITE[x.site]))];
  const sitesTexte = sites.length > 1 ? sites.slice(0, -1).join(', ') + ' ' + tr('vem.et') + ' ' + sites[sites.length - 1] : sites[0];
  return (
    <div className="n-vem" data-ventes-email-sites={tous.length}>
      {ventes.length ? <>
      <ListeGroupee titre={tr('vem.titre', { n: ventes.length })}>
        {ventes.map((x) => {
          const lien = lienVenteSite(x);
          const avant = x.limite ? jourCourt(x.limite) : '';
          // Une ligne courte (390 px) : « avant le 13 déc. » (« reçue par e-mail » est dit par le titre du groupe), sinon « Par e-mail » ;
          // « À confirmer · hors totaux » sur SA rangée (10 déc. : sous le groupe, une seule ligne grise de 8 mots au plus).
          const sous = x.issue === 'sure' ? (avant ? tr('vem.avant', { date: avant }) : tr('vem.recueCourt')) : x.peutEtreDeja ? tr('vem.peutEtre') : tr('vem.aConfirmer');
          // Le montant ÉCRIT dans l'e-mail (prix de vente, sinon ce que le site verse) ; « — » s'il n'est pas lu. Ce qui COMPTE dans
          // VENDU suit la règle du site (`eur`).
          const vu = x.affiche != null ? x.affiche : x.eur;
          return (
            <LigneListe key={x.cle} image={<span className="n-vem-logo"><LogoSite site={x.site} taille={22} nom={NOM_SITE[x.site]}/></span>}
              titre={x.titre || tr('vem.sansTitre', { site: NOM_SITE[x.site] })} sous={sous} valeur={vu != null ? euros(vu) : '—'}
              fin={lien ? 'chevron' : null} onClick={lien ? () => { try { window.open(lien, '_blank', 'noopener'); } catch (_) {} } : null}
              attrs={{ 'data-vem-ligne': x.site, 'data-vem-issue': x.issue, 'data-vem-peut-etre': x.peutEtreDeja ? '' : undefined }} attrsCorps={{ 'aria-label': tr('vem.ouvrir', { site: NOM_SITE[x.site], titre: x.titre || NOM_SITE[x.site] }) }}/>
          );
        })}
      </ListeGroupee>
      <div className="n-v4-col"><p className="n-v4-lab n-vem-geste" data-vem-geste="">{tr('vem.geste', { sites: sitesTexte })}</p></div>
      </> : null}
      {aVerifier.length ? <>
      <ListeGroupee titre={tr('vem.titreVerifier', { n: aVerifier.length })} attrs={{ 'data-vem-groupe-verifier': String(aVerifier.length) }}>
        {aVerifier.map((x) => <LigneAVerifier key={x.cle} x={x}/>)}
      </ListeGroupee>
      <div className="n-v4-col"><p className="n-v4-lab n-vem-geste" data-vem-geste-verifier="">{tr('vem.gesteVerifier')}</p></div>
      </> : null}
    </div>
  );
}
export default VentesEmailSites;
