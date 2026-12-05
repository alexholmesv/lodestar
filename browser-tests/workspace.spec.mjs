import {expect, test} from '@playwright/test';
import {readFile} from 'node:fs/promises';

// Enter through normal onboarding. No real account, vacancy, or mail provider is used.
async function openSample(page) {
  await page.goto('/');
  await page.getByRole('button', {name:'Try with sample data'}).click();
  await page.getByRole('link', {name:'Open workspace'}).click();
  await expect(page.getByRole('heading', {name:'Dashboard', exact:true})).toBeVisible();
  await expect(page.getByText('Local database ready', {exact:true})
    .or(page.getByText('Saved to local database', {exact:true}))).toBeVisible();
}

// Confirm only local tracking changes. The test never opens or submits an employer form.
async function confirmWorkspaceAction(page, control, expectedMessage) {
  const opening = page.waitForEvent('dialog');
  const clicking = control.click();
  const confirmation = await opening;
  try {
    expect(confirmation.message()).toMatch(expectedMessage);
  } finally {
    await confirmation.accept();
    await clicking;
  }
}

// Stub the model responses at the launcher boundary and verify the prep request is scoped.
async function stubInterviewModel(page) {
  await page.route('/api/local-ai/interview-prep', async route => {
    const input = route.request().postDataJSON();
    expect(input).toMatchObject({role:'Technical Delivery Manager', round:'Delivery panel', language:'English'});
    await route.fulfill({json:{questions:[{
      question:'How did you coordinate a release across teams?',
      focus:'Explain your decision and how you knew it worked.',
      example:''
    }]}});
  });
  await page.route('/api/local-ai/interview-feedback', async route => {
    const input = route.request().postDataJSON();
    expect(input.answer).toBe('I agreed on a release plan with a distributed engineering team.');
    await route.fulfill({json:{total:1, maximum:8, ratings:[{criterion:'ownership', score:1,
      evidence:{statesOwnAction:input.answer, explainsReasoning:''}}]}});
  });
}

test('approved application, PDF, reply and interview round survive a reload', async ({page}) => {
  const uncaught = [];
  page.on('pageerror', error => uncaught.push(error.message));
  await stubInterviewModel(page);
  await openSample(page);

  await page.getByRole('button', {name:'Applications', exact:true}).click();
  const application = page.locator('#application-demo-job');
  await expect(application.getByRole('button', {name:'Open application options'})).toHaveCount(0);
  await confirmWorkspaceAction(page, application.getByRole('button', {name:'Approve listing'}), /Approve Technical Delivery Manager/);
  await application.getByRole('button', {name:'Review CV and cover letter'}).click();
  await expect(page.getByRole('textbox', {name:'Recipient email'})).toBeHidden();
  await expect(page.getByRole('link', {name:'Open candidate submission page'})).toHaveCount(0);

  await page.getByRole('button', {name:'Preview CV PDF'}).click();
  const preview = page.getByRole('dialog', {name:'CV PDF preview'});
  await expect(preview).toBeVisible();
  const [cv] = await Promise.all([
    page.waitForEvent('download'),
    preview.getByRole('button', {name:'Download CV PDF'}).click()
  ]);
  expect((await readFile(await cv.path())).subarray(0, 5).toString()).toBe('%PDF-');
  await preview.getByRole('button', {name:'Close preview'}).click();
  await page.getByRole('button', {name:'Approve CV', exact:true}).click();
  await expect(page.locator('#review-state')).toHaveText('1 of 2 approved');
  await page.locator('[data-draft="letter"]').click();
  await page.getByRole('button', {name:'Approve Cover letter', exact:true}).click();
  await expect(page.locator('#review-state')).toHaveText('2 of 2 approved');

  await page.getByRole('button', {name:'Continue in Applications', exact:true}).click();
  await application.getByRole('button', {name:'Open application options'}).click();
  await confirmWorkspaceAction(page, page.getByRole('button', {name:'Mark submitted'}), /Record this application as submitted/);
  await application.getByRole('button', {name:'Application activity'}).click();
  const activity = page.getByRole('dialog', {name:'Application activity'});
  await activity.getByRole('textbox', {name:'Reply notes (optional)'}).fill('Asked for a delivery panel.');
  await activity.getByRole('button', {name:'Record reply'}).click();
  await expect(activity.getByText('Asked for a delivery panel.')).toBeVisible();
  await activity.getByRole('button', {name:'Close', exact:true}).click();

  await application.getByRole('button', {name:'Move to Interview'}).click();
  const round = page.getByRole('dialog', {name:'Add interview round'});
  await round.getByRole('textbox', {name:'Round name'}).fill('Delivery panel');
  await round.getByRole('button', {name:'Save round'}).click();
  await expect(page.getByRole('heading', {name:'Delivery panel', exact:true})).toBeVisible();
  await expect(page.getByText('Saved to local database', {exact:true})).toBeVisible();

  await page.reload();
  await expect(page.getByText('Saved to local database', {exact:true})).toBeVisible();
  await expect(page.locator('#dashboard-applications').getByRole('article').filter({hasText:'Applications with a reply'})).toContainText('1');
  await page.getByRole('button', {name:'Interview Studio'}).click();
  await page.getByRole('article').filter({hasText:'Delivery panel'}).getByRole('button', {name:'Prepare for interview'}).click();
  await page.getByRole('button', {name:'Generate questions'}).click();
  await page.getByRole('button', {name:'Practise this question'}).click();
  await page.getByRole('textbox', {name:'Your answer'}).fill('I agreed on a release plan with a distributed engineering team.');
  await page.getByRole('button', {name:'Rate with AI'}).click();
  await expect(page.getByText('Practice score 1/8')).toBeVisible();
  await expect(page.locator('#interview-answer-results blockquote')).toHaveText('I agreed on a release plan with a distributed engineering team.');
  expect(uncaught).toEqual([]);
});

test.describe('narrow workspace', () => {
  test.use({viewport:{width:390,height:844}, isMobile:true, hasTouch:true});

  test('sample interview preparation fits a mobile width and opens from the keyboard', async ({page}) => {
    await openSample(page);
    const privacy = page.getByRole('button', {name:'Privacy center', exact:true});
    await privacy.press('Enter');
    const notice = page.getByRole('dialog', {name:'Privacy center'});
    await expect(notice.getByText(/SQLite database on this computer/)).toBeVisible();
    const box = await notice.boundingBox();
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    await page.keyboard.press('Escape');
    await expect(privacy).toBeFocused();
    const navigation = page.getByRole('button', {name:'Interview Studio'});
    await navigation.press('Enter');
    await expect(page.getByRole('heading', {name:'Interview Studio', exact:true})).toBeFocused();
    const round = page.getByRole('article').filter({hasText:'Product and engineering panel'});
    await round.getByRole('button', {name:'Prepare for interview'}).press('Enter');
    const prep = page.getByRole('dialog', {name:'Prepare for interview'});
    await expect(prep.getByRole('button', {name:'Generate questions'})).toBeVisible();
    const dialog = await prep.boundingBox();
    expect(dialog.x + dialog.width).toBeLessThanOrEqual(390);
    const privacyInfo = prep.locator('#interview-prep-form').getByRole('button', {name:'Privacy info'});
    await privacyInfo.press('Enter');
    await expect(notice.getByRole('heading', {name:'AI and dictation'})).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(privacyInfo).toBeFocused();
  });
});

// An owner export can contain other sections. Import only the directory and
// outreach flags, then confirm the same contacts survive a SQLite reload.
test('a private backup adds recruiter contacts once and imports only the directory', async ({page}) => {
  await page.goto('/');
  await page.getByRole('textbox', {name:'Target role'}).fill('Product Manager');
  await page.getByRole('button', {name:'Start my search'}).click();
  await page.getByRole('link', {name:'Open workspace'}).click();
  await expect(page.getByText('Local database ready', {exact:true})
    .or(page.getByText('Saved to local database', {exact:true}))).toBeVisible();
  await page.getByRole('button', {name:'Recruiters', exact:true}).click();
  await page.getByText('Import recruiters from a backup', {exact:true}).click();
  const file = {
    name:'private-workspace.json',
    mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({
      recruiters:[{id:'sample-agency-1', company:'Sample Staffing', contact:'Avery Chen',
        market:'United Kingdom', stage:'Drafted', phone:'+44 20 0000 0000',
        source:'https://example.test/team', desk:'Team page'}],
      jobs:[{id:'job-to-ignore', role:'Job that should stay out'}],
      packs:[{sentId:'fictional-receipt', record:'recruiter:sample-agency-1',
        text:{email:'Private mail body'}}]
    }))
  };
  const input = page.getByLabel('Lodestar backup (JSON)', {exact:true});
  await input.setInputFiles(file);
  await expect(page.getByText('Added 1. Skipped 0 already in your directory.')).toBeVisible();
  const row = page.getByRole('row').filter({hasText:'Avery Chen'});
  await expect(row.getByText('✓ Contacted')).toBeVisible();
  await expect(row.getByRole('link', {name:'Team page'})).toHaveAttribute('href','https://example.test/team');
  const stored = await page.evaluate(async () => {
    const response = await fetch('/api/local-workspace/custom', {headers:{'X-Lodestar-Workspace':'1'}});
    return (await response.json()).workspace;
  });
  expect(stored.jobs).toEqual([]);
  expect(stored.packs).toEqual([]);
  await input.setInputFiles(file);
  await expect(page.getByText('No new recruiters found.')).toBeVisible();
  await page.reload();
  await page.getByRole('button', {name:'Recruiters', exact:true}).click();
  await expect(row).toHaveCount(1);
});

// Verify that the extracted package shares its visual settings with the workspace
// and keeps keyboard focus and layout usable when motion is reduced.
test('first-run setup shares the workspace design and respects reduced motion', async ({page}) => {
  await page.goto('/');
  const role = page.getByRole('textbox', {name:'Target role'});
  const start = page.getByRole('button', {name:'Start my search'});
  await expect(role).toHaveCSS('border-radius', '3px');
  await expect(start).toHaveCSS('border-radius', '3px');
  const workspaceFont = await page.getByRole('heading', {name:'What role are you looking for?'})
    .evaluate(element => getComputedStyle(element).fontFamily);
  expect(workspaceFont).toContain('Avenir Next');
  await start.hover();
  await expect(start).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -1)');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:390,height:844});
  await expect(start).toHaveCSS('transform', 'none');
  await expect(page.locator('#welcome')).toHaveCSS('animation-name', 'none');
  await page.keyboard.press('Tab');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('button', {name:'Try with sample data'}).click();
  await page.getByRole('link', {name:'Open workspace'}).click();
  await expect(page.getByRole('heading', {name:'Dashboard', exact:true})).toHaveCSS('font-family', workspaceFont);
  await page.goto('/setup-local.html');
  await expect(page.getByRole('heading', {name:'Set up Lodestar on your computer'})).toHaveCSS('font-family', workspaceFont);
});

// Confirm an exported workspace can be reviewed and then reopened from SQLite.
test('the installed app restores a private workspace from the header', async ({page}) => {
  await page.goto('/');
  await page.getByRole('textbox', {name:'Target role'}).fill('Product Manager');
  await page.getByRole('button', {name:'Start my search'}).click();
  await page.getByRole('link', {name:'Open workspace'}).click();
  await expect(page.getByText('Local database ready', {exact:true})
    .or(page.getByText('Saved to local database', {exact:true}))).toBeVisible();
  await page.getByRole('button', {name:'Import workspace', exact:true}).click();
  const input = page.getByLabel('Workspace backup file', {exact:true});
  await expect(input).toBeFocused();
  const file = {
    name:'online-workspace.json',
    mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({
      directoryUpdated:true, namedDirectoryUpdated:true,
      recruiters:[{id:'confirmed-agency',company:'Example Partners',contact:'Dana Avery',stage:'Contacted'}],
      jobs:[{id:'confirmed-role',role:'Product Lead',company:'Example Studio',stage:'Saved'}],
      variants:[{id:'variant',name:'Product CV',body:'Managed product releases.'}],
      packs:[{id:'pack',data:{role:'Product Lead',company:'Example Studio',audience:'company'},
        text:{email:'Saved intro',letter:'Saved letter',cv:'Saved CV'},approved:'old-review'}]
    }))
  };
  const confirmation = page.waitForEvent('dialog');
  const selecting = input.setInputFiles(file);
  const dialog = await confirmation;
  try {
    expect(dialog.message()).toMatch(/Recruiters 1 · Opportunities 1 · CVs 1 · Application packs 1/);
  } finally {
    await dialog.accept();
    await selecting;
  }
  await expect(page.getByText('Backup restored. Review imported drafts before using them.')).toBeVisible();
  await page.reload();
  await page.getByRole('button', {name:'Recruiters', exact:true}).click();
  await expect(page.getByRole('row').filter({hasText:'Dana Avery'}).getByText('✓ Contacted')).toBeVisible();
  await page.getByRole('button', {name:'Application studio', exact:true}).click();
  await expect(page.locator('#pack-list').getByRole('option', {name:'Example Studio · Product Lead · Draft'})).toHaveCount(1);
});
