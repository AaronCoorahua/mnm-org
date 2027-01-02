---
name: dispatch
description: The owner wrote something when closing a task or in a customer's history. Coordination reads it, writes it down where it goes and gives what it asks for to whoever it belongs to.
argument-hint: "[what they wrote and where]"
disable-model-invocation: true
---
!`python scripts/org.py list customers`

The plan:
!`python scripts/org.py list tasks`

Today is the system's date. What the owner just wrote, and where (it is already saved there, do not copy it again):
$ARGUMENTS

In each text, look for what it asks, what it decides and what it changes. What only tells something is already written down. Do not launch agents, search the web or write drafts.
1. **It asks for something, even in passing** (“you could also…”, “it would be good to…”, “I don't know who to give this to”): create a task for whoever it belongs to, with `--requester owner` (they asked for it, so the answer waits for them), `--start` today if it can begin now and `--depends_on` the task where they wrote it, if it was in one. In `--brief`, the command that fits (`/prospect 15 …`, `/email …`, `/content …`) and their exact words. If it is big, split it. Check first whether it already exists: if it does, change it.
2. **What they said changes something in the plan** (no longer needed, nobody to introduce us, another date was given): change those tasks and the customer: stage, `next_step` and `next_date`.
3. **Someone new wrote, answered or wants to know about us:** a task for `sales`, today, with `--brief "/incoming` and their full words. Do not write it down yourself: Sales does it.
4. **A customer asked for something or money came in:** to `requests` or to `cash`, if they said how much and when.
5. Whatever you do not understand, ask. Do not guess.

If there is nothing to do, answer only “Nothing to dispatch.”, in English whatever the language of the app: the app looks for that sentence. If there is, under 60 words: who does what and from when, and what is left in doubt. No task numbers or table names.
