import {
  Activity,
  Flame,
  Home,
  PhoneCall,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Users,
  Utensils,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CalorieTrackerView } from "./components/CalorieTrackerView";
import { CoachingPanel } from "./components/CoachingPanel";
import {
  CommunityView,
  type CommunityPrefillDraft,
} from "./components/CommunityView";
import { CustomizationPanel } from "./components/CustomizationPanel";
import { GroceryCartView } from "./components/GroceryCartView";
import { LandingPreview } from "./components/LandingPreview";
import { PilotIntro } from "./components/PilotIntro";
import { MealPlanView } from "./components/MealPlanView";
import { MuscleExplorer } from "./components/MuscleExplorer";
import { OnboardingQuiz } from "./components/OnboardingQuiz";
import { ProgressView } from "./components/ProgressView";
import { PilotMascot } from "./components/PilotMascot";
import { buildGroceryList } from "./lib/groceryCart";
import { generateWeeklyPlan } from "./lib/mealGenerator";
import {
  loadPlanLockState,
  lockPlan,
  savePlanLockState,
  unlockPlan,
  type SlotSelection,
} from "./lib/planLock";
import { evaluateTierAccess, TIER_ORDER, TIERS } from "./lib/tiers";
import type { TierId, UserProfile } from "./lib/types";

type AppView =
  | "landing"
  | "quiz"
  | "meals"
  | "calories"
  | "cart"
  | "muscles"
  | "progress"
  | "community"
  | "tiers";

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
  const [planLock, setPlanLock] = useState(() => loadPlanLockState());
  const [rotationOffset, setRotationOffset] = useState(() =>
    planLock.locked ? planLock.rotationOffset : 0
  );

  useEffect(() => {
    savePlanLockState(planLock);
  }, [planLock]);
  const [activeView, setActiveView] = useState<AppView>("landing");
  const [showLaunchIntro, setShowLaunchIntro] = useState(true);
  const [communityPrefill, setCommunityPrefill] =
    useState<CommunityPrefillDraft | null>(null);

  const generatedPlan = useMemo(
    () => generateWeeklyPlan(profile, rotationOffset),
    [profile, rotationOffset]
  );

  // While locked, serve the frozen snapshot so profile/rotation changes can't overwrite the chosen week.
  const plan = planLock.locked && planLock.plan ? planLock.plan : generatedPlan;

  const handleRotateMenu = () => {
    if (planLock.locked) return;
    setRotationOffset((n) => n + 1);
  };

  const handleLockPlan = (slots: SlotSelection) => {
    setPlanLock((prev) =>
      lockPlan(prev, { plan: generatedPlan, rotationOffset, slots })
    );
  };

  const handleUnlockPlan = () => {
    setPlanLock((prev) => unlockPlan(prev));
  };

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

  const openView = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="app-root">
      {/* Soft animated pastel background blobs */}
      <div className="bg-blobs" aria-hidden="true">
        <span className="bg-blob bg-blob-coral" />
        <span className="bg-blob bg-blob-mint" />
        <span className="bg-blob bg-blob-yellow" />
      </div>

      {/* Launch unlock animation — plays on fresh load */}
      {showLaunchIntro && (
        <PilotIntro onComplete={() => setShowLaunchIntro(false)} />
      )}

      {/* Sticky Monochrome HUD Navbar */}
      <header className="hud-nav">
        <div className="container hud-nav-inner">
          <button
            type="button"
            className="brand-mark"
            style={{ background: "none", border: "none", cursor: "pointer" }}
            onClick={() => openView("landing")}
          >
            <span
              className="brand-mascot-tap"
              title="Replay Pilot intro"
              onClick={(e) => {
                e.stopPropagation();
                setShowLaunchIntro(true);
              }}
            >
              <PilotMascot size={40} className="brand-mascot" title="Diet Pilot 0 mascot" />
            </span>
            <span className="brand-wordmark-text">Diet Pilot <span>0</span></span>
          </button>

          <nav className="nav-links" aria-label="Primary Navigation">
            <button
              type="button"
              className={`tier-pill ${activeView === "landing" ? "active" : ""}`}
              onClick={() => openView("landing")}
            >
              <Home size={11} style={{ marginRight: 5, verticalAlign: "-1px" }} />
              Home
            </button>
            <button
              type="button"
              className={`tier-pill ${activeView === "quiz" ? "active" : ""}`}
              onClick={() => openView("quiz")}
            >
              <Sparkles size={11} style={{ marginRight: 5, verticalAlign: "-1px" }} />
              Quiz
            </button>
            <button
              type="button"
              className={`tier-pill ${activeView === "meals" ? "active" : ""}`}
              onClick={() => openView("meals")}
            >
              <Utensils size={11} style={{ marginRight: 5, verticalAlign: "-1px" }} />
              Meals ({plan.meals.length})
            </button>
            <button
              type="button"
              className={`tier-pill ${activeView === "cart" ? "active" : ""}`}
              onClick={() => openView("cart")}
            >
              <ShoppingCart size={11} style={{ marginRight: 5, verticalAlign: "-1px" }} />
              Cart (${groceryList.estimatedTotalUsd.toFixed(0)})
            </button>
            <button
              type="button"
              className={`tier-pill ${activeView === "muscles" ? "active" : ""}`}
              onClick={() => openView("muscles")}
            >
              <Activity size={11} style={{ marginRight: 5, verticalAlign: "-1px" }} />
              Muscle Map
            </button>
            <button
              type="button"
              className={`tier-pill ${activeView === "calories" ? "active" : ""}`}
              onClick={() => openView("calories")}
            >
              <Flame size={11} style={{ marginRight: 5, verticalAlign: "-1px" }} />
              Calories
            </button>
            <button
              type="button"
              className={`tier-pill ${activeView === "progress" ? "active" : ""}`}
              onClick={() => openView("progress")}
            >
              <TrendingUp size={11} style={{ marginRight: 5, verticalAlign: "-1px" }} />
              Progress
            </button>
            <button
              type="button"
              className={`tier-pill ${activeView === "community" ? "active" : ""}`}
              onClick={() => openView("community")}
            >
              <Users size={11} style={{ marginRight: 5, verticalAlign: "-1px" }} />
              Community
            </button>
            <button
              type="button"
              className={`tier-pill ${activeView === "tiers" ? "active" : ""}`}
              onClick={() => openView("tiers")}
            >
              <PhoneCall size={11} style={{ marginRight: 5, verticalAlign: "-1px" }} />
              Coaching
            </button>
          </nav>

          <div className="tier-switcher" role="group" aria-label="Live Tier Switcher">
            <span className="tier-switcher-label">Tier:</span>
            {TIER_ORDER.map((id) => {
              const t = TIERS[id];
              return (
                <button
                  key={id}
                  type="button"
                  className={`tier-pill ${profile.activeTier === id ? "active" : ""}`}
                  onClick={() => handleSelectTier(id)}
                >
                  {t.name}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Default Home View: Exact Monochrome Landing Page Preview */}
      {activeView === "landing" && (
        <LandingPreview
          profile={profile}
          plan={plan}
          onChangeProfile={setProfile}
          onRotateMenu={handleRotateMenu}
          onSelectTier={handleSelectTier}
          onOpenSection={(section) => openView(section)}
        />
      )}

      {/* Interactive Onboarding Quiz View */}
      {activeView === "quiz" && (
        <OnboardingQuiz
          profile={profile}
          onSkipToDashboard={() => openView("meals")}
          onAdoptPlan={(nextProfile) => {
            setProfile(nextProfile);
            openView("meals");
          }}
        />
      )}

      {/* Full Interactive App Workspace Views */}
      {(activeView === "meals" ||
        activeView === "cart" ||
        activeView === "calories" ||
        activeView === "muscles" ||
        activeView === "progress" ||
        activeView === "community" ||
        activeView === "tiers") && (
        <main id="pilot-workspace" className="workspace">
          <div className="container">
            <div
              className={`workspace-layout ${
                activeView === "cart" ? "with-sidebar" : "full-width"
              }`}
            >
              {activeView === "cart" && (
                <CustomizationPanel profile={profile} onChange={setProfile} />
              )}

              <div>
                {activeView === "meals" && (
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
                    onRotateMenu={handleRotateMenu}
                    onOpenCart={() => openView("cart")}
                    planLock={planLock}
                    onLockPlan={handleLockPlan}
                    onUnlockPlan={handleUnlockPlan}
                  />
                )}

                {activeView === "cart" && (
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

                {activeView === "calories" && (
                  <CalorieTrackerView profile={profile} plan={plan} />
                )}

                {activeView === "muscles" && (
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

                {activeView === "progress" && (
                  <ProgressView
                    profile={profile}
                    onShareToCommunity={(draft) => {
                      setCommunityPrefill(draft);
                      openView("community");
                    }}
                  />
                )}

                {activeView === "community" && (
                  <CommunityView
                    prefillDraft={communityPrefill}
                    onConsumePrefill={() => setCommunityPrefill(null)}
                  />
                )}

                {activeView === "tiers" && (
                  <CoachingPanel
                    tierAccess={tierAccess}
                    onSelectTier={handleSelectTier}
                  />
                )}
              </div>
            </div>
          </div>
        </main>
      )}

      <footer className="footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <PilotMascot size={56} className="footer-mascot" title="Diet Pilot 0 mascot" />
            <div>
              <div className="footer-name">Diet Pilot 0</div>
              <div className="footer-tag">Friendly meal plans, tracking &amp; beginner workouts</div>
            </div>
          </div>
          <span className="footer-delivery">Automatic weekly Instacart &amp; DoorDash grocery delivery</span>
          <button type="button" className="replay-intro-btn" onClick={() => setShowLaunchIntro(true)}>
            <Sparkles size={14} /> Replay intro
          </button>
        </div>
      </footer>
    </div>
  );
}
