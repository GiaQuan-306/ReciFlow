import { getMealById, saveRecipeForNavigation } from './api.js';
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

        saveRecipeForNavigation(id);
        renderRecipe(recipe, meal);
        recipe.hidden = false;
        status.textContent = '';
        document.title = meal.name + ' | ReciFlow';
    } catch {
        status.textContent = 'Could not load the recipe.';
        retry.hidden = false;
    }
}

const backLink = document.querySelector('#back-to-recipes');
const cameFromSaved = new URL('./saved.html', location.href).href === document.referrer;
const cameFromRecipes = ['./', './index.html'].some(path => new URL(path, location.href).href === document.referrer);

if (cameFromSaved) {
    backLink.href = './saved.html';
    document.querySelector('#recipe-return-label').textContent = 'Back to Saved Recipes';
    const savedLink = document.querySelector('#recipe-saved-link');
    backLink.append(savedLink.querySelector('[data-saved-recipes-count]'));
    savedLink.hidden = true;
}

if ((cameFromRecipes || cameFromSaved) && history.length > 1) {
    backLink.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        history.back();
    });
}


retry.addEventListener('click', loadRecipe);
loadRecipe();
