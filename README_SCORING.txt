KID5 — UPDATED TWO-BOT SCORING RULES

1) Multiple Choice Bot
- Reads the lesson's native Star counter as the correct-answer count.
- Attempts to count multiple-choice answer groups for the denominator.
- Does not infer correctness from green/red styling or generic feedback text.

2) Speaking Bot
- Listen & Say (single word, phrase, or sentence): transcript must match MORE THAN 60% of the displayed target words.
- Guided paragraph response (Guiding Questions / talk about / describe prompt): must be on-topic and longer than 15 seconds.
- Maximum 5 attempts per speaking task. A task is counted once only.
- Recording/playing audio alone does not award a point.

3) Total
- Adds Multiple Choice and Speaking scores and emits `homeworkscorechange` for tracker integration.

IMPORTANT TECHNICAL NOTES
- Speech recognition uses Chrome/Edge Web Speech Recognition and requires microphone permission; HTTPS is recommended.
- Browser speech-to-text is an approximation, not phoneme-level pronunciation assessment.
- The MC denominator is detected from common answer-choice group structures. Some lessons with custom markup may need a lesson-specific selector. The native Star counter is used for the correct count.
- Test the ZIP on a separate GitHub Pages copy before replacing the live folder.
