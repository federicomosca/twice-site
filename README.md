# twice-site

Il sito di [Twice](https://github.com/federicomosca/twice), pubblicato con GitHub Pages su [twice-app.com](https://twice-app.com/).

- `index.html` è la pagina in italiano, `en/index.html` quella in inglese. Ogni modifica va fatta in entrambe.
- `style.css` e `page.js` sono condivisi.
- `prova/` è Twice che gira dentro la pagina, con dati inventati. Non si modifica a mano: si rifà a ogni versione con `cd aggiorna && npm install && npm run aggiorna` (serve Chrome e la repo di Twice, con i suoi `node_modules`, accanto a questa). Usa l’ultima versione pubblicata.
- I dati inventati sono in `aggiorna/dati.mjs`. Dentro la prova è sempre il giorno scritto lì in `OGGI`, e ogni visita riparte da zero.
- `favicon.svg` e `twice.svg` vengono dalla repo di Twice (`public/favicon.svg` e `brand/wordmark-on-light.svg`).
- Prima di pubblicare, esegui `python3 versione.py`: così chi ha già visitato il sito riceve i file nuovi.

Il carattere è Bahnschrift, che è già in Windows; altrove [DINish](https://github.com/playbeing/dinish), con licenza SIL Open Font License 1.1 (`font/LICENSE.txt`).
