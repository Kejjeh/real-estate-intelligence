# Opt-in joint reminders

In **Acquisitions → Tracked deals**, open **Review reminders**. Select the entries to revisit and choose a review date. Download one calendar file and share that same file privately with the second owner. Import once per calendar. The site sends no messages or invites and has no calendar permissions.

Any open record can be scheduled, including a listing without an alert. The queue is recalculated from the selected strategy's open local records when the board renders. A price cut compares the two latest saved asking prices. Follow-up is due seven calendar days after the last observation, and evidence over 30 days old is flagged stale. These are judgment rules. Saving the same observation again with yesterday's date would still count its age from yesterday.

A stress threshold review means the previous stored margin was negative and the latest was at least zero. Either the asking price or the model inputs could have changed. Both entries need recent dates, verification and review, complete core cost fields and no marked proxies. The queue withholds that specific label for owner-occupied FHA three- or four-unit buildings and rentals with negative stressed year-one cash flow. Other changes can still prompt a neutral request to check the inputs. These prompts establish neither loan approval nor economic suitability.

Each [iCalendar](https://www.rfc-editor.org/rfc/rfc5545.html) event is an all-day private review marked as free time. The optional display alarm asks for a reminder nine hours after the start. Calendar support varies. A file contains the chosen date, a creation timestamp, random identifiers, generic text and local list numbers. It excludes addresses, city names, prices, reasons, people, links and recipient details. Only the originating browser can connect those numbers to its saved records. Numbers can change after the tracker is cleared. The privacy flag does not encrypt a file or control calendar sharing. Importing to a cloud calendar may synchronize it elsewhere.

Imported events are static. Update or cancel them in the calendar itself. Repeated imports can create duplicates. Run `node tests/alerts.cjs` to check queue logic, date boundaries, content redaction and output formatting.

## Watch an authorized CSV

From the tracked deals board, choose a local [Deal Room export](deals.md) with dated, stable IDs. In supported browsers the page checks that file once a minute while the board stays open. Review the changes before adding them. A changed file or changed set of additions invalidates the preview confirmation. An older observation cannot overwrite a more recent one, and closed records remain closed. Keep the same ID when a price changes. A missing row never proves the listing sold. Other browsers can use manual imports. File access ends when leaving the board. The site has no access to your provider account or a national listing subscription.
