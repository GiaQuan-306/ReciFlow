function textElement(tag, text, className) {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) element.className = className;
    return element;
}

function trimmedText(value) {
    return typeof value === 'string' ? value.trim() : '';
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

function mealImage(meal) {
    const url = parseHttpsUrl(meal.strMealThumb);
    if (!url || !['www.themealdb.com', 'themealdb.com'].includes(url.hostname)) return null;

    const image = document.createElement('img');
    image.src = url.href;
    return image;
}

function youtubeEmbed(value) {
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

    const frame = document.createElement('iframe');
    frame.src = 'https://www.youtube.com/embed/' + videoId;
    frame.title = 'Recipe video on YouTube';
    frame.allowFullscreen = true;
    return frame;
}

export function renderMeals(container, meals) {
    const cards = meals.map(meal => {
        const card = document.createElement('div');
        card.className = 'meal-card';
        card.dataset.id = meal.idMeal;

        const image = mealImage(meal);
        if (image) {
            image.className = 'card-img';
            image.alt = '';
            image.loading = 'lazy';
            card.append(image);
        }

        card.append(textElement('h3', meal.strMeal, 'card-title'));
        if (meal.strCategory) card.append(textElement('p', meal.strCategory, 'meal-categ'));
        if (meal.strArea) card.append(textElement('p', meal.strArea, 'meal-area'));
        return card;
    });
    container.replaceChildren(...cards);
}

export function renderMealDetail(container, meal) {
    const name = textElement('h2', meal.strMeal);
    name.id = 'meal-name';
    const elements = [name];

    for (const [id, value] of [
        ['meal-tags', meal.strTags],
        ['meal-category', meal.strCategory],
        ['meal-area', meal.strArea],
    ]) {
        if (!value) continue;
        const label = textElement('p', value);
        label.id = id;
        elements.push(label);
    }

    const image = mealImage(meal);
    if (image) {
        image.alt = meal.strMeal;
        elements.push(image);
    }

    const video = youtubeEmbed(meal.strYoutube);
    if (video) {
        const wrapper = document.createElement('div');
        wrapper.className = 'video-wrapper';
        wrapper.append(video);
        elements.push(textElement('h3', 'YouTube'), wrapper);
    }

    const ingredients = document.createElement('ul');
    for (let i = 1; i <= 20; i++) {
        const ingredient = trimmedText(meal['strIngredient' + i]);
        if (!ingredient) continue;
        const measure = trimmedText(meal['strMeasure' + i]);
        const label = measure ? measure + ' - ' + ingredient : ingredient;
        ingredients.append(textElement('li', label));
    }

    const instructions = textElement('p', meal.strInstructions ?? '');
    instructions.id = 'meal-instructions';
    elements.push(textElement('h3', 'Ingredients'), ingredients, textElement('h3', 'Instructions'), instructions);
    container.replaceChildren(...elements);
}
