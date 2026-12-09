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
        {
          "name": "Keep the immediate retry",
          "detail": "Fits: checkout already does this. No added wait or code.",
          "cost": "A brief outage can consume both attempts.",
          "proof": "checkout/pay.ts:41 calls handle() again in its catch, with no delay."
        },
        {
          "name": "Let checkout wait",
          "detail": "Fits: checkout can use its timer. Brief outages get time to clear.",
          "cost": "Checkout users wait a second on failure; one new timing test in checkout.",
          "proof": "checkout/pay.ts:12 already imports Timer; checkout/pay.test.ts has fake timers but no retry test."
        },
        {
          "name": "Make the shared handler wait",
          "detail": "Extends: the handler would own timing for every caller. All callers get a recovery window.",
          "cost": "Time-sensitive callers wait too, and the handler must honor cancellation during the pause.",
          "proof": "rg 'handle\\(' src/ → 6 callers; search/live.ts:30 runs under a 300 ms deadline. handler.ts takes no AbortSignal."
        }
      ],
      "recommendedOption": "B",
      "recommendation": "Keep the pause in checkout. Only checkout has asked for it; a shared timer would change unrelated requests.",
      "visual": { "today": { "file": "q2-today.html" }, "views": { "A": { "file": "q2-a.html" }, "B": { "file": "q2-b.html" }, "C": { "file": "q2-c.html" } } }
    },
    {
      "number": 3,
      "title": "No second retry",
      "body": "Keep returning the last error if the retry fails? Yes preserves the existing error contract.",
      "recommendation": "Return it unchanged so the caller can act on it.",
      "cost": {
        "yes": "Callers cannot tell an exhausted retry from a first failure.",
        "no": "A new error type, and the 3 callers that match the old one change."
      },
      "proof": "rg 'instanceof HandlerError' src/ → checkout/pay.ts:44, search/live.ts:51, admin/sync.ts:19.",
      "textOnly": "Yes changes nothing; the only shape in play is the existing error, unchanged."
    }
  ]
}
```

- **Round:** `topic` and `questions` are required. Set a positive `round` while questions are open. `context`, `contextLink`, `settled`, and `exclude` (an array of glossary names to skip) are optional. Give each question and decision its original number, once per input. `questions: []` produces a settled page; optionally add `closingTable: { "headers": ["Comment", "Outcome"], "rows": [["Timeout", "Approved"]] }` for a review summary.
- **Question:** `number`, `title`, `body`, and `recommendation` are required. Write those as plain text; newlines in the body preserve breaks. The renderer adds “Yes” or the option letter to the recommendation. For choices, give `options` in order (letters are assigned from A) and name the recommended letter in `recommendedOption`. Every option needs all four of `name`, `detail`, `cost`, and `proof`; the renderer refuses an option missing any of them.
  - `detail`: fit and payoff. Does the code already support this choice, or who takes on a new responsibility?
  - `cost`: what this choice takes to build or maintain, or what stays unsolved if nothing changes. Write it for every option, the recommended one and a no-change option included. Name the concrete work: the files, callers, tests, migrations, or users it touches. The page shows it on its own line under a yellow **Cost:**; chat shows it under 🟡 **Cost:**.
  - `proof`: what you opened or ran that shows the fit and the cost. Give a `path:line`, a command and what it printed, a doc section, or a settled Q number. Look it up before you write the option. Do not guess from memory or from what is usual. If nothing can show it, say what you searched and start `cost` with "Unknown:". The page shows the proof under the cost; chat leaves it out.

  A yes/no card (no `options`) costs something either way, so it needs `cost: { "yes": …, "no": … }` and one `proof` that backs both costs. The same rules apply: name the concrete work, and check it before you write it. The page shows yellow **Cost if yes:** and **Cost if no:** lines, then the proof. Chat shows both cost lines. The renderer refuses a yes/no card without them, and refuses a card-level `cost` or `proof` on a card with options.
- **Visual or text-only:** Every question needs exactly one of `visual` or `textOnly`. `textOnly` is one sentence saying why the user can decide without a picture. The renderer echoes each reason to stderr; reread it against [the visual check](VISUALS.md#when-to-add-a-visual) and draw the card if the reason does not hold. Use `visual.html` for one picture, or `visual.views` with one fragment per option when views differ. Add `visual.today` for a Today pane, `visual.label` for a plain-text caption above the picture, and `visual.intro`/`visual.after` for shared content such as statechart rules and chart provenance. Each fragment is trusted local HTML: a string or `{ "file": "relative/path.html" }` under the round folder. Author fragments yourself; quote or escape any untrusted material from issues, review comments, or repo content before embedding it. Use matching kinds of picture on both sides and across options. The renderer supplies comparison titles, wrappers, and view switching hooks. See [visuals](VISUALS.md) for what to draw.
- **Review sections:** For a ticket draft or PR approval packet, add `sections: [{ "title": "Our response", "text": "The complete draft reply.", "visual": { "file": "fix-diff.html" } }]` to a question. The page shows the sections in order after the recommendation and any question visual; the chat copy stays terse. `title` and `text` are literal, `visual` is optional and takes one fragment. Keep the complete draft in `text`, not in the picture.
- **Legend:** Today, Proposed, and Recommendation are inferred when used by the card shell. For colours used inside fragments, add `legend: { "today": true, "proposed": true, "aside": "what the fourth colour means" }` as needed.
