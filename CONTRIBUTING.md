# Contributing to NextBirz

Thank you for your interest in contributing to **NextBirz**!

## Development Setup

1. **Fork** the repository on GitHub (`https://github.com/Bakeer27/NextBirz`).
2. **Clone** your fork locally:
   ```bash
   git clone https://github.com/<your-username>/NextBirz.git
   cd NextBirz
   ```
3. **Install dependencies** (requires Node.js `>= 20` and `pnpm >= 9`):
   ```bash
   pnpm install
   ```
4. **Build all packages**:
   ```bash
   pnpm -r run build
   ```
5. **Run typechecks, tests, and audit**:
   ```bash
   pnpm -r run typecheck
   pnpm test
   pnpm audit
   ```

## Branching & Pull Requests

1. Create a focused feature or fix branch from `main`:
   ```bash
   git checkout -b feat/my-improvement
   ```
2. Keep changes scoped to the relevant package(s) under `packages/` or `apps/docs/`.
3. Add or update automated tests under `tests/` for every behavioral or security change.
4. If template or integration output changed, regenerate the example apps:
   ```bash
   node scripts/generate-examples.mjs
   ```
5. Open a Pull Request against `main` using the repository PR template and wait for all CI checks (`build-and-test`, `generated-project-smoke`, and `security-audit`) to pass.

## Coding Standards

- **Strict TypeScript** (`strict: true`, `noUncheckedIndexedAccess: true`) across all packages.
- **No silent file overwrites** and **strict path validation** for any CLI or generator file writes.
- **No unverified package APIs** — integrations must target documented, compatible versions of Next.js 16 / 15 and their companion libraries.
- Format code with Prettier (`pnpm format`).

## Commit Conventions

Follow [Conventional Commits](https://www.conventionalcommits.org/):
- `feat:` — new integration, preset, generator, or CLI command
- `fix:` — bug fix or compatibility rule fix
- `docs:` — documentation, README, or example updates
- `test:` — test coverage additions
- `chore:` — tooling, CI, or dependency maintenance

## Code Review Requirements

- All CI jobs must pass without weakening checks.
- Changes affecting compatibility rules, CLI safety, or generated security defaults require corresponding unit tests.
- Contributors must follow our [Code of Conduct](./CODE_OF_CONDUCT.md).
