// Where is the site running?
// "Local preview" = your own computer (localhost / 127.0.0.1 / a file).
// Drafts and editing hints are only shown there, never on the live site.

const host = typeof location !== 'undefined' ? location.hostname : '';

export const isFileProtocol = typeof location !== 'undefined' && location.protocol === 'file:';

export const isLocalPreview =
  isFileProtocol ||
  host === 'localhost' ||
  host === '127.0.0.1' ||
  host === '0.0.0.0' ||
  host === '[::1]' ||
  host.endsWith('.local') ||
  (typeof location !== 'undefined' && new URLSearchParams(location.search).has('drafts'));
