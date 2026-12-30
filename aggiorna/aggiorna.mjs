// Rifà le fotografie del sito, con i dati inventati, e l'elenco delle novità.
//
//   cd aggiorna && npm install && npm run aggiorna
//
// Usa l'ultima versione pubblicata, così le fotografie sono uguali a ciò che si scarica.
// Per provarne un'altra: npm run aggiorna -- HEAD
//
// Servono Chrome e la repo di Twice (con i suoi node_modules) accanto a questa.
// La repo di Twice viene solo letta: l'app si compila da una copia temporanea.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { OGGI, riempi } from './dati.mjs'
import { FOTO } from './foto.mjs'

const qui = dirname(fileURLToPath(import.meta.url))
const sito = join(qui, '..')
const twice = resolve(sito, '..', 'twice')
const git = (...argomenti) => execFileSync('git', ['-C', twice, ...argomenti], { encoding: 'utf8' }).trim()
const punto = process.argv[2] ?? git('describe', '--tags', '--abbrev=0', '--match', 'v*')
const PAGINE = { it: join(sito, 'index.html'), en: join(sito, 'en', 'index.html') }

const LOCALE = { it: 'it-IT', en: 'en-GB' }

const TIPI = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm', '.woff2': 'font/woff2',
}
async function servi(cartella) {
  const server = createServer(async (richiesta, risposta) => {
    const nome = new URL(richiesta.url, 'http://x').pathname
    try {
      const file = await readFile(join(cartella, nome))
      risposta.setHeader('content-type', TIPI[extname(nome)] ?? 'text/plain')
      risposta.end(file)
    } catch {
      risposta.statusCode = 404
      risposta.end()
    }
  })
  await new Promise((pronto) => server.listen(0, '127.0.0.1', pronto))
  return { url: `http://127.0.0.1:${server.address().port}/`, chiudi: () => server.close() }
}

/** Le ultime versioni, una sotto l'altra: il titolo si apre sull'elenco delle modifiche. */
function novita(versioni, lingua) {
  const TIPO = {
    it: { feature: 'Nuovo', improvement: 'Migliorato', fix: 'Corretto' },
    en: { feature: 'New', improvement: 'Improved', fix: 'Fixed' },
  }[lingua]
  const sicuro = (testo) => testo.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  const giorno = (data) =>
    new Date(`${data}T12:00:00`).toLocaleDateString(LOCALE[lingua], { day: 'numeric', month: 'long', year: 'numeric' })
  // Nel sito non si parla di scorciatoie da tastiera: via le frasi che le nominano
  const senzaTasti = (testo) =>
    testo.split(/(?<=\.) /).filter((f) => !/\b(Alt|Ctrl)\+|scorciatoi|shortcut/i.test(f)).join(' ')
  return versioni
    .map(({ version, date, items, [lingua]: frase }) => {
      const righe = items
        .map((i) => [TIPO[i.kind], senzaTasti(i[lingua])])
        .filter(([, testo]) => testo)
        .map(([tipo, testo]) => `   <li><b>${tipo}</b> ${sicuro(testo)}</li>`)
        .join('\n')
      return `  <details><summary><span><b>${version}</b> <time datetime="${date}">${giorno(date)}</time><br>${sicuro(frase)}</span></summary><ul>\n${righe}\n  </ul></details>`
    })
    .join('\n')
}

const copia = mkdtempSync(join(tmpdir(), 'twice-foto-'))
const moduli = join(copia, 'node_modules')
let server
const browser = {}
try {
  // L'app, com'era in quel punto della sua storia
  const archivio = join(copia, 'twice.tar')
  git('archive', '--format=tar', '-o', archivio, punto)
  execFileSync('tar', ['-xf', 'twice.tar'], { cwd: copia })
  symlinkSync(join(twice, 'node_modules'), moduli, 'junction')
  execFileSync(process.execPath, [join(moduli, 'vite/bin/vite.js'), 'build', '--configLoader', 'runner', '--outDir', 'dist', '--logLevel', 'error'], {
    cwd: copia, stdio: ['ignore', 'ignore', 'inherit'],
  })
  const { version } = JSON.parse(readFileSync(join(copia, 'package.json'), 'utf8'))
  server = await servi(join(copia, 'dist'))
  // Un browser per lingua: le date nei campi le scrive lui
  for (const lingua of Object.keys(PAGINE))
    browser[lingua] = await chromium.launch({ channel: 'chrome', args: [`--lang=${LOCALE[lingua]}`], env: { ...process.env, LANGUAGE: LOCALE[lingua].replace('-', '_') } })

  // Il vault vuoto lo crea l'app, con le tabelle della sua versione; poi ci si mettono i dati
  const pagina = await browser.en.newPage()
  await pagina.goto(`${server.url}index.html`)
  await pagina.locator('button', { hasText: 'empty vault' }).click()
  const dump = await pagina.waitForFunction(() => localStorage.getItem('twice.vault.default.sqlite.v5'))
  const vuoto = Buffer.from(await dump.jsonValue(), 'base64')
  await pagina.close()

  const SQL = await createRequire(join(twice, 'package.json'))('sql.js')()
  const immagini = []
  await Promise.all(Object.keys(PAGINE).map(async (lingua) => {
    const db = new SQL.Database(Uint8Array.from(vuoto))
    riempi(db, lingua)
    const contesto = await browser[lingua].newContext({ deviceScaleFactor: 2, reducedMotion: 'reduce', timezoneId: 'Europe/Rome', locale: LOCALE[lingua] })
    // Nelle fotografie è sempre lo stesso giorno, alle 11: scadenze, ore e calendario tornano con i dati
    await contesto.clock.setFixedTime(new Date(`${OGGI}T11:00:00+01:00`))
    await contesto.addInitScript((scelte) => {
      for (const [chiave, valore] of Object.entries(scelte)) localStorage.setItem(chiave, valore)
    }, {
      'twice.vault.default.sqlite.v5': Buffer.from(db.export()).toString('base64'),
      'twice.language.v1': lingua,
      'twice.defaultPage.v1': 'home',
      'twice.whatsNew.lastSeenVersion': version,
      'twice.timeDash.v2': '{"period":"month","group":"project"}',
      'twice.pageHelp.v1': 'false',
    })
    for (const [nome, { finestra, tema = 'light', vai, taglia }] of Object.entries(FOTO)) {
      const foto = await contesto.newPage()
      await foto.addInitScript((t) => localStorage.setItem('twice.theme', t), tema)
      await foto.setViewportSize({ width: finestra[0], height: finestra[1] })
      await foto.goto(`${server.url}index.html`)
      await foto.locator('main h1').first().waitFor()
      await vai?.(foto, (it, en) => (lingua === 'it' ? it : en))
      await foto.evaluate(() => document.fonts.ready)
      await foto.waitForTimeout(400)
      const clip = await taglia?.(foto)
      const png = (await foto.screenshot({ caret: 'hide', clip })).toString('base64')
      // Chrome sa già scrivere WebP: niente altre dipendenze
      const webp = await foto.evaluate(async (b64) => {
        const im = new Image()
        im.src = `data:image/png;base64,${b64}`
        await im.decode()
        const tela = document.createElement('canvas')
        tela.width = im.width
        tela.height = im.height
        tela.getContext('2d').drawImage(im, 0, 0)
        return { dati: tela.toDataURL('image/webp', 0.88).split(',')[1], larga: im.width, alta: im.height }
      }, png)
      immagini.push({ file: `${nome}-${lingua}.webp`, ...webp })
      await foto.close()
    }
  }))

  // Solo adesso, che è tutto riuscito, si scrive nel sito: le immagini, le loro misure e le novità
  const versioni = JSON.parse(readFileSync(join(copia, 'src/changelog.json'), 'utf8')).slice(0, 5)
  rmSync(join(sito, 'img'), { recursive: true, force: true })
  mkdirSync(join(sito, 'img'))
  for (const { file, dati } of immagini) writeFileSync(join(sito, 'img', file), Buffer.from(dati, 'base64'))
  for (const [lingua, pagina] of Object.entries(PAGINE)) {
    let html = readFileSync(pagina, 'utf8')
    for (const { file, larga, alta } of immagini)
      html = html.replace(new RegExp(`(img/${file}[^>]*?) width="\\d+" height="\\d+"`), `$1 width="${larga}" height="${alta}"`)
    html = html.replace(/(<!-- novità -->\n)[\s\S]*?( *<!-- fine novità -->)/, (_, prima, dopo) => `${prima}${novita(versioni, lingua)}\n${dopo}`)
    writeFileSync(pagina, html)
  }
  console.log(`Fotografie e novità di Twice ${version} (${punto})`)
} finally {
  for (const uno of Object.values(browser)) await uno.close()
  server?.chiudi()
  // Prima il collegamento, poi il resto: i node_modules di Twice non si toccano
  try { unlinkSync(moduli) } catch {}
  rmSync(copia, { recursive: true, force: true })
}
