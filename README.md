
# Fashion Studio Workflow Management System

A database-driven application for managing customers, custom clothing orders, production workflows, inventory, and payments.

**Course:** CS 341 — Database Systems, Fall 2026  
**Team:** Umama Muhammad and Ayaan Arif Nadeem  
**Deadline:** December 10, 2026

## Team Development Handbook

All contributors should read our [Team Development Handbook](docs/team_readme.md) before starting development.

The handbook covers:
- Project scope and objectives
- Technology stack and architecture
- Database design conventions
- Git and GitHub workflow
- Coding and testing practices
- Development roadmap and responsibilities
- Team coordination and technical decisions

## Run it locally

You need Node.js 22+ and PostgreSQL 16+, with an empty database named `fashion_studio_dev`.

```bash
# 1. Backend: http://localhost:5000
cd backend
npm install
cp .env.example .env        # then set DATABASE_URL, JWT_SECRET and DEMO_PASSWORD
npm run db:setup -- --demo  # builds the database and loads demo data
npm run dev

# 2. Frontend, in a second terminal: http://localhost:5173
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Sign in with your `DEMO_PASSWORD` as `admin@studio.test`, or as `manager@`, `sales@`, `production@`, `inventory@` or `accounts@studio.test` to see each role.

- `npm run db:setup` refuses to touch a database that already has tables. Add `--reset` to **erase it** and start again.
- Without demo data, run `npm run db:setup`, then create the first account with `npm run admin:create`.
- To build the database by hand, run the files in `database/` in this order: `schema`, `views`, `functions`, `procedures`, `triggers`, `seed`, and optionally `demo_data`.

## How it fits together

Business rules live in PostgreSQL. The Express API checks the request format and the user's role, then calls a procedure, reads a view, or lets a trigger accept or refuse the change.

- [Screens and the SQL behind them](docs/screens-and-sql.md)
- [Frontend guide](frontend/INTEGRATION.md)

## Tests

With the backend running (the workflow test writes records, so use a development database):

```bash
cd backend
TEST_ADMIN_EMAIL=admin@studio.test TEST_ADMIN_PASSWORD=<DEMO_PASSWORD> npm run test:smoke
TEST_ADMIN_EMAIL=admin@studio.test TEST_ADMIN_PASSWORD=<DEMO_PASSWORD> npm run test:workflow
```
