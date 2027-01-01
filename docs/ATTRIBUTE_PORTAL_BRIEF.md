# Attribute Portal: project brief for Claude Code

## How to use this brief

Read all of it first, then start with Step 0. No company files or repos will be available to you, and you should not ask for them. Ask me the questions in "Open questions", and propose a plan. Do not write application code until I approve the plan. Build one phase at a time and stop for my review after each.

Items marked **(proposed)** are suggestions, not decisions. Everything else is a requirement or a fact about the current system.

## Step 0: clean up the existing project

This project was already started in this folder. Its CSS was copied from one of my older projects. **Keep that CSS, remove everything else that was built, and start again from this brief.**

Do this in order:
1. Look through the folder and show me two lists: the CSS and the files it needs (fonts, images, variables) to keep, and everything to remove. Flag anything you are unsure about, and any file you did not create.
2. Wait for my approval of the lists.
3. Make a backup before removing anything: commit the current state to a Git branch named `backup-before-restart`. Files ignored by Git are not in that commit, so list them and copy any I want to keep. If the folder is not a Git repository, copy the whole folder to a sibling folder instead.
4. Remove only the approved files, inside this project folder only. Keep this brief, the `.git` folder and any `CLAUDE.md`.
5. **Never change or delete anything in the older project.** It is read-only. If some CSS is missing here, copy it from there again.

Using the CSS:
- It sets the look: colours, type, spacing and component style. Base the prototype on it, and make Quasar's theme match it rather than having two styles compete.
- Where it conflicts with the one-screen layout or the Windows smoothness rules, those rules win. Tell me what you changed, such as heavy shadows, blur or animations.
- Remove unused CSS only after the phase 1 screens are approved.
- Check it for external fonts, CDN links, company names, logos and third-party licences, and report what you find.

Then ask the open questions and propose the plan.

## Goal

One web portal where anyone, including a non-technical person, can look up a credit attribute and see:

- what it means, and how it is calculated
- which regions use it, and under what name
- which environment it has reached: development, QA, UAT or production

QA should also be able to write and run automated tests from the same portal.

## Where it is built and where it runs

1. **Built on my personal MacBook** as an empty, reusable template, using made-up data only.
2. **Moved to my Windows company laptop** once ready, and checked there.
3. **Deployed to an internal company server**, so that colleagues can use it and shared links work.
4. **Real data is added only on company machines**, by uploading the Excel and template JSON files through the portal.

What this requires:
- No real company data, code, file samples, internal URLs or credentials in the project or its Git history.
- The app starts with an empty database. Sample data loads only through a separate command.
- Region names, categories, stages and Excel column names are configuration, not hard-coded.
- Excel upload includes a **column mapping screen**: the user matches the file's columns to the portal's fields and saves the mapping per region.
- Template JSON upload uses a configurable field mapping, because the real structure is not known during the build. Put the parser behind one small module that is easy to change.
- Upload errors name the row or field and the reason, so they can be fixed without changing code.
- `.gitignore` excludes the database, uploads, backups and environment files.
- It is built on macOS and must run on **Windows** (the company laptop):
  - Build file paths with Node's path functions. Do not hard-code `/` or rely on file-name case.
  - npm scripts must work in Windows PowerShell and Command Prompt: no bash-only scripts or commands.
  - Set line endings with `.gitattributes`.
  - Do not assume administrator rights, Docker, or build tools such as Visual Studio or Python. Avoid packages that compile native code during installation.
  - npm packages can be installed on it.
  - Write README commands for both macOS and Windows.
  - You cannot test Windows from the Mac. Say so, and give me a short checklist to run on the Windows laptop at the end of each phase.
- Do not copy `node_modules` between machines; install from the lockfile on each.
- A README covers setup on a new machine, first upload, backup and restore.

## Dependency and compliance rules

I must be able to get this approved by the company, so:
- Use as few dependencies as possible. Ask me before adding each one, stating its purpose, licence and alternatives.
- Prefer MIT, BSD, ISC and Apache-2.0 licences. Do not use GPL, AGPL, source-available or unknown licences.
- Use only maintained packages from the official npm registry, with exact versions pinned and the lockfile committed.
- Run `npm audit` at the end of each phase and report the findings.
- Keep `DEPENDENCIES.md` up to date: name, version, licence, purpose. I will use it for company approval.
- Do not copy code from other projects or websites. The only exception is the CSS from my older project, described in Step 0.
- No telemetry, external CDNs, hosted fonts or calls to outside services when running. Bundle everything locally.
- The npm registry must be configurable, in case the company uses an internal one.

You cannot know the company's policy. Never claim that something is company-compliant; list it for review instead.

## Background

- **Attribute:** a value computed from a person's or business's credit data, e.g. number of trades in the last 6 months.
- **Regions in scope:** India Consumer, India Commercial, India MFI.
- **Generic classes:** the logic is written once as a generic class with parameters. "Number of trades in last X months" is one class; the 6-month attribute passes X = 6.
- **Template JSON:** a configuration file that tells the jar, for each attribute, which class to use, which parameter values to pass and which filters to apply.
- **Filter group:** a named group of one or more filters. Groups can change, and they differ by region because each region has its own line of business.

## Existing sources

| Source | Contains |
|---|---|
| Excel | Attributes for each region, descriptions, what they deal with (trade, enquiry), and current stage |
| Template JSON | Class, parameters and filters per attribute |
| Pseudo document | Verbiage and pseudo code per attribute |
| Attributes repo | The generic classes and the filters |
| TAD UI (Template Attribute Designer) | Existing AngularJS app. Takes the attributes repo as a dependency, lists class names and filters, and lets a user build a template JSON |

There is currently no data linking the same algorithm across regions.

## Core concept: algo versus regional attribute

The same algorithm can exist in several regions under different names. For example, `AT01S` in Consumer may be the same algorithm as an `MF`-prefixed attribute in MFI.

- An **algo** is the shared logic.
- A **regional attribute** is one region's version of it, with its own name, filter group and stage.
- Linking means pointing regional attributes at the same algo.

### Filters must be split into two kinds

1. **Defining filters** are part of the algorithm's meaning, e.g. loan type = business agricultural.
2. **Regional filters** exist only because of the region or line of business.

These two kinds can be told apart in our data.

### Matching rule

Suggest that two attributes share an algo only when all three match:

1. class
2. parameters
3. defining filters

Ignore regional filters when matching, but show them as a difference.

**Required negative test:** `AT01S` is number of trades. `MFBA01S` is number of business agricultural trades. They have the same class and parameters but are NOT the same algo, because the defining filter differs. They must never be suggested as a match.

The system only suggests. It never links automatically. A person confirms or rejects each suggestion, and rejected pairs are not suggested again.

## Features

### 1. Attribute catalogue
- Search by name or description.
- Filter by region, category (trade, enquiry) and stage.
- Plain-language description first, technical detail below.

### 2. Attribute details
- Description, verbiage and pseudo code.
- Class, parameters and filters.
- One row per region: regional name, filter group, stage.

### 3. Import
- Import the Excel separately for each region.
- Show a preview of new, changed and invalid rows before saving.
- Re-importing must not create duplicates or remove existing links.
- Then enrich records from the template JSON and the pseudo document.

### 4. Linking
- Manually link and unlink attributes across regions.
- Review queue for suggested matches, showing why each was suggested.
- Record who linked what, and when.

### 5. Environment status
- Show the current stage of each regional attribute: development, QA, UAT, production.
- Stage belongs to the regional attribute, not the algo.

### 6. QA tab

**Scope for now: template tests on the TAD UI.** A test fills in the TAD UI (class, parameters, filters) and checks that the template JSON it produces is correct. Testing an attribute's calculated value is in the backlog.

- Every test case belongs to an attribute and can be created in either of two ways:
  1. **Form mode:** QA enters the class, parameters and filters to select in the TAD UI, and the expected template JSON, with no code. The portal generates the test from a template.
  2. **Code mode:** QA writes Serenity or Selenium test code in an editor with syntax highlighting.
- **(proposed)** A form test can be opened as code to extend it. Once the code is edited by hand it stays in code mode, and the UI says so before switching.
- **(proposed)** In form mode, QA can add many input and expected-output rows at once, including by pasting from Excel.
- Results show expected against actual for each row, so a failure is clear without reading logs. Compare template JSON by field, ignoring key order and spacing, and highlight the fields that differ.
- Test inputs must be made-up data, never real consumer records.
- **One-click run against a target:** QA selects one, several or all test cases, picks a target and starts them together.
  - The TAD UI is the first target. Targets are configuration (name, URL, environment), so others can be added later.
  - Real target URLs are entered only on the company laptop. Production is not allowed as a target unless I approve it.
  - Show live progress, and allow a run to be cancelled. One failing test must not stop the rest.
- **One report per run**, created automatically:
  - Summary: target, environment, who started it, when, duration, and passed, failed and skipped counts
  - Per test: attribute, steps, expected against actual, error, and a screenshot on failure
  - Viewable in the portal, downloadable to share **(proposed: HTML and PDF)**, and kept in the run history
  - Use Serenity's own report for the detail where possible instead of rebuilding it
- During the build, test this against a small made-up page that imitates a template designer, because the real TAD UI will not be available.
- **(proposed)** Keep tests in Git and run them in a separate test runner (the CI pipeline, or a runner process on a company machine), not inside the portal's server, so that user-written code never runs in the portal itself. Serenity needs Java and a browser on the runner.

### 7. TAD UI
- Keep the existing TAD UI working. First version: link to it from the portal.
- **(proposed)** Consider integrating template creation later.

### 8. Attribute reports and export
- Export the attribute list as **PDF** or **CSV** from the top bar.
- The export contains exactly what the current search and filters show, across all pages of results, not only the visible page. Examples: all India attributes (Consumer, Commercial and MFI together), or India MFI only.
- "All India" is a group of regions. Region groups are configuration, so other countries can be added later.
- Before exporting, show the number of attributes and let the user choose the columns. Default: name, region, description, category, stage. Optional: class, parameters, filter group, linked names in other regions.
- **PDF:** title, filters used, date, total count, table headings repeated on every page, page numbers, and long descriptions wrapped rather than cut off.
- **CSV:** UTF-8 that opens correctly in Excel, one row per regional attribute. Neutralise cells that Excel would run as formulas (starting with `=`, `+`, `-` or `@`).
- Generate both locally, with no outside service.
- **(proposed)** Save a filter and column choice under a name, to run the same report again in one click.
- **(proposed)** Record who exported what, and when, in the audit log.

### 9. QA reporting for management
Everything in the QA tab can be exported and shown to company management.

- **Management summary (PDF):** one page in plain language that a non-technical manager can read without explanation:
  - how many attributes are tested and how many are not, by region
  - what was tested: for now label results "template tests", and state that calculated values are not covered, so nobody reads a pass as proof that the value is right
  - pass rate, and its trend over the chosen period
  - open failures: which attribute, what is wrong in one sentence, and since when
- **Detailed export (PDF and CSV):** test cases, runs, results, and expected against actual.
- Filter by region, attribute, stage, target, tester and date range. The export contains exactly what the filters show.
- Every number in the summary can be traced to the runs behind it. State the period, filters and generation date, and show untested attributes openly rather than leaving them out of the pass rate.
- **Presentation view (proposed):** the same summary as a clean full-screen page for showing in a meeting.
- Use the same export code and report design as feature 8.

### 10. Attribute history
- Record every change to an attribute: what changed, old and new value, who, when, and whether it came from an import or a manual edit.
- Cover all fields, including stage, links and filter group, so that "when did this move from UAT to production?" is answered at once.
- Show it in a History tab of the details panel, newest first, with stage changes easy to pick out.
- History starts from the first import. Earlier changes are not known, and the UI says so.
- Use the `audit_log` table, not a second store.

### 11. Compare two attributes
- Select two attributes and see them side by side: description, class, parameters, defining filters, regional filters, stage.
- Highlight the differences, and say in one line whether the matching rule treats them as the same algo and why. Example: `AT01S` and `MFBA01S` differ by a defining filter, so they are not the same.
- Open it from the table or from a link suggestion, inside the same screen.

### 12. Unlinked attributes
- A filter in the existing table, not a new screen, showing attributes not yet linked to another region.
- Show progress as a count, e.g. "120 of 800 still to review".
- An attribute can be marked "exists only in this region", so that it stops counting as unfinished.

### 13. Shareable link
- A copy-link button in the details panel. Opening the link shows that attribute's panel directly.
- Links use a stable id, so they survive renaming and re-importing. A deleted attribute shows a clear message.
- The link gives no access by itself: the normal login and permissions apply.
- Links work only for people who can reach the portal, which is why it is deployed to an internal company server.

## User experience

The UI must be smooth and polished enough that colleagues want to use it, and it must save them time.

### One-screen layout (required)

The whole portal is a single-screen application that always fits the browser window.

- **The page itself never scrolls.** Only the panels inside it scroll, each on its own, such as the attribute list or a long description.
- No full page loads and no jumping between separate pages. Selecting something updates a panel, and the user keeps their place, search and filters.
- **Layout:**
  - Top bar, always visible: search, region and stage filters, export
  - **Nothing selected:** the attribute table fills the full width and shows high-level details only: name, region, short description, category, stage
  - **Attribute clicked:** the table shifts left and a details panel slides in from the right. The split is **3:2**, table 60% and panel 40%.
- **Details panel:**
  - Shows everything about the selected attribute, in tabs **(proposed)**: Overview, Regions and links, Technical, QA tests, History
  - It sits beside the table and never covers it. The table stays usable, with no dark overlay.
  - Clicking another row changes the panel's content without closing and reopening it. The selected row stays highlighted and in view.
  - Linked attributes are shown together. Opening `AT01S` also shows its linked MFI and Commercial versions, each with its own name, filter group and stage, and clicking one opens it in the panel.
  - Close with the X button or Esc. The table returns to full width with the same scroll position, search and filters. Up and Down arrows move between attributes **(proposed)**.
  - When the table narrows, hide less important columns rather than adding a sideways scroll. Name, region and stage always stay.
  - **(proposed)** The divider can be dragged, and an expand button gives the panel the full width for work that needs room, such as the test code editor.
  - Smoothness: change the table's width once, not on every frame, and slide the panel using `transform`.
- Import, link review, test runs and management reports open inside the same frame, not as separate sites or browser tabs.
- Panel headers, table headings and main action buttons stay visible while content scrolls.
- Avoid scroll areas nested inside other scroll areas, and avoid pop-ups on top of pop-ups.
- The list stays smooth with 5,000 attributes: render only the visible rows.
- Each attribute still has its own link, and the browser's Back button works.
- Design for laptop screens from 1366 x 768 upwards, and check at 125% and 150% Windows display scaling. On a window too small for both, the details panel takes the full width.

### No extra hassle

- Show only what the current task needs. Keep advanced options out of the way until asked for.
- Common tasks take as few clicks as possible, with sensible defaults and no unnecessary confirmations. Confirm only what cannot be undone.
- If a feature makes the screen crowded, tell me and suggest what to hide or move.

### Lightweight and smooth on Windows (required)

Past projects felt smooth on my MacBook and clumsy on the Windows laptop. The Windows laptop is the real target: smooth on the Mac is not proof of anything.

**Keep it light**
- No blur or frosted-glass effects, large or layered shadows, animated gradients, background video or decorative animation.
- Keep motion short (under 200 ms) and animate only `transform` and `opacity`, never size or position properties. Respect the system's reduced-motion setting.
- Import only the Quasar components and icons in use. Load the code editor, charts and report views only when opened.
- Render only visible rows in long lists and tables. Avoid making large data sets deeply reactive in Vue.
- Wait briefly for typing to pause before searching, and search on the server.
- Parse Excel files, generate PDFs and run matching outside the browser's main thread and without blocking the API.

- History, comparison, test results and reports are fetched only when the user opens them, never with the table or on selecting an attribute. Load history in pages.
- The table requests only the columns it shows. Full details load for the selected attribute only.
- New features must not slow the opening screen. Measure it before and after each one.

**Look the same on both**
- Use a font bundled with the app (the one in the kept CSS, if its licence allows), so text does not change between macOS and Windows.
- Windows scrollbars take up space, unlike on the Mac. Style them thin and reserve their space so the layout does not shift.

**Test for it**
- Use the production build for every speed check and on the Windows laptop, never the development server, which is much slower.
- Check in Chrome or Edge with 4x to 6x CPU slowdown, 5,000 attributes, at 1366 x 768. This only approximates Windows.
- Targets **(proposed)**: about 60 frames per second when scrolling the list, no visible stutter when switching attributes or tabs, response to a click within 100 ms, opening screen usable within 2 seconds on the Windows laptop, and initial JavaScript under 300 KB compressed.
- Report these measurements at the end of each phase. If a feature misses a target, fix it or tell me before continuing.
- Include scrolling, search, tab switching and 125% and 150% display scaling in the Windows checklist. Run it on the prototype too, before the real screens are built.

### Skeleton screens

- While content loads, show skeleton placeholders instead of a blank area or a full-screen spinner: on the opening screen, the table, the details panel and each tab.
- The first skeleton is plain HTML and CSS in the initial page, so it appears before the JavaScript has loaded.
- Skeletons match the size and position of the real content, so nothing jumps when it arrives.
- Each section replaces its own skeleton as soon as its data is ready. A slow section does not hold back the rest.
- **(proposed)** Show a skeleton only if loading takes longer than about 150 ms, to avoid a flicker on fast loads. This does not apply to the opening screen.
- When searching or filtering, keep the current rows visible until the new ones arrive rather than returning to a skeleton.
- Use a static skeleton or a gentle opacity pulse, not a moving shimmer, to stay light on Windows. Use Quasar's built-in skeleton component.
- If loading fails, replace the skeleton with a clear message and a Retry button. A skeleton must never stay on screen indefinitely.
- Long jobs such as import, test runs and PDF export show real progress, not a skeleton.

### General

- Before building screens, show me a clickable prototype of the one-screen layout with the catalogue, attribute details and QA tab, using made-up data, and wait for my approval.
- The main task is finding an attribute. Put search first and show results as the user types.
- A non-technical person should understand an attribute's Overview without help: plain language first, code and parameters in the Technical tab.
- Show stage as a clear four-step progress indicator, using labels as well as colour.
- Use one consistent set of colours, spacing and components on every screen.
- Design the loading, empty, error and success states, not only the normal one.
- Everything works by keyboard, with readable contrast. Support light and dark mode **(proposed)**.
- Targets **(proposed)**: search results within 300 ms with 5,000 attributes, and any attribute reachable from the opening screen in two clicks or fewer.

## Data model (proposed)

- `algo`: id, title, description, class name, parameters, defining filters, pseudo code
- `regional_attribute`: id, algo id (nullable), region, name, description, category, filter group id, stage, region-only flag. Unique on region + name.
- `filter_group`: id, name, region
- `filter`: id, name, kind (defining or regional)
- `filter_group_filter`: filter group id, filter id
- `link_suggestion`: attribute A, attribute B, reason, status (pending, accepted, rejected), decided by, decided at
- `test_case`: id, regional attribute id, name, mode (form or code), framework, location in Git
- `test_case_row`: id, test case id, inputs, expected output (form mode)
- `test_target`: id, name, type, URL, environment
- `test_run`: id, test target id, started by, started at, finished at, status, report location
- `test_run_result`: id, test run id, test case id, status, expected, actual, error, screenshot location
- `audit_log`: who, what, when, before, after

The Excel is the initial seed. After import, the database is the master and updates happen in the portal **(proposed)**.

## Detailed behaviour (proposed unless stated elsewhere)

### Import rules
1. Upload the file and choose the region and sheet.
2. Map columns. Reuse the saved mapping if the headings match. If they changed, show which ones.
3. Validate every row, then preview counts of new, changed, unchanged and invalid rows, with old and new values for changed ones.
4. Save all valid rows in one transaction, so a failure leaves the database as it was. Invalid rows can be downloaded as CSV with reasons.

| Case | Behaviour |
|---|---|
| Name missing, or repeated within the file | Invalid row, with row number and reason |
| Extra spaces or different letter case in a name | Trim and match ignoring case, keep the original spelling for display |
| Unknown stage or category | Ask the user to map it to a known value, and remember the choice |
| Attribute in the portal but missing from the file | Keep it and list it as "not in this file". Never delete it. |
| Field edited in the portal and different in the file | Show both, and let the user choose. Default to keeping the portal's value. |
| Empty cell where the portal has a value | Keep the portal's value |
| Template JSON or pseudo document entry with no matching attribute | List it as unmatched. Do not create an attribute silently. |

### Search
- Match part of a name, ignoring case, and words in descriptions. Rank exact name first, then names starting with the text, then other names, then descriptions.
- Searching `01S` must find both `AT01S` and `MFBA01S`.
- Search, filters, sort order and the open attribute are kept in the URL.

### Linking
- Linking two attributes places them under one algo. If each already belongs to a different algo, show everything affected and ask before merging.
- Unlinking moves one attribute out and leaves the others linked.
- Compare parameters by name and value, not by order. `X = 6` and `X = "6"` are equal; 6 and 12 are not.
- If the class, parameters or defining filters of a linked attribute later change so that the rule no longer matches, flag the link for review. Do not unlink it.

### Roles

| Action | Viewer | QA | Editor | Admin |
|---|---|---|---|---|
| View, search, compare, export | Yes | Yes | Yes | Yes |
| Create and run tests | | Yes | | Yes |
| Edit attributes, link, import | | | Yes | Yes |
| Manage users, targets, configuration, restore | | | | Yes |

Enforce roles in the API, not only by hiding buttons.

### API outline

| Endpoint | Purpose |
|---|---|
| `GET /api/attributes` | Search, filter, sort and page the table |
| `GET /api/attributes/:id` | Details for the panel, including linked attributes |
| `PATCH /api/attributes/:id` | Edit |
| `GET /api/attributes/:id/history` | History, in pages |
| `GET /api/compare?a=&b=` | Comparison and matching-rule result |
| `POST /api/imports`, `POST /api/imports/:id/commit` | Upload and preview, then save |
| `GET /api/suggestions`, `POST /api/suggestions/:id/decision` | Review queue |
| `POST /api/links`, `DELETE /api/links/:attributeId` | Link and unlink |
| `GET /api/exports/attributes` | PDF or CSV of the filtered list |
| `GET /api/tests`, `POST /api/tests`, `POST /api/runs`, `GET /api/runs/:id` | Tests, runs and results |
| `GET /api/reports/qa` | Management summary data |

Validate all input on the server, use parameterised SQL, and limit upload size and type. Return errors as a readable message plus a code. If two people edit the same attribute, warn the second instead of overwriting.

### Project structure

```
/app        Quasar frontend
/server     API, with separate folders for routes, services and database access
/shared     Types and validation used by both
/runner     Test runner and Serenity project (phase 4)
/sample     Made-up data and the script that loads it
/docs       README, DEPENDENCIES.md, Windows checklist, decisions
```

## Technology

There is no existing database server, and the portal must not need one.

**Database requirements**
- Embedded in the application, with in-memory-like speed
- Persistent: data survives restarts
- Can be backed up and restored

**Choices**
- Frontend: Quasar (Vue)
- Language: TypeScript throughout **(proposed)**
- Database **(proposed)**: SQLite, stored as a single file on persistent disk. Use WAL mode. Some SQLite packages need a compiled binary, which a company laptop may block, so compare options, including Node's built-in SQLite module, before choosing.
- Backend: a small Node.js API, not Python. Quasar covers the UI, so the API and database access need this separate layer.
- Keep all database access in one layer so that moving to a database server later is straightforward.

**Backups**
- Automatic daily backup using SQLite's online backup method, not a plain copy of the live file
- Also back up before every import
- Store copies on a different disk or server from the live file, and keep the last 30 (proposed)
- Document the restore steps and test them

**Limit to respect:** run one instance of the backend, with the database file on a local disk, not a shared network drive.

## Phases

1. **Catalogue:** data model, Excel import, search, one-screen layout, attribute details with stage, PDF and CSV export, shareable links, and recording of changes from the first import
2. **Enrichment:** template JSON and pseudo document import, History tab
3. **Linking:** manual linking, comparison, unlinked filter, then suggestions with the review queue
4. **QA tab:** form mode, one-click runs against a target and the run report first, then code mode, then management reporting
5. **TAD UI:** link, then decide on deeper integration

### Backlog: do not build yet

**Attribute value testing on G3.** Send requests to the G3 platform one at a time through gRPC calls, and compare the attribute's returned value with the expected one. There are two platforms, G1 and G3. G3 comes first, and G1 has not been decided.

For now, only make sure this can be added without rework:
- Give each test target a type. `tad_ui` is the only type now, and `g3_grpc` may follow.
- Keep the code that runs a test separate from the code that stores and reports results.
- Do not add gRPC packages, screens or placeholder buttons for it.

### Phase 1 is done when
- The prototype was approved and the built screens match it
- Clicking an attribute opens the details panel at 3:2 beside the table, and closing it restores the table exactly as it was
- The page does not scroll at 1366 x 768 or larger; only panels do
- I have confirmed on the Windows laptop, using the production build and 5,000 made-up attributes, that it feels smooth
- Made-up Excel files for all three regions, each with different column names, import through the mapping screen, with invalid rows reported
- A fresh copy of the project can be set up on the Windows laptop using only the README, checked in phase 1 rather than left to the end
- Importing the same file twice changes nothing
- A user can find an attribute by name or description and see its meaning, region and stage
- PDF and CSV exports match the filtered list exactly, tested for all India and for India MFI only, including a list of 5,000 attributes
- Data is still there after a restart
- A backup has been taken and successfully restored
- Import and search have automated tests

### Phase 2 is done when
- Template JSON and pseudo document data attach to the right attributes, with unmatched entries listed
- The Technical and History tabs work, and every change since the first import appears in history
- Changing the JSON field mapping needs no code change outside the parser module

### Phase 3 is done when
- `AT01S` and its true MFI equivalent are suggested as a match, and `AT01S` and `MFBA01S` are not, each covered by an automated test
- Rejected pairs do not return, including after a re-import
- Linking, unlinking and merging are recorded in history
- The unlinked filter and its count are correct

### Phase 4 is done when
- QA can create a form test without code, run many with one click, and get a report with failures and screenshots
- One failing test does not stop the others, and a run can be cancelled
- Code mode works, and user-written code never runs inside the portal's server
- The management summary matches the underlying runs and states that only templates were tested

### Phase 5 is done when
- The TAD UI opens from the portal and works as before
- I have decided, with options and effort from you, whether to integrate further

### Every phase
- Automated tests pass, speed targets are reported, and the Windows checklist has been run
- `npm audit` results, `DEPENDENCIES.md` and the README are up to date
- You have given me a short summary: what was built, what was not, and known problems

## Constraints

- Use attribute metadata only. No consumer or bureau data in the portal, in tests or in prompts.
- Do not put credentials in code.
- Do not modify the attributes repo or the TAD UI without asking.
- Use made-up sample data throughout the build.

## Open questions

1. Is the Excel one file per region, or one file with a sheet per region?
2. What file format is the pseudo document? I can describe its layout, and that of the template JSON, without sharing real content.
3. In the data, what exactly distinguishes a defining filter from a regional one?
4. What is the exact MFI name for the equivalent of `AT01S`? (Names here were taken from a spoken conversation; verify the spelling of all of them.)
5. Is the stage in the Excel kept up to date by hand, or can it be read from deployments?
6. What is the internal server's operating system, and how are apps deployed to it? Which login system and CI tool does the company require? Does the server provide a persistent local disk, and where should backups go?
7. Who may edit, link and run tests, and who is read-only?
8. Which Node.js version does the Windows company laptop have?
9. How does the TAD UI hand over the finished template JSON: shown on screen, downloaded, or saved somewhere? Tests need to read it from there.
10. Does the TAD UI need a login, and is there a test account for automated runs?
11. Where can tests run: a CI pipeline, or a company machine with Java and a browser?
