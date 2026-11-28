// backend/server.js
// FixFlow backend: turns a spoken/typed complaint into structured JSON using OpenRouter.

import 'dotenv/config'
import express from 'express'
import cors from 'cors'

const PORT = process.env.PORT || 3001
const API_KEY = process.env.OPENROUTER_API_KEY
const MODEL = process.env.OPENROUTER_MODEL || 'openrouter/free'
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'

const BLOCKS = ['Block A', 'Block B', 'Block C']
const CATEGORIES = ['Electrical', 'Plumbing', 'Carpentry', 'Cleaning', 'Other']

const MAX_ATTEMPTS = 2 // free models can be busy or flaky, so we try a few times
const TIMEOUT_MS = 30000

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

// Quick check that the server is running and a key is configured.
app.get('/api/health', (req, res) => {
  res.json({ ok: true, keyConfigured: Boolean(API_KEY), model: MODEL })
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

app.listen(PORT, () => {
  console.log(`FixFlow backend running on http://localhost:${PORT}`)
})