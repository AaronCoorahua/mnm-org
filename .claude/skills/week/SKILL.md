---
name: week
description: Closes the past week and sets up the next one with all the agents at once. For Monday or Friday.
argument-hint: "[something you want them to take into account]"
disable-model-invocation: true
---
!`python scripts/org.py status`

What the owner says about this week: $ARGUMENTS

1. Read `company/goals.md`, the plan (`python scripts/org.py list tasks`) and the latest folder in `weeks/`. Note what was promised and what was done.
2. Create `weeks/YYYY-MM-DD/` with Monday's date. Launch sales, growth, operations and finance **at the same time**; product only if there are new customer requests. Tell each one the goal, what was left pending in their area and to write `weeks/YYYY-MM-DD/their-area.md` (200 words at most: what happened, with data; what they propose to do; what they need from the owner). In this run they do not write drafts or research in depth: they only plan. Growth says what worked of what was published; sales, who answered and who is next. If an area has no data and nothing to do, it says so in one line.
3. **Read the files yourself**, not only what they answered. If two contradict each other, say so.
4. Write `weeks/YYYY-MM-DD/plan.md` and show it:
   - **How we did**: the stage's number, last week's pace (what was published, written and talked about) and what changed. No decoration if nothing changed.
   - **The week, day by day**: what is published, who is written to and what the owner does. Then the three things that matter most, in order.
   - **What is not done this week** and why.
   - **Your decision**: yes or no questions, with your recommendation.
   - **What we learned**: what worked or failed twice. If it will help someone next time, write it down in `memory`; if a rule should change, propose the exact text.
5. Bring the plan up to date with the script: change the dates of what is late, create what is missing and do not repeat what is already there.
   - **Content and outreach** already come set since Friday. If “Pace” says something is missing this week, create today the task `/calendar` for growth or `/outreach` for sales.
   - **The owner has something every working day:** up to four short things that together take no more than an hour and a half. A task of theirs longer than two days is split into steps with dates: the first, this week.
   - **Operations** gets ready what will be needed as soon as a customer says yes. Finance, only what is due.
   In your answer, say only what you changed.
