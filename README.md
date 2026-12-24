# Kept × Willow Bakery

An interactive prototype of a small-business insurance journey. Alex Morgan, who runs Willow Bakery in Bristol, gets a quote, corrects a mistake, and buys cover. It covers the whole journey: the first question, the quote, the corrected price, the payment and the active policy.

Kept is a made-up insurer, and its brand is our own. Prices, payments and the policy are simulated. No real money moves and no email is sent.

**Live prototype:** https://ibrahimweng.github.io/TheBakers/ (live once GitHub Pages is switched on, see [Publish it](#publish-it))

## Replay it

The link opens on the first question. Today's date in the demo is **7 December 2026**.

1. **Steps 01 to 05: the questions.** Answer with the Willow Bakery details below. *Demo tools → Fill this step* fills in the current page for you.
2. Enter **2** employees. That's the owner's mistake.
3. **Step 05: Check your answers.** Every section has a Change link that brings you back here.
4. **Step 06: Submit.** The quote takes a few seconds, then shows **£65 a month**.
5. **Steps 07 to 09: correct the mistake.** Press **Edit answers**, change employees to **4**, and save. The price updates to **£82**, next to the old £65, with the reason for the +£17.
6. **Step 10: Review and accept.** Tick the box to accept the latest quote.
7. **Step 11: Pay** with the test card (below).
8. **Step 12: You're covered.** Policy DEMO-WB-001, with its receipt.

| Field | Answer |
| --- | --- |
| What the business does | Retail bakery selling bread, cakes and pastries |
| Business name | Willow Bakery |
| Address | 24 Willow Lane, Bristol, BS1 4QA |
| Trading since | 2023 |
| Contact | Alex Morgan, alex@willowbakery.example |
| Cover | Public liability and business equipment, £15,000 of equipment |
| Premises | One leased shop with equipment kept on site |
| Turnover | £180,000 |
| Employees | 2, then corrected to 4 |
| Previous claims | None |
| Cover starts | 7 December 2026 |

### Test cards

Use any future expiry, like `12/28`, and any 3-digit code.

| Card | Result |
| --- | --- |
| `4242 4242 4242 4242` | Pays |
| `4000 0000 0000 0002` | Declined, to see a failed payment |

The checkout says it is a demo and refuses any other card number, so nobody types in a real one.

### Trigger the failures

Open **Demo tools** in the bottom corner. It sits apart from the product and is there for whoever is reviewing it.

| State | How to see it |
| --- | --- |
| Invalid employee count | Leave it blank, or enter `-1` or `2.5`, then Continue. Works in the edit panel too. |
| Leave and resume | Close the tab partway and open the link again. You come back to your next unfinished step. |
| Quote generation fails | Tick *Make the next quote fail*, then submit. Try again makes one quote, not two. |
| Cancelled edit | Open Edit answers, change employees, then Cancel. The quote stays at 2 employees and £65. |
| Recalculation fails | Tick *Make the next price update fail*, then save 4 employees. £65 is marked out of date and checkout is blocked until Try again works. |
| Acceptance no longer counts | Accept the quote, then edit any answer. You're asked to accept again. |
| Payment fails | Pay with `4000 0000 0000 0002`. Your card details and the accepted £82 stay. Switch to 4242 and pay once. |

The prototype makes soft click sounds. When the policy is bought, the receipt prints, tears and lands with quiet sounds and a short chime. Untick *Sounds* in Demo tools to turn them off. Anyone who has reduced motion turned on in their device settings gets the same journey without the animation.

### Reset

Any one of these:

- *Demo tools → Reset the demo*
- *Start over* in the welcome-back note
- *Start the demo again* on the last page
- Open the link with `?reset` on the end

## What I built

| Brief | In the prototype |
| --- | --- |
| 01 First question | Opens straight on "What does your business do?", with no sign-in and no landing page. |
| 02 Business and contact | Name, address, trading year and contact. The activity from step 01 is kept. |
| 03 Choose cover | Both covers explained plainly, with an example. £1,000,000 limit, £15,000 of equipment, £250 excess, and stock spoilage marked *Not covered*. |
| 04 Questionnaire | Premises, turnover and employees, then claims and start date. Progress on every page, and answers stay when you go back. |
| 05 Check answers | A summary of every section, each with its own Change link. |
| 06 Generate quote | Progress steps, then £65. Answers and quote are saved before the quote appears. |
| 07 Review quote | Price, limits, excess and the exclusion, in plain words. |
| 08 Edit in context | An edit panel over the quote with every saved answer. Employees opens first. Cancel changes nothing. |
| 09 Recalculate | Progress, then £82 with "was £65" and a +£17 tag beside it, one sentence on why it went up, and a before-and-after of employees and cover. Each number shows once. |
| 10 Review and accept | Cover, dates (7 December 2026 to 6 December 2027), 12 × £82 = £984, first payment today, no fees. One short acceptance statement names the quote, the 4 employees and the price; the dates sit right beside it. |
| 11 Checkout | Clearly labelled test checkout, processing state, success. Double clicks and reloads can't pay twice. |
| 12 Confirmation | A receipt prints out of a till slot, tears off and lands in the middle of the page, stamped PAID. The active demo policy DEMO-WB-001 (dates, 4 employees, £82 a month) slides out to its left and the cover to its right. |

It works on laptop and phone. Every field has a label and inline errors. Statuses use words and icons, not just colour. Focus is visible, and each new page moves focus to its heading. The browser's Back button walks through the steps. Motion respects *reduce motion*.

## Reflection

**What I noticed.** The brief is really about one moment: the owner made a small mistake, and the price changed. Nearly every state in the brief protects that moment. Nothing should be lost, the price should never be shown wrong, and money should never be taken twice. So I designed around trust first and speed second.

**How I thought about it.**

- **The quote is the home base.** Once there's a price, the customer never walks back through the questions. Answers are corrected in a panel over the quote, so the price and the change stay in view together. That's why step 08 is an overlay and not a page.
- **Show the change, don't just apply it.** After repricing, the new price sits next to the old one and one sentence gives the reason. A small before-and-after table says the cover didn't change. A price that goes up without a reason feels like a trick.
- **An old price is never quietly reused.** While repricing, or if it fails, £65 is struck through, the page says the quote needs updating, and checkout is blocked. The corrected answer stays saved, so Try again is one click.
- **Acceptance belongs to one quote version.** Ticking the box accepts quote KQ-4102 at £82. Any edit after that clears it and says why. That's how "further edits invalidate earlier acceptance" turns into something you can see.
- **Fail without loss.** Every failure keeps what was entered, names what happened, says what *didn't* happen ("No money was taken", "Trying again won't create a second quote"), and offers one next step.
- **Say each thing once per page.** Each fact has one home on a page: the price in the price card, the dates in the dates card, the limit as the heading of its cover. The quote's main button sits in the price card, so the next step is visible without scrolling.
- **One accent, used sparingly.** White, near-black and a single solar green. Green only marks what's current or done, always behind black text. The price card is the one dark block, so your eye lands on it first.
- **Flair that reflects the answers.** A line drawing of the bakery fills in as you answer: the shop draws itself when you pick the activity, the name goes on the sign, an oven appears with equipment cover, and there's one little baker per employee. When the count is corrected from 2 to 4, two more bakers step out beside the new price, which shows the reason for the change without more words. The quote "bakes" in an oven while it's made, and the price rolls from £65 to £82. On the covered page the receipt is the moment of relief: it prints out of a till, tears off, lands and gets stamped PAID, with the same bakery printed at its top in ink. The receipt is real text, so it reads aloud in order and prints cleanly. The rest is decorative: every fact the drawing shows is also written on the page, the questions stay plain, and none of it moves for people who prefer reduced motion.

**Trade-offs.**

- Answers are saved in this browser (localStorage) so the demo works without accounts. A real product would save them on a server against a resume link sent by email. That would also let the owner pick up on another device.
- Only 2 and 4 employees have prices, as the brief says. Other valid numbers get a clear "this demo has prices for 2 or 4 employees only" instead of a made-up rate. The same goes for claims and other equipment amounts.
- The edit panel lets you change every answer, but only the employee count reprices. Changes that would need a new rating are explained and blocked, not guessed at.
- Card details stay in memory and are never saved. A reload during checkout clears them, which is safer but means typing them again.
- The questions are split into five short pages instead of one long form. That's more clicks, but each page has one clear job and errors are easier to find.

**What I'd improve next.**

- Test it with two or three real small-business owners, especially the edit panel and the wording of the price change.
- Add a "save and email me a link" option for leave and resume across devices.
- Address lookup by postcode, and a fuller premises and stock section.
- Downloadable policy documents (PDF) and a real cancellation and cooling-off flow.
- Automated end-to-end tests in CI covering every state in the table above.

## Run it

Needs Node 20.19 or newer.

```bash
npm install
npm run dev
```

Build: `npm run build` (type-checks, then writes `dist/`).

## Publish it

The repo includes a GitHub Pages workflow (`.github/workflows/pages.yml`). After pushing, open **Settings → Pages** and set **Source** to **GitHub Actions**. Each push to `main` then publishes the prototype at `https://<your-github-name>.github.io/<this-repo>/`.

## How it's built

Vite, React 19, TypeScript, Motion for easing, Lucide icons, Geist fonts.

- `src/lib/store.ts`: every answer and outcome in one saved store, plus the simulated rating, recalculation and payment, with duplicate guards.
- `src/lib/data.ts`: fixed demo facts (date, the two rates, cover), validation and formatting.
- `src/lib/router.ts`: one address per screen, and guards so nobody can jump past an unfinished step or into checkout with an out-of-date price.
- `src/screens/`: `Questions.tsx` (01 to 05), `Quote.tsx` (06 to 09 and the edit panel), `Buy.tsx` (10 to 12).
- `src/components/Bakery.tsx`: the bakery drawing, built from the saved answers.
- `src/components/Flair.tsx`: the oven and the rolling price.
- `src/components/Receipt.tsx`: the receipt on the covered page: printing, tearing, landing, the stamp and the pointer tilt.
- `src/lib/sound.ts`: the soft clicks, the receipt's print, tear and stamp, and the chime, made in the browser with no audio files.
