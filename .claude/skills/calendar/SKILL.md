---
name: calendar
description: Fills the content calendar for the next two weeks, with the hook, idea, source and reference of each piece, and keeps the strategy up to date. Runs on its own every Friday.
argument-hint: "[something you want to stand out, or nothing]"
disable-model-invocation: true
context: fork
agent: growth
---
!`python scripts/org.py status`

What is already in the calendar and how it went:
!`python scripts/org.py list content`

Fill the calendar. Request: $ARGUMENTS

1. **See what there is:** `growth/strategy.md` if it exists, the latest from `growth/radar/` and `growth/competitors/`, `company/voice.md` and `python scripts/org.py list experiments`. What was already measured rules: more of what worked, less of what did not.
2. **Look for references,** with up to twelve searches: posts and short videos from our customers' trade and similar trades that look well made. Open each one. Note what it does in the first two seconds or in the first line. Reactions are mentioned only if they can be seen. The form is what we learn from; the text and the image are not copied.
3. **The strategy lives in `growth/strategy.md`,** a page and a half at most. If it does not exist, write it; if it does, change only what you learned, with the date:
   - Who we talk to and what we want them to do after reading us.
   - Three or four series that repeat every week, with the day of each. Each series is understood from its name.
   - Hooks: eight ways to start, each with an example of ours and the link you learned it from.
   - Where topics come from: `company/business.md`, `growth/radar/`, what changes in the trade and what customers ask.
   - References: accounts and pieces worth watching, with a link and what they do well.
   - Where each thing is published, and in which groups or forums it makes sense to share it, with a link.
   - Which number we watch.
4. **Put the pieces in,** until “Pace” shows nothing missing for the two weeks ahead. If this week still has free working days, those too. Monday to Saturday, skipping your country's holidays, one a day and without repeating a series twice in a row:
   `python scripts/org.py add content "The hook, exactly as it will be read" --date 2027-01-05 --format post --channel LinkedIn --series "Name" --idea "What it tells and how it ends, in two or three sentences" --source "File or link the fact comes from" --reference "Link the form is learned from"`
   - `format` is `post` or `video`. In a video, the hook is what is read in the first two seconds: up to nine words.
   - Video does not browse the internet: before adding a video, open the source yourself and write in `--idea` the exact words and whether they could be verified. If something is still unverified, it goes in as a post or as an idea.
   - A piece without a fact and its source does not go in. A video telling the same thing as a post, on another day, is fine.
   - The task to write it or make the video **is created on its own**: do not create it.
   - Good things that did not fit are kept with `--status idea`, without a date: up to six ideas waiting.
5. **Get the owner moving too:** one task of theirs each week, half an hour long, to become known without publishing: comment on posts by people in the trade, join a group or go to an event. In `--brief`, the links and what they could add in each. Check first that it does not exist.

Do not write the full pieces: that is done a few days before each one.

Answer in under 150 words: the bet for these two weeks in one sentence, the three hooks you like most and why, and what you need from the owner. They already see the calendar in the app: do not repeat it.
