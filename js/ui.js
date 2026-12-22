import { randomMeals, searchMealsByName, searchMealsByIngredient, getMealById } from './api.js';
import { renderMeals, renderMealDetail } from './views.js';

const mealList = document.querySelector('#meal-list');
const resultsStatus = document.querySelector('#results-status');
const resultsRetry = document.querySelector('#results-retry');
const modal = document.querySelector('#meal-modal');
const modalBody = document.querySelector('#modal-body');
const detailStatus = document.querySelector('#detail-status');
const detailRetry = document.querySelector('#detail-retry');

const controls = {
    random: { panel: document.querySelector('.random-area'), button: document.querySelector('#btn-random') },
    name: { panel: document.querySelector('.search-meal'), button: document.querySelector('#btn-search-name') },
    ingredient: {
        panel: document.querySelector('.search-ingredient'),
        button: document.querySelector('#btn-search-ingre'),
    },
};

let activeMode = 'random';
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

function selectMode(mode) {
    if (mode === activeMode) return;
    controls[activeMode].panel.classList.add('hidden');
    controls[activeMode].button.setAttribute('aria-pressed', 'false');
    controls[mode].panel.classList.remove('hidden');
    controls[mode].button.setAttribute('aria-pressed', 'true');
    activeMode = mode;

    resultsRequest?.abort();
    resultsRequest = undefined;
    closeDetail();
    mealList.replaceChildren();
    setStatus(resultsStatus, resultsRetry, '');
}

async function loadResults(requestMeals, emptyMessage) {
    resultsRequest?.abort();
    const request = new AbortController();
    resultsRequest = request;
    closeDetail();
    mealList.replaceChildren();
    setStatus(resultsStatus, resultsRetry, 'Loading meals…');

    try {
        const meals = await requestMeals(request.signal);
        if (resultsRequest !== request) return;

        renderMeals(mealList, meals);
        const count = meals.length;
        const message = count === 1 ? '1 meal found.' : count + ' meals found.';
        setStatus(resultsStatus, resultsRetry, count ? message : emptyMessage);
    } catch {
        if (resultsRequest !== request) return;
        setStatus(resultsStatus, resultsRetry, 'Could not load meals.',
            () => loadResults(requestMeals, emptyMessage));
    } finally {
        if (resultsRequest === request) resultsRequest = undefined;
    }
}

async function showMealDetail(card) {
    detailRequest?.abort();
    const request = new AbortController();
    detailRequest = request;
    modalBody.replaceChildren();
    setStatus(detailStatus, detailRetry, 'Loading recipe…');
    detailTrigger = card;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;

    try {
        const meal = await getMealById(card.dataset.id, request.signal);
        if (detailRequest !== request) return;

        if (meal) {
            renderMealDetail(modalBody, meal);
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
    button.addEventListener('click', () => selectMode(mode));
}

document.querySelector('#btn-get-random').addEventListener('click', () => {
    loadResults(randomMeals, 'No meal suggestion is available.');
});

function bindSearch(form, searchMeals) {
    const input = form.querySelector('input');
    form.addEventListener('submit', event => {
        event.preventDefault();
        const query = input.value.trim();
        if (!query) return;
        loadResults(signal => searchMeals(query, signal), 'No meals found for “' + query + '”.');
    });
}

bindSearch(controls.name.panel, searchMealsByName);
bindSearch(controls.ingredient.panel, searchMealsByIngredient);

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
