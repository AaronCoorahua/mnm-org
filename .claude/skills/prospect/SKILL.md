---
name: prospect
description: Finds possible customers worth a conversation, with a profile and a concrete signal for each one.
argument-hint: "[how many] [area or type]"
disable-model-invocation: true
context: fork
agent: sales
---
Find possible customers who could try what we sell. Request: $ARGUMENTS (if it does not say how many, 5).

1. Public sources: the trade associations, directories and areas that `company/business.md` gives for where to find customers, each company's website, news and job ads.
2. Rule out the ones already in `python scripts/org.py list customers`.
3. Prefer the ones that look like who it is for in `company/business.md` and have a recent signal: they are hiring someone for that, they opened a new place, they talk about the problem we solve.
4. One profile per company in `sales/profiles/` and a row in the `customers` table with stage `to_contact`, or `to_research` if you found no signal or public contact. Leave `last_contact` empty.
5. Finish with `python scripts/org.py status` and check that it shows no errors.

Hand in a table: company, signal with link, way in and how good it is (high, medium, low) with the reason. Say which ones you ruled out. If you found fewer than asked, that is fine: do not pad.
