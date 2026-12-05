# Using Lodestar

[Español](user-guide.es.md) · [Setup](../README.md#run-locally) · [Security and privacy](security.md)

## Set up your search

Choose **Try with sample data** to practise with fictional records, or enter your target role to start a workspace of your own. In **Where and in which languages?**, choose your regions and default languages for documents and outreach. The setup language is a separate choice. In **CV library**, save your candidate profile and keep reusable CV versions for different roles.

In the personal edition, choose **Import CV and review details** after setting your target role. Select a Word, plain-text or text-based PDF CV up to 2 MB, or paste its text. PDF import requires Poppler’s `pdftotext`. Choose **Read CV with AI** after setting up local AI. Local AI suggests contact details and work and education history. Open **Read the source text** to compare the suggestions with your CV, correct or remove entries, and confirm the review before choosing **Save profile**. The app saves the extracted CV text as a CV variant and makes the confirmed history available to the optional Chrome helper. The hosted demo leaves CV import unavailable. [Poppler](https://poppler.freedesktop.org/)

**Import your LinkedIn profile.** After setting your target role, choose **Import LinkedIn export**. You can also find it in **CV library**.

1. On a computer, open LinkedIn and go to **Me → Settings & Privacy → Data privacy → Download your data**.
2. Select **Profile**, **Positions** and **Education**. Add **Email Addresses**, **Phone Numbers**, **Skills**, **Languages** or **Certifications** if you want to bring those over too. Choose **Request archive**, then download the ZIP when LinkedIn emails you.
3. Drop the unopened ZIP into the import area, or choose **Choose files**. You can also select supported CSV files if you already extracted them.
4. In **Review imported details**, check the highlighted fields against your original. Fill any missing dates and contact details, then confirm and choose **Save profile**. Existing values stay in place. The import leaves your email blank if the export only contains unconfirmed or historical addresses.

The import reads the selected application details on your computer without AI or a LinkedIn connection. It accepts a ZIP up to 10 MB or individual CSV files up to 512 KB each. [LinkedIn download help](https://www.linkedin.com/help/linkedin/answer/a1339364)

## See your progress

**Dashboard** shows open saved opportunities, applications submitted, applications that reached interview, and offers recorded. It also shows how many recruiters are still to contact, how many were contacted, and how many replied. Each count is based on saved records. For example, sending two messages to the same recruiter still counts as one recruiter contacted. To record an interview or offer, edit the opportunity stage. The dashboard retains that milestone when the opportunity closes.

Open **Application activity** on a submitted application to record a reply from the employer, their recruiter or yourself. Choose the date and add a note if useful. **Applications with a reply** counts each submitted application once when the employer or recruiter has replied.

## Track and prepare for interviews

On a submitted application, choose **Move to Interview** to add the first round. Add another round from **Interview Studio** and update it when it is attended or cancelled. Each round keeps its own date, format, notes and follow-up. The dashboard counts the application once and counts its rounds separately.

In a round, choose **Prepare for interview**. Check the vacancy requirements, choose the language and enter confirmed examples. You can bring in bullet points from the approved CV for that application, then edit or remove them before generating anything. **Generate questions** sends the visible inputs to Ollama on your computer. The suggestions reflect the role and round. Review them before using them. **Copy practice brief** lets you take the same context to a practice tool of your choice. The demo shows a fictional example without calling a model.

Choose **Practise this question**, type an answer and select **Rate with AI**. Relevance, structure, your actions and the outcome each get a score from 0 to 2. A hypothetical answer can describe how you would measure success. Use the excerpts and feedback to revise your answer and try again. This is a practice score based on the text you entered. It cannot predict an employer’s decision. Lodestar clears the answer and rating when you close preparation.

Choose **Dictate answer** to use on-device dictation in a supported browser. The browser may first offer to set up a language pack. Choose **Stop dictation** when you finish, then check the editable transcript before rating it. If browser dictation is unavailable, you can type or use your operating system’s dictation shortcut. Check the system settings for how that option handles audio.

## Find and screen opportunities

1. In **Opportunities → Job search profile**, set a target title, alternate titles, keywords and a location. Lodestar uses those preferences to create search links and assess matches. Open a search link to see results on the relevant job site.
2. Add a listing you found or use **Check a listing or scan a board** to look up a public Greenhouse board. Review the employer source, location, work authorisation and sponsorship evidence. The screening notes help you decide what to verify. They cannot establish whether a vacancy is active.
3. Choose **Prepare application** for a role you want to pursue. Then open **Applications** to review the listing and prepare the submission.

Use **Target companies** to keep an index of employers by market. Mark a company as a priority to surface its matches first. Exclude a company to hide it from discovery while keeping its history. Add a public Greenhouse or Ashby board URL to run a careers feed check. The optional daily check runs while Lodestar is open. If a feed fails, the last successful results stay visible.

## Review a CV and cover letter

Open the draft in **Application Studio**. Tailor the emphasis to the role. For example, a product role can foreground discovery and prioritisation where your experience supports them. Keep results with the correct project and check that tools, dates and numbers match your source CV.

The built-in drafts support English and Spanish. **Use your own AI** lets you set the language for the CV, cover letter and recruiter message separately. Choose a common language from the dropdown or select **Other language** to enter one by name. For example, choose German for the CV and English for the recruiter message. If the cover letter or message language is blank, it uses the CV language. Add only the achievements you want to share. Copy the prompt into your chosen AI tool. If it finds a gap or contradiction, it should return a question list. Paste that list into **Answer questions from your AI**, then choose **Load questions**. Answer each question or choose **Leave this claim out**. Copy the updated prompt back to the AI. Review the final draft before bringing it into Lodestar.

For a source-by-source check, open **Review vacancy and CV sources** and start a review. Mark vacancy lines as required or optional. Mark CV project headings and verified facts underneath them. You can make the selections yourself or copy the suggestion prompt, paste it into your AI tool, and load its reply. Confirm the selections before copying the drafting prompt. The prompt then includes only those selected source lines. If you edit the original text, start the source review again.

**Try local AI in the personal edition.** Open Lodestar using the launcher in its ZIP. Setup detects an Ollama installation or opens its official installer download. Finish the operating system prompts and return to setup. Once Ollama is running, choose **Download AI model**. Lodestar shows progress and the approximate 2.5 GB download size. You can skip local AI and return from **Set up local AI**. In the source review, choose **Suggest selections with AI**, then **Load suggestions** and check every selection. The request goes to Ollama on your machine when you click the button. After confirming the sources, choose **Check for gaps**. It adds up to three questions in the selected CV language. Answer each question or choose **Leave this claim out** before copying the drafting prompt. You can check again after answering. Requirements already answered or omitted through this check are skipped. Drafting still uses your chosen AI tool. If two requirements or a CV heading and fact are on one line, put them on separate lines before reviewing. [Download Ollama](https://ollama.com/download)

**Prioritise approved evidence** suggests which facts to put first. Resolve open questions, then choose the exact facts to include and leave out any replaced or disputed figures. Lodestar shows the approved wording and project in the suggested order for review and copying. To reuse one fact, open the relevant draft, place the cursor, choose the fact under the editor and select **Insert at cursor**. Lodestar keeps the original wording and uses the existing draft review. The CV also includes the project heading.

To keep a confirmed fact for later, choose **Save answer for reuse** on its question. In another application, open **Reuse a saved CV answer**, choose the fact and add it. Check that the fact applies to the role. Edits and omissions in the checklist apply to that application. Saved answers are kept with the workspace and included in its backups.

Use **Save changes** to keep your edits and approve each document when it is ready. Editing approved material can require a new approval. **Preview CV PDF** stays in the review header while you edit any document. Open the **CV PDF preview** to check reading order, spacing and page breaks. The PDF has selectable text and a two-page limit. For Japanese or other scripts the built-in PDF font cannot display, choose **Print or save PDF** in the preview. In Chrome, select **Save as PDF**, use A4 and turn off headers and footers. Attach that file manually if you are sending it by email. Word download is also available. Check the exported document before sharing it.

## Apply on the employer’s website

Each application card shows one next action. Use **Other actions** to return to another step. A recorded submission stays visible when it advances to interview or offer. In **Applications**, approve the listing and both documents. **Apply** opens the submission route and gives you access to your approved files and an autofill profile. If using the optional Chrome helper, open it on the employer's form, paste the profile, review the suggested fields, and choose which ones to fill. Upload the reviewed files, check the form and submit it yourself. Mark the application as submitted in Lodestar to keep the tracker up to date. [Install the Chrome helper](../chrome-helper/README.md)

## Contact recruiters

In **Recruiters**, find a saved contact by name or market, or add a new one. Check the intended recipient and any available source before reaching out. If the record has a portal instead of an email address, use the portal route with the reviewed documents.

For email outreach, edit the recipient, subject and message. Approve the message, CV and cover letter separately. The public edition exports an email draft with the attachments included. Open the file in a compatible mail client, check the recipient and send it there. Individual document downloads are also available. Set the recruiter to **Contacted** or **Replied** so your progress is visible in the list. The private deployment has its own Gmail connection, workspace sync and discovery setup.

## Keep or move your workspace

The hosted demo remembers changes in the same browser for up to seven days. The personal launcher saves to SQLite on this computer. If the database is empty, the first launch can import an existing workspace from the current browser. Wait for **Saved to local database** before closing. If another window saved a newer revision, export your current edits before choosing **Load saved disk copy**. Use **Export backup** to move your workspace or keep a copy. In **CV library**, restore the file into the same workspace mode. Check restored drafts and approve them again before use. Backups can contain your CV text, contact details and recruiter records, so keep them private.

See the [release plan](release-plan.md) for work in progress, including optional AI connections and release packaging.

## Privacy center

Open **Privacy center** in the bottom-right corner of Lodestar to see where your workspace is stored and what happens when you use AI, import files, send email, or fill an employer form. Select **Privacy info** beside an action to jump to the relevant explanation. In the installed edition, your workspace lives in SQLite on your computer. The hosted demo uses temporary browser storage. [How Lodestar handles data](security.md)

## Move your private workspace to this computer

In your online Lodestar workspace, click **Export backup**. Open the downloaded app with its launcher, choose your own workspace, and click **Import workspace** in the header. Choose the JSON file and review the counts before confirming. This restores your recruiters, opportunities, saved CVs, drafts, and recorded progress to SQLite. Back up any local work you want to keep before replacing it. Imported drafts and listings require fresh approval. For a transfer that only adds contacts, use **Recruiters → Import recruiters from a backup**.
