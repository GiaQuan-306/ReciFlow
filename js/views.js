import { createSaveRecipeButton, savedRecipeIds } from './save-recipe-control.js';

const MAX_MEAL_LABELS = 4;

export function textElement(tag, text, className) {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) element.className = className;
    return element;
}

function parseHttpsUrl(value) {
    if (typeof value !== 'string') return null;
    try {
        const url = new URL(value);
        return url.protocol === 'https:' && !url.username && !url.password && !url.port ? url : null;
    } catch {
        return null;
    }
}

export function mealImage(meal, layout) {
    const url = parseHttpsUrl(meal.imageUrl);
    if (!url || !['www.themealdb.com', 'themealdb.com'].includes(url.hostname)) return null;

    const image = document.createElement('img');
    const thumbnail = layout !== 'detail';
    image.decoding = 'async';
    image.width = thumbnail ? 400 : 500;
    image.height = thumbnail ? 300 : 500;
    image.alt = thumbnail ? '' : meal.name;
    if (layout === 'card') image.loading = 'lazy';

    if (/^\/images\/media\/meals\/[^/]+\.(?:jpe?g|png|webp)$/i.test(url.pathname)) {
        const variant = size => {
            const resized = new URL(url);
            resized.pathname += '/' + size;
            return resized.href;
        };
        const sizeByLayout = {
            card: '(max-width: 560px) calc(100vw - 2rem), (max-width: 992px) 46vw, 300px',
            featured: '(max-width: 560px) calc(100vw - 2rem), (max-width: 992px) 39vw, 300px',
            detail: '(max-width: 832px) calc(100vw - 2rem), 40vw',
        };
        image.sizes = sizeByLayout[layout];
        image.srcset = [
            variant('small') + ' 150w',
            variant('medium') + ' 350w',
            variant('large') + ' 500w',
        ].join(', ');
        image.addEventListener('error', () => {
            image.removeAttribute('srcset');
            image.removeAttribute('sizes');
            image.src = url.href;
        }, { once: true });
        image.src = variant(thumbnail ? 'medium' : 'large');
    } else {
        image.src = url.href;
    }
    return image;
}

export function youtubeEmbedUrl(value) {
    const url = parseHttpsUrl(value);
    if (!url) return null;

    let videoId;
    if (url.hostname === 'youtu.be') {
        videoId = url.pathname.slice(1);
    } else if (['www.youtube.com', 'youtube.com', 'm.youtube.com'].includes(url.hostname)) {
        if (url.pathname === '/watch') {
            videoId = url.searchParams.get('v');
        } else {
            videoId = url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1];
        }
    }

    if (!videoId || !/^[\w-]{11}$/.test(videoId)) return null;

    return 'https://www.youtube.com/embed/' + videoId;
}

export function mealLabels(meal) {
    const group = document.createElement('span');
    group.className = 'meal-labels';

    const labels = [meal.category, meal.area, ...(meal.tags?.split(',') ?? [])];
    const seen = new Set();

    for (const [index, value] of labels.entries()) {
        const label = value?.trim();
        if (!label) continue;

        const key = label.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);

        const className = index === 0 ? 'meal-label meal-label-category' : 'meal-label';
        group.append(textElement('span', label, className));
        if (seen.size === MAX_MEAL_LABELS) break;
    }

    return group.childElementCount ? group : null;
}


export function renderMeals(container, meals, { showFeatured = true } = {}) {
    const saved = savedRecipeIds();
    const cards = meals.map((meal, index) => {
        const featured = showFeatured && meals.length > 1 && index < 2;
        const card = document.createElement('a');
        card.href = './recipe.html?' + new URLSearchParams({ id: meal.id });
        card.className = featured ? 'meal-card featured-card' : 'meal-card';
        card.dataset.id = meal.id;
        card.setAttribute('aria-label', 'View recipe for ' + meal.name);

        const photo = document.createElement('span');
        photo.className = 'card-photo';
        const image = mealImage(meal, featured ? 'featured' : 'card');
        if (image) {
            image.className = 'card-img';
            photo.append(image);
        }

        const content = document.createElement('span');
        content.className = 'card-content';
        content.append(textElement('span', meal.name, 'card-title'));
        const labels = mealLabels(meal);
        if (labels) {
            labels.id = 'meal-labels-' + index;
            card.setAttribute('aria-describedby', labels.id);
            content.append(labels);
        }

        if (featured) {
            if (meal.instructions) content.append(textElement('span', meal.instructions, 'card-excerpt'));
            content.append(textElement('span', 'View recipe', 'card-link'));
        }

        card.append(photo, content);
        const item = document.createElement('div');
        item.className = featured ? 'meal-card-item featured-card-item' : 'meal-card-item';
        item.append(card, createSaveRecipeButton(meal, saved.has(meal.id)));
        return item;
    });
    container.replaceChildren(...cards);
}
