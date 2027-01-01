// « Télécharger mes annonces » — Paramètres → Plateformes → Mes comptes (12 nov., sécurité des comptes).
// Un bouton par compte Vinted ⇒ un zip fait dans le navigateur (src/copieAnnonces.js).
// Lecture seule : rien n'est écrit, rien n'est envoyé à un serveur.
import { nomSecable } from './nomSecable.jsx';   // (1er janv.) un pseudo long se lit en entier, replié à ses « _ »
import React from 'react';
import { Bouton, C, SUPABASE_URL, fetchHarvest, load, sbAuth, telechargerFichier } from './App.jsx';
import { zipStocke } from './exportDonnees.js';
import { partagerOuTelecharger } from './exportComptableZip.js';
import { annoncesDuCompte, fichiersCopie, nomZipCopie, avecPhotosEnregistrees } from './copieAnnonces.js';
import { lirePhotosEnregistrees } from './photosAnnonce.js';
import { tr } from './i18n/index.js';

const PARALLELE = 4;
async function lirePhoto(url) {
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const t = ctl ? setTimeout(() => ctl.abort(), 15000) : null;
  try {
    const r = await fetch(url, { mode: 'cors', credentials: 'omit', ...(ctl ? { signal: ctl.signal } : {}) });
    if (!r.ok) return null;
    return new Uint8Array(await r.arrayBuffer());
  } catch (_) { return null; } finally { if (t) clearTimeout(t); }
}

function LigneCompte({ compte }) {
  const uid = String(compte.vinted_user_id || '');
  const nom = compte.login || uid;
  const [etat, setEtat] = React.useState({ t: 'pret' });
  const enCours = etat.t === 'lecture' || etat.t === 'photos' || etat.t === 'zip';
  const lancer = async () => {
    if (enCours) return;
    setEtat({ t: 'lecture' });
    const dressing = await fetchHarvest(uid, 'listings');
    if (!dressing || !Array.isArray(dressing.items)) { setEtat({ t: 'passu' }); return; }
    let fiches = {}; try { fiches = load('vinted_annonce_numeros', {}) || {}; } catch (_) { fiches = {}; }
    let annonces = annoncesDuCompte(dressing, fiches);
    if (!annonces.length) { setEtat({ t: 'vide' }); return; }
    // (28 déc., v18-ebay — « photos manquantes dans l'export ZIP ») Le dressing rangé ne garde que la couverture : les autres
    // photos sont lues dans l'annonce ENREGISTRÉE (projetée, src/photosAnnonce.js). Une lecture ratée ⇒ la couverture, comme avant.
    const lire = async (q) => { try { const r = await fetch(`${SUPABASE_URL}/rest/v1/${q}`, { headers: sbAuth() }); if (!r.ok) return null; const j = await r.json(); return Array.isArray(j) ? j : null; } catch (_) { return null; } };
    const enreg = await lirePhotosEnregistrees(annonces.filter((a) => a.photos.length < 2).map((a) => ({ id: a.id, uid })), lire);
    annonces = avecPhotosEnregistrees(annonces, enreg);
    const urls = [...new Set(annonces.flatMap((a) => a.photos))];
    const photos = new Map(); let fait = 0;
    setEtat({ t: 'photos', fait, total: urls.length });
    const file = urls.slice();
    await Promise.all(Array.from({ length: Math.min(PARALLELE, file.length) }, async () => {
      while (file.length) { const u = file.shift(); const o = await lirePhoto(u); if (o) photos.set(u, o); fait++; setEtat({ t: 'photos', fait, total: urls.length }); }
    }));
    setEtat({ t: 'zip' });
    const quand = new Date();
    const { fichiers, resume } = fichiersCopie({ login: nom, annonces, photos, quand, lu: dressing._vrmLu || null });
    const octets = zipStocke(fichiers, quand);
    const r = await partagerOuTelecharger(octets, nomZipCopie(nom, quand), { telecharger: telechargerFichier });
    setEtat(r === 'annule' ? { t: 'pret' } : { t: 'fini', resume });
  };
  const dit = etat.t === 'lecture' ? tr('pp17.cp.lecture')
    : etat.t === 'photos' ? tr('pp17.cp.photos', { fait: etat.fait, total: etat.total })
    : etat.t === 'zip' ? tr('pp17.cp.zip')
    : etat.t === 'passu' ? tr('pp17.cp.passu')
    : etat.t === 'vide' ? tr('pp17.cp.vide')
    : etat.t === 'fini' ? tr('pp17.cp.fini', { a: etat.resume.annonces, p: etat.resume.photos }) + (etat.resume.photosManquees ? tr('pp17.cp.manquees', { n: etat.resume.photosManquees }) : '')
    : '';
  return (
    <div data-copie-compte={uid} data-copie-etat={etat.t} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: `1px solid ${C.border}` }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 15, fontWeight: 600, color: C.text, overflowWrap: 'anywhere' }}>{nomSecable(nom)}</div>
        {dit ? <div role="status" style={{ fontSize: 13, color: etat.t === 'passu' ? C.warn : C.muted }}>{dit}</div> : null}
      </div>
      <Bouton variante="secondaire" occupe={enCours} disabled={enCours} onClick={lancer} data-copie-telecharger={uid} style={{ minHeight: 44 }}>{tr('pp17.cp.telecharger')}</Bouton>
    </div>
  );
}

export default function CopieAnnonces({ comptes = [] }) {
  const liste = (Array.isArray(comptes) ? comptes : []).filter((c) => c && /^\d{1,20}$/.test(String(c.vinted_user_id || '')));
  return (
    <div data-copie-annonces={liste.length}>
      <p style={{ margin: '0 0 8px', fontSize: 13, lineHeight: 1.45, color: C.muted }}>{tr('pp17.cp.intro')}</p>
      {liste.length ? liste.map((c) => <LigneCompte key={c.vinted_user_id} compte={c}/>) : <p style={{ fontSize: 13, color: C.muted }}>{tr('pp17.cp.aucunCompte')}</p>}
    </div>
  );
}
