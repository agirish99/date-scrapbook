# Our date book

A scrapbook of places we've been, and a list of places we want to go.

**https://agirish99.github.io/date-scrapbook/**

## Unlock editing (once per phone or computer)

Anyone can read the scrapbook. Changing it takes a key from GitHub.

1. On the website, press **Save an idea** or **Add a page** and fill it in. When you save, it asks for a key.
2. Follow the link to GitHub, signed in as agirish99.
3. **Important:** under **Repository access**, change **All repositories** to **Only select repositories**, then pick **date-scrapbook**. Otherwise the key can change everything you have on GitHub.
4. Check **Contents** says **Read and write**, then press **Generate token**.
5. Copy the key, go back to the website and paste it. Let your phone or browser save it as a password.

- Make a separate key for each person, with a different name, so you can cancel one without the other. Anoushka's key also has to be made while signed in as agirish99.
- A key works for a year. After that the website asks for a new one.
- Safari can forget the key if you don't open the website for about a week. If it was saved as a password, it fills in again.
- If a phone is lost, delete its key at https://github.com/settings/personal-access-tokens

Set up that way, a key can change files in this one repository and nothing else. Treat it like a password.

## Save something from TikTok or Instagram

**The quick way on any phone:** copy the link in the app, open the scrapbook, press **Save an idea**, paste, name it, pick a section.

**Straight from the share button on iPhone** (set up once in the Shortcuts app):

1. Make a new shortcut called **Date book**. In its details, turn on **Show in Share Sheet**, and let it receive **URLs** and **Text**.
2. Add the action **URL Encode**, using **Shortcut Input**.
3. Add the action **URL**. Type `https://agirish99.github.io/date-scrapbook/#save=` and put the **URL Encoded Text** variable right after the `=`.
4. Add the action **Open URLs**.

Then in TikTok or Instagram: share, choose the option that opens the phone's own share menu, and tap **Date book**.

**Straight from the share button on Android:** open the scrapbook in Chrome, choose **Install app** or **Add to Home screen**, then pick **Date book** when you share.

## Use the list

- **To try** shows everything you've saved. Filter it by section.
- **Draw one** picks for you.
- **We went! Make a page** turns an idea into a scrapbook page and ticks it off.
- The opening page shows a different untried idea each time you open the book.

## Change things

- **A page:** press **Edit this page** on it.
- **Names, title, or clearing the samples:** press **Edit names and title** on the first page.

A saved change shows straight away for you. Others see it within a few minutes. Every save is kept in the repository's history, so mistakes can be undone.

## Edit the files by hand

The website saves to GitHub, not to your computer, so **always run `git pull` first**:

```
cd ~/Projects/date-scrapbook
git pull
```

Then edit, and run `git add .`, `git commit -m "What changed"` and `git push`.

Everything written in the book is in `entries.js`. To add a tab, copy a line in `sections` and give it a new `id`. `add-photos.html` shrinks photos and removes their location. The website does this for you when you add photos there.

## Privacy

The website and this repository are public. Anyone with the link can see your pages, ideas and photos. Search engines are asked not to list it, but that is a request, not a lock. Deleted pages and photos disappear from the website but stay in the repository's history.

Keep home addresses, bookings and anything private out of it.

## Credits

- Fonts: Dela Gothic One, Yusei Magic and Zen Kaku Gothic New, under the SIL Open Font License. Licences are in `fonts`.
- Sample photos: Start Bootstrap and Tabler (MIT-licensed projects). Food stickers are cut out of photos from those two and from Public Domain Recipes.
- The table, cup, bowl, camera, tape and pen were made for this site.
- No tracking. The website contacts GitHub to load and save, and TikTok only when you paste a TikTok link, to fetch its caption.
