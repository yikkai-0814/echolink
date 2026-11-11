/**
 * Receptive Learning Engine (Proposal Module 1).
 *
 * Runs ONE session of any activity plug-in:
 *   1. plan    activity.buildQuestions(...)        (5 questions by default)
 *   2. preload every image + sound of the session  (Performance: no loading
 *              once the child starts tapping)
 *   3. run     show activity.Component for each question, play its prompt,
 *              save every answer immediately (recordWriter)
 *   4. finish  save the session end, show the "All done" screen
 *
 * The engine never imports a specific activity: it gets one from the registry
 * by id (?activity=picture-matching is the default).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useProfile } from '../../app/ProfileProvider';
import { useChildLayout } from '../../app/childLayout';
import { audioService } from '../../services/audioService';
import { preloadImages } from '../../services/imagePreloader';
import { saveRecord, flushRecords } from '../../services/recordWriter';
import { uuid } from '../../services/uuid';
import type { UnitData } from '../../services/childBundle';
import { CalmButton } from '../../components/CalmButton';
import { HoldButton } from '../../components/HoldButton';
import { ProgressBar } from '../../components/ProgressBar';
import { HomeIcon, ReplayIcon, SpeakerIcon } from '../../components/icons';
import { ChildTopBar } from '../../components/ChildTopBar';
import { StarTray } from '../rewards/StarTray';
import { AllDone } from '../rewards/AllDone';
import { celebrate } from '../rewards/celebrate';
import { SESSION_COMPLETE_BONUS } from '../rewards/starRules';
import { DEFAULT_ACTIVITY_ID, getActivity } from './activityRegistry';
import { splitPrompt } from './promptHighlight';
import type { ActivityPlugin, QuestionProps, QuestionResult } from './activityTypes';

/** Proposal: "Each session has a fixed number of questions (default 5)". */
export const SESSION_LENGTH = 5;

export function LearningEngine() {
  const { unitId = '' } = useParams();
  const [params] = useSearchParams();
  const { bundle } = useProfile();
  const unit = bundle.units.find((u) => u.id === unitId);
  const activity = getActivity(params.get('activity') ?? DEFAULT_ACTIVITY_ID);

  // Only assigned units can be opened (the bundle only contains those).
  if (!unit || !activity) return <Navigate to="/child" replace />;
  return <Session key={`${unit.id}:${activity.id}`} unit={unit} activity={activity} />;
}

type Phase = 'preparing' | 'ready' | 'running' | 'done';

function Session({ unit, activity }: { unit: UnitData; activity: ActivityPlugin }) {
  const navigate = useNavigate();
  const { bundle, refresh } = useProfile();
  const { layout } = useChildLayout();
  const { settings, phrases } = bundle;
  const lang = settings.language;

  // 1. Plan once per session.
  const [plan] = useState(() => {
    const scripted = bundle.scriptedPlans.find((p) => p.unitId === unit.id) ?? null;
    const questions = activity.buildQuestions({
      cards: unit.cards,
      settings,
      questionCount: SESSION_LENGTH,
      scriptedPlan: scripted?.questions ?? null,
      random: Math.random,
    });
    return { questions, scriptedPlanId: scripted?.id ?? null };
  });
  const { questions } = plan;

  const sessionId = useRef(uuid());
  const startedAt = useRef('');
  const keepImages = useRef<HTMLImageElement[]>([]);
  const [phase, setPhase] = useState<Phase>('preparing');
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const [stars, setStars] = useState(0);
  const trayRef = useRef<HTMLDivElement>(null);
  /**
   * Response time is measured from when the question's prompt STARTS playing
   * to the first tap. (Measuring from the prompt's end would give 0 ms or
   * negative values when a child taps while the prompt is still playing.)
   */
  const questionStartedAt = useRef<number>(0);

  const sessionPayload = useCallback(
    (endedAt: string | null) => ({
      unitId: unit.id,
      activityId: activity.id,
      startedAt: startedAt.current,
      endedAt,
      questionCount: questions.length,
      scriptedPlanId: plan.scriptedPlanId,
    }),
    [unit.id, activity.id, questions.length, plan.scriptedPlanId],
  );

  const begin = useCallback(() => {
    startedAt.current = new Date().toISOString();
    saveRecord({ id: sessionId.current, type: 'session', payload: sessionPayload(null) });
    setPhase('running');
  }, [sessionPayload]);

  // 2. Preload everything the session needs, then start. Runs once per
  // session (the bundle refreshing later must not restart it).
  const prepared = useRef(false);
  useEffect(() => {
    if (prepared.current) return;
    let cancelled = false;
    (async () => {
      const assets = questions.map((q) => activity.assetsFor(q));
      const [images] = await Promise.all([
        preloadImages(assets.flatMap((a) => a.images)),
        audioService.preload([...assets.flatMap((a) => a.audio), ...Object.values(phrases).map((p) => p.audioUrl)]),
      ]);
      if (cancelled) return;
      prepared.current = true;
      keepImages.current = images;
      // Browsers only allow sound after a tap. If the Learn tap didn't unlock
      // audio (e.g. page was reloaded), ask for one "Start" tap first.
      if (audioService.isUnlocked()) begin();
      else setPhase('ready');
    })();
    return () => {
      cancelled = true;
    };
  }, [questions, activity, phrases, begin]);

  // 3. Prompts.
  const playPrompt = useCallback(() => {
    const q = questions[indexRef.current];
    return audioService.say(activity.promptFor(q), lang);
  }, [questions, activity, lang]);

  const playPhrase = useCallback(
    (key: string) => {
      const phrase = phrases[key];
      return phrase ? audioService.say({ url: phrase.audioUrl, text: phrase.text }, lang) : Promise.resolve();
    },
    [phrases, lang],
  );

  // Play the prompt when each question appears.
  useEffect(() => {
    if (phase !== 'running') return;
    questionStartedAt.current = performance.now();
    void playPrompt();
  }, [phase, index, playPrompt]);

  const finish = useCallback(() => {
    setStars((s) => s + SESSION_COMPLETE_BONUS);
    saveRecord({ id: sessionId.current, type: 'session', payload: sessionPayload(new Date().toISOString()) });
    setPhase('done');
    // After the upload, reload the bundle (e.g. a scripted demo plan is used up).
    void flushRecords().then(refresh);
  }, [sessionPayload, refresh]);

  const onAnswered = useCallback(
    (result: QuestionResult) => {
      saveRecord({
        id: uuid(),
        type: 'attempt',
        payload: { sessionId: sessionId.current, ...result, createdAt: new Date().toISOString() },
      });
      const next = indexRef.current + 1;
      if (next < questions.length) {
        indexRef.current = next;
        setIndex(next);
      } else {
        finish();
      }
    },
    [questions.length, finish],
  );

  const questionProps: Omit<QuestionProps<unknown>, 'question'> = useMemo(
    () => ({
      settings,
      playPrompt,
      playPhrase,
      msSincePrompt: () => performance.now() - questionStartedAt.current,
      onAnswered,
      // The star floats from the card to the counter, which counts it on arrival.
      onStar: (from?: Element | null) => celebrate({ from, to: trayRef.current, onCount: () => setStars((s) => s + 1) }),
    }),
    [settings, playPrompt, playPhrase, onAnswered],
  );

  const goHome = useCallback(() => {
    audioService.stopVoice();
    navigate('/child');
  }, [navigate]);

  const speakAllDone = useCallback(() => void playPhrase('all_done'), [playPhrase]);

  // ------------------------------------------------------------------ views
  // Every view has the child top bar; the "hold for home" button is always
  // in the same corner.

  // Talk is reached from the home screen only (no shortcut here), so a
  // session can't be left by an accidental tap.
  const homeButton = <HoldButton onHold={goHome} label="Hold for home" hint="Hold to go home" icon={<HomeIcon className="h-6 w-6" />} />;

  if (questions.length === 0) {
    return (
      <Screen top={<ChildTopBar start={homeButton} />}>
        <p className="text-3xl font-bold">There are no cards in this lesson yet.</p>
      </Screen>
    );
  }

  if (phase === 'done') return <AllDone stars={stars} onHome={goHome} speak={speakAllDone} top={<ChildTopBar start={homeButton} />} />;

  if (phase === 'preparing') {
    return (
      <Screen top={<ChildTopBar start={homeButton} />}>
        <p className="text-3xl font-bold text-calm-muted">Getting ready…</p>
      </Screen>
    );
  }

  if (phase === 'ready') {
    return (
      <Screen top={<ChildTopBar start={homeButton} />}>
        <CalmButton
          variant="soft"
          className="h-44 w-72 rounded-big! bg-calm-mint! text-5xl! font-extrabold! stacked:h-36 stacked:w-60 compact:h-28 compact:w-60 compact:text-4xl!"
          onTap={() => {
            audioService.unlock();
            begin();
          }}
        >
          Start
        </CalmButton>
      </Screen>
    );
  }

  const Activity = activity.Component;
  const task = Math.min(index + 1, questions.length);
  const progress = (
    <div className="flex w-full max-w-sm items-center gap-4 stacked:max-w-none stacked:gap-3 compact:gap-3">
      <ProgressBar total={questions.length} done={index} />
      <span className="shrink-0 text-2xl font-extrabold tabular-nums stacked:text-lg compact:text-lg">
        Task {task} of {questions.length}
      </span>
    </div>
  );
  // Portrait phone: progress and this session's stars get their own row
  // under the top bar; elsewhere they sit in the top bar / beside the prompt.
  const stacked = layout === 'stacked';
  return (
    <div className="flex h-full flex-col">
      <ChildTopBar start={homeButton} center={stacked ? undefined : progress} />
      {stacked && (
        <div className="child-gutter flex shrink-0 items-center gap-3 pb-2">
          {progress}
          <StarTray count={stars} trayRef={trayRef} />
        </div>
      )}

      {/* Prompt panel: what to find, and a big Replay button (labelled, or an icon on a phone). Fixed height per screen size. */}
      <section className="child-gutter mx-auto flex w-full max-w-5xl shrink-0 items-center gap-4 compact:gap-3">
        <div className="flex h-24 min-w-0 flex-1 items-center gap-4 rounded-big bg-calm-butter/70 px-6 py-3 stacked:h-20 stacked:gap-2 stacked:px-3 stacked:py-2 compact:h-16 compact:gap-3 compact:px-4 compact:py-0">
          <SpeakerIcon className="h-12 w-12 shrink-0 stacked:h-8 stacked:w-8 compact:h-9 compact:w-9" />
          {/* The prompt as text only when the child's labels are on. Up to two lines on a phone. */}
          <p className="min-w-0 flex-1 truncate text-[clamp(1.75rem,3.2vw,2.25rem)] font-extrabold stacked:line-clamp-2 stacked:text-[clamp(1.25rem,6vw,1.5rem)] stacked:leading-tight stacked:whitespace-normal compact:text-[clamp(1.125rem,3.5vw,1.5rem)]">
            {settings.labelsOn ? <PromptText activity={activity} question={questions[index]} /> : ''}
          </p>
          <CalmButton
            variant="soft"
            onTap={() => void playPrompt()}
            label="Replay"
            // Below 1024 px a round icon button (still 64 px+), so the prompt has room.
            className="flex h-18 shrink-0 items-center justify-center gap-3 rounded-full! bg-calm-surface! px-7! text-2xl! font-extrabold! max-lg:w-18 max-lg:px-0! stacked:h-16 stacked:w-16 compact:h-16 compact:w-16 compact:px-0!"
          >
            <ReplayIcon className="h-9 w-9" />
            <span className="max-lg:sr-only compact:sr-only">Replay</span>
          </CalmButton>
        </div>
        {!stacked && <StarTray count={stars} trayRef={trayRef} />}
      </section>

      {/* A size container: the activity sizes its cards from the space left here. */}
      <main className="child-gutter child-bottom flex min-h-0 flex-1 items-center justify-center pt-6 [container-type:size] stacked:pt-3 compact:pt-2">
        <Activity key={index} question={questions[index]} {...questionProps} />
      </main>
    </div>
  );
}

/**
 * "Find the papaya" with the target word highlighted: the calm accent blue
 * (4.7:1 on the prompt panel), heavier weight and a soft underline, so it
 * never relies on colour alone. Same font size as the rest of the prompt,
 * and the underline takes no space, so nothing moves.
 */
function PromptText<Q>({ activity, question }: { activity: ActivityPlugin<Q>; question: Q }) {
  const { text } = activity.promptFor(question);
  const parts = splitPrompt(text, activity.promptWord?.(question));
  if (!parts) return <>{text}</>;
  const [before, word, after] = parts;
  return (
    <>
      {before}
      <span className="font-black text-calm-accent underline decoration-calm-accent/40 decoration-[0.12em] underline-offset-[0.18em]">{word}</span>
      {after}
    </>
  );
}

function Screen({ top, children }: { top: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex h-full flex-col">
      {top}
      <div className="child-gutter flex flex-1 flex-col items-center justify-center gap-6">{children}</div>
    </div>
  );
}
