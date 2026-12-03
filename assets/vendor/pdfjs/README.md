# PDF.js (third-party)

Mozilla's PDF reader, used only to draw the business card from `content/files/business-card.pdf`
(see `assets/js/ui/business-card.js`). It is loaded only when a visitor opens the card.

- Version: pdfjs-dist 6.5.438, the "legacy" build (works in older browsers too)
- Files: `legacy/build/pdf.min.mjs` and `legacy/build/pdf.worker.min.mjs`, unchanged
- Source: https://registry.npmjs.org/pdfjs-dist/-/pdfjs-dist-6.5.438.tgz
  (checked against the registry's sha512 before copying)
- License: Apache-2.0 (see `LICENSE`)

Kept on this site instead of a CDN so visitors don't load code from another server.
