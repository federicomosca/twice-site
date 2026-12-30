// Dati inventati delle fotografie. Ogni testo è una coppia [italiano, inglese].
// Le tabelle sono in src/db/schema.ts, nella repo di Twice.

export const OGGI = '2026-12-15'

export function riempi(db, lingua) {
  const t = (it, en) => (lingua === 'it' ? it : en)
  const quando = (giorno, ora = '09:00:00') => `2026-${giorno}T${ora}`
  const metti = (tabella, riga) => {
    const k = Object.keys(riga)
    db.run(
      `INSERT INTO ${tabella} (${k.join(',')}) VALUES (${k.map(() => '?').join(',')})`,
      Object.values(riga),
    )
  }

  for (const [id, name, color] of [
    ['nord', 'NORDCOOP', '#2f7d5d'],
    ['blu', 'BLUFORGE', '#3d6ea8'],
    ['int', t('INTERNO', 'INTERNAL'), '#5c6b7a'],
    ['agri', 'AGRIVERDE', '#c46a3a'],
  ])
    metti('accounts', { id, name, color, created_at: quando('09-01') })

  ;[
    ['soci', 'nord', t('Portale Soci', 'Member Portal'), 1, 0, 1],
    ['crm', 'blu', 'CRM Marketing', 1, 1, 0],
    ['iso', 'int', t('Certificazione ISO', 'ISO Certification'), 0, 0, 0],
    ['erp', 'agri', t('Integrazione ERP', 'ERP Integration'), 1, 2, 1],
    ['mag', 'agri', t('Magazzino', 'Warehouse'), 0, 0, 0],
  ].forEach(([id, account_id, name, hot, hot_sort_order, online], i) =>
    metti('projects', {
      id, account_id, name, hot, hot_sort_order, online,
      created_at: quando('09-01', `09:0${i}:00`),
    }),
  )

  // id, progetto, titolo, priorità, scadenza, fase
  ;[
    ['accesso', 'soci', t('Accesso con identità digitale', 'Login with digital identity'), 1, '12-18', 'testing'],
    ['download', 'soci', t('Area download documenti', 'Document download area'), 2, '12-23', 'development'],
    ['punteggio', 'crm', t('Punteggio dei contatti', 'Lead scoring'), 1, '12-17', 'development'],
    ['consenso', 'crm', t('Consenso newsletter', 'Newsletter consent'), 2, '12-22', 'testing'],
    ['ordini', 'erp', t('Sincronizzazione ordini', 'Order sync'), 2, '12-21', 'development'],
    ['audit', 'iso', t('Preparazione audit', 'Audit preparation'), 2, '12-29', null],
  ].forEach(([id, project_id, title, priority, scadenza, stage], i) =>
    metti('topics', {
      id, project_id, title, priority, stage,
      due_at: quando(scadenza, '00:00:00'), start_date: quando('11-30'),
      created_at: quando('11-02', `09:0${9 - i}:00`),
      updated_at: quando('12-10', `0${9 - i}:00:00`),
    }),
  )

  let n = 0
  const item = (id, project_id, topic_id, title, status, extra = {}) => {
    const creato = quando('11-05', `10:${String(n++).padStart(2, '0')}:00`)
    metti('items', {
      id, project_id, topic_id, title, status,
      created_at: creato, updated_at: creato, ...extra,
    })
  }
  const entro = (g, da) => ({ due_at: quando(g, '00:00:00'), ...(da && { start_date: quando(da) }) })

  // Lavoro ancora aperto
  item('token', 'soci', 'accesso', t('Gestire il token di sessione scaduto', 'Handle expired session token'), 'in_progress', entro('12-16', '12-02'))
  item('uat', 'soci', 'accesso', t('Fare il collaudo con il cliente', 'Walk through UAT with the customer'), 'todo', entro('12-17'))
  item('pdf', 'soci', 'download', t('Anteprima PDF', 'PDF preview'), 'todo')
  item('elenco', 'soci', 'download', t('Elencare i documenti per anno', 'List documents by year'), 'todo', entro('12-21'))
  item('regole', 'crm', 'punteggio', t('Concordare le regole con le vendite', 'Agree scoring rules with sales'), 'in_progress', entro('12-16', '12-09'))
  item('notturno', 'crm', 'punteggio', t('Calcolo notturno del punteggio', 'Nightly score calculation'), 'todo', entro('12-17', '12-07'))
  item('testo', 'crm', 'consenso', t('Testo del consenso dal legale', 'Consent text from legal'), 'suspended')
  item('doppi', 'erp', 'ordini', t('Ordini inviati due volte', 'Orders sent twice'), 'todo', entro('12-14', '12-09'))
  item('riprova', 'erp', 'ordini', t('Riprovare gli invii falliti', 'Retry failed sends'), 'todo')
  item('accessi', 'iso', 'audit', t('Aggiornare l’elenco degli accessi', 'Update access list'), 'todo', entro('12-29'))

  // Componenti finiti, nel Ciclo di vita
  const pezzo = (id, progetto, tema, stage, nome, titolo = nome) =>
    item(id, progetto, tema, titolo, 'done', {
      stage, crm_artifact: nome, to_release: 1, end_date: quando('12-09', '17:00:00'),
    })
  pezzo('p1', 'erp', 'ordini', 'development', t('Servizio OrderSync', 'OrderSync service'))
  pezzo('p2', 'crm', 'punteggio', 'development', t('Vista HotLeads', 'HotLeads view'))
  pezzo('p3', 'crm', 'punteggio', 'development', t('Form Contatto', 'Lead main form'))
  pezzo('p4', 'soci', 'download', 'development', t('Ruolo ArchiveReader', 'ArchiveReader role'))
  pezzo('p5', 'crm', 'consenso', 'testing', 'ConsentPlugin')
  pezzo('abbina', 'soci', 'accesso', 'testing', 'MemberMatchPlugin', t('Abbinare identità e anagrafica socio', 'Match identity with member record'))
  pezzo('p7', 'soci', 'accesso', 'testing', 'auth-redirect.js')
  pezzo('p8', 'erp', 'ordini', 'production', t('Mappa CustomerCode', 'CustomerCode map'))
  pezzo('p9', 'soci', 'download', 'production', t('Tabella Documenti', 'Documents table'))

  // Ore di dicembre. L'ultima voce è l'attività che la Home propone di riprendere.
  let e = 0
  const ore = (item_id, giorno, da, minuti) => {
    const fine = da * 60 + minuti
    const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}:00`
    metti('time_entries', {
      id: `e${e++}`, item_id,
      started_at: quando(giorno, hm(da * 60)), ended_at: quando(giorno, hm(fine)),
    })
  }
  ore('token', '12-02', 9, 240)
  ore('abbina', '12-03', 9, 240)
  ore('uat', '12-04', 9, 185) // Portale: 11h 05m
  ore('notturno', '12-07', 9, 240)
  ore('testo', '12-08', 9, 240)
  ore('doppi', '12-09', 9, 240)
  ore('riprova', '12-10', 9, 70) // ERP: 5h 10m
  ore('accessi', '12-11', 9, 70) // ISO: 1h 10m
  ore('regole', '12-14', 14, 200) // CRM: 11h 20m
  ore('token', '12-15', 9, 95) // oggi, prima delle 11

  // SAL di oggi
  metti('progress_reports', {
    id: 'sal', day: OGGI, title: `${OGGI} SAL`,
    created_at: quando('12-15'), updated_at: quando('12-15'),
  })
  ;[
    ['soci', 1, 0, 1, '#2f7d5d', t('Collaudo con il cliente giovedì.\nPoi: correggere il token scaduto e rilasciare venerdì.', 'UAT with the customer on Thursday.\nNext: fix the expired token, then go-live on Friday.')],
    ['crm', 1, 1, 0, '#3d6ea8', t('Regole del punteggio da confermare con le vendite.\nIn attesa del testo del consenso dal legale.', 'Scoring rules to confirm with sales.\nWaiting for the consent text from legal.')],
    ['erp', 1, 1, 0, '#c46a3a', t('Ordini duplicati: causa trovata, correzione prevista questa settimana.', 'Duplicate orders: cause found, fix planned this week.')],
  ].forEach(([project_id, hot, developments, uat, color, notes], sort_order) =>
    metti('progress_entries', {
      id: `s-${project_id}`, progress_report_id: 'sal', project_id, hot, developments, uat, color, notes, sort_order,
    }),
  )

  // Note
  const nota = (id, kind, title, body, creata, aggiornata) =>
    metti('notes', { id, kind, title, body, created_at: creata, updated_at: aggiornata })
  nota('oggi', 'daily', OGGI, t('Chiamare NordCoop per la data del rilascio.\n\n- [x] spedire il verbale\n- [ ] chiedere l’accesso al nuovo server', 'Call NordCoop about the release date.\n\n- [x] send the report\n- [ ] ask for access to the new server'), quando('12-15', '08:30:00'), quando('12-15', '08:30:00'))
  nota(
    'query', 'knowledge',
    t('Query utili per l’archivio soci', 'Useful queries for the member archive'),
    [
      t('Da usare per [Abbinare identità e anagrafica socio](twice://item/abbina).', 'To use for [Match identity with member record](twice://item/abbina).'),
      '',
      '```sql',
      t('SELECT id, nome, attivo\nFROM soci\nWHERE attivo = 1\nORDER BY nome;', 'SELECT id, name, active\nFROM members\nWHERE active = 1\nORDER BY name;'),
      '```',
      '',
      t('- [x] provata sui dati di test\n- [ ] chiedere un indice su **nome**', '- [x] tried on the test data\n- [ ] ask for an index on **name**'),
    ].join('\n'),
    quando('12-15', '08:40:00'), quando('12-15', '10:00:00'),
  )
  nota(
    'domanda', 'question',
    t('Chi approva il testo del consenso?', 'Who approves the consent text?'), '',
    quando('12-15', '10:30:00'), quando('12-15', '10:30:00'),
  )

  // Appuntamenti: giorno, inizio, fine, ogni quanto, progetto, link
  ;[
    ['allinea', t('Chiamata NordCoop', 'NordCoop call'), '12-03', '10:00', '10:30', 'weekly', 'soci', 'https://meet.example.com/nordcoop'],
    ['demo', t('Demo del CRM', 'CRM demo'), '12-16', '15:00', '16:00', null, 'crm', 'https://meet.example.com/bluforge'],
    ['interna', t('Riunione interna', 'Team meeting'), '12-21', '09:30', '10:00', null, null, ''],
  ].forEach(([id, title, giorno, start_time, end_time, repeat, project_id, url]) =>
    metti('appointments', {
      id, title, day: `2026-${giorno}`, start_time, end_time, repeat, project_id, url,
      created_at: quando('12-01'), updated_at: quando('12-01'),
    }),
  )

  // Documenti: collegati a un progetto, a un Topic, a un Item, a una nota o a niente
  // Dentro il file c'è solo una riga; la grandezza è inventata come il resto.
  const contenuto = new TextEncoder().encode(t('Documento inventato della prova di Twice.', 'Made-up document of the Twice demo.'))
  const file = (tabella, id, name, mime, kb, giorno, legame = {}) => {
    metti('files', { id: `f-${id}`, key: '', content: contenuto })
    metti(tabella, {
      id, name, mime, file_id: `f-${id}`, size_bytes: kb * 1024,
      created_at: quando(giorno), ...legame,
    })
  }
  const pdf = 'application/pdf'
  const excel = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  const word = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  file('project_documents', 'd1', t('Specifiche Portale Soci.pdf', 'Member Portal specification.pdf'), pdf, 842, '12-14', { project_id: 'soci' })
  file('entity_documents', 'd2', t('Regole punteggio.xlsx', 'Scoring rules.xlsx'), excel, 38, '12-11', { owner_kind: 'topic', owner_id: 'punteggio' })
  file('entity_documents', 'd3', t('Verbale di collaudo.docx', 'UAT report.docx'), word, 64, '12-10', { owner_kind: 'item', owner_id: 'uat' })
  file('note_documents', 'd4', t('Schema archivio soci.png', 'Member archive schema.png'), 'image/png', 215, '12-09', { note_id: 'query' })
  file('project_documents', 'd5', t('Tracciato ordini.csv', 'Order record layout.csv'), 'text/csv', 12, '12-04', { project_id: 'erp' })
  file('loose_documents', 'd6', t('Modello informativa privacy.docx', 'Privacy notice template.docx'), word, 47, '12-02')

  // Libri
  const libro = (id, title, color, pagine, capitoli = []) => {
    metti('books', { id, title, color, created_at: quando('10-01'), updated_at: quando('10-01') })
    capitoli.forEach((titolo, i) => metti('book_chapters', { id: `${id}-c${i}`, book_id: id, title: titolo, sort_order: i }))
    pagine.forEach((titolo, i) => {
      const data = quando('11-20', `1${9 - i}:00:00`)
      // Con i capitoli, le pagine sono divise in parti uguali
      const chapter_id = capitoli.length ? `${id}-c${Math.floor((i * capitoli.length) / pagine.length)}` : null
      metti('book_pages', { id: `${id}-${i}`, book_id: id, chapter_id, sort_order: i, title: titolo, created_at: data, updated_at: data })
    })
  }
  libro('aut', t('Autenticazione', 'Authentication'), '#2f7d5d', [
    t('Provare il login da una finestra privata', 'Try the login from a private window'),
    t('Abbinare gli utenti su un id stabile, mai sull’email', 'Match users on a stable id, never on the email'),
    t('Avvisare l’utente prima che scada la sessione', 'Warn the user before the session expires'),
    t('Rinnovare il token prima della chiamata, non dopo l’errore', 'Refresh the token before the call, not after the error'),
  ], [t('Accesso', 'Login'), t('Sessione', 'Session')])
  libro('intg', t('Integrazioni', 'Integrations'), '#3d6ea8', [
    t('Aumentare l’attesa a ogni tentativo', 'Increase the delay at every retry'),
    t('Inviare sempre una chiave di idempotenza', 'Always send an idempotency key'),
    t('Scrivere nel log il numero dell’ordine', 'Write the order number in the log'),
    t('Un timeout non vuol dire che l’ordine è perso', 'A timeout does not mean the order was lost'),
  ])

  // Il Manuale del Portale Soci
  ;[
    [t('A cosa serve', 'What it is for'), t('I soci consultano i propri dati e scaricano i documenti.', 'Members look up their data and download their documents.')],
    [t('Ambienti', 'Environments'), t('Collaudo: collaudo.example.com\nProduzione: soci.example.com', 'Test: test.example.com\nProduction: members.example.com')],
    [t('Referenti', 'Contacts'), t('Segreteria NordCoop', 'NordCoop front office')],
  ].forEach(([name, value], i) => metti('knowledge_fields', { id: `f${i}`, project_id: 'soci', name, value, sort_order: i }))
  ;[
    ['m1', t('Accesso', 'Login'), t('## Identità digitale\n\nIl socio entra con la propria identità digitale. La sessione scade dopo 30 minuti.', '## Digital identity\n\nMembers sign in with their digital identity. The session expires after 30 minutes.'), 'accesso'],
    ['m2', t('Documenti', 'Documents'), t('## Area download\n\nI documenti sono raggruppati per anno e si aprono in anteprima.', '## Download area\n\nDocuments are grouped by year and open as a preview.'), 'download'],
  ].forEach(([id, title, body, tema], i) => {
    metti('knowledge_pages', { id, project_id: 'soci', title, body, sort_order: i, created_at: quando('12-01'), updated_at: quando('12-01') })
    metti('knowledge_page_topics', { page_id: id, topic_id: tema })
  })
  metti('entity_links', { id: 'u1', owner_kind: 'project', owner_id: 'soci', link_kind: 'url', value: 'https://soci.example.com', title: t('Produzione', 'Production'), sort_order: 0, created_at: quando('12-01') })
}
