# Quality Gates

Pocket Arcade is not considered release-ready until every gate below is verified.

## Required automated checks

- [ ] Strict TypeScript check passes.
- [ ] Unit tests pass.
- [ ] Chromium browser tests open all 21 games and verify core interactions.
- [ ] Production web build passes.
- [ ] npm audit reports no moderate, high, or critical vulnerabilities.
- [ ] Windows Tauri build produces both NSIS and MSI installers.
- [ ] GitHub Pages deployment completes successfully.
- [ ] Installed PWA opens offline after first online visit, verified in a browser test.
- [ ] Desktop build opens and runs without network access.
- [ ] All 21 games have working restart paths and input controls.

## Release process

1. Verify the main-branch CI workflow is green.
2. Verify the Windows desktop workflow and download both installers.
3. Enable GitHub Pages with GitHub Actions as the deployment source.
4. Verify the deployed URL and offline behavior.
5. Update package, Tauri, and README versions together.
6. Create a version tag (for example, `v1.0.0`) only after all gates pass.
7. Confirm the GitHub Release contains both Windows installer formats.

A green web CI run alone is not sufficient to call the whole product complete.
