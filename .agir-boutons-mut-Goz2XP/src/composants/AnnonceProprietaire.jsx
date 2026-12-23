// ═══════════════════════════════════════════════════════════════════════════
// RÉGLAGES → « BANDEAU D'INCIDENT » (18 déc., idée 3) — le propriétaire SEUL
// ═══════════════════════════════════════════════════════════════════════════
// Julien écrit une phrase (« Vinted a changé quelque chose, on corrige »), choisit
// combien de temps elle reste (2 h, 6 h, 24 h, 3 jours), touche « Publier pour tous » :
// chaque vendeur la voit en haut de l'app (src/App.jsx `BandeauAnnonce`), fermable.
// « Retirer » l'éteint pour tous. Le serveur refuse tout autre compte (403) :
// api/_lib/annonce-incident.js. « Publié » ne se dit que sur la réponse du serveur.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { BoutonBase, SegmenteBase } from './Bouton.jsx';
import { tr, localeCourante } from '../i18n/index.js';
import { URL_ANNONCE } from '../annonceIncident.js';

const TEXTE_MAX = 200;   // = api/_lib/annonce-incident.js TEXTE_MAX (l'audit compare)
const DUREES = [2, 6, 24, 72];
const heure = (iso) => { try { return new Date(iso).toLocaleString(localeCourante(), { weekday: 'short', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };

export function AnnonceProprietaire({ entetes = () => ({}), Bouton = BoutonBase, envoyer = null }) {
  const [actuelle, setActuelle] = React.useState(undefined);   // undefined = en cours · null = aucune · objet
  const [texte, setTexte] = React.useState('');
  const [heures, setHeures] = React.useState(24);
  const [occupe, setOccupe] = React.useState('');
  const [msg, setMsg] = React.useState('');

  const relire = React.useCallback(() => {
    fetch(URL_ANNONCE, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => setActuelle(j && j.ok === true ? (j.annonce || null) : 'pas-su')).catch(() => setActuelle('pas-su'));
  }, []);
  React.useEffect(() => { relire(); }, [relire]);

  const poster = async (corps, quoi) => {
    setOccupe(quoi); setMsg('');
    try {
      const r = envoyer ? await envoyer(corps) : await fetch(URL_ANNONCE, { method: 'POST', headers: { 'Content-Type': 'application/json', ...entetes() }, body: JSON.stringify(corps) });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || j.ok !== true) { setMsg(tr('annonce.proprio.refus', { raison: (j && j.raison) || r.status })); return; }
      setActuelle(j.annonce || null);
      if (quoi === 'publier') setTexte('');
      setMsg(tr(quoi === 'publier' ? 'annonce.proprio.publiee' : 'annonce.proprio.retiree'));
    } catch (_) { setMsg(tr('annonce.proprio.reseau')); }
    finally { setOccupe(''); }
  };
  const propre = texte.replace(/\s+/g, ' ').trim();
  const pret = propre.length >= 3 && propre.length <= TEXTE_MAX && !occupe;

  return (
    <div className="vrm-annonce-proprio" data-annonce-proprio={actuelle === undefined ? 'encours' : actuelle === 'pas-su' ? 'pas-su' : actuelle ? 'active' : 'aucune'} style={{ display: 'grid', gap: 12 }}>
      <div style={{ fontSize: 13, color: 'var(--vrm-muted)', lineHeight: 1.45 }}>{tr('annonce.proprio.phrase')}</div>
      {actuelle && typeof actuelle === 'object' ? (
        <div className="vrm-bandeau-annonce" data-annonce-active={actuelle.id} style={{ margin: 0 }}>
          <span className="vrm-bandeau-annonce-txt"><b>{tr('annonce.bandeau.titre')}</b> {actuelle.texte}<br/>
            <span style={{ fontSize: 12, opacity: .7 }}>{tr('annonce.proprio.jusqua', { quand: heure(actuelle.fin) })}</span></span>
          <Bouton variante="secondaire" taille="petit" disabled={!!occupe} onClick={() => poster({ retirer: true }, 'retirer')} data-annonce-retirer="" style={{ flexShrink: 0, whiteSpace: 'nowrap' }}>{occupe === 'retirer' ? tr('annonce.proprio.instant') : tr('annonce.proprio.retirer')}</Bouton>
        </div>
      ) : actuelle === 'pas-su' ? <div style={{ fontSize: 13, color: 'var(--vrm-muted)' }} data-annonce-pas-su="">{tr('annonce.proprio.pasSu')}</div> : null}
      <label style={{ display: 'grid', gap: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>{tr('annonce.proprio.champ')}</span>
        <textarea value={texte} maxLength={TEXTE_MAX} rows={3} onChange={(e) => setTexte(e.target.value)} placeholder={tr('annonce.proprio.exemple')} data-annonce-texte=""
          style={{ width: '100%', boxSizing: 'border-box', font: 'inherit', fontSize: 16, padding: '10px 12px', borderRadius: 12, border: '1px solid var(--vrm-line)', background: 'var(--vrm-surface)', color: 'var(--vrm-ink)', resize: 'vertical' }}/>
        <span style={{ fontSize: 12, color: 'var(--vrm-muted)', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{propre.length} / {TEXTE_MAX}</span>
      </label>
      <SegmenteBase label={tr('annonce.proprio.duree')} value={heures} onChange={setHeures} plein
        options={DUREES.map((h) => ({ v: h, l: tr(h === 72 ? 'annonce.proprio.d72' : 'annonce.proprio.dh', { h }) }))}/>
      <Bouton variante="primaire" plein disabled={!pret} onClick={() => poster({ texte: propre, heures }, 'publier')} data-annonce-publier="">{occupe === 'publier' ? tr('annonce.proprio.instant') : tr('annonce.proprio.publier')}</Bouton>
      {msg ? <div role="status" style={{ fontSize: 13 }} data-annonce-msg="">{msg}</div> : null}
    </div>
  );
}
export default AnnonceProprietaire;
