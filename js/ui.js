// Get Element
var btn_random = document.querySelector('#btn-random')
var btn_searchByName = document.querySelector('#btn-search-name')
var btn_searchbyIngre = document.querySelector('#btn-search-ingre')
var btn_getRandom = document.querySelector('#btn-get-random')
var area_random = document.querySelector('.random-area')
var area_searchByName = document.querySelector('.search-meal')
var area_searchByIngre = document.querySelector('.search-ingredient')
var meal_list = document.querySelector('#meal-list')

// Render list of meal
function renderMeals(meals) {
    const html = meals.map(meal => `
        <div class="meal-card" data-id="${meal.idMeal}">
            <img class="card-img" src=${meal.strMealThumb} loading="lazy">
            <h3 class="card-title">${meal.strMeal}</h3>
            <p class="meal-categ">${meal.strCategory}</p>
            <p class="meal-area">${meal.strArea}</p>
        </div>
    `).join('')
    meal_list.innerHTML = html
}

function renderMealsByIngre(meals) {
    const html = meals.map(meal => `
        <div class="meal-card" data-id="${meal.idMeal}">
            <img class="card-img" src=${meal.strMealThumb} loading="lazy">
            <h3 class="card-title">${meal.strMeal}</h3>
        </div>
    `).join('')
    meal_list.innerHTML = html
}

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
        meal_list.innerHTML =
        `<div class="meal-card" data-id="${meal.idMeal}">
            <img class="card-img" src=${meal.strMealThumb} loading="lazy">
            <h3 class="card-title">${meal.strMeal}</h3>
            <p class="meal-categ">${meal.strCategory}</p>
            <p class="meal-area">${meal.strArea}</p>
        </div>`
    }
)

// Search meal by name
var btn_searchByName_action = document.querySelector('#btn-search-name-action')

btn_searchByName_action.addEventListener('click', () => {
    const input_value = document.querySelector('#search-input-name').value.trim()
    if (!input_value) return

    searchMealByName(input_value).then(meals => {
        if (meals) {
            renderMeals(meals)
        } else {
            meal_list.innerHTML = `<p class="error-message">No meal found for ${input_value}.`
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
            renderMealsByIngre(meals)
        } else {
            meal_list.innerHTML = `<p class="error-message">No meal found for ingredient named ${input_value}.`
        }
    })
})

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
    
    // Get ingredients
    const ingredients = []
    for (let i = 1; i <= 20; i++) {
        const ingredient = meal[`strIngredient${i}`]
        const measure = meal[`strMeasure${i}`]
        if (ingredient) 
            ingredients.push(`${measure} - ${ingredient}`)
    }

    // Insert HTML
    const html = `
    <h2 id="meal-name">${meal.strMeal}</h2>
    ${meal.strTags ? `<p id="meal-tags">${meal.strTags}</p>` : ''}
    ${meal.strCategory ? `<p id="meal-category">${meal.strCategory}</p>` : ''}
    ${meal.strArea ? `<p id="meal-area">${meal.strArea}</p>` : ''}
    <img src="${meal.strMealThumb}" alt="${meal.strMeal}" style="width:100%; border-radius:10px">
    ${meal.strYoutube ? `
    <h3>Youtube</h3>
    <div class="video-wrapper">
        <iframe
            src="https://www.youtube.com/embed/${meal.strYoutube.split('v=')[1]}" 
            allowfullscreen>
        </iframe>
    </div>` : ''}
    <h3>Ingredients</h3>
    <ul>${ingredients.map(ingre => `<li>${ingre}</li>`).join('')}</ul>
    <h3>Instructions</h3>
    <p id="meal-instructions">${meal.strInstructions}</p>
    `
    
    modal_body.innerHTML = html;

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
