# Contributing

Load the project unpacked, then reproduce the issue using the local test page when possible. Keep a minimal, invented example for reports and test fixtures. Include the Chrome version, relevant language toggles, editor type, and the triggering action or exact test text.

## Language and pattern changes

1. Locate the language pack in `src/languages/patterns.js`.
2. Put clear references in `phrases`, broad context-dependent references in `extended`, and personal names in `names`.
3. Add relevant honorifics to the complete or abbreviated list. Check written variants, punctuation, false positives, and interaction with existing patterns. Consult fluent speakers when possible.
4. For a new language, give it a stable code, add a boolean default in `src/shared/settings.js`, and add its control in the options page. Add targeted normalization only if variants should be treated as equivalent. Explain the fold and test the original span.
5. Extend the detector fixtures and rerun the tests. Check insertion and offset tests whenever changing normalization, suffix handling, or word boundaries.

Editor changes should retain native events and undo where possible, keep marker markup outside the editable contents, and opt out or use clipboard fallback if the editor cannot safely apply a native edit.

Use system fonts and maintain keyboard access in the popup and settings. Keep new dependencies, background jobs, and permission changes proportional to the feature. Do not add analytics, persistent text snapshots, or external text-processing services.
