// ════════════════════════════════════════════════════════════════════════════
//  L'ANNUAIRE DES GROUPES ET LA FICHE D'UN GROUPE (26 déc., brouillon 081)
//  Julien : « une photo de profil, une bannière, absolument tout, avec le lien… la somme de toutes les ventes faites par les
//  membres, les évolutions ; demander à rejoindre si on n'a pas le code ; c'est toujours le propriétaire qui accepte ».
//   · la liste : seulement les groupes dont le créateur a choisi d'être visible ; recherche et « accompagnement / formation » ;
//   · la fiche : bannière, photo carrée, présentation, le lien du créateur (domaine dit, « lien partenaire » s'il est rémunéré),
//     membres, ventes et évolution, avec la couverture « 7 membres sur 12 » ; moins de 3 ⇒ aucun total ;
//   · « Demander à rejoindre » : une demande, jamais une entrée.
//  Tant que la 081 n'est pas appliquée : l'annuaire dit « bientôt », la page d'un groupe reste celle d'avant.
// ════════════════════════════════════════════════════════════════════════════
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { tr, monnaie, nombre } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { EtatPanne } from '../composants/EtatPanne.jsx';
import { Interrupteur } from '../natif/Interrupteur.jsx';
import { Courbe } from './ClassementPro.jsx';
import { Logo } from './CreerGroupePro.jsx';
import { SORTES, lireLien, lireSomme, recadrer } from './annuaire.js';

const pasSu = () => tr('gp.pasSu');
const Fleche = () => <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M10 3.5L5.5 8 10 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

// La fiche lue : undefined en cours · 'non-installe' · null pas su (ou plus visible) · l'objet.
export function useFiche(api, groupe, version = 0) {
  const [f, setF] = useState(undefined);
  const lire = useCallback(async () => { const r = await api({ action: 'ann-fiche', groupe }); setF(r.ok && r.fiche ? r.fiche : r.erreur === 'non-installe' ? 'non-installe' : null); }, [api, groupe]);
  useEffect(() => { lire(); }, [lire, version]);
  return [f, lire];
}

// ── LE LIEN DU CRÉATEUR : son domaine, jamais l'adresse entière ; rémunéré ⇒ c'est écrit (obligation légale) ──
export function LienCreateur({ lien, partenaire }) {
  const l = lireLien(lien);
  if (!l.ok || l.vide) return null;
  return <p className="ra-lien" data-ann-lien={l.domaine}><a href={l.url} target="_blank" rel="noopener nofollow sponsored">{tr('ra.lien.voir', { domaine: l.domaine })}</a>
    {partenaire || l.partenaire ? <span className="ra-partenaire" data-ann-partenaire="">{tr('ra.lien.partenaire')}</span> : null}</p>;
}

// ── LA SOMME DES VENTES ET SON ÉVOLUTION ─────────────────────────────────────
export function SommeGroupe({ somme, membres, public: tous = false }) {
  useLangue();
  const s = lireSomme(somme, membres);
  if (!s) return <section className="ra-bloc" data-ann-somme="pas-assez"><h3>{tr('ra.somme.titre')}</h3><p className="gp-aide">{tr(tous ? 'ra.somme.pasAssezTous' : 'ra.somme.pasAssez')}</p></section>;
  return <section className="ra-bloc" data-ann-somme={s.portee} data-ann-comptes={`${s.comptes}/${s.sur}`}>
    <div className="ra-bloc-tete"><h3>{tr('ra.somme.titre')}</h3><small>{tr('ra.somme.couverture', { n: s.comptes, sur: s.sur })}</small></div>
    <dl className="ra-chiffres">
      <div><dt>{tr('ra.somme.ventes')}</dt><dd data-ann-ventes={s.ventes}>{s.caches ? <small>{tr('pm.auMoins')} </small> : null}{s.ventes === null ? '—' : nombre(s.ventes)}</dd></div>
      <div><dt>{tr('ra.somme.ca')}</dt><dd>{s.caches ? <small>{tr('pm.auMoins')} </small> : null}{s.ca === null ? '—' : monnaie(s.ca, 'EUR', { maximumFractionDigits: 0 })}</dd></div>
    </dl>
    <Courbe cles={s.cles} series={[{ id: 'groupe', nom: tr('ra.somme.serie'), points: s.points }]} mediane={null} metrique="ventes" titre={tr('ra.somme.evolution')} data={{ 'data-ann-courbe': '' }} />
  </section>;
}

export function Banniere({ src, nom, photo, taille = 'xl' }) {
  return <div className="ra-tete-image" data-ann-banniere={src ? 'oui' : 'non'}>{src ? <img className="ra-banniere" src={src} alt="" loading="lazy" /> : <span className="ra-banniere" aria-hidden="true" />}<Logo photo={photo} nom={nom} taille={taille} /></div>;
}

// ── LA FICHE, VUE DE L'ANNUAIRE ──────────────────────────────────────────────
function Fiche({ api, id, prenom, onRetour, onToast, onDemande }) {
  const [f, lire] = useFiche(api, id);
  const [form, setForm] = useState(false), [nom, setNom] = useState(String(prenom || '').slice(0, 40)), [msg, setMsg] = useState(''), [occupe, setOccupe] = useState(false);
  const demander = async (e) => {
    e.preventDefault(); if (nom.trim().length < 2) { setMsg(tr('gp.err.court', { min: 2, max: 40 })); return; }
    setOccupe(true); setMsg('');
    const r = await api({ action: 'ann-demander', groupe: id, nom: nom.trim() });
    setOccupe(false);
    if (!r.ok) { setMsg(r.message || pasSu()); return; }
    setForm(false); onToast(tr('gp.rej.demandeFaite', { nom: r.nom || (f && f.nom) || '' })); onDemande(); lire();
  };
  const retour = <button type="button" className="gp-retour" onClick={onRetour} data-ann-retour=""><Fleche />{tr('ra.titre')}</button>;
  if (f === undefined) return <>{retour}<div className="gp-squelette" role="status" aria-label={tr('gp.lecture')}><span /><span /><span /></div></>;
  if (!f || f === 'non-installe') return <>{retour}<EtatPanne quoi={tr('ra.ceGroupe')} raison={pasSu()} onReessayer={lire} /></>;
  return <article className="ra-fiche" data-ann-fiche={f.id}>{retour}
    <header className="ra-tete"><Banniere src={f.banniere} photo={f.photo} nom={f.nom} />
      <div className="ra-tete-texte"><h2>{f.nom}</h2><p>{tr('ra.sorte.' + f.sorte)} · {tr('gp.a.par', { nom: f.createur })} · {tr('gp.a.membres', { n: f.membres })}</p></div>
      <div className="ra-tete-geste">{f.role ? <span className="gp-puce-role" data-ann-statut="membre">{tr('ra.dedans')}</span> : f.statut === 'attente' ? <span className="gp-puce-role" data-ann-statut="attente">{tr('gp.role.attente')}</span>
        : !form ? <button type="button" className="gp-btn gp-btn-1" onClick={() => setForm(true)} data-ann-demander="">{tr('ra.demander')}</button> : null}</div>
    </header>
    {form && <form className="ra-bloc ra-demande" onSubmit={demander} data-ann-form="">
      <label htmlFor="ra-nom">{tr('gp.creer.moi')}</label>
      <div><input id="ra-nom" value={nom} maxLength={40} onChange={(e) => setNom(e.target.value)} data-ann-nom="" /><button type="submit" className="gp-btn gp-btn-1" disabled={occupe} data-ann-envoyer="">{occupe ? tr('gp.unInstant') : tr('ra.envoyer')}</button></div>
      <p className="gp-aide">{tr('ra.demanderNote', { nom: f.createur })}</p>{msg ? <p className="gp-erreur" role="alert">{msg}</p> : null}
    </form>}
    {f.description || f.lien ? <section className="ra-bloc"><h3>{tr('ra.presentation')}</h3>{f.description ? <p className="ra-texte">{f.description}</p> : null}<LienCreateur lien={f.lien} partenaire={f.partenaire} /></section> : null}
    <SommeGroupe somme={f.somme} membres={f.membres} public={!f.role} />
  </article>;
}

// ── LA LISTE ─────────────────────────────────────────────────────────────────
export default function Annuaire({ api, prenom = '', onRetour, onToast, onDemande = () => {} }) {
  useLangue();
  const [q, setQ] = useState(''), [sorte, setSorte] = useState(''), [page, setPage] = useState(0), [lu, setLu] = useState(undefined), [ouvert, setOuvert] = useState(null);
  const seq = useRef(0);
  const lire = useCallback(async () => { const n = ++seq.current; const r = await api({ action: 'ann-liste', recherche: q.trim(), sorte, page }); if (n !== seq.current) return; setLu(r.ok ? r : r.erreur === 'non-installe' ? 'non-installe' : null); }, [api, q, sorte, page]);
  useEffect(() => { const t = setTimeout(lire, 220); return () => clearTimeout(t); }, [lire]);
  if (ouvert) return <div className="ra" data-ann="fiche"><Fiche api={api} id={ouvert} prenom={prenom} onRetour={() => { setOuvert(null); lire(); }} onToast={onToast} onDemande={onDemande} /></div>;
  return <div className="ra" data-ann={lu === undefined ? 'charge' : lu === null ? 'pas-su' : lu === 'non-installe' ? 'non-installe' : 'lu'}>
    <button type="button" className="gp-retour" onClick={onRetour} data-ann-fermer=""><Fleche />{tr('cs.o.groupes')}</button>
    {lu === 'non-installe' ? <div className="gp-vide-bloc"><b>{tr('ra.bientot')}</b><p>{tr('ra.bientotSous')}</p></div>
      : lu === null ? <EtatPanne quoi={tr('ra.titre')} raison={pasSu()} onReessayer={lire} /> : <>
      <div className="ra-outils">
        <label className="gp-recherche"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M13 13l4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          <span className="gp-sr">{tr('ra.chercher')}</span><input type="search" value={q} maxLength={40} autoComplete="off" placeholder={tr('ra.chercher')} onChange={(e) => { setQ(e.target.value); setPage(0); }} data-ann-chercher="" /></label>
        <div className="gp-segments" role="radiogroup" aria-label={tr('ra.filtre')}>{['', ...SORTES].map((k) => <button key={k || 'tous'} type="button" role="radio" aria-checked={sorte === k} className={'gp-seg' + (sorte === k ? ' pris' : '')} onClick={() => { setSorte(k); setPage(0); }} data-ann-sorte={k || 'tous'}>{tr(k ? 'ra.sorte.' + k : 'ra.sorte.tous')}</button>)}</div>
      </div>
      {lu === undefined ? <div className="gp-squelette" role="status" aria-label={tr('gp.lecture')}><span /><span /><span /></div>
        : lu.lignes.length === 0 ? <div className="gp-vide-bloc" data-ann-vide=""><b>{tr(q.trim() || sorte ? 'ra.aucunTrouve' : 'ra.aucun')}</b></div>
        : <ul className="ra-grille">{lu.lignes.map((g) => <li key={g.id}><button type="button" className="ra-carte" onClick={() => setOuvert(g.id)} data-ann-groupe={g.id}>
          <Logo photo={g.photo} nom={g.nom} taille="l" /><span className="ra-carte-texte"><b>{g.nom}</b><small>{tr('ra.sorte.' + g.sorte)} · {tr('gp.a.membres', { n: g.membres })}</small><span>{g.description}</span></span>
          {g.a_moi || g.statut ? <span className="gp-puce-role">{tr(g.a_moi ? 'gp.role.proprietaire' : g.statut === 'attente' ? 'gp.role.attente' : 'ra.dedans')}</span> : null}</button></li>)}</ul>}
      {lu && lu.total > lu.taille ? <nav className="gp-pagination" aria-label={tr('gp.m.pagination')}><button type="button" className="gp-btn gp-btn-2 gp-petit" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>{tr('gp.m.precedent')}</button>
        <button type="button" className="gp-btn gp-btn-2 gp-petit" disabled={(page + 1) * lu.taille >= lu.total} onClick={() => setPage((p) => p + 1)}>{tr('gp.m.suivant')}</button></nav> : null}
    </>}
  </div>;
}

// ── LE PROPRIÉTAIRE RÈGLE SA FICHE (dans une feuille de GroupesPro) ──────────
export function ReglerFiche({ api, g, fiche, onFait, onMsg }) {
  useLangue();
  const [v, setV] = useState({ annuaire: fiche.annuaire, sorte: fiche.sorte, lien: fiche.lien, partenaire: fiche.partenaire, photo: fiche.chemins.photo, banniere: fiche.chemins.banniere });
  const [vues, setVues] = useState({ photo: fiche.photo, banniere: fiche.banniere }), [msg, setMsg] = useState(''), [occupe, setOccupe] = useState('');
  const l = lireLien(v.lien);
  const image = (sorte, w, h) => async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    setMsg(''); setOccupe(sorte);
    const d = await recadrer(f, w, h);
    const r = d ? await api({ action: 'ann-image', groupe: g.id, sorte, image: d }) : { ok: false, message: tr('ra.imageKo') };
    setOccupe('');
    if (!r.ok) { setMsg(r.message || pasSu()); return; }
    setV((x) => ({ ...x, [sorte]: r.chemin })); setVues((x) => ({ ...x, [sorte]: d }));
  };
  const enregistrer = async () => {
    if (!l.ok) { setMsg(tr('ra.lienKo')); return; }
    setOccupe('tout'); setMsg('');
    const r = await api({ action: 'ann-ranger', groupe: g.id, ...v, lien: l.url, partenaire: v.partenaire || l.partenaire });
    setOccupe('');
    if (!r.ok) { setMsg(r.message || pasSu()); return; }
    onFait(tr('gp.reg.enregistre'));
  };
  const Choisir = ({ sorte, w, h }) => <label className="gp-btn gp-btn-2 ra-choisir">{occupe === sorte ? tr('gp.unInstant') : tr(vues[sorte] ? 'ra.changer' : 'ra.ajouter', { quoi: tr('ra.' + sorte) })}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={image(sorte, w, h)} disabled={!!occupe} data-ann-image={sorte} /></label>;
  return <div className="ra-regler" data-ann-regler={g.id}>
    <Banniere src={vues.banniere} photo={vues.photo} nom={g.nom} />
    <div className="gp-rangee-btn"><Choisir sorte="photo" w={512} h={512} /><Choisir sorte="banniere" w={1600} h={400} />
      {vues.photo || vues.banniere ? <button type="button" className="gp-btn gp-btn-3" onClick={() => { setV((x) => ({ ...x, photo: '', banniere: '' })); setVues({ photo: '', banniere: '' }); }} data-ann-images-retirer="">{tr('gp.retirer')}</button> : null}</div>
    <div className="gp-segments" role="radiogroup" aria-label={tr('ra.filtre')}>{SORTES.map((k) => <button key={k} type="button" role="radio" aria-checked={v.sorte === k} className={'gp-seg' + (v.sorte === k ? ' pris' : '')} onClick={() => setV({ ...v, sorte: k })} data-ann-regler-sorte={k}>{tr('ra.sorte.' + k)}</button>)}</div>
    <div className={'gp-champ' + (l.ok ? '' : ' gp-champ-ko')}><div className="gp-champ-tete"><label htmlFor="ra-lien">{tr('ra.lien.champ')}</label></div>
      <input id="ra-lien" type="url" inputMode="url" value={v.lien} maxLength={300} placeholder="https://" onChange={(e) => setV({ ...v, lien: e.target.value })} aria-invalid={l.ok ? undefined : 'true'} data-ann-lien-champ="" /></div>
    {!l.vide ? <label className="gp-bascule"><span><b>{tr('ra.lien.remunere')}</b><small>{tr('ra.lien.remunereAide')}</small></span><Interrupteur actif={v.partenaire || l.partenaire} disabled={l.partenaire} onChange={(oui) => setV({ ...v, partenaire: oui })} attrs={{ 'data-ann-remunere': '' }} /></label> : null}
    <label className="gp-bascule"><span><b>{tr('ra.visible.t')}</b><small>{tr('ra.visible.d')}</small></span><Interrupteur actif={v.annuaire} onChange={(oui) => setV({ ...v, annuaire: oui })} attrs={{ 'data-ann-visible': v.annuaire ? 'oui' : 'non' }} /></label>
    {msg ? <p className="gp-erreur gp-erreur-bloc" role="alert">{msg}</p> : null}
    <button type="button" className="gp-btn gp-btn-1 gp-btn-large" disabled={!!occupe} onClick={enregistrer} data-ann-enregistrer="">{occupe === 'tout' ? tr('gp.unInstant') : tr('gp.enregistrer')}</button>
  </div>;
}
