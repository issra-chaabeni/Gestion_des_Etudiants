# EduManager

EduManager is a school management application for organizing student records, teaching staff, programmes, subjects, grades, and academic results. It has a React web interface and a Node.js SOAP service that stores data in PostgreSQL.

## Features

- **Administrators:** manage students, teachers, programmes, subjects, grades, and school-wide averages.
- **Teachers:** view their assigned subjects, enter grades, and review results for those subjects.
- **Students:** create an account and view their own grades and academic results.
- Calculate subject averages and coefficient-weighted overall averages, with mentions and admission status.
- Role-based access control for application pages and service operations.

The interface is in French. The browser communicates with the backend using SOAP 1.2.

## Technology

- React 19, React Router, and Vite
- Node.js and Express
- SOAP 1.2 with a WSDL contract
- PostgreSQL

## Requirements

- Node.js **20.19 or later** (or **22.12 or later**) and npm
- PostgreSQL

## Local setup

Run these commands from the repository root to install dependencies for the root scripts, frontend, and backend:

```sh
npm ci
npm --prefix Frontend ci
npm --prefix backend ci
```

Create a PostgreSQL database, for example `edumanager`, then create `backend/.env` with the database connection and initial administrator credentials:

```dotenv
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/edumanager
PORT=3000
FRONTEND_URL=http://localhost:5173
PUBLIC_URL=http://localhost:3000

ADMIN_NAME=School Administrator
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace-with-a-secure-password-of-at-least-12-characters

PG_SSL=false
# PG_POOL_MAX=10
```

`ADMIN_PASSWORD` must contain at least 12 characters. The database itself must exist before initialization. Keep `.env` files and real credentials out of version control.

Initialize the database schema, seed the standard programmes, and create the first administrator account:

```sh
npm --prefix backend run db:setup
```

Start the backend and frontend in separate terminals from the repository root:

```sh
npm --prefix backend run dev
```

```sh
npm run dev
```

Open the Vite URL printed in the frontend terminal (normally `http://localhost:5173`). Sign in with the administrator email and password configured in `backend/.env`.

Student registration is available from the sign-in page. Administrator-created teacher and student accounts can also be assigned passwords in the management screens.

## Configuration

| Variable | Location | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `backend/.env` | PostgreSQL connection string. |
| `ADMIN_EMAIL` | `backend/.env` | Email for the initial administrator account; required when setting up the database. |
| `ADMIN_PASSWORD` | `backend/.env` | Initial administrator password; must be at least 12 characters. |
| `ADMIN_NAME` | `backend/.env` | Initial administrator display name. Defaults to `Administrateur`. |
| `PORT` | `backend/.env` | Backend port. Defaults to `3000`. |
| `FRONTEND_URL` | `backend/.env` | Allowed frontend origin or comma-separated origins for CORS. Defaults to local Vite origins. |
| `PUBLIC_URL` | `backend/.env` | Public base URL used in the WSDL service address. Defaults to `http://localhost:<PORT>`. |
| `PG_SSL` | `backend/.env` | Set to `true` to enable PostgreSQL SSL. Defaults to `false`. |
| `PG_POOL_MAX` | `backend/.env` | Maximum PostgreSQL pool size. Defaults to `10`. |
| `VITE_SOAP_URL` | `Frontend/.env` | SOAP endpoint used by the frontend. Defaults to `http://localhost:3000/soap`. |

For a local frontend connected to the default backend, `VITE_SOAP_URL` can be omitted. If the backend runs elsewhere, set it in `Frontend/.env`, for example:

```dotenv
VITE_SOAP_URL=https://api.example.com/soap
```

## Service endpoints

- Health response: `GET http://localhost:3000/health`
- SOAP 1.2 endpoint: `http://localhost:3000/soap`
- WSDL document: `http://localhost:3000/soap?wsdl`

## Development commands

Run commands from the repository root unless noted otherwise.

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite frontend development server. |
| `npm run build` | Build the frontend for production. |
| `npm run preview` | Preview the frontend production build. |
| `npm run lint` | Run ESLint. |
| `npm --prefix backend run dev` | Start the backend with automatic restart. |
| `npm --prefix backend start` | Start the backend. |
| `npm --prefix backend test` | Run backend unit tests. |
| `npm --prefix backend run db:setup` | Create or update the schema and initialize the first administrator. |
| `npm --prefix backend run wsdl:generate` | Regenerate the WSDL from the backend service definition. |

## Project structure

```text
.
├── Frontend/
│   └── src/
│       ├── components/     # Shared interface components
│       ├── contexts/       # In-memory session context
│       ├── pages/          # Dashboard and role-specific screens
│       └── services/       # SOAP client and domain services
├── backend/
│   ├── src/
│   │   ├── config/         # Database and application settings
│   │   ├── db/             # PostgreSQL repositories and schema
│   │   ├── scripts/        # Database and WSDL scripts
│   │   ├── services/       # Application and business logic
│   │   └── soap/           # SOAP service and WSDL contract
│   └── tests/              # Backend unit tests
└── README.md
```

The frontend keeps the active login session in memory. Refreshing the page clears the browser session, so the user must sign in again.
