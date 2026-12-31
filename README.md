# Hisab · हिसाब

Split shared costs between roommates and see exactly **who pays whom**, in Nepali rupees.

**Live demo:** https://anupa6.github.io/hisab/

![Hisab screenshot](docs/screenshot.png)

## The problem

Flatmates and hostel friends share rent, food, internet and the odd momo night. Someone always pays, and at the end of the month nobody is sure who owes what. Hisab keeps the list and works out the payments.

## Features

- Add people, then add expenses: what for, how much, who paid, and who shares it.
- Share an expense between everyone or only some people.
- Live balances (who gets money back, who owes) and a short **settle up** list.
- Nepali rupee formatting with Nepali digit grouping: `Rs 12,34,567.00`.
- Copy a plain-text summary to paste into the group chat.
- Saved in the browser (`localStorage`). No account, no server.

## How the numbers work

- **Whole paisa, no floats.** Amounts are stored as integers in paisa, so `0.1 + 0.2` style errors cannot happen.
- **Fair splitting.** When an amount does not divide evenly, the leftover paisa are handed out one at a time, and the starting person rotates from expense to expense so nobody always pays the extra paisa. The shares always add up to the exact amount.
- **Settling up.** Each person has a balance (paid minus their share). Repeatedly, the person who owes the most pays the person who is owed the most. This settles everyone in at most `people - 1` payments. Finding the true minimum is a harder problem, so this is the standard greedy approach.

The logic is in `src/split.js` and `src/money.js`, with no React in it, and it is covered by tests, including 200 randomised groups that check every balance ends at zero.

## Run it

```bash
npm install
npm run dev      # start the app
npm test         # run the tests
npm run build    # production build in dist/
```

## Tech

React 18, Vite, plain CSS, and Node's built-in test runner. The live demo is the output of `npm run build`, served by GitHub Pages from the `gh-pages` branch.

## Ideas for later

- Unequal splits (by percentage or exact amount).
- Share a group through a link.
- Export to CSV.

## Licence

MIT
