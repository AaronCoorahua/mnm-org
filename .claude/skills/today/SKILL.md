---
name: today
description: What to do today in the company, on one screen. The state of the funnel, the cash, what is due and what is waiting for a decision.
disable-model-invocation: true
allowed-tools: Bash(python scripts/org.py *), Read
---
!`python scripts/org.py status`

Read `company/goals.md` and the most recent file in `weeks/`, if there is one. Do not launch agents or search the web.

Answer in under 150 words:
1. **Start with this**: number 1 of “The owner's list”, with the name it has there, why it goes first and, if its draft is ready, that it is. The app shows that same list in that order: if you send them to something else, they will see two different answers. Only if something above shows that number 1 no longer makes sense (it already happened, they asked not to be written to), say so and go to the next one.
2. **Waiting for your decision**: what is in drafts and is not number 1, with one recommendation per line. If one says “Replaced”, say which one to send and which one to discard. If there is nothing, leave it out.
3. **Watch out**: only if something is overdue or a missing fact prevents a decision. Look at “What happened lately” first: do not ask for what is already done.

The owner already sees the whole list in the app: do not copy it.

The numbers go exactly as they come out above, but said in words: “you have one open conversation”, never the key from the file (`talking: 1`). Do not pad with generic suggestions.
