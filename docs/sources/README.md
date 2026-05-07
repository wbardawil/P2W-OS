# Source materials

This folder holds reference material the AI coach can pull from at runtime.

## Two locations

- **`docs/sources/public/`** — checked into the repo. Your own original notes,
  worksheet templates, anonymized case write-ups, and anything you have the
  right to redistribute.
- **`docs/sources/private/`** — **gitignored.** Drop copyrighted materials here
  (books, training decks, paid courses, client documents). They stay on your
  machine and on whatever server runs the app, but never get pushed to GitHub.

## Supported formats (current MVP)

The coach loader reads `.md` and `.txt` files. PDFs and PowerPoints need to
be converted first — easiest path:

```bash
# PDFs → markdown (install pdftotext or use Pandoc)
pdftotext "Some Book.pdf" "Some Book.txt"

# PPT/PPTX → markdown (use Pandoc or a script)
pandoc "deck.pptx" -o "deck.md"
```

Then place the resulting `.md` / `.txt` in `docs/sources/private/`.

## What goes where

- The summary `docs/framework.md` (already in the repo) is the **public**
  framework reference and is included in the system prompt for every coach turn.
- Anything you add to `docs/sources/private/` gets injected as additional
  reference material **only on your local / your-server runs**, never shared.
