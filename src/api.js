// src/api.js
// Talks to the FixFlow backend. The API key never appears here: only the backend has it.

export async function parseComplaint({ transcript, block, room }) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 100000)

  let response
  try {
    response = await fetch('/api/parse-complaint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript, block, room }),
      signal: controller.signal,
    })
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('The AI took too long to answer. Please try again, or fill in the details yourself.')
    }
    throw new Error('Could not reach the FixFlow server. Please try again, or fill in the details yourself.')
  } finally {
    clearTimeout(timer)
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    // The reply was not JSON (for example, the backend is not running).
  }

  if (!data) {
    throw new Error('Could not reach the FixFlow server. Is the backend running? You can still fill in the details yourself.')
  }
  if (!response.ok) {
    throw new Error(data.error || `Something went wrong (status ${response.status}).`)
  }
  return data
}

async function request(path, { method = 'GET', body } = {}) {
  let response
  try {
    response = await fetch(path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Could not reach the FixFlow server. Please try again.')
  }

  let data
  try {
    data = await response.json()
  } catch {
    throw new Error('The FixFlow server returned an invalid response.')
  }
  if (!response.ok) throw new Error(data.error || `Something went wrong (status ${response.status}).`)
  return data
}

export async function getTickets() {
  const { tickets } = await request('/api/tickets')
  return tickets
}

export async function bootstrapTickets(tickets) {
  const { tickets: stored } = await request('/api/tickets/bootstrap', { method: 'POST', body: { tickets } })
  return stored
}

export async function createTickets(studentId, drafts) {
  const { outcomes } = await request('/api/tickets', {
    method: 'POST',
    body: { studentId, drafts },
  })
  return outcomes
}

export async function updateTicket(id, changes) {
  const { ticket } = await request(`/api/tickets/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: changes,
  })
  return ticket
}

export async function resetTickets(tickets) {
  const { tickets: stored } = await request('/api/tickets/reset', { method: 'POST', body: { tickets } })
  return stored
}