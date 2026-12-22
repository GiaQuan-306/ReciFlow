const BASE_URL = 'https://www.themealdb.com/api/json/v1/1';
const recipeCache = new Map();
const NAVIGATION_CACHE_KEY = 'reciflow:recipe-navigation';
const NAVIGATION_CACHE_TTL = 10 * 60 * 1000;

async function requestMeals(endpoint, params, signal) {
    const url = new URL(BASE_URL + '/' + endpoint + '.php');
    url.search = new URLSearchParams(params).toString();

    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error('TheMealDB returned HTTP ' + response.status);

    const payload = await response.json();
    signal?.throwIfAborted();
    if (payload?.meals === null) return [];
    if (!Array.isArray(payload?.meals) || !payload.meals.every(isMeal)) {
        throw new Error('TheMealDB returned an invalid meal list');
    }
    return payload.meals;
}

function isMeal(meal) {
    return typeof meal?.idMeal === 'string' && meal.idMeal.trim() !== '' &&
        typeof meal.strMeal === 'string' && meal.strMeal.trim() !== '';
}

function trimmedText(value) {
    return typeof value === 'string' ? value.trim() : '';
}

function summarizeMeal(meal) {
    return {
        id: meal.idMeal.trim(),
        name: meal.strMeal.trim(),
        imageUrl: trimmedText(meal.strMealThumb),
        category: trimmedText(meal.strCategory),
        area: trimmedText(meal.strArea),
    };
}

function rememberRecipe(meal) {
    const ingredients = [];
    for (let i = 1; i <= 20; i++) {
        const name = trimmedText(meal['strIngredient' + i]);
        if (name) ingredients.push({ name, measure: trimmedText(meal['strMeasure' + i]) });
    }

    const recipe = {
        ...summarizeMeal(meal),
        tags: trimmedText(meal.strTags),
        videoUrl: trimmedText(meal.strYoutube),
        instructions: trimmedText(meal.strInstructions),
        ingredients,
    };
    recipeCache.set(recipe.id, { meal, recipe });
    return recipe;
}

export async function randomMeals(signal) {
    const meals = await requestMeals('random', {}, signal);
    return meals.map(rememberRecipe);
}

export async function searchMealsByName(query, signal) {
    const meals = await requestMeals('search', { s: query }, signal);
    return meals.map(rememberRecipe);
}

export async function searchMealsByIngredient(query, signal) {
    const meals = await requestMeals('filter', { i: query }, signal);
    // A recipe opened in the detail document can enrich its card on the next filter.
    const viewedMeal = readNavigationRecipe();
    if (viewedMeal && !recipeCache.has(viewedMeal.idMeal.trim())) rememberRecipe(viewedMeal);
    return meals.map(meal => recipeCache.get(meal.idMeal.trim())?.recipe ?? summarizeMeal(meal));
}

export function saveRecipeForNavigation(id) {
    const entry = recipeCache.get(id);
    if (!entry) return;

    try {
        sessionStorage.setItem(NAVIGATION_CACHE_KEY, JSON.stringify({
            meal: entry.meal,
            expiresAt: Date.now() + NAVIGATION_CACHE_TTL,
        }));
    } catch {
        // The detail page can look up the recipe if browser storage is blocked or full.
    }
}

function readNavigationRecipe() {
    try {
        const entry = JSON.parse(sessionStorage.getItem(NAVIGATION_CACHE_KEY));
        if (entry?.expiresAt > Date.now() && isMeal(entry.meal)) {
            return entry.meal;
        }
    } catch {
        // Ignore unusable cache data and fall through to the API.
    }
    return null;
}

export async function getMealById(id, signal) {
    signal?.throwIfAborted();
    const cached = recipeCache.get(id)?.recipe;
    if (cached) return cached;

    const navigationMeal = readNavigationRecipe();
    if (navigationMeal?.idMeal.trim() === id) return rememberRecipe(navigationMeal);

    const meals = await requestMeals('lookup', { i: id }, signal);
    const meal = meals.find(candidate => candidate.idMeal.trim() === id);
    return meal ? rememberRecipe(meal) : null;
}
