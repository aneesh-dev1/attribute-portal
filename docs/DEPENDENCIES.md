# Dependencies

Checked on 1 January 2027. `npm audit`: 0 known vulnerabilities. Versions are exact and held in `app/package-lock.json`.
This list is for company review. It does not say that anything is approved.

## Chosen directly

| Package | Version | Licence | Purpose | In the finished page |
|---|---|---|---|---|
| vue | 3.5.48 | MIT | Screen framework | Yes |
| quasar | 2.37.0 | MIT | Screen components | Yes |
| @quasar/vite-plugin | 2.0.2 | MIT | Includes only the Quasar parts in use | No |
| @vitejs/plugin-vue | 6.1.2 | MIT | Reads Vue files | No |
| vite | 8.4.6 | MIT | Builds the page | No |
| typescript | 6.0.3 | Apache-2.0 | Checks types | No |
| vue-tsc | 3.4.4 | MIT | Checks types in Vue files | No |

## Brought in by those

All are MIT except the ones below.

| Package | Licence |
|---|---|
| lightningcss | MPL-2.0 |
| detect-libc | Apache-2.0 |
| entities | BSD-2-Clause |
| source-map-js | BSD-3-Clause |
| picocolors | ISC |

## Files copied into the project

| File | Licence |
|---|---|
| Inter and JetBrains Mono fonts | SIL OFL 1.1 |
| Lucide icons | ISC |
| TransUnion logo and mark | Company trademark, copied from the Key Based Compare tool |

## For the company to review

- **lightningcss uses MPL-2.0**, which is outside the brief's preferred list. It is a build tool that comes with Vite and is not in the finished page.
- **The fonts use SIL OFL 1.1**, also outside that list. They are in the finished page.
- **The TransUnion logo** is used in the menu at the project owner's request. The company should confirm that use.
- **Ready-made programs.** Vite uses `rolldown` and `lightningcss`, which are downloaded as compiled files. Nothing is compiled on the laptop, but its security software may block them. If so, build elsewhere and copy the `dist` folder.
- **Install scripts.** Only `fsevents` (macOS only) has one. The README's install command does not run it.

## Changed from the approved plan

- `@quasar/vite-plugin` replaces `@quasar/app-vite`, which would add about 30 packages.
- `vue-router` is left out, which saves about 16 to 20 packages. The page keeps its own address up to date.
