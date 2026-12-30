# Our date book

A scrapbook website for the places we've been. Open `index.html` to read it. There is nothing to install.

## Add a new page

1. **Get the photos ready.** Open `add-photos.html` in your browser and drop your photos in. It makes smaller copies with the location removed. Save them into the `images` folder. (iPhone HEIC photos need Safari.)
2. **Open `entries.js`** in any text editor. It is the only file you need to change.
3. **Copy a whole entry**, from its `{` to its `},`, and paste it below the last one in `entries`.
4. **Change the words** and delete the line `sample: true,`.
5. **Save, then refresh** the page.

Here is a finished entry. The details are made up, to show the format:

```js
{
  section: "cafes",
  layout: "table",
  date: "2026-01-31",
  title: "Name of the place",
  where: "Suburb",
  caption: "one short handwritten line",
  story: "A few sentences about the day. About 60 words fits best. Longer stories scroll.",
  items: [
    { item: "Matcha latte", note: "would order again" },
    { item: "Egg sando", note: "gone in a minute" }
  ],
  ratings: [4, 4.5],
  photos: [
    { src: "images/first.jpg", alt: "What the photo shows", caption: "a few words" },
    { src: "images/second.jpg", alt: "What the photo shows", caption: "a few words" }
  ],
  sticker: "images/sticker-croissant.webp"
},
```

| Line | What to put |
|---|---|
| `section` | `activities`, `restaurants`, `cafes` or `bars`. This picks the tab. |
| `layout` | How the page looks. See below. |
| `date` | Year-month-day, like `2026-01-31`. |
| `items` | What you ate, drank or did. Three fits best. |
| `ratings` | Out of 5, in the same order as `people` at the top. Halves are fine. |
| `alt` | One plain sentence saying what the photo shows, for anyone who can't see it. |
| `sticker` | Optional. `sticker-croissant`, `sticker-noodles`, `sticker-smile`, `sticker-drink`, `sticker-book`, `sticker-roll` or `sticker-eggs`. |

### Layouts

| Name | Photos | Looks like |
|---|---|---|
| `table` | 3 | A big torn photo, a round one and a taped print |
| `feast` | 2 | One wide photo across the top, details on the right |
| `night` | 2 | Dark pages with prints |
| `route` | 3 | A dotted trail, a torn photo and a stamp |

## Other things you can change in `entries.js`

- **Names and title:** `people` and `title`, at the top.
- **Places to go:** add a line to `wishlist`. Write `done: true` to tick one off.
- **Tabs:** add a line to `sections` to add a tab.

## If the page goes blank

Something small is usually missing in `entries.js`: a comma between entries, or a quote mark. Undo your last change and try again. If your words contain a double quote, write it as `\"`.

## Privacy

This website is public. Anyone with the link can see it, and anyone can read the files in the repository. Search engines are asked not to list it, but that is a request, not a lock. Keep home addresses and anything private out of it.

Put original photos in the `photos` folder. It is listed in `.gitignore`, so git leaves it out. That only works with git: if you upload through the GitHub website, do not upload that folder yourself.

## Credits

Everything is stored in this folder. The site has no tracking and loads nothing from other websites.

- Fonts: Dela Gothic One, Yusei Magic and Zen Kaku Gothic New, under the SIL Open Font License. Licences are in `fonts`.
- Sample photos: Start Bootstrap and Tabler (MIT-licensed projects). Food stickers are cut out of photos from those two and from Public Domain Recipes.
- The table, cup, bowl, camera, tape and pen were made for this site.
