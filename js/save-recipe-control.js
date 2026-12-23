import { listSavedRecipes, toggleSavedRecipe, watchSavedRecipes } from './saved-recipes.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
let feedback;
let feedbackTimer;

export function savedRecipeIds() {
    try {
        return new Set(listSavedRecipes().map(recipe => recipe.id));
    } catch {
        return new Set();
    }
}

function updateButton(button, saved) {
    button.setAttribute('aria-pressed', String(saved));
    button.title = saved ? 'Remove saved recipe' : 'Save recipe';

    const label = button.querySelector('.save-recipe-label');
    if (label) label.textContent = saved ? 'Saved' : 'Save recipe';
}

function showFeedback(message) {
    if (!feedback) {
        feedback = document.createElement('p');
        feedback.className = 'save-recipe-feedback';
        feedback.setAttribute('role', 'status');
        document.body.append(feedback);
    }
    feedback.textContent = message;
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => { feedback.textContent = ''; }, 3000);
}

export function createSaveRecipeButton(meal, saved, withText = false) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'save-recipe-button';
    button.dataset.saveRecipeId = meal.id;
    button.setAttribute('aria-label', 'Save recipe: ' + meal.name);

    const icon = document.createElementNS(SVG_NS, 'svg');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('aria-hidden', 'true');
    icon.setAttribute('focusable', 'false');
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', 'M7 3h10a2 2 0 0 1 2 2v16l-7-4-7 4V5a2 2 0 0 1 2-2Z');
    icon.append(path);
    button.append(icon);

    if (withText) {
        const label = document.createElement('span');
        label.className = 'save-recipe-label';
        button.append(label);
    }
    updateButton(button, saved);

    button.addEventListener('click', () => {
        try {
            const isSaved = toggleSavedRecipe(meal);
            showFeedback(isSaved ? 'Recipe saved.' : 'Recipe removed from Saved Recipes.');
        } catch {
            showFeedback('Could not update saved recipes. Check your browser storage settings.');
        }
    });
    return button;
}

function syncSavedRecipes() {
    const saved = savedRecipeIds();
    for (const count of document.querySelectorAll('[data-saved-recipes-count]')) {
        const label = saved.size ? String(saved.size) : '';
        if (count.textContent !== label) count.textContent = label;
        count.hidden = saved.size === 0;
    }
    for (const button of document.querySelectorAll('[data-save-recipe-id]')) {
        updateButton(button, saved.has(button.dataset.saveRecipeId));
    }
}

watchSavedRecipes(syncSavedRecipes);
syncSavedRecipes();
