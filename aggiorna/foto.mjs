// Le fotografie della pagina, in tema scuro: per ognuna la finestra, la strada per arrivarci e il pezzo da tagliare.
// La finestra stretta mette i riquadri uno sotto l'altro, così il testo si legge anche dal telefono.

/** Gli ingrandimenti di Windows più comuni. Quella al 200% si apre anche toccando la schermata. */
export const INGRANDIMENTI = [1, 1.25, 1.5, 2]

const STRETTA = [640, 1300]
// Le pagine intere. Nei Topic e negli Item, sotto i 1280 pixel stato, stage, scadenza e timer vanno a capo e la pagina non è più quella disegnata
const LARGA = [1280, 1050]

/** Il rettangolo che tiene insieme gli elementi indicati, con un margine e un'altezza massima. */
const intorno = (...selettori) => async (foto, margine = 14, massima = Infinity) => {
  const scatole = []
  for (const s of selettori) {
    const uno = typeof s === 'string' ? foto.locator(s).first() : s(foto)
    await uno.waitFor()
    scatole.push(await uno.boundingBox())
  }
  const x = Math.min(...scatole.map((b) => b.x)) - margine
  const y = Math.min(...scatole.map((b) => b.y)) - margine
  const destra = Math.max(...scatole.map((b) => b.x + b.width)) + margine
  const fondo = Math.max(...scatole.map((b) => b.y + b.height)) + margine
  // Numeri interi e multipli di 4, così a ogni ingrandimento il taglio cade su un pixel intero
  const quattro = (n) => Math.round(n / 4) * 4
  return { x: quattro(x), y: quattro(y), width: quattro(destra - x), height: quattro(Math.min(fondo - y, massima)) }
}

const pagina = (it, en) => async (foto, t) => {
  await foto.locator(`.sidebar [aria-label="${t(it, en)}"]`).first().click()
  await foto.locator('main h1', { hasText: t(it, en) }).first().waitFor()
}

const apriTopic = async (foto, t) => {
  await pagina('Riprendi', 'Pickup')(foto, t)
  await foto.locator('.pickup-project button', { hasText: t('Accesso con identità', 'igital') }).first().click()
  await foto.locator('.topic-pane .topic-items').waitFor()
}

const scriviNota = async (foto, testo) => {
  await foto.locator('main .notes-editor').first().click()
  await foto.keyboard.type(testo)
  await foto.evaluate(() => document.activeElement.blur())
  await foto.mouse.move(0, 0)
}

/** La scheda di un Topic o di un Item, dal nome fino ai pulsanti di link e documenti. */
const scheda = (foto) => intorno('main .pane-context', 'main .state-row', 'main .topic-foot')(foto, 11)

export const FOTO = {
  // La finestra intera. Più stretta, taglia i titoli o mette i riquadri in una colonna sola; più bassa, taglia l'ultimo. Rimpicciolita, perché stia tutta nello schermo
  oggi: { finestra: [1180, 980], scala: 0.8 },
  riprendi: {
    finestra: STRETTA,
    vai: pagina('Riprendi', 'Pickup'),
    taglia: (foto) => intorno('.pickup-project')(foto, 8),
  },
  topic: {
    finestra: LARGA,
    vai: async (foto, t) => {
      await apriTopic(foto, t)
      await scriviNota(foto, t('Il cliente chiede di tenere anche il vecchio accesso con password fino a fine gennaio.', 'The client asks to keep the old password login too, until the end of January.'))
    },
    taglia: scheda,
  },
  item: {
    finestra: LARGA,
    vai: async (foto, t) => {
      await apriTopic(foto, t)
      await foto.locator('.topic-items button, .topic-items a', { hasText: 'token' }).first().click()
      await foto.locator('.item-pane .item-relations').waitFor()
      await scriviNota(foto, t('Dopo 30 minuti di inattività il portale mostra una pagina di errore. Deve tornare alla pagina di accesso.', 'After 30 minutes of inactivity the portal shows an error page. It should go back to the login page.'))
    },
    taglia: scheda,
  },
  calendario: {
    finestra: LARGA,
    vai: pagina('Calendario', 'Calendar'),
    // Il mese e le prime quattro scadenze
    taglia: (foto) => intorno('main .page-title', 'main .cal-grid', (f) => f.locator('main .cal-topic-list > li').nth(3))(foto, 11),
  },
  nota: {
    finestra: LARGA,
    vai: async (foto, t) => {
      await pagina('Note', 'Notes')(foto, t)
      await foto.locator('main button', { hasText: t('Query utili', 'Useful queries') }).first().click()
      await foto.mouse.move(0, 0)
    },
    // Dal titolo ai documenti della nota
    taglia: (foto) => intorno('main .record-title', 'main .notes-editor', 'main .project-docs-section')(foto, 11),
  },
  tempo: {
    finestra: LARGA,
    vai: pagina('Tempo', 'Time'),
    // Dal titolo ai pulsanti che esportano
    taglia: (foto) => intorno('main .page-title', 'main .time-chart', (f) => f.locator('main button', { hasText: 'PDF' }))(foto, 11),
  },
  rilasci: {
    finestra: LARGA,
    vai: pagina('Rilasci', 'Pipeline'),
    taglia: (foto) => intorno('main .page-title', 'main .pipeline-board')(foto, 11),
  },
  sal: {
    finestra: LARGA,
    vai: async (foto, t) => {
      await foto.locator(`.sidebar [aria-label="${t('SAL', 'Progress')}"]`).click()
      await foto.locator('.progress-tile').first().waitFor()
    },
    // I progetti in evidenza
    taglia: (foto) => intorno('main .page-title', 'main .progress-tile-group-hot')(foto, 11),
  },
  libro: {
    finestra: LARGA,
    vai: async (foto, t) => {
      await pagina('Libri', 'Books')(foto, t)
      await foto.locator('main button', { hasText: t('Autenticazione', 'Authentication') }).first().click()
      await foto.locator('main .summary-field textarea').fill(t('Come gestiamo accessi, sessioni e token nei portali dei clienti.', 'How we handle logins, sessions and tokens in customer portals.'))
      await foto.evaluate(() => document.activeElement.blur())
      await foto.mouse.move(0, 0)
    },
    // Dal nome del Libro all'ultimo capitolo
    taglia: (foto) => intorno('main .pane-context', 'main .summary-field', (f) => f.locator('main .book-chapter').last())(foto, 11),
  },
  manuale: {
    finestra: LARGA,
    vai: async (foto, t) => {
      await pagina('Libri', 'Books')(foto, t)
      await foto.locator('main .manuals-row button').first().click()
      await foto.locator('main button', { hasText: t('Portale Soci', 'Member Portal') }).first().click()
      await foto.mouse.move(0, 0)
    },
    // Dal nome del progetto alla prima area
    taglia: (foto) => intorno('main .pane-context .kind-icon', 'main .page-title h1', 'main .knowledge-areas', (f) => f.locator('main .knowledge-page').nth(2))(foto, 11),
  },
  documenti: {
    finestra: LARGA,
    vai: pagina('Documenti', 'Documents'),
    taglia: (foto) => intorno('main .page-title', 'main .doc-toolbar', (f) => f.locator('main .moc-section').last())(foto, 11),
  },
}
