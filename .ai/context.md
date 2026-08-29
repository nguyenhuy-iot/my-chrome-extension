# Project Context

## Overview

Chrome extension project built with React and TypeScript using Vite.

## Technology

- React 19
- TypeScript
- Vite
- Chrome Extension API (manifest v3)
- @crxjs/vite-plugin

## Project Structure

- `src/background/`: Service worker
- `src/content/`: Content scripts
- `src/popup/`: Popup UI (React)
- `src/shared/`: Shared utilities, types, and constants
- `public/`: Assets (icons, etc.)

## Development Conventions

- Use `.ai/` structure for documentation.
- Follow `eslint` and `prettier` configurations.
- Run `tsc`, `eslint`, `prettier` after code changes.
