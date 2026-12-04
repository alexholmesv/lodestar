# Lodestar architecture

[Español](architecture.es.md)

[User guide](user-guide.md) · [Security and privacy](security.md)

Lodestar is a static browser app. The hosted demo uses fictional records and an expiring local cache. The current local setup uses persistent browser storage. The standalone personal download is a release milestone.

| Area | Where to start | Responsibility |
| --- | --- | --- |
| Workspace | [app.js](../client/app.js), [workspace-storage.js](../client/workspace-storage.js) | Navigation and records, with storage reads and writes in a separate module. The demo cache has a fixed seven-day expiry. |
| Search and screening | [search-profile.js](../client/search-profile.js), [screening.js](../client/screening.js) | Search criteria, listing fit, source and work-authorisation checks. [greenhouse-board.js](../client/greenhouse-board.js) handles the optional Greenhouse lookup. |
| Approvals | [packs.js](../client/packs.js), [applications.js](../client/applications.js) | Draft review and application gating. Approvals are tied to the reviewed content and route. |
| Documents | [cv-pdf.js](../client/cv-pdf.js), [mail-format.js](../client/mail-format.js) | Shared CV pagination for preview and export, document checks and attachment creation. |
| Autofill | [chrome-helper](../chrome-helper/) | Optional extension. The user selects fields to fill on the intended site. |

## From job search to application

```mermaid
flowchart LR
  Search["Search profile"] --> Listing["Saved listing"]
  Listing --> Review["Source, work authorisation and listing review"]
  Listing --> Draft["CV and cover letter drafts"]
  Review --> Queue["Approved application"]
  Draft --> Queue
  Queue --> Export["PDF and Word exports"]
  Queue --> Form["Employer form, submitted by the user"]
```

A search profile combines a target title, aliases and optional keywords. It drives outbound search links and filters public Greenhouse results when the hosting policy permits that request. A listing can also be added by hand. Fit, source evidence and work authorisation are evaluated separately. For example, a title can match even when the source still needs verification.

The application queue checks that the current listing matches the fields the user approved, that screening permits proceeding, and that the related draft pack has approved documents. The employer form opens in a separate tab. Users review and submit their own applications, then mark the application as submitted in Lodestar.

Recruiter outreach uses a separate route. Email export requires approval of the email, CV and cover letter. It produces an email draft with attachments for the user to open in their mail client.

## How approval and export stay aligned

Listing approval stores a snapshot of the reviewed listing fields. Each document approval is compared with the current document text, subject and recipient or portal. If those values change, approval is no longer valid. The application panel checks readiness again before opening the employer form or exporting approved documents.

The CV renderer builds the page layout once per render. The on-screen preview draws that layout on canvases and the exporter writes selectable text in a PDF. Both paths use the same single-column layout and two-page limit. Education and skills appear as consecutive sections in the exported text. The document check catches cases such as duplicate headings and unresolved placeholders. The export path uses the same PDF generator when attaching the CV to an email draft.

## How the workspace is stored

The workspace groups recruiter records, listings, CV variants and draft packs with their approvals. A pack links back to a recruiter or listing by ID. The storage module reads and writes a JSON snapshot for the current browser origin. A local copy can restore the earlier storage format.

The hosted demo attaches a fixed expiry to its cache. The browser can restore it within seven days, and the next visit after expiry discards the old snapshot. The local copy uses a separate key and keeps data between sessions. A JSON backup supports manual transfer between computers. Automatic synchronisation and conflict resolution are outside the current public app.

The personal launcher has a SQLite storage adapter under `packaging/workspace_db.py`. It stores one revisioned snapshot per workspace mode in the user’s application-data folder. A transaction checks the expected revision before writing. The package check exercises this API using a temporary database. The browser loads the latest disk snapshot when using the launcher. An empty database can import existing data from that browser automatically. The client queues writes, keeps unconfirmed edits recoverable when browser storage is available, and stops on a revision conflict. The hosted demo and static development setup continue to use browser storage.

The optional extension receives contact details only when the user copies and pastes the autofill profile. The profile includes the intended site origin. The extension checks that origin against the active tab and fills only the supported fields the user selects.

## Deployment and verification

The release is a downloadable ZIP. Its launcher serves the static files on loopback and opens the browser. The browser uses that local origin for workspace storage and the launcher calls local Ollama for optional Qwen features.

Review changes on `staging` and promote an approved revision to `main`. See the [release plan](release-plan.md) for what has been verified and what remains. Run `node --test` for the [workspace regression tests](../tests/). Those tests use a simulated DOM. Browser layout and installation are release checks.

Applications reads current listing and document approvals through `client/application-rules.js`. This module computes readiness without changing state or rendering the page. It preserves the saved listing snapshot format. `client/applications.js` renders the review steps and checks readiness again before opening the employer form or exporting approved documents.

`client/cv-preview.js` owns the preview dialog, canvas rendering and CV downloads. It reads the active draft from `client/packs.js`, uses the document generators for exports and clears temporary PDF bytes when the dialog closes.

## Browser integration checks

Run `npm ci`, `npx playwright install chromium --only-shell`, then `npm run test:browser` from the repository root. The suite creates a temporary personal ZIP and an empty SQLite database, then uses fictional records to exercise the application flow. Requests to the local AI endpoints are stubbed. The suite does not require Ollama or an account.
