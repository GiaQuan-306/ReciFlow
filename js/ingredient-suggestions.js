import { getIngredientNames } from './api.js';

const DEBOUNCE_MS = 250;
const MIN_QUERY_LENGTH = 2;
const MAX_SUGGESTIONS = 6;

function matchText(value) {
    return value.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[\s_-]+/g, ' ');
}

function findSuggestions(names, query) {
    const exact = [];
    const prefixes = [];
    const partials = [];

    for (const name of names) {
        const candidate = matchText(name);
        if (candidate === query) exact.push(name);
        else if (candidate.startsWith(query)) prefixes.push(name);
        else if (candidate.includes(query)) partials.push(name);
    }

    return [...exact, ...prefixes, ...partials].slice(0, MAX_SUGGESTIONS);
}

export function bindIngredientSuggestions(form) {
    const input = form.querySelector('#search-input-ingre');
    const list = form.querySelector('#ingredient-suggestions');
    const status = form.querySelector('#ingredient-suggestion-status');
    let timer;
    let revision = 0;
    let pending = false;
    let activeIndex = -1;

    function dismiss() {
        clearTimeout(timer);
        revision++;
        pending = false;
        activeIndex = -1;
        input.setAttribute('aria-expanded', 'false');
        input.removeAttribute('aria-activedescendant');
        list.hidden = true;
        list.replaceChildren();
        status.textContent = '';
    }

    function showSuggestions(names) {
        const options = names.map((name, index) => {
            const option = document.createElement('li');
            option.id = list.id + '-' + index;
            option.setAttribute('role', 'option');
            option.setAttribute('aria-selected', 'false');
            option.textContent = name;
            return option;
        });

        list.replaceChildren(...options);
        list.hidden = !options.length;
        input.setAttribute('aria-expanded', String(!list.hidden));
        status.textContent = options.length
            ? options.length + (options.length === 1 ? ' ingredient suggestion.' : ' ingredient suggestions.')
            : 'No matching ingredients in the catalogue.';
    }

    function scheduleSuggestions(event) {
        dismiss();
        const query = matchText(input.value);
        if (event.isComposing || query.length < MIN_QUERY_LENGTH) return;

        const currentRevision = revision;
        pending = true;
        timer = setTimeout(async () => {
            try {
                const names = await getIngredientNames();
                // Ignore results from earlier keystrokes or a mode the user already left.
                if (revision !== currentRevision) return;
                showSuggestions(findSuggestions(names, query));
            } catch {
                if (revision !== currentRevision) return;
                status.textContent = 'Ingredient suggestions unavailable. You can still search.';
            } finally {
                if (revision === currentRevision) pending = false;
            }
        }, DEBOUNCE_MS);
    }

    function selectOption(option) {
        input.value = option.textContent;
        dismiss();
        input.focus();
    }

    input.addEventListener('input', scheduleSuggestions);
    input.addEventListener('compositionend', scheduleSuggestions);
    input.addEventListener('blur', dismiss);
    input.addEventListener('keydown', event => {
        if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key === 'Escape' && (pending || !list.hidden)) {
            event.preventDefault();
            dismiss();
            return;
        }

        if (list.hidden) return;
        if (event.key === 'Enter' && activeIndex >= 0) {
            event.preventDefault();
            selectOption(list.children[activeIndex]);
        } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            list.children[activeIndex]?.setAttribute('aria-selected', 'false');
            const last = list.children.length - 1;
            activeIndex = event.key === 'ArrowDown'
                ? (activeIndex === last ? 0 : activeIndex + 1)
                : (activeIndex <= 0 ? last : activeIndex - 1);
            const option = list.children[activeIndex];
            option.setAttribute('aria-selected', 'true');
            input.setAttribute('aria-activedescendant', option.id);
            option.scrollIntoView({ block: 'nearest' });
        }
    });

    // Keep focus in the input while selecting a suggestion with the mouse.
    list.addEventListener('mousedown', event => event.preventDefault());
    list.addEventListener('click', event => {
        const option = event.target.closest('[role="option"]');
        if (option) selectOption(option);
    });

    return dismiss;
}
