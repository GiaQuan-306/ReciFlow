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

function mealImage(meal, thumbnail = false) {
    const url = parseHttpsUrl(meal.imageUrl);
    if (!url || !['www.themealdb.com', 'themealdb.com'].includes(url.hostname)) return null;

    const image = document.createElement('img');
    image.decoding = 'async';
    image.width = thumbnail ? 400 : 500;
    image.height = thumbnail ? 300 : 500;
    image.alt = thumbnail ? '' : meal.name;
    if (thumbnail) image.loading = 'lazy';

    if (/^\/images\/media\/meals\/[^/]+\.(?:jpe?g|png|webp)$/i.test(url.pathname)) {
        const variant = size => {
            const resized = new URL(url);
            resized.pathname += '/' + size;
            return resized.href;
        };
        image.sizes = thumbnail
            ? '(max-width: 332px) calc(100vw - 2rem), 300px'
            : '(max-width: 600px) calc(90vw - 2.5rem), 500px';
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

function youtubeEmbedUrl(value) {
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

export function renderMeals(container, meals) {
    const cards = meals.map(meal => {
        const card = document.createElement('button');
        card.type = 'button';
        card.setAttribute('aria-haspopup', 'dialog');
        card.className = 'meal-card';
        card.dataset.id = meal.id;

        const image = mealImage(meal, true);
        if (image) {
            image.className = 'card-img';
            card.append(image);
        }

        card.append(textElement('span', meal.name, 'card-title'));
        if (meal.category) card.append(textElement('span', meal.category, 'meal-categ'));
        if (meal.area) card.append(textElement('span', meal.area, 'meal-area'));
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
    if (image) elements.push(image);

    const embedUrl = youtubeEmbedUrl(meal.videoUrl);
    if (embedUrl) {
        const videoButton = textElement('button', 'Watch recipe video', 'video-button');
        videoButton.type = 'button';
        videoButton.addEventListener('click', () => {
            const wrapper = document.createElement('div');
            wrapper.className = 'video-wrapper';

            const frame = document.createElement('iframe');
            frame.src = embedUrl + '?autoplay=1';
            frame.title = 'Recipe video on YouTube';
            frame.allow = 'autoplay';
            frame.allowFullscreen = true;
            wrapper.append(frame);
            videoButton.replaceWith(wrapper);
            frame.focus();
        }, { once: true });
        elements.push(textElement('h3', 'YouTube'), videoButton);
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
