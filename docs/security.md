# Security and privacy

## What there is to protect

A student's marks, interests and family budget. They stay in `localStorage` on the student's device. We receive none of it. The host sees ordinary visit logs.

## Threats and what stops them

| Threat | Defence |
| --- | --- |
| Script injection through a link or saved data | Preact escapes text, and no code uses `innerHTML`. `?career=` and everything read from storage must match a known list. CSP allows only our own scripts, by hash. |
| Bad links coming from the spreadsheet | The importer accepts only plain `http(s)` links, and a test checks them again. |
| Stolen data | There is no server copy. CSP `connect-src 'self'` blocks sending anything to another host. |
| Another site framing this one | `frame-ancestors 'none'` and `X-Frame-Options: DENY`. |
| Someone reading a shared phone | "Clear my answers" on every page outside the survey. The WhatsApp and copied text leave out marks and budget. |
| Calendar injection | Text in the `.ics` file is escaped and folded. |
| Third-party tracking or outage | Fonts and scripts are served by us. Browser tests fail if any page calls another host. |
| Vulnerable packages | A lockfile, `npm audit` in CI, and patched versions forced through `overrides` for two build tools. |

## Accepted risks

- Anyone who can open the browser on an unlocked device can read the answers.
- Printing includes marks targets. The student chooses to print.
- The site depends on the owner's GitHub and hosting accounts. Turn on two-factor sign-in for both.

## Reporting a problem

Open a private security advisory on the GitHub repository.
