// Prepara la prova prima che parta Twice: dati, lingua e data. Lo chiama dati-it.js o dati-en.js.
function avvia(lingua, versione, oggi, vault) {
  // Dentro la prova è sempre lo stesso giorno, alle 11, e da lì l'orologio va avanti:
  // così scadenze, ore e calendario tornano con i dati inventati.
  const Vera = Date
  const scarto = new Vera(`${oggi}T11:00:00`).getTime() - Vera.now()
  const adesso = () => Vera.now() + scarto
  window.Date = new Proxy(Vera, {
    construct: (data, valori, nuovo) => Reflect.construct(data, valori.length ? valori : [adesso()], nuovo),
    apply: () => new Vera(adesso()).toString(),
    get: (data, nome) => (nome === 'now' ? adesso : Reflect.get(data, nome)),
  })

  // Twice riduce la console alle icone sotto i 1200 pixel. Nella pagina ha meno spazio, ma i pulsanti
  // con il loro nome ci stanno: qui succede sotto i 900. La misura è in useNarrowWindow.ts.
  const chiedi = window.matchMedia.bind(window)
  window.matchMedia = (domanda) => chiedi(domanda === '(max-width: 1199px)' ? '(max-width: 899px)' : domanda)

  // Ogni visita riparte da zero
  try {
    for (const chiave of Object.keys(localStorage)) if (chiave.startsWith('twice.')) localStorage.removeItem(chiave)
    const scelte = {
      'twice.vault.default.sqlite.v5': vault,
      'twice.theme': 'dark',
      'twice.language.v1': lingua,
      'twice.defaultPage.v1': 'home',
      'twice.whatsNew.lastSeenVersion': versione,
      'twice.timeDash.v2': '{"period":"month","group":"project"}',
      'twice.pageHelp.v1': 'false',
    }
    for (const [chiave, valore] of Object.entries(scelte)) localStorage.setItem(chiave, valore)
  } catch {
    // Il browser non lascia salvare: nella pagina resta la fotografia
  }

  // Sul telefono si scorre molto: ogni pagina si apre dall'inizio, non da dov'era quella di prima
  if (matchMedia('(max-width: 560px)').matches)
    addEventListener('DOMContentLoaded', () => {
      let pagina = null
      new MutationObserver(() => {
        const main = document.querySelector('.main')
        const ora = main?.firstElementChild
        if (ora && ora !== pagina) main.scrollTop = 0
        pagina = ora
      }).observe(document.body, { childList: true, subtree: true })
    })
}
