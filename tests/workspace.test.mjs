import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const client = new URL('../client/', import.meta.url);
const html = readFileSync(new URL('index.html', client), 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id);
const scriptTags = [...html.matchAll(/<script defer src="([^"]+)">([\s\S]*?)<\/script>/g)];
const scripts = scriptTags.map(([, name]) => name);

// Minimal DOM for workflow smoke tests. Layout, focus and actual downloads need browser tests.
class TestElement {
  focus() { this.focused = true; }
  children = [];
  dataset = {};
  value = '';
  classList = { add() {}, toggle() {} };
  elements = new Proxy({}, { get: () => new TestElement() });

  append(...elements) { this.children.push(...elements); }
  replaceChildren(...elements) { this.children = elements; }
  get cells() { return this.children; }
  closest() {
    return { tHead: { rows: [{ cells: Array.from({ length: 8 }, () => ({ textContent: 'Heading' })) }] } };
  }
  querySelector() { return new TestElement(); }
  add(element) { this.append(element); }
  setAttribute() {}
  removeAttribute() {}
  addEventListener() {}
  reportValidity() { return true; }
}

function openWorkspace({ hostname = 'localhost', storage = new Map(), now = 1000 } = {}) {
  const elements = new Map(ids.map(id => [id, new TestElement()]));
  const document = {
    getElementById: id => elements.get(id) ?? null,
    addEventListener() {},
    createElement: () => new TestElement(),
    createTextNode: value => value,
    querySelector: () => new TestElement(),
    querySelectorAll: () => []
  };
  const context = createContext({
    assert, document, URL, TextEncoder, crypto, btoa,
    location: { hostname },
    Date: class extends Date { static now() { return now; } },
    Option: TestElement,
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: key => storage.delete(key)
    },
    setInterval() {},
    setTimeout() {},
    clearTimeout() {}
  });
  for (const name of scripts) {
    runInContext(readFileSync(new URL(name, client), 'utf8'), context, { filename: name });
  }
  return code => runInContext(code, context);
}

test('workspace script tags close before the next dependency', () => {
  for(const [,name,body] of scriptTags)assert.equal(body.trim(),'',name);
  for(const dependency of ['cv-answers.js','writing-languages.js','cv-source-review.js']){
    assert(scripts.indexOf(dependency)>=0&&scripts.indexOf(dependency)<scripts.indexOf('ai-prompt.js'),dependency);
  }
});

test('the app boots with unique document IDs', () => {
  assert.equal(new Set(ids).size, ids.length);
  openWorkspace();
});

test('document review keeps CV preview available and preserves approval progress on save', () => {
  assert.match(html,/<div class="toolbar review-heading">[\s\S]*?id="preview-cv"/);
  openWorkspace()(`
    startDraft(state.recruiters[0],true);
    selectDraft('letter');
    assert.equal($('active-document-label').textContent,'Cover letter draft');
    $('save-pack').onclick();
    assert.match($('draft-status').textContent,/Draft saved/);
    assert.equal($('review-state').textContent,'0 of 3 approved');
  `);
});

test('listing and document approvals gate the application workspace', () => {
  openWorkspace()(`
    const job=state.jobs[0];
    assert(screenPosting(job).canApply);
    assert(!screenPosting({...job,market:'United Kingdom'}).canApply);
    startDraft(job,false);
    for(const kind of ['cv','letter']){selectDraft(kind);$('approve-part').onclick();}
    assert(!applicationState(job).ready);
    job.listingApproval=listingSnapshot(job);
    assert(applicationState(job).ready);
    pack.text.cv+='\\nA later edit';
    assert(!applicationState(job).ready);
  `);
});

test('form-only recruiters get an approved document and Chrome helper route', () => {
  openWorkspace()(`
    const recruiter=state.recruiters[0];
    recruiter.email='';
    recruiter.portal='https://recruiter.example/apply';
    startDraft(recruiter,true);
    assert.equal(activeDraft,'cv');
    assert.equal($('form-submission').hidden,false);
    assert.equal($('open-email').hidden,true);
    assert.equal($('recruiter-autofill').disabled,true);
    for(const kind of ['cv','letter']){selectDraft(kind);$('approve-part').onclick();}
    assert.equal($('review-state').textContent,'2 of 2 approved');
    assert.equal($('recruiter-autofill').disabled,false);
    let downloaded;
    download=(name,type,bytes)=>{downloaded={name,type,bytes};};
    $('download-form-cv').onclick();
    assert.equal(downloaded.name,'Jamie-Morgan-CV.pdf');
    assert.equal(downloaded.type,'application/pdf');
    assert.deepEqual(downloaded.bytes,cvPdf(pack.text.cv));
    assert.equal(applicationProfile(packFormRoute(pack)).targetOrigin,'https://recruiter.example');
    $('draft-text').oninput({target:{value:'Revised cover letter'}});
    assert.equal($('recruiter-autofill').disabled,true);
    assert.equal(packFormRoute({...pack,to:'apply@example.com'}),'');
    assert.equal(packFormRoute({...pack,portal:'http://recruiter.example/apply'}),'');
    assert.equal(packFormRoute({...pack,data:{...pack.data,audience:'company'}}),'');
  `);
});

test('PDF export removes duplicate profiles and EML includes the PDF attachment', () => {
  openWorkspace()(`
    startDraft(state.recruiters[0],true);
    for(const kind of docKinds){selectDraft(kind);$('approve-part').onclick();}
    assert(docKinds.every(kind=>isApproved(pack,kind)));
    const cv=pack.text.cv;
    const profile=cv.slice(cv.indexOf('PROFESSIONAL PROFILE'),cv.indexOf('PROFESSIONAL EXPERIENCE'));
    const duplicated=cv.replace('PROFESSIONAL EXPERIENCE',profile+'PROFESSIONAL EXPERIENCE');
    assert.deepEqual(cvPdf(duplicated),cvPdf(cv));
    assert(reviewedMessage(pack,true).includes('filename="Jamie-Morgan-CV.pdf"'));
  `);
});

test('education and skills share the CV reading column', () => {
  openWorkspace()(`
    let cvLayoutPages;
    cvPdf(['Jamie Morgan','','EDUCATION','Example qualification','TOOLS','Example tool'].join('\\n'),
      layout=>{cvLayoutPages=layout;});
    const tail=cvLayoutPages.flat().slice(-4);
    assert.deepEqual(tail.map(item=>item.line),['EDUCATION','Example qualification','TOOLS','Example tool']);
    assert(tail.every(item=>item.x===tail[0].x));
    assert(tail.every((item,index)=>index===0||item.y<tail[index-1].y));
  `);
});

test('browser-measured CV layout preserves Japanese and enforces the page limit', () => {
  openWorkspace()(`
    const text='Riley Morgan\\n\\n職務経歴\\n東京の劇場向けにシステムを導入しました。';
    const measure=(line,size)=>Array.from(line).length*size;
    assert.throws(()=>cvPdf(text),CvPdfEncodingError);
    let japanesePages;
    cvPdf(text,layout=>{japanesePages=layout;},measure);
    assert.equal(japanesePages[0].at(-1).line,'東京の劇場向けにシステムを導入しました。');
    const longText=text+'\\n'+Array.from({length:200},(_,i)=>'実績 '+i).join('\\n');
    assert.throws(()=>cvPdf(longText,()=>{},measure),/exceeds two pages/);
  `);
});

test('search aliases and literal keywords change vacancy matching', () => {
  openWorkspace()(`
    state.searchProfile={role:'Product Designer',titles:'UX Designer',keywords:'C++, Figma',location:'Amsterdam'};
    assert(matchSearchProfile('Senior UX Designer','Uses Figma').matches);
    assert(matchSearchProfile('Product Designer','Prototyping with C++').matches);
    assert(!matchSearchProfile('Product Designer','Prototyping with C').matches);
    assert(!matchSearchProfile('Technical PM','Uses Figma').matches);
  `);
});

test('the hosted cache restores within the week and expires without extending on edits', () => {
  const hostname = 'demo.example.com';
  const storage = new Map();
  const day = 24 * 60 * 60 * 1000;
  openWorkspace({ hostname, storage })("state.searchProfile={role:'Designer'}; assert(save());");
  openWorkspace({ hostname, storage, now: 1000 + day })(
    "assert.equal(getSearchProfile().role,'Designer'); assert(save());"
  );
  openWorkspace({ hostname, storage, now: 1000 + 7 * day })(
    "assert.equal(getSearchProfile().role,'Technical Project Manager');"
  );
});

test('local workspace persists beyond the demo window', () => {
  const storage = new Map();
  openWorkspace({ storage })("state.searchProfile={role:'Designer'}; assert(save());");
  openWorkspace({ storage, now: 1000 + 8 * 24 * 60 * 60 * 1000 })(
    "assert.equal(getSearchProfile().role,'Designer');"
  );
});

test('sponsorship classification distinguishes offers, denials and conditional wording', () => {
  openWorkspace()(`
    assert.equal(classifySponsorship('We offer visa sponsorship.').sponsor, 'Explicitly offered');
    assert.equal(classifySponsorship('Visa sponsorship is not available.').sponsor, 'Explicitly unavailable');
    assert.equal(classifySponsorship('Visa sponsorship may be considered.').sponsor, 'Conditional / verify');
    assert.equal(classifySponsorship('We are hiring a designer.').sponsor, 'Unknown');
  `);
});

test('the Familiar root loads onboarding before opening the workspace', () => {
  const root = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(root, /client\/onboarding-preview\.js/);
  const setup = readFileSync(new URL('onboarding-preview.js', client), 'utf8');
  assert.match(setup, /href = 'client\/index\.html'/);
  assert.match(html, /<title>Lodestar\b/);
});

test('custom onboarding isolates sample data and generates drafts from the candidate and role', () => {
  const storage = new Map([['lodestar-setup-v1:local', JSON.stringify({
    profile: { mode: 'custom', role: 'Service Designer', name: 'Riley Chen', background: 'I led field research.' },
    expiresAt: null
  })]]);
  const run = openWorkspace({ storage });
  run(`
    assert.equal(state.recruiters.length,0);
    assert.equal(state.jobs.length,0);
    assert.equal(getSearchProfile().role,'Service Designer');
    assert.equal(candidateProfile().name,'Riley Chen');
    state.candidateProfile={...candidateProfile(),email:'riley@example.test'};
    startDraft({id:'fictional',company:'Test Studio',market:'Spain',email:'apply@example.test'},true);
    assert.match(pack.text.cv,/Riley Chen/);
    assert.match(pack.text.letter,/I led field research/);
    assert.match(pack.text.letter,/Service Designer/);
    assert.doesNotMatch(JSON.stringify(pack),/Jamie Morgan|Example Studio|EU citizen/i);
    assert.equal(applicationProfile('https://forms.example.test/apply').fields.email,'riley@example.test');
    assert(currentCandidateDraft(pack));
    state.candidateRevision=1;
    assert(!currentCandidateDraft(pack));
    save();
  `);
  assert.equal(openWorkspace({ storage, now: 900000000 })('candidateProfile().name'), 'Riley Chen');
  storage.set('lodestar-setup-v1:local', JSON.stringify({profile:{mode:'sample',role:'Product Manager'}}));
  assert.equal(openWorkspace({ storage })('state.recruiters[0].company'), 'Sample Technical Search');
});
test('target companies prioritise matching markets and exclude only from discovery', () => {
  openWorkspace()(`
    const targetFixtures=[{name:'Example Studio',market:'Spain',preference:'Priority'},
      {name:'Example Studio',market:'Japan',preference:'Exclude'}];
    const postings=[
      {role:'US lead',company:'Example Studio',market:'Other non-EU'},
      {role:'Tokyo lead',company:'Example Studio',market:'Japan'},
      {role:'Barcelona lead',company:' example   studio ',market:'Spain'}
    ];
    assert.equal(state.companies.length,0);
    assert.deepEqual(prioritiseCompanyJobs(postings,targetFixtures).map(job=>job.role),
      ['Barcelona lead','US lead','Tokyo lead']);
    assert.deepEqual(prioritiseCompanyJobs(postings,targetFixtures,true).map(job=>job.role),
      ['Barcelona lead','US lead']);
    assert.equal(postings.length,3);
  `);
});
test('priority refresh is opt-in, respects its daily window and keeps results after failure', async () => {
  const run=openWorkspace();
  await run(`
    (async()=>{
      state.companies=[{id:'p',country:'Spain',name:'Example Studio',market:'Spain',preference:'Priority',board:'sample'},
        {id:'w',country:'Spain',name:'Watch Studio',market:'Spain',preference:'Watch',board:'watch'}];
      let checks=0;
      const match={role:'Designer',company:'Example Studio',market:'Spain',url:'https://example.test/role',description:'Example'};
      readCareersFeed=async()=>{checks++;return {matching:[match]};};
      await refreshPriorityCompanies();
      assert.equal(checks,0);
      state.autoRefreshPriority=true;
      await refreshPriorityCompanies();
      assert.equal(checks,1);
      const snapshot=state.companies[0].priorityFeed;
      assert.equal(snapshot.matches.length,1);
      await refreshPriorityCompanies();
      assert.equal(checks,1);
      readCareersFeed=async()=>{throw Error('offline');};
      await refreshPriorityCompanies(true);
      assert.equal(state.companies[0].priorityFeed.matches[0],match);
      assert.equal(state.companies[1].priorityFeed,undefined);
    })()
  `);
});

test('the fictional interview has two rounds and stays out of a fresh personal workspace', () => {
 const demo = openWorkspace({hostname:'example.test'});
 assert.equal(demo('state.interviewRounds.length'), 2);
 assert.equal(demo('dashboardTotals(state).interviews'), 1);
 assert.equal(demo('dashboardTotals(state).attendedRounds'), 1);
 demo("show('interviews')");
 assert.equal(demo("$('interview-round-list').children.length"), 2);
 const storage = new Map([['lodestar-setup-v1:local', JSON.stringify({profile:{mode:'custom',role:'Product Lead',locale:'es'}})]]);
 const personal = openWorkspace({storage});
 assert.equal(personal('(state.interviewRounds || []).length'), 0);
 personal("show('interviews')");
 assert.equal(personal("$('page-title').textContent"), 'Entrevistas');
});

test('the hosted sample shows round-specific preparation without contacting Qwen', () => {
 const demo = openWorkspace({hostname:'example.test'});
 demo("interviewPrepDialog.showModal = () => {}; interviewPrepForm.reset = () => {}; openInterviewPrep(state.jobs[1],state.interviewRounds[0]);");
 assert.equal(demo("interviewPrepForm.hidden"), true);
 assert.equal(demo("$('interview-prep-copy').hidden"), true);
 assert.match(demo("$('interview-prep-results').children[0].children[0].textContent"), /coordinate.*release/i);
 demo("openInterviewPrep(state.jobs[1],state.interviewRounds[1]);");
 assert.match(demo("$('interview-prep-results').children[0].children[0].textContent"), /change in priorities/i);
});
