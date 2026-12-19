import { Activity, PhoneCall, ShoppingCart, Utensils } from "lucide-react";
import { useMemo, useState } from "react";
import { CoachingPanel } from "./components/CoachingPanel";
import { CustomizationPanel } from "./components/CustomizationPanel";
import { GroceryCartView } from "./components/GroceryCartView";
import { HeroLanding } from "./components/HeroLanding";
import { MealPlanView } from "./components/MealPlanView";
import { MuscleExplorer } from "./components/MuscleExplorer";
import { OnboardingQuiz } from "./components/OnboardingQuiz";
import { buildGroceryList } from "./lib/groceryCart";
import { generateWeeklyPlan } from "./lib/mealGenerator";
import { evaluateTierAccess, TIER_ORDER, TIERS } from "./lib/tiers";
import type { TierId, UserProfile } from "./lib/types";

type ActiveTab = "meals" | "cart" | "muscles" | "tiers";

const INITIAL_PROFILE: UserProfile = {
  weightLbs: 175,
  goal: "muscle_gain",
  pace: "steady",
  dietStyle: "high_protein",
  allergies: [],
  dislikes: [],
  weeklyBudgetUsd: 95,
  cookingSkill: "under_30",
  householdSize: 1,
  spiceTolerance: "medium",
  mealsPerWeek: 10,
  budgetMode: true,
  pantryStaplesOwned: true,
  beginnerMode: true,
  includeWeeklyDessert: true,
  includeOnTheGoSnacks: true,
  preferredProvider: "instacart",
  activeTier: "pro",
};

export function App() {
  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE);
  const [rotationOffset, setRotationOffset] = useState(0);
  const [activeTab, setActiveTab] = useState<ActiveTab>("meals");

  const plan = useMemo(
    () => generateWeeklyPlan(profile, rotationOffset),
    [profile, rotationOffset]
  );

  const groceryList = useMemo(
    () => buildGroceryList(plan, profile),
    [plan, profile]
  );

  const tierAccess = useMemo(
    () => evaluateTierAccess(profile.activeTier, profile.mealsPerWeek),
    [profile.activeTier, profile.mealsPerWeek]
  );

  const handleSelectTier = (tier: TierId) => {
    setProfile((prev) => ({ ...prev, activeTier: tier }));
  };

  const jumpToWorkspace = () => {
    const el = document.getElementById("pilot-workspace");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div>
      {/* Sticky Monochrome HUD Navbar with Live Tier Switcher */}
      <header className="hud-nav">
        <div className="container hud-nav-inner">
          <a href="#" className="brand-mark">
            <span className="brand-zero">0</span>
            <span>DIET PILOT 0</span>
          </a>

          <div className="tier-switcher" role="group" aria-label="Live Tier Switcher">
            <span className="tier-switcher-label">SANDBOX TIER:</span>
            {TIER_ORDER.map((id) => {
              const t = TIERS[id];
              return (
                <button
                  key={id}
                  type="button"
                  className={`tier-pill ${profile.activeTier === id ? "active" : ""}`}
                  onClick={() => handleSelectTier(id)}
                >
                  {t.name.toUpperCase()} {t.priceLabel}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Hero & Pricing Showcase */}
      <HeroLanding
        activeTier={profile.activeTier}
        onSelectTier={handleSelectTier}
        onJumpToWorkspace={jumpToWorkspace}
      />

      {/* Multi-step Interactive Onboarding Quiz */}
      <OnboardingQuiz
        profile={profile}
        onSkipToDashboard={jumpToWorkspace}
        onAdoptPlan={(nextProfile) => {
          setProfile(nextProfile);
          setActiveTab("meals");
          jumpToWorkspace();
        }}
      />

      {/* Main Interactive Workspace */}
      <main id="pilot-workspace" className="workspace">
        <div className="container">
          <nav className="workspace-tabs" aria-label="Workspace Sections">
            <button
              type="button"
              className={`tab-btn ${activeTab === "meals" ? "active" : ""}`}
              onClick={() => setActiveTab("meals")}
            >
              <Utensils size={14} />
              MEAL PLANNER ({plan.meals.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === "cart" ? "active" : ""}`}
              onClick={() => setActiveTab("cart")}
            >
              <ShoppingCart size={14} />
              GROCERY CART (${groceryList.estimatedTotalUsd.toFixed(0)})
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === "muscles" ? "active" : ""}`}
              onClick={() => setActiveTab("muscles")}
            >
              <Activity size={14} />
              MUSCLE MAP
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === "tiers" ? "active" : ""}`}
              onClick={() => setActiveTab("tiers")}
            >
              <PhoneCall size={14} />
              TIERS & COACHING
            </button>
          </nav>

          <div className="workspace-layout">
            <CustomizationPanel profile={profile} onChange={setProfile} />

            <div>
              {activeTab === "meals" && (
                <MealPlanView
                  plan={plan}
                  includeWeeklyDessert={profile.includeWeeklyDessert}
                  includeOnTheGoSnacks={profile.includeOnTheGoSnacks}
                  onToggleDessert={() =>
                    setProfile((prev) => ({
                      ...prev,
                      includeWeeklyDessert: !prev.includeWeeklyDessert,
                    }))
                  }
                  onToggleSnacks={() =>
                    setProfile((prev) => ({
                      ...prev,
                      includeOnTheGoSnacks: !prev.includeOnTheGoSnacks,
                    }))
                  }
                  onRotateMenu={() => setRotationOffset((n) => n + 1)}
                  onOpenCart={() => setActiveTab("cart")}
                />
              )}

              {activeTab === "cart" && (
                <GroceryCartView
                  groceryList={groceryList}
                  profile={profile}
                  tierAccess={tierAccess}
                  onSelectTier={handleSelectTier}
                  onChangeProvider={(preferredProvider) =>
                    setProfile((prev) => ({ ...prev, preferredProvider }))
                  }
                />
              )}

              {activeTab === "muscles" && (
                <MuscleExplorer
                  beginnerMode={profile.beginnerMode}
                  goal={profile.goal}
                  onToggleBeginnerMode={() =>
                    setProfile((prev) => ({
                      ...prev,
                      beginnerMode: !prev.beginnerMode,
                    }))
                  }
                />
              )}

              {activeTab === "tiers" && (
                <CoachingPanel
                  tierAccess={tierAccess}
                  onSelectTier={handleSelectTier}
                />
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="container footer">
        <span>DIET PILOT 0 // PURE MONOCHROME NUTRITION & TRAINING ENGINE</span>
        <span>LOCAL SELF-HOSTABLE BUILD · AUTOMATIC WEEKLY INSTACART & DOORDASH STUBS READY FOR API KEYS</span>
      </footer>
    </div>
  );
}
