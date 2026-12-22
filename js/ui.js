import { renderMeals, renderMealDetail } from './views.js';

// Get Element
var btn_random = document.querySelector('#btn-random')
var btn_searchByName = document.querySelector('#btn-search-name')
var btn_searchbyIngre = document.querySelector('#btn-search-ingre')
var btn_getRandom = document.querySelector('#btn-get-random')
var area_random = document.querySelector('.random-area')
var area_searchByName = document.querySelector('.search-meal')
var area_searchByIngre = document.querySelector('.search-ingredient')
var meal_list = document.querySelector('#meal-list')

// Click event
btn_random.addEventListener('click', function() {
    area_random.classList.remove('hidden'),
    area_searchByIngre.classList.add('hidden'),
    area_searchByName.classList.add('hidden')
})

btn_searchByName.addEventListener('click', function() {
    area_searchByName.classList.remove('hidden'),
    area_searchByIngre.classList.add('hidden'),
    area_random.classList.add('hidden')
})

btn_searchbyIngre.addEventListener('click', function() {
    area_searchByIngre.classList.remove('hidden'),
    area_searchByName.classList.add('hidden'),
    area_random.classList.add('hidden')
})

btn_getRandom.addEventListener('click',
    async function renderRandomMeal() {
        const meal = await callRandomMeal();
        if (meal) renderMeals(meal_list, [meal]);
    }
)

// Search meal by name
var btn_searchByName_action = document.querySelector('#btn-search-name-action')

btn_searchByName_action.addEventListener('click', () => {
    const input_value = document.querySelector('#search-input-name').value.trim()
    if (!input_value) return

    searchMealByName(input_value).then(meals => {
        if (meals) {
            renderMeals(meal_list, meals)
        } else {
            showEmptyResult(`No meal found for ${input_value}.`);
        }
    })
})

// Search meal by ingredient
var btn_searchbyIngre_action = document.querySelector('#btn-search-ingre-action')

btn_searchbyIngre_action.addEventListener('click', () => {
    const input_value = document.querySelector('#search-input-ingre').value.trim()
    if (!input_value) return

    searchMealByIngre(input_value).then(meals => {
        if (meals) {
            renderMeals(meal_list, meals)
        } else {
            showEmptyResult(`No meal found for ingredient named ${input_value}.`);
        }
    })
})

function showEmptyResult(message) {
    const paragraph = document.createElement('p');
    paragraph.className = 'error-message';
    paragraph.textContent = message;
    meal_list.replaceChildren(paragraph);
}

// Meal detail
meal_list.addEventListener('click', (e) => {
    const meal_card = e.target.closest('.meal-card')
    if (!meal_card) return

    const meal_id = meal_card.dataset.id
    showMealDetail(meal_id)
})

async function showMealDetail(meal_id) {
    const meal = await getMealById(meal_id)
    if (!meal) {
        console.log('Cannot find meal detail.')
        return null
    }
    const modal_body = document.querySelector('#modal-body')
    
    renderMealDetail(modal_body, meal);

    document.querySelector('#meal-modal').classList.remove('hidden')
}

var modal_close = document.querySelector('#modal-close').addEventListener('click', () => {
  document.querySelector('#meal-modal').classList.add('hidden');
});

document.querySelector('#meal-modal').addEventListener('click', (e) => {
  if (e.target.id === 'meal-modal') {
    e.target.classList.add('hidden');
  }
});
