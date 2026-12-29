# twice-site

Il sito di [Twice](https://github.com/federicomosca/twice), pubblicato con GitHub Pages su [twice-app.com](https://twice-app.com/).

- `index.html` è la pagina in italiano, `en/index.html` quella in inglese. Ogni modifica va fatta in entrambe.
- `style.css` e `page.js` sono condivisi.
- Le fotografie in `img/` e l’elenco delle ultime novità si rifanno a ogni versione con `cd aggiorna && npm install && npm run aggiorna` (serve Chrome e la repo di Twice, con i suoi `node_modules`, accanto a questa). Usa l’ultima versione pubblicata. Le novità vengono da `src/changelog.json` e stanno tra i commenti `novità` e `fine novità`: lì non si scrive a mano.
- `aggiorna/foto.mjs` dice quale pezzo di Twice si fotografa, `aggiorna/dati.mjs` contiene i dati inventati. Nelle fotografie è sempre il giorno scritto lì in `OGGI`.
- `favicon.svg` e `twice.svg` vengono dalla repo di Twice (`public/favicon.svg` e `brand/wordmark-on-light.svg`).
- Prima di pubblicare, esegui `python3 versione.py`: così chi ha già visitato il sito riceve i file nuovi.

Il carattere è Bahnschrift, che è già in Windows; altrove [DINish](https://github.com/playbeing/dinish), con licenza SIL Open Font License 1.1 (`font/LICENSE.txt`).
