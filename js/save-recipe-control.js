import { listSavedRecipes, toggleSavedRecipe, watchSavedRecipes } from './saved-recipes.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const bounces = new WeakMap();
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

export function canAnimateRecipe(element) {
    return typeof element.animate === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function burstRecipeParticles(element, variant, duration) {
    const sparks = document.createElement('span');
    sparks.className = variant ? 'save-sparks save-sparks-' + variant : 'save-sparks';
    sparks.setAttribute('aria-hidden', 'true');
    element.querySelector('.save-sparks')?.remove();
    element.append(sparks);

    const frames = [
        { transform: 'translate(-50%, -50%) scale(.38)', opacity: .95 },
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 },
    ];
    const burst = sparks.animate(frames, { duration, easing: 'ease-out' });
    const cleanup = () => sparks.remove();
    return burst.finished.then(cleanup, cleanup);
}


function animateSave(element, target, gentle = false) {
    bounces.get(target)?.cancel();
    const bounce = target.animate([
        { transform: 'scale(1)' },
        { transform: gentle ? 'scale(1.13)' : 'translateY(-2px) scale(1.22)', offset: .38 },
        { transform: 'scale(.96)', offset: .7 },
        { transform: 'scale(1)' },
    ], { duration: gentle ? 270 : 340, easing: 'ease-out' });
    bounces.set(target, bounce);
    burstRecipeParticles(element, gentle ? 'small' : '', gentle ? 300 : 390);
}


function playSaveMotion(icon) {
    if (!canAnimateRecipe(icon)) return;

    animateSave(icon, icon.querySelector('svg'));
    const badge = document.querySelector('[data-saved-recipes-count]:not([hidden])');
    if (badge) animateSave(badge, badge, true);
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
    const iconWrapper = document.createElement('span');
    iconWrapper.className = 'save-recipe-icon';
    iconWrapper.append(icon);
    button.append(iconWrapper);

    if (withText) {
        const label = document.createElement('span');
        label.className = 'save-recipe-label';
        button.append(label);
    }
    updateButton(button, saved);

    button.addEventListener('click', () => {
        if (button.getAttribute('aria-disabled') === 'true') return;

        let isSaved;
        try {
            isSaved = toggleSavedRecipe(meal);
        } catch {
            showFeedback('Could not update saved recipes. Check your browser storage settings.');
            return;
        }
        showFeedback(isSaved ? 'Recipe saved.' : 'Recipe removed from Saved Recipes.');
        if (isSaved) playSaveMotion(iconWrapper);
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
