'use strict';

const storageKey = 'job-hunt-portfolio-demo-v1';
const demoCacheKey = 'job-hunt-temporary-workspace-v1';
const demoCacheLifetime = 7 * 24 * 60 * 60 * 1000;
const hostedDemo = !['localhost', '127.0.0.1', '[::1]'].includes(globalThis.location?.hostname || 'localhost');
let demoExpiresAt;

// Return null for an unavailable workspace so the caller can load its sample data.
function readWorkspace() {
  try {
    if (!hostedDemo) {
      const cached = JSON.parse(localStorage.getItem(storageKey));
      return cached?.local || cached;
    }

    const cached = JSON.parse(localStorage.getItem(demoCacheKey));
    if (cached?.workspace && Number.isFinite(cached.expiresAt) && cached.expiresAt > Date.now()) {
      demoExpiresAt = cached.expiresAt;
      return cached.workspace;
    }
    if (cached) localStorage.removeItem(demoCacheKey);
    return null;
  } catch {
    return null;
  }
}

// A false return leaves the current page's edits available in memory.
function writeWorkspace(workspace) {
  try {
    if (!hostedDemo) {
      localStorage.setItem(storageKey, JSON.stringify(workspace));
      return true;
    }

    // An open tab cannot extend the original deadline by editing after expiry.
    const now = Date.now();
    demoExpiresAt ??= now + demoCacheLifetime;
    if (demoExpiresAt <= now) return false;
    localStorage.setItem(demoCacheKey, JSON.stringify({ expiresAt: demoExpiresAt, workspace }));
    return true;
  } catch {
    return false;
  }
}
