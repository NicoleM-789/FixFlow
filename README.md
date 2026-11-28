# FixFlow

FixFlow is a hostel maintenance demo that connects student reports with a warden's complaint queue and maintenance workers' jobs. Students can report issues by voice or text, review and submit them, and track progress. Wardens can filter and assign complaints; workers can update jobs and record resolutions.

The demo starts with sample complaints and stores changes in the browser's local storage. It does not use a database or authentication.

## Run with Docker Compose

Requirements: Docker with the Compose plugin.

```sh
git clone --branch docker-setup https://github.com/NicoleM-789/FixFlow.git
cd FixFlow
cp .env.example .env
```

Optionally add an OpenRouter API key to `.env` to enable AI-powered complaint parsing. Without a key, the app still runs and offers a manual complaint review fallback.

```sh
docker compose up --build
```

Open **http://localhost:8080**. The frontend and backend are served through this one URL; `/api` requests are routed to the backend inside Compose. Stop the containers with `Ctrl+C`, or run `docker compose down` in another terminal. Use `docker compose up` for later starts.

## Environment variables

| Variable | Used by | Default | Description |
| --- | --- | --- | --- |
| `OPENROUTER_API_KEY` | Docker Compose / backend | Empty | Optional OpenRouter key for AI complaint parsing. Keep it private and do not commit `.env`. |
| `OPENROUTER_MODEL` | Docker Compose / backend | `openrouter/free` | OpenRouter model used to parse complaints. |
| `PORT` | Backend local development | `3001` | Port for the Express API. Docker Compose keeps the backend on port `3001` internally. |

The root `.env.example` is for Docker Compose. For local backend development, copy `backend/.env.example` to `backend/.env`; the backend loads that file with `dotenv`.

## Demo flow

1. Select the **Student** role, choose a student, and report a maintenance issue by typing or using voice input. Voice input depends on browser speech-recognition support and microphone permission.
2. Review and submit the complaint. With an OpenRouter key configured it can be parsed by AI; without one, use the manual review flow.
3. Switch to **Warden**, open an unassigned complaint, and assign it to a worker.
4. Switch to **Worker**, select the assigned worker, start the repair, then record its resolution.
5. Return to the student view to see the updated status. **Reset demo data** restores the sample tickets.

## Project structure

- `src/` — React frontend and demo workflows for students, wardens, and workers.
- `backend/` — Express API that validates complaint requests and optionally calls OpenRouter.
- `Dockerfile` and `docker/nginx.conf` — build the frontend and serve it with Nginx, which also proxies `/api` to the backend.
- `backend/Dockerfile` and `compose.yaml` — package and run the API with the frontend as a two-service application.

## Local development without Docker

Use Node.js 22 or newer. In one terminal, install and start the backend:

```sh
cd backend
npm ci
cp .env.example .env
npm start
```

Set `OPENROUTER_API_KEY` in `backend/.env` if AI parsing is needed. In a second terminal, from the repository root:

```sh
npm ci
npm run dev
```

Open the Vite URL shown in the terminal (normally **http://localhost:5173**). Vite proxies `/api` requests to the backend on port `3001`.
