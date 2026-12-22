const BASE_URL = 'https://www.themealdb.com/api/json/v1/1';

async function requestMeals(endpoint, params, signal) {
    const url = new URL(BASE_URL + '/' + endpoint + '.php');
    url.search = new URLSearchParams(params).toString();

    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error('TheMealDB returned HTTP ' + response.status);

    const payload = await response.json();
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

export function randomMeals(signal) {
    return requestMeals('random', {}, signal);
}

export function searchMealsByName(query, signal) {
    return requestMeals('search', { s: query }, signal);
}

export function searchMealsByIngredient(query, signal) {
    return requestMeals('filter', { i: query }, signal);
}

export async function getMealById(id, signal) {
    const [meal] = await requestMeals('lookup', { i: id }, signal);
    return meal ?? null;
}
