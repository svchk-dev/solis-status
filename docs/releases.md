# Solis Status releases

The first release is `v0.1.0`. Use immutable, annotated Git tags in the form `vMAJOR.MINOR.PATCH` and keep pending user-visible changes under `Unreleased` in [CHANGELOG.md](../CHANGELOG.md).

## Choosing the next version

Compare the complete candidate with the latest stable release on the intended remote. Choose the smallest increment that describes all pending user-facing changes.

| Change | Increment |
| --- | --- |
| Compatible fixes | Patch |
| Compatible features | Minor |
| Incompatible changes to supported behavior before 1.0 | Minor |
| Incompatible changes to supported behavior from 1.0 onward | Major |
| Repository maintenance without a change to the distributed application | Branch only |

Honor an explicitly requested compatible, unused version. Resolve a conflict with the owner and keep published tags at their original commits. Document any upgrade or recovery steps for incompatible changes.

## Publishing

An explicit request to push the intended changes to the default branch authorizes the release tag when those changes warrant a new version. An explicit release request authorizes the containing branch and tag. A branch-only request limits the push to that branch. Planning, implementation, local checks, and preparing a version keep work local.

1. Confirm the intended remote and default branch. Inspect local and remote tags and the complete pending diff. Keep unrelated work outside the release commit.
2. Move pending notes into a dated changelog entry and align the Cargo package version and lockfile with the chosen version. Verify the exact candidate with `cargo fmt --check`, `cargo clippy --locked --all-targets -- -D warnings`, and `cargo test --locked`. Check changed user flows on the supported Ubuntu and GNOME setup. Run any checks required by the candidate's OpenSpec change. Missing evidence leaves the release pending.
3. Push the authorized branch with an explicit refspec and `--no-follow-tags`. Verify the branch points to the checked commit on the remote and that the tag remains unused. Wait for required hosted checks on that commit when configured.
4. Create an annotated tag at the verified commit and push its exact ref with `--no-follow-tags`. Verify the remote tag object and the commit it resolves to. After an uncertain push, read the remote before retrying.

Report the version, commit, and verification results. The coding agent performs version selection and tagging as part of the authorized publication.
