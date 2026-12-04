# Lodestar

**A local job-search workspace designed by Alexander Holmes**

I miss the internet where someone could build a useful tool and share it with anyone who needed it. Too many everyday tools now sit behind paywalls. I built Lodestar in that older spirit. It’s free for anyone to use because I believe people should be able to automate their own work without paying for the privilege.

Lodestar grew out of my own job search. I wanted to spend less time tracking vacancies and preparing documents while keeping control over what I sent. A rushed email, an inaccurate CV or a flood of applications can waste recruiters’ time and damage relationships. Lodestar already helps me. If it gives someone else time back in their search, that’s a win.

## What someone can try

Start with a role, save a vacancy, and check its source and work-authorisation details. In Application Studio, review the CV and cover letter, preview the PDF, and approve the versions you want to use. Recruiter outreach has its own workflow. The dashboard shows what’s open, what’s been sent, and which applications reached interview.

## How it works

A local Python launcher opens the app in the browser and saves the workspace to SQLite. The database lives outside the app folder so it survives updates. A revision check prevents older tabs from overwriting newer saves. The planned Kotodama landing page will link to the download and a separate interactive demo with fictional data.

## The engineering choices

**Keep people in control.** The app automates the preparation and tracking. The person applying reviews the facts and chooses what to send. The aim is to make the search less stressful and leave time for the rest of life.

**Keep AI local.** When using local Qwen, the model runs on the user’s computer and its prompts and answers stay there. Recruiters and employers receive the documents the user chooses to share.

**Keep the evidence attached.** Local Qwen can flag gaps and rank confirmed experience. Lodestar inserts the original facts in the suggested order, keeping results with the right employer. Users can edit the document, and changes to reviewed content require a fresh approval before exporting a reviewed outreach pack or opening the approved application handoff.

**Make changes easy to trace.** Separate modules handle listing checks, approvals, storage and PDF rendering. Preview and export share the same CV layout. Tests cover migration, approvals, stale writes and form handoff. Releases go through staged review and a reproducible ZIP check.

## Where the project stands

The review build includes the dashboard, application review, SQLite persistence and guided local AI setup. Browser migration was verified with fictional records across two clean Chrome profiles. Full local document drafting, clean-machine release checks and Interview Studio are still in development.

[Explore the code and engineering docs](https://github.com/alexholmesv/job-hunt-portfolio/tree/feat/workspace-ui)
