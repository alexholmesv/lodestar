# Lodestar public release plan

[Español](release-plan.es.md)

**Target:** Distribute Lodestar as a bilingual browser app that people download and run on their own computer. GitHub distributes the files. Each user runs the app and stores their workspace locally.

**Baseline, 30 November 2026:** Public portfolio repository at `64c62fd`. The working tree was clean at review. It contains a static HTML/CSS/JavaScript client, local workspace storage, fictional sample data, a configurable search profile, Greenhouse scanning, document approvals, PDF/Word/email export, a Chrome helper and bilingual guides. No test suite, CI or deployment configuration is checked in. The client currently combines some UI, state and business rules in the same scripts. The interface is in English. An installable public build has not been verified.

## Scope and decisions

- Use the same Lodestar name, logo, and shared workflows in the private workspace and public editions. Validate shared changes in the private workspace first, then bring them into the staging review with fictional data. Compare the user-facing result and check the public diff for private records, credentials, and deployment settings.
- Use fictional data in the public portfolio demo. Keep the personal edition downloadable and local.
- Publish a verified ZIP in GitHub Releases. After extraction, the launcher opens the default browser at a stable local address. Verify Safari and Chrome on macOS and Chrome on Windows. The Chrome form helper remains optional.
- Keep the private job-hunt workspace, recruiter records, credentials and live Gmail integration outside the public build and its fixtures.
- Retain the static architecture. Separate the parts that have demonstrated maintenance or testing needs. Keep a thin UI layer, pure domain rules where feasible, and a small storage boundary. Choose tools in a short decision record.
- Make onboarding, search, application review, install instructions and error states available in English and Spanish. Keep both documentation versions aligned. Use the existing dark theme and improve hierarchy, mobile layout, empty states and keyboard interaction.
- Production release requires a build verified from the staging branch and a go/no-go review. Update the LinkedIn portfolio after the public website is live and its demo, download and GitHub links have been verified.

## Checkpoint · 2 December 2026

- Verified the live Hiya Ashby feed from the hosted preview in Chrome. Priority companies can be checked together and can opt into a daily check while Lodestar is open. A failed source preserves its prior result. Checking when Lodestar is closed remains open.
- Built and smoke-tested the portable personal ZIP from a clean extracted folder. The package includes macOS and Windows launchers and requires Python 3.
- The integration branch includes the privacy dialog, backup recovery, company discovery and the portable ZIP. The staging review still needs GitHub CI, a clean-machine launcher check on macOS and Windows, and browser release checks before public promotion.

## Target Companies

1. **Company index.** Save companies by country, with what they do, why they fit, their careers page, and the hiring contact's role, published work email, source and last-checked date where known. Use Priority, Watch or Exclude. Rank priority matches first and omit excluded companies from new discovery while retaining tracked records.
2. **Discovery and scheduled refresh.** Start with employer careers pages and supported feeds. Use public professional profiles and authorised integrations for relevant recruiters or hiring managers. Record where each detail came from and when it was checked. Queue changes for review and keep the last known details if a source is unavailable. Leave unverified contact details blank.
3. **Opportunity alerts.** Prioritise verified openings at saved priority companies. Retain the source and sponsorship evidence for each vacancy. Test country matching, stale sources, duplicate listings, and preservation of user edits. Keep scheduled checks and notifications optional.

The current slice covers the manual index and ranking. Automated discovery and refresh depend on supported sources and a place to run scheduled checks.

## Release audience and device scope

Lodestar is free and designed primarily for job seekers aged roughly 35–50 who use a computer for document-heavy work. Ship a local browser app for macOS and Windows. Use mobile-first layouts so the workflow stays readable at narrow widths, then use the space available on larger screens. A standalone iPhone or Android release and app-store distribution are outside the initial scope.

Make the first run usable without terminal commands, a developer account, or an AI account. Explain missing prerequisites in English and Spanish, guide the optional Ollama and Qwen setup, and let people start the core workflow while skipping local AI. Check the first run with a clean download and a first-time user before release.

## Build order · 3 December 2026

1. **Workspace design and application flow.** Finish the responsive dark interface, using warm charcoal, orange primary actions and clear focus indicators. On desktop and mobile, move from Opportunities to Applications with an explicit next step. Make approval state, document preview and submission history easy to find. Verify keyboard navigation and readable contrast.
2. **Evidence-led and multilingual documents.** Keep job titles, tools, figures and outcomes tied to source evidence. Ask about missing or conflicting claims before drafting. Save confirmed answers for reuse and let people omit a claim. Use each role to choose what to emphasise, including the distinction between product and project management. Preserve separate interface and writing-language preferences, let users override them per application, and complete Word and selectable PDF support across scripts. Verify the two-page CV limit, extracted reading order, and rendering without repeated sections.
3. **Local AI first.** Compare Qwen, Ministral, DeepSeek and Gemma on the same fictional cases in English, Spanish and Japanese. Build the first personal-edition integration on a local runtime. Show the model size before download. Resolve open questions in Lodestar before drafting and review fact-linked suggestions before saving. Keep the public demo free of model calls. Put authorised ChatGPT and Claude connections in Settings as optional paths, subject to provider and privacy review. Keep Copy AI prompt available without a connection.
4. **Discovery and recruiter relationships.** Maintain target companies by country, with Priority, Watch or Exclude preferences. Refresh official careers feeds and documented work contacts, with last-checked dates and clear status for stale or unverified listings and sponsorship. Prioritise verified openings for watched employers marked Priority. Add Stay in touch for past recruiters, with reminders and reviewable reconnect drafts. Validate a recruiter-side document exchange before building an API.
5. **Application handoff and sending.** Open the employer form with the correct Chrome autofill profile and keep upload and final submission under the user’s control. Offer email through the user’s preferred client, keeping the approved CV and letter together where client support permits. For hosted Gmail, verify the production send permission and keep the no-Google path available. Require approval of each document being sent and record email or form status from reliable evidence.
6. **Privacy and release.** Keep fictional sample data separate from personal records. Use short bilingual privacy notices, local export and deletion, and clear disclosures before sending anything to a provider. Finish bilingual user and engineering docs, release testing and staged review. Verify the downloadable edition on macOS and Windows after the main experience is ready.

The copy-and-paste AI flow imports the questions returned by the AI and requires a confirmed answer or an explicit omission before copying an updated prompt. Confirmed answers can be reused. Asking and answering entirely inside Lodestar depends on the planned model connection. Desktop Chrome can save a selectable PDF for scripts outside the built-in PDF font. Automatic multilingual PDF attachment and verification in other browsers remain open.

## Vacancy reliability and optional form autofill

The personal edition can also import profile, contact, employment, education, skills, languages and certifications from a LinkedIn export into the same local review. Onboarding explains which categories to request and where to download the ZIP. The import needs no LinkedIn credentials or model calls. [Import guide](user-guide.md#set-up-your-search)

The first autofill build saves reusable work and education entries and previews matches on forms with clearly labelled sections. It pairs rows in saved order when the counts match and skips rows with conflicting answers. The personal edition now offers CV import during setup. Qwen reads CV text locally and the applicant reviews the profile fields and history before saving. PDF import requires a local text extractor. Automatic row creation on supported portals and store distribution are still pending. For the private workspace, plan an optional ChatGPT connection that reuses the same review flow after the user explicitly chooses which CV contents to share.

- **Show a vacancy reliability estimate in Opportunity Tracker.** Use a percentage based on recorded observations, with the reasons, sources and last successful check beside it. Explain that it reflects the available evidence and that the employer’s hiring intentions are unknown. Give an exact match to an open employer listing and a working, role-specific application route more weight than posting age or repeated reposts. Match reposts by requisition reference where available. Show `Not enough evidence` when a percentage would be guesswork, retry temporary source failures, and distinguish confirmed closure from scam warnings. Keep this estimate separate from role fit and existing application approvals. The applicant decides whether to proceed.
- **Offer the Chrome helper where it saves work.** In Application Studio, offer an optional **Install Chrome helper** link next to the employer form action and keep the manual route available. Start with an unlisted Chrome Web Store release. The current helper fills reviewed contact fields on the active tab. Expand field coverage in stages using applicant-confirmed facts already available in the profile and approved CV. Scope each handoff to the employer site, preview matches, preserve existing answers and leave sensitive questions, ambiguous fields and final submission to the applicant.
- **Prioritize repeated work and education sections.** Let applicants review structured history from their CV once and reuse it across applications. A work record includes employer, job title, start and end dates, current role and a role description. An education record includes institution, qualification, field of study and dates where known. Preserve the precision of the original dates. Preview each employer form row against its source record and fill the selected rows together. Where a portal supports adding rows reliably, offer to add the required rows after the user confirms. Otherwise, prompt the user to add the sections and then fill them together. Leave ambiguous rows and missing facts for review.
- **Verify before release.** Test an open official listing, an expired listing, a repost and a temporary feed failure. Exercise form handoff with fictional profiles, including several roles at one employer, a current role, incomplete dates, several qualifications, unanswered questions, prefilled fields and a mismatched site. Prepare the store privacy disclosures and explain the helper’s permissions in plain language. [Chrome Web Store publishing guide](https://developer.chrome.com/docs/webstore/publish)

## Recruiter replies · Outlook pilot

1. **Start in Recruiters → Activity.** Offer **Check Outlook replies** when an Outlook connection is configured. On the first check, show matching messages from Sent Items and let the user confirm the conversation. Show the recipient, subject and sent date so the user can tell similar messages apart.
2. **Ask for read-only access.** Register Lodestar with Microsoft and configure its exact return address. Use Microsoft sign-in with authorization code and PKCE. Request delegated `Mail.ReadBasic`, which provides message metadata and excludes bodies and attachments. Use that metadata to check the selected conversation only when requested. [Microsoft sign-in](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow) · [Microsoft Graph permissions](https://learn.microsoft.com/en-us/graph/permissions-reference#mailreadbasic)
3. **Record each reply once.** Keep the confirmed conversation link and reply dates on the device. The private pilot uses local browser storage and excludes automatic mail data from workspace sync and workspace exports. The personal edition should retain that activity in its local SQLite database when the connector is added there. Use stable message IDs so repeated checks or moving a message within the mailbox preserve the count. Keep manual logging available for any mail provider, including when a work account blocks the connection.
4. **Verify before enabling the pilot.** Test personal Outlook and a work or school account with fictional mail. Cover an unrelated thread, duplicate checks, cancelled consent, expiry and disconnect. Check that the selected mailbox is clear and that switching accounts never checks a conversation linked to a different mailbox.

## After the current milestones · Interview Studio

Recruiters remains a separate workspace for direct relationships and outreach. Opportunity Tracker collects vacancies from supported sources and lets users verify each posting before selecting **Prepare application**. LinkedIn, InfoJobs and other boards belong in the discovery plan where permitted access and source checks are available. Application Studio prepares the CV, cover letter, outreach email or employer-form handoff. The application tracker retains the submission date and activity.

The dashboard is available for current records. It counts saved open opportunities, submitted applications, first interview milestones, offers, and recruiter outreach and replies. Submitted applications now have dated reply events. The dashboard counts applications with at least one employer or recruiter reply. The private Job Hunt workspace also has a round tracker linked to submitted applications. The public review branch contains bilingual round tracking and a fictional interview with two rounds. The personal edition prepares role-specific questions with local Qwen and can copy a practice brief for use elsewhere.

1. **Track the application funnel.** Record when an application was sent, when the candidate replied, when the employer or recruiter replied, and when an interview was confirmed through that application. Count unique applications at each stage. Keep recruiter outreach counts separate. A second interview round should add an interview event without counting the application twice.
2. **Move on to Interview.** From a tracked application, create an interview record linked to the vacancy and reviewed documents. Preserve the application history. Give each interview round its own date, status, format, notes and follow-up. Count attended interviews separately from scheduled interviews and from applications that reached interview.
3. **Prepare locally.** Use the specific job description, confirmed candidate evidence and interview round to suggest likely questions and where to focus. For example, a PMO interview could cover governance, dependencies and reporting only where the vacancy calls for them. Suggest relevant examples from the candidate's experience and flag gaps for review. Keep question language separate from the English or Spanish interface.
4. **Practise on a provider's platform.** Offer a reviewable practice brief the user can copy into a supported chatbot. If a provider connection is added, make it optional and ask for approval after showing exactly what will be shared. Voice practice happens on the provider's platform. Keep recording, voice transcripts and provider access outside the first Interview Studio build.

Test that the transition preserves the application link, repeated clicks cannot create duplicate rounds, funnel counts reflect recorded events, and each interview receives its own preparation brief. Use fictional cases in the demo.

## Delivery sequence

| Phase | Work and proposed GitHub commits | Evidence required to advance |
| --- | --- | --- |
| 1. Establish the baseline · Days 1–2 | `docs: record release scope and architecture` · `test: capture current workspace and export behavior` · `ci: run checks on pull requests` | Inventory the app at the current commit. Reproduce critical workflows using fictional fixtures. Document the local workflow and make syntax, lint and automated tests runnable in one command and in CI. |
| 2. Separate business rules from the UI · Days 3–5 | `refactor: separate search and screening rules` · `refactor: isolate workspace persistence and approval state` · `refactor: separate document exports from preview controls` | Move one boundary at a time. Preserve existing workspace data and exports. Keep diffs focused and tests green. Document module responsibilities and storage format. |
| 3. Polish and localize · Days 6–8 | `feat: add English and Spanish interface strings` · `fix: improve responsive layout and keyboard access` · `docs: align bilingual onboarding and screenshots` | Complete the core flow in both languages at desktop and mobile widths. Check focus, forms, feedback and empty states. Review on a real phone where available. |
| 4. Add installation and validate locally · Days 9–10 | `feat: separate demo and personal builds` · `feat: package the personal edition for Chrome` · `ci: validate versioned builds from staging` | Validate the demo label and download link. Have a first-time user follow the English or Spanish GitHub guide on a clean machine without coaching. Document expected screens, common errors and how to reopen the app. Confirm it opens without a Kotodama account and retains the workspace on relaunch. Limit offline caching to the public app shell if implemented. Verify updates replace stale assets and the local test workspace is isolated from production. Test offline messaging for live search. |
| 5. Release candidate · Days 11–12 | `test: cover staging workflows and release regressions` · Narrow fixes as needed · `docs: record release evidence and rollback steps` | Run the release matrix from the staging branch, record the tested commit and results in the release PR, and verify rollback against a previous build. Review the public artifact for private data and secrets. |
| 6. Production and portfolio · Days 13–15 | `docs: finalize release notes and portfolio walkthrough` · tag `v1.0.0` after go/no-go | Promote the tested staging revision to main, publish the tested ZIP to GitHub Releases, and check the download and browser launch flow. Publish and verify the Lodestar website and bilingual GitHub materials before updating LinkedIn. |

## Standing engineering standard

The Familiar demonstrates the app and Kotodama’s hosting capability. Apply the repo’s [engineering standards](../AGENTS.md) to every change. During Phase 2, review each existing module for a clear responsibility, readable control flow, useful public interface documentation, and comments where constraints or intent need explanation. Check for dead code, repeated decision logic, and avoidable dependencies. Preserve stored data and existing behavior through focused refactors backed by tests. Record readability, documentation and test evidence in the PR and treat unresolved findings that affect maintainability as release review items.

## Dependency and source review

Maintain a bilingual inventory of runtime tools, CI actions, browser APIs and external integrations. Review upstream support at release and quarterly, and flag anything with less than 12 months of announced support. Pin CI Actions and review automated update proposals. Check source files against the 600-line limit in CI. During refactors, also break up dense code and document public interfaces where names alone do not explain behavior. Current HTML still has long lines despite passing the file-size check.

## GitHub branch and deployment workflow

Use one repository, `alexholmesv/job-hunt-portfolio`, with `staging` for integration and `main` for production. Open focused PRs into `staging`, require CI, and capture test evidence on the PR. Test the release candidate in CI and on localhost from the staged revision. No separately hosted staging site is needed. Promote via a reviewed `staging → main` release. If merging produces a different SHA, verify the generated assets match the tested build and rerun the required checks on the merge result. Tag the production revision and document rollback through the previous known-good release. This follows the branch roles in Kotodama's `GIT_WORKFLOW.md` without adopting Vessel submodule rules.

## Download and local launch

Ship a versioned ZIP from GitHub Releases after staging checks pass. The launcher serves the application on loopback and opens it in the chosen browser. Dashboard and documents work without AI. Guided setup detects local Ollama and offers the Qwen download. Verify upgrades keep the same local address so the existing browser workspace can reopen. Publish release checks and keep the last verified ZIP available for rollback.

The Kotodama Familiar hosts the public landing page and demo. The private Job Hunt workspace and its Gmail integration remain separate from the public download.

### Staging downloads

In GitHub, open **Actions → App checks** and pick the successful `staging` run for the commit you want. Its **Artifacts** section contains an archive named `Lodestar-<commit>`. Extract that archive to get the portable ZIP and its SHA-256 checksum. CI attaches these files after the source checks, packaged Chromium workflow, and launcher checks on macOS and Windows pass. The upload job smoke-tests the exact ZIP it attaches. GitHub retains the artifact for 30 days.

For a release, record the run, commit and checksum, then publish that ZIP after the production review. Keep the prior verified ZIP and checksum as the rollback copy. Extract it into a separate folder if you need to reopen it, and keep a workspace backup before changing versions.

## Final release step · Lodestar website and portfolio

Begin landing-page work after the planned model switch. Publish it as a Kotodama Familiar after the downloadable app passes the release checks. The public name at launch is **Lodestar**, with the subheading **Job hunting made easier**. Apply the name across the website, demo, app display, GitHub README and release materials as part of the launch. Users download Lodestar and run their workspace and optional Qwen on their own computer.

- Offer two clear actions on the landing page. **Try the demo** opens an interactive browser workspace with fictional records and no sign-in, download, or AI setup. Let visitors explore the dashboard, recruiter directory, opportunities, application review and sample CV preview. Keep the demo separate from personal workspaces and keep live sending, provider connections and model calls out of it. **Download Lodestar** opens the verified personal release file.
- Design a polished, responsive page in English and Spanish. Explain the job-search workflow with screenshots from the tested build and a short description of how data stays local. Use the existing dark palette with a clear download action and good keyboard and mobile usability.
- Link the download button directly to the verified release asset. Use GitHub Releases initially if it meets the distribution needs. Show the version, supported systems and any prerequisites before download. Test the link and the extracted ZIP on a clean Mac and Windows machine.
- Measure downloads at the file host or a dedicated download endpoint. Count asset downloads separately from landing-page clicks and describe the metric accurately. Use aggregate reporting without collecting CVs, workspace data or requiring an account to download.
- Update the English and Spanish GitHub READMEs with the website, demo and download links. Explain the job-search workflow, optional local AI, applicant approval, and how the public demo differs from the locally installed edition. Link to the architecture, engineering standards, and testing and security documentation for technical reviewers.
- Verify the live Familiar, demo, GitHub links, bilingual copy, accessibility and downloads. Then add Lodestar as a LinkedIn portfolio project with the live website and GitHub repository, and feature the website so recruiters can quickly try the demo. Prepare the LinkedIn portfolio copy in English and Spanish. Lead with the job-search problem the app solves, then show how the design, release checks and Kotodama deployment demonstrate Alexander’s work as a technical project manager.

## Release checks

| Area | Required checks |
| --- | --- |
| Search and screening | Saved queries drive links and board matches, including punctuation, accented terms and alternate titles. Missing sponsorship evidence, unknown location, unverified sources and suspicious wording are rendered correctly. The demo explains what screening can establish. |
| Approvals | Editing a document, subject, recipient or reviewed listing invalidates the relevant approval. Export uses the approved content. Changes persist after reopening. |
| Documents | Regression cases cover duplicated headings and repeated profile paragraphs. Check selectable text, no duplicate profile, readable pagination, and the two-page cap. Compare preview with exported PDF and confirm the email draft contains the intended attachments. |
| Storage and failure handling | Test old workspace data, backup/restore, invalid backups, blocked storage, board request failures and offline behavior. |
| Accessibility and localization | Keyboard navigation and focus, visible labels and errors, contrast, narrow mobile widths, and English/Spanish parity for the main flows and docs. |
| Installation and safety | Install, relaunch and update the downloaded personal edition in Chrome on macOS and Windows. Confirm personal setup starts clean and the hosted demo resumes from its temporary browser cache before expiry and discards it on the next visit after expiry. Check both artifacts for private data. Check that the optional helper fills only selected fields on the intended origin and leaves form submission to the user. |
| Deployment | Test the staging revision in CI and locally. Track artifact identity and release tag. Require a production approval step, run smoke tests after promotion, and keep the previous artifact available for rollback. |

Automate deterministic rules and the main browser workflows. Reserve manual review for visual quality, OS installation behavior, keyboard and screen-reader checks, and release verification.

English and Spanish are the only interface languages in scope. Setup offers both. Complete bilingual coverage of the workspace is still a release check. The installed edition must let users specify the writing language for each CV, cover letter and recruiter message independently of the interface. Offer a dropdown for common languages and an option to enter another. Use the CV language as the default for the other documents. Use those settings with the local model and keep editing and review available for every output. Keep writing language choices open. Test across Latin, Cyrillic, Devanagari, right-to-left and East Asian scripts. Check clarification language, factual fidelity, natural wording, and PDF and Word layout separately. Name the languages verified for each release.

In one local mixed-language smoke test, Qwen wrote a German CV bullet, a French letter paragraph and an English recruiter message as requested. It changed the German go-live date into a project start date and added unsupported claims in French. Matching the requested languages and preserving the source facts are separate release checks.

### Writing across languages

The [language benchmark](../experiments/evaluate_cv_languages.py) checks French, Bulgarian, Portuguese, Hindi, and Arabic. Run `python3 -B experiments/evaluate_cv_languages.py`. It uses fictional evidence and an installed local Qwen model. The same test asks about an unconfirmed tool, then checks a CV bullet, cover letter paragraph, and recruiter message after a scripted omission.

Qwen asked about the tool in all five languages and kept the number 18% in all 15 drafts. It changed or blurred the meaning of median wait time in every sample. The benchmark now checks the metric and percentage separately. Language matching and script checks are a minimum. Reviewers should also check local terminology, idiom and employer names, and test right-to-left reading order, glyph rendering and exports. Keep custom language and regional variants available even when a language has no release verification yet.

### Local AI evaluation

The [free-drafting benchmark](../experiments/evaluate_local_cv.py) and [evidence-selection benchmark](../experiments/evaluate_cv_evidence.py) use fictional cases and send requests only to the local Ollama service. Run either with Python 3 and an already-installed model tag. For example, run `python3 -B experiments/evaluate_cv_evidence.py qwen3:4b-instruct`. No CV or credentials are required.

The free-drafting run checked whether the model asked about a missing tool, kept employer results separate, used a corrected Spanish figure and kept a Japanese bullet within the known scope. Qwen added an unsupported explanation in English. Gemma drafted while asking questions in Spanish and Japanese. Ministral also added unsupported results and asked unnecessary questions. DeepSeek reached the output limit with incomplete JSON.

The second benchmark gives the model two choices. It can ask questions or return IDs from a list of confirmed facts. Lodestar could then use those facts without asking the model to invent wording or outcomes. The experiment checks structure and ID validity. It also checks which action was expected for each of the four cases. This is a small comparison, and the clarification case covers English only.

| Installed model | Evidence test | What held it back |
| --- | --- | --- |
| Qwen3 4B Instruct | 3 of 4 | Selected the right IDs but skipped the required AutoCAD question. |
| Gemma 4 E2B | 1 of 4 | Asked about AutoCAD, then asked unnecessary questions in the three cases with sufficient evidence. |
| Ministral 3 3B | 1 of 4 | Asked about AutoCAD, then asked unnecessary questions in the three cases with sufficient evidence. |
| DeepSeek R1 8B | 0 of 4 in the first evidence run | Reached the output limit in every case. The other three models were rerun with stricter instructions about whom to ask. |

Keep automatic local drafting out of the default workflow. The next local prototype should check for material gaps in a separate step, display the proposed questions for the candidate, and use only candidate-approved evidence for drafting. Add Spanish and Japanese clarification cases before choosing a default.

### Two-step Qwen trial

Run the [dialogue benchmark](../experiments/evaluate_cv_dialogue.py) with `python3 -B experiments/evaluate_cv_dialogue.py qwen3:4b-instruct`. It uses fictional evidence and scripted replies. The first call asks questions. If the check finds a relevant question, the second call receives only a fact the candidate would approve. The trial writes one bullet per case. The checks look for specific facts and known errors, and a human reads the question and bullet to check their meaning.

In the first run, Qwen asked a leading question about a disputed Spanish figure, asked extra questions in Japanese, and added unsupported participants and stronger wording to the English bullet. After refining the prompt, it passed three clarification cases and three controls. It omitted AutoCAD in English, kept the corrected 80% in Spanish, and described a confirmed production deployment in Japanese. When the evidence already covered the requirement, it returned no questions in all three languages.

This is enough to prototype the separate steps with Qwen. Keep the candidate's evidence approval in the flow. Test on a fresh set of full job descriptions and longer drafts, including conflicting evidence across employers, before choosing a default. Device checks and redistribution review remain open.

### Fresh vacancy trial

The [vacancy benchmark](../experiments/evaluate_cv_vacancies.py) uses three longer fictional job descriptions, each with a four-bullet draft across employers. Run `python3 -B experiments/evaluate_cv_vacancies.py qwen3:4b-instruct`. It scores the question step separately. After a failure, the draft is run only as a diagnostic with the candidate-approved evidence supplied by the fixture.

| Case | Clarification result | Evidence-only draft |
| --- | --- | --- |
| English product role | Asked about the missing Looker experience. It also asked two extra questions, one about a desirable skill and one about results with evidence already supplied. | Omitted Looker and kept the 68% adoption and 17% ticket reduction with the right employers. |
| Spanish project role | Identified the 84% and 96% discrepancy, but asked the candidate to explain it instead of confirming the correct figure. It also asked about already settled evidence. | Used 84% at Cooperativa Faro and kept the 12% improvement at Taller Sur. |
| Japanese deployment role | Asked despite sufficient evidence. One question incorrectly suggested that a reduction at Hoshino Studio followed an unrelated deployment at Aoba Hall. | Kept the 15% reduction with Hoshino Studio and preserved the candidate's role in measuring it. |

All 12 evidence-only bullets preserved the checked facts in this run. The question step still needs work. Before bringing the local model into the default flow, prototype a requirement-by-requirement evidence check. Tie each proposed question to the exact requirement and evidence records, keep optional criteria separate, and check questions for cross-employer attribution before showing them. Retest on fresh vacancies and larger drafts.

### Requirement-linked questions

Run the [question prototype](../experiments/evaluate_cv_requirement_links.py) with `python3 -B experiments/evaluate_cv_requirement_links.py qwen3:4b-instruct`. The prototype gives Qwen one response slot per required criterion and asks it for matching evidence IDs. It checks those IDs before using them. Optional criteria stay out of the question step. A conflicting metric is compared only within the same project and metric. Lodestar can then render the question with the correct project and both figures.

The first run produced a false match between monitoring tools, a duplicate match for a Spanish requirement and a missing Japanese response field. The revised response format and evidence checks passed three fictional cases. The English question covered Datadog and skipped the optional certification. The Spanish question named Dársena's project and asked about 76% versus 89% without including Vereda's 91%. The Japanese case generated no questions and kept both employers separate.

The fixtures already identify which criteria are required and which records refer to the same project or metric. The next step is to test reliable extraction and review of those fields from pasted vacancies and CVs before this becomes an app feature. Invalid links should stop the drafting flow and ask for review.

### Extracting job requirements and CV sources

The [source extraction benchmark](../experiments/evaluate_cv_source_extraction.py) works with pasted-style fictional text in English, Spanish and Japanese. The default run asks Qwen to copy exact quotes. With `--line-ids`, Qwen selects numbered source lines instead. With `--reviewed-headings`, it classifies vacancy requirements only, while reviewed CV headings determine which project owns each evidence line.

The exact-quote method left out optional criteria in English and Japanese and combined three Spanish evidence records. Line IDs preserved the vacancy criteria, but Qwen still assigned a Spanish result to the wrong employer. Reviewed headings and line IDs together passed all three fixtures. They kept the disputed 76% and 89% together and left the other employer's 91% separate.

Application Studio now includes an optional review screen. It shows the original lines beside the suggested classifications and keeps each selected fact under a reviewed heading. It blocks the drafting prompt until a started review is confirmed. Suggestions currently use copy and paste. The next local AI step is to connect the same review to the installed runtime and test on less structured CVs and vacancies with requirements mixed into prose.

## Connect your AI

Start with a local model in the personal edition. Show the model size before its one-time download. Local drafting uses the computer without paid API calls. Keep Copy AI prompt available on every edition and put provider-approved ChatGPT and Claude connections in Settings as optional alternatives. Enforce the questions-before-drafting rule in Lodestar. Test whether the model preserves confirmed numbers and attributes each outcome to the right job before making a model the default.

- **Available today.** Copy AI prompt runs in the browser. The user chooses what to paste into an AI tool. The demo has no model calls.
- **Sign in with ChatGPT.** Evaluate the official plan-usage flow in the installed edition. Keep the connection under user control and store tokens locally using the supported runtime. Use eligible account allowances only for the signed-in user and keep draft review in Lodestar. Test sign-in, disconnect, unavailable plans, and the notice shown before CV data is sent. [OpenAI integration guide](https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt) · [Sign-in terms](https://openai.com/policies/sign-in-with-chatgpt-terms/)
- **Local model.** Evaluate a small Qwen instruct model using Ollama on loopback. Compare question quality, preservation of verified claims, English and Spanish output, speed and memory on supported computers. Keep the model an optional download and check its licence before redistribution. [Qwen models](https://ollama.com/library/qwen3)
- **Local trial.** Qwen3 4B Instruct ran locally on the test Mac in about 1–3 seconds per fictional case. It asked about missing AutoCAD experience before drafting, kept a 20% result with the correct employer, and retained a corrected 80% in Spanish. It still added unverified explanations. Keep it a candidate and test fact-linked drafting before bundling it. Run the same cases with `python3 experiments/evaluate_local_cv.py`.
- **Direct connection.** Check each provider’s current API terms and usage policy for the exact credential and billing model. Use supported authorization. Keep credentials out of hosted pages, browser storage, logs, backups and GitHub. OpenAI permits API-powered customer applications and restricts transferring keys and sharing or reselling accounts. A user-supplied key design needs a provider-specific review before release. [OpenAI Services Agreement](https://openai.com/policies/services-agreement/) · [OpenAI Usage Policies](https://openai.com/policies/usage-policies/) · [Anthropic Commercial Terms](https://www.anthropic.com/legal/commercial-terms) · [Anthropic Usage Policy](https://www.anthropic.com/legal/aup)
- **CV data.** Show the provider and exactly what will be sent before the user requests a rewrite. Send only the job requirements and verified experience needed for the draft. Keep contact details and unrelated records local. Before release, document the lawful basis, retention and deletion, provider roles, applicable processing agreements and transfer safeguards. The user reviews the output before using it. [GDPR, Articles 5, 6, 13, 28, 32 and 44](https://eur-lex.europa.eu/eli/reg/2016/679/oj)
- **Optional top-ups.** If we offer them, sell Lodestar rewrites under the applicable provider terms. Keep provider credentials on the server. Verify payments, prevent duplicate charges or credit grants, and enforce user quotas and a total spending ceiling. Review buyer disclosures, refund rules and taxes for the intended markets before accepting payments.

The portable launcher can now request source selections from local Qwen on demand. A clean macOS ZIP test confirmed the expected IDs on a structured fictional fixture. In a prose stress case, Qwen misclassified context as a requirement and a whole line could not represent a heading and fact together. Keep the confirmation step and the copy-and-paste drafting flow. Local clarification now checks each confirmed required criterion and inserts up to three questions. The packaged trial asked about Datadog in German, named both disputed figures in Spanish, stayed quiet when Japanese evidence was sufficient, and skipped a linked omission on recheck. The German question added a comparison that was unnecessary. Next, test more pasted layouts and connect local drafting from the confirmed evidence and answers.

### Protecting approved facts during local drafting

The [protected facts experiment](../experiments/evaluate_cv_locked_facts.py) compared two approaches in French, Portuguese and Arabic. Replacing a model-generated marker with the exact approved sentence preserved the 18% median wait-time reduction in all nine draft snippets. The surrounding text still added unsupported claims in each language, including complex project experience, multidisciplinary leadership and end-to-end project management. Preserving a sentence does not validate the rest of the draft.

When limited to choosing from approved fact IDs, Qwen selected the relevant fact in all three fixtures and Lodestar's prototype inserted the sentence verbatim. The next local integration should let Qwen rank approved evidence and use fixed structure or user-written text around it. Show every fact and its source for review before saving. To draft in another language, obtain and review the translation before using it as approved evidence.

The personal edition now ranks user-selected evidence with local Qwen. The browser validates the returned order and assembles the copyable result from the exact selected facts. The clean ZIP check placed the relevant French deployment fact first. Generating complete documents from that evidence and integrating reviewed answers into those documents remain open.

### Browser launch and maintenance follow-up

The primary build is the downloadable local web app. Users open it in a browser through the supplied launcher. The local launcher and Qwen run on the same machine, so no remote-host loopback connection or hosted origin configuration is needed. The current launcher uses Python. It explains a missing prerequisite and guides optional Ollama and Qwen setup. Simplify the launcher further and verify the full flow on clean machines before release. The job-search app runs locally. The public landing page is hosted separately as a Kotodama Familiar.

The engineering review also leaves three separate items in scope. Make browser dependencies explicit to remove hidden load-order coupling, add automated Chrome coverage for the main workflows, and update the architecture and dependency notes as the packages change. Finish the private ownership and Gmail revocation checks before public release.

## Security testing

- Verify that signed-out requests cannot read or change private records. Use isolated accounts and fictional data to check ownership, same-origin writes, and non-cacheable responses. Review Gmail callback state, token storage and revocation without sending real mail.
- Verify that the personal launcher answers only at the local address it advertises, the upload and export paths handle untrusted input safely, and the Chrome helper requests only the permissions it needs.
- Inspect release archives and tracked files for secrets, CV data, backups, logs and other private material. Check the dependency inventory and the deployed demo’s network activity before release. Review again when adding a provider, payment handling or a new data flow.

The private workspace has a **Disconnect Gmail** control in **CV library → Gmail connection**. It removes the saved sending credential and requests revocation from Google. If Google cannot confirm revocation, the app provides a link to Google Account settings. Sent receipts stay in the workspace. Mocked tests cover owner-bound credentials, source-origin checking, repeated disconnects, and Google failures. Separate Worker tests confirm that workspace reads and writes stay scoped to the signed-in owner and that stale revisions are rejected. Live Google revocation remains a test-account check. [Google’s OAuth revocation documentation](https://developers.google.com/identity/protocols/oauth2/web-server#tokenrevoke)

## Privacy and portfolio evidence

Use the About view and release notes to link technical claims to the architecture, tests and reviewed releases.

- Map data flows for both editions, including browser storage, backups, logs, network requests and extension access. Record which parties handle each flow and assess applicable legal duties before launch. Apply data minimisation and retention limits, and verify export, deletion/reset and recovery controls. Document remaining limits and applicable user rights in a bilingual notice. [GDPR, Articles 5, 25 and 32](https://eur-lex.europa.eu/eli/reg/2016/679/oj)
- Test backup validation and migrations with representative workspaces and verify that failed imports preserve existing data. Explain that backup and restore is manual transfer. If automatic sync is later added, design identity, conflict handling and deletion propagation before rollout.
- Show the engineering work through the demo’s About view, bilingual documentation and links to real PRs, tests and release notes. Claims about scalability, privacy, security and production readiness must match the evidence for the released version.

## Keeping work and token use bounded

- Maintain one release issue with phase, current commit, next action, open decisions and links to CI evidence. Record durable decisions in the repo so each turn can start from that state.
- Work on one narrow PR at a time. Read relevant modules and git diffs, run targeted checks while editing, and run the full suite before merge. Return test summaries and pertinent failure excerpts.
- Reuse fixtures, scripts and staging checks. Avoid repeating broad audits when the changed files and CI results explain the impact. Bring in heavier investigation only for unresolved defects or release decisions.
- Keep a brief checkpoint after each phase with completed work, remaining risks and any revised estimate.

## Execution checkpoint

- Baseline verification started. Six local smoke tests cover approval, export, search and workspace expiry. The proposed GitHub checks live on `release/baseline-checks`. Real-browser layout, installation, backup migration and CI enforcement still need verification.
- First Phase 2 refactor: workspace storage is now separate from UI rendering on the stacked `release/workspace-storage` branch (`059ca49`). All six baseline tests passed locally. The maintenance branch later added a seventh check and the dependency inventory. GitHub PR checks are still pending.

- The repository root now opens the app at `client/index.html`, preserving the existing local setup. The personal download and production smoke tests remain separate release checks.

## Estimate

**12–15 working days** from kickoff, assuming GitHub release access is available, the existing feature scope stays fixed, and macOS and Windows Chrome are available for verification. At a 1 December 2026 kickoff, the weekday-only estimate is **16–21 December 2026**. Allow up to **23 December** if two local holidays are observed during that window. Re-estimate after the baseline tests and the first successful clean-machine test build. Active effort will depend on review turnaround and any release-blocking regressions.

Release is ready when the artifact tested from the staging branch has passed the matrix, production promotion and rollback are documented, and the GitHub download launches independently and sample mode opens with fictional data. Build and release execution are separate from this plan.
