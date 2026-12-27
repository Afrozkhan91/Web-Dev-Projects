# Shortlist

A browser-based job application tracker built with HTML, CSS and JavaScript with AI assistance. No account or backend is needed.

## Run

From this folder run `python -m http.server 8000` and visit http://localhost:8000/. Use **Remove examples** to start empty. Add a role, edit its stage, then search by company or filter by stage. The totals cover all records, even when the list is filtered.

All four examples are fictional. Records stay in localStorage for this browser and origin. Clearing site data removes them. Avoid storing confidential information on shared devices.

## How it works

- The form handles both adding and editing. Saving an edited example turns it into a regular record.
- The renderer uses textContent for user input and tracks the original index when filtering.
- Storage writes happen before the list is updated. Unreadable data disables editing to avoid overwriting it.

## Tests

Run `node logic.test.mjs` with Node 20 or newer. The seven checks use simulated DOM and storage objects. They cover sample removal, adding and reloading, stage updates, filtering, search, deletion and corrupted storage.

For a real browser smoke test, run these commands in a Python virtual environment.

```sh
python -m pip install playwright
python -m playwright install chromium
python smoke.py
```

The logic checks passed during development. Browser testing remains unverified because Chromium was unavailable in the build environment.

## Practice

Add a follow-up date and a filter for overdue applications. Decide how to handle older records that have no follow-up date.
