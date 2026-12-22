import { randomMeals, searchMealsByName, searchMealsByIngredient, getMealById } from './api.js';
import { loadKitchenMeals } from './kitchen.js';
import { renderMeals, renderMealDetail } from './views.js';

const mealList = document.querySelector('#meal-list');
const resultsTitle = document.querySelector('#results-title');
const resultsCount = document.querySelector('#results-count');
const resultsStatus = document.querySelector('#results-status');
const resultsRetry = document.querySelector('#results-retry');
const pantryOptions = document.querySelector('#pantry-options');
const modal = document.querySelector('#meal-modal');
const modalBody = document.querySelector('#modal-body');
const detailStatus = document.querySelector('#detail-status');
const detailRetry = document.querySelector('#detail-retry');

const controls = {
    name: { panel: document.querySelector('.search-meal'), button: document.querySelector('#btn-search-name') },
    ingredient: {
        panel: document.querySelector('.search-ingredient'),
        button: document.querySelector('#btn-search-ingre'),
    },
    random: { panel: document.querySelector('.random-area'), button: document.querySelector('#btn-random') },
};

let activeMode = 'name';
let resultsView = 'kitchen';
let resultsRequest;
let detailRequest;
let detailTrigger;

function setStatus(status, retryButton, message, retry) {
    status.textContent = message;
    retryButton.hidden = !retry;
    retryButton.onclick = retry ?? null;
}

function closeDetail() {
    detailRequest?.abort();
    detailRequest = undefined;
    if (modal.open) {
        modal.close();
        detailTrigger?.focus({ preventScroll: true });
    }
    detailTrigger = undefined;
    modalBody.replaceChildren();
    setStatus(detailStatus, detailRetry, '');
}

function setMode(mode) {
    if (mode === activeMode) return;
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

async function loadResults(options) {
    const { view, title, requestMeals, emptyMessage, pantryIngredient } = options;
    resultsRequest?.abort();
    const request = new AbortController();
    resultsRequest = request;
    resultsView = view;
    closeDetail();
    mealList.replaceChildren();
    mealList.setAttribute('aria-busy', 'true');
    resultsTitle.textContent = title;
    resultsCount.textContent = '';
    setPantrySelection(pantryIngredient);
    setStatus(resultsStatus, resultsRetry, 'Loading recipes…');

    try {
        const meals = await requestMeals(request.signal);
        if (resultsRequest !== request) return;

        renderMeals(mealList, meals, view === 'kitchen');
        const count = meals.length;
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

function showKitchen() {
    loadResults({
        view: 'kitchen',
        title: 'From the Test Kitchen',
        requestMeals: loadKitchenMeals,
        emptyMessage: 'No Test Kitchen recipes are available right now.',
        pantryIngredient: '',
    });
}

function showRandom() {
    setMode('random');
    loadResults({
        view: 'random',
        title: 'Tonight’s Pick',
        requestMeals: randomMeals,
        emptyMessage: 'No meal suggestion is available.',
    });
}

function showSearch(query, searchMeals, pantryIngredient) {
    loadResults({
        view: 'search',
        title: 'Search Results',
        requestMeals: signal => searchMeals(query, signal),
        emptyMessage: 'No recipes found for “' + query + '”.',
        pantryIngredient,
    });
}

async function showMealDetail(card) {
    detailRequest?.abort();
    const request = new AbortController();
    detailRequest = request;
    modalBody.replaceChildren();
    modal.removeAttribute('aria-labelledby');
    setStatus(detailStatus, detailRetry, 'Loading recipe…');
    detailTrigger = card;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;

    try {
        const meal = await getMealById(card.dataset.id, request.signal);
        if (detailRequest !== request) return;

        if (meal) {
            renderMealDetail(modalBody, meal);
            modal.setAttribute('aria-labelledby', 'meal-name');
            setStatus(detailStatus, detailRetry, '');
        } else {
            setStatus(detailStatus, detailRetry, 'Recipe details are unavailable.');
        }
    } catch {
        if (detailRequest !== request) return;
        setStatus(detailStatus, detailRetry, 'Could not load the recipe.', () => showMealDetail(card));
    } finally {
        if (detailRequest === request) detailRequest = undefined;
    }
}

for (const [mode, { button }] of Object.entries(controls)) {
    button.addEventListener('click', () => {
        if (mode === activeMode) return;
        setMode(mode);
        // A pending search belongs to its original mode. The kitchen works in all modes.
        if (resultsView !== 'kitchen') showKitchen();
    });
}

document.querySelector('#pick-meal').addEventListener('click', showRandom);
document.querySelector('#btn-get-random').addEventListener('click', showRandom);

function bindSearch(form, searchMeals) {
    const input = form.querySelector('input');
    form.addEventListener('submit', event => {
        event.preventDefault();
        const query = input.value.trim();
        if (query) showSearch(query, searchMeals);
    });
}

bindSearch(controls.name.panel, searchMealsByName);
bindSearch(controls.ingredient.panel, searchMealsByIngredient);

pantryOptions.addEventListener('click', event => {
    const option = event.target.closest('button[data-ingredient]');
    if (!option) return;

    const ingredient = option.dataset.ingredient;
    if (!ingredient) {
        setMode('name');
        showKitchen();
        return;
    }

    setMode('ingredient');
    controls.ingredient.panel.querySelector('input').value = option.textContent;
    showSearch(ingredient, searchMealsByIngredient, ingredient);
});

mealList.addEventListener('click', event => {
    const card = event.target.closest('.meal-card');
    if (card) showMealDetail(card);
});

document.querySelector('#modal-close').addEventListener('click', closeDetail);
modal.addEventListener('cancel', event => {
    event.preventDefault();
    closeDetail();
});
modal.addEventListener('click', event => {
    if (event.target === modal) closeDetail();
});

showKitchen();
