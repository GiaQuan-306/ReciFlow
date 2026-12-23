import { canAnimateRecipe } from './save-recipe-control.js';
import { listSavedRecipes, watchSavedRecipes } from './saved-recipes.js';
import { renderMeals } from './views.js';

const list = document.querySelector('#saved-meal-list');
const count = document.querySelector('#saved-recipes-count');
const status = document.querySelector('#saved-recipes-status');
const heading = document.querySelector('#saved-recipes-title');
let pendingRemovals = 0;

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

async function burstRemovalParticles(item) {
    const layer = document.createElement('span');
    layer.className = 'removal-particles';
    layer.setAttribute('aria-hidden', 'true');
    item.append(layer);

    // Scale the burst to this card so the particles travel towards its edges.
    const { clientWidth: width, clientHeight: height } = item;
    const particleCount = 12;
    const particles = Array.from({ length: particleCount }, (_, i) => {
        const particle = document.createElement('span');
        layer.append(particle);

        const angle = (i + .35) * 2 * Math.PI / particleCount;
        const spread = i % 2 === 0 ? .5 : .38;
        const x = Math.round(Math.cos(angle) * width * spread);
        const y = Math.round(Math.sin(angle) * height * spread);
        const flight = particle.animate([
            { transform: 'translate(-50%, -50%) scale(.4)', opacity: 1, easing: 'ease-out' },
            { transform: `translate(calc(-50% + ${x * .7}px), calc(-50% + ${y * .7}px)) scale(1)`, opacity: 1, offset: .62 },
            { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(.72)`, opacity: 0 },
        ], { duration: 320 });
        return flight.finished;
    });

    await Promise.allSettled(particles);
    layer.remove();
}


async function animateRemoval(button) {
    const item = button.closest('.meal-card-item');
    const card = item.querySelector('.meal-card');

    item.classList.add('is-removing');
    button.setAttribute('aria-disabled', 'true');
    card.tabIndex = -1;

    const shrink = item.animate([
        { transform: 'scale(1)' },
        { transform: 'scale(.66)', offset: .55 },
        { transform: 'scale(.02)' },
    ], { duration: 175, easing: 'ease-in', fill: 'forwards' });

    await shrink.finished;
    // Keep the slot in the grid so the particles can start from the same center.
    item.classList.add('is-bursting');
    shrink.cancel();
    await burstRemovalParticles(item);
}


function updateSavedRecipes(event) {
    const { id, saved } = event?.detail ?? {};
    const button = saved === false
        ? [...list.querySelectorAll('[data-save-recipe-id]')].find(control => control.dataset.saveRecipeId === id)
        : null;

    if (button && canAnimateRecipe(button)) {
        pendingRemovals++;
        const finish = () => {
            pendingRemovals--;
            if (!pendingRemovals) renderSavedRecipes();
        };
        animateRemoval(button).then(finish, finish);
    } else if (!pendingRemovals) {
        renderSavedRecipes();
    }
}

watchSavedRecipes(updateSavedRecipes);
renderSavedRecipes();
