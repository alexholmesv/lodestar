'use strict';

const storageKey = 'job-hunt-portfolio-demo-v1';
const demoCacheKey = 'job-hunt-temporary-workspace-v1';
const demoCacheLifetime = 7 * 24 * 60 * 60 * 1000;
const hostedDemo = !['localhost', '127.0.0.1', '[::1]'].includes(globalThis.location?.hostname || 'localhost');
const setupKey = 'lodestar-setup-v1:' + (hostedDemo ? 'demo' : 'local');
function readSetup() {
  try {
    const saved = JSON.parse(localStorage.getItem(setupKey));
    const profile = saved?.profile;
    if (['sample', 'custom'].includes(profile?.mode) && typeof profile.role === 'string'
      && (!hostedDemo || (Number.isFinite(saved.expiresAt) && saved.expiresAt > Date.now()))) return saved;
    if (saved) localStorage.removeItem(setupKey);
  } catch {
    // Older installs and browsers without storage can still load the sample workspace.
  }
  return null;
}
const previewSetup = readSetup();
const customPreview = previewSetup?.profile.mode === 'custom';
const localWorkspaceKey = storageKey + (customPreview ? ':custom' : '');
const hostedWorkspaceKey = demoCacheKey + (customPreview ? ':custom' : '');
let demoExpiresAt = previewSetup?.expiresAt;
let workspaceDiskWriter = null;
let workspaceStorageMessage = null;

// Return null for an unavailable workspace so the caller can load its sample data.
function readWorkspace() {
  try {
    if (!hostedDemo) {
      const cached = JSON.parse(localStorage.getItem(localWorkspaceKey));
      return cached?.local || cached;
    }

    const cached = JSON.parse(localStorage.getItem(hostedWorkspaceKey));
    if (cached?.workspace && Number.isFinite(cached.expiresAt) && cached.expiresAt > Date.now() && (!customPreview || cached.expiresAt === previewSetup.expiresAt)) {
      demoExpiresAt = cached.expiresAt;
      return cached.workspace;
    }
    if (cached) localStorage.removeItem(hostedWorkspaceKey);
    return null;
  } catch {
    return null;
  }
}

// A false return leaves the current page's edits available in memory.
function writeWorkspace(workspace) {
  if (workspaceDiskWriter) return workspaceDiskWriter(workspace);
  try {
    if (!hostedDemo) {
      localStorage.setItem(localWorkspaceKey, JSON.stringify(workspace));
      return true;
    }

    // An open tab cannot extend the original deadline by editing after expiry.
    const now = Date.now();
    demoExpiresAt ??= now + demoCacheLifetime;
    if (demoExpiresAt <= now) return false;
    localStorage.setItem(hostedWorkspaceKey, JSON.stringify({ expiresAt: demoExpiresAt, workspace }));
    return true;
  } catch {
    return false;
  }
}
