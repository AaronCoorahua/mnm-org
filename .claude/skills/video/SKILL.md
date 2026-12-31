---
name: video
description: Makes a short video, from the script to the stills, and the final file if you ask for it.
argument-hint: "[idea] [vertical or horizontal] [final]"
disable-model-invocation: true
context: fork
agent: video
---
Video: $ARGUMENTS

**If it says “piece” and a number,** it is in the calendar: `python scripts/org.py list content` gives you its hook, idea, source, reference and date. The hook is the first thing that is read. That video **is finished completely**: after checking the stills, render the final one and leave in `drafts/` the text that goes with it, 20 to 60 words following `company/voice.md`, with `type: post`, `to` (the channel), `piece: that number`, `attachment: videos/topic/topic.mp4` and `sources`. Run the check on it. What is claimed on screen has to have its source in the piece.

Unless it says otherwise: vertical, 20 to 30 seconds, one single idea, and understood without sound.
Go as far as the checked stills. Render the full video only if the request says “final” or it is a piece from the calendar.
Hand in the script with its times, the full paths of the images and what you would change.
