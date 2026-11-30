# Club Darts at UGA website

A six-page website for Club Darts at UGA with a playable dart game. It's plain HTML, CSS, and JavaScript, so it runs anywhere and hosts free on GitHub Pages.

## What's in this folder

| File | What it is |
|---|---|
| `index.html`, `about.html`, `events.html`, `join.html`, `play.html`, `contact.html` | The six pages |
| `club-info.js` | **All the club details. This is the file you edit.** |
| `css/style.css` | Colors, fonts, and layout |
| `js/site.js` | Fills each page with the details from `club-info.js` |
| `js/game.js` | The dart game |
| `assets/` | The club logo, icons, dartboard art, and fonts |

## See it on your computer

Unzip the folder and double-click `index.html`. Everything works offline except the Google Calendar and the interest form, which need internet.

## Update the club info

Open `club-info.js` in any text editor, or on GitHub with the pencil icon.

- Anything inside **[square brackets]** is a placeholder and shows up highlighted in yellow on the site. Type the real info and delete the brackets.
- Keep the quotes and commas where they are.
- Set a value to `""` (empty) to hide it. For example, an empty `where` hides the "Where" line, and an empty `announcement` hides the red banner.

### Checklist

- [x] Announcement banner (update it as things change, or set it to `""` to hide it)
- [x] Club night time ("Check GroupMe") and what to bring
- [ ] Club night location (blank for now, so it's hidden)
- [x] Club email, Instagram, GroupMe, and UGA Involvement Network links
- [x] Dues (free, so the payment rows are hidden)
- [x] Year the club started and officer bios. Check that each officer is OK being listed.
- [x] Featured events and FAQ answers
- [x] Google Calendar
- [x] Google Form

### Draft wording to confirm with Abhi

These lines were written for the site, not taken from the club:

- Home: "Club Darts at UGA is a student club for anyone who wants to throw darts, meet people, and get better at the game."
- Home, What we do: "Grab a board, play a few games, and meet other students who like darts." and "Never played? Members can show you how to throw and keep score."
- Join, step 2: "Club nights and last-minute changes get posted there."

## Publish it free on GitHub Pages

1. Sign in to GitHub.
2. Create a new **public** repository, for example `club-darts-at-uga`.
3. Click **Add file → Upload files** and drag in everything from this folder, including the `css`, `js`, and `assets` folders. Click **Commit changes**.
4. Go to **Settings → Pages**. Under **Build and deployment**, set **Source** to **Deploy from a branch**, pick the `main` branch and the `/ (root)` folder, then **Save**.
5. After a minute or two the site is live at `https://YOUR-USERNAME.github.io/club-darts-at-uga/`.

To change something later, open the file on GitHub, click the pencil icon, edit, and **Commit changes**. The live site updates within a couple of minutes.

## Google Calendar (Events page)

The calendar is connected. Officers add events in Google Calendar on the club account, and the website shows them with no code changes.

The calendar must stay public, or visitors see an error: in the calendar's **Settings**, under **Access permissions for events**, keep **Make available to public** checked with **See all event details**. Everything on that calendar is public, so only put club events there.

To switch to a different calendar later, copy its **Public URL to this calendar** from **Integrate calendar** and paste it into `googleCalendarEmbedUrl` in `club-info.js`.

## Interest form (Join page)

The Google Form is connected. Responses go to the form's **Responses** tab. Link it to a Google Sheet and share that sheet only with officers, so sign-up info stays in Google and never sits on the website.

To switch forms later: in Google Forms click **Send**, choose the **< >** (embed) tab, copy the web address inside `src="..."` (it ends with `embedded=true`), and paste it into `googleFormEmbedUrl`.

## Colors, logo, and UGA rules

- **Colors** are UGA's official palette (brand.uga.edu/color): Bulldog Red `#BA0C2F`, Arch Black `#000000`, Chapel Bell White `#FFFFFF`, with Stegeman `#9EA2A2` for steel and Creamery `#D6D2C4` for the light wedges on the dartboard.
- UGA's guide says never to put red text on black or black text on red, with white between them when they meet. The site follows that, so keep it in mind when adding anything.
- **Logo:** `assets/club-darts-at-uga-logo.png` is the club's logo with a transparent background. It has black lettering, so use it on white or light backgrounds only (that's why the header and footer are white).
- **Icons:** `assets/favicon.png` (browser tab) and `assets/apple-touch-icon.png` (phone home screen) use the logo's dart.
- Don't add UGA's own logos (the Arch, the Oval G, or other athletic marks), and keep the footer line "Not an official University of Georgia website."
- **Fonts:** Big Shoulders Display, Figtree, and Caveat Brush. All are free under the SIL Open Font License (license files are in `assets/fonts`).

## The dart game

- **Nine-dart challenge:** score as many points as you can with nine darts (a perfect game is 540).
- **301:** count down to exactly zero and finish on a double or the bullseye. Going past zero, leaving 1, or reaching zero without a double is a bust, and the score goes back to where the turn started.
- **Casual or Pro speed.** Pro moves the aim lines faster and adds a little hand wobble.
- Scoring follows a regulation steel-tip board. Best scores are saved in each visitor's own browser.
