# 빌드: src/game.js(three 포함)를 esbuild로 묶어 page.html에 넣어 index.html을 만듦
import os, subprocess
d=os.path.dirname(os.path.abspath(__file__)); root=os.path.join(d,'..')
subprocess.run(['npx','esbuild',os.path.join(root,'src','game.js'),'--bundle','--minify','--format=iife','--target=es2019','--legal-comments=none','--outfile='+os.path.join(d,'game.bundle.js')],check=True,cwd=root)
r=lambda f:open(os.path.join(d,f),encoding='utf-8').read()
lic='/* three.js (MIT License) Copyright 2010-2026 three.js authors */\n'
p=r('page.html')
p=p.replace('/*@@GAME@@*/',lic+r('game.bundle.js').replace('</script','<\\/script'))
open(os.path.join(root,'index.html'),'w',encoding='utf-8').write(p)
os.remove(os.path.join(d,'game.bundle.js'))
print(len(p))
