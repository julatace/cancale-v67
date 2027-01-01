// ═══════════════════════════════════════════════════════════════════════════
// « ÉDITER LES ANNONCES » — LA FEUILLE DE VINTEX, DANS VRM (7 déc., extension 5.569 `modifannonce`)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « tu fais tout comme Vintex, tu ajoutes juste le délai aléatoire ». Ouverte depuis « Modifier les articles » des
// annonces cochées. En haut : Champ + Action + texte + « Appliquer à tout ». Dessous, par article : titre, description,
// prix, Taille (la grille que Vinted a servie pour SA catégorie ; pas lue ⇒ pas de menu, jamais devinée). « Annuler » /
// « Enregistrer » : SON « Enregistrer » dépose UNE commande `modifier` par article changé (la file « À distance »), au nom
// du compte de CHAQUE annonce, par la porte (`peutAgir`) ; l'extension la fait par les requêtes de la page vinted.fr, une
// à la fois, avec ses délais au hasard, et dit « fait » seulement relu chez Vinted. Avant → après est montré sur chaque
// article changé. Une annonce dont le compte n'est pas ouvert reste en lecture, avec la raison.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Feuille, Bouton } from '../natif/index.js';
import { useFaitsAgir, agirMaintenant, envoyerGeste } from './porte.js';
import { texteRaison, IssueOuSuivi } from './Agir.jsx';
import { bilanSerie } from './issueSerie.js';   // (11 déc., recherche-historique) l'issue de CHAQUE article, « fait » seulement relu
import { CHAMPS_EDITION, ACTIONS_EDITION, appliquerATout, changementsDe, lireFichesModif, lireGrilles, lireFichesPlus, lireCouleursVinted, TITRE_MAX, DESCRIPTION_MAX } from '../modifierAnnonces.js';
import { useOrdinateur } from '../natif/Coque.jsx';
import { lireFeuillesVinted } from '../publier/categoriesVinted.js';
import { ArticleTiroir } from './ModifierTiroir.jsx';   // (26 déc.) à l'ordinateur : le tiroir de droite ; le téléphone garde sa feuille

const eur = (n) => (n == null || !Number.isFinite(Number(n)) ? '—' : Number(n).toLocaleString(localeCourante(), { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2 }));
// (7 déc., banc modifier-annonces) Les champs au dessin des champs de VRM (`--g-champ-*`, creusés) avec un filet `--n-bord` : la nuit,
// un fond `--n-carte` dans une carte `--n-carte` les rendait invisibles. 44 px au doigt (cibles, §7).
const champStyle = { fontSize: 16, width: '100%', minWidth: 0, minHeight: 44, boxSizing: 'border-box', padding: '10px 12px', borderRadius: 12, border: '1px solid var(--n-bord, rgba(60,60,67,0.29))',
  background: 'var(--g-champ-fond, var(--n-carte-2, #f2f2f7))', boxShadow: 'var(--g-champ-ombre, none)', color: 'var(--n-encre, #1d1d1f)', fontFamily: 'inherit', margin: 0 };
const libelleStyle = { display: 'block', marginBottom: 6 };
const cleA = (a) => String(a.uid) + ':' + String(a.id);

export default function ModifierAnnonces({ annonces = [], onFermer }) {
  useFaitsAgir();
  const l = (annonces || []).filter((a) => a && /^\d{4,15}$/.test(String(a.id))).slice(0, 60);
  const [fiches, setFiches] = React.useState(undefined);   // undefined : en cours · null : pas su · {}
  const [grilles, setGrilles] = React.useState({});
  const ordinateur = useOrdinateur();
  const [plus, setPlus] = React.useState(null);       // photos et couleurs lues (ordinateur seul)
  const [couleurs, setCouleurs] = React.useState(null);
  const [feuilles, setFeuilles] = React.useState(null);
  const initial = React.useMemo(() => {
    const o = {};
    for (const a of l) { const f = fiches && fiches[String(a.id)]; o[cleA(a)] = { titre: a.titre || '', description: f && typeof f.description === 'string' ? f.description : null, prix: a.prix != null ? String(a.prix).replace('.', ',') : '', taille: (f && f.taille) || '', couleurs: (plus && plus[String(a.id)] && plus[String(a.id)].couleurs) || null, retirer: null }; }
    return o;
  }, [fiches, plus, l.map(cleA).join('|')]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [valeurs, setValeurs] = React.useState({});
  // Les photos et les couleurs arrivent après le texte : ce qu'il a déjà tapé reste.
  const initialAvant = React.useRef(null);
  React.useEffect(() => {
    const av = initialAvant.current; initialAvant.current = initial;
    setValeurs((o) => { const n = {}; for (const [k, v] of Object.entries(initial)) { const c = o[k], i0 = av && av[k]; n[k] = { ...v }; if (c && i0) for (const q of Object.keys(v)) if (c[q] !== i0[q]) n[k][q] = c[q]; } return n; });
  }, [initial]);
  React.useEffect(() => {
    if (!ordinateur) return undefined;
    let vivant = true;
    const pose = (f) => (v) => { if (vivant) f(v); };
    lireFichesPlus(l.map((a) => a.id)).then(pose(setPlus)); lireCouleursVinted().then(pose(setCouleurs)); lireFeuillesVinted().then(pose(setFeuilles), () => {});
    return () => { vivant = false; };
  }, [ordinateur, l.map(cleA).join('|')]);   // eslint-disable-line react-hooks/exhaustive-deps
  // L'article reste visible derrière, entouré : la racine dit que le tiroir est ouvert, la liste amène sa rangée à l'écran.
  React.useEffect(() => {
    if (!ordinateur || !l.length) return undefined;
    const h = document.documentElement; h.setAttribute('data-vrm-modif', '');
    const id = CSS.escape(String(l[0].id));
    // La sélection est vidée quand la feuille s'ouvre : la rangée est marquée ici (identifiant d'annonce, jamais un titre).
    const rangs = l.map((a) => document.querySelector(`.vrm-main [data-tt-ligne][data-eg-article="vinted#${CSS.escape(String(a.id))}"]`)).filter(Boolean);
    rangs.forEach((r) => r.setAttribute('data-vmo-ouverte', ''));
    const el = document.querySelector(`.vrm-main [data-tt-ligne][data-eg-article="vinted#${id}"], .vrm-main [data-eg-article="vinted#${id}"]`);
    if (el) { try { el.scrollIntoView({ block: 'center' }); } catch (_) {} }
    return () => { h.removeAttribute('data-vrm-modif'); rangs.forEach((r) => r.removeAttribute('data-vmo-ouverte')); };
  }, [ordinateur]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    let vivant = true;
    (async () => {
      const f = await lireFichesModif(l.map((a) => a.id));
      if (!vivant) return; setFiches(f);
      const cats = f ? Object.values(f).map((x) => x && x.catalogId).filter(Boolean) : [];
      const g = cats.length ? await lireGrilles(cats) : {};
      if (vivant) setGrilles(g || {});
    })();
    return () => { vivant = false; };
  }, [l.map(cleA).join('|')]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [champ, setChamp] = React.useState('titre');
  const [action, setAction] = React.useState('prefixe');
  const [texte, setTexte] = React.useState('');
  const [enCours, setEnCours] = React.useState(false);
  const [issue, setIssue] = React.useState(null);
  const [vues, setVues] = React.useState({});
  const lignes = l.map((a) => {
    const k = cleA(a), f = fiches && fiches[String(a.id)];
    const grille = f && f.catalogId ? grilles[f.catalogId] || null : null;
    const ini = initial[k] || {}, cur = valeurs[k] || ini;
    const v = agirMaintenant('vinted', a.uid, 'modifier', 'file');
    const ch = changementsDe({ ...ini, prix: a.prix }, cur, grille);
    const cat = (f && f.catalogId) || a.categorieId || '';
    const feuille = cat && Array.isArray(feuilles) ? feuilles.find((x) => x.id === String(cat)) : null;
    return { a, k, grille, ini, cur, v, ch, chemin: feuille ? feuille.chemin : '' };
  });
  const partent = lignes.filter((x) => x.v.ok && x.ch.args && !x.ch.erreur);
  const fautes = lignes.filter((x) => x.ch.erreur);
  const poser = (k, quoi, val) => { setValeurs((o) => ({ ...o, [k]: { ...(o[k] || initial[k] || {}), [quoi]: val } })); setIssue(null); };
  const toutAppliquer = () => { setValeurs((o) => appliquerATout(Object.keys(o).length ? o : initial, champ, action, texte)); setIssue(null); };
  // (31 déc., revue n° 31) CE QUI VA PARTIR, avant « Enregistrer » : combien d'annonces, sur combien de comptes, et le prix total avant → après des
  // seules annonces dont le prix change (les deux prix lus). Rien ne part ⇒ rien.
  const resume = (() => {
    if (l.length < 2 || !partent.length) return '';
    const P = partent.filter((x) => x.ch.args.prix != null && Number(x.a.prix) > 0), s = (f) => P.reduce((t, x) => t + Math.round(Number(f(x)) * 100), 0) / 100;
    return [tr('modif.r.annonces', { n: partent.length }), tr('modif.r.comptes', { n: new Set(partent.map((x) => String(x.a.uid))).size }), P.length ? tr('modif.r.prix', { a: eur(s((x) => x.a.prix)), b: eur(s((x) => x.ch.args.prix)) }) : ''].filter(Boolean).join(' · ');
  })();
  const enregistrer = async () => {
    if (!partent.length || enCours) return;
    setEnCours(true);
    let n = 0, refus = 0, deja = 0, verdict = null;
    const parArticle = [];
    for (const x of partent) {
      const args = { id: String(x.a.id), prixAvant: Number(x.a.prix), ...x.ch.args };
      const r = await envoyerGeste({ site: 'vinted', compte: String(x.a.uid), geste: 'modifier', distGeste: 'modifier', args, confirme: true, num: x.a.numero || '' });
      parArticle.push({ cle: x.k, ...r });
      if (r.ok) n++; else if (r.raison === 'deja') deja++; else { refus++; if (!verdict && r.verdict) verdict = r.verdict; }
    }
    setEnCours(false); setIssue({ n, refus, deja, verdict, parArticle });
  };
  const sansPrix = lignes.filter((x) => !(Number(x.a.prix) > 0)).length;
  const raison = fautes.length ? tr('modif.faute', { n: fautes.length }) : !partent.length ? tr('modif.rien') : '';
  // (7 déc., banc modifier-annonces) Le bilan de SON « Enregistrer » est dit dans le pied, à côté de « Terminé » (en haut de la
  // feuille, il était hors de vue) ; après l'envoi, les champs sont figés (ce qui est parti est ce qui est montré).
  const seul = ordinateur && l.length === 1;
  const apresNoeud = ({ a, ini, ch, grille, cur }) => (ch.args ? <div style={{ fontSize: 13 }} className="vrm-modif-apres" data-modif-avant-apres={a.id}>
    {ch.args.prix != null ? <div>{tr('modif.champ.prix')} : {eur(a.prix)} → {eur(ch.args.prix)}</div> : null}
    {ch.args.titre != null ? <div>{tr('modif.champ.titre')} : « {ini.titre || '—'} » → « {ch.args.titre} »</div> : null}
    {ch.args.description != null ? <div>{tr('modif.descChangee')}</div> : null}
    {ch.args.taille != null ? <div>{tr('modif.taille')} : {((grille || []).find((o) => String(o.id) === String(ini.taille)) || {}).t || '—'} → {((grille || []).find((o) => Number(o.id) === ch.args.taille) || {}).t}</div> : null}
    {ch.args.couleurs ? <div>{tr('modif.couleur')} : {[ini.couleurs, ch.args.couleurs].map((x) => (x || []).map((c) => ((couleurs || []).find((o) => o.id === c) || {}).t || '—').join(', ')).join(' → ')}</div> : null}
    {ch.args.retirerPhoto ? <div>{tr('modif.photoRetiree', { n: (((plus || {})[String(a.id)] || {}).photos || []).findIndex((p) => p.id === String(cur.retirer)) + 1 })}</div> : null}
  </div> : null);
  return (
    <Feuille ouverte onFermer={onFermer} detente="pleine" titre={tr(seul ? 'modif.titreUn' : 'modif.titre')} className={ordinateur ? 'vrm-modif-tiroir' : ''} attrs={{ 'data-modif-annonces': l.length }}
      pied={issue ? <div style={{ display: 'grid', gap: 8 }}>
          {/* (29 déc., revue) Parti ⇒ le bilan seul (il dit déjà ce qui est parti : « Envoyé : n » à côté écrivait le même nombre deux fois). */}
          {issue.n ? null : <p className="vrm-agir-feuille-p" style={{ margin: 0, textAlign: 'center' }} role="status" data-modif-issue={issue.n}>{issue.deja ? tr('agir.envoi.deja') : texteRaison(issue.verdict) || tr('agir.envoi.base')}</p>}
          {(() => { const b = bilanSerie(issue.parArticle, vues); return <p className="vrm-agir-feuille-p" style={{ margin: 0, textAlign: 'center' }} role="status" aria-live="polite" data-rh-bilan="" data-rh-fait={b.fait} data-rh-refuse={b.refuse} data-rh-attente={b.attente} data-rh-passu={b.passu} {...(issue.n ? { 'data-modif-issue': issue.n } : {})}>{tr('rhs.serie.bilan', { fait: String(b.fait), refuse: String(b.refuse), attente: String(b.attente + b.passu) })}</p>; })()}
          <Bouton variante="plein" onClick={onFermer} attrs={{ 'data-modif-fini': '' }}>{tr('modif.fini')}</Bouton>
        </div>
        : <div style={{ display: 'grid', gap: 8 }}>{resume ? <p style={{ margin: 0, fontSize: 13, textAlign: 'center', color: 'var(--n-encre-2, #6e6e73)', fontVariantNumeric: 'tabular-nums' }} aria-live="polite" data-modif-resume={partent.length}>{resume}</p> : null}
          <div style={{ display: 'grid', gridTemplateColumns: 'auto minmax(0, 1fr)', gap: 8, alignItems: 'start' }} data-modif-pied="">
            <Bouton variante="discret" onClick={onFermer} attrs={{ 'data-modif-annuler': '' }}>{tr('modif.annuler')}</Bouton>
            <Bouton variante="plein" chargement={enCours} indisponible={!!raison} raison={raison} onClick={enregistrer} attrs={{ 'data-modif-go': String(partent.length) }}>{seul ? tr('modif.enregistrerUn') : tr('modif.enregistrer', { n: partent.length })}</Bouton>
          </div></div>}>
      {seul ? null : <p className="vrm-agir-feuille-p vrm-modif-sous">{ordinateur ? tr('modif.tous') : tr('modif.sous', { n: l.length })}</p>}
      {seul ? null : <div className="vrm-modif-tout" data-modif-tout="" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '0 var(--n-marge, 16px) 12px', alignItems: 'flex-end' }}>
        <label style={{ minWidth: 0, flex: '1 1 140px' }}><span className="n-champ-libelle" style={libelleStyle}>{tr('modif.champ')}</span>
          <select value={champ} onChange={(e) => { setChamp(e.target.value); if (e.target.value === 'prix') setAction('remplacer'); }} style={champStyle} data-modif-champ="">
            {CHAMPS_EDITION.map((c) => <option key={c} value={c}>{tr('modif.champ.' + c)}</option>)}
          </select></label>
        <label style={{ minWidth: 0, flex: '1 1 140px' }}><span className="n-champ-libelle" style={libelleStyle}>{tr('modif.action')}</span>
          <select value={action} onChange={(e) => setAction(e.target.value)} style={champStyle} data-modif-action="">
            {ACTIONS_EDITION.map((x) => <option key={x} value={x} disabled={champ === 'prix' && x !== 'remplacer'}>{tr('modif.action.' + x)}</option>)}
          </select></label>
        <label style={{ minWidth: 0, flex: '1 1 140px' }}><span className="n-champ-libelle" style={libelleStyle}>{tr('modif.texte')}</span>
          <input value={texte} onChange={(e) => setTexte(e.target.value)} inputMode={champ === 'prix' ? 'decimal' : 'text'} style={champStyle} data-modif-texte="" aria-label={tr('modif.texte')}/></label>
        <Bouton variante="teinte" onClick={toutAppliquer} indisponible={!texte.trim() || (champ === 'description' && action !== 'remplacer' && !fiches)} raison={champ === 'description' && action !== 'remplacer' && !fiches ? tr('modif.fichesPasSu') : undefined} attrs={{ 'data-modif-appliquer': '' }}>{tr('modif.appliquer')}</Bouton>
      </div>}
      {fiches === null ? <p className="vrm-agir-feuille-p" role="status" data-modif-fiches="pas-su">{tr('modif.fichesPasSu')}</p> : null}
      {sansPrix ? <p className="vrm-agir-feuille-p" data-modif-sans-prix={sansPrix}>{tr('modif.sansPrix', { n: sansPrix })}</p> : null}
      {ordinateur ? <div className="vmo-articles">{lignes.map((x) => { const { a, k, grille, ini, cur, v, ch } = x; const d = issue && issue.parArticle ? issue.parArticle.find((y) => y.cle === k) : null;
        return <article key={x.k} className="vmo-article vrm-modif-article" data-modif-article={a.id} data-agir={v.ok ? 'ok' : 'lecture'}>
          <header className="vmo-qui">{!seul && a.photo ? <img src={a.photo} alt="" width={36} height={36}/> : null}<span className="vmo-qui-t">{a.numero ? <b className="vmo-num">N°{a.numero}</b> : null}<span>{a.compte || ''}</span></span>{!v.ok ? <span className="vmo-lecture" data-modif-lecture="">{texteRaison(v)}</span> : null}</header>
          <ArticleTiroir a={a} ini={ini} cur={cur} grille={grille} plus={plus && plus[String(a.id)]} couleurs={couleurs} chemin={x.chemin} fige={!v.ok || !!issue} retraitSu={ordinateur && agirMaintenant('vinted', a.uid, 'retirerPhoto', 'file').ok} descInconnue={fiches !== undefined && !ini.description} poser={(q, val) => poser(k, q, val)}
            enfants={<>{apresNoeud(x)}{ch.erreur ? <div role="alert" className="vmo-faute" data-modif-faute={ch.erreur}>{tr('modif.faute.' + ch.erreur)}</div> : null}{d ? <div data-rh-article={k}><IssueOuSuivi issue={d} onVue={(vu) => setVues((o) => (o[k] === vu ? o : { ...o, [k]: vu }))}/></div> : null}</>}/>
        </article>; })}</div> : null}
      {ordinateur ? null : <div style={{ display: 'grid', gap: 12, margin: '0 var(--n-marge, 16px) 16px' }}>
        {lignes.map(({ a, k, grille, ini, cur, v, ch }) => (
          <div key={cleA(a)} className="vrm-modif-article" data-modif-article={a.id} data-agir={v.ok ? 'ok' : 'lecture'} style={{ border: '1px solid var(--n-bord, rgba(60,60,67,0.29))', borderRadius: 14, padding: 12, display: 'grid', gap: 8, background: 'var(--n-carte, #fff)', minWidth: 0 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              {a.photo ? <img src={a.photo} alt="" width={44} height={44} style={{ borderRadius: 8, objectFit: 'cover', flex: '0 0 auto' }}/> : null}
              <div style={{ minWidth: 0, fontSize: 13, color: 'var(--n-encre-2, #6e6e73)' }}>{[a.numero ? 'N°' + a.numero : '', a.compte || ''].filter(Boolean).join(' · ')}{!v.ok ? <div data-modif-lecture="">{texteRaison(v)}</div> : null}</div>
            </div>
            <input value={cur.titre || ''} maxLength={TITRE_MAX} disabled={!v.ok || !!issue} onChange={(e) => poser(k, 'titre', e.target.value)} style={champStyle} aria-label={tr('modif.champ.titre')} data-modif-titre={a.id}/>
            <textarea value={cur.description || ''} maxLength={DESCRIPTION_MAX} rows={3} disabled={!v.ok || !!issue} placeholder={fiches !== undefined && !ini.description ? tr('modif.descInconnue') : ''} onChange={(e) => poser(k, 'description', e.target.value)} style={{ ...champStyle, resize: 'vertical' }} aria-label={tr('modif.champ.description')} data-modif-description={a.id}/>
            <div style={{ display: 'flex', gap: 8 }}>
              <input value={cur.prix || ''} inputMode="decimal" disabled={!v.ok || !!issue || !(Number(a.prix) > 0)} onChange={(e) => poser(k, 'prix', e.target.value.replace(/[^\d,.]/g, '').slice(0, 9))} style={{ ...champStyle, flex: 1 }} aria-label={tr('modif.champ.prix')} data-modif-prix={a.id}/>
              {grille && grille.length ? (
                <select value={cur.taille || ''} disabled={!v.ok || !!issue} onChange={(e) => poser(k, 'taille', e.target.value)} style={{ ...champStyle, flex: 1 }} aria-label={tr('modif.taille')} data-modif-taille={a.id}>
                  {!ini.taille ? <option value="">{tr('modif.taille')}</option> : null}
                  {grille.map((o) => <option key={o.id} value={String(o.id)}>{o.t}</option>)}
                </select>
              ) : <span style={{ flex: 1, alignSelf: 'center', fontSize: 13, color: 'var(--n-encre-2, #6e6e73)' }} data-modif-taille-absente={a.id}>{tr('modif.tailleInconnue')}</span>}
            </div>
            {apresNoeud({ a, ini, ch, grille, cur })}
            {ch.erreur ? <div role="alert" style={{ fontSize: 13 }} data-modif-faute={ch.erreur}>{tr('modif.faute.' + ch.erreur)}</div> : null}
            {(() => { const d = issue && issue.parArticle ? issue.parArticle.find((x) => x.cle === k) : null;
              return d ? <div data-rh-article={k}><IssueOuSuivi issue={d} onVue={(vu) => setVues((o) => (o[k] === vu ? o : { ...o, [k]: vu }))}/></div> : null; })()}
          </div>
        ))}
      </div>}
    </Feuille>
  );
}
