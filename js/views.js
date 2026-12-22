function textElement(tag, text, className) {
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

function mealImage(meal) {
    const url = parseHttpsUrl(meal.imageUrl);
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
        card.dataset.id = meal.id;

        const image = mealImage(meal);
        if (image) {
            image.className = 'card-img';
            image.alt = '';
            image.loading = 'lazy';
            card.append(image);
        }

        card.append(textElement('h3', meal.name, 'card-title'));
        if (meal.category) card.append(textElement('p', meal.category, 'meal-categ'));
        if (meal.area) card.append(textElement('p', meal.area, 'meal-area'));
        return card;
    });
    container.replaceChildren(...cards);
}

export function renderMealDetail(container, meal) {
    const name = textElement('h2', meal.name);
    name.id = 'meal-name';
    const elements = [name];

    for (const [id, value] of [
        ['meal-tags', meal.tags],
        ['meal-category', meal.category],
        ['meal-area', meal.area],
    ]) {
        if (!value) continue;
        const label = textElement('p', value);
        label.id = id;
        elements.push(label);
    }

    const image = mealImage(meal);
    if (image) {
        image.alt = meal.name;
        elements.push(image);
    }

    const video = youtubeEmbed(meal.videoUrl);
    if (video) {
        const wrapper = document.createElement('div');
        wrapper.className = 'video-wrapper';
        wrapper.append(video);
        elements.push(textElement('h3', 'YouTube'), wrapper);
    }

    const ingredients = document.createElement('ul');
    for (const { name, measure } of meal.ingredients) {
        const label = measure ? measure + ' - ' + name : name;
        ingredients.append(textElement('li', label));
    }

    const instructions = textElement('p', meal.instructions);
    instructions.id = 'meal-instructions';
    elements.push(textElement('h3', 'Ingredients'), ingredients, textElement('h3', 'Instructions'), instructions);
    container.replaceChildren(...elements);
}
