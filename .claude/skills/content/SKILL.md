---
name: content
description: Writes a post, an article or growth ideas so that customers find us.
argument-hint: "[topic, or ideas]"
disable-model-invocation: true
context: fork
agent: growth
---
Request: $ARGUMENTS

**If it says “piece” and a number,** it is in the calendar: `python scripts/org.py list content` gives you its hook, idea, source, reference and date. Respect the hook unless the fact does not support it; if you change it, change it there too. The draft's header carries `piece: that number`, and `to`, only the channel.

**If it asks for ideas:** five at most, different from what was already tried. For each: why a customer would care, what it costs to do and which number would say it worked. Recommend one.

**If it asks for a piece** (or asks for nothing: you choose the most useful topic for a customer this week):
1. Check every fact, figure or regulation at its source today. If you cannot, do not quote it. Whatever you say our product does, check it in the project (`company/projects.json`).
2. Read `company/voice.md`, whatever is in `company/examples/` and the last two posts in `drafts/sent/`: that is how they ended up after the owner corrected them. Write the piece for LinkedIn unless it asks for something else: the first line is the fact, it can be read in a minute and it ends where the fact ends. No company ad at the end.
3. Save it in `drafts/` with `type: post` and `sources`, and run the check on it.
4. If nobody put it in the calendar, do not add it yourself: the owner publishes it whenever they want.
5. If it is a new format or channel, add the row in the `experiments` table.

Hand in the text, the sources, where else to share it (`growth/strategy.md`) and whether it would make a video.
