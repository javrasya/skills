# Round input

Write one `round.json` beside any visual fragments. Run `scripts/render-round.mjs <round.json>` from the repo being grilled. The output folder is the input file's folder. The renderer writes `index.html`, `grill.css`, `grill.js`, and any glossary explainers; stdout is ready to paste into chat and stderr reports glossary matches, explainer stubs, and whether the round has pictures. It does not open the browser or take screenshots.

```json
{
  "topic": "Retry policy",
  "round": 2,
  "context": "Checkout calls the shared handler again immediately on failure. Checkout has a timer; the handler makes one attempt and owns no timing policy.",
  "contextLink": { "label": "Design note", "href": "../docs/retries.md" },
  "settled": [{ "number": 1, "decision": "Retry no more than once." }],
  "questions": [
    {
      "number": 2,
      "title": "Retry delay",
      "body": "When should the retry run?",
      "options": [
        { "name": "Keep the immediate retry", "detail": "Fits: checkout already does this. No added wait or code, but a brief outage can consume both attempts." },
        { "name": "Let checkout wait", "detail": "Fits: checkout can use its timer. Brief outages get time to clear, but checkout users wait a second and the caller needs a timing test." },
        { "name": "Make the shared handler wait", "detail": "Extends: the handler would own timing for every caller. All callers get a recovery window, but even time-sensitive requests would wait and the handler would have to honor cancellation during the pause." }
      ],
      "recommendedOption": "B",
      "recommendation": "Keep the pause in checkout. Only checkout has asked for it; a shared timer would change unrelated requests.",
      "visual": { "today": { "file": "q2-today.html" }, "views": { "A": { "file": "q2-a.html" }, "B": { "file": "q2-b.html" }, "C": { "file": "q2-c.html" } } }
    },
    {
      "number": 3,
      "title": "No second retry",
      "body": "Keep returning the last error if the retry fails? Yes preserves the existing error contract, but callers cannot distinguish an exhausted retry. No would mean defining a new error and updating callers that match the old one.",
      "recommendation": "Return it unchanged so the caller can act on it."
    }
  ]
}
```

- **Round:** `topic` and `questions` are required. Set a positive `round` while questions are open. `context`, `contextLink`, `settled`, and `exclude` (an array of glossary names to skip) are optional. Give each question and decision its original number, once per input. `questions: []` produces a settled page; optionally add `closingTable: { "headers": ["Comment", "Outcome"], "rows": [["Timeout", "Approved"]] }` for a review summary.
- **Question:** `number`, `title`, `body`, and `recommendation` are required. Write those as plain text; newlines in the body preserve breaks. The renderer adds “Yes” or the option letter to the recommendation. For choices, give `options` in order (letters are assigned from A) and name the recommended letter in `recommendedOption`. Put each option's fit, payoff, and concrete cost in its `detail`, which appears beside the choice on the page and in chat. For yes/no, put the consequences of both answers in `body`, before the recommendation.
- **Visual:** Omit `visual` for text-only questions. Use `visual.html` for one picture, or `visual.views` with one fragment per option when views differ. Add `visual.today` for a Today pane, `visual.label` for a plain-text caption above the picture, and `visual.intro`/`visual.after` for shared content such as statechart rules and chart provenance. Each fragment is trusted local HTML: a string or `{ "file": "relative/path.html" }` under the round folder. Author fragments yourself; quote or escape any untrusted material from issues, review comments, or repo content before embedding it. Use matching kinds of picture on both sides and across options. The renderer supplies comparison titles, wrappers, and view switching hooks. See [visuals](VISUALS.md) for what to draw.
- **Review sections:** For a ticket draft or PR approval packet, add `sections: [{ "title": "Our response", "text": "The complete draft reply.", "visual": { "file": "fix-diff.html" } }]` to a question. The page shows the sections in order after the recommendation and any question visual; the chat copy stays terse. `title` and `text` are literal, `visual` is optional and takes one fragment. Keep the complete draft in `text`, not in the picture.
- **Legend:** Today, Proposed, and Recommendation are inferred when used by the card shell. For colours used inside fragments, add `legend: { "today": true, "proposed": true, "aside": "what the fourth colour means" }` as needed.
