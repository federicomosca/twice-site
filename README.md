# twice-site

Il sito di [Twice](https://github.com/federicomosca/twice), pubblicato con GitHub Pages su [twice-app.com](https://twice-app.com/).

- `index.html` è la pagina in italiano, `en/index.html` quella in inglese. Ogni modifica va fatta in entrambe.
- `style.css` e `page.js` sono condivisi.
- La pagina dice a cosa serve Twice, come si comincia, dove stanno i dati e come si installa. I testi stanno su fogli di carta, appoggiati a un tappetino da taglio; le schermate sono in tema scuro. Niente slogan.
- `prova/` contiene Twice da provare nel browser, con dati di esempio, le fotografie della pagina e i video. Non si modifica a mano: si rifà a ogni versione con `cd aggiorna && npm install && npm run aggiorna -- v4.2.2`, con il numero della versione pubblicata (serve Chrome, o il suo percorso nella variabile `CHROME`, e la repo di Twice, con i suoi `node_modules`, accanto a questa).
- Le fotografie sono elencate in `aggiorna/foto.mjs`: per ognuna la finestra, la strada per arrivarci e il pezzo da tagliare.
- Sotto gli 860 pixel, al posto della schermata grande c'è un video verticale (`prova/video-it.mp4` e `prova/video-en.mp4`): Twice sul PC mentre lo si usa. Lo gira `aggiorna/video.mjs` insieme al resto, e le scene sono scritte lì, una dopo l'altra.
- `aggiorna/avvio.js` prepara la prova: dati, lingua, tema scuro, giorno. Se in una versione nuova i pulsanti perdono il nome, o una scena del video non trova più il suo pulsante, `npm run aggiorna` si ferma e lo dice.
- I dati di esempio sono in `aggiorna/dati.mjs`. Nella prova è sempre il giorno scritto lì in `OGGI`, e ogni visita riparte da zero.
- `favicon.svg` e `twice.svg` vengono dalla repo di Twice (`public/favicon.svg` e `brand/wordmark-on-light.svg`).
- Prima di pubblicare, esegui `python3 versione.py`: così chi ha già visitato il sito riceve i file nuovi.

Il carattere è Bahnschrift, che è già in Windows; altrove [DINish](https://github.com/playbeing/dinish), con licenza SIL Open Font License 1.1 (`font/LICENSE.txt`).
