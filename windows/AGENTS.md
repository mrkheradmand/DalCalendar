# DalCalendar for Windows

These instructions apply to changes under `windows/`.

- For Windows changes that ship, update `windows/VERSION`, `windows/BUILD`, and the top entry in `windows/CHANGELOG.md` in the same PR. Use SemVer. Increment PATCH for fixes, MINOR for features, and MAJOR for breaking changes. Increase the Windows build number by one for each new version and never reset it.
- Before editing the version or changelog, check Git status and the latest commit and tags. Add a new top entry when the previous version is already committed or tagged. Group related edits under the same pending version while it is uncommitted.
- Format each entry as `## X.Y.Z (build N) — YYYY-MM-DD`. Include `### Added`, `### Modified`, and `### Removed`, in that order. Describe user-facing changes and use a placeholder such as `- No removals.` for empty sections.
- Keep macOS version and changelog files out of Windows-only version bumps. Keep generated `windows/app/build/`, `windows/app/dist/`, and `windows/app/dist-electron/` files out of the PR.
- Run `npm test` from `windows/`. For renderer or Electron changes, also run `npm run build` from `windows/app/` after installing its locked dependencies with `npm ci`.
- Open the PR against upstream `master`. Publish from a matching `windows-vX.Y.Z` tag only when the maintainer requests a release.
