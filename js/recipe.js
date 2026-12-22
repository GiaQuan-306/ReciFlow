import { getMealById } from './api.js';
import { renderRecipe } from './recipe-view.js';

const id = new URLSearchParams(location.search).get('id');
const status = document.querySelector('#recipe-status');
const retry = document.querySelector('#recipe-retry');
const recipe = document.querySelector('#recipe');

async function loadRecipe() {
    if (!id || !/^\d+$/.test(id)) {
        status.textContent = 'Choose a meal from Recipes to open its details.';
        return;
    }

    retry.hidden = true;
    status.textContent = 'Loading recipe…';

    try {
        const meal = await getMealById(id);
        if (!meal) {
            status.textContent = 'This recipe is unavailable.';
            return;
        }

        renderRecipe(recipe, meal);
        recipe.hidden = false;
        status.textContent = '';
        document.title = meal.name + ' | ReciFlow';
    } catch {
        status.textContent = 'Could not load the recipe.';
        retry.hidden = false;
    }
}

retry.addEventListener('click', loadRecipe);
loadRecipe();
