// Le fotografie del sito: per ognuna la finestra, la strada per arrivarci e il pezzo da tagliare.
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
const apri = async (foto, testo) => {
  await foto.locator('main button', { hasText: testo }).first().click()
  await foto.mouse.move(0, 0)
  await foto.waitForTimeout(200)
}

export const FOTO = {
  // La finestra intera, grande come alla prima apertura. Sta sul tappetino, quindi è scura;
  // le altre stanno sui fogli di carta e sono chiare
  home: { finestra: [1280, 800], tema: 'dark' },

  console: {
    finestra: [1280, 1000],
    taglia: (foto) => intorno('.sidebar .brand', '.sidebar .sidebar-nav-grid')(foto, 0),
  },
  adesso: {
    finestra: STRETTA,
    taglia: (foto) => intorno((f) => f.locator('.home-card').nth(0), (f) => f.locator('.home-card').nth(2))(foto, 12),
  },
  riprendi: {
    finestra: STRETTA,
    vai: pagina('Riprendi', 'Pickup'),
    taglia: (foto) => intorno('.pickup-project')(foto, 8),
  },
  calendario: {
    finestra: STRETTA,
    vai: pagina('Calendario', 'Calendar'),
    taglia: (foto) => intorno('.cal-topic-list')(foto, 4, 276),
  },
  topic: {
    finestra: STRETTA,
    vai: async (foto, t) => {
      await pagina('Riprendi', 'Pickup')(foto, t)
      await apri(foto, t('Punteggio dei contatti', 'Lead scoring'))
    },
    taglia: (foto) => intorno('.topic-pane .state-row', '.topic-pane .topic-items')(foto, 12),
  },
  tempo: {
    finestra: STRETTA,
    vai: pagina('Tempo', 'Time'),
    taglia: (foto) => intorno('.time-chart')(foto, 8),
  },
  rilasci: {
    finestra: [1000, 900],
    vai: pagina('Rilasci', 'Pipeline'),
    taglia: (foto) => intorno('.pipeline-board')(foto, 14),
  },
  'rilasci-stretta': {
    finestra: STRETTA,
    vai: pagina('Rilasci', 'Pipeline'),
    taglia: (foto) => intorno((f) => f.locator('.pipeline-col').nth(1))(foto, 9),
  },
  sal: {
    finestra: STRETTA,
    vai: async (foto, t) => {
      await foto.locator(`.sidebar [aria-label="${t('SAL', 'Progress')}"]`).click()
      await foto.locator('.progress-tile').first().waitFor()
    },
    taglia: (foto) => intorno((f) => f.locator('.progress-tile').nth(0), (f) => f.locator('.progress-tile').nth(1))(foto, 9),
  },
  nota: {
    finestra: STRETTA,
    vai: async (foto, t) => {
      await pagina('Note', 'Notes')(foto, t)
      await apri(foto, t('Query utili', 'Useful queries'))
    },
    taglia: (foto) => intorno('.notes-editor')(foto, 12, 250),
  },
  libro: {
    finestra: [1000, 900],
    vai: pagina('Libri', 'Books'),
    taglia: async (foto) => {
      const libro = foto.locator('.book-section:not(.knowledge-book)').first()
      const fine = await libro.locator('button').last().boundingBox()
      const clip = await intorno(() => libro)(foto, 9)
      return { ...clip, height: fine.y + fine.height + 14 - clip.y }
    },
  },
  manuale: {
    finestra: [640, 2000],
    vai: async (foto, t) => {
      await pagina('Libri', 'Books')(foto, t)
      await foto.locator('.knowledge-book').getByText(t('Portale Soci', 'Member Portal')).click()
      await foto.waitForTimeout(300)
    },
    // Le aree, ognuna con i suoi Topic
    taglia: (foto) => intorno((f) => f.locator('.knowledge-page-head').nth(2), (f) => f.locator('main .notes-editor').last())(foto, 10),
  },
  documenti: {
    finestra: [900, 900],
    vai: pagina('Documenti', 'Documents'),
    taglia: (foto) => intorno('.doc-toolbar', (f) => f.locator('main section').nth(1))(foto, 14),
  },
  proprieta: {
    finestra: STRETTA,
    vai: async (foto) => {
      await foto.locator('.brand-nav button').first().click()
      await foto.waitForTimeout(300)
    },
    taglia: (foto) => intorno('.properties-tabs', 'main table')(foto, 14),
  },
}
