# Release workflow

Production is the existing public DGPT site. QA is a separate Sites project (currently accessible to anyone with its link for Dalton’s review), with its own database. A Git branch alone is not an environment.

1. Start a feature branch from current main (`codex/<feature>`).
2. Implement and test locally. Keep the production hosting manifest in the source repository.
3. Prepare an isolated QA checkout of the feature. Change only its hosting project identity to the registered QA ID, commit that target configuration in the QA checkout, and run the QA release check. Never merge that QA configuration commit into main.
4. Package and deploy to the QA project using the Sites workflow. Review layout, mobile behavior, links, and admin behavior there. The QA homepage fetches current public content on each request. Test editor changes only in the separate QA test copy.
5. Merge the approved source changes into main and push to GitHub. Fetch origin and run `npm run release:check -- production` and `npm test`.
6. Snapshot production `/api/content`, compare source with the currently live version, and package from clean main using the Sites workflow. Publish the exact saved version, verify deployment success, and compare public content after release. Investigate differences without overwriting edits.
7. Record the published commit and version. To undo code changes, revert on main and repeat the release process. Database migrations require a separate forward repair plan.

The release check verifies branch, clean working tree, origin/main alignment, and project identity. Direct hosting tool calls can bypass it; it is not a server-side restriction. GitHub branch protection and automated deployment credentials would be additional infrastructure controls.

Admin content is separate from code. The editor saves changed fields only, rejects stale revisions atomically, and blocks saves after load failures. Database triggers retain old and new content for every protected save. Saved versions load as drafts; restoring requires a normal revision-checked publish. Legacy full-document PUT saves are rejected.

Before production: `npm run content:snapshot -- production outputs/pre-release.json`. After production: `npm run content:verify -- production outputs/pre-release.json`. Any difference requires investigation, never an automatic database overwrite. Rendering regression tests inject custom text into every editor field and reorder the page to verify saved values remain visible.

History begins on the first protected content save, preserving the preceding stored version too. Code deployment itself does not write content. Never deploy code that restores the legacy PUT endpoint; older code could bypass revision checks.

## Content workflow

- Dalton publishes through the production `/admin` editor. The production homepage loads the saved row before rendering. A code release has no reason to write that row.
- Normal QA requests read the public production `/api/content` with a fresh, unauthenticated GET. Content never flows back. The only permitted defaults are new features under review. Production values win as soon as they exist, including blank text and reordered cards. If the read fails, retry. Do not import a snapshot.
- QA `/admin` saves to the QA database only. View these tests at `/?draft=1`. This is a separate **public** test copy, so use only information fit for publication. Its version history and password are independent. QA's normal public endpoint rejects all writes.
- Verify that the first HTML response, public JSON, and database revision agree before and after a release. A production revision change calls for a fresh review, never an automatic restore. The initial dry needling rollout alone can append `--allow-dry-needling` to the verification command. The exception checks the exact new card, explanation, and order entry. Existing content and its order must remain identical.
