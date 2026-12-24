# Security Policy

Kubexplained is a static website: there is no backend, no accounts and no user-submitted content.
The only data stored in the browser is the theme and lesson progress (`localStorage`), and it is
validated when read.

## Reporting a vulnerability

Please report it **privately** using GitHub's private vulnerability reporting:

<https://github.com/eruditjupolli/kubexplained/security/advisories/new>

Please do not open a public issue for security problems.

Useful reports include, for example: script injection or XSS, a way around the Content-Security-Policy,
a vulnerable dependency that is actually reachable in the built site, or a leaked secret.

This is a one-person hobby project, so replies are best-effort, but reports are taken seriously and
credit is given if you want it.

## Supported versions

Only the latest version on the `main` branch (the deployed site) is supported.
