# Lodestar

**A local job-search workspace by Alexander Holmes, Technical Project Manager**

I miss the internet where someone could build a useful tool and share it with anyone who needed it. Too many everyday tools now sit behind paywalls. I built Lodestar in that older spirit. It’s free for anyone to use because I believe people should be able to automate their own work without paying for the privilege.

Lodestar grew out of my own job search. I wanted to spend less time tracking vacancies and preparing documents while keeping control over what I sent. A rushed email, an inaccurate CV or a flood of applications can waste recruiters’ time and damage relationships. Lodestar already helps me. If it gives someone else time back in their search, that’s a win.

## How I led the build

AI wrote much of the code. I designed the architecture and set the rules for dependencies, testing and releases from the start. My job was to make sure another developer could understand the decisions, take ownership and extend the app with confidence.

## What someone can try

Save a vacancy and check its source and work-authorisation details. Application Studio prepares an editable CV or résumé, cover letter and introductory email using the employer, role and experience you provide. The dashboard tracks applications and interviews.

## How it works

A local Python launcher opens the app in the browser and saves the workspace to SQLite. The database lives outside the app folder so it survives updates. A revision check prevents older tabs from overwriting newer saves. The planned Kotodama landing page will link to the download and a separate interactive demo with fictional data.

## The engineering choices

**Keep people in control.** Lodestar prepares the drafts. You correct the wording, approve what’s ready and choose when to send it.

**Keep AI local.** Your workspace, drafts and local Qwen prompts stay on your computer. An employer receives the material you choose to share.

**Keep the evidence attached.** Qwen flags gaps and ranks confirmed experience. Lodestar can insert your exact wording and keep results with the right employer. If a fact is missing, you can confirm it or leave it out. Edits invalidate the relevant approval.

**Make changes easy to trace.** Screening, approvals, storage and exports have clear boundaries. A developer can change one area and run its regression tests. Each personal download runs on its own computer, so more installs add no load to a shared CV database or AI service.

**Test security from the start.** Tests cover fresh approval after edits, rejected cross-origin writes, workspace separation and autofill limited to the intended site. The security guide records what was tested and what remains open.

## Where the project stands

The review build includes SQLite, guided local AI setup and application review. Full local drafting, clean-machine release checks and Interview Studio are still in development.

[Code and engineering docs](https://github.com/alexholmesv/job-hunt-portfolio/tree/feat/workspace-ui) · [Security checks](https://github.com/alexholmesv/job-hunt-portfolio/blob/feat/workspace-ui/docs/security.md)
