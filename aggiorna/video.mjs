// Il video verticale per il telefono: Twice sul PC, in una finestra stretta, mentre lo si usa.
// Si gira un fotogramma alla volta, così è fluido e viene sempre uguale. Lo scrive Chrome, in MP4.
import { fileURLToPath } from 'node:url'

const AL_SECONDO = 30
const FINESTRA = { width: 612, height: 768 }
// La colonna con la pagina, senza le icone a sinistra: è la parte che si vede
const TAGLIO = { x: 102, y: 0, width: 432, height: 768 }
const NOTA = { it: 'Chiedere a NordCoop la data del rilascio', en: 'Ask NordCoop for the release date' }
const PULSANTI = ['tempo', 'rilasci', 'calendario', 'libri', 'sal', 'note']

const morbido = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2)

export async function gira(browser, indirizzo, lingua) {
  const contesto = await browser.newContext({ viewport: FINESTRA, deviceScaleFactor: 2, reducedMotion: 'reduce', timezoneId: 'Europe/Rome' })
  const app = await contesto.newPage()
  const chrome = await contesto.newCDPSession(app)
  const studio = await browser.newContext()
  const tela = await studio.newPage()
  await tela.goto(`${indirizzo}avvio.js`)
  await tela.addScriptTag({ path: fileURLToPath(new URL('./node_modules/mediabunny/dist/bundles/mediabunny.min.cjs', import.meta.url)) })
  await tela.evaluate(prepara, { taglio: TAGLIO, alSecondo: AL_SECONDO })

  await app.clock.install()
  await app.goto(`${indirizzo}${lingua}.html`)
  await app.locator('main h1').first().waitFor()
  // Restano fuori gli avvisi e il pulsante a metà del bordo; la barra del timer è larga quanto le schede
  await app.addStyleTag({ content: '.flash-toast, .sidebar-reopen { visibility: hidden } .shell-timer.pill { max-width: 390px }' })
  await app.evaluate(() => document.fonts.ready)
  await app.waitForTimeout(500)
  // Da qui il tempo va avanti solo un fotogramma alla volta
  await app.clock.pauseAt(new Date(Date.now() + 1000))

  let fotogramma = 0
  const mano = { x: 330, y: 520, premuta: 0, visibile: 0 }
  const foto = async () => (await chrome.send('Page.captureScreenshot', { format: 'png', clip: { ...TAGLIO, scale: 2 }, optimizeForSpeed: true })).data
  // Una nuova foto solo quando sullo schermo è cambiato qualcosa: una volta al secondo cambia il timer
  const avanti = async (cambiata, { misto = 1, pieno = false } = {}) => {
    await app.clock.runFor(1000 / AL_SECONDO)
    const nuova = cambiata || fotogramma % AL_SECONDO === 0
    await tela.evaluate((f) => window.fotogramma(f), { foto: nuova ? await foto() : null, mano, misto, pieno })
    fotogramma++
  }
  const quanti = (secondi) => Math.round(secondi * AL_SECONDO)
  const fermo = async (secondi) => {
    // Il primo fotogramma dopo un movimento è scritto per intero: toglie le macchie della compressione
    for (let i = 0; i < quanti(secondi); i++) await avanti(false, { pieno: i === 0 })
  }
  const vaiA = async (cosa, secondi = 0.8) => {
    const q = await cosa.boundingBox()
    const da = { ...mano }
    const a = { x: q.x + q.width * 0.55 - TAGLIO.x, y: q.y + q.height * 0.6 - TAGLIO.y }
    for (let i = 1, n = quanti(secondi); i <= n; i++) {
      const t = morbido(i / n)
      mano.x = da.x + (a.x - da.x) * t
      mano.y = da.y + (a.y - da.y) * t
      mano.visibile = Math.min(1, mano.visibile + 0.15)
      await avanti(false)
    }
  }
  const premi = async (cosa) => {
    for (const quanto of [0.4, 0.8, 1]) { mano.premuta = quanto; await avanti(false) }
    await cosa.click()
    for (const quanto of [0.8, 0.5, 0.2, 0]) { mano.premuta = quanto; await avanti(true) }
  }
  const viaLaMano = async () => {
    await app.mouse.move(2, 400) // via anche il mouse vero, se no la riga di sotto resta accesa
    while (mano.visibile > 0) { mano.visibile = Math.max(0, mano.visibile - 0.15); await avanti(false) }
  }
  const scorri = async (quanto, secondi) => {
    const pagina = app.locator('.main')
    const da = await pagina.evaluate((e) => e.scrollTop)
    for (let i = 1, n = quanti(secondi); i <= n; i++) {
      await pagina.evaluate((e, y) => { e.scrollTop = y }, da + quanto * morbido(i / n))
      await avanti(true)
    }
  }
  const sfuma = async (cambia) => {
    await cambia()
    await app.waitForTimeout(250)
    await tela.evaluate(() => window.tieni())
    for (let i = 1; i <= 9; i++) await avanti(i === 1, { misto: i / 9 })
  }
  const apri = (nome) => sfuma(async () => {
    await app.locator('.sidebar .side-icon-btn').nth(PULSANTI.indexOf(nome)).click()
    await app.locator('.main').evaluate((e) => { e.scrollTop = 0 })
  })

  // Oggi: si riprende da dove si era rimasti e parte il timer
  await fermo(0.9)
  const copertina = await tela.evaluate(() => window.copertina())
  const riprendi = app.locator('.home-timer')
  await vaiA(riprendi)
  await premi(riprendi)
  await fermo(1.1)
  await viaLaMano()
  await scorri(330, 1.2)
  await fermo(0.9)

  // Rilasci: un componente passa da Sviluppo a Collaudo
  await apri('rilasci')
  await fermo(0.7)
  const passa = app.locator('.pipeline-promote').first()
  await vaiA(passa)
  await premi(passa)
  await fermo(0.4)
  await viaLaMano()
  await scorri(330, 1.1)
  await fermo(1.1)

  await apri('calendario')
  await fermo(1.1)
  await scorri(400, 1.3)
  await fermo(1)

  await apri('sal')
  await fermo(1.2)
  await scorri(330, 1.4)
  await fermo(0.8)

  await apri('note')
  await fermo(0.4)
  const nota = app.locator('.main [contenteditable=true], .main textarea').first()
  await nota.click()
  for (const lettera of NOTA[lingua]) {
    await app.keyboard.type(lettera)
    await avanti(true)
  }
  await fermo(0.9)

  await apri('tempo')
  await fermo(2.2)

  // E si ricomincia: l'ultimo fotogramma sfuma nel primo
  const video = await tela.evaluate(() => window.finisci())
  await Promise.all([contesto.close(), studio.close()])
  return { video: Buffer.from(video, 'base64'), copertina: Buffer.from(copertina, 'base64'), secondi: fotogramma / AL_SECONDO }
}

// Gira nella pagina di Chrome: disegna i fotogrammi e li scrive nel video
async function prepara({ taglio, alSecondo }) {
  const { Output, Mp4OutputFormat, BufferTarget, CanvasSource } = window.Mediabunny
  const tela = document.createElement('canvas')
  tela.width = taglio.width * 2
  tela.height = taglio.height * 2
  const c = tela.getContext('2d', { alpha: false })
  const uscita = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() })
  const sorgente = new CanvasSource(tela, { codec: 'avc', bitrate: 1_200_000, keyFrameInterval: 4, latencyMode: 'quality' })
  uscita.addVideoTrack(sorgente, { frameRate: alSecondo })
  await uscita.start()

  let ora = null, prima = null, inizio = null, n = 0
  const freccia = new Path2D('M0 0V17.5L4.6 13.4 7.6 20.2 10.6 18.9 7.7 12.2H13.6Z')
  const carica = async (b64) => {
    const im = new Image()
    im.src = `data:image/png;base64,${b64}`
    await im.decode()
    return im
  }
  const scrivi = async (mano, misto, pieno) => {
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.globalAlpha = 1
    c.drawImage(misto < 1 ? prima : ora, 0, 0)
    if (misto < 1) { c.globalAlpha = misto; c.drawImage(ora, 0, 0) }
    if (mano?.visibile) {
      c.setTransform(2, 0, 0, 2, mano.x * 2, mano.y * 2)
      if (mano.premuta) {
        c.globalAlpha = 0.35 * mano.premuta
        c.fillStyle = '#5fc196'
        c.beginPath()
        c.arc(0, 0, 10 + 8 * mano.premuta, 0, 7)
        c.fill()
      }
      c.globalAlpha = mano.visibile
      c.scale(1.25, 1.25)
      c.fillStyle = '#fff'
      c.strokeStyle = '#000'
      c.lineWidth = 1.3
      c.fill(freccia)
      c.stroke(freccia)
    }
    await sorgente.add(n++ / alSecondo, 1 / alSecondo, pieno ? { keyFrame: true } : undefined)
  }
  window.fotogramma = async ({ foto, mano, misto, pieno }) => {
    if (foto) ora = await carica(foto)
    inizio ??= ora
    await scrivi(mano, misto, pieno)
  }
  window.tieni = () => { prima = ora }
  window.copertina = () => tela.toDataURL('image/webp', 0.88).split(',')[1]
  window.finisci = async () => {
    prima = ora
    ora = inizio
    for (let i = 1; i <= 9; i++) await scrivi(null, i / 9)
    await uscita.finalize()
    const dati = new Uint8Array(uscita.target.buffer)
    let testo = ''
    for (let i = 0; i < dati.length; i += 32768) testo += String.fromCharCode(...dati.subarray(i, i + 32768))
    return btoa(testo)
  }
}
