export const FALLBACK_FOOD_IMAGE = '/assets/foods/breakfast-banner.jpg';

export const foodImages: Record<string, string> = {
  idli: '/assets/foods/idli.jpg',
  'masala-dosa': '/assets/foods/masala-dosa.jpg',
  'plain-dosa': '/assets/foods/plain-dosa.jpg',
  pongal: '/assets/foods/pongal.jpg',
  'poori-masala': '/assets/foods/poori-masala.jpg',
  upma: '/assets/foods/upma.jpg',
  vada: '/assets/foods/vada.jpg',
  'rava-dosa': '/assets/foods/rava-dosa.jpg',
  puttu: '/assets/foods/puttu.jpg',
  'chapati-kurma': '/assets/foods/chapati-kurma.jpg',
  'south-indian-meals': '/assets/foods/south-indian-meals.jpg',
  'veg-biryani': '/assets/foods/veg-biryani.jpg',
  'chicken-biryani': '/assets/foods/chicken-biryani.jpg',
  'lemon-rice': '/assets/foods/lemon-rice.jpg',
  'curd-rice': '/assets/foods/curd-rice.jpg',
  'tomato-rice': '/assets/foods/tomato-rice.jpg',
  'sambar-rice': '/assets/foods/sambar-rice.jpg',
  parotta: '/assets/foods/parotta.jpg',
  'paneer-chapati': '/assets/foods/paneer-chapati.jpg',
  'dosa-combo': '/assets/foods/masala-dosa.jpg',
  'idli-combo': '/assets/foods/idli.jpg',
  samosa: '/assets/foods/samosa.jpg',
  pakoda: '/assets/foods/pakoda.jpg',
  bajji: '/assets/foods/bajji.jpg',
  sandwich: '/assets/foods/sandwich.jpg',
  fries: '/assets/foods/fries.jpg',
  puffs: '/assets/foods/puffs.jpg',
  cutlet: '/assets/foods/cutlet.jpg',
  'filter-coffee': '/assets/foods/filter-coffee.jpg',
  'masala-tea': '/assets/foods/masala-tea.jpg',
  'lime-juice': '/assets/foods/lime-juice.jpg',
  'badam-milk': '/assets/foods/badam-milk.jpg',
  'fruit-juice': '/assets/foods/fruit-juice.jpg',
  'breakfast-banner': '/assets/foods/breakfast-banner.jpg',
};

export const categoryImages: Record<string, string> = {
  Breakfast: foodImages['masala-dosa'],
  Lunch: foodImages['south-indian-meals'],
  Dinner: foodImages['parotta'],
  Snacks: foodImages['samosa'],
  Beverages: foodImages['filter-coffee'],
  Combos: foodImages['idli'],
  'Rice Bowls': foodImages['veg-biryani'],
};

export function getFoodImage(key?: string): string {
  if (!key) return FALLBACK_FOOD_IMAGE;
  return foodImages[key] || FALLBACK_FOOD_IMAGE;
}
