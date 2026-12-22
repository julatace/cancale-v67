// (21 déc., demos-anim) Le relais de `?demo-video=<id>` (src/main.jsx) : main.jsx n'importe que CE fichier, et lui
// seul ouvre DemoVideo.jsx à la demande. Ainsi les textes des démos restent avec les démos (scripts/_francais-differe.cjs
// compte au démarrage ce que main.jsx ouvre directement) et la part française du démarrage ne grossit pas.
export const chargerDemoVideo = () => import('./DemoVideo.jsx');
