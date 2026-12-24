# Help Me Pack

A packing app for families. Say where you're going and when. It checks the weather for each stop, makes a list for everyone, and learns from each trip what each person really packs and wears.

Everything stays on the phone. There are no accounts and no server.

- `npm install`, then `npm run dev` to work on it
- `npm test` runs the checks, including two whole family trips
- `npm run build` makes the site in `dist/`

The learning is in `src/model/learn.ts`, the packing rules in `src/model/list.ts`, and the bag math in `src/fit/`.

Weather data by [Open-Meteo](https://open-meteo.com/) (CC BY 4.0), free for non-commercial use. Place names from GeoNames. The family in the tests is made up.
