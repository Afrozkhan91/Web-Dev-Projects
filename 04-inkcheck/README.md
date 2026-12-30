# Inkcheck

A local React studio for checking text contrast before using a color pair in a website. The poster, place names and four palettes are fictional examples.

## Run locally

Use Node.js 22 or 24 with npm. From the repository root run

```sh
cd 04-inkcheck
npm ci
npm start
```

Visit [localhost](http://127.0.0.1:8000/) and use Ctrl+C to stop. The initial installation downloads dependencies. The app performs calculations in the browser without accounts, tracking or API keys. Run `npm run build` to generate a standalone dist folder.

## Try the workflow

1. Pick **Sunset** and look at the regular text AA result. The preview intentionally shows your selected pair even when it fails.
2. Use the suggested color to improve the text while keeping the background. Swap the colors to see why the ratio stays the same.
3. Enter opaque sRGB values such as #FFF or 263D30, or use the native color pickers. Invalid entries pause the preview and CSS output.
4. Focus the CSS field to select the declarations, then copy them with Ctrl+C or Cmd+C.

## How it works

React state holds the two raw strings. The preview, validation, ratio, grades and CSS are derived from them. The math in src/color.mjs follows the [WCAG 2.2 contrast definitions](https://www.w3.org/TR/WCAG22/#contrast-minimum). Each channel is linearized before computing relative luminance. Decisions use the full ratio. The displayed number is truncated to avoid rounding a near miss into a pass.

When regular text falls below 4.5 to 1, the app checks consecutive blends toward black and white and picks the first passing step. This is a practical suggestion, not a perceptual color-distance optimizer. The checks cover solid color pairs only. They do not certify a whole page or assess transparency, imagery or actual font sizes.

## Tests

Run `npm test` for eight Node tests covering normalization, invalid input, reference values, boundaries and suggestions across 256 gray backgrounds.

For the optional browser test, keep the local server running. In a second terminal in this folder run

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/browser.cjs
```

The browser test checks five widths from 320 to 1280 pixels, horizontal overflow, palette changes, suggestions, swapping, invalid input, recovery and CSS output. Set CHROME_BIN to an existing Chromium executable to skip the browser download. For a keyboard check, use Tab to move between controls and Space to activate a palette.

## Exercise

Add an AAA target of 7 to 1. Show an explanation if neither black nor white can meet that target against the selected background.

## AI assistance

ChatGPT wrote the project, tests and documentation, ran the automated checks and inspected a desktop screenshot. No external deployment was performed.
