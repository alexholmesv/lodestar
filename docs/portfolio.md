# Lodestar

**A local job-search workspace designed by Alexander Holmes**

Lodestar grew out of my own job search. I wanted to take the repetitive work off my plate, from tracking vacancies to preparing documents for each application. I also wanted to avoid the cost of getting automation wrong. Inaccurate CVs, rushed emails and bulk submissions waste recruiters’ time and can damage relationships. I’m building Lodestar as a free desktop download so anyone can get more of their time back.

## What someone can try

Start with a role, save a vacancy, and check its source and work-authorisation details. In Application Studio, review the CV and cover letter, preview the PDF, and approve the versions you want to use. Recruiter outreach has its own workflow. The dashboard shows what’s open, what’s been sent, and which applications reached interview.

## How it works

The downloaded app opens in a browser. A small Python launcher runs on the same computer, serves the interface and saves the personal workspace to SQLite. The database lives outside the extracted app folder, so a software update can preserve the workspace. A revision check prevents an older browser tab from silently overwriting a newer save. The planned Kotodama landing page will link to both the download and a separate interactive demo with fictional records.

## The engineering choices

**Keep people in control.** The app automates the preparation and tracking. The person applying reviews the facts and chooses what to send. The aim is to make the search less stressful and leave time for the rest of life.

**Keep AI local.** When using local Qwen, the model runs on the user’s computer and its prompts and answers stay there. Recruiters and employers receive the documents the user chooses to share.

**Keep the evidence attached.** Local Qwen can flag gaps and rank confirmed experience. Lodestar inserts the original facts in the suggested order, keeping results with the right employer. Users can edit the document, and changes to reviewed content require a fresh approval before exporting a reviewed outreach pack or opening the approved application handoff.

**Make changes easy to trace.** Listing checks, approval rules, storage and PDF rendering live in separate modules. For example, the same CV layout drives preview and PDF export. Automated tests cover migrations, approval changes, stale writes and form handoff. A staged code review and reproducible ZIP check are part of the release process.

## Where the project stands

The review build includes the dashboard, application review, SQLite persistence and guided local AI setup. Browser migration was verified with fictional records across two clean Chrome profiles. Full local document drafting, clean-machine release checks and Interview Studio are still in development.

[Explore the code and engineering docs](https://github.com/alexholmesv/job-hunt-portfolio/tree/feat/workspace-ui)
