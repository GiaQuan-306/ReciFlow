import { getMealById } from './api.js';

// Only the order is curated here. TheMealDB supplies each recipe and thumbnail.
const kitchenMealIds = ['52771', '52773', '52843', '52820', '52903', '52814'];

export async function loadKitchenMeals(signal) {
    const meals = await Promise.all(kitchenMealIds.map(id => getMealById(id, signal)));
    return meals.filter(Boolean);
}
