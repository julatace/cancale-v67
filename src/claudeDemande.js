// ── (28 déc., lot v18-mcp) LA DEMANDE DE CLAUDE dans l'adresse : `https://vrm.center/?claude=<demande>` ──────────────────────
// Posée par api/_lib/claude-acces.js (`autoriser`) quand Claude veut se brancher. Retirée de l'adresse aussitôt (elle ne part ni
// dans l'historique ni dans un lien copié), gardée dans CET onglet le temps de se connecter (sessionStorage, 15 min : la durée
// de la demande signée). L'écran d'accord (src/BrancherClaude.jsx) la lit ; rien ne s'accorde sans SON toucher.
const CLE = 'vrm_claude_demande';
const FORME = /^vrmd_[A-Za-z0-9_-]{10,3000}\.[A-Za-z0-9_-]{20,100}$/;
const DUREE = 15 * 60000;
let demande = null;
const ecoutes = new Set();

export function capterDemandeClaude(loc = typeof window !== 'undefined' ? window.location : null) {
  if (!loc) return null;
  try {
    const q = new URLSearchParams(loc.search || '');
    const d = q.get('claude');
    if (d != null) {
      q.delete('claude');
      const reste = q.toString();
      try { window.history.replaceState(window.history.state, '', loc.pathname + (reste ? '?' + reste : '') + (loc.hash || '')); } catch (_) {}
      if (FORME.test(d)) { demande = d; try { sessionStorage.setItem(CLE, JSON.stringify({ d, at: Date.now() })); } catch (_) {} return demande; }
    }
    const g = JSON.parse(sessionStorage.getItem(CLE) || 'null');
    if (g && FORME.test(String(g.d || '')) && Date.now() - Number(g.at || 0) < DUREE) demande = String(g.d);
    else if (g) sessionStorage.removeItem(CLE);
  } catch (_) {}
  return demande;
}
export const demandeClaude = () => demande;
export function oublierDemandeClaude() {
  demande = null;
  try { sessionStorage.removeItem(CLE); } catch (_) {}
  ecoutes.forEach((f) => { try { f(); } catch (_) {} });
}
export const ecouterDemandeClaude = (f) => { ecoutes.add(f); return () => ecoutes.delete(f); };

capterDemandeClaude();
