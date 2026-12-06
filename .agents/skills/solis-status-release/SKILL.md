---
name: solis-status-release
description: Choose a Solis Status version, maintain its changelog, and publish an annotated release tag during an authorized default-branch push or release. Use for release and version work in this repository.
---

# Solis Status release

Read the [release policy](../../../docs/releases.md) and [changelog](../../../CHANGELOG.md).

For local work, classify release impact and keep user-visible notes under `Unreleased`. Treat a version or release-status question as read-only when the user has requested information only.

For an authorized publication, select the version from the complete change set since the latest verified stable remote tag. Follow branch-only instructions when present. For a release, verify the exact candidate before publishing its branch and annotated tag, then verify both remote refs. Preserve existing tags and report a conflict or incomplete verification with the candidate commit and version.
