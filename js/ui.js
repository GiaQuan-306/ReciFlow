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
    random: document.querySelector('.random-area'),
    name: document.querySelector('.search-meal'),
    ingredient: document.querySelector('.search-ingredient'),
};

let activeMode = 'random';
let resultsRequest;
let detailRequest;

function setStatus(status, retryButton, message, retry) {
    status.textContent = message;
    retryButton.hidden = !retry;
    retryButton.onclick = retry ?? null;
}

function closeDetail() {
    detailRequest?.abort();
    detailRequest = undefined;
    modal.classList.add('hidden');
    modalBody.replaceChildren();
    setStatus(detailStatus, detailRetry, '');
}

function selectMode(mode) {
    if (mode === activeMode) return;
    controls[activeMode].classList.add('hidden');
    controls[mode].classList.remove('hidden');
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

async function showMealDetail(id) {
    detailRequest?.abort();
    const request = new AbortController();
    detailRequest = request;
    modalBody.replaceChildren();
    setStatus(detailStatus, detailRetry, 'Loading recipe…');
    modal.classList.remove('hidden');

    try {
        const meal = await getMealById(id, request.signal);
        if (detailRequest !== request) return;

        if (meal) {
            renderMealDetail(modalBody, meal);
            setStatus(detailStatus, detailRetry, '');
        } else {
            setStatus(detailStatus, detailRetry, 'Recipe details are unavailable.');
        }
    } catch {
        if (detailRequest !== request) return;
        setStatus(detailStatus, detailRetry, 'Could not load the recipe.', () => showMealDetail(id));
    } finally {
        if (detailRequest === request) detailRequest = undefined;
    }
}

document.querySelector('#btn-random').addEventListener('click', () => selectMode('random'));
document.querySelector('#btn-search-name').addEventListener('click', () => selectMode('name'));
document.querySelector('#btn-search-ingre').addEventListener('click', () => selectMode('ingredient'));

document.querySelector('#btn-get-random').addEventListener('click', () => {
    loadResults(randomMeals, 'No meal suggestion is available.');
});

function bindSearch(buttonId, inputId, searchMeals) {
    const input = document.getElementById(inputId);
    document.getElementById(buttonId).addEventListener('click', () => {
        const query = input.value.trim();
        if (!query) return;
        loadResults(signal => searchMeals(query, signal), 'No meals found for “' + query + '”.');
    });
}

bindSearch('btn-search-name-action', 'search-input-name', searchMealsByName);
bindSearch('btn-search-ingre-action', 'search-input-ingre', searchMealsByIngredient);

mealList.addEventListener('click', event => {
    const card = event.target.closest('.meal-card');
    if (card) showMealDetail(card.dataset.id);
});

document.querySelector('#modal-close').addEventListener('click', closeDetail);
modal.addEventListener('click', event => {
    if (event.target === modal) closeDetail();
});
