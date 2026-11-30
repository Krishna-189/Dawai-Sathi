import { useEffect, useState, useSyncExternalStore } from 'react';
import { SCREEN_TEXTS } from './core/texts';
import { dawaiStore } from './store/store';
import { ControlStrip } from './ui/ControlStrip';
import { FamilyScreens } from './ui/FamilyScreens';
import { NavBar } from './ui/NavBar';
import { PatientScreens } from './ui/PatientScreens';
import { Phone } from './ui/Phone';
import { ProfileSheet } from './ui/ProfileSheet';

export function App() {
  const snapshot = useSyncExternalStore(
    (cb) => dawaiStore.subscribe(cb),
    () => dawaiStore.getSnapshot()
  );

  const { state, listeningSide, voiceBanner } = snapshot;
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileNote, setProfileNote] = useState<string | null>(null);
  const [isSmallScreen, setIsSmallScreen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 900 : false
  );

  useEffect(() => {
    function onResize() {
      setIsSmallScreen(window.innerWidth < 900);
    }
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const showPatientPhone =
    !isSmallScreen || state.session.activeVoice === 'patient';
  const showFamilyPhone =
    !isSmallScreen || state.session.activeVoice === 'family';

  const patientHeaderTitle =
    state.patientScreen === 'home'
      ? `Namaste, ${state.profile.patientName}`
      : state.profile.patientName;

  const familyHeaderTitle = state.session.connected
    ? SCREEN_TEXTS.familyStatusTitle(state.profile.patientName)
    : state.profile.familyName;

  const showPatientNav = state.patientScreen !== 'start';
  const showFamilyNav = state.session.connected;

  return (
    <div className="min-h-screen w-full relative overflow-x-hidden bg-gradient-to-b from-bg-top to-bg-bottom text-white flex flex-col items-center justify-center px-4 py-5">
      {/* Soft glowing marigold blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-32 -left-32 w-[420px] h-[420px] rounded-full bg-marigold/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-32 -right-32 w-[460px] h-[460px] rounded-full bg-marigold/10 blur-3xl"
      />

      {/* Title and subtitle */}
      <header className="relative z-10 text-center mb-4 max-w-3xl">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
          {SCREEN_TEXTS.appTitle}
        </h1>
        <p className="text-sm sm:text-base text-white/80 font-medium mt-1">
          {SCREEN_TEXTS.appSubtitle}
        </p>
      </header>

      {/* Main frosted glass panel containing both phones and control strip */}
      <section className="relative z-10 w-full max-w-[960px] rounded-panel bg-white/10 backdrop-blur-xl border border-white/15 shadow-2xl px-5 sm:px-8 pt-5 pb-4 flex flex-col items-center gap-4">
        <div className="w-full flex items-start justify-center gap-6 lg:gap-14 flex-wrap">
          {showPatientPhone ? (
            <Phone
              label={SCREEN_TEXTS.patientPanelLabel(state.profile.patientName)}
              avatarInitial={state.profile.patientName}
              headerTitle={patientHeaderTitle}
              onAvatarClick={() => {
                setProfileNote(null);
                setProfileOpen(true);
              }}
              navBar={
                showPatientNav ? (
                  <NavBar
                    activeTab={state.patientTab}
                    onSelectTab={(tab) => dawaiStore.setPatientTab(tab)}
                    isVoiceActive={state.session.activeVoice === 'patient'}
                    isListening={listeningSide === 'patient'}
                    onMicClick={() => dawaiStore.startListening('patient')}
                  />
                ) : undefined
              }
            >
              <PatientScreens
                state={state}
                voiceBanner={voiceBanner}
                onDismissVoiceBanner={() => dawaiStore.dismissVoiceBanner()}
                onStart={() => dawaiStore.startOnboarding()}
                onSelectPrescription={(id) => dawaiStore.selectPrescription(id)}
                onSelectPhotoPrescription={(ids, url) =>
                  dawaiStore.selectPhotoPrescription(ids, url)
                }
                onBackToParchi={() => dawaiStore.backToParchi()}
                onConfirmMedicine={(ok) => dawaiStore.confirmCurrentMedicine(ok)}
                onReplayVerify={() => dawaiStore.speakCurrentVerifyPrompt()}
                onUpdateDoseTimes={(medId, times) =>
                  dawaiStore.updateMedicineDoseTimes(medId, times)
                }
                onSaveSetup={(profile) => dawaiStore.saveSetup(profile)}
                onGoToHome={() => dawaiStore.goToPatientHome()}
                onMarkTaken={(doseId) => dawaiStore.markTaken(doseId)}
              />
            </Phone>
          ) : null}

          {showFamilyPhone ? (
            <Phone
              label={SCREEN_TEXTS.familyPanelLabel(
                state.profile.familyName,
                state.profile.relation
              )}
              avatarInitial={state.profile.familyName}
              headerTitle={familyHeaderTitle}
              onAvatarClick={() => {
                setProfileNote(null);
                setProfileOpen(true);
              }}
              navBar={
                showFamilyNav ? (
                  <NavBar
                    activeTab={state.familyTab}
                    onSelectTab={(tab) => dawaiStore.setFamilyTab(tab)}
                    isVoiceActive={state.session.activeVoice === 'family'}
                    isListening={listeningSide === 'family'}
                    onMicClick={() => dawaiStore.startListening('family')}
                  />
                ) : undefined
              }
            >
              <FamilyScreens
                state={state}
                onConnect={(code) => dawaiStore.connectFamily(code)}
                onCallMissingMobile={() => {
                  setProfileNote(SCREEN_TEXTS.noMobileNote);
                  setProfileOpen(true);
                }}
                onTalkedClick={() => dawaiStore.recordFamilyTalked()}
              />
            </Phone>
          ) : null}
        </div>

        <ControlStrip
          activeVoice={state.session.activeVoice}
          onToggleVoice={(side) => dawaiStore.setActiveVoice(side)}
          onReset={() => dawaiStore.reset()}
        />
      </section>

      {profileOpen ? (
        <ProfileSheet
          profile={state.profile}
          note={profileNote}
          onSave={(updates) => dawaiStore.updateProfile(updates)}
          onClose={() => {
            setProfileOpen(false);
            setProfileNote(null);
          }}
        />
      ) : null}
    </div>
  );
}
