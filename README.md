# twice-site

Il sito di [Twice](https://github.com/federicomosca/twice), pubblicato con GitHub Pages su [twice-app.com](https://twice-app.com/).

- `index.html` è la pagina in italiano, `en/index.html` quella in inglese. Ogni modifica va fatta in entrambe.
- `style.css` e `page.js` sono condivisi.
- La pagina dice a cosa serve Twice, dove stanno i dati e come si installa. I testi stanno su fogli di carta, appoggiati a un tappetino da taglio; le schermate sono in tema scuro. Niente slogan.
- `img/` contiene le fotografie della pagina, prese da Twice con dati di esempio. Non si modifica a mano: si rifà a ogni versione con `cd aggiorna && npm install && npm run aggiorna -- v4.4.0`, con il numero della versione pubblicata (serve Chrome, o il suo percorso nella variabile `CHROME`, e la repo di Twice, con i suoi `node_modules`, accanto a questa).
- Le fotografie sono elencate in `aggiorna/foto.mjs`: per ognuna la finestra, la strada per arrivarci e il pezzo da tagliare.
- `aggiorna/avvio.js` prepara Twice per le fotografie: dati, lingua, tema scuro, giorno. Se in una versione nuova i pulsanti perdono il nome, `npm run aggiorna` si ferma e lo dice.
- I dati di esempio sono in `aggiorna/dati.mjs`. Nelle fotografie è sempre il giorno scritto lì in `OGGI`.
- `favicon.svg` e `twice.svg` vengono dalla repo di Twice (`public/favicon.svg` e `brand/wordmark-on-light.svg`).
- Prima di pubblicare, esegui `python3 versione.py`: così chi ha già visitato il sito riceve i file nuovi.

Il carattere è Bahnschrift, che è già in Windows; altrove [DINish](https://github.com/playbeing/dinish), con licenza SIL Open Font License 1.1 (`font/LICENSE.txt`).

La console dei bottoni non è una fotografia: è disegnata in HTML con le icone di Twice (`src` della repo dell'app). Se nell'app cambiano icone, nomi o ordine, va aggiornata a mano in entrambe le pagine. I nomi usano [Inter](https://github.com/rsms/inter), ridotto alle sole lettere che servono (`font/inter-console.woff2`), con licenza SIL Open Font License 1.1 (`font/LICENSE-Inter.txt`).

Gli attrezzi sono disegni SVG scritti nella pagina, e chi usa un lettore di schermo non li incontra. La matita che rotola ha la classe `cosa`. Gli altri lavorano sul loro foglio, quello con `data-scena`: l'evidenziatore passa sull'ultima frase (Calendario), il taglierino stacca la fine della frase (Rilasci), righello e matita sottolineano la prima frase (Libri), la graffetta si infila sul bordo (Documenti). Le scene sono in fondo a `page.js` e misurano il testo da sé, quindi valgono a ogni larghezza e in entrambe le lingue. Non aggiungerne molte altre: quattro o cinque in tutta la pagina.

Fogli e schermate non sono incolonnati: ogni `article` ha nello `style` le colonne del foglietto (`--f`), quanto è storto (`--gf`) e quanto la schermata si stacca dal bordo (`--o`); la classe `dx` la mette a destra. Le differenze sono volute, non seguono uno schema.

Le schermate si vedono alla loro misura vera, mai più grandi, e ce n'è una per ogni ingrandimento di Windows (`-100`, `-125`, `-150` e, senza numero, 200%): così restano nitide.

Gli attrezzi si muovono una volta sola, quando li si vede. Chi ha chiesto meno animazioni li trova fermi.
