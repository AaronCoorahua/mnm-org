---
name: wrap-up
description: The owner tells in their own words what happened today and Coordination writes it down where it goes.
argument-hint: "[what happened today]"
disable-model-invocation: true
---
!`python scripts/org.py list customers`

The plan:
!`python scripts/org.py list tasks`

Today is the system's date. What the owner tells you:
$ARGUMENTS

Write it down where it goes, with the script. Do not launch agents, search the web or write drafts.
- **They talked to a customer:** change `last_contact`, the stage if it really moved forward, `next_step` and `next_date`. What was said, in their words, goes in `activity`: `python scripts/org.py add activity "..." --customer "Name" --type call` (or meeting, reply, message, note, introduction if they asked to be introduced to someone), with `--date` if it was not today. If it was lost, set `lost_reason`. If they start a trial, you need what has to be true, until when and who decides: what they did not say, ask.
- **Someone wrote or answered and is owed a reply:** a task for `sales`, today, with `--brief "/incoming` and everything they told you. Do not write that one down yourself: Sales does it.
- **They told how a post or a video went:** in `content`, in `--result`, with its numbers.
- **They finished something of theirs:** mark that task as `done`, only if it belongs to `owner` and they said so in their own words. What they told that is useful to whoever goes next goes in `--result`; the `note` belongs to whoever asked for the task.
- **They agreed to something:** a new task with its date, for whoever it belongs to. Check first whether it already exists.
- **Money came in or went out:** to the `cash` table, if they said how much and when.
- **A customer asked for something:** to the `requests` table, in their words.
- **Whatever you do not understand or has nowhere to go,** do not guess: ask in your answer.

Answer in under 80 words: what you wrote down, in a short list and with the names of people and companies, not of tables. At the end, the first thing for tomorrow: run `python scripts/org.py status` after writing it all down and take number 1 of “The owner's list”. If something was left out, say that first.
