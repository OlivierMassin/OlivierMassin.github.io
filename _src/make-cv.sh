# Builds cv-massin.pdf (FR) and cv-massin-en.pdf (EN). Optional: BIRTH_FR, BIRTH_EN env.
cd /tmp/claude-0/-home-claude/5ec2fb5e-4170-5b79-8185-d6f4503c1003/scratchpad/cv
python3 - <<'P'
import os
css=open('cv-clean.html').read().split('<body>')[0]
for lang,src,sub,b in [('fr','fr-body.html','Curriculum vitae · novembre 2026',os.environ.get('BIRTH_FR')),('en','en-body.html','Curriculum vitae · November 2026',os.environ.get('BIRTH_EN'))]:
  h=open(src).read()
  if b:
    h=h.replace('</h2>\n<p>','</h2>\n<p>'+b+'</p>\n<p>',1)
  c=css.replace('lang="fr"','lang="%s"'%lang)
  open('cv-%s.html'%lang,'w').write(c+'<body><h1>Olivier Massin</h1><p class="sub">'+sub+'</p>'+h+'</body></html>')
P
cd ..
node pdf.js $PWD/cv/cv-fr.html $PWD/site/project/cv-massin.pdf
node pdf.js $PWD/cv/cv-en.html $PWD/site/project/cv-massin-en.pdf
