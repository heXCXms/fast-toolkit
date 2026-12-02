---
name: release-and-deploy
description: >-
  Use this skill when releasing a new version of fast-toolkit to npm, pushing
  updates to GitHub, or deploying the interactive playground and CDN to Firebase
  Hosting (fast-toolkit-docs).
---

# Release & Deploy `fast-toolkit`

## 1. Bump Version Consistently
- Update `"version"` in `package.json`.
- Update `VERSION` in `src/index.js` and `scripts/build.mjs`.
- Update version label/JSON-LD `"softwareVersion"` in `docs/index.html` and `README.md` if applicable.

## 2. Verify Build, Tests & Tarball
Run from `d:\NEW\fast-toolkit` (use `npm.cmd` and `npx.cmd` in Windows PowerShell):
```powershell
npm.cmd test
npm.cmd run bench
npm.cmd pack --dry-run
```
Confirm:
- `package.json` `"files"` includes only `dist`, `types`, `README.md`, `LICENSE` (never `.agent/` or `.firebase/`).
- No sensitive credentials, personal emails, or unintended artifacts are in the tarball.

## 3. Push to GitHub
```powershell
git add -A
git commit -m "release: v<version>"
git push -u origin main
```

## 4. Publish to npm
```powershell
npm.cmd publish --access public
```
Approve the interactive browser 2FA prompt when prompted.

## 5. Deploy Playground & CDN to Firebase Hosting
Active Firebase Hosting project: `fast-toolkit-docs` (`https://fast-toolkit-docs.web.app`).
```powershell
npx.cmd -y firebase-tools@latest use fast-toolkit-docs
npx.cmd -y firebase-tools@latest deploy --only hosting
```
Verify live URLs:
- `https://fast-toolkit-docs.web.app/`
- `https://fast-toolkit-docs.web.app/cdn/fast-toolkit.min.js`
- `https://fast-toolkit-docs.web.app/cdn/fast-toolkit.esm.js`
