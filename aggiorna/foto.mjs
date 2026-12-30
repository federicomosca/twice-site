// Le fotografie della pagina, in tema scuro: per ognuna la finestra, la strada per arrivarci e il pezzo da tagliare.
// La finestra stretta mette i riquadri uno sotto l'altro, così il testo si legge anche dal telefono.

const STRETTA = [640, 1300]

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
  return { x, y, width: destra - x, height: Math.min(fondo - y, massima) }
}

const pagina = (it, en) => async (foto, t) => {
  await foto.locator(`.sidebar [aria-label="${t(it, en)}"]`).first().click()
  await foto.locator('main h1', { hasText: t(it, en) }).first().waitFor()
}

export const FOTO = {
  // La finestra intera. Più stretta, taglia i titoli o mette i quattro riquadri in una colonna sola
  oggi: { finestra: [1180, 800] },
  riprendi: {
    finestra: STRETTA,
    vai: pagina('Riprendi', 'Pickup'),
    taglia: (foto) => intorno('.pickup-project')(foto, 8),
  },
  topic: {
    finestra: STRETTA,
    vai: async (foto, t) => {
      await pagina('Riprendi', 'Pickup')(foto, t)
      await foto.locator('main button', { hasText: t('Punteggio dei contatti', 'Lead scoring') }).first().click()
      await foto.mouse.move(0, 0)
    },
    taglia: (foto) => intorno('.topic-pane .state-row', '.topic-pane .topic-items', '.topic-pane .record-title')(foto, 12),
  },
  calendario: {
    finestra: STRETTA,
    vai: pagina('Calendario', 'Calendar'),
    taglia: (foto) => intorno('.cal-topic-list')(foto, 4, 276),
  },
  nota: {
    finestra: STRETTA,
    vai: async (foto, t) => {
      await pagina('Note', 'Notes')(foto, t)
      await foto.locator('main button', { hasText: t('Query utili', 'Useful queries') }).first().click()
      await foto.mouse.move(0, 0)
    },
    taglia: (foto) => intorno('.notes-editor')(foto, 12, 250),
  },
  tempo: {
    finestra: STRETTA,
    vai: pagina('Tempo', 'Time'),
    taglia: (foto) => intorno('.time-chart')(foto, 8),
  },
  sal: {
    finestra: STRETTA,
    vai: async (foto, t) => {
      await foto.locator(`.sidebar [aria-label="${t('SAL', 'Progress')}"]`).click()
      await foto.locator('.progress-tile').first().waitFor()
    },
    taglia: (foto) => intorno((f) => f.locator('.progress-tile').nth(0), (f) => f.locator('.progress-tile').nth(1))(foto, 9),
  },
  libro: {
    finestra: STRETTA,
    vai: async (foto, t) => {
      await pagina('Libri', 'Books')(foto, t)
      await foto.locator('main button', { hasText: t('Autenticazione', 'Authentication') }).first().click()
      await foto.mouse.move(0, 0)
    },
    // I capitoli, ognuno con le sue pagine
    taglia: (foto) => intorno((f) => f.locator('.book-chapter:has(li)').first(), (f) => f.locator('.book-chapter:has(li)').last())(foto, 9),
  },
}
