# Fashion Studio Workflow Management System

A database-driven application for a custom fashion studio. It manages customers, measurements, orders, production, inventory, payments, payroll and deliveries.

**Course:** CS 341 Database Systems, Fall 2026, IBA Karachi  
**Team:** Ayaan Arif Nadeem (30546) and Umama Muhammad (30599)  
**Built with:** PostgreSQL, Node.js, Express, React and TypeScript

## What you need

- [PostgreSQL](https://www.postgresql.org/download/) 16 or newer, with pgAdmin
- [Node.js](https://nodejs.org/) 22 or newer
- An internet connection the first time, to install packages

## Step 1: Create the database

1. In pgAdmin, right-click **Databases** → **Create** → **Database**.
2. Name it `fashion_studio_dev` and save.
3. Click the new database, then open **Tools** → **Query Tool**.
4. Open `database/fashion_studio.sql` and press **F5**.

This one script creates the tables, views, functions, procedures and triggers, then adds sample data and demo logins. Run it once, on an empty database. A few low-stock `WARNING` messages are expected, because the sample data triggers the stock rule.

To check it, run this query. It should return 6 orders:

```sql
SELECT * FROM v_order_payment_summary;
```

## Step 2: Start the backend

Open a terminal in the project folder:

```bash
cd backend
npm install
```

Make a copy of `backend/.env.example` named `.env`, in the same folder. In `.env`, change:

| Setting | Value |
|---|---|
| `DATABASE_URL` | Replace `YOUR_PASSWORD` with your PostgreSQL password. If your username, port or database name is different, change those too. |
| `JWT_SECRET` | Any random text of at least 32 characters |

If your password contains a symbol such as `@`, `#`, `/` or `:`, write it in encoded form: `%40`, `%23`, `%2F` or `%3A`.

Then start it, and leave this terminal open:

```bash
npm run dev
```

## Step 3: Start the frontend

Make a copy of `frontend/.env.example` named `.env.local`, in the same folder. It needs no changes.

Open a second terminal in the project folder:

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>.

## Step 4: Sign in

The password for every demo account is `StudioDemo2026`.

| Email | Role |
|---|---|
| `admin@studio.test` | Administrator: everything, including users and the audit log |
| `manager@studio.test` | Manager |
| `sales@studio.test` | Sales |
| `production@studio.test` | Production |
| `inventory@studio.test` | Inventory |
| `accounts@studio.test` | Accounts |

These accounts and all sample records are fictional and for local use only.

## If something goes wrong

| Problem | What to do |
|---|---|
| `password authentication failed` | Check the password in `DATABASE_URL`. |
| `database "fashion_studio_dev" does not exist` | Do step 1, or correct the name in `DATABASE_URL`. |
| `relation "customer" already exists` | The script was already run on this database. Use a new empty one. |
| The sign-in page cannot reach the server | Check that the backend terminal is still running on port 5000, and that `frontend/.env.local` exists. Restart the frontend after creating it. |
| Invalid email or password | Check that `DATABASE_URL` names the database you created in step 1. |

## Creating the database from the terminal

This does the same as step 1, after `npm install` and `.env` are ready. Create the empty database and set `DEMO_PASSWORD` in `.env` first. That becomes the password for the demo accounts.

```bash
cd backend
npm run db:setup -- --demo
```

- To start again, use `npm run db:setup -- --reset --demo`. **This erases the database named in `.env`.**
- For a database without sample data, use `npm run db:setup`. Then set the three `BOOTSTRAP_ADMIN_` values in `.env` and run `npm run admin:create`.

## Project structure

| Folder | Contents |
|---|---|
| `database/` | `fashion_studio.sql` is the complete script. The other files are its parts: `schema`, `views`, `functions`, `procedures`, `triggers`, `seed` and `demo_data`. |
| `backend/` | Express API. All SQL queries are in `src/services/`. |
| `frontend/` | React application |
| `docs/` | Project documentation |

Business rules live in PostgreSQL. The API checks the request format and the user's role, then calls a procedure, reads a view, or lets a trigger accept or refuse the change.

- [Screens and the SQL behind them](docs/screens-and-sql.md)
- [Frontend guide](frontend/INTEGRATION.md)
- [Team development handbook](docs/team_readme.md)

## Tests

Start the backend first. The workflow test adds records, so use a development database. The smoke test expects it to be named `fashion_studio_dev`. In Git Bash, macOS or Linux:

```bash
cd backend
TEST_ADMIN_EMAIL=admin@studio.test TEST_ADMIN_PASSWORD=StudioDemo2026 npm run test:smoke
TEST_ADMIN_EMAIL=admin@studio.test TEST_ADMIN_PASSWORD=StudioDemo2026 npm run test:workflow
```
