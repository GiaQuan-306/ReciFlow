const KEY_PREFIX = 'reciflow:saved-recipe:v1:';
const CHANGE_EVENT = 'reciflow:saved-recipes-change';

function readRecord(key) {
    let record;
    try {
        record = JSON.parse(localStorage.getItem(key));
    } catch (error) {
        if (error instanceof SyntaxError) return null;
        throw error;
    }

    if (!record || typeof record.id !== 'string' || key !== KEY_PREFIX + record.id || !/^\d+$/.test(record.id) ||
        typeof record.name !== 'string' || !record.name.trim() || !Number.isFinite(record.savedAt)) {
        return null;
    }

    const { id, name, savedAt } = record;
    const text = field => typeof record[field] === 'string' ? record[field] : '';
    return {
        id,
        name,
        savedAt,
        imageUrl: text('imageUrl'),
        category: text('category'),
        area: text('area'),
        tags: text('tags'),
    };
}

export function listSavedRecipes() {
    const recipes = [];
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key?.startsWith(KEY_PREFIX)) continue;
        const record = readRecord(key);
        if (record) recipes.push(record);
    }
    return recipes.sort((a, b) => b.savedAt - a.savedAt || a.name.localeCompare(b.name));
}

export function toggleSavedRecipe(meal) {
    const { id, name, imageUrl, category, area, tags } = meal;
    if (typeof id !== 'string' || !/^\d+$/.test(id) || typeof name !== 'string' || !name.trim()) {
        throw new TypeError('Invalid recipe');
    }

    const key = KEY_PREFIX + id;
    const saved = !readRecord(key);
    // A key per recipe lets different tabs save different meals without overwriting a whole list.
    if (saved) {
        localStorage.setItem(key, JSON.stringify({ id, name, imageUrl, category, area, tags, savedAt: Date.now() }));
    } else {
        localStorage.removeItem(key);
    }
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { id, saved } }));
    return saved;
}

export function watchSavedRecipes(onChange) {
    window.addEventListener(CHANGE_EVENT, onChange);
    window.addEventListener('storage', event => {
        if (event.storageArea === localStorage && (event.key === null || event.key.startsWith(KEY_PREFIX))) onChange();
    });
    window.addEventListener('pageshow', event => {
        if (event.persisted) onChange();
    });
}
