# Windows check

The prototype was built and checked on a Mac only. Please run these on the company laptop, in Edge or Chrome, with `npm run build` and `npm run preview`.

Laptop model, Windows version, browser and scaling used: ______

## Installing
- [ ] `npm ci --ignore-scripts` finishes without admin rights
- [ ] `npm run build` finishes and nothing is blocked by security software
- [ ] The page opens at http://localhost:5181

## At 100%, 125% and 150% scaling (Settings, System, Display)
- [ ] The page itself never scrolls, only the panels do
- [ ] The menu opens with its labels when you point at it, and closes when you move away
- [ ] Name, region and stage stay visible in the list
- [ ] Text is sharp and nothing is cut off

## Smoothness
- [ ] Scroll the list quickly with the wheel, the touchpad and by dragging the scrollbar: no blank rows or stutter
- [ ] Click several attributes in a row: each opens at once
- [ ] Switch between the five tabs: no delay or flash
- [ ] Type `06S`, then `personal loans opened`: results appear as you pause
- [ ] Drag the line between the list and the details: it follows the pointer
- [ ] Click Import, then close it: the dialog grows out of the button and goes back without stutter, and the list has not moved
- [ ] Repeat on battery power and during a video call

## Keyboard
- [ ] `/` goes to the search box
- [ ] Up and down arrows move through the list
- [ ] Space selects the current row, and clears it again
- [ ] Shift and click selects every row in between
- [ ] Every dialog stays open while you click and type inside it, and closes when you click outside
- [ ] Esc closes the details and the list stays where it was
- [ ] Tab reaches the menu, and the focused item is clearly marked

## If something is slow
In Edge or Chrome press F12, open Performance, record five seconds of the slow action and save the recording.
- [ ] Region buttons and stage steps narrow the list, and their numbers change with the search
- [ ] Import: choose `docs/sample-import.xlsx` with Browse files, then again by dragging it onto the dialog
- [ ] Import: an old `.xls` file, and one with a password, each give a clear message
- [ ] Import: each column of the file can go to a table column, become a new column, or be left out
- [ ] Import: close it after choosing a file and open it again: it is where you left it
- [ ] After an import, Undo takes it back out
