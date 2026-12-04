KID5 — HOMEWORK SCORE BOT / TRACKER (PATCHED)

This package keeps index.html, all lesson HTML files, tracker.js and the supplied Google Apps Script endpoint.

Important scoring correction:
- The previous generic counter treated any element with the CSS class .correct as a student's correct answer. Some lessons apply .correct to the answer key option even when the learner selected a wrong answer. This caused inflated scores such as red answers while the bot displayed 4/4.
- The revised bot counts explicit per-question feedback states (.feedback.good/.feedback.bad, equivalent explicit feedback classes/data states) and reads a lesson's published score where available. It no longer counts generic .correct/.wrong classes on answer choices.
- The observer ignores its own UI and tracker UI to avoid a self-triggering mutation loop.

Word search:
- Word-search activities that expose per-word checked feedback will be counted from that feedback.
- A grid that only changes letter colors but exposes no per-word completion/result state cannot be reliably graded by a shared observer; that activity needs a small event hook in its own lesson script.

Speaking:
- MediaRecorder-only activities record and play audio; they do not expose recognized words or semantic content. The shared score bot cannot honestly mark those recordings right/wrong without SpeechRecognition and task-specific expected words/key ideas. This package does not pretend that recording alone has been graded.
- Single-word speaking and long-response scoring still require per-activity target metadata and recognition support. No automatic speaking grade is claimed in this patch.

Tracker:
- Student email/name, course, lesson, score/total and correct/wrong counts are submitted to the configured Apps Script endpoint when Submit is pressed.

Please test on a duplicate GitHub Pages branch before replacing the live folder. Verify several lesson types and the Google Sheet receipt.


SPEAKING RECOGNITION (Chrome/Edge): speaking-recognition.js uses the browser Web Speech API to transcribe speech. Use HTTPS (GitHub Pages) and allow microphone. Each Record button starts recognition; Stop ends it. A correct/relevant answer earns +1. Wrong answers can be retried up to 5 attempts; after the fifth failed attempt the item is locked at 0. Short word tasks use target words found in nearby prompt text; longer answers use task-keyword relevance heuristics, not full semantic AI or phoneme-level pronunciation grading. Some custom recording controls or prompt layouts may need per-lesson tuning.
