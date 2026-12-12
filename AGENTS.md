# Re Translate contributor instructions

Read [CODE_GUIDELINES.md](CODE_GUIDELINES.md) before changing code. Apply its unit-test requirements when adding or changing utilities.

## Branch and release rules

## Planning a release

Choose the scope and version during roadmap discussion. Create a fresh `release/vX.Y.Z` branch from `master` for each release. Keep one active branch for the next planned release. An urgent production patch may have a concurrent release branch as described below.

## Developing features and fixes

- Start each feature from its target release branch. Name its branch `feature/<short-name>`, using lowercase words separated by hyphens.
- Start each independent bugfix from its target release branch. Name its branch `branch/<short-bug-name>`, using lowercase words separated by hyphens.
- A fix specific to an ongoing feature may be a commit on that feature branch until its PR merges. After that merge, give the fix its own bugfix branch and PR, even if the feature has yet to ship.
- Open a PR from every feature or independent bugfix branch to the release branch that will ship it. Squash-merge those PRs. If work moves to a later release, target its release branch and review the resulting diff before merging.

## Versioning

Use three numeric components, `X.Y.Z`, for major, minor, and patch. Before 1.0, increment the patch for fixes and the minor for new features or breaking API changes. From 1.0 onward, increment the major for breaking changes, the minor for backward-compatible features, and the patch for backward-compatible fixes. Choose the highest increment required by the release and reset lower components to zero.

## Shipping a release

1. Open a PR from the release branch to `master`. Update `package.json` once per release, on the release branch before merge. Verify that its version matches the release branch and intended tag, with the `v` prefix used only in the branch and tag names.
2. Include user-facing release notes in the release PR. Summarize features and fixes, and call out breaking changes and any required migration steps.
3. Merge the release PR into `master` using a merge commit. Immediately create the annotated tag `vX.Y.Z` on that exact merge commit. Use its commit SHA so a later update to `master` cannot move the tag target.
4. Publish the release only after the project has a configured publishing workflow and maintainer approval.

## Urgent production patches

Create a patch release branch from `master`. Branch the bugfix from that patch release branch and submit the fix through its own PR. Ship the patch using the same release process. Then merge `master` back into the ongoing release branch so the next planned release includes the fix.
