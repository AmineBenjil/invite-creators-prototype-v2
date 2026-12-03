# Invite Creators — prototype (v2 copy)

Clickable HTML/CSS/JS prototype of Benable's **Invite Creators** modal, built from the Figma designs.

A copy of [invite-creators-prototype](https://github.com/AmineBenjil/invite-creators-prototype) for new explorations. Live: https://invite-creators-prototype-v2.vercel.app

- **Fill outlook** (card under the intro, Figma 16267:70232): pushes brands to keep every creator without ever showing a minimum, threshold or acceptance rate. An icon tile, a title with an info tooltip, one line of copy, then a gradient bar and the count it measures ("All 75 creators kept" / "70 of 75 creators kept"). Everyone kept is the only fully positive state (green); removing even one creator turns it amber ("Your campaign will fill slower"), then red ("Some spots may stay empty"). If we found too few creators (pool 50) it says "Best start with this group" instead of blaming the brand. **Restore N removed creators** puts everyone back. Once the card scrolls out of view, the same status shows in the footer beside Approve. The logic is `outlookState()` in `app.js`; earlier explorations are in `legacy/fill-cue-options/`.
- **Kept slider** (top bar): drag, or use − / +, to set how many creators are kept without clicking Not a fit on each one.
- **Pool toggle** (top bar): 75 (normal) or 50 (sourcing shortfall). Same as `?pool=50`.
- **Approve creators popup** (Figma 15308:18705): we've picked 75 creators, split into **Previously approved creators** (18) and **New creators** (57). Each group is a collapsed bar (avatar stack, names, chevron).
- **Previously approved dropdown** (Figma 15314:50788): opens into 18 cards with a "Previously approved" tag and what happened last time.
- **New creators dropdown** (Figma 15313:23476): opens into 57 creator cards. In both lists, **Not a Fit** collapses a card in place into a one-line row with **Undo**; **Prioritize** turns purple. The Approve button counts everyone not marked Not a Fit.
- **Not a fit option:** a pill in the top bar picks **Popup** (the default) or **Inline** (Figma 15347:68305). Inline skips the popup: the card collapses right away into a row with a "Not a Fit" chip, and "Tell us why?" opens the feedback popup just to collect the reason. Remembered per browser.
- **Not a fit feedback** (Figma 15343:68271): Not a fit opens a blurred "Help us improve your matches" popup with the creator and an optional "Tell us why..." field. However it closes (Send, Cancel, ✕, Esc or the backdrop) the creator is marked Not a fit; Send also keeps the reason. Undo on the row brings them back.
- **Invite summary** (Figma 15341:25253): **Approve N creators** opens a read-only "Ready to send N invites?" pop-up: Prioritized (invited first), everyone else, and Not a fit, each with faces. **Go back** (or Esc / backdrop) keeps every selection; **Send** closes it and turns the Invite Creators popup itself into the success screen (green check, confetti, "N creators approved", Done). After that the dashboard shows a "N creators approved" card with **View list**, which reopens the list (footer: "N invites sent"). Add `?sendfail=1` to try the failed-send state.
- Everything runs on a fake in-memory backend (`mock-api.js`) and resets on reload.

## Run it

No build step. Serve the folder with any static server, for example:

```bash
python3 -m http.server 5180
```

Then open http://localhost:5180 (add `?notfit=26` to start with 26 new creators marked Not a Fit, which puts the outlook at "Some spots may stay empty").
