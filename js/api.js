BASE_URL = 'https://www.themealdb.com/api/json/v1/1'

// Get random meal
async function callRandomMeal() {
  try {
    const response = await fetch(`${BASE_URL}/random.php`);
    const data = await response.json();
    return data.meals[0];
  } catch (error) {
    console.log(`Something went wrong: ${error}`);
    return null
  }
}

// Get meal by name
async function searchMealByName(mealName) {
  try {
    const respone = await fetch(`${BASE_URL}/search.php?s=${mealName}`)
    const data = await respone.json()
    return data.meals
  } catch (error) {
    console.log(`Error when search meal: ${error}`)
    return null
  }
}

// Get meal by ingredient
async function searchMealByIngre(ingredient) {
  try {
    const respone = await fetch(`${BASE_URL}/filter.php?i=${ingredient}`)
    const data = await respone.json()
    return data.meals
  } catch(error) {
    console.log(`Error when search by ingredient: ${error}`)
    return null
  }
}

// Get meal by id
async function getMealById(meal_id) {
  try {
    const respone = await fetch(`${BASE_URL}/lookup.php?i=${meal_id}`)
    const data = await respone.json()
    if (!data.meals) return null
    return data.meals[0]
  } catch (error) {
    console.log('Something went wrong.')
    return null
  }
}