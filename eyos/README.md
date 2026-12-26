# EYOS Perfumes

    npm install
    npm start        # http://localhost:4200
    npm run build    # dist/eyos/browser, host with a fallback to index.html

**Edit products** in `src/app/data/perfumes.ts`: names, notes, prices, sizes, stories, colours, shop numbers.
Names, notes, prices, sizes and stories are placeholders, and so are the notes in `src/app/pages/home/make-your-own/mix-lab.ts`.
Shop names and phone numbers come from the EYOS Instagram.

| Images in `public/img` | From |
|---|---|
| `bottle/` | the front views from `../originals/bottles`, split into glass and cap so they open. The pump is from `../originals/box-and-cap/open-bottle.webp` |
| `view/` | the other angles and the box, from `../originals/bottles` and `../originals/box-and-cap` |
| `make/` | `make.mp4` cut into 111 frames (`000`–`110`), played by scrolling. `mask-0`–`mask-4` and `bottle` mark the perfume, so it takes the colour the visitor picks. The film is `../originals/video/make.mp4` |
| `note/` | the 28 ingredients from `../originals/ingredients` |

**New images with Gemini**: `node tools/gemini-images.mjs` lists what it can make. It needs `GEMINI_API_KEY`, and Google charges per image.
In Claude Code, ask for the `gemini-image-maker` agent.

## Folders

    perfume/
      eyos/                      the website
        public/img/              pictures the site shows
        tools/                   Gemini image script
        src/app/
          core/                  services: scroll, spray, liquid, colours, bag
          data/                  perfumes.ts, all products and shops
          layout/                footer, EYOS logo
          pages/
            home/                banner slider and the home page
              make-your-own/     the drawn film and the ingredient sliders
            catalogue/           all perfumes: filter, search, sort
            product/             one perfume
            checkout/
          shared/
            components/          bottle, bowl, moving row of bottles, perfume card
            liquid/              liquid edges and text effect
      originals/                 source pictures and video, not part of the site or the repository
        bottles/<perfume>/       front, three-quarter, side, rear
        box-and-cap/
        ingredients/             named by what each picture shows
        video/

Checkout does not send orders or take payment. It writes the order out and offers a call to the shop.
