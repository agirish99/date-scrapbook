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

Tap **Share** in the app, then **Date book**. The scrapbook opens with the name, address, section, a short note and the link filled in. Check it, then save. A "top 5" post gives you five ideas to tick or untick.

### Set up the Date book button (iPhone)

1. **On the Mac**, paste this into Terminal. It gets the shortcut signed by Apple, then opens it.
   ```
   cd ~/Projects/date-scrapbook/shortcut
   shortcuts sign --mode anyone --input date-book-unsigned.shortcut --output ~/Desktop/"Date book.shortcut"
   open ~/Desktop/"Date book.shortcut"
   ```
2. Press **Add Shortcut**. It appears on an iPhone with the same Apple Account, or AirDrop the file from the Desktop to the phone.
3. **On the iPhone**, open TikTok or Instagram and share a post. Choose the option that opens the phone's own share menu, scroll down and tap **Date book**. To move it up, use **Edit Actions**.
4. The first time, the phone asks if the shortcut may open these websites. Choose **Always Allow**.

### Set up the AI (once per phone)

The first shared post asks for a Gemini key. Follow the link to Google AI Studio, press **Create API key**, copy it and paste it in. Don't add a payment card, and it stays free. On the free plan Google can use the captions you send to improve its products.

### When it can't fill something in

- **No name:** some posts never say what the place is called. Type it if you know it.
- **No address:** addresses come from OpenStreetMap, which doesn't have every place. It stays blank rather than guess. **Open in Maps** still searches by name.
- **No caption:** open **Fill this in from a caption** and paste the caption there.

TikTok and Instagram don't officially support reading captions like this. If they change their pages it can stop working, but the link is still saved.

### Build the shortcut by hand, if the file doesn't work

In the Shortcuts app make a shortcut called **Date book**, turn on **Show in Share Sheet**, and add these actions in order:

1. **Get URLs from Input**, using Shortcut Input
2. **Get Item from List**, First Item
3. **Get Contents of URL**, using Item from List. Open its options, add a header called `User-Agent`, and give it this value:
   ```
   Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1
   ```
4. **Set Name** to `page.txt`, with **Don't Include File Extension** on
5. **Get Text from Input**
6. **Match Text**, with this pattern:
   ```
   <meta[^>]*og:(?:url|description)[^>]*>|"poi":\{[^}]*\}|"suggestedWords":\[[^\]]*\]|"desc":"[^"\\]*(?:\\.[^"\\]*)*"
   ```
7. **Combine Text** with New Lines
8. **URL Encode** the Item from List
9. **URL Encode** the Combined Text
10. **Open URLs**: `https://agirish99.github.io/date-scrapbook/#save=` then the first encoded text, then `&page=` then the second

## Use the list

- **To try** shows everything you've saved. Filter it by section.
- Tap an idea to watch the original video, open it in Maps, or edit it.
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
- Addresses: © OpenStreetMap contributors.
- No tracking. The website contacts GitHub to load and save. When you save a shared post it also contacts Google's Gemini, to read the caption, and OpenStreetMap, to find the address.
