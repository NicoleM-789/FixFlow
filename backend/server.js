// backend/server.js
// FixFlow backend: turns a spoken/typed complaint into structured JSON using OpenRouter.

import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import Database from 'better-sqlite3'
import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const PORT = process.env.PORT || 3001
const HOST = process.env.HOST || '127.0.0.1'
const API_KEY = process.env.OPENROUTER_API_KEY
const MODEL = process.env.OPENROUTER_MODEL || 'openrouter/free'
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'

const BLOCKS = ['Block A', 'Block B', 'Block C']
const TICKET_BLOCKS = ['A', 'B', 'C']
const CATEGORIES = ['Electrical', 'Plumbing', 'Carpentry', 'Cleaning', 'Other']

const MAX_ATTEMPTS = 2 // free models can be busy or flaky, so we try a few times
const TIMEOUT_MS = 30000
const DB_PATH = resolve(process.env.DB_PATH || './data/fixflow.sqlite')

mkdirSync(dirname(DB_PATH), { recursive: true })
const db = new Database(DB_PATH)
db.pragma('journal_mode = WAL')
db.exec(`
  CREATE TABLE IF NOT EXISTS tickets (
    id TEXT PRIMARY KEY,
    block TEXT NOT NULL,
    room TEXT NOT NULL,
    category TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    data TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS tickets_duplicate_lookup
    ON tickets(block, room, category, status, created_at);
`)
const selectTickets = db.prepare('SELECT data FROM tickets ORDER BY created_at DESC')
const selectTicket = db.prepare('SELECT data FROM tickets WHERE id = ?')
const insertTicket = db.prepare(`
  INSERT INTO tickets (id, block, room, category, status, created_at, updated_at, data)
  VALUES (@id, @block, @room, @category, @status, @createdAt, @updatedAt, @data)
  ON CONFLICT(id) DO UPDATE SET
    block = excluded.block,
    room = excluded.room,
    category = excluded.category,
    status = excluded.status,
    updated_at = excluded.updated_at,
    data = excluded.data
`)

if (!API_KEY) {
  console.warn('WARNING: OPENROUTER_API_KEY is missing. Add it to backend/.env and restart.')
}

// ---------- The instructions we give the AI ----------

const SYSTEM_PROMPT = `You are the complaint-understanding assistant for FixFlow, a hostel maintenance system in India.
A student describes a maintenance problem in English, Hindi or Hinglish (Hindi written in English letters). The text may come from speech recognition, so it can contain spelling mistakes.
Extract the MEANING of the complaint. Do not translate word by word.

Common Hinglish words:
pankha = fan, nal = tap, paani = water, bijli = electricity/power, light/bulb/tubelight = light,
geyser = water heater, switch, socket, darwaza = door, khidki = window, almari = cupboard,
bistar/bed, kursi = chair, mez/table = table, safai = cleaning, ganda = dirty,
kharab/band/kaam nahi kar raha = not working, leak ho raha hai/tapak raha hai = leaking,
toot gaya = broken, awaaz = noise, bahut garam = too hot, ac = air conditioner.

Categories (use exactly one of these for each issue): Electrical, Plumbing, Carpentry, Cleaning, Other.
Fans, lights, switches, sockets, wiring, geyser power and AC are Electrical. Taps, leaks, toilets, drains and water supply are Plumbing. Doors, windows, furniture, cupboards and locks are Carpentry. Dirt, garbage and pests are Cleaning.

Urgency is "Urgent" ONLY for safety or serious problems: heavy leaking or flooding, no electricity in the room, sparks, electric shocks, burning smell, a geyser leaking or giving shocks, a door that will not lock. Everything else is "Normal".

If the sentence describes more than one problem, create a separate entry in "issues" for each.

STRICT RULES:
- NEVER invent a room number or a block. Only use a room or block the student actually said. If it was not said, use null.
- Block must be exactly "Block A", "Block B" or "Block C", or null.
- If the problem itself is unclear or missing, return an empty "issues" array.
- Descriptions must be short, clear English (under 12 words).
- Return ONLY one JSON object. No explanation, no markdown, no code fences.

JSON format:
{
  "room": "201" or null,
  "block": "Block A" or null,
  "issues": [
    { "category": "Electrical", "description": "Fan making unusual noise", "urgency": "Normal" }
  ],
  "needsClarification": false,
  "clarificationQuestion": null
}

Example input: "Room 201 mein pankha bahut awaaz kar raha hai aur bathroom ka tap leak ho raha hai."
Example output:
{"room":"201","block":null,"issues":[{"category":"Electrical","description":"Fan making unusual noise","urgency":"Normal"},{"category":"Plumbing","description":"Bathroom tap leaking","urgency":"Normal"}],"needsClarification":false,"clarificationQuestion":null}`

// ---------- Small helpers ----------

// An error that remembers an HTTP status and whether trying again might help.
class AppError extends Error {
  constructor(message, status = 502, retryable = false) {
    super(message)
    this.status = status
    this.retryable = retryable
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// Calls OpenRouter once and returns { text, modelUsed }.
async function callOpenRouter(transcript, hints) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

  // Tell the model what the student already chose in the form, as context only.
  const context = []
  if (hints.block) context.push(`Block selected in the form: ${hints.block}`)
  if (hints.room) context.push(`Room entered in the form: ${hints.room}`)
  const userMessage = `${context.join('\n')}${context.length ? '\n\n' : ''}Student said: "${transcript}"`

  let response
  try {
    response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
        'X-Title': 'FixFlow',
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0,
        max_tokens: 3000,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userMessage },
        ],
      }),
    })
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new AppError('The AI took too long to answer. Please try again.', 504, true)
    }
    throw new AppError('Could not reach OpenRouter. Check your internet connection.', 502, true)
  } finally {
    clearTimeout(timer)
  }

  // Read the body as text first, so a non-JSON error page cannot crash us.
  const rawBody = await response.text()
  let body = null
  try {
    body = JSON.parse(rawBody)
  } catch {
    // body stays null
  }

  if (!response.ok) {
    const detail = body?.error?.message || `status ${response.status}`
    if (response.status === 401 || response.status === 403) {
      throw new AppError('OpenRouter rejected the API key. Check OPENROUTER_API_KEY in backend/.env.', 502, false)
    }
    if (response.status === 402) {
      throw new AppError('OpenRouter says this account needs credits for that model.', 502, false)
    }
    if (response.status === 429) {
      throw new AppError('The free AI models are busy right now (rate limit). Wait a minute and try again.', 429, true)
    }
    if (response.status >= 500 || response.status === 404 || response.status === 408) {
      throw new AppError(`The free AI model is unavailable right now (${detail}).`, 502, true)
    }
    throw new AppError(`OpenRouter error: ${detail}`, 502, false)
  }

  const text = body?.choices?.[0]?.message?.content
  if (typeof text !== 'string' || !text.trim()) {
    throw new AppError('The AI returned an empty answer.', 502, true)
  }
  return { text, modelUsed: body.model || null }
}

// Finds the JSON object inside the model's text.
// Free models sometimes add code fences or extra words, so we take everything
// from the first "{" to the last "}".
function extractJson(text) {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1 || end <= start) {
    throw new AppError('The AI did not return JSON.', 502, true)
  }
  try {
    return JSON.parse(text.slice(start, end + 1))
  } catch {
    throw new AppError('The AI returned broken JSON.', 502, true)
  }
}

function cleanText(value, maxLength) {
  if (typeof value !== 'string' && typeof value !== 'number') return ''
  return String(value).trim().slice(0, maxLength)
}

// Turns whatever the AI said into a safe, predictable result.
function validateResult(parsed, transcript, hints) {
  // ROOM: only trust a room that really appears in what the student said.
  let room = cleanText(parsed.room, 10)
  if (!room || !transcript.toLowerCase().includes(room.toLowerCase())) room = ''
  if (!room) room = cleanText(hints.room, 10) // fall back to the form
  room = room || null

  // BLOCK: must be one of our blocks, else use the form's block.
  const aiBlock = BLOCKS.find((b) => b.toLowerCase() === cleanText(parsed.block, 20).toLowerCase())
  const block = aiBlock || (BLOCKS.includes(hints.block) ? hints.block : null)

  // ISSUES: keep only well-formed ones and fix category / urgency values.
  const rawIssues = Array.isArray(parsed.issues) ? parsed.issues : []
  const issues = rawIssues
    .map((item) => {
      const description = cleanText(item?.description, 120)
      if (!description) return null
      const category = CATEGORIES.find((c) => c.toLowerCase() === cleanText(item?.category, 20).toLowerCase()) || 'Other'
      const urgency = /urgent/i.test(cleanText(item?.urgency, 20)) ? 'Urgent' : 'Normal'
      return { category, description, urgency }
    })
    .filter(Boolean)
    .slice(0, 5)

  // CLARIFICATION: needed if the AI says so, or if something essential is missing.
  const needsClarification = parsed.needsClarification === true || !room || issues.length === 0
  let clarificationQuestion = null
  if (needsClarification) {
    clarificationQuestion = cleanText(parsed.clarificationQuestion, 160)
    if (!clarificationQuestion || (!room && issues.length > 0 && parsed.needsClarification !== true)) {
      clarificationQuestion = issues.length === 0 ? 'Could you tell us what is broken or not working?' : 'Which room number is this for?'
    }
  }

  return { room, block, issues, needsClarification, clarificationQuestion }
}

// Asks the AI, with a few retries because free models can be unreliable.
async function parseComplaint(transcript, hints) {
  let lastError = null
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const { text, modelUsed } = await callOpenRouter(transcript, hints)
      const result = validateResult(extractJson(text), transcript, hints)
      return { ...result, model: modelUsed }
    } catch (err) {
      lastError = err
      console.warn(`Attempt ${attempt} failed: ${err.message}`)
      if (!err.retryable) break
      await sleep(1000)
    }
  }
  throw lastError
}

// ---------- The server ----------

const app = express()
app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'] }))
app.use(express.json({ limit: '10kb' }))

function normalizeTicket(ticket) {
  const reports = Array.isArray(ticket.reports) && ticket.reports.length
    ? ticket.reports
    : [{
        id: randomUUID(),
        studentId: ticket.studentId,
        title: ticket.title,
        description: ticket.description || '',
        originalReport: ticket.originalReport || '',
        language: ticket.language || 'Typed',
        reportedAt: ticket.createdAt,
      }]
  const reporterIds = [...new Set([
    ...(Array.isArray(ticket.reporterIds) ? ticket.reporterIds : []),
    ...reports.map((report) => report.studentId).filter(Boolean),
    ticket.studentId,
  ].filter(Boolean))]
  return { ...ticket, reports, reporterIds, reportCount: reports.length }
}

function persistTicket(ticket) {
  const normalized = normalizeTicket(ticket)
  insertTicket.run({
    id: normalized.id,
    block: normalized.block,
    room: normalized.room,
    category: normalized.category,
    status: normalized.status,
    createdAt: normalized.createdAt,
    updatedAt: normalized.updatedAt || normalized.createdAt,
    data: JSON.stringify(normalized),
  })
  return normalized
}

function readTickets() {
  return selectTickets.all().map(({ data }) => normalizeTicket(JSON.parse(data)))
}

function readTicket(id) {
  const row = selectTicket.get(id)
  return row ? normalizeTicket(JSON.parse(row.data)) : null
}

const validCategories = new Set(CATEGORIES)
const validStatuses = new Set(['received', 'assigned', 'in_progress', 'resolved', 'reopened'])

function validateTicketDraft(draft) {
  return draft && typeof draft === 'object' &&
    TICKET_BLOCKS.includes(draft.block) &&
    typeof draft.room === 'string' && draft.room.trim().length > 0 && draft.room.trim().length <= 20 &&
    typeof draft.title === 'string' && draft.title.trim().length > 0 && draft.title.trim().length <= 120 &&
    validCategories.has(draft.category) &&
    ['Normal', 'Urgent'].includes(draft.urgency)
}

function makeReport(draft, studentId, now) {
  return {
    id: randomUUID(),
    studentId,
    title: draft.title.trim(),
    description: typeof draft.description === 'string' ? draft.description.trim().slice(0, 1000) : '',
    originalReport: typeof draft.originalReport === 'string' ? draft.originalReport.trim().slice(0, 1000) : '',
    language: typeof draft.language === 'string' ? draft.language.slice(0, 40) : 'Typed',
    reportedAt: now,
  }
}

function makeTicketId(tickets) {
  const numbers = tickets.map((ticket) => Number.parseInt(ticket.id.replace(/^FX-/, ''), 10))
    .filter(Number.isFinite)
  return `FX-${(numbers.length ? Math.max(...numbers) : 1000) + 1}`
}

function submitReports(studentId, drafts) {
  const now = new Date().toISOString()
  return db.transaction(() => {
    let tickets = readTickets()
    const outcomes = drafts.map((draft) => {
      const report = makeReport(draft, studentId, now)
      const existing = tickets.find((ticket) =>
        ticket.status !== 'resolved' &&
        ticket.block === draft.block &&
        ticket.room.trim().toLowerCase() === draft.room.trim().toLowerCase() &&
        ticket.category === draft.category,
      )

      if (existing) {
        report.merged = true
        const merged = normalizeTicket({
          ...existing,
          reports: [...existing.reports, report],
          reporterIds: [...existing.reporterIds, studentId],
          reportCount: existing.reports.length + 1,
          urgency: draft.urgency === 'Urgent' ? 'Urgent' : existing.urgency,
          updatedAt: now,
        })
        persistTicket(merged)
        tickets = tickets.map((ticket) => ticket.id === merged.id ? merged : ticket)
        return { ticket: merged, merged: true, reportId: report.id }
      }

      const ticket = persistTicket({
        id: makeTicketId(tickets),
        studentId,
        reporterIds: [studentId],
        reports: [report],
        reportCount: 1,
        block: draft.block,
        room: draft.room.trim(),
        title: draft.title.trim(),
        description: report.description,
        category: draft.category,
        urgency: draft.urgency,
        originalReport: report.originalReport,
        language: report.language,
        status: 'received',
        workerId: null,
        assignedAt: null,
        startedAt: null,
        resolvedAt: null,
        resolutionNote: '',
        createdAt: now,
        updatedAt: now,
      })
      tickets = [ticket, ...tickets]
      return { ticket, merged: false, reportId: report.id }
    })
    return outcomes
  })()
}

function validBootstrapTickets(tickets) {
  return Array.isArray(tickets) && tickets.length <= 1000 && tickets.every((ticket) =>
    ticket && typeof ticket.id === 'string' &&
    TICKET_BLOCKS.includes(ticket.block) &&
    typeof ticket.room === 'string' &&
    typeof ticket.title === 'string' &&
    validCategories.has(ticket.category) &&
    validStatuses.has(ticket.status) &&
    typeof ticket.createdAt === 'string',
  )
}

app.get('/api/tickets', (req, res) => {
  res.json({ tickets: readTickets() })
})

app.post('/api/tickets/bootstrap', (req, res) => {
  const { tickets } = req.body || {}
  if (!validBootstrapTickets(tickets)) {
    return res.status(400).json({ error: 'The initial complaint data is invalid.' })
  }
  db.transaction(() => {
    if (db.prepare('SELECT COUNT(*) AS count FROM tickets').get().count === 0) {
      for (const ticket of tickets) persistTicket(ticket)
    }
  })()
  res.json({ tickets: readTickets() })
})

app.post('/api/tickets/reset', (req, res) => {
  const { tickets } = req.body || {}
  if (!validBootstrapTickets(tickets)) {
    return res.status(400).json({ error: 'The demo complaint data is invalid.' })
  }
  db.transaction(() => {
    db.prepare('DELETE FROM tickets').run()
    for (const ticket of tickets) persistTicket(ticket)
  })()
  res.json({ tickets: readTickets() })
})

app.post('/api/tickets', (req, res) => {
  const { studentId, drafts } = req.body || {}
  if (typeof studentId !== 'string' || studentId.length > 40 ||
      !Array.isArray(drafts) || drafts.length < 1 || drafts.length > 5 ||
      !drafts.every(validateTicketDraft)) {
    return res.status(400).json({ error: 'Please provide valid complaint details.' })
  }
  res.status(201).json({ outcomes: submitReports(studentId, drafts) })
})

app.patch('/api/tickets/:id', (req, res) => {
  const current = readTicket(req.params.id)
  if (!current) return res.status(404).json({ error: 'Complaint not found.' })

  const allowed = ['status', 'workerId', 'assignedAt', 'startedAt', 'resolvedAt', 'resolutionNote', 'reopenedAt', 'reopenNote']
  const changes = {}
  for (const key of allowed) {
    if (!Object.hasOwn(req.body || {}, key)) continue
    const value = req.body[key]
    if (key === 'status' && !validStatuses.has(value)) {
      return res.status(400).json({ error: 'The complaint status is invalid.' })
    }
    if (key === 'workerId' && value !== null && (typeof value !== 'string' || value.length > 40)) {
      return res.status(400).json({ error: 'The assigned worker is invalid.' })
    }
    if (key.endsWith('At') && value !== null && (typeof value !== 'string' || value.length > 40)) {
      return res.status(400).json({ error: 'The complaint timestamp is invalid.' })
    }
    if (['resolutionNote', 'reopenNote'].includes(key) && (typeof value !== 'string' || value.length > 300)) {
      return res.status(400).json({ error: 'The complaint note is invalid.' })
    }
    changes[key] = value
  }
  if (Object.keys(changes).length === 0) {
    return res.status(400).json({ error: 'No complaint updates were provided.' })
  }
  const updated = persistTicket({ ...current, ...changes, updatedAt: new Date().toISOString() })
  res.json({ ticket: updated })
})

// Quick check that the server is running and a key is configured.
app.get('/api/health', (req, res) => {
  res.json({ ok: true, keyConfigured: Boolean(API_KEY), model: MODEL, database: 'sqlite' })
})

app.post('/api/parse-complaint', async (req, res) => {
  const transcript = typeof req.body?.transcript === 'string' ? req.body.transcript.trim() : ''
  if (!transcript) {
    return res.status(400).json({ error: 'Please provide a complaint transcript.' })
  }
  if (transcript.length > 1000) {
    return res.status(400).json({ error: 'The complaint is too long. Please keep it under 1000 characters.' })
  }
  if (!API_KEY) {
    return res.status(500).json({ error: 'The server has no OPENROUTER_API_KEY. Add it to backend/.env and restart.' })
  }

  const hints = {
    block: typeof req.body.block === 'string' ? req.body.block : '',
    room: typeof req.body.room === 'string' ? req.body.room.trim() : '',
  }

  try {
    const result = await parseComplaint(transcript, hints)
    res.json(result)
  } catch (err) {
    console.error('parse-complaint failed:', err.message)
    res.status(err.status || 500).json({ error: err.message || 'Something went wrong.' })
  }
})

app.listen(PORT, HOST, () => {
  console.log(`FixFlow backend running on http://${HOST}:${PORT}`)
})