KID5 — SPEAKING RULES + TWO INDEPENDENT SCORE BOTS

Speaking Bot:
A) Free paragraph speaking:
- Must speak for MORE THAN 15 seconds.
- Transcript must contain at least two meaningful topic keywords extracted from the task prompt (or one if only one usable topic keyword exists).
- Both conditions are required for +1.
B) Read/model/word-based speaking:
- If a visible model/sample is detected in a read/repeat/model task, compare recognized transcript against meaningful words in that sample.
- More than 60% overlap earns +1. Exactly 60% does not.
- Recording alone never earns points.
- Up to 5 attempts per record task. A passing attempt locks the task; after 5 failed attempts it locks at 0.
- Requires Chrome/Edge SpeechRecognition and internet/browser support.

Multiple Choice Bot:
- Counts explicit per-question correct/incorrect feedback rendered by each lesson after checking.
- Correct +1, wrong 0. It does not use Speaking status.

Total:
- MC and Speaking scores are shown separately and combined for submission.
- tracker.js sends the total plus separate MC/Speaking counts to the existing Apps Script endpoint.

Important:
- SpeechRecognition browser transcription is approximate, not phonetic pronunciation grading.
- Topic matching is keyword-based heuristic, not semantic AI.
- Each lesson uses different markup. Test every lesson before replacing the live GitHub Pages folder.
