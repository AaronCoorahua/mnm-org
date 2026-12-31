---
name: radar
description: Looks for news that matters to a possible customer and proposes, at most, three things worth doing. Runs on its own every morning.
argument-hint: "[a topic, or nothing]"
disable-model-invocation: true
context: fork
agent: growth
---
Look for what is new and propose. Request: $ARGUMENTS

1. Read the latest in `growth/radar/` and run `python scripts/org.py list tasks`: do not repeat something already proposed or a post that is already in the plan or in `drafts/`.
2. Look for the last seven days, with up to eight searches: what changed in our customers' trade (regulations, prices, tools, notices from their associations), the questions that keep coming up among them, and what the companies in `python scripts/org.py list competitors` published.
3. Keep what changes something in a customer's work. Open the source and check the date. News without a date or a source does not go in.
4. Save everything you looked at, also what you ruled out, in `growth/radar/YYYY-MM-DD.md`, with links.

Do not write the post or create tasks: the owner chooses.

Answer in under 150 words. **If nothing is worth it, a single line: “Nothing new for you today”.** That is a good answer; padding is not. If there is, up to three, the best first:
- **What happened**, in one sentence, with its link and date.
- Why it matters to a customer, in one sentence.
- The command in backticks, so they can ask for it with one tap: `/content` with the specific topic, `/email` with who and what for, or `/product` with the idea.
