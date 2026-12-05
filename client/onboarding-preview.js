'use strict';

const onboardingCopy = {
  en: {
    'privacy-open': "Privacy center",
    'privacy-storage': "Your profile, drafts, and application records are saved in this browser. The demo keeps them for up to 7 days.",
    'privacy-sharing': "Lodestar does not send your workspace to its publisher. You can use it without connecting email. If you open an external search, that site receives your search terms. If you send an application, your email provider and the recipient receive the files you send.",
    'privacy-clear': "To remove your saved workspace from this device, clear this site's data in your browser settings. This does not delete files you downloaded.",
    'privacy-close': "Close",
    'search-preferences': "Where and in which languages?",
    'regions-label': "Target countries or regions (optional)",
    'documents-label': "CV language (optional)",
    'letter-label': "Cover letter language (optional)",
    'recruiters-label': "Recruiter outreach language (optional)",
    'language-label': 'Language',
    heading: 'What role are you looking for?',
    intro: 'Start with a role. You can add the rest later.',
    'role-label': 'Target role',
    'name-label': 'What should we call you? (optional)',
    'background-label': 'What do you do now? (optional)',
    start: 'Start my search',
    sample: 'Try with sample data',
    'preview-title': 'Isolated preview',
    'preview-note': 'Use fictional details in the hosted demo. Setup is kept in this browser for up to 7 days. Use a local installation to keep your workspace.',
    'workspace-title': 'Your search',
    'example-title': 'Sample opportunity',
    'example-details': 'Technical Delivery Manager · Example Studio',
    'open-workspace': 'Open workspace',
    'edit-setup': 'Change setup',
    sampleSummary: 'This example uses fictional records so you can try the search setup.',
    customSummary: 'Your search starts with a clean workspace and no sample records.',
    roleRequired: 'Enter the role you want to search for.',
    otherRequired: 'Enter the language for each field set to Other language.',
    storageUnavailable: 'This browser could not save the preview. Your setup will stay on this page.'
  },
  es: {
    'privacy-open': "Centro de privacidad",
    'privacy-storage': "Tu perfil, tus borradores y tus candidaturas se guardan en este navegador. La demo los conserva hasta 7 días.",
    'privacy-sharing': "Lodestar no envía tu espacio de trabajo a quien publica la aplicación. Puedes usarlo sin conectar tu correo. Si abres una búsqueda externa, ese sitio recibe los términos de búsqueda. Si envías una candidatura, tu proveedor de correo y el destinatario reciben los archivos que envías.",
    'privacy-clear': "Para borrar el espacio guardado en este dispositivo, elimina los datos de este sitio en los ajustes del navegador. Los archivos descargados se conservan.",
    'privacy-close': "Cerrar",
    'search-preferences': "¿Dónde y en qué idiomas?",
    'regions-label': "Países o regiones de interés (opcional)",
    'documents-label': "Idioma del CV (opcional)",
    'letter-label': "Idioma de la carta (opcional)",
    'recruiters-label': "Idioma de contacto con selección (opcional)",
    'language-label': 'Idioma',
    heading: '¿Qué puesto estás buscando?',
    intro: 'Empieza por el puesto. Puedes añadir el resto más adelante.',
    'role-label': 'Puesto objetivo',
    'name-label': '¿Cómo te llamas? (opcional)',
    'background-label': '¿A qué te dedicas? (opcional)',
    start: 'Empezar mi búsqueda',
    sample: 'Probar con datos de ejemplo',
    'preview-title': 'Vista de prueba independiente',
    'preview-note': 'Usa datos ficticios en la demo. La configuración se guarda en este navegador durante un máximo de 7 días. Instala Lodestar en tu ordenador para conservar tu espacio.',
    'workspace-title': 'Tu búsqueda',
    'example-title': 'Oferta de ejemplo',
    'example-details': 'Responsable de proyectos tecnológicos · Example Studio',
    'open-workspace': 'Abrir espacio de trabajo',
    'edit-setup': 'Cambiar configuración',
    sampleSummary: 'Este recorrido usa datos ficticios para que puedas probar la búsqueda.',
    customSummary: 'Tu búsqueda empieza en un espacio vacío, sin datos de ejemplo.',
    roleRequired: 'Indica el puesto que quieres buscar.',
    otherRequired: 'Escribe el idioma en cada campo marcado como Otro idioma.',
    storageUnavailable: 'El navegador no ha podido guardar la configuración. Se conservará mientras esta página siga abierta.'
  }
};
const copyIds = [
  'language-label', 'heading', 'intro', 'role-label', 'name-label', 'background-label',
  'start', 'sample', 'preview-title', 'preview-note', 'workspace-title', 'example-title',
  'search-preferences', 'regions-label', 'documents-label', 'recruiters-label',
  'privacy-open', 'privacy-storage', 'privacy-sharing', 'privacy-clear', 'privacy-close',
  'example-details', 'open-workspace', 'edit-setup'
];
const element = id => document.getElementById(id);
const setup = element('setup');
const language = element('language');

// Only custom inputs enter the profile. The example listing is a separate, fixed fixture.
function makePreview(mode, fields, locale) {
  if (mode === 'sample') return { mode, locale, role: 'Technical Project Manager', name: '', background: '' };
  const role = String(fields.role || '').trim().slice(0, 100);
  if (!role) return null;
  return {
    mode: 'custom',
    locale,
    role,
    name: String(fields.name || '').trim().slice(0, 80),
    background: String(fields.background || '').trim().slice(0, 240),
    regions: String(fields.regions || '').trim().slice(0, 160),
    documentLanguage: String(fields.documentLanguage || '').trim().slice(0, 60),
    coverLetterLanguage: String(fields.coverLetterLanguage || '').trim().slice(0, 60),
    recruiterLanguage: String(fields.recruiterLanguage || '').trim().slice(0, 60)
  };
}

function loadPreview() {
  try {
    const saved = readSetup();
    if (saved) {
      const current = saved.profile;
      if (current && ['sample', 'custom'].includes(current.mode) && Object.hasOwn(onboardingCopy, current.locale)) {
        const profile = makePreview(current.mode, current, current.locale);
        if (profile) return { profile, expiresAt: saved.expiresAt };
      }
    }
  } catch {
    // A disabled or corrupt preview cache means the welcome screen starts fresh.
  }
  return null;
}

let savedPreview = loadPreview();
let profile = savedPreview?.profile || null;
let localCvImport = false;
let localLinkedInImport = false;
language.value = profile?.locale || 'en';

const setupLanguagePickers = Object.fromEntries([
  ['documentLanguage', 'documents-label'],
  ['coverLetterLanguage', 'letter-label'],
  ['recruiterLanguage', 'recruiters-label']
].map(([key,id])=>[key,{id,picker:writingLanguagePicker(element(key),element(key+'-custom'),'')}]));

function renderPreview(focus = false) {
  const copy = onboardingCopy[language.value];
  document.documentElement.lang = language.value;
  element('local-ai-setup-link').textContent = language.value === 'es' ? 'Configurar IA local' : 'Set up local AI';
  const importLink = element('start-cv-import');
  importLink.textContent = language.value === 'es' ? 'Importar CV y revisar datos' : 'Import CV and review details';
  importLink.hidden = !localCvImport || profile?.mode !== 'custom' || !savedPreview;
  const linkedInLink = element('start-linkedin-import');
  linkedInLink.textContent = language.value === 'es' ? 'Importar datos de LinkedIn' : 'Import LinkedIn export';
  linkedInLink.hidden = !localLinkedInImport || profile?.mode !== 'custom' || !savedPreview;
  element('privacy-title').textContent = copy['privacy-open'];
  for (const id of copyIds) element(id).textContent = copy[id];
  for (const [key,{id,picker}] of Object.entries(setupLanguagePickers)) {
    const cv = key === 'documentLanguage';
    const defaultText = language.value === 'es'
      ? (cv ? 'Elegir más adelante' : 'Igual que el CV')
      : (cv ? 'Choose later' : 'Same as the CV');
    picker.localize(language.value, defaultText, copy[id]);
  }
  if (!hostedDemo) {
    element('privacy-storage').textContent = language.value === 'es'
      ? 'La edición instalada con el iniciador guarda el espacio de trabajo en SQLite en este ordenador. Las respuestas de la configuración se guardan en este navegador.'
      : 'The edition opened with the launcher stores your workspace in SQLite on this computer. Setup answers are stored in this browser.';
    element('privacy-clear').textContent = language.value === 'es'
      ? 'Borrar los datos del navegador elimina las respuestas de la configuración. La base de datos SQLite y las descargas se borran aparte.'
      : 'Clearing browser data removes setup answers. Delete the SQLite database and any downloaded files separately.';
    element('preview-title').textContent = language.value === 'es' ? 'Instalación local' : 'Local installation';
    element('preview-note').textContent = language.value === 'es'
      ? 'Abre Lodestar con el iniciador para guardar tu espacio en este ordenador.'
      : 'Open Lodestar with its launcher to save your workspace on this computer.';
  }
  element('welcome').hidden = Boolean(profile);
  element('workspace').hidden = !profile;
  if (!profile) return;

  if (profile.name) element('workspace-title').textContent += ' · ' + profile.name;
  element('target-role').textContent = profile.role;
  element('candidate-background').textContent = profile.background;
  element('candidate-background').hidden = !profile.background;
  element('example-listing').hidden = profile.mode !== 'sample';
  element('workspace-summary').textContent = profile.mode === 'sample' ? copy.sampleSummary : copy.customSummary;
  const openWorkspace = element('open-workspace');
  openWorkspace.href = 'client/index.html';
  openWorkspace.hidden = !savedPreview;
  if (focus) element('workspace-title').focus();
}

function savePreview(next) {
  const now = Date.now();
  // Updating the setup does not extend an existing demo window.
  const expiresAt = hostedDemo ? (savedPreview?.expiresAt ?? now + demoCacheLifetime) : null;
  profile = next;
  try {
    if (hostedDemo && expiresAt <= now) throw new Error('Preview expired');
    localStorage.setItem(setupKey, JSON.stringify({ profile, expiresAt }));
    savedPreview = { profile, expiresAt };
  } catch {
    savedPreview = null;
    element('status').textContent = onboardingCopy[language.value].storageUnavailable;
  }
  renderPreview(true);
}

setup.addEventListener('submit', event => {
  event.preventDefault();
  element('status').textContent = '';
  const fields = Object.fromEntries(new FormData(setup));
  for (const [key,{picker}] of Object.entries(setupLanguagePickers)) fields[key] = picker.read();
  if (Object.values(fields).includes(null)) {
    element('status').textContent = onboardingCopy[language.value].otherRequired;
    return;
  }
  const next = makePreview('custom', fields, language.value);
  if (next) savePreview(next);
  else {
    element('status').textContent = onboardingCopy[language.value].roleRequired;
    setup.elements.role.focus();
  }
});
element('sample').addEventListener('click', () => {
  element('status').textContent = '';
  savePreview(makePreview('sample', {}, language.value));
});
element('edit-setup').addEventListener('click', () => {
  for (const field of ['role', 'name', 'background', 'regions']) {
    setup.elements[field].value = profile.mode === 'custom' ? (profile[field] ?? '') : '';
  }
  for (const [key,{picker}] of Object.entries(setupLanguagePickers)) {
    picker.set(profile.mode === 'custom' ? profile[key] : '');
  }
  profile = null;
  element('status').textContent = '';
  renderPreview();
  setup.elements.role.focus();
});
language.addEventListener('change', () => {
  element('status').textContent = '';
  if (profile) savePreview({ ...profile, locale: language.value });
  else renderPreview();
});

const privacyLink = element('privacy-open');
const privacyDialog = element('privacy-dialog');
privacyLink.addEventListener('click', () => privacyDialog.showModal());
privacyDialog.addEventListener('close', () => privacyLink.focus());

renderPreview();


// Offer the setup wizard only when the personal launcher serves it.
if(!hostedDemo&&typeof fetch==='function'){
 fetch('/api/local-ai/setup',{cache:'no-store'}).then(response=>response.ok?response.json():null).then(info=>{
  if(info?.phase)element('local-ai-setup-link').hidden=false;
 }).catch(()=>{});
 fetch('/api/local-ai/source-review',{cache:'no-store'}).then(response=>response.ok?response.json():null).then(info=>{
  localCvImport = info?.cvImport === true;
  localLinkedInImport = info?.linkedinImport === true;
  if(localCvImport || localLinkedInImport)renderPreview();
 }).catch(()=>{});
}
