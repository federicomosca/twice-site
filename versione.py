"""Aggiorna il valore ?v= di stile, script, carattere, logo e immagini nelle pagine.

Va eseguito prima di ogni pubblicazione: senza un valore nuovo, chi ha già
visitato il sito vede i file vecchi insieme alla pagina nuova.
"""
import glob
import hashlib
import re

file = sorted(['style.css', 'page.js', 'favicon.svg', 'twice.svg']
              + glob.glob('font/*.woff2') + glob.glob('prova/*.webp') + glob.glob('prova/*.mp4'))
v = hashlib.sha256(b''.join(open(f, 'rb').read() for f in file)).hexdigest()[:8]
for pagina in ('index.html', 'en/index.html'):
    html = open(pagina, encoding='utf-8').read()
    html = re.sub(r'((?:src|href|srcset|data-video)="[^":]*\.(?:css|js|svg|webp|mp4))(?:\?v=\w+)?"', rf'\1?v={v}"', html)
    open(pagina, 'w', encoding='utf-8', newline='\n').write(html)
print(v)
