import { listSavedRecipes, watchSavedRecipes } from './saved-recipes.js';
import { renderMeals } from './views.js';

const list = document.querySelector('#saved-meal-list');
const count = document.querySelector('#saved-recipes-count');
const status = document.querySelector('#saved-recipes-status');
const heading = document.querySelector('#saved-recipes-title');

function renderSavedRecipes() {
    const previousButtons = [...list.querySelectorAll('[data-save-recipe-id]')];
    const focusedIndex = previousButtons.indexOf(document.activeElement);
    let meals;

    try {
        meals = listSavedRecipes();
    } catch {
        list.replaceChildren();
        count.textContent = '';
        status.textContent = 'Could not read saved recipes. Check your browser storage settings.';
        return;
    }

    renderMeals(list, meals, { showFeatured: false });
    count.textContent = meals.length + (meals.length === 1 ? ' recipe' : ' recipes');
    status.textContent = meals.length ? '' : 'Save a recipe using its bookmark button to find it here.';

    if (focusedIndex !== -1) {
        const buttons = list.querySelectorAll('[data-save-recipe-id]');
        const previousId = previousButtons[focusedIndex].dataset.saveRecipeId;
        const stillSaved = [...buttons].find(button => button.dataset.saveRecipeId === previousId);
        const next = stillSaved ?? buttons[Math.min(focusedIndex, buttons.length - 1)] ?? heading;
        next.focus({ preventScroll: true });
    }
}

watchSavedRecipes(renderSavedRecipes);
renderSavedRecipes();
