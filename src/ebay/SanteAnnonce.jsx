// src/ebay/SanteAnnonce.jsx
// ─────────────────────────────────────────────────────────────────────────────
// (9 déc., lot ebay-photos-sante) LA SANTÉ D'UNE ANNONCE eBAY, dans sa fiche (eBay → Annonces → « ⋯ »).
// Un score sur 100 et chaque fait (règle PURE : src/ebay/santeAnnonce.js). Les faits viennent :
//   · de l'annonce lue (photos, titre, description, observateurs) — déjà dans la fiche ;
//   · de la route `diagnostic` avec `sansComparables` (caractéristiques demandées par eBay ; aucune
//     comparaison aux annonces des autres) — LECTURE, une fois par annonce et par visite ;
//   · de la route `trafic` (vues sur 30 jours) — LECTURE, une fois par compte et par visite ;
//   · de SES ventes eBay de la même catégorie (passées par la carte, par identité).
// Un fait pas lu : « — », jamais une pénalité. Chaque fait faible est un bouton qui ouvre SON geste :
// photos (la fiche Photos), texte et prix (« Modifier l'annonce »), caractéristiques (les valeurs
// proposées par eBay pour CETTE annonce, ajoutées sur SON toucher + confirmation, relues après).
// ─────────────────────────────────────────────────────────────────────────────
import React from 'react';
import { tr } from '../i18n/index.js';
import { santeAnnonce, FAITS, TITRE_MAX, PHOTOS_BIEN } from './santeAnnonce.js';

const DIAG = new Map();     // itemId → Promise<diag | null>
const TRAFIC = new Map();   // compte → Promise<Map itemId → ligne | null>
export const oublierSante = () => { DIAG.clear(); TRAFIC.clear(); };

function lireDiag(appel, it, corpsCompte) {
  const k = String(it.itemId);
  if (!DIAG.has(k)) DIAG.set(k, appel({ action: 'diagnostic', itemIds: [k], sansComparables: true, ...corpsCompte })
    .then(({ j }) => { const d = j && j.ok && Array.isArray(j.annonces) ? j.annonces.find((x) => x && String(x.itemId) === k) : null; return d && !d.ko ? d : null; }, () => null));
  return DIAG.get(k);
}
function lireTrafic(appel, compte, corpsCompte) {
  const k = compte || 'principal';
  if (!TRAFIC.has(k)) TRAFIC.set(k, appel({ action: 'trafic', ...corpsCompte })
    .then(({ j }) => (j && j.ok && Array.isArray(j.annonces) ? new Map(j.annonces.filter((x) => x && x.itemId).map((x) => [String(x.itemId), x])) : null), () => null));
  return TRAFIC.get(k);
}

const eur = (n) => (Math.round(n * 100) / 100).toFixed(2).replace('.', ',') + ' €';

export function SanteAnnonceEbay({ it, ventes = null, appel, corpsCompte = {}, confirm, nomCompte = '', Bouton, onGeste, desactive = false }) {
  const [diag, setDiag] = React.useState(undefined);
  const [trafic, setTrafic] = React.useState(undefined);
  const [aspectsOuverts, setAspectsOuverts] = React.useState(false);
  const [occupe, setOccupe] = React.useState(false);
  const [msg, setMsg] = React.useState({ t: '', ok: false });
  const itemId = String(it.itemId || '');
  React.useEffect(() => {
    let vivant = true;
    if (!appel || !itemId) { setDiag(null); setTrafic(null); return undefined; }
    lireDiag(appel, it, corpsCompte).then((d) => { if (vivant) setDiag(d); });
    lireTrafic(appel, it._compte, corpsCompte).then((m) => { if (vivant) setTrafic(m ? (m.get(itemId) || null) : null); });
    return () => { vivant = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemId, appel]);
  const s = santeAnnonce({ it, diag, trafic, ventes });
  const f = s.faits;
  const valeur = (k) => {
    const x = f[k];
    if (k === 'aspects' && x.valeur === undefined) return '…';
    if (k === 'interet') {
      if (x.observateurs == null && x.vues == null) return '—';
      return [tr('ebaySante.v.obs', { n: x.observateurs == null ? '—' : x.observateurs }), tr('ebaySante.v.vues', { n: x.vues == null ? '—' : x.vues })].join(' · ');
    }
    if (x.valeur == null && k !== 'prix') return '—';
    switch (k) {
      case 'photos': return tr('ebaySante.v.photos', { n: x.valeur, min: PHOTOS_BIEN });
      case 'titre': return tr('ebaySante.v.titre', { n: x.valeur, max: TITRE_MAX });
      case 'aspects': return x.valeur ? tr('ebaySante.v.manque', { n: x.valeur }) : tr('ebaySante.v.complet');
      case 'description': return x.etat === 'ok' ? tr('ebaySante.v.presente') : tr('ebaySante.v.absente');
      case 'prix': return x.etat ? tr(x.etat === 'ok' ? 'ebaySante.v.prixOk' : 'ebaySante.v.prixHaut', { mediane: eur(x.mediane), n: x.n }) : '—';
      default: return '—';
    }
  };
  const geste = (k) => {
    setMsg({ t: '', ok: false });
    if (f[k].geste === 'aspects') { setAspectsOuverts((o) => !o); return; }
    if (onGeste) onGeste(f[k].geste);
  };
  const p = diag && diag.propositions;
  const ajouter = async (nom, val) => {
    if (occupe || desactive) return;
    const oui = await confirm({ title: tr('ebaySante.asp.confirm.titre'), desc: tr('ebaySante.asp.confirm.desc', { titre: (it.title || itemId) + (nomCompte ? ' · ' + nomCompte : ''), nom, valeur: val }), ok: tr('ebaySante.asp.confirm.ok'), cancel: tr('ebaySante.annuler') });
    if (!oui) return;
    setOccupe(true);
    const { code, j } = await appel({ action: 'corrigeraspects', itemId, aspects: { [nom]: val }, confirme: true, ...corpsCompte });
    setOccupe(false);
    if (j && j.ok) {
      DIAG.delete(itemId);
      setDiag(undefined);
      lireDiag(appel, it, corpsCompte).then(setDiag);
      setMsg({ t: tr('ebaySante.asp.fait'), ok: true });
    } else setMsg({ t: (j && j.error) || (code === 0 ? tr('ebaySante.incertain') : tr('ebaySante.refus')), ok: false });
  };
  return (
    <div className="vrm-eb-sante" data-ebay-sante={itemId} data-ebay-sante-score={s.score == null ? '' : s.score} data-ebay-sante-lus={s.lus} data-ebay-sante-faibles={s.faibles.join(' ')}>
      <div className="vrm-eb-sante-tete">
        <span className="vrm-eb-sante-score" aria-label={s.score == null ? tr('ebaySante.score.passu') : tr('ebaySante.score.aria', { n: s.score })}>{s.score == null ? '—' : s.score}<small>/100</small></span>
        <span className="vrm-eb-sante-titres"><b>{tr('ebaySante.titre')}</b><span>{tr('ebaySante.lus', { n: s.lus, total: s.total })}</span></span>
      </div>
      <ul className="vrm-eb-sante-liste">
        {FAITS.map((k) => {
          const x = f[k];
          const faible = x.etat === 'faible';
          return (
            <li key={k} className="vrm-eb-sante-fait" data-ebay-sante-fait={k} data-ebay-sante-etat={x.etat || (k === 'aspects' && x.valeur === undefined ? 'encours' : 'passu')}>
              <span className="vrm-eb-sante-nom">{tr('ebaySante.f.' + k)}</span>
              <span className="vrm-eb-sante-val" data-faible={faible ? '1' : undefined}>{valeur(k)}</span>
              {faible ? <Bouton variante="secondaire" taille="petit" data-ebay-sante-geste={k} disabled={desactive || occupe} aria-expanded={k === 'aspects' ? aspectsOuverts : undefined} onClick={() => geste(k)}>{tr('ebaySante.g.' + k)}</Bouton> : null}
            </li>
          );
        })}
      </ul>
      {aspectsOuverts && p && Array.isArray(p.manque) && p.manque.length ? (
        <div className="vrm-eb-sante-aspects" data-ebay-sante-aspects={p.manque.length}>
          {p.manque.slice(0, 8).map((n) => {
            const vs = (p.suggestions && p.suggestions[n]) || [];
            if (!vs.length) return <Bouton key={n} variante="discret" taille="petit" href={(it.url || `https://www.ebay.fr/itm/${itemId}`)} target="_blank" rel="noreferrer" data-ebay-sante-asp-ebay={n}>{tr('ebaySante.asp.surEbay', { nom: n })}</Bouton>;
            return vs.slice(0, 3).map((v) => <Bouton key={n + v} variante="secondaire" taille="petit" data-ebay-sante-asp={n + ':' + v} disabled={occupe || desactive} occupe={occupe} onClick={() => ajouter(n, v)}>{tr('ebaySante.asp.ajouter', { nom: n, valeur: v })}</Bouton>);
          })}
        </div>
      ) : null}
      {msg.t ? <div role="status" className="vrm-eb-photos-msg" data-ebay-sante-msg={msg.ok ? 'ok' : 'ko'}>{msg.t}</div> : null}
    </div>
  );
}
