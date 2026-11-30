# Job Hunt architecture

[Español](architecture.es.md)

Job Hunt is a static browser app. The hosted demo uses fictional records and an expiring local cache. The current local setup uses persistent browser storage. The standalone personal download is a release milestone.

| Area | Where to start | Responsibility |
| --- | --- | --- |
| Workspace | [app.js](../client/app.js), [workspace-storage.js](../client/workspace-storage.js) | Navigation and records, with storage reads and writes in a separate module. The demo cache has a fixed seven-day expiry. |
| Search and screening | [search-profile.js](../client/search-profile.js), [screening.js](../client/screening.js) | Search criteria, listing fit, source and work-authorisation checks. The Greenhouse request currently lives in the app entry point. |
| Approvals | [packs.js](../client/packs.js), [applications.js](../client/applications.js) | Draft review and application gating. Approvals are tied to the reviewed content and route. |
| Documents | [cv-pdf.js](../client/cv-pdf.js), [mail-format.js](../client/mail-format.js) | Shared CV pagination for preview and export, document checks and attachment creation. |
| Autofill | [chrome-helper](../chrome-helper/) | Optional extension. The user selects fields to fill on the intended site. |

## Data and deployment

The demo and local copy use different storage keys. Workspace backup and restore support manual transfer. Search links and the optional board lookup contact external providers. The app expects the hosted demo to run as a Kotodama Familiar, which serves the static files. Platform internals and deployment-engine documentation live in the Kotodama repository.

Review changes on `staging` and promote an approved revision to `main`. See the [release plan](release-plan.md) for what has been verified and what remains. Run `node --test` for the [workspace regression tests](../tests/). Those tests use a simulated DOM. Browser layout and installation are release checks.
