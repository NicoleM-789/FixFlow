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