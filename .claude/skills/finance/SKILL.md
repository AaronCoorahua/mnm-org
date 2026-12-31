---
name: finance
description: Records income or an expense, reviews the month or answers a question about money or prices.
argument-hint: "[I paid Google 60 on January 3 | month | a question]"
disable-model-invocation: true
context: fork
agent: finance
background: false
---
!`python scripts/org.py status`

Request: $ARGUMENTS

- **A movement:** add it to the `cash` table (or to `bills` if it is not paid yet) and confirm the row you wrote. If the amount or the date is missing, do not make it up: ask for it in your answer.
- **“month” or nothing:** what came in, what went out, what is due, how long it lasts and one recommendation. If there are no movements, say which five facts you need to get started.
- **A question:** the answer first, then the sum, and which part is an estimate.
