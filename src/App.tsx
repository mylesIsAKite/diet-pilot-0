import {
  Activity,
  PhoneCall,
  RotateCcw,
  ShoppingCart,
  Sparkles,
  Utensils,
} from "lucide-react";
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
import type { OnboardingAnswers, WellnessProfile } from "./lib/onboarding";
import { evaluateTierAccess, TIER_ORDER, TIERS } from "./lib/tiers";
import type { TierId, UserProfile } from "./lib/types";

type ActiveTab = "meals" | "cart" | "muscles" | "tiers";
type ViewMode = "quiz" | "dashboard";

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
  const [viewMode, setViewMode] = useState<ViewMode>("quiz");
  const [adoptedQuiz, setAdoptedQuiz] = useState<{
    answers: OnboardingAnswers;
    wellness: WellnessProfile;
  } | null>(null);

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
    setViewMode("dashboard");
    window.setTimeout(() => {
      const el = document.getElementById("pilot-workspace");
      el?.scrollIntoView({ behavior: "smooth" });
    }, 40);
  };

  return (
    <div>
      {/* Sticky Monochrome HUD Navbar with Quiz Toggle & Live Tier Switcher */}
      <header className="hud-nav">
        <div className="container hud-nav-inner">
          <a
            href="#"
            className="brand-mark"
            onClick={(e) => {
              e.preventDefault();
              setViewMode("dashboard");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <span className="brand-zero">0</span>
            <span>DIET PILOT 0</span>
          </a>

          <div className="hud-nav-controls">
            <button
              type="button"
              className={`tier-pill ${viewMode === "quiz" ? "active" : ""}`}
              onClick={() => {
                setViewMode(viewMode === "quiz" ? "dashboard" : "quiz");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              {viewMode === "quiz" ? "OPEN DASHBOARD" : "RE-RUN QUIZ"}
            </button>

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
        </div>
      </header>

      {/* Focused BetterMe-style Interactive Onboarding Quiz */}
      {viewMode === "quiz" && (
        <OnboardingQuiz
          profile={profile}
          onSkipToDashboard={() => {
            setViewMode("dashboard");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onAdoptPlan={(nextProfile, answers, wellness) => {
            setProfile(nextProfile);
            setAdoptedQuiz({ answers, wellness });
            setActiveTab("meals");
            setViewMode("dashboard");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      )}

      {/* Full Interactive Dashboard */}
      {viewMode === "dashboard" && (
        <>
          {/* Adopted Protocol Summary Banner after Quiz Completion */}
          {adoptedQuiz && (
            <div className="container" style={{ paddingTop: 20 }}>
              <div className="adopted-banner">
                <div className="adopted-banner-left">
                  <div className="badge badge-solid">
                    <Sparkles size={11} />
                    <span>PROTOCOL CALIBRATED</span>
                  </div>
                  <div className="adopted-banner-text">
                    <strong>
                      {adoptedQuiz.answers.bodyLook.replace("_", " ").toUpperCase()} ·{" "}
                      {adoptedQuiz.answers.pace.toUpperCase()} PACE
                    </strong>
                    <span className="mono">
                      {adoptedQuiz.wellness.workoutSummary} ·{" "}
                      {profile.preferredProvider.toUpperCase()} AUTO-DELIVERY ({profile.mealsPerWeek} MEALS/WK)
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setViewMode("quiz");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  <RotateCcw size={13} />
                  RE-RUN QUIZ
                </button>
              </div>
            </div>
          )}

          {/* Hero & Pricing Showcase */}
          <HeroLanding
            activeTier={profile.activeTier}
            onSelectTier={handleSelectTier}
            onJumpToWorkspace={jumpToWorkspace}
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
                  AUTO-DELIVERY CART (${groceryList.estimatedTotalUsd.toFixed(0)})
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
                  TIERS &amp; COACHING
                </button>
              </nav>

              <div className="workspace-layout">
                <CustomizationPanel profile={profile} onChange={setProfile} />

                <div>
                  {activeTab === "meals" && (
                    <MealPlanView
                      plan={plan}
                      profile={profile}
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
            <span>DIET PILOT 0 // PURE MONOCHROME NUTRITION &amp; TRAINING ENGINE</span>
            <span>LOCAL SELF-HOSTABLE BUILD · AUTOMATIC WEEKLY INSTACART &amp; DOORDASH STUBS READY FOR API KEYS</span>
          </footer>
        </>
      )}
    </div>
  );
}
