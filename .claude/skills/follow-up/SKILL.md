---
name: follow-up
description: Prepares what is due with each customer who has a step for today or went quiet.
argument-hint: "[a customer, or nothing]"
disable-model-invocation: true
context: fork
agent: sales
---
!`python scripts/org.py status`

Follow up. Request: $ARGUMENTS (if it does not say which, the ones with a step due today or late, three at most, closest to buying first)

For each one:
1. Read their row, `python scripts/org.py list activity --customer THEIR_NUMBER` and their profile in `sales/profiles/`.
2. If there is already a draft for that customer (“Drafts” above says who each one is for) or an open task in the plan, do not make another. If what happened since then makes the draft old, change that same file.
3. Decide what is due:
   - **We already talked:** leave in `drafts/` a short message that picks up what they said, in their words. Type `email` or `message`.
   - **They were written to cold and did not answer:** they are not chased. Change the next step to the best way left (an introduction, an event) or leave it without a date and say why.
   - **Something only the owner knows is missing:** a task for `owner` with the exact question.
4. Update `next_step` and `next_date`. Do not change the stage: preparing a message is not having sent it.

Answer in under 100 words: one line per customer with what you left ready or what you need from the owner.
