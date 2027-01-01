export NAVIGATEUR=webkit
if [ "$QUOI" = chute ]; then c=0; for k in 1 2 3; do for cas in ligne jamais; do CAS=$cas timeout 240 node scripts/bancs/tampon-attend.cjs > /tmp/s.txt 2>&1; c=$((c+$(grep -c "(crash)" /tmp/s.txt))); grep -aE "^(KO|OK tampon)" /tmp/s.txt | cut -c1-200; done; done; echo "### CHUTE $ETAT : $c page(s) tombee(s) en 6 passages"; fi
if [ "$QUOI" = feuille ]; then for k in 1 2; do timeout 800 node scripts/bancs/feuille-intacte.cjs > /tmp/s.txt 2>&1; echo "### FEUILLE $ETAT $k code $?"; grep -aE "crash|KO|❌|✅ feuille|OK feuille" /tmp/s.txt | tail -6 | cut -c1-300; tail -2 /tmp/s.txt | cut -c1-300; done; fi
if [ "$QUOI" = params ]; then for n in webkit chromium; do NAVIGATEUR=$n THEMES=clair timeout 1100 node scripts/bancs/parcours-iphone.cjs > /tmp/s.txt 2>&1; echo "### PARAMS $ETAT $n"; grep -a "parametres\|menu :" /tmp/s.txt | grep -aE "visible|❌|KO|saut" | cut -c1-240; tail -2 /tmp/s.txt | cut -c1-300; done; fi
echo "### noyau $(sudo dmesg | grep -ciE 'segfault')"
true
