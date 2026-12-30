/* ------------------------------------------------------------------
   This is the only file you edit to add a page. README.md explains how.
   Everything below is SAMPLE content: stand-in words, scores and photos.
------------------------------------------------------------------- */
window.SCRAPBOOK = {
  title: "Our date book",
  titleJa: "デート帳",
  people: ["Arjun", "Anoushka"],

  /* One tab per section. Add a line here to add a tab. */
  sections: [
    { id: "activities",  tab: "Activities",  ja: "おでかけ",   color: "#4d6a4c", list: "What we did", sticker: "images/sticker-book.webp" },
    { id: "restaurants", tab: "Restaurants", ja: "レストラン", color: "#ed6f25", list: "What we ate", sticker: "images/sticker-noodles.webp" },
    { id: "cafes",       tab: "Cafes",       ja: "カフェ",     color: "#7d4935", list: "What we ate", sticker: "images/sticker-smile.webp" },
    { id: "bars",        tab: "Bars",        ja: "バー",       color: "#171445", list: "What we drank", sticker: "images/sticker-drink.webp" }
  ],

  /* Pages. "date" is year-month-day. "layout" is table, feast, night or route. */
  entries: [
    {
      sample: true,
      section: "cafes",
      layout: "table",
      date: "",
      title: "Café name",
      where: "Suburb",
      caption: "one line you'd want to remember",
      story: "The longer story goes here. What the place was like, what you talked about, and whether you would go back.",
      items: [
        { item: "What Arjun ordered", note: "how it was" },
        { item: "What Anoushka ordered", note: "how it was" },
        { item: "Something shared", note: "how it was" }
      ],
      ratings: [4, 4.5],
      photos: [
        { src: "images/sample-croissant.jpg", alt: "A hand holding a croissant on a small wooden tray", caption: "croissant to go" },
        { src: "images/sample-coffees.jpg", alt: "Eight cups of coffee, from milky to black, in a ring on a round table", caption: "eight coffees" },
        { src: "images/sample-cafe.jpg", alt: "A white coffee cup on a wooden table in a dim café", caption: "the corner table" }
      ],
      sticker: "images/sticker-smile.webp"
    },
    {
      sample: true,
      section: "restaurants",
      layout: "feast",
      date: "",
      title: "Restaurant name",
      where: "Suburb",
      caption: "one line you'd want to remember",
      story: "The longer story goes here. Who picked it, what arrived first, and the dish you would order again.",
      items: [
        { item: "What Arjun ordered", note: "how it was" },
        { item: "What Anoushka ordered", note: "how it was" },
        { item: "Dessert", note: "how it was" }
      ],
      ratings: [4.5, 5],
      photos: [
        { src: "images/sample-feast.jpg", alt: "People serving themselves from a long table covered in shared dishes", caption: "a table full of food" },
        { src: "images/sample-buns.jpg", alt: "Glazed buns on a dark ridged tray", caption: "glazed buns" }
      ],
      sticker: "images/sticker-noodles.webp"
    },
    {
      sample: true,
      section: "bars",
      layout: "night",
      date: "",
      title: "Bar name",
      where: "Suburb",
      caption: "one line you'd want to remember",
      story: "The longer story goes here. The music, the first round, and how you got home.",
      items: [
        { item: "What Arjun drank", note: "how it was" },
        { item: "What Anoushka drank", note: "how it was" }
      ],
      ratings: [3.5, 4],
      photos: [
        { src: "images/sample-toast.jpg", alt: "Friends raising wine glasses across a table at night", caption: "cheers" },
        { src: "images/sample-lights.jpg", alt: "City lights reflected in dark water at night", caption: "the walk home" }
      ],
      sticker: "images/sticker-drink.webp"
    },
    {
      sample: true,
      section: "activities",
      layout: "route",
      date: "",
      title: "Day out",
      where: "Where you went",
      caption: "one line you'd want to remember",
      story: "The longer story goes here. Where you started, where you ended up, and the bit you didn't plan.",
      items: [
        { item: "First stop", note: "how it was" },
        { item: "Second stop", note: "how it was" }
      ],
      ratings: [5, 4.5],
      photos: [
        { src: "images/sample-map.jpg", alt: "A hand pointing at a spot on a paper city map", caption: "finding the way" },
        { src: "images/sample-beach.jpg", alt: "A person on a beach at dusk holding a string of fairy lights", caption: "lights on the beach" },
        { src: "images/sample-book.jpg", alt: "An open book lying on grass with a leaf as a bookmark", caption: "a slow afternoon" }
      ],
      sticker: "images/sticker-book.webp"
    }
  ],

  /* Places you want to go. Set done: true to tick one off. */
  wishlist: [
    { section: "cafes", place: "A café to try", where: "Suburb" },
    { section: "cafes", place: "One you've ticked off", where: "Suburb", done: true },
    { section: "restaurants", place: "A restaurant to try", where: "Suburb" },
    { section: "restaurants", place: "One for a birthday", where: "Suburb" },
    { section: "bars", place: "A bar to try", where: "Suburb" },
    { section: "activities", place: "Something to do together", where: "Suburb" },
    { section: "activities", place: "A day trip", where: "Somewhere further" }
  ]
};
