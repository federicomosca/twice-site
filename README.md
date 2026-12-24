# twice-site

Il sito di [Twice](https://github.com/federicomosca/twice), pubblicato con GitHub Pages su [www.twice-app.com](https://www.twice-app.com/).

- `index.html` è la pagina in italiano, `en/index.html` quella in inglese. Ogni modifica va fatta in entrambe.
- `style.css` e `page.js` sono condivisi.
- `img/` contiene le schermate dell’app, con dati inventati. I file che finiscono in `-scuro` sono per il tema scuro.
- Le schermate si rifanno tutte con `cd schermate && npm install && npm run scatta` (serve Chrome e la repo di Twice accanto a questa); i dati inventati sono in `schermate/dati.mjs`.
- `favicon.svg` e `twice.svg` vengono dalla repo di Twice (`public/favicon.svg` e `brand/wordmark-on-dark.svg`).
- Prima di pubblicare, esegui `python3 versione.py`: così chi ha già visitato il sito riceve i file nuovi.

Il carattere è [Inter](https://github.com/rsms/inter), con licenza SIL Open Font License 1.1 (`font/LICENSE.txt`).
