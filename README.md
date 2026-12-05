# Lodestar

English · [Español](README.es.md)

[Portfolio brief](docs/portfolio.md) · [User guide](docs/user-guide.md) · [Security and privacy](docs/security.md)

Lodestar brings recruiter outreach, job screening, and application documents into one workspace. Set your own target role, organise your search, and review each application before sending it.

A well-organised job search should be within reach of anyone. Lodestar is built to be free to use, with a personal edition you can run on your own computer. You can try the public demo with sample data or start with your own search. The core workflow runs without API keys or a database you have to set up.

**Your workspace lives on your computer.** The installed edition stores your profile, applications and drafts in a local SQLite database. You decide what to send, submit or export.

## Use your own AI

In **Application Studio**, fill in the role and job description. Open **Use your own AI**, add the verified achievements you want to share, and choose **Copy AI prompt**. Paste it into the AI tool you use and answer any follow-up questions before asking for the draft. Review the result against your source CV.

In setup, use **Where and in which languages?** to save target regions and default writing languages. In Application Studio you can change the CV, cover letter and recruiter-message language for the current AI prompt. The built-in draft templates remain English and Spanish. For scripts outside the built-in PDF font, use **Print or save PDF** in the CV preview or download the Word version.

Lodestar creates the prompt in your browser. The AI provider only receives what you choose to paste.

**Planned: Connect your AI.** The personal edition will try local AI first. The model will be available from Settings, where users can also choose a supported ChatGPT or Claude connection when available. Copying a prompt is available today. If we add a connection, Lodestar will show what it sends, which provider receives it, and whose account pays before the first rewrite. [Release requirements](docs/release-plan.md#connect-your-ai)

## Review the project

[Architecture](docs/architecture.md) · [Automated tests](tests/) · [Dependencies and support](docs/dependencies.md) · [Release plan and status](docs/release-plan.md)

## Demo and personal use

Lodestar is a downloadable web app. GitHub Releases will provide the versioned ZIP. It runs in your browser on your own computer, with a choice between fictional sample data and your own local workspace. Until a release is published, run the repository locally with the steps below.

## Open the personal ZIP

Extract the ZIP before opening Lodestar. In the extracted folder, double-click **Open Lodestar.command** on Mac or **Open Lodestar.cmd** on Windows. The launcher opens the app in your browser. Leave the launcher window open while you use Lodestar. If the launcher asks for Python, install [Python 3](https://www.python.org/downloads/) and try again.

If setup is needed, Lodestar checks what is installed, explains the Python or Ollama step, and downloads the optional model after you choose **Download AI model**. You can continue without local AI and return from **Set up local AI**.

The launcher saves the workspace to SQLite in your user data folder. Safari and Chrome can reopen the same saved workspace on this computer when you choose the same workspace mode. Use **Export backup** before clearing browser data or moving to a different computer.

#### Updating an installed copy

Open Lodestar and select **Export backup**. Wait until the workspace shows it has been saved, then close Lodestar and its launcher window. Unzip the new release into a new folder and open it with the same launcher you used before. Choose your existing workspace mode. Your applications, recruiter history, drafts and approvals are read from the same SQLite database. Keep the backup somewhere private.

On Mac, the database is in `~/Library/Application Support/Lodestar/`. On Windows, it is in `%LOCALAPPDATA%\Lodestar\`. You can remove the old app folder after checking your workspace in the new copy. Keep the data folder to retain your records. The website demo and the installed workspace use separate storage.

Developers can build the ZIP with `python3 packaging/build.py dist/Lodestar.zip` and check it with `python3 packaging/check.py`.

## Run locally

The current setup runs in your browser and uses Python to open the app on your computer. You can download the files without a GitHub account or Git.

1. Open the [Lodestar repository](https://github.com/alexholmesv/job-hunt-portfolio), click the green **Code** button, and choose **Download ZIP**.
2. Open **Downloads** and extract the ZIP. On a Mac, double-click it. On Windows, right-click it and select **Extract All**. Open the extracted folder that contains `README.md` and the `client` folder.
3. Start the app using the instructions for your computer.

### macOS

1. Open **Terminal** from Spotlight. Type `cd`, then one space. Drag the extracted folder from Finder into Terminal and press **Return**. This tells Terminal where the app files are.
2. Paste the command below and press **Return**.

   ```sh
   python3 -m http.server 8000 --bind 127.0.0.1
   ```

### Windows

1. Open the extracted folder in File Explorer. Click its address bar, type `cmd`, and press **Enter**. A Command Prompt opens in that folder.
2. Paste the command below and press **Enter**.

   ```bat
   py -3 -m http.server 8000 --bind 127.0.0.1
   ```

### Open the app and keep your work

Open [http://localhost:8000](http://localhost:8000) in Chrome. Leave Terminal or Command Prompt open while you use the app.

To stop it, return to that window and press **Ctrl+C**. To use it again, repeat the start command and open the same address in the same browser profile. Your workspace is stored in that browser. Use **Export backup** to keep a copy before clearing browser data or switching computers.

If the command says Python is missing, install [Python 3](https://www.python.org/downloads/), reopen Terminal or Command Prompt, and try again. If the browser shows a list of files or a 404, check that you started from the folder containing `client`.

In **Target companies**, add a public Greenhouse or Ashby board URL to a company. **Check careers feed** shows openings that match your search and records the last successful check. Review the listing and sponsorship evidence before saving.

Use **Check priority companies** to look for matching postings across your saved priority companies. You can also enable a daily check while Lodestar is open. The browser keeps the latest results and preserves them if a feed becomes unavailable.

To restore a backup, open the same workspace mode and choose the file in **CV library**. Lodestar checks the file before replacing your workspace. Imported drafts keep their text and require fresh approval.

## Search for your own role

On the welcome screen, enter a target role or choose **Try with sample data**. Your own workspace starts empty. Before drafting an application, open **CV library** and save a candidate profile. The profile supplies the experience and contact details for your drafts.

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
| CV export | Preview and export a selectable-text PDF with a two-page limit. Preview and export share pagination, with education and skills in the same reading order as the rest of the CV. The fictional CV includes market-specific work-authorisation wording. |
| Chrome helper | Review a list of matching empty contact fields and fill the selected fields on the intended application site. |
| Workspace | Keep edits in browser-local storage and export or restore a JSON backup. |

## Project structure

- [client/](client/) contains the responsive interface and application logic in HTML, CSS, and JavaScript.
- [client/cv-pdf.js](client/cv-pdf.js) handles pagination and PDF rendering.
- [client/mail-format.js](client/mail-format.js) checks documents and builds Word files and email drafts.
- [chrome-helper/](chrome-helper/) contains the optional Manifest V3 extension and its [installation and usage guide](chrome-helper/README.md).

The public demo runs locally in a browser profile. Live Gmail, cross-device database sync, and scheduled discovery belong to the private deployment. The public edition can export an email draft and open a verified application route for manual submission.

## Engineering and privacy

Open **About** in the demo for the project story. The hosted demo caches workspace changes in the same browser for up to 7 days. Refreshing during that period restores the workspace. On the first visit after expiry, the app discards the expired cache and starts fresh. When you use the personal launcher, Lodestar stores your workspace in SQLite on your computer. Backup and restore support manual transfer to another browser or computer. Keep exported backups private. Board lookups contact external job sites when used.

The release review will verify backup compatibility, data consistency, and the separation between the fictional demo and personal installs. It will document what data each edition handles, external requests and hosting logs, and applicable privacy obligations before publication. [GDPR text](https://eur-lex.europa.eu/eli/reg/2016/679/oj)

## Checks

With Node.js 24 installed, run `node --test` from the repository root. The tests cover the application approval flow, PDF and email export, search matching, and workspace expiry. GitHub Actions also checks JavaScript syntax. These checks use a simulated DOM. Browser layout and installation are verified separately.

## Contributing

Read the [engineering standards](AGENTS.md) before changing the app or releasing a build.

See the [dependency inventory](docs/dependencies.md) for runtimes, integrations and support windows.
