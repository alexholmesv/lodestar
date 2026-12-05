import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const markup = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const scripts = ['workspace-storage.js', 'writing-languages.js', 'onboarding-preview.js'].map(name =>
  readFileSync(new URL('../client/' + name, import.meta.url), 'utf8'));

function openPreview(storage, now = 1000, hostname = 'demo.example.test', fetch) {
  const elements = new Map([...markup.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => [id, {
    fields: {},
    elements: { role: { focus() {} }, name: {}, background: {}, regions: {} },
    replaceChildren(...options) { this.options = options; },
    setAttribute() {},
    focus() { this.focused = true; },
    showModal() { this.open = true; },
    addEventListener(event, callback) { this[event] = callback; }
  }]));
  const document = { documentElement: {}, getElementById: id => elements.get(id) };
  const context = createContext({
    document, URL, fetch, Option: class { constructor(text,value) { this.text=text; this.value=value; } }, location: { hostname }, Date: { now: () => now },
    FormData: class {
      constructor(form) { this.fields = form.fields; }
      [Symbol.iterator]() { return Object.entries(this.fields)[Symbol.iterator](); }
    },
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: key => storage.delete(key)
    }
  });
  for (const script of scripts) runInContext(script, context);
  return elements;
}

test('custom onboarding requires a role and keeps sample records out', () => {
  const storage = new Map([['unrelated-browser-data', 'unrelated fixture']]);
  const ui = openPreview(storage);
  const event = { preventDefault() {} };
  ui.get('setup').submit(event);
  assert.match(ui.get('status').textContent, /Enter the role/);

  ui.get('setup').fields = { role: ' Designer ', name: 'Fictional Alex' };
  ui.get('setup').submit(event);
  assert.equal(ui.get('target-role').textContent, 'Designer');
  assert.equal(ui.get('example-listing').hidden, true);
  assert.equal(ui.get('open-workspace').href, 'client/index.html');
  assert.equal(storage.get('unrelated-browser-data'), 'unrelated fixture');
});

test('LinkedIn import is offered only for local onboarding with the import capability', async () => {
  const fetch = async path => ({ok:true,json:async()=>path.endsWith('source-review') ? {linkedinImport:true} : {}});
  const personal = openPreview(new Map(), 1000, 'localhost', fetch);
  const demo = openPreview(new Map(), 1000, 'demo.example.test', fetch);
  for (const ui of [personal, demo]) {
    ui.get('language').value = 'es';
    ui.get('setup').fields = {role:'Responsable de producto'};
    ui.get('setup').submit({preventDefault(){}});
  }
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(personal.get('start-linkedin-import').hidden, false);
  assert.equal(personal.get('start-linkedin-import').textContent, 'Importar datos de LinkedIn');
  assert.equal(demo.get('start-linkedin-import').hidden, true);
  personal.get('sample').click();
  assert.equal(personal.get('start-linkedin-import').hidden, true);
});

test('Spanish sample setup reopens and expires after seven days', () => {
  const storage = new Map();
  const ui = openPreview(storage);
  ui.get('language').value = 'es';
  ui.get('language').change();
  assert.equal(ui.get('start').textContent, 'Empezar mi búsqueda');
  ui.get('sample').click();
  assert.equal(ui.get('example-listing').hidden, false);
  assert.equal(openPreview(storage, 2000).get('workspace-title').textContent, 'Tu búsqueda');

  const expired = openPreview(storage, 1000 + 7 * 24 * 60 * 60 * 1000);
  assert.equal(expired.get('welcome').hidden, false);
  assert.equal(storage.size, 0);
});

test('privacy details open on request, follow the UI language and return focus', () => {
  const ui = openPreview(new Map());
  const link = ui.get('privacy-open');
  const dialog = ui.get('privacy-dialog');
  assert.equal(dialog.open, undefined);
  link.click();
  assert.equal(dialog.open, true);
  assert.match(ui.get('privacy-storage').textContent, /7 days/);
  ui.get('language').value = 'es';
  ui.get('language').change();
  assert.equal(ui.get('privacy-title').textContent, 'Centro de privacidad');
  dialog.close();
  assert.equal(link.focused, true);
  assert.equal(ui.get('documentLanguage').options.find(option=>option.value==='German').text,'alemán');
});

test('the installed edition explains that SQLite survives clearing browser data', () => {
  const ui = openPreview(new Map(), 1000, 'localhost');
  assert.match(ui.get('privacy-storage').textContent, /SQLite on this computer/);
  assert.match(ui.get('privacy-clear').textContent, /Delete the SQLite database.*separately/);
});
test('search regions and writing languages survive a restart and are separate from the UI language', () => {
  const storage=new Map();
  const ui=openPreview(storage);
  ui.get('setup').fields={role:'Designer',regions:'Japan, Spain'};
  ui.get('documentLanguage').value='Japanese';
  ui.get('coverLetterLanguage').value='German';
  ui.get('recruiterLanguage').value='__other__';
  ui.get('recruiterLanguage').onchange();
  assert.equal(ui.get('recruiterLanguage-custom').hidden,false);
  ui.get('recruiterLanguage-custom').value='Basque';
  ui.get('setup').submit({preventDefault(){}});
  const resumed=openPreview(storage,2000);
  assert.equal(resumed.get('language').value,'en');
  const profile=JSON.parse([...storage.values()][0]).profile;
  assert.equal(profile.regions,'Japan, Spain');
  assert.equal(profile.documentLanguage,'Japanese');
  assert.equal(profile.coverLetterLanguage,'German');
  assert.equal(profile.recruiterLanguage,'Basque');
  resumed.get('edit-setup').click();
  assert.equal(resumed.get('recruiterLanguage').value,'__other__');
  assert.equal(resumed.get('recruiterLanguage-custom').value,'Basque');
  assert.equal(resumed.get('coverLetterLanguage').value,'German');
});

test('the setup interface offers English and Spanish separately from writing languages', () => {
  const [, choices] = markup.match(/<select id="language"[^>]*>([\s\S]*?)<\/select>/);
  assert.deepEqual([...choices.matchAll(/<option value="([^"]+)"/g)].map(([,value])=>value),['en','es']);
  const ui=openPreview(new Map());
  const writingOptions=ui.get('documentLanguage').options.map(option=>option.value);
  for(const name of ['French','Portuguese','Hindi','Arabic','__other__']){
    assert(writingOptions.includes(name));
  }
});
