import { randomMeals, searchMealsByName, searchMealsByIngredient, getMealById, saveRecipeForNavigation } from './api.js';
import { bindIngredientSuggestions } from './ingredient-suggestions.js';
import { renderMeals } from './views.js';

const mealList = document.querySelector('#meal-list');
const resultsTitle = document.querySelector('#results-title');
const resultsCount = document.querySelector('#results-count');
const resultsStatus = document.querySelector('#results-status');
const resultsRetry = document.querySelector('#results-retry');
const idleMessage = resultsStatus.textContent;
const pantryOptions = document.querySelector('#pantry-options');

const controls = {
    name: { panel: document.querySelector('.search-meal'), button: document.querySelector('#btn-search-name') },
    ingredient: {
        panel: document.querySelector('.search-ingredient'),
        button: document.querySelector('#btn-search-ingre'),
    },
    random: { panel: document.querySelector('.random-area'), button: document.querySelector('#btn-random') },
};

const dismissIngredientSuggestions = bindIngredientSuggestions(controls.ingredient.panel);

let activeMode = 'name';
let resultsRequest;

function setStatus(status, retryButton, message, retry) {
    status.textContent = message;
    retryButton.hidden = !retry;
    retryButton.onclick = retry ?? null;
}

function setMode(mode) {
    if (mode === activeMode) return;
    dismissIngredientSuggestions();
    controls[activeMode].panel.classList.add('hidden');
    controls[activeMode].button.setAttribute('aria-pressed', 'false');
    controls[mode].panel.classList.remove('hidden');
    controls[mode].button.setAttribute('aria-pressed', 'true');
    activeMode = mode;
}

function setPantrySelection(ingredient) {
    for (const button of pantryOptions.querySelectorAll('button')) {
        button.setAttribute('aria-pressed', String(button.dataset.ingredient === ingredient));
    }
}

function resetResults(title = 'Recipes', pantryIngredient) {
    resultsRequest?.abort();
    resultsRequest = undefined;
    if (history.state?.recipeSearch) history.replaceState(null, '');
    mealList.replaceChildren();
    mealList.setAttribute('aria-busy', 'false');
    resultsTitle.textContent = title;
    resultsCount.textContent = '';
    setPantrySelection(pantryIngredient);
}

function showIdleResults() {
    resetResults();
    setStatus(resultsStatus, resultsRetry, idleMessage);
}

async function loadResults(options) {
    const { title, requestMeals, emptyMessage, pantryIngredient, mode, query } = options;
    resetResults(title, pantryIngredient);
    const request = new AbortController();
    resultsRequest = request;
    mealList.setAttribute('aria-busy', 'true');
    setStatus(resultsStatus, resultsRetry, 'Loading recipes…');

    try {
        const meals = await requestMeals(request.signal);
        if (resultsRequest !== request) return;

        renderMeals(mealList, meals);
        const count = meals.length;
        if (count) {
            const recipeSearch = mode === 'random'
                ? { mode, id: meals[0].id }
                : { mode, query, pantryIngredient };
            history.replaceState({ recipeSearch }, '');
        }
        resultsCount.textContent = count ? count + (count === 1 ? ' dish' : ' dishes') : '';
        setStatus(resultsStatus, resultsRetry, count ? '' : emptyMessage);
    } catch {
        if (resultsRequest !== request) return;
        setStatus(resultsStatus, resultsRetry, 'Could not load recipes.', () => loadResults(options));
    } finally {
        if (resultsRequest === request) {
            resultsRequest = undefined;
            mealList.setAttribute('aria-busy', 'false');
        }
    }
}

function showRandom(id) {
    setMode('random');
    loadResults({
        mode: 'random',
        title: 'Tonight’s Pick',
        requestMeals: id ? async signal => {
            const meal = await getMealById(id, signal);
            return meal ? [meal] : [];
        } : randomMeals,
        emptyMessage: 'No meal suggestion is available.',
    });
}

function showSearch(query, mode, pantryIngredient) {
    if (mode === 'ingredient') dismissIngredientSuggestions();
    const searchMeals = mode === 'name' ? searchMealsByName : searchMealsByIngredient;
    loadResults({
        mode,
        query,
        title: 'Search Results',
        requestMeals: signal => searchMeals(query, signal),
        emptyMessage: 'No recipes found for “' + query + '”.',
        pantryIngredient,
    });
}


for (const [mode, { button }] of Object.entries(controls)) {
    button.addEventListener('click', () => {
        if (mode === activeMode) return;
        setMode(mode);
        showIdleResults();
    });
}

document.querySelector('#pick-meal').addEventListener('click', () => showRandom());
document.querySelector('#btn-get-random').addEventListener('click', () => showRandom());

function bindSearch(form, mode) {
    const input = form.querySelector('input');
    form.addEventListener('submit', event => {
        event.preventDefault();
        const query = input.value.trim();
        if (query) showSearch(query, mode);
    });
}

bindSearch(controls.name.panel, 'name');
bindSearch(controls.ingredient.panel, 'ingredient');

pantryOptions.addEventListener('click', event => {
    const option = event.target.closest('button[data-ingredient]');
    if (!option) return;

    const ingredient = option.dataset.ingredient;
    setMode('ingredient');
    controls.ingredient.panel.querySelector('input').value = option.textContent;
    showSearch(ingredient, 'ingredient', ingredient);
});

mealList.addEventListener('click', event => {
    const card = event.target.closest('.meal-card');
    if (card) saveRecipeForNavigation(card.dataset.id);
});

// Some browsers reload the previous document when going back instead of restoring it.
const previousSearch = history.state?.recipeSearch;
if (previousSearch?.mode === 'random' && previousSearch.id) {
    showRandom(previousSearch.id);
} else if ((previousSearch?.mode === 'ingredient' || previousSearch?.mode === 'name') && previousSearch.query) {
    setMode(previousSearch.mode);
    controls[previousSearch.mode].panel.querySelector('input').value = previousSearch.query;
    showSearch(previousSearch.query, previousSearch.mode, previousSearch.pantryIngredient);
}
