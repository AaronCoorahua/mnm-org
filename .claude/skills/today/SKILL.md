---
name: today
description: What to do today in the company, on one screen. The state of the funnel, the cash, what is due and what is waiting for a decision.
disable-model-invocation: true
allowed-tools: Bash(python scripts/org.py *), Read
---
!`python scripts/org.py status`

Read `company/goals.md` and the most recent file in `weeks/`, if there is one. Do not launch agents or search the web.

Answer in under 150 words:
1. **The most important thing today**: just one, the one that brings the stage's goal closest. If it is in the plan, name it as it is there.
2. **Waiting for your decision**: what is in drafts, with one recommendation per line. If there is nothing, leave it out.
3. **Watch out**: only if something is overdue or a missing fact prevents a decision.

The owner already sees in the app the list of what is theirs to do: do not repeat it, tell them which one to start with and why.

The numbers go exactly as they come out above, but said in words: “you have one open conversation”, never the key from the file (`talking: 1`). Do not pad with generic suggestions.
