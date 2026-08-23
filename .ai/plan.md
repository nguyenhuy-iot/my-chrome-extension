# Implementation Plan: Apply Suitable Scripts from Reference Project

We will adapt the validation and formatting scripts from the user's reference `package.json` to make it easy to comply with `GEMINI.md` mandates.

## Steps

- [x] Add the utility check and fix scripts to `package.json`:
  - `"check:tsc": "tsc --noEmit"`
  - `"check:lint": "eslint ."`
  - `"check:format": "prettier --check ."`
  - `"check:all": "npm run check:tsc && npm run check:lint && npm run check:format"`
  - `"fix:lint": "eslint . --fix"`
  - `"fix:format": "prettier --write ."`
- [x] Verify the newly added scripts work properly by running `npm run check:all`.
- [x] Run typescript checks, linting, and formatting to ensure everything is correct.
