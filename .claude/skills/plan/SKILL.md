---
name: plan
description: Turns a goal of the owner's into tasks with someone in charge, dates and an order, inside the company's plan.
argument-hint: "[what you want to achieve and by when]"
disable-model-invocation: true
---
!`python scripts/org.py status`

Tasks that already exist:
!`python scripts/org.py list tasks`

The owner's goal: $ARGUMENTS

1. Read `company/goals.md` and `company/business.md`. If the goal does not help the current stage, say so first, in one line, and go on all the same.
2. Work backwards from the result: what has to be true on the last day, and what is missing for that. Between three and ten tasks. Each one ends in something that can be looked at (a file, an email in drafts, an answer), not in “moving forward” or “coordinating”.
3. For each task decide who does it, when it starts and ends, and which goes before. What only a person can do (talking to someone, sending, paying, signing) belongs to `owner`. For the owner, something every working day: up to four short things that together take no more than an hour and a half. Whatever takes more than two days is split. No Sundays or public holidays. If something finishes early, what follows moves to that day: put `--fixed yes` on whatever has to wait for its date, like measuring a result or giving someone time to answer.
4. Create them with `python scripts/org.py add tasks …`, in order, with `--requester coordinator`. In `--brief` write what the agent needs to do it without asking you; if there is a command for it, start with that (`/email`, `/content`, `/video`, `/prospect`, `/competitors`, `/product`, `/finance`, `/radar`, `/follow-up`, `/incoming`). What will be published goes in the calendar (`python scripts/org.py add content …`), which creates its task on its own. `/support` is only for answering a message a customer sent. Whoever did not answer a cold email is not written to again (`company/outreach.md`). In the owner's tasks, `--brief` says what to do, step by step and briefly.
5. Do not launch any agent: each task starts on its own on its day, when the previous one ends. The owner's hold back the ones that depend on them; tell them which ones.

Answer in under 150 words: the path in two or three sentences, which day it would be ready, the first thing for the owner to do and what could delay it. They already see the tasks on the board: do not repeat them.
