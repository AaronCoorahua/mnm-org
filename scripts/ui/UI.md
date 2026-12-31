# UI.md: screens that do not look made by AI

40 rules taken frame by frame from four videos by @gkurttech, “How to unslop your UI”, parts 1, 2, 4 and 5. Part 3 has not been watched.

In each rule, **Bad** and **Good** are what the video shows. **Do it**, **Check** and **Careful** are how to apply it in code and its limits: that does not come from the video.

## The idea behind all of them

1. **Removing beats adding.** Almost every fix in the videos deletes something. If a screen looks weak, first look at what is not needed.
2. **What is shown has to be true and useful.** Figures, live dots, step numbers, labels and notices earn their place with a real fact.
3. **Generic shows.** If you change the brand's name and the screen works just as well for a dentist and for a moving company, it is not designed yet.

## Who wins when something clashes

1. What the person asks for at that moment.
2. The project's rules (its CLAUDE.md, its design system, its brand).
3. This file.

What is there for legal, security or accessibility reasons is never “text that is not needed”.

---

## A. What is said

### 1. Delete the text that is not needed (part 1, #2)
- **Bad:** “Export transactions” with a subtitle, a help line under each field (account, dates, format) and a note under the button.
- **Good:** title, labels, fields and button. The card shrinks to half.
- **Do it:** cover each sentence with your finger. If the screen is just as clear, delete it.
- **Careful:** help that prevents a real mistake stays: a format nobody would guess, something that cannot be undone, a cost.

### 2. No greeting: the title says what is there (part 5, #7)
- **Bad:** “Good morning, Dave! 👋 Here's what's happening today.” takes half the screen and pushes the list down.
- **Good:** “5 repairs today”. All five rows fit without scrolling.
- **Do it:** put in the title the fact the person came for: “3 orders to review”.
- **Check:** with nothing pending it must also say something true: “Nothing to review today”.

### 3. Write plainly (part 1, #4)
- **Bad:** “Your files, finally free”, “Let's go!”, “Room to breathe”, “Sleep well tonight”, “Better together, not apart”, “Goodbye, clutter!”.
- **Good:** “Files”, “Upload files”, “Storage”, “Backups”, “Shared folders”, “Deleted files”.
- **Do it:** each title is the name of what is below it. No slogans, no exclamation marks, no “it's not X, it's Y”.

### 4. Use the customer's words (part 4, #6)
- **Bad:** “Unit-01”, “Umbilical cable: DISCONNECTED”, “Internal battery 04:57”, “A.T. Field: DETECTED”, “Initiate retrieval”.
- **Good:** “Living room vacuum”, “Charger: Unplugged”, “Battery: 5 minutes left”, “Blocked by: A chair”, “Send home”.
- **Do it:** no variable name, internal code or status in capitals reaches the screen. Translate the fact into what the person would do with it.
- **Careful:** a term of the trade the user does say every day (waybill, line item, freight) stays.

### 5. The button says what it does (part 2, #6)
- **Bad:** “Submit”, “OK”, “Confirm”.
- **Good:** “Send invite”, “Create term”, “Archive class”.
- **Do it:** verb and thing. In a dialog to delete: “Delete order” and “Cancel”, never “Yes” and “No”.
- **Check:** read only the button, without the rest. Do you know what will happen?

### 6. Say what failed and how to go on (part 4, #3)
- **Bad:** “Oops! Something went wrong. Please try again later.” with the button “Try again”.
- **Good:** “Your card expired in November. Pay with another card.” The wrong field is marked in red where it is and the button becomes “Change card”.
- **Do it:** three things: what happened, where it is and a button that fixes it. If trying again is no use, do not offer it.
- **Careful:** if the cause really is not known, say so without making one up: “We could not read the PDF. Your other files are saved.”

### 7. Do not make up figures (part 2, #9)
- **Bad:** “10,000+ happy customers”, “99.9% uptime”, “10x faster”, with an animated counter.
- **Good:** the real product: “Oat milk, 6 left. Rye bread, 2 left. Eggs, order today.”
- **Do it:** if there is no real figure, show a real screen of the product. No testimonials or logos of customers that do not exist either.

### 8. No odd characters (part 2, #8)
- **Bad:** ¶, § 1, long dashes between sentences, ellipses as decoration.
- **Good:** commas and periods: “On your card in 3 days, often sooner.”
- **Do it:** if a sentence needs a long dash, it is almost always two sentences.
- **Careful:** the video also removes curly quotes. Here they are always “like this” and never angular. A quotation is copied as it is.

### 9. Separate with space, not with symbols (part 5, #4)
- **Bad:** “2 beds • 64 m² • Floor 3 | $1,450 per month • Free from Feb 1”, which also breaks into two lines.
- **Good:** the same facts in columns that land in the same place in every row, with the price on the right.
- **Do it:** `grid` with the same columns in each row. For two loose facts, two lines or a `gap-4`.
- **Check:** when comparing two rows, the eye goes straight down.

### 10. Number only real steps (part 4, #9)
- **Bad:** “01 Careful packing, 02 Free storage, 03 Weekend moves”: they are benefits, they have no order.
- **Good:** the benefits without a number. “1 Pick a date, 2 Pack your boxes, 3 We carry them” does have one.
- **Check:** can the order change without anything happening? Then it has no number.

---

## B. What leads on the screen

### 11. Criticize it and delete more (part 1, #5)
- **Bad:** Bookings with a greeting, three figures (128, 94%, 4.8), four filters and a third fact per row (“Booked 3 days ago on the website”).
- **Good:** title, button, and in each row name, cabin and dates. The video does it in two passes: the first was not enough.
- **Do it:** finish, criticize, delete, and do it again. It is the hardest rule and the one that shows most.
- **Check:** for each block, what decision does someone make with this? No answer, out.

### 12. Labels only for the exception (part 1, #6)
- **Bad:** “Delivered”, “On time” and “Delayed” in colors on every row.
- **Good:** only “Delayed”. The date already says the rest.
- **Do it:** normal looks normal. If more than one in three rows has a label, it stopped warning.

### 13. One strong thing (part 5, #1)
- **Bad:** “Full moon night”: a page of even paragraphs where nothing calls you.
- **Good:** the huge moon on top, and below it title, date, button and four facts. The paragraphs are further down.
- **Do it:** choose one: a photo of the subject, a number, the document, the chart. The rest lowers its voice.
- **Careful:** the anchor belongs to the subject. In a work tool it is usually the list or the document, not an illustration.
- **Check:** squint. Is there a single thing left?

### 14. Fewer font sizes (part 2, #7)
- **Bad:** seven sizes in a card (65, 47, 26, 41, 22, 34, 61).
- **Good:** three (56 the title, 36 what matters, 30 the rest). Weight and color do the rest.
- **Do it:** three per screen, four at most. In an app 24, 15 and 13 are usually enough (the video's are for a larger canvas).

### 15. Keep together what goes together (part 5, #8)
- **Bad:** a form with the same space everywhere (32): the label is as far from its field as from the previous one.
- **Good:** 8 between label and field, 24 between fields, 80 between groups.
- **Do it:** what matters is the proportion, 1 to 3 to 10. In Tailwind, for example, `gap-1.5`, `gap-5` and `gap-12`.
- **Check:** the groups can be told apart without lines or boxes.

### 16. Do not squeeze the text (part 5, #5)
- **Bad:** settings with three long buttons on the right; the explanation ends up in a column of five lines and only three rows fit.
- **Good:** the control becomes a short drop-down, the text goes on one line and seven fit.
- **Do it:** the text has `flex-1 min-w-0` and the control `shrink-0`. If the control does not fit, change the control, not the text.
- **Check:** with the longest text there is and at 390 px wide.

### 17. Line up the numbers (part 4, #4)
- **Bad:** amounts stuck to the left, with digits of different widths.
- **Good:** to the right and with digits of the same width: the decimals fall one over the other.
- **Do it:** `text-right tabular-nums`, the same decimals in the whole column, and the header to the right too.
- **Careful:** documents, phones and codes are not added up: they go to the left.

### 18. Show the logo, not the name (part 5, #10)
- **Bad:** nine rows with “GitHub, Figma, Notion” and nine “Connect” buttons.
- **Good:** a grid of nine logos of the same size and color. You tap the logo.
- **Do it:** each one with its `aria-label` (“Connect GitHub”) and its hint on hover.
- **Careful:** only with brands everyone recognizes. A local brand needs its name.

---

## C. Decorations that give it away

### 19. No colored stripe on the left (part 1, #1)
- **Bad:** each order with its blue, orange, green, purple or red border.
- **Good:** rows with a soft gray background, no stripe, and the text moves to the left.
- **Do it:** what is selected is marked with the background (`bg-muted`). A stripe made with `box-shadow: inset` counts too.

### 20. No glows or gradients (part 2, #1)
- **Bad:** a gradient title, a purple and pink card that glows, a gradient button.
- **Good:** black title, flat gray card, solid black button.
- **Do it:** one solid color from the brand. Out with `bg-clip-text`, colored shadows, `blur-3xl` and frosted glass.
- **Careful:** fading the edge of a list that goes on is a function, not a decoration.

### 21. No grid background (part 4, #7)
- **Bad:** “Your taxes, done by Friday” over graph paper that fades out.
- **Good:** the same text on white. No dots, noise or color blobs either.

### 22. An emoji is not an icon (part 2, #2)
- **Bad:** 💰🚀🔥📈🎉⚙️ in the menu.
- **Good:** line icons from a single set, same thickness and color.
- **Do it:** all from the same library and with the same size and stroke.

### 23. No little label over the headline (part 2, #4)
- **Bad:** a pill “• POTTERY, REIMAGINED” in spaced capitals above the title.
- **Good:** headline, one line with concrete facts and two buttons.
- **Do it:** if the pill said something useful, it goes in the line below. Out with sections in `uppercase tracking-wider` too.

### 24. No arrows in buttons (part 4, #5)
- **Bad:** “Book now →”, “Get a quote →”, “Visit our shop →”.
- **Good:** “Book now” and “Get a quote” without an arrow. What goes to another site is not a button: it is an underlined link with ↗.
- **Careful:** the small arrow at the end of a row that opens something stays (rule 28).

### 25. No fake live dots (part 2, #3)
- **Bad:** a green dot pulsing on “Live” and on every call, even tomorrow's.
- **Good:** only on the one in progress, with the fact: “Started 4 minutes ago” and “Join”.
- **Do it:** it pulses only if there is a real process behind it, and stops when that ends.

### 26. Beige is the new “made with AI” (part 5, #2)
- **Bad:** cream background, serif headline, round brick-colored button, second beige button, thin line and two figures. The video shows nine different businesses and they look the same.
- **Good:** each with its color, its font and a piece of its own: payroll with its list of salaries, the train with its timetable, the keyboard shop with keys, chess with its board.
- **Do it:** take the color and the font from the brand and the subject. Do not swap one template for another: yesterday it was purple, today it is cream.
- **Check:** remove the logo. Can you tell which business it is?

### 27. Change the default font and icons (part 5, #9)
- **Bad:** Inter with Lucide's icons at their factory thickness.
- **Good:** try several until one sounds like the product. The swimming school for children ends up with a round font and larger, thicker icons to match.
- **Do it:** try three fonts on the real screen, not on a sample. Adjust the icon's stroke to the weight of the font.
- **Careful:** if the project already has a brand font, that one is used. Do not add another.

---

## D. How it behaves

### 28. The whole row is tappable (part 1, #8)
- **Bad:** only “View”, tiny, at the end.
- **Good:** the whole row, with a small arrow and a soft background on hover.
- **Do it:** the row is a real link, so the keyboard and “open in another tab” work. If there is another button inside, the link stretches with `after:absolute after:inset-0` and the button goes on top; a button does not go inside a link.
- **Careful:** if the row opens nothing and only has one action (“Charge”), do not make all of it tappable: the button is enough, at a good size.
- **Check:** you can reach it with Tab, the focus can be seen and it is 44 px tall or more.

### 29. The control goes next to what it changes (part 5, #6)
- **Bad:** a “Quick actions” box on top with “Change plan”, “Replace card”, “Edit address”, “Add member”, and the data below.
- **Good:** “Change” next to the plan, “Replace” next to the card, “Edit”, “Add”. The box disappears and the buttons get shorter, because the place already says what they are about.
- **Do it:** that short button has a complete `aria-label` (“Change plan”).

### 30. Never one window over another (part 1, #3)
- **Bad:** New event, over it Add guests, over it Create group, over it “Discard this group?”.
- **Good:** a single one. Guests are chosen in the same field: you type “Le” and Lena Ortiz and Leo Tan come up as chips.
- **Do it:** what asked for another window goes in the same field, opens in place, replaces the content of the window or becomes a page. A side panel also counts as a window.
- **Careful:** instead of asking “are you sure?”, do it and offer “Undo”. Ask only about what cannot be undone.

### 31. No notice for the obvious (part 4, #2)
- **Bad:** each switch throws “Success! Setting updated successfully.” Three pile up and cover the other switches.
- **Good:** the switch changes and that is it.
- **Do it:** give notice only if the result cannot be seen on screen, if it can be undone or if it failed. If it failed, the switch goes back and you say why (rule 6).

### 32. Filters go in the address (part 5, #3)
- **Bad:** you choose “Dogs allowed” and “Up to 10 km”, reload and it is lost.
- **Good:** the address becomes `/hikes?dogs=yes&max=10km`. Reloading, going back and sharing work.
- **Do it:** search, filters, order, tab and page in `searchParams`, not in `useState`. While typing, `replace`, so the back button does not fill up.
- **Careful:** nothing private in the address.

### 33. A single skeleton (part 1, #10)
- **Bad:** three loaders in a row that look neither like each other nor like what arrives.
- **Good:** just one, with the exact shape of the rows: circle, two lines, time.
- **Do it:** the skeleton comes from the same component as the row, with the same height. A single wait for the whole area.
- **Careful:** if it loads in less than about 300 ms, show nothing.

### 34. Nothing moves on its own (part 1, #7)
- **Bad:** the image arrives and pushes “Book room” just as you were about to tap it.
- **Good:** its place is kept in gray from the start.
- **Do it:** `width` and `height` or `aspect-ratio` on each image; a fixed height for what arrives late (notices, errors, figures).
- **Check:** reload with a slow network watching the main button.

### 35. Do not fade everything in (part 4, #8)
- **Bad:** you scroll down and see an empty screen; the rows arrive one by one.
- **Good:** they are already there.
- **Do it:** out with `whileInView` and company. What responds to the person is animated: opening, moving, deleting. Short (about 150 to 250 ms) and off with `prefers-reduced-motion`.

### 36. Fix the scrollbar (part 2, #5)
- **Bad:** the system's thick bar appears, covers the prices and pushes the content.
- **Good:** thin, round, without arrows or track, over the margin, moving nothing.
- **Do it:** `scrollbar-gutter: stable` and a global style, only once.
- **Careful:** do not hide it if it is the only sign that there is more. It has to be visible in light and in dark.

---

## E. Make it one thing

### 37. Make it feel like one app (part 4, #1)
- **Bad:** three screens with the title at different heights and sizes (one centered), “18:00” in one and “6:00 PM” in another, “My Profile” next to “Bookings”, “Book Class” next to “Add booking”, and buttons with different radius, height and margin.
- **Good:** the same lines in all three: title, rows and button land at the same height; one time format; one way of writing (“Book class”, “Add booking”, “Edit profile”).
- **Do it:** open the new screen next to two that already exist and compare title, margins, row height, dates, capitals and button.

### 38. Use the same component (part 2, #10)
- **Bad:** four notifications that are turned on with a switch, a checkbox, a “Yes” list and an “On/Off” button.
- **Good:** the same switch in all four rows.
- **Do it:** before creating, look in the project. The same question is always answered with the same control.

### 39. Make the corners fit (part 4, #10)
- **Bad:** a very round card with a square-cornered photo, one almost straight button and another almost oval.
- **Good:** photo and buttons follow the curve of the card, and both buttons are the same.
- **Do it:** inner radius = outer radius minus the margin. With 24 and a margin of 12, inside goes 12: `rounded-[calc(var(--radius)-var(--margin))]`.
- **Careful:** if the margin is larger than the radius, use the project's normal radius.

### 40. Look at real apps before deciding (part 1, #9)
- **Bad:** Checkout with the total lost at the top.
- **Good:** three real apps put it next to the button, so “Total $64.00” ends up above “Place order”.
- **Do it:** when in doubt about place or order, see how two or three products people already use solve it. Copy the why, not the look.

---

## What the covers teach

- **A single left edge.** Everything that is read starts on the same line (part 1).
- **Truly centered.** The text goes in the middle of its box; it is measured, not judged by eye (part 2).
- **Color is earned.** The purple word turns black like the rest (part 4).
- **Same level, same size.** What weighs the same is written at the same size (part 5).

## Rules that seem to clash

| Question | Answer |
|---|---|
| No arrows (24) or a small arrow (28)? | Not in the button. At the end of a row that opens something, yes. |
| Remove the filters (11) or put them in the address (32)? | First ask whether they are used. The ones that stay go to the address. |
| Delete text (1) or explain the error (6)? | Normal is silent. What failed is explained. |
| Less decoration (20, 21) or a strong anchor (13)? | The anchor is real content. A gradient is not an anchor. |
| Same component (38) or our own font (27)? | Our own compared with other brands; the same inside the app. |
| No labels (12) and no color? | The exception does have color, and always with a word. |
