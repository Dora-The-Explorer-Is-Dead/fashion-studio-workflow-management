# Fashion Studio Workflow Management System

A database-driven workflow management application for a custom fashion studio, developed as part of the **CS 341 Database Systems — Fall 2026** course project at IBA Karachi.

## 1. Project Overview

### Team

| Member | Responsibility |
|---|---|
| Umama Muhammad | Full-stack development, database design, testing and documentation |
| Ayaan Arif Nadeem | Full-stack development, database design, testing and documentation |

Responsibilities are shared.

### Business Context

The project is informed by an interview with **Hafsa Malik Studios**, a custom fashion studio in Karachi.

Custom fashion studios handle customer measurements, bespoke orders, multiple garments per order, employee assignments, production progress, material usage, payments, quality checks, and deliveries.

Managing these processes across disconnected records can make it difficult to track orders, coordinate production, and maintain accurate information.

Our goal is to build an integrated application that supports these workflows using a relational database.

### Project Objectives

- Maintain customer profiles and measurement history.
- Create and manage custom clothing orders.
- Track individual dresses and their production progress.
- Assign production work to employees.
- Maintain material inventory and record consumption.
- Track customer payments and outstanding balances.
- Support quality control and delivery tracking.
- Provide reliable data validation and reporting.
- Demonstrate relational database concepts through a working application.

The project must demonstrate CRUD operations, relational integrity, stored procedures/functions, triggers, and views.

## 2. Development Philosophy

**We are building a working system, not simply implementing the Milestone 1 report word for word.**

The Milestone 1 report is our initial design reference. It may contain missing requirements, contradictions, or decisions that can be improved.

Before implementing a major feature:

1. Understand the business requirement.
2. Review the existing design.
3. Identify gaps, assumptions, and inconsistencies.
4. Discuss alternative designs and their trade-offs.
5. Agree on an implementation.
6. Implement and test it.
7. Document important decisions.

We should prioritize correctness, clarity, maintainability, and realistic business workflows over unnecessary complexity.

### Core Engineering Principles

- **Single source of truth:** Business data belongs in PostgreSQL, not in hardcoded frontend arrays.
- **Separation of concerns:** UI, business logic, and database access should have distinct responsibilities.
- **Data integrity:** Enforce critical rules using appropriate database constraints and transactions.
- **Readable code:** Prefer clear names and simple solutions over clever but difficult-to-maintain code.
- **Small changes:** Implement, test, and review features incrementally.
- **No silent assumptions:** Discuss uncertain requirements before treating them as final.
- **Reproducibility:** Either developer should be able to set up the project using repository instructions.
- **Documentation:** Record decisions that affect how other features are implemented.

## 3. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Database | PostgreSQL | Data storage, constraints, procedures, functions, triggers, views |
| Database administration | pgAdmin 4 | Database inspection and SQL development |
| Backend | Node.js + Express + TypeScript | REST API, login, roles and input validation |
| Frontend | React + Vite + TypeScript | Web-based user interface |
| Version control | Git + GitHub | Collaboration, branching, code review |
| Editor | Visual Studio Code | Development |
| API testing | Postman or equivalent | Testing HTTP endpoints |
| Database driver | `pg` | PostgreSQL access from Node.js |

### Architecture

```text
React Frontend
      |
      | HTTP / JSON
      v
Node.js + Express API
      |
      | Parameterized SQL
      v
PostgreSQL Database
```

The frontend must not connect directly to PostgreSQL.

The backend handles requests, input validation, login, roles and database access.

PostgreSQL enforces the business rules through constraints, triggers and stored procedures, and calculates totals in views.

## 4. Repository Structure

```text
fashion-studio-workflow-management/
├── README.md                  setup instructions
├── database/
│   ├── fashion_studio.sql     complete script, made from the files below
│   ├── schema.sql
│   ├── views.sql
│   ├── functions.sql
│   ├── procedures.sql
│   ├── triggers.sql
│   ├── seed.sql
│   └── demo_data.sql
├── backend/
│   ├── src/                   Express application
│   ├── scripts/               database setup and first administrator
│   └── tests/
├── frontend/
│   └── src/                   React application
└── docs/
    ├── screens-and-sql.md
    └── team_readme.md
```

## 5. Database Design

### From Milestone 1 to the Final Schema

Milestone 1 had eight entities and the `DressMaterial` junction table. The final schema has 26 tables:

| Area | Tables |
|---|---|
| Sales and design | `customer`, `wearer`, `measurement`, `collection`, `article`, `size_chart`, `size_chart_size`, `customer_order`, `dress`, `dress_measurement`, `payment` |
| Production and staff | `production_stage`, `dress_production_stage`, `production_assignment`, `employee_work_session`, `employee`, `employee_compensation`, `employee_attendance`, `employee_payroll` |
| Stock and delivery | `material`, `supplier`, `inventory_transaction`, `delivery`, `delivery_item` |
| Administration | `app_user`, `audit_log` |

It also has 10 views, 8 stored procedures, 13 functions and 26 triggers.

To create the database, follow the [main README](../README.md).

### Database Conventions

- Use lowercase `snake_case` for table and column names.
- Use singular table names, such as `customer` and `measurement`.
- Use descriptive primary keys, such as `customer_id`.
- Use foreign key names that clearly identify the relationship.
- Use `GENERATED ALWAYS AS IDENTITY` for suitable auto-generated primary keys.
- Use `NUMERIC` rather than floating-point types for monetary amounts.
- Use appropriate `NOT NULL`, `UNIQUE`, `CHECK`, and foreign key constraints.
- Use explicit units for physical measurements and ensure consistency.
- Use parameterized SQL queries in application code.
- Do not use cascading deletes without considering their business implications.
- Use transactions for operations that must succeed or fail together.

### Data Modeling Rules

**Avoid unnecessary duplication.**

Information should generally be stored in the table representing the entity to which it belongs.

**Preserve important history.**

Measurements, payments, and production records may need to remain available for historical orders.

**Distinguish order-level and dress-level information.**

A customer order may contain multiple dresses. Individual dresses may have different prices, measurements, assignments, and production statuses.

**Avoid storing values that can be reliably derived unless there is a clear reason.**

For example, an outstanding balance can often be calculated from an order total and its payments.

### Design Questions and Decisions

| Question | Decision |
|---|---|
| Can dresses in one order use different measurements? | Yes. Each dress has its own wearer and its own measurement copy. |
| Which statuses belong to orders and which to dresses? | Both have a status. The order follows its dresses. |
| How are quality control and delivery represented? | Quality control is a production stage that can fail and be repeated. Deliveries have their own tables. |
| How are work hours calculated? | From timed work sessions, totalled in views. |
| How are stock changes recorded? | As rows in `inventory_transaction`. Stock is their sum. |
| What happens when an order is cancelled? | `sp_cancel_order` cancels everything under it, and refuses once production has started. |
| Which operations use procedures? | Confirming and cancelling orders, starting production, completing stages, stock movements and payroll. |

## 6. Git and GitHub Workflow

We will use a feature-branch workflow.

### Branches

`main` represents the reviewed, integrated version of the project.

Feature branches are used for development.

Examples:

```text
feature/database-schema
feature/customer-api
feature/order-management
feature/inventory
feature/frontend-customers
fix/payment-validation
docs/setup-guide
```

### Starting a Feature

Before starting new work:

```bash
git switch main
git pull origin main
git switch -c feature/feature-name
```

Replace `feature-name` with a descriptive name.

### Saving Changes

```bash
git status
git add path/to/changed-file
git commit -m "Describe the change"
git push -u origin feature/feature-name
```

Prefer staging specific files rather than automatically staging unrelated changes.

### Pull Requests

When a feature is ready:

1. Push the feature branch to GitHub.
2. Open a pull request targeting `main`.
3. Describe what changed and how it was tested.
4. Ask the other team member to review it.
5. Address feedback and resolve conflicts.
6. Merge after the feature is working.

Do not routinely develop directly on `main`.

### Merge Conflicts

Git can automatically merge many changes to different parts of the same file.

Conflicts occur when Git cannot safely combine changes.

When a conflict occurs:

- Inspect both versions.
- Understand the intended behavior.
- Resolve the conflict carefully.
- Run relevant tests.
- Commit the resolution.

A successful Git merge does not guarantee that the resulting application works.

### Collaboration Rules

- Communicate before changing shared database structures or API contracts.
- Avoid editing another person's active feature without coordination.
- Keep pull requests focused.
- Do not force-push shared branches without agreement.
- Never commit passwords, database credentials, or other secrets.
- Review changes before merging.
- Pull the latest integrated changes regularly.
- Tell the other developer about changes that affect their work.

## 7. Backend Development Conventions

### Organization

```text
backend/
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    ├── routes/
    ├── controllers/
    ├── validators/
    ├── services/       all SQL queries
    ├── middleware/
    └── utils/
```

### API Design

Use resource-oriented REST endpoints.

Examples:

```text
GET    /api/customers
GET    /api/customers/:id
POST   /api/customers
PATCH  /api/customers/:id
DELETE /api/customers/:id
```

Use appropriate HTTP status codes and consistent JSON responses.

### Backend Rules

- Validate request data before executing business operations.
- Use parameterized SQL, never string-concatenate untrusted input into SQL.
- Keep database queries separate from HTTP request handling where practical.
- Handle errors consistently.
- Avoid exposing database errors or credentials to clients.
- Use transactions for multi-step operations.
- Keep environment-specific configuration outside source code.

### Environment Variables

Copy `backend/.env.example` to `backend/.env` and follow the [main README](../README.md). Actual credentials must not be committed.

## 8. Frontend Development Conventions

- Use functional React components.
- Organize components by feature or responsibility.
- Keep API calls in dedicated modules.
- Avoid duplicating business logic in multiple screens.
- Display useful validation and error messages.
- Include loading and empty states.
- Use consistent naming and styling.
- Prefer reusable components where they genuinely reduce duplication.
- Do not hardcode database records into production screens.

See the [frontend guide](../frontend/INTEGRATION.md) for the shared components.

## 9. Testing Strategy

Testing is part of implementing a feature, not an optional final step.

### Database Tests

Check:

- Valid inserts succeed.
- Required fields reject `NULL`.
- Foreign keys reject nonexistent references.
- Check constraints reject invalid values.
- Relationships return correct results.
- Functions, triggers, and views behave as intended.
- Multi-step transactions maintain consistency.

### Backend Tests

Check:

- Correct responses for valid requests.
- Correct behavior for missing or invalid input.
- Appropriate HTTP status codes.
- Correct handling of nonexistent records.
- Database errors are handled safely.
- Related operations preserve data integrity.

### Frontend Tests

Check:

- Forms accept and validate input correctly.
- Records display correctly.
- Create, update, and delete actions work.
- Errors are understandable.
- The interface reflects the latest saved data.

### Integration Tests

Verify complete workflows, for example:

```text
Create customer
    ↓
Record measurements
    ↓
Create order
    ↓
Add dress
    ↓
Assign production work
    ↓
Record payment
    ↓
Complete and deliver
```

Each workflow should be tested using realistic sample data.

## 10. Definition of Done

A feature is complete only when:

- [ ] Its business requirement is understood.
- [ ] The design is consistent with related features.
- [ ] Code follows agreed conventions.
- [ ] Relevant database constraints are implemented.
- [ ] Valid and invalid scenarios have been tested.
- [ ] Existing functionality still works.
- [ ] Any affected documentation is updated.
- [ ] No credentials or unnecessary files are committed.
- [ ] The change is committed to a feature branch.
- [ ] The other team member has reviewed the pull request.
- [ ] The feature has been merged into `main`.

A feature can be marked **implemented locally** before it satisfies the full Definition of Done.

## 11. Development Phases

| Phase | Result |
|---|---|
| 1. Repository and database foundations | Completed |
| 2. Core database | Completed |
| 3. Views, functions, procedures and triggers | Completed |
| 4. Backend API | Completed |
| 5. Frontend | Completed |
| 6. Integration | Completed |

## 12. Task Coordination

We will coordinate work through GitHub issues, pull requests, and direct discussion.

Each task should specify:

- What needs to be built.
- Who is responsible.
- Which files or components are likely to change.
- Dependencies on other tasks.
- Acceptance criteria.
- How completion will be tested.

### Parallel Development

Parallel work is encouraged when responsibilities are sufficiently independent.

For example:

- Developer A: Customer and Measurement API.
- Developer B: Employee and Production API.

However, shared database changes and API contracts must be agreed upon before dependent implementation.

Avoid both developers independently changing the same shared architecture without coordination.

## 13. Technical Decision Log

The main design decisions are in section 5. For a new one, use this format:

```text
Title:
Date:
Status: Proposed / Accepted / Superseded

Problem:
Options considered:
Decision:
Reasoning:
Consequences:
```

Examples of decisions worth documenting:

- Why PostgreSQL was selected.
- Why the system uses a separate backend API.
- Why measurement history is preserved.
- Whether measurements belong to orders or dresses.
- How inventory consumption is recorded.
- How order and dress statuses are represented.

Do not create a formal decision record for every minor implementation detail.

## 14. Communication Expectations

- Raise design questions early.
- Share changes that affect another developer's work.
- Explain important decisions rather than simply announcing them.
- Ask for review before integrating major changes.
- Keep the repository and documentation aligned with the implementation.
- Avoid introducing new libraries or architectural patterns without discussion.
- If a design changes, update its dependent code and documentation.

The goal is not merely to divide tasks. Both team members should understand the overall system well enough to explain, maintain, and extend it.

---

**Project principle:** Design deliberately, implement incrementally, test continuously, and keep both developers in sync.
