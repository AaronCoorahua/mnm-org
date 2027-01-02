---
name: outreach
description: Decides which customers are written to next week, which day and through where, and keeps the sales strategy up to date. Runs on its own every Friday.
argument-hint: "[something to take into account, or nothing]"
disable-model-invocation: true
context: fork
agent: sales
---
!`python scripts/org.py status`

The customers:
!`python scripts/org.py list customers`

The plan:
!`python scripts/org.py list tasks`

Plan the outreach. Request: $ARGUMENTS

1. **See what happened:** `python scripts/org.py list activity`. Who was written to, who answered and to what. With fewer than ten messages sent, do not draw conclusions.
2. **The strategy lives in `sales/strategy.md`,** one page at most. If it does not exist, write it; if it does, change only what you learned, with the date:
   - Which customers we go to first and which ones not, and why.
   - The ways in, from closest to coldest: an introduction, someone who wrote to us, a trade association or event, LinkedIn by hand, email. What is said in each, in one sentence.
   - What to do if they answer yes, no, “send me information”, “how much is it?” or nothing. Cold contacts are not chased (`company/outreach.md`).
   - The weeks ahead, with the names of the customers for each.
3. **Share out next week,** and what is left of this one if “Pace” says outreach is short: as many customers as the weekly outreach goal says, two per working day, high priority first. For each day, a single task naming them:
   `python scripts/org.py add tasks "Write to A and B" --assignee sales --requester sales --start 2027-01-04 --due 2027-01-05 --brief "/email A and B, first contact: a different draft for each. See sales/profiles/…"`
   It starts one working day before it is sent. Give each customer a `--next_step` and a `--next_date` with the day they are written to. Do not put it in twice: check the plan.
4. **Do not run out:** if there are fewer than two weeks of customers with a way to reach them, create the task `/prospect 8` with what you are looking for.
5. **Introductions first.** “Pace” says how many were asked for. For each one missing, and at least one a week, a way in that is not an email: one task for the owner, concrete and under half an hour: who to ask for an introduction, which trade event, which person at a customer on the list to add on LinkedIn and with what sentence. In `--brief`, the link and the text ready to use.

Do not write the emails now.

Answer in under 120 words: who and on which days, why those first, and the only thing you need from the owner.
