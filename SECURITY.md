# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `1.x` | Yes |

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

Instead, report suspected vulnerabilities privately via GitHub Security Advisories (Repository **Security** tab -> **Report a vulnerability**) or contact the repository maintainers directly.

Include as much of the following as possible:
- Affected package(s) (e.g., `nextbirz`, `create-nextbirz`, `@nextbirz/core`, `@nextbirz/generators`)
- Steps to reproduce or minimal proof-of-concept
- Potential impact and any suggested remediation

We aim to acknowledge reports within 48 hours and provide a fix or mitigation plan promptly.

## Security Design Principles

- **CLI Safety**: All user-supplied project, module, route, and architecture names are validated to block path traversal. Child processes use strict allowlists and argument arrays with `shell: false`. Existing files are never silently overwritten.
- **Generated Applications**: Default templates enable security headers (including Content Security Policy), `.gitignore` exclusions for `.env*` secrets, environment validation, input validation in route handlers and server actions, server-side authentication/authorization guards inside handlers and actions (never relying solely on `proxy.ts` or `middleware.ts`), and rate limiting on authentication endpoints.
