# How Lodestar protects your data

[Español](security.es.md) · [User guide](user-guide.md) · [Architecture](architecture.md)

A job search can include your contact details, work history and private correspondence. A mistake could expose that information, overwrite your work or send the wrong CV. Security testing checks that protections still work when data is missing, an operation fails or someone uses the app in an unexpected way.

## What stays in your browser and what leaves it

| Action | Where the data goes |
| --- | --- |
| Save your profile, applications and drafts | The public demo uses a temporary browser cache that expires after seven days. The installed edition saves your workspace in a SQLite database on your computer. |
| Export your workspace, CV or email draft | Your browser downloads a file. Anyone you share it with can read the contents. |
| Follow a search link or check an employer board | The selected search site receives the search terms in its link. A board check requests public vacancies from Greenhouse or Ashby and filters them in Lodestar. The providers receive the browser's request. |
| Use the Chrome helper | The extension uses the profile you paste. The fields you choose go into the form on the intended website. The website can read those fields once they are filled. |
| Ask local Qwen for source suggestions | The personal launcher sends the vacancy and CV excerpt to Ollama on this computer when you click the button. The launcher accepts these requests from its own local browser origin and does not cache the response. |
| Import a CV for autofill | The personal launcher extracts text on your computer and sends it to the local Ollama process. The document file is processed in memory. Confirm and save to keep the extracted text and reviewed facts in your local workspace. The Chrome helper receives them only through the autofill profile you choose to copy. |
| Import a LinkedIn export | The personal launcher reads the supported application CSVs and takes only recognised fields from those files. That leaves out full addresses, birth dates, credential IDs, messages and connections. It processes the files in memory and keeps only the details you review and save. This import uses neither LinkedIn sign-in nor AI. |
| Use your own AI | Lodestar builds the prompt locally. Your AI provider receives the text you choose to paste into its tool. |
| Use the private deployment | The private workspace syncs its application records to its server. The Gmail and Outlook reply checks run from your browser. Imported reply dates and linked Outlook conversations stay in that browser and are excluded from server sync and workspace exports. Your mail provider receives the sign-in and mailbox requests you initiate. |

The installed app listens only on your computer. Your operating system controls access to the database file and any copies or backups of it. The hosted demo still needs a server to deliver its files. Hosting logs and any further integrations are part of the privacy review before public release.

## What the tests check and why

| Protection | How it is checked |
| --- | --- |
| The demo and personal search stay separate. | Onboarding tests check that custom workspaces start clean. Storage tests check persistence, the demo expiry and the separation between workspace modes. |
| A bad backup cannot destroy a saved workspace. | Restore tests try invalid files and a failed browser save. They check that the existing workspace survives and restored drafts require fresh approvals. |
| An edited draft requires review before it is reused. | Application and export tests check the approval rules, confirm the form opens at the intended destination and check that the email contains the PDF attachment. |
| Autofill uses only the intended site and selected fields. | The Chrome helper requests temporary access to the active tab and permission to run its fill action. Tests check field selection and confirm the destination again immediately before filling, in case the tab has changed. |
| The personal launcher serves files on the user's own computer. | The package check starts the launcher on loopback, verifies the app opens and checks that the launcher rejects an unexpected host name and disables directory listings. |
| The private workspace requires sign-in. | A signed-out smoke check returned HTTP 401 for workspace, discovery and Gmail configuration requests. This shows those requests were rejected. A separate two-account test is needed to verify ownership between signed-in accounts. |

## Run the checks

From the repository root, run `node --test` with Node.js 24 to check the application and extension rules with fictional data. Run `python3 -B packaging/check.py` with Python 3 to build and exercise the personal package on your computer. The package check needs access to a local port. GitHub Actions runs repository checks. See the [CI workflow](../.github/workflows/checks.yml) for the commands used there.

Automated tests cover repeatable behaviour. Use a real browser to review mobile layout, keyboard access, downloads and the installed Chrome helper. Test installation and reopening on macOS and Windows. Use test accounts and fictional records for any verification that touches Gmail or private workspace data.

## Before publishing

Complete the signed-in ownership checks and the Gmail callback, token handling and disconnect review on the private deployment. Check the public ZIP and repository for secrets and personal records. Review dependencies, the demo's network requests, hosting logs and the privacy notice. Record the version and the results so readers can see which build was checked. [Release checklist](release-plan.md#security-testing) · [Dependency inventory](dependencies.md)
