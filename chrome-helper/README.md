# Job Hunt Autofill for Chrome

English · [Español](README.es.md)

The helper fills selected contact fields and supported work and education sections after you review the matches.

## Install

1. Clone or download this repository and extract it if needed.
2. In desktop Chrome, open `chrome://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked** and select this `chrome-helper` folder, which contains `manifest.json`.
4. Open Chrome’s **Extensions** menu to find **Job Hunt Autofill**.

## Fill an application form

For an approved job application in Lodestar, choose **Open form & copy autofill profile** to open the form and copy the profile together.

1. In Lodestar, approve the CV and cover letter, then choose **Copy autofill profile**. For a recruiter that accepts applications through a form, use **Open recruiter site** and download the approved documents from the same panel.
2. Open the intended HTTPS form. The profile is tied to that site’s exact origin.
3. Open **Job Hunt Autofill** in the form tab, paste the profile, and choose **Find matching fields**.
4. Review the proposed fields, select the ones you want, and choose **Fill selected fields**.
5. Review the form, attach your approved documents, and submit on the employer’s site.

For work and education, save the entries once under **CV library → Work and education for form autofill**. On the employer site, have one clearly labelled section per saved entry, in the same order. Check the source job or qualification shown next to each suggested answer before filling. Dates use the precision you provided. Add rows and handle any unsupported controls directly on the employer site.

The helper works on the active tab after you invoke it. It leaves existing answers in place. File uploads, embedded third-party frames, screening questions, password fields, and submission are manual. The popup discards the pasted profile when it closes.
