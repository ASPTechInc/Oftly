# Security policy

## Supported versions

Security fixes are made against the latest release and the `main` branch.

## Reporting a vulnerability

If you discover a security issue, please report it privately and responsibly.

Use GitHub's private vulnerability reporting for this repository:
https://github.com/ASPTechInc/Oftly/security/advisories/new

Please do not open a public GitHub issue for security vulnerabilities.

## Scope

Oftly stores everything on the device and has no server or account system, so
the most relevant issues are ones that could expose or corrupt a user's locally
stored events, for example:

- other applications being able to read Oftly's SQLite database (`oftly.db`)
- the CSV export leaking data beyond the destination the user picks in the share sheet
- malformed input (category names, notes, imported data) corrupting the database
- vulnerable dependencies that are shipped inside the application

Issues that require a rooted device or physical access to an unlocked phone are
generally out of scope.

## What to include

When reporting, include:

- a clear description of the vulnerability
- steps to reproduce it
- the affected version or commit
- potential impact
- any suggested mitigation or fix

Please do not include real health data from your use of the application.

## Response expectations

We aim to acknowledge valid reports within 5 business days and to provide a
clear remediation plan when possible.

## Disclosure policy

We ask reporters to allow a reasonable time for a fix to be developed and
released before public disclosure. We will coordinate responsibly to avoid
exposing users to unnecessary risk.
