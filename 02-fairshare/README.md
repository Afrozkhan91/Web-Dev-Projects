# Fairshare

[Live demo](https://fairshare-afrozkhan91.vercel.app/)

A local INR bill splitter built with AI assistance. A responsive HTML form and a JSON endpoint share one Node.js calculation function. No external services, accounts or packages are required.

## Run locally

Install Node.js 20 or later. From the repository root run

```sh
cd 02-fairshare
node server.mjs
```

Open http://127.0.0.1:3000/ and stop the local server with Ctrl+C. The page needs this server to calculate results. It starts with a fictional ₹1,240 bill, a 10% tip and three people. The app saves no bill history.

## How the split works

The server parses rupees into integer paise, rounds the tip once (half up), and divides the total evenly. Any remainder is shared one paisa at a time. For ₹100 and three people with zero tip, one person pays ₹33.34 and two pay ₹33.33 each.

The form supports keyboard navigation, visible focus, labelled fields and a single-column layout on small screens. Browser constraints and server validation check the input. Use standard decimal notation, up to two decimal places for the bill and whole numbers for tip and group size.

## API

Send a POST request to /api/split with application/json and string fields.

```json
{"bill":"100.00","tip":"0","people":"3"}
```

The response uses integer paise for every amount.

```json
{"base":10000,"extra":0,"total":10000,"shares":[3334,3333,3333]}
```

The maximum bill is ₹99,99,999.99. Tip ranges from 0 to 100 and group size from 1 to 100. Invalid JSON returns 400 and invalid field values return 422.

## Test

Run `node --test server.test.mjs` in this folder. Tests cover rounding, 400 bill and group combinations, server-rendered HTML, form submissions, escaping, validation and API responses. HTTP tests start their own temporary local server.

For a manual browser check, try the ₹100 example, change the group size to zero, then use Reset example. Check keyboard focus and narrow-screen layout at 360px. Automated tests do not cover visual rendering.

## Try it

Add a 5% tip preset and test a ₹99.90 bill. Check that the tip rounds to ₹5.00.
