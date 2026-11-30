# Job Hunt

English · [Español](README.es.md)

A job-search workspace for technical project managers. It brings recruiter outreach, vacancy screening, and application documents into one review workflow.

The public edition is a self-contained portfolio demo. It opens with a fictional candidate, two recruiter records, and a sample vacancy. You can run it locally without API keys or a database.

## Demo and personal use

The Kotodama Familiar is the portfolio demo and uses fictional records. A downloadable personal edition is planned for GitHub Releases. It will run independently of Kotodama, with its own local workspace. For now, the repository can be run locally using the steps below.

## Run locally

From the repository root, start a static server with Python 3.

```sh
python3 -m http.server 8000 --directory client
```

Open [the local demo](http://localhost:8000) in a modern browser.

## Search for your own role

Open **Opportunities → Job search profile**. Enter a target role, optional alternate job titles and keywords, and a location for search links. The demo starts with technical project management as an example.

Saving updates the LinkedIn and web search links, the Greenhouse board scanner, and the match notes on saved vacancies. The scanner accepts any saved title and, when keywords are supplied, requires at least one keyword in the title or description. Location is used by the search links. Search preferences are saved in your browser and included in workspace backups.

## Try an application

1. Open **Applications** and expand the sample listing. Review its source and work-authorisation notes, then approve the listing.
2. Choose **Review CV and cover letter**. Edit either document, preview the CV PDF, and approve each document. Changes to an approved document require a new approval.
3. Return to **Applications** and choose **Apply**. Download the CV as PDF or Word, download the cover letter, or copy the autofill profile. The sample employer link points to `example.com`.
4. In **Recruiters**, open a draft to review the email, cover letter, and CV. Approve all three to export an `.eml` draft with attachments. Set a recruiter’s stage to **Contacted** or **Replied** to see how completed outreach is marked.

## What the demo shows

| Area | Behaviour |
| --- | --- |
| Recruiter pipeline | Search and filter records by market, track outreach, and distinguish contacted recruiters at a glance. |
| Vacancy screening | Record an official source and sponsorship evidence. The app flags fit, missing evidence, and suspicious language for review. The checks cannot establish whether an employer is actively hiring. |
| Application studio | Edit and approve versioned outreach materials. Recipient, subject, and document changes affect approval. |
| CV export | Preview and export a selectable-text PDF with a two-page limit. Preview and export share pagination, including the two-column education and skills layout where it fits. The fictional CV includes market-specific work-authorisation wording. |
| Chrome helper | Review a list of matching empty contact fields and fill the selected fields on the intended application site. |
| Workspace | Keep edits in browser-local storage and export or restore a JSON backup. |

## Project structure

- [client/](client/) contains the responsive interface and application logic in HTML, CSS, and JavaScript.
- [client/cv-pdf.js](client/cv-pdf.js) handles pagination and PDF rendering.
- [client/mail-format.js](client/mail-format.js) checks documents and builds Word files and email drafts.
- [chrome-helper/](chrome-helper/) contains the optional Manifest V3 extension and its [installation and usage guide](chrome-helper/README.md).

The public demo runs locally in a browser profile. Live Gmail, cross-device database sync, and scheduled discovery belong to the private deployment. The public edition can export an email draft and open a verified application route for manual submission.

## Engineering and privacy

Open **About** in the demo for the project story. The hosted demo caches workspace changes in the same browser for up to 24 hours. Refreshing during that period restores the workspace. On the first visit after expiry, the app discards the expired cache and starts fresh. A copy run on localhost stores its workspace in the browser. Backup and restore support manual transfer to another browser or computer. Keep exported backups private. Board lookups contact external job sites when used.

The release review will verify backup compatibility, data consistency, and the separation between the fictional demo and personal installs. It will document what data each edition handles, external requests and hosting logs, and applicable privacy obligations before publication. [GDPR text](https://eur-lex.europa.eu/eli/reg/2016/679/oj)

## Contributing

Read the [engineering standards](AGENTS.md) before changing the app or releasing a build.
