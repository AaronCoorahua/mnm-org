---
name: competitors
description: Checks what companies like ours published and changed since the last time, and what we should do about it.
argument-hint: "[a company, a topic, or nothing to check them all]"
disable-model-invocation: true
context: fork
agent: growth
---
Check the competitors. Request: $ARGUMENTS

The list: `python scripts/org.py list competitors`. `similarity` is `direct` (sells the same to the same customers), `close` (sells them something else) or `benchmark` (from another place or trade, to learn from).

1. **If the list is empty,** find them first: up to eight, starting with your city and your country, following `company/business.md`, and then the rest. Open each one's website before writing it down: that it exists and really does that.
2. **For each company,** look for what was published since `last_review` (if it was never reviewed, the last 90 days): posts, blog, news, products, prices, customers they name and job ads. Do not repeat what is already in `growth/competitors/`.
3. **Only what is public and without signing in.** From LinkedIn, Instagram and Facebook you see what the search engine shows. What could not be seen is said: “could not be seen” is not “did not publish”. Do not write to anyone, sign up or ask for demos.
4. Save what you found in `growth/competitors/YYYY-MM-DD.md`: company, date, what it says in its own words and link. What you infer goes apart and marked as an inference. If no date is shown, write “undated”.
5. Update `last_review` for the ones you did review.

Hand in, in under 250 words:
- **What is new**, the most important first, with a link. If there is nothing, say so in one line.
- **What works for them**: only if reactions or comments can be seen. If not, do not assume it.
- **What I would do**: one single thing. If it changes something already in the plan, end by asking whether they want you to change it. Learn from the idea, do not copy the text or the image.
- **What I could not see** and what would be worth checking by hand or pasting here.
