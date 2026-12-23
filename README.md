# ReciFlow

ReciFlow is a recipe finder built with HTML, CSS, and vanilla JavaScript. Search for a dish by name, find recipes for a single ingredient, or let ReciFlow pick a meal. Recipe data and images come from [TheMealDB](https://www.themealdb.com/api.php).

[Live demo](https://reci-flow.vercel.app/) · [Example recipe](https://reci-flow.vercel.app/recipe.html?id=52771)

## Features

- **Search by name or ingredient.** Enter a dish or ingredient, or select a quick pantry filter. By Ingredient suggests matching names from the TheMealDB catalogue as you type.
- **Pick a meal.** Get a random recipe suggestion from TheMealDB.
- **Open a recipe page.** Each recipe has a shareable URL and displays the photo, tags, ingredients, measurements, and instructions supplied by TheMealDB. **Back to Recipes** returns to the previous results when opened from the search page.
- **Play a cooking video.** Recipes with a supported YouTube link show a video preview. The player loads after you select Play.
- **Save recipes.** Bookmark a recipe from its card or detail page and revisit it under **Saved Recipes**. Saved entries stay in this browser's local storage.

## Run locally

Clone the repository and serve its root with a static HTTP server. The example uses Python 3.

```sh
git clone https://github.com/GiaQuan-306/ReciFlow.git
cd ReciFlow
python -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/). For a direct recipe link, open [Arrabiata on the local server](http://127.0.0.1:8000/recipe.html?id=52771). The browser needs internet access to load live recipe data and images. The YouTube player connects to YouTube when selected.

## TheMealDB integration

| Action | V1 endpoint |
| --- | --- |
| Search by meal name | `search.php?s=<name>` |
| Filter by a single ingredient | `filter.php?i=<ingredient>` |
| Load the ingredient catalogue | `list.php?i=list` |
| Pick a random meal | `random.php` |
| Look up a recipe by ID | `lookup.php?i=<id>` |

Ingredient searches display the fields available in each summary. A recipe can show up to four labels, with category and cuisine listed before any additional tags from TheMealDB. When detailed data is already available, the app reuses it. Otherwise, opening the recipe requests its full details. The most recently selected recipe can be carried between pages for up to 10 minutes using `sessionStorage`.

## Project layout

| Path | Responsibility |
| --- | --- |
| [`index.html`](index.html), [`js/ui.js`](js/ui.js) | Search controls, results, and search state |
| [`recipe.html`](recipe.html), [`js/recipe.js`](js/recipe.js) | Recipe route, loading, and retry states |
| [`js/views.js`](js/views.js), [`js/recipe-view.js`](js/recipe-view.js) | Recipe cards, labels, and detail rendering |
| [`js/api.js`](js/api.js) | TheMealDB requests, data normalization, and recipe caching |
| [`js/ingredient-suggestions.js`](js/ingredient-suggestions.js) | Debounced ingredient suggestions and keyboard navigation |
| [`saved.html`](saved.html), [`js/saved-page.js`](js/saved-page.js), [`js/saved-recipes.js`](js/saved-recipes.js) | Saved recipe library and browser storage |
| [`styles/`](styles/), [`images/`](images/) | Page styles, self-hosted font, and interface icons |

## License

ReciFlow is licensed under the [MIT License](LICENSE). Merriweather Sans is distributed under the [SIL Open Font License](styles/fonts/OFL-Merriweather-Sans.txt).
