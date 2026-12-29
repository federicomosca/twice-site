// Rifà tutte le schermate di img/ con la versione di Twice che c'è nella sua repo.
//
//   cd schermate && npm install && npm run scatta
//
// Serve Chrome installato. La repo di Twice (con i suoi node_modules) si cerca
// accanto a questa; altrimenti: npm run scatta -- percorso/di/twice
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { OGGI, riempi } from './dati.mjs'

const qui = dirname(fileURLToPath(import.meta.url))
const img = join(qui, '..', 'img')
const twice = resolve(process.argv[2] ?? join(qui, '..', '..', 'twice'))
const require = createRequire(join(twice, 'package.json'))
const versione = require('./package.json').version
const SQL = await require('sql.js')()

const porta = 5199
const url = `http://127.0.0.1:${porta}/`
const vite = spawn(
  process.execPath,
  [join(twice, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(porta), '--strictPort'],
  { cwd: twice, stdio: 'ignore' },
)

// Il vault vuoto lo crea l'app, con lo schema della sua versione; poi ci si mettono i dati
async function vault(browser, lingua) {
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto(url)
  await page.locator('button', { hasText: 'empty vault' }).click()
  const chiave = 'twice.vault.default.sqlite.v5'
  const vuoto = await (await page.waitForFunction((k) => localStorage.getItem(k), chiave)).jsonValue()
  await context.close()
  const db = new SQL.Database(Buffer.from(vuoto, 'base64'))
  riempi(db, lingua)
  return Buffer.from(db.export()).toString('base64')
}

// Ordine dei nove bottoni nella barra laterale
const BOTTONI = ['time', 'pipeline', 'calendar', 'learn', 'sal', 'notes', 'documents', 'projects', 'pickup']

async function apri(browser, { lingua, tema, dati, scala }) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: scala,
    locale: lingua === 'it' ? 'it-IT' : 'en-GB',
    timezoneId: 'Europe/Rome',
    reducedMotion: 'reduce',
  })
  await context.addInitScript((pref) => {
    localStorage.clear()
    for (const [k, v] of Object.entries(pref)) localStorage.setItem(k, v)
  }, {
    'twice.vault.default.sqlite.v5': dati,
    'twice.theme': tema,
    'twice.language.v1': lingua,
    'twice.pageHelp.v1': '0',
    'twice.whatsNew.lastSeenVersion': versione,
    'twice.timeDash.v2': '{"period":"month","group":"project"}',
  })
  const page = await context.newPage()
  await page.clock.setFixedTime(new Date(`${OGGI}T11:00:00+01:00`))
  await page.goto(url)
  await page.locator('.sidebar-nav-grid').waitFor()
  return page
}

async function vai(page, pagina) {
  await page.locator('.sidebar-nav-grid button').nth(BOTTONI.indexOf(pagina)).click()
}

async function fermo(page) {
  await page.evaluate(() => document.fonts.ready)
  await page.mouse.move(1279, 799)
  await page.evaluate(() => document.activeElement?.blur())
  await page.waitForTimeout(600)
}

async function salva(page, file, clip) {
  const png = await page.screenshot({ clip, caret: 'hide' })
  // Chrome sa già scrivere WebP: niente altre dipendenze
  const webp = await page.evaluate(async (b64) => {
    const im = new Image()
    im.src = `data:image/png;base64,${b64}`
    await im.decode()
    const c = document.createElement('canvas')
    c.width = im.width
    c.height = im.height
    c.getContext('2d').drawImage(im, 0, 0)
    return c.toDataURL('image/webp', 0.9).split(',')[1]
  }, png.toString('base64'))
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, Buffer.from(webp, 'base64'))
}

// Ritagli senza barra laterale: 900 px di larghezza, a partire dal titolo o dal tasto Indietro
const RITAGLI = {
  'pickup-dettaglio': ['pickup', 600],
  pipeline: ['pipeline', 550],
  sal: ['sal', 500],
  learn: ['learn', 580],
  time: ['time', 620],
  calendar: ['calendar', 640],
  notes: ['notes', 640],
  documents: ['documents', 520],
}

async function ritaglio(page, nome, altezza) {
  const main = page.locator('main').first()
  let ancora, sopra
  if (nome === 'sal') {
    ancora = main.locator('h1').first()
    const b = await ancora.boundingBox()
    sopra = 18.5 - b.height / 2
  } else {
    ancora = main.locator('button').first()
    sopra = 6
  }
  await ancora.evaluate((el) => el.scrollIntoView({ block: 'start' }))
  await page.evaluate((y) => {
    for (const el of document.querySelectorAll('*')) if (el.scrollTop) el.scrollTop -= y
  }, Math.max(0, sopra))
  await fermo(page)
  const b = await ancora.boundingBox()
  return { x: Math.round(b.x - 22), y: Math.max(0, Math.round(b.y - sopra)), width: 900, height: altezza }
}

try {
  for (let i = 0; ; i++) {
    if (await fetch(url).then((r) => r.ok, () => false)) break
    if (i > 100) throw new Error('Vite non risponde')
    await new Promise((r) => setTimeout(r, 200))
  }
  const browser = await chromium.launch({ channel: 'chrome' })
  for (const lingua of ['it', 'en']) {
    const dati = await vault(browser, lingua)
    const base = lingua === 'it' ? img : join(img, 'en')
    for (const tema of ['light', 'dark']) {
      const fine = tema === 'dark' ? '-scuro.webp' : '.webp'
      const scatto = async (scala, file, azione) => {
        const page = await apri(browser, { lingua, tema, dati, scala })
        const clip = await azione(page)
        await salva(page, file, clip)
        await page.context().close()
      }

      // Finestra intera in cima alla pagina
      await scatto(2, join(base, 'pickup' + fine), async (page) => {
        await vai(page, 'pickup')
        await fermo(page)
      })
      // Le pagine della console
      for (const pagina of BOTTONI)
        await scatto(1.25, join(base, 'console', pagina + fine), async (page) => {
          await vai(page, pagina)
          if (pagina === 'sal') await page.waitForTimeout(5000)
          await fermo(page)
        })
      // I dettagli delle funzioni
      for (const [nome, [pagina, altezza]] of Object.entries(RITAGLI))
        await scatto(2, join(base, nome + fine), async (page) => {
          await vai(page, pagina)
          if (nome === 'notes') await page.locator('main').getByText(lingua === 'it' ? 'Query utili' : 'Useful queries').click()
          await page.waitForTimeout(nome === 'sal' ? 5000 : 400)
          return ritaglio(page, nome, altezza)
        })
      // Il Manuale si apre dalla pagina del progetto
      await scatto(2, join(base, 'manual' + fine), async (page) => {
        await page.locator('aside').getByText(lingua === 'it' ? 'Portale Soci' : 'Member Portal').first().click()
        await page.locator('.manual-open').click()
        await page.waitForTimeout(400)
        return ritaglio(page, 'manual', 640)
      })
      // La pagina di un Topic, anche questa dalla pagina del progetto
      await scatto(2, join(base, 'topic' + fine), async (page) => {
        await page.setViewportSize({ width: 1280, height: 1000 })
        await page.locator('aside').getByText(lingua === 'it' ? 'Portale Soci' : 'Member Portal').first().click()
        await page.locator('main').getByText(lingua === 'it' ? /accesso/i : /sign.?in|access|log.?in/i).first().click()
        await page.locator('.tema-items').waitFor()
        await page.waitForTimeout(400)
        return ritaglio(page, 'topic', 880)
      })
      console.log(lingua, tema, 'fatto')
    }
  }
  await browser.close()
} finally {
  vite.kill()
}
