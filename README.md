# MediStore

[![CI](https://github.com/saad-waghoo/medistore/actions/workflows/ci.yml/badge.svg)](https://github.com/saad-waghoo/medistore/actions/workflows/ci.yml)

An electronic health records platform for patients, doctors, pharmacists and administrators, built around one question: **who is allowed to read this chart, and can we prove it?**

TypeScript end to end: MongoDB, Express 5, React 18 and Node, with request schemas shared between the API and the web app.

**Live demo: [medistore-kjsse.vercel.app](https://medistore-kjsse.vercel.app)**, with one-click demo accounts for every role. The free API server sleeps when idle, so the first sign-in can take up to a minute. The AI features run locally (see below).

![A tour of MediStore: the landing page, then signing in as a doctor](docs/demo/overview.gif)

## Try it in one command

```bash
npm install
npm run dev:memory
```

This starts a throwaway in-memory MongoDB, seeds six months of realistic demo data, and opens the API on `:4000` and the web app on [localhost:5173](http://localhost:5173). Nothing to install, nothing persisted. Every demo account uses the password `MediStore-Demo1`:

| Role | Email | Try this |
|---|---|---|
| Patient | `maya@medistore.dev` | Book a visit, log blood pressure, see every clinician who opened your chart |
| Doctor | `dr.chen@medistore.dev` | Prescribe amoxicillin to Maya (penicillin allergy) and watch the class-level warning |
| Pharmacist | `pharmacy@medistore.dev` | Look up that Rx number, confirm identity, dispense a fill |
| Admin | `admin@medistore.dev` | Create a staff account, review the emergency-access log |

### With the AI features (optional)

```bash
npm run ml:setup   # once: Python venv, public datasets, trains the triage model (~15 min)
npm run dev:ml     # in a second terminal: the internal ML service on 127.0.0.1:8000
```

Without the ML service the rest of MediStore works normally and the AI buttons explain that they're switched off.

## Machine learning, evaluated

Four features use pretrained models, each measured against a baseline on **public or synthetic data only**: no real
health records were used to build, tune or test anything. Details, methods and failure cases are in
[ml/reports/REPORT.md](ml/reports/REPORT.md).

| Feature | Baseline | MediStore | The number that keeps it honest |
|---|---|---|---|
| **Symptom-to-specialty triage** for patients booking a visit | 18.4% (majority class) | 98.1% test accuracy | 68.2% on fresh lay-language phrasing; emergencies are caught by auditable rules, not ML |
| **Plain-English patient search** ("patients on metformin with high BP") | F1 0.26 (dense retrieval) | F1 1.00 on held-out queries | F1 0.75 on deliberately awkward queries; the UI shows how every query was read |
| **History summarisation** (Qwen2.5-1.5B + record-derived facts + hallucination guard) | 0.76 medication recall (LLM alone) | 1.00 recall, 0 unsupported claims across 40 patients | The guard checks entities, not relations, so the narrative is labelled for checking |
| **Prescription OCR** (DSP preprocessing + docTR) | 85.6% field accuracy on raw phone photos | 99.9% with image processing | Harsh photos with hard shadows: 50.6% → 78.9%; handwriting-style fonts are harder still |

Data: [Synthea](https://github.com/synthetichealth/synthea) synthetic patients (also imported into the demo, so search has
60 realistic charts to work on), the Apache-2.0 [gretelai/symptom_to_diagnosis](https://huggingface.co/datasets/gretelai/symptom_to_diagnosis)
dataset, hand-written out-of-distribution symptom sets, and prescriptions rendered and photographed in software.

The ML service is internal. The API stays the gatekeeper: it checks access, sends each feature only what it needs (a
doctor's search covers only their own patients and carries no names), and audits every call. Triage logs the
suggestion, never the symptoms.

### See it working

Recorded from the running app with the demo data. The captions are added for this README.

**Symptom triage.** A patient describes their symptoms while booking; MediStore suggests a specialty and pre-selects a
matching doctor. Emergency symptoms bypass the model entirely.

![Symptom triage: heartburn is routed to gastroenterology, crushing chest pain triggers an emergency warning](docs/demo/triage.gif)

**Plain-English search.** Each query is turned into exact conditions, shown back to the doctor, and every match lists
the evidence from the record.

![Plain-English patient search, including a negated query](docs/demo/search.gif)

**History summary.** The language model writes only the narrative; problems, medications and vitals are copied from the
record. (The wait for the model is sped up in this recording.)

![Summarising a patient's history](docs/demo/summary.gif)

**Prescription OCR.** A pharmacist photographs a paper prescription; MediStore reads the fields and finds the matching
prescription on file.

![Reading a photographed prescription into structured fields](docs/demo/ocr.gif)

## What makes it more than CRUD

**Access is a relationship, not a role.** Being a doctor isn't enough to open a chart. A doctor needs an active *care link* with that patient, created when the patient books with them or an admin assigns them. Without one, the API answers `404`, not `403`, so it doesn't even confirm the patient exists. One function (`requireChartAccess`) guards every clinical route.

**Break-glass emergency access.** A doctor can open an unfamiliar chart by stating a reason (15+ characters). Access expires after four hours, shows in purple on every screen, appears in the patient's own access log, and is counted on the admin dashboard for review.

**Least privilege for staff.** Pharmacists never see the chart. They see the prescription plus the two facts needed to dispense safely: date of birth and allergies. Admins manage people and access but have no route into clinical content at all.

**An audit log nobody can edit.** Every chart view, write, sign-in and denial is recorded. Writes are awaited, so a request fails rather than returning patient data unlogged. The model blocks update and delete, and patients can read who accessed their record.

**Clinical safety checks.**
- Prescriptions are screened against recorded allergies by drug class, so a penicillin allergy blocks amoxicillin. Overrides need an explicit acknowledgement and are flagged on the prescription and in the audit log.

  ![Prescribing amoxicillin to a patient with a penicillin allergy triggers a drug-class warning](docs/demo/allergy.gif)

- Dispensing is a single atomic MongoDB update, so five pharmacists clicking at once can't over-fill a prescription (this is tested).
- Records are append-only. Corrections are amendments with a reason, and the original text is kept.
- A partial unique index makes double-booking a doctor impossible at the database level.

## Security

| Concern | How it's handled |
|---|---|
| Privilege escalation | Public sign-up can only create patients. Staff are issued by admins with a one-time temporary password they must change. |
| Mass assignment | Every request body is parsed by a zod schema that strips unknown keys. Author, prescriber and patient always come from the session. |
| NoSQL injection | Schemas accept only the primitive types each field expects, so `{"$gt": ""}` is rejected with a 400. |
| Token theft | 15-minute access tokens are held in memory only. Refresh tokens are opaque, httpOnly, path-scoped cookies, stored hashed, rotated on every use, with reuse detection that revokes the whole session family. |
| Revocation | Every request checks that the session and user are still live, so sign-out, disabling an account and password changes take effect immediately. |
| CSRF | Cookie endpoints require a custom header, which forces a CORS preflight that the origin allowlist rejects. |
| Brute force | Per-IP rate limits, plus a 15-minute lockout after five failures. Unknown emails take the same time and return the same message as wrong passwords. |
| JWT hardening | HS256 pinned, issuer and audience checked, secrets must be 32+ characters and differ from each other, and the app refuses to boot otherwise. |
| Data exposure | Explicit response mappers (no `res.json(doc)`), `Cache-Control: no-store`, helmet headers, 100 KB body limit, and logs that drop auth headers, cookies and query strings. |

## Tests

```bash
npm test
```

70 API tests run against a real in-memory MongoDB. They cover the attacks above, not just the happy paths: registering as admin, forged and `alg: none` JWTs, refresh-token replay, cross-patient reads, unauthorised amendments, concurrent double-booking and over-dispensing, allergy overrides, audit immutability and CORS.

## Project layout

```
packages/shared   Roles, permission matrix, zod schemas, allergy classes, API types
apps/api          Express 5 API: routes, models, access control, audit, tests, seed
apps/web          React + Vite + Tailwind app, code-split by role
ml                Python: triage, search, summarisation, OCR; training, evaluation, FastAPI service
```

## Running against a real database

```bash
cp apps/api/.env.example apps/api/.env   # fill in MONGODB_URI and two JWT secrets
npm run seed                             # wipes and seeds the database
npm run dev
```

## Deploying

- **API (Railway, Render or Fly):** `apps/api/railway.json` builds with `npm run build --workspace=@medistore/api` and health-checks `/api/v1/health`. Set `NODE_ENV=production`, `MONGODB_URI`, both JWT secrets, `CORS_ORIGINS=https://your-web-app` and `TRUST_PROXY=1`.
- **Web (Vercel):** root `apps/web`, build `npm run build`, output `dist`. `apps/web/vercel.json` proxies `/api/*` to the API, so the refresh cookie is first-party (browsers that block third-party cookies, such as Safari, would otherwise sign people out on every reload). Point that rewrite at your API and leave `VITE_API_URL` unset; with the proxy in front, set the API's `TRUST_PROXY=2`. Set `VITE_DEMO=false` to hide the demo accounts.

## Limits

This is a portfolio project, not a certified EHR. The drug-class table is illustrative, not a clinical database (a real system would use RxNorm). Don't store real health information in it.
