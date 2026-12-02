import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const source = name => readFileSync(new URL('../chrome-helper/' + name, import.meta.url), 'utf8');
class Field {
  constructor(name, label, options = {}) {
    Object.assign(this, { name, id: name, labels: [{ textContent: label }], type: 'text', autocomplete: '', events: [] }, options);
  }
  get value() { return this.answer || ''; }
  set value(value) { this.answer = value; }
  getClientRects() { return this.hidden ? [] : [{}]; }
  dispatchEvent(event) { this.events.push(event.type); }
}

class PopupElement {
  children = [];
  value = '';
  append(...children) { this.children.push(...children); }
  replaceChildren() { this.children = []; }
  querySelectorAll() { return this.children.map(label => label.children[0]).filter(box => box.checked); }
}

test('the Chrome helper previews, fills only selected fields and checks the destination again', async () => {
  const origin = 'https://careers.example.test';
  const fields = [
    new Field('firstName', 'First name'),
    new Field('email', 'Email', { answer: 'existing@example.test' }),
    new Field('phone', 'Phone'),
    new Field('phone2', 'Phone', { hidden: true }),
    new Field('resume', 'CV', { type: 'file' }),
    new Field('city', 'City', { readOnly: true })
  ];
  const location = { origin };
  const page = createContext({
    location, Event, HTMLInputElement: Field, getComputedStyle: () => ({ visibility: 'visible' }),
    document: { querySelectorAll: () => fields }
  });
  const popup = Object.fromEntries(['profile', 'status', 'matches', 'review', 'fill'].map(id => [id, new PopupElement()]));
  let tabURL = origin + '/apply';
  const context = createContext({
    URL,
    document: { getElementById: id => popup[id], createElement: () => new PopupElement(), createTextNode: x => x },
    chrome: {
      tabs: { query: async () => [{ id: 1, url: tabURL }] },
      scripting: { executeScript: async ({ func, args }) => {
        page.args = args;
        return [{ result: runInContext(`(${func.toString()})(...args)`, page) }];
      } }
    }
  });
  runInContext(source('match.js'), context);
  runInContext(source('popup.js'), context);
  popup.profile.value = JSON.stringify({ version: 1, targetOrigin: origin, fields: {
    firstName: 'Riley', email: 'riley@example.test', phone: '+1 202 555 0100', city: 'Test City'
  } });
  await popup.review.onclick();
  assert.equal(popup.matches.children.length, 2);
  assert.equal(fields[0].value, '');
  popup.matches.children[0].children[0].checked = true;
  await popup.fill.onclick();
  assert.deepEqual(fields.map(field => field.value), ['Riley', 'existing@example.test', '', '', '', '']);
  assert.deepEqual(fields[0].events, ['input', 'change']);

  await popup.review.onclick();
  popup.matches.children[0].children[0].checked = true;
  location.origin = 'https://other.example.test';
  await popup.fill.onclick();
  assert.match(popup.status.textContent, /different website/);
  assert.equal(fields[2].value, '');

  tabURL = location.origin + '/apply';
  await popup.review.onclick();
  assert.match(popup.status.textContent, /exact application website/);
});
