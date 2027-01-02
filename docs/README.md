# Attribute Portal: clickable prototype

This is the layout only. All names, numbers and people in it are made up. It saves nothing for good, has no server or database, and does not contact the TAD UI.

## What you need

Node.js 24 (any 24.x), from nodejs.org. On Windows the ZIP version works without admin rights: unpack it in your own folder and add that folder to your user PATH.

## Start it

Copy the project without `node_modules` and `dist`. They are made again on each computer, because some build tools differ between macOS and Windows.

The commands are the same on macOS, PowerShell and cmd. Start in the project folder:

    cd app
    npm ci --ignore-scripts
    npm run build
    npm run preview

Then open http://localhost:5181. Press Ctrl+C to stop.

If PowerShell refuses to run `npm`, type `npm.cmd` instead.

`npm ci` installs exactly the versions in `package-lock.json`. `npm run dev` starts a version that reloads as you edit, on port 5180. Judge speed with `build` and `preview`, not `dev`.

## Using a company package registry

Before `npm ci`, create a file named `.npmrc` in `app` with one line, using your registry's address:

    registry=https://your-registry.example/

Do not put a password or token in that file.

## Trying the loading and error states

Made-up data loads at once and never fails, so these addresses show the other states:

- Slow loading: http://localhost:5181/?try=slow
- Loading fails: http://localhost:5181/?try=fail

Retry keeps failing at the second address. Open http://localhost:5181 to go back to normal. These addresses will not be in the real portal.

## What the columns mean

- **Region**: the region's label, such as IND-COMM for India Commercial. The pencil beside the region filters adds or renames regions.
- **Viewset**: the records the attribute reads, Trade or Inquiry.
- **Category**: Simple is a normal attribute. Complex combines two or more attributes with a calculation.
- **Linked to**: the regions that have the same calculation under another name.
- The plus at the end of the heading row adds a column. In the prototype, added columns, values and regions last until the page is reloaded.
- **Descriptions** may hold a formula. The portal finds it by a word such as "Formula:", an if/else, an Excel IF(…), or names joined by + - * /. It splits it into conditions only when the structure is certain. Otherwise it shows the text as written. It never calculates a formula.

## Importing a file

Click Import, choose the region, then drop a file on the dialog or use Browse files. `docs/sample-import.xlsx` is a made-up file to try, for the region India MFI.

- It reads `.xlsx`, `.xlsm` and `.csv`, up to 25 MB and 50,000 rows. Save an old `.xls`, an `.xlsb` or a file with a password as `.xlsx` first.
- The headings are the first row with two or more filled cells. Hidden sheets are left out. Dates become year-month-day, and a formula gives the value Excel last saved.
- The file is read in the browser on this computer and is not sent anywhere. The prototype forgets what was imported when the page is reloaded.
- No package is used for this. The reader is `app/src/reading.ts`.
