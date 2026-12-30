// Rifà la cartella img/: le fotografie della pagina, prese da Twice con i dati inventati.
//
//   cd aggiorna && npm install && npm run aggiorna
//
// Usa l'ultima versione pubblicata, così le immagini sono uguali a ciò che si scarica.
// Per provarne un'altra: npm run aggiorna -- HEAD
//
// Servono Chrome e la repo di Twice (con i suoi node_modules) accanto a questa.
// La repo di Twice viene solo letta: l'app si compila da una copia temporanea.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { OGGI, riempi } from './dati.mjs'
import { FOTO, INGRANDIMENTI } from './foto.mjs'

const qui = dirname(fileURLToPath(import.meta.url))
const sito = join(qui, '..')
const img = join(sito, 'img')
const twice = resolve(sito, '..', 'twice')
const git = (...argomenti) => execFileSync('git', ['-C', twice, ...argomenti], { encoding: 'utf8' }).trim()
const punto = process.argv[2] ?? git('describe', '--tags', '--abbrev=0', '--match', 'v*')

const TIPI = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.webp': 'image/webp',
}
async function servi(cartella) {
  const server = createServer(async (richiesta, risposta) => {
    try {
      const file = await readFile(join(cartella, new URL(richiesta.url, 'http://x').pathname))
      risposta.setHeader('content-type', TIPI[extname(new URL(richiesta.url, 'http://x').pathname)] ?? 'text/plain')
      risposta.end(file)
    } catch {
      risposta.statusCode = 404
      risposta.end()
    }
  })
  await new Promise((pronto) => server.listen(0, '127.0.0.1', pronto))
  return { url: `http://127.0.0.1:${server.address().port}/`, chiudi: () => server.close() }
}

const lancia = (altro) => chromium.launch({
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), ...altro,
})

const copia = mkdtempSync(join(tmpdir(), 'twice-prova-'))
const moduli = join(copia, 'node_modules')
let server, browser
try {
  // L'app, com'era in quel punto della sua storia
  const archivio = join(copia, 'twice.tar')
  git('archive', '--format=tar', '-o', archivio, punto)
  execFileSync('tar', ['-xf', 'twice.tar'], { cwd: copia })
  symlinkSync(join(twice, 'node_modules'), moduli, 'junction')
  execFileSync(process.execPath, [join(moduli, 'vite/bin/vite.js'), 'build', '--configLoader', 'runner', '--outDir', 'dist', '--logLevel', 'error'], {
    cwd: copia, stdio: ['ignore', 'ignore', 'inherit'],
  })
  const dist = join(copia, 'dist')
  const { version } = JSON.parse(readFileSync(join(copia, 'package.json'), 'utf8'))

  // Il vault vuoto lo crea l'app, con le tabelle della sua versione; poi ci si mettono i dati
  server = await servi(dist)
  browser = await lancia()
  const pagina = await browser.newPage()
  await pagina.goto(`${server.url}index.html`)
  await pagina.locator('button', { hasText: 'empty vault' }).click()
  const dump = await pagina.waitForFunction(() => localStorage.getItem('twice.vault.default.sqlite.v5'))
  const vuoto = Buffer.from(await dump.jsonValue(), 'base64')
  await pagina.close()
  server.chiudi()

  const SQL = await createRequire(join(twice, 'package.json'))('sql.js')()
  const html = readFileSync(join(dist, 'index.html'), 'utf8')
  const avvio = readFileSync(join(qui, 'avvio.js'), 'utf8')
  const impronta = (testo) => createHash('sha256').update(testo).digest('hex').slice(0, 8)
  writeFileSync(join(dist, 'avvio.js'), avvio)
  for (const lingua of ['it', 'en']) {
    const db = new SQL.Database(Uint8Array.from(vuoto))
    riempi(db, lingua)
    const dati = `avvia('${lingua}', '${version}', '${OGGI}', '${Buffer.from(db.export()).toString('base64')}')\n`
    writeFileSync(join(dist, `dati-${lingua}.js`), dati)
    // Gli script della prova vengono prima di tutti gli altri
    const testa = `<meta name="robots" content="noindex">
    <link rel="canonical" href="https://twice-app.com/${lingua === 'it' ? '' : 'en/'}">
    <script src="./avvio.js?v=${impronta(avvio)}"></script>
    <script src="./dati-${lingua}.js?v=${impronta(dati)}"></script>
    `
    if (!html.includes('<script')) throw new Error('index.html di Twice non ha più script: controlla dove inserire i dati')
    writeFileSync(join(dist, `${lingua}.html`), html.replace('<script', `${testa}<script`).replace('lang="en"', `lang="${lingua}"`))
  }
  rmSync(join(dist, 'index.html'))

  // Le fotografie. Chrome sa già scrivere WebP: niente altre dipendenze
  server = await servi(dist)
  const apri = async (chrome, lingua, viewport, deviceScaleFactor) => {
    const foto = await chrome.newPage({ viewport, deviceScaleFactor, reducedMotion: 'reduce', timezoneId: 'Europe/Rome' })
    await foto.goto(`${server.url}${lingua}.html`)
    await foto.locator('main h1').first().waitFor()
    await foto.evaluate(() => document.fonts.ready)
    return foto
  }
  const scatta = async (foto, nome, clip, qualita) => {
    await foto.waitForTimeout(500)
    const png = (await foto.screenshot({ caret: 'hide', clip })).toString('base64')
    const webp = await foto.evaluate(async ([b64, quanta]) => {
      const im = new Image()
      im.src = `data:image/png;base64,${b64}`
      await im.decode()
      const tela = document.createElement('canvas')
      tela.width = im.width
      tela.height = im.height
      tela.getContext('2d').drawImage(im, 0, 0)
      return tela.toDataURL('image/webp', quanta).split(',')[1]
    }, [png, qualita])
    writeFileSync(join(dist, nome), Buffer.from(webp, 'base64'))
  }
  await Promise.all(['it', 'en'].map(async (lingua) => {
    // Le caselle delle date seguono la lingua di Chrome, non quella della pagina
    const paese = lingua === 'it' ? 'it_IT' : 'en_GB'
    const chrome = await lancia({ args: [`--lang=${paese.replace('_', '-')}`], env: { ...process.env, LANGUAGE: paese } })
    // Una fotografia per ogni ingrandimento dello schermo (100, 125, 150 e 200%): Twice la disegna a quella misura, così nessuna viene riscalata
    const scatti = Object.entries(FOTO).flatMap(([nome, come]) => INGRANDIMENTI.map((x) => [nome, come, x]))
    const fai = async ([nome, { finestra: [width, height], vai, taglia, scala = 1 }, x]) => {
      const foto = await apri(chrome, lingua, { width, height }, scala * x)
      if (nome === 'oggi' && (await foto.locator('.side-icon-name').count()) < 9) throw new Error('I pulsanti hanno perso il nome: controlla la misura in avvio.js')
      await vai?.(foto, (it, en) => (lingua === 'it' ? it : en))
      await foto.waitForTimeout(300)
      await scatta(foto, `${nome}-${lingua}${x === 2 ? '' : `-${x * 100}`}.webp`, await taglia?.(foto), x === 2 ? 0.9 : 1)
      await foto.close()
    }
    await Promise.all([0, 1, 2].map(async () => { while (scatti.length) await fai(scatti.shift()) }))
    await chrome.close()
  }))

  // Solo adesso, che è tutto riuscito, la cartella nuova prende il posto della vecchia
  rmSync(img, { recursive: true, force: true })
  mkdirSync(img)
  for (const file of readdirSync(dist)) if (/\.webp$/.test(file)) cpSync(join(dist, file), join(img, file))
  console.log(`img/ rifatta con Twice ${version} (${punto})`)
} finally {
  await browser?.close()
  server?.chiudi()
  // Prima il collegamento, poi il resto: i node_modules di Twice non si toccano
  try { unlinkSync(moduli) } catch {}
  rmSync(copia, { recursive: true, force: true })
}
