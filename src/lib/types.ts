export type Goal =
  | "weight_loss"
  | "muscle_gain"
  | "powerlifting"
  | "frail_injured"
  | "stay_active"
  | "calisthenics";

export type Pace = "gentle" | "steady" | "aggressive";

export type DietStyle =
  | "standard"
  | "high_protein"
  | "keto"
  | "vegetarian"
  | "vegan"
  | "pescatarian"
  | "halal"
  | "kosher";

export type Allergy = "dairy" | "gluten" | "nuts" | "shellfish" | "soy";

export type CookingSkill = "no_cook" | "under_15" | "under_30" | "batch_prep";

export type SpiceTolerance = "none" | "mild" | "medium" | "hot";

export type DeliveryProvider = "instacart" | "doordash";

export type TierId = "free" | "pro" | "bulk" | "premium";

export type MealFormat = "bowl" | "wrap" | "sheet_pan";

export type Aisle =
  | "Meat & Seafood"
  | "Produce"
  | "Grains & Bakery"
  | "Sauces & Pantry"
  | "Healthy Desserts"
  | "On-the-Go Snacks";

export interface UserProfile {
  weightLbs: number;
  goal: Goal;
  pace: Pace;
  dietStyle: DietStyle;
  allergies: Allergy[];
  dislikes: string[];
  weeklyBudgetUsd: number;
  cookingSkill: CookingSkill;
  householdSize: number;
  spiceTolerance: SpiceTolerance;
  mealsPerWeek: number;
  budgetMode: boolean;
  pantryStaplesOwned: boolean;
  beginnerMode: boolean;
  includeWeeklyDessert: boolean;
  includeOnTheGoSnacks: boolean;
  preferredProvider: DeliveryProvider;
  activeTier: TierId;
}

export interface MacroTargets {
  dailyCalories: number;
  dailyProteinG: number;
  dailyCarbsG: number;
  dailyFatG: number;
  perMealCalories: number;
  perMealProteinG: number;
  perMealCarbsG: number;
  perMealFatG: number;
}

export interface IngredientItem {
  id: string;
  name: string;
  category: "protein" | "veggie" | "carb" | "sauce";
  aisle: Aisle;
  /** Macros per 100g edible portion */
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  /** Estimated retail cost per 100g in USD */
  costPer100gUsd: number;
  allergens: Allergy[];
  /** Diet styles this ingredient is compatible with */
  diets: DietStyle[];
  spiceLevel: SpiceTolerance;
  /** Minimum prep skill level supported */
  noCookFriendly: boolean;
  isPantryStaple: boolean;
  unitLabel: string;
}

export interface PortionedIngredient {
  item: IngredientItem;
  grams: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface GeneratedMeal {
  id: string;
  dayIndex: number;
  mealSlotLabel: string;
  title: string;
  format: MealFormat;
  formatLabel: string;
  protein: PortionedIngredient;
  veggie: PortionedIngredient;
  carb: PortionedIngredient;
  sauce: PortionedIngredient;
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  estimatedCostPerServingUsd: number;
  prepMinutes: number;
}

export interface BasketSummary {
  mode: "budget" | "variety";
  proteinsUsed: string[];
  veggiesUsed: string[];
  carbsUsed: string[];
  saucesUsed: string[];
  uniqueIngredientCount: number;
}

export interface WeeklyPlanResult {
  macros: MacroTargets;
  rawBaseVariations: number;
  rawFormatVariations: number;
  filteredBaseVariations: number;
  filteredFormatVariations: number;
  basketSummary: BasketSummary;
  meals: GeneratedMeal[];
  weeklyDessert: WeeklyDessert | null;
  weeklySnacks: WeeklySnack[];
  warnings: string[];
}

export interface GroceryItem {
  ingredientId: string;
  name: string;
  aisle: Aisle;
  totalGrams: number;
  displayQuantity: string;
  estimatedCostUsd: number;
  skippedAsPantryStaple: boolean;
}

export interface GroceryListResult {
  items: GroceryItem[];
  byAisle: Record<Aisle, GroceryItem[]>;
  activeItemCount: number;
  skippedPantryCount: number;
  estimatedTotalUsd: number;
  estimatedCostPerMealUsd: number;
  weeklyBudgetUsd: number;
  withinBudget: boolean;
  overBudgetByUsd: number;
  householdSize: number;
  totalServings: number;
}

export interface InstacartLineItem {
  name: string;
  quantity: number;
  unit: string;
  display_text: string;
}

export interface InstacartWeeklyDelivery {
  provider: "instacart";
  endpoint: string;
  method: "POST";
  authHeaderNote: string;
  payload: {
    title: string;
    link_type: "shopping_list";
    instructions: string[];
    line_items: InstacartLineItem[];
    landing_page_configuration: {
      partner_linkback_url: string;
      enable_pantry_items: boolean;
    };
  };
  storeUrl: string;
}

export interface WeeklyDessert {
  id: string;
  name: string;
  description: string;
  servingLabel: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  estimatedCostPerServingUsd: number;
  allergens: Allergy[];
  diets: DietStyle[];
  groceryItemName: string;
  gramsPerServing: number;
}

export type SnackKind = "grab_and_go" | "make_and_take";

export interface WeeklySnack {
  id: string;
  name: string;
  kind: SnackKind;
  description: string;
  servingLabel: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  estimatedCostPerServingUsd: number;
  allergens: Allergy[];
  diets: DietStyle[];
  groceryItemName: string;
  gramsPerServing: number;
}

export interface DoorDashWeeklyDelivery {
  provider: "doordash";
  endpoint: string;
  method: "POST";
  authHeaderNote: string;
  payload: {
    orderName: string;
    deliveryCadence: "AUTOMATIC_WEEKLY";
    autoOrderEnabled: boolean;
    servingsMultiplier: number;
    items: {
      query: string;
      quantityGrams: number;
      displayQuantity: string;
      estimatedUsd: number;
    }[];
    estimatedSubtotalUsd: number;
  };
  storeUrl: string;
}

export interface TierDefinition {
  id: TierId;
  name: string;
  subtitle: string;
  priceLabel: string;
  monthlyPriceUsd: number;
  maxMealsPerWeek: number;
  includesGroceryOrdering: boolean;
  includesAdvancedCustomization: boolean;
  includesCoaching: boolean;
  coachingCadenceLabel: string | null;
  highlights: string[];
  upsellTrigger: string;
}

export interface TierAccessEvaluation {
  activeTier: TierId;
  mealsPerWeek: number;
  canUseGroceryCart: boolean;
  canOrderSelectedMeals: boolean;
  canUseAdvancedCustomization: boolean;
  hasCoaching: boolean;
  coachingCadence: string | null;
  requiresBulkUpgrade: boolean;
  recommendedTier: TierId;
  effectiveMonthlyPriceUsd: number;
  upsellReason: string | null;
}

export type MuscleGroupId =
  | "chest"
  | "back"
  | "shoulders"
  | "biceps"
  | "triceps"
  | "quads"
  | "hamstrings"
  | "glutes"
  | "calves"
  | "abs"
  | "forearms";

export type ExerciseEquipment =
  | "Barbell"
  | "Dumbbell"
  | "Cable"
  | "Machine"
  | "Bodyweight";

export type ExerciseDifficulty = "Beginner" | "Intermediate" | "Advanced";

export interface LibraryExercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroupId;
  equipment: ExerciseEquipment;
  difficulty: ExerciseDifficulty;
  defaultSets: number;
  defaultReps: string;
  formCue: string;
  beginnerNote?: string;
}

export interface MuscleGroupData {
  id: MuscleGroupId;
  label: string;
  region: "Upper Push" | "Upper Pull" | "Arms" | "Lower Body" | "Core";
  beginnerNote: string;
  exercises: LibraryExercise[];
}
