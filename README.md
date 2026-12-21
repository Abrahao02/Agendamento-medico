# Medical Scheduling

English | [Português](README.pt-BR.md)

A scheduling platform for independent healthcare professionals. Professionals manage availability, appointments, patients and financial summaries; patients request appointments through a public link without creating an account.

The project brings together a React frontend, Firebase Functions backend and Stripe subscription integration. It demonstrates product development, external integrations and operational business rules.

## The problem

Manual appointment requests make it difficult to track available times, changes and patient confirmations. This application centralizes the calendar and provides a public booking page while keeping sensitive operations in the backend.

### Implemented capabilities

- Authentication, email verification and password recovery with Firebase Authentication.
- Public appointment requests, availability management, locations and consultation types.
- Professional calendar, patient management and appointment status tracking.
- Dashboard with appointment indicators, estimated revenue and expenses. Appointment values do not establish that payments were received.
- Free/PRO plans, Stripe Checkout, subscription management and webhook handling.
- Different healthcare professional categories and legal information pages.

WhatsApp features open links with prefilled messages; a person sends the message. They do not establish automatic reminders or delivery confirmation. An online consultation type does not provide a built-in video consultation service.

## Demo and screenshots

[Hosting address](https://etna-agendamento-medico.web.app/) · [CI runs](https://github.com/Abrahao02/Agendamento-medico/actions)

The deployed application can differ from the repository. Screenshots below render the real page components with mocked data hooks, fictional patients and no external service requests. They are illustrative views, not production metrics or end-to-end validation.

### Dashboard

![Dashboard with fictional demonstration data](docs/images/dashboard-demo.png)

### Daily agenda

![Daily agenda with fictional demonstration data](docs/images/agenda-demo.png)

To reproduce these images after installing dependencies and Playwright Chromium:

```bash
node scripts/capture-portfolio.mjs
```

The renderer uses an isolated local preview server, replaces data hooks with fixtures and blocks requests to external origins. It does not change the production entry point or authenticate a real user. Mobile previews are generated under the ignored `test-results/portfolio/` directory.

## Architecture

```mermaid
flowchart LR
    Patient[Patient] --> Public[Public booking page]
    Professional[Professional] --> React[React dashboard]
    Public --> Functions[Firebase Functions v2]
    React --> Auth[Firebase Authentication]
    React --> Firestore[(Firestore)]
    React --> Functions
    Functions --> Firestore
    Functions <--> Stripe[Stripe]
```

**Frontend:** React 19, JavaScript, React Router, Vite, CSS and Recharts.

**Backend:** TypeScript, Firebase Functions v2, Firebase Admin SDK.

**Infrastructure/integrations:** Firestore, Firebase Authentication/Hosting, Stripe.

| Location | Responsibility |
| --- | --- |
| `src/` | Pages, UI components, hooks, services and business utilities |
| `functions/` | Public booking, plan validation and Stripe functions |
| `firestore.rules`, `firestore.indexes.json` | Access rules and query indexes |
| `firebase.json` | Shared Firebase configuration |
| `src/docs/` | Technical documentation; some historical material is in Portuguese |
| `src/__tests__/` and `*.test.*` | E2E specifications, test setup and unit/integration tests |
| `docs/images/`, `scripts/capture-portfolio.mjs` | Fictional portfolio previews and their renderer |

`init/` is a preserved legacy Functions scaffold, not the deployed backend. Data Connect schemas/generated clients are preserved and still declared as a local dependency, but no use was identified in the current application flow. `ia/` contains project context; the complementary activities report is academic material. Unrelated work projects are excluded from this repository.

## Local setup

Use **Node.js 24 and npm**, matching the Functions runtime and CI. Firebase configuration is required for the application; Stripe configuration is required for subscription operations.

```bash
git clone https://github.com/Abrahao02/Agendamento-medico.git
cd Agendamento-medico
npm ci
npm --prefix functions ci
```

Copy `.env.example` to `.env.local` (`Copy-Item .env.example .env.local` in PowerShell, or `cp .env.example .env.local` in a POSIX shell) and fill in the Firebase web application configuration.

| Variables | Purpose |
| --- | --- |
| `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID` | Firebase web application settings |
| `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` | Additional fields required by the current configuration validator |
| `VITE_FIREBASE_FUNCTIONS_REGION` | Optional; defaults to the Functions client's `us-central1` |
| `VITE_PUBLIC_SCHEDULE_SKIP_OCCUPIED_FETCH` | `1` or `true` forces degraded mode: no slot selection, with WhatsApp contact instead |
| `VITE_STRIPE_PUBLISHABLE_KEY`, `VITE_STRIPE_PRICE_ID` | Subscription checkout configuration |
| `VITE_APPS_SCRIPT_URL` | Optional email integration; verify its activation before relying on it |

`VITE_` variables are bundled into the frontend. Server secrets belong in Firebase Secret Manager, not these variables.

With Firebase CLI installed, select your own development project:

```bash
firebase login
firebase use --add
```

The local project selection is saved in the ignored `.firebaserc`. For Stripe operations, configure `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` using `firebase functions:secrets:set`, then configure the product, price, webhook and events as described in the [Stripe documentation](src/docs/DocumentacaoStripe.md). The UI advertises 10 confirmed appointments per month on FREE and PRO at R$49/month; actual billing depends on the Stripe price configuration.

```bash
npm run dev
```

The usual development URL is `http://localhost:5173`. Local development still uses the configured Firebase project: emulator configuration alone does not connect the app to emulators. Use a development project and Stripe test mode for operations that write data.

## Tests and evidence

```bash
npm run lint
npm run test:run
npm run test:coverage -- --run
npm run build
npm --prefix functions run build
```

For the login E2E scenarios with mocked Firebase services:

```bash
npx playwright install chromium
npm run test:e2e -- src/__tests__/e2e/login.spec.js --project=chromium
```

On **2026-12-21**, the application at commit [`04cfd5e`](https://github.com/Abrahao02/Agendamento-medico/commit/04cfd5e7c4ab6409b90fdbc6f8db1ac770a72a2b) passed 205 unit/integration tests, six mocked login E2E tests, lint and both builds. Lint reported 12 warnings; the frontend build reported CSS import ordering, mixed import and chunk-size warnings. Local checks used Node 20.20.2; the [remote CI passed with Node 24](https://github.com/Abrahao02/Agendamento-medico/actions/runs/50894505068). These results describe that application revision, not arbitrary future commits or production behavior.

CI runs lint, tests/coverage and frontend/backend builds for `main`, `develop` and `v10.0`. It does not run E2E or deploy Firebase. The separate Hosting workflow only offers a manually triggered build.

See the [validation record](src/docs/ValidacaoV10.md), [test guide](src/__tests__/README.md) and [technical test documentation](src/docs/DocumentacaoTests.md). Some booking E2E scenarios remain disabled until isolated professional/availability fixtures are provided.

## Decisions and limitations

- Public appointment creation and subscription operations use backend functions; ordinary authenticated operations use the Firebase SDK with Firestore access rules.
- When occupied slots cannot be retrieved reliably, the public page disables automatic booking and offers professional contact instead.
- Financial summaries are derived from appointment status and recorded expenses, rather than bank or payment reconciliation.
- Concurrency, timezone behavior, plan limits, Firestore isolation and complete Stripe lifecycle behavior need dedicated isolated validation. Existing tests do not establish complete coverage of these areas.
- Pagination, query costs, monitoring, recovery and abuse prevention require evaluation before wider use.
- Legal pages do not establish compliance of the actual data-processing operation.

## Repository and deployment

Local files, pushed GitHub commits and the deployed Firebase version are separate states. A push or merge does not deploy this application.

```bash
git fetch origin
git status -sb
git branch -vv
git rev-list --left-right --count HEAD...@{upstream}
```

Use the last command in a POSIX shell; in PowerShell, quote the revision argument: `git rev-list --left-right --count 'HEAD...@{upstream}'`. The two counts show local-only and remote-only commits. `0 0` means matching histories; also inspect uncommitted files with `git status`.

Manual deployment, only after selecting and validating the intended Firebase project:

```bash
npm run build
npm --prefix functions run build
firebase deploy --only hosting,functions
```

Rules/indexes can be published separately using `firebase deploy --only firestore`, after reviewing access behavior. This documentation refresh performs no deployment or data migration.

Further reading: [technical index](src/docs/README.md), [backend](src/docs/DocumentacaoBackend.md), [services](src/docs/DocumentacaoServices.md).

Built by Eduardo de Sá Abrahão. Technical questions: [repository issues](https://github.com/Abrahao02/Agendamento-medico/issues).
