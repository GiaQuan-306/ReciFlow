import { createSaveRecipeButton, savedRecipeIds } from './save-recipe-control.js';
import { mealImage, mealLabels, textElement, youtubeEmbedUrl } from './views.js';

function recipeVideo(meal) {
    const embedUrl = youtubeEmbedUrl(meal.videoUrl);
    if (!embedUrl) return null;

    const section = document.createElement('section');
    section.className = 'recipe-video';
    section.setAttribute('aria-labelledby', 'video-title');

    const heading = document.createElement('div');
    heading.className = 'recipe-video-heading';
    const title = textElement('h2', 'Video Tutorial');
    title.id = 'video-title';
    heading.append(title, textElement('span', 'YouTube'));

    const preview = document.createElement('button');
    preview.className = 'recipe-video-preview';
    preview.type = 'button';
    preview.setAttribute('aria-label', 'Play recipe video on YouTube');

    const poster = mealImage(meal, 'detail');
    if (poster) {
        poster.alt = '';
        poster.loading = 'lazy';
        preview.append(poster);
    }

    const play = document.createElement('span');
    play.className = 'recipe-play-icon';
    play.setAttribute('aria-hidden', 'true');
    preview.append(play);

    preview.addEventListener('click', () => {
        const wrapper = document.createElement('div');
        wrapper.className = 'recipe-video-player';

        const frame = document.createElement('iframe');
        frame.src = embedUrl + '?autoplay=1';
        frame.title = 'Recipe video on YouTube';
        frame.allow = 'autoplay';
        frame.allowFullscreen = true;
        wrapper.append(frame);
        preview.replaceWith(wrapper);
        frame.focus();
    }, { once: true });

    section.append(heading, preview);
    return section;
}

function ingredientList(ingredients) {
    if (!ingredients.length) return textElement('p', 'Ingredients are unavailable.');

    const list = document.createElement('ul');
    list.className = 'recipe-ingredients';
    for (const { name, measure } of ingredients) {
        const item = document.createElement('li');
        item.append(textElement('span', name, 'ingredient-name'));
        if (measure) item.append(textElement('span', measure, 'ingredient-measure'));
        list.append(item);
    }
    return list;
}

function instructionList(instructions) {
    // The provider sends free-form text. Use its line breaks without guessing where a step ends.
    const steps = instructions.split(/\r?\n+/).map(step => step.trim()).filter(Boolean);
    if (steps.length < 2) return textElement('p', steps[0] ?? 'Instructions are unavailable.');

    const list = document.createElement('ol');
    list.className = 'recipe-instructions';
    for (const step of steps) {
        const text = step.replace(/^(?:step\s+\d+[:.)]\s*|\d+[.)]\s+)/i, '');
        list.append(textElement('li', text || step));
    }
    return list;
}

export function renderRecipe(container, meal) {
    const content = document.createElement('div');
    content.className = 'recipe-content';

    const header = document.createElement('header');
    header.className = 'recipe-header';
    const labels = mealLabels(meal);
    if (labels) header.append(labels);

    const title = textElement('h1', meal.name);
    title.id = 'meal-name';
    const titleRow = document.createElement('div');
    titleRow.className = 'recipe-title-row';
    titleRow.append(title, createSaveRecipeButton(meal, savedRecipeIds().has(meal.id), true));
    header.append(titleRow);
    const count = meal.ingredients.length;
    if (count) {
        header.append(textElement('p', count + (count === 1 ? ' ingredient' : ' ingredients'), 'recipe-summary'));
    }

    const ingredients = document.createElement('section');
    ingredients.className = 'recipe-text-section';
    const ingredientTitle = textElement('h2', 'Ingredients');
    ingredientTitle.id = 'recipe-ingredients-title';
    ingredients.setAttribute('aria-labelledby', ingredientTitle.id);
    ingredients.append(ingredientTitle, ingredientList(meal.ingredients));

    const instructions = document.createElement('section');
    instructions.className = 'recipe-text-section';
    const instructionTitle = textElement('h2', 'Instructions');
    instructionTitle.id = 'recipe-instructions-title';
    instructions.setAttribute('aria-labelledby', instructionTitle.id);
    instructions.append(instructionTitle, instructionList(meal.instructions));

    content.append(header, ingredients, instructions);
    container.replaceChildren(content);

    const photo = mealImage(meal, 'detail');
    const video = recipeVideo(meal);
    if (!photo && !video) return;

    const media = document.createElement('div');
    media.className = 'recipe-media';
    if (photo) {
        photo.className = 'recipe-photo';
        media.append(photo);
    }
    if (video) media.append(video);
    container.append(media);
    container.classList.add('recipe-with-media');
}
