# Dependencies and maintenance

[Español](dependencies.es.md)

Scope covers the public app, Chrome helper, local setup and CI. The browser app and extension contain no third-party packages, external JavaScript, or downloaded fonts. PDF, Word and email exports are implemented in the repository. Kotodama and the private workspace have their own dependencies and release processes.

| Dependency | Use and maintenance |
| --- | --- |
| Browser platform | HTML, CSS and JavaScript. DOM, local storage, Canvas, Blob and Clipboard APIs support the workspace and exports. Verify current Chrome on macOS and Windows. Document any API with a narrower support window. |
| Chrome Extensions Manifest V3 | Optional form helper using `activeTab` and `scripting`. Monitor Chrome's migration guidance and smoke-test loading and autofill after browser changes. [Chrome documentation](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3) |
| Python 3 | Standard-library HTTP server for the current manual setup. Recommend a supported version, such as Python 3.13, scheduled for security support through October 2029. [Python release lifecycle](https://devguide.python.org/versions/) |
| SQLite via Python | The personal launcher uses Python’s standard-library `sqlite3` module for revisioned local snapshots. Verify the supported Python builds include it and test database upgrades before changing the schema. |
| Ollama and Qwen3 4B Instruct | Optional local inference. The guided setup checks readiness and downloads the fixed model through Ollama on loopback. Keep the application usable without Ollama. Confirm OS support and redistribution terms before bundling the runtime or model. [Ollama for macOS](https://docs.ollama.com/macos) · [Ollama for Windows](https://docs.ollama.com/windows) |
| Poppler `pdftotext` | Optional local executable for text-based PDF CV import. It is not bundled. Track upstream security updates and retest extraction after upgrades. Word, plain text and pasted text work without it. [Poppler](https://poppler.freedesktop.org/) |
| Node.js 24 LTS | Developer tests and CI only. Its scheduled end of life is April 2028. Node 22 was the baseline and reaches end of life in April 2027. Verify Node 24 in GitHub CI before accepting the upgrade. [Node.js release schedule](https://github.com/nodejs/Release#release-schedule) |
| Playwright 1.65.0 | Test-only tooling pinned in the npm lockfile. CI uses its matching headless Chromium to test the packaged workspace with fictional data. Keep it out of the ZIP and review upgrades against upstream releases and Node compatibility. Upstream does not publish an LTS window. Keep manual Chrome smoke checks available if CI cannot fetch the pinned browser. [Playwright releases](https://github.com/microsoft/playwright/releases) |
| GitHub Actions | Checkout v6.0.2, Setup Node v6.3.0, and Upload Artifact v7.0.2 are pinned to full commit SHAs in the workflow. Dependabot is configured to propose monthly updates once this lands on the default branch. Review updates and run CI before merging. [Checkout releases](https://github.com/actions/checkout/releases) · [Setup Node releases](https://github.com/actions/setup-node/releases) · [Upload Artifact releases](https://github.com/actions/upload-artifact/releases) |
| Greenhouse Job Board API | Optional public listing lookup. No API credentials. Verify the response and browser access in the target environment. Kotodama's default Familiar policy blocks this external fetch. Manual listing entry and search links provide an alternative. [Greenhouse API](https://docs.greenhouse.io/job-board.html) |
| LinkedIn, Google and regional boards | Outbound links only. Check them during release review. Manual intake remains available if a destination changes. |
| Kotodama Familiar | Planned host for the demo. Test the publish root, headers and deployed revision before launch. The personal edition has its own local launch path. |

Check this inventory at each release and quarterly between releases. For new dependencies, record the purpose, version or API, official lifecycle or maintenance status, compatibility, and replacement path. Flag anything scheduled to lose support within 12 months. If an upstream publishes no support window, document that uncertainty and verify a fallback. Re-run the affected workflow after an update.

### Ashby

The browser requests the [Ashby public job feed](https://developers.ashbyhq.com/docs/public-job-posting-api) when the user checks a company. If the feed fails, the last successful check is kept and the careers page remains available.
