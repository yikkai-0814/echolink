/**
 * Receptive Learning Engine (Proposal Module 1).
 *
 * Runs ONE session of any activity plug-in:
 *   1. plan    activity.buildQuestions(...)        (5 questions by default)
 *   2. preload every image + sound of the session  (Performance: no loading
 *              once the child starts tapping). Home, stars and speaker are
 *              already in place; the first question fades in between them
 *   3. run     show activity.Component for each question, play its prompt,
 *              save every answer immediately (recordWriter), then wait for
 *              the child to tap Next
 *   4. finish  the session end is saved with the last answer; "All done"
 *              opens the last screen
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
import { OfflineChip } from '../../components/OfflineNotice';
import { HoldButton } from '../../components/HoldButton';
import { HomeIcon, NextIcon, SpeakerIcon } from '../../components/icons';
import { useCalmTap } from '../../components/useCalmTap';
import { ChildTopBar } from '../../components/ChildTopBar';
import { StarRow } from '../rewards/StarRow';
import { AllDone } from '../rewards/AllDone';
import { celebrate } from '../rewards/celebrate';
import { SESSION_COMPLETE_BONUS } from '../rewards/starRules';
import { DEFAULT_ACTIVITY_ID, getActivity } from './activityRegistry';
import type { ActivityPlugin, QuestionProps, QuestionResult } from './activityTypes';

/** Proposal: "Each session has a fixed number of questions (default 5)". */
export const SESSION_LENGTH = 5;
/** A bundle stored on the tablet before levels existed: play as before (similar pictures). */
const LEVEL_BEFORE_LEVELS = 2;
/** The word is said after the chime, while the card turns over. */
const SAY_ANSWER_AFTER_MS = 650;
/** Time to look at the new cards before the question is said: longer when the page has just opened. */
const FIRST_QUESTION_AFTER_MS = 1200;
const NEXT_QUESTION_AFTER_MS = 700;

export function LearningEngine() {
  const { unitId = '' } = useParams();
  const [params] = useSearchParams();
  const { bundle } = useProfile();
  const unit = bundle.units.find((u) => u.id === unitId);
  const activity = getActivity(params.get('activity') ?? DEFAULT_ACTIVITY_ID);

  // Only assigned units can be opened (the bundle only contains those).
  if (!unit || !activity || activity.area === 'numbers') return <Navigate to="/child" replace />;
  return <Session key={`${unit.id}:${activity.id}`} unit={unit} activity={activity} />;
}

/** Numbers: the same engine without a unit. */
export function NumbersSession() {
  const activity = getActivity('numbers');
  return activity ? <Session unit={null} activity={activity} /> : <Navigate to="/child" replace />;
}

type Phase = 'preparing' | 'ready' | 'running' | 'done';

function Session({ unit, activity }: { unit: UnitData | null; activity: ActivityPlugin }) {
  const navigate = useNavigate();
  const { bundle, refresh } = useProfile();
  const { phrases } = bundle;

  // 1. Plan once per session. The settings are kept too: a bundle that arrives
  // later must not change the cards in the middle of a question.
  const [plan] = useState(() => {
    const { settings } = bundle;
    const level = unit ? (settings.learnLevel ?? LEVEL_BEFORE_LEVELS) : (settings.numbersLevel ?? 1);
    // The demo script is for level 2; at level 1 it stays unused.
    const scripted = unit && level > 1 ? (bundle.scriptedPlans.find((p) => p.unitId === unit.id) ?? null) : null;
    const questions = activity.buildQuestions({
      cards: unit?.cards ?? [],
      otherCards: [...bundle.units.filter((u) => u.id !== unit?.id).flatMap((u) => u.cards), ...(bundle.contrastCards ?? [])],
      level,
      settings,
      questionCount: SESSION_LENGTH,
      scriptedPlan: scripted?.questions ?? null,
      random: Math.random,
    });
    return { questions, settings, level, scriptedPlanId: scripted?.id ?? null };
  });
  const { questions, settings } = plan;
  const lang = settings.language;

  const sessionId = useRef(uuid());
  const startedAt = useRef('');
  const keepImages = useRef<HTMLImageElement[]>([]);
  const [phase, setPhase] = useState<Phase>('preparing');
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const [stars, setStars] = useState(0);
  const [answered, setAnswered] = useState(false);
  const { layout, width, height } = useChildLayout();
  const answerTimer = useRef<number | undefined>(undefined);
  const starRowRef = useRef<HTMLDivElement>(null);
  /**
   * Response time is measured from when the question's prompt STARTS playing
   * to the first tap. (Measuring from the prompt's end would give 0 ms or
   * negative values when a child taps while the prompt is still playing.)
   * Before the prompt: from when the question appeared.
   */
  const questionStartedAt = useRef<number>(0);

  const sessionPayload = useCallback(
    (endedAt: string | null) => ({
      area: activity.area ?? 'learn',
      level: plan.level,
      unitId: unit?.id ?? null,
      activityId: activity.id,
      startedAt: startedAt.current,
      endedAt,
      questionCount: questions.length,
      scriptedPlanId: plan.scriptedPlanId,
    }),
    [unit?.id, activity, questions.length, plan.level, plan.scriptedPlanId],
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
      const assets = questions.map((q) => activity.assetsFor(q, lang));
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
  }, [questions, activity, phrases, lang, begin]);

  // 3. Prompts.
  const playPrompt = useCallback(() => {
    const q = questions[indexRef.current];
    return audioService.say(activity.promptFor(q, lang), lang);
  }, [questions, activity, lang]);

  const playPhrase = useCallback(
    (key: string) => {
      const phrase = phrases[key];
      return phrase ? audioService.say({ url: phrase.audioUrl, text: phrase.text }, lang) : Promise.resolve();
    },
    [phrases, lang],
  );

  // Say each question a moment after it appears, not in the same instant.
  useEffect(() => {
    if (phase !== 'running') return;
    questionStartedAt.current = performance.now();
    audioService.stopVoice(); // the word of the last question
    const { turn } = audioService;
    const timer = window.setTimeout(
      () => {
        // The child was faster (a card, the speaker, counting): don't talk over it.
        if (audioService.turn !== turn) return;
        questionStartedAt.current = performance.now();
        void playPrompt();
      },
      index === 0 ? FIRST_QUESTION_AFTER_MS : NEXT_QUESTION_AFTER_MS,
    );
    return () => window.clearTimeout(timer);
  }, [phase, index, playPrompt]);

  useEffect(() => () => window.clearTimeout(answerTimer.current), []);

  /** The green button: the next question, or the last screen. */
  const next = useCallback(() => {
    window.clearTimeout(answerTimer.current);
    if (indexRef.current + 1 < questions.length) {
      indexRef.current += 1;
      setAnswered(false);
      setIndex(indexRef.current);
      return;
    }
    setStars((s) => s + SESSION_COMPLETE_BONUS);
    setPhase('done');
    // After the upload, reload the bundle (e.g. a scripted demo plan is used up).
    void flushRecords().then(refresh);
  }, [questions.length, refresh]);

  const onAnswered = useCallback(
    (result: QuestionResult) => {
      saveRecord({
        id: uuid(),
        type: 'attempt',
        payload: { sessionId: sessionId.current, ...result, createdAt: new Date().toISOString() },
      });
      // The last answer ends the session, even if nobody taps "All done".
      if (indexRef.current + 1 === questions.length) {
        saveRecord({ id: sessionId.current, type: 'session', payload: sessionPayload(new Date().toISOString()) });
      }
      setAnswered(true);
      const word = activity.answerFor?.(questions[indexRef.current], lang);
      if (word) answerTimer.current = window.setTimeout(() => void audioService.say(word, lang), SAY_ANSWER_AFTER_MS);
    },
    [questions, activity, lang, sessionPayload],
  );

  const questionProps: Omit<QuestionProps<unknown>, 'question'> = useMemo(
    () => ({
      settings,
      playPrompt,
      playPhrase,
      msSincePrompt: () => performance.now() - questionStartedAt.current,
      onAnswered,
      // The star floats from the card to its place in the row, which fills on arrival.
      onStar: (from?: Element | null) =>
        celebrate({ from, to: starRowRef.current?.children[indexRef.current], onCount: () => setStars((s) => s + 1) }),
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
  const homeButton = <HoldButton round onHold={goHome} label="Hold for home" hint="Hold to go home" icon={<HomeIcon className="size-9 stacked:size-7 compact:size-7" />} />;

  if (questions.length === 0) {
    return (
      <Screen top={<ChildTopBar start={homeButton} />}>
        <p className="text-3xl font-bold">There are no cards in this lesson yet.</p>
      </Screen>
    );
  }

  if (phase === 'done') return <AllDone name={bundle.student.name} meadow={bundle.settings.backgroundPictures !== false} stars={stars} onHome={goHome} speak={speakAllDone} />;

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
  const last = index + 1 === questions.length;
  // Pictures to count on a landscape tablet: speaker left, Next right (as on a landscape phone).
  const beside = layout === 'wide' && width > height && Boolean(activity.needsHeight?.(questions));
  return (
    <div className="flex h-full flex-col">
      <header className="child-gutter safe-top grid h-28 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 stacked:h-20 compact:h-[4.5rem]">
        <div>{homeButton}</div>
        <StarRow total={questions.length} earned={stars} rowRef={starRowRef} />
        <OfflineChip className="justify-self-end" />
      </header>

      {/*
        Speaker, cards, Next: one under the other, or side by side on a landscape
        phone and where the activity needs the height. Next has its place from the start, so nothing moves when it appears.
      */}
      <div
        className={`child-gutter child-bottom grid min-h-0 flex-1 justify-items-center gap-[clamp(0.5rem,2.4vh,1.25rem)] ${
          beside ? 'grid-cols-[9.5rem_minmax(0,1fr)_9.5rem] grid-rows-1 items-center' : 'grid-rows-[auto_minmax(0,1fr)_auto]'
        } compact:grid-cols-[auto_minmax(0,1fr)_auto] compact:grid-rows-1 compact:items-center`}
      >
        <SpeakerButton beside={beside} onTap={() => phase === 'running' && void playPrompt()} />
        {/* A size container: the activity sizes its cards from the space left here. */}
        <main aria-busy={phase === 'preparing'} className={`flex h-full min-h-0 w-full items-center justify-center [container-type:size] ${index === 0 && phase === 'running' ? 'animate-calm-appear' : ''}`}>
          {phase === 'running' && <Activity key={index} question={questions[index]} {...questionProps} />}
        </main>
        <div className={`flex h-20 items-center justify-center stacked:h-18 compact:w-40 ${beside ? 'w-full' : ''}`}>
          {answered && (
            <CalmButton
              onTap={next}
              className={`flex h-full animate-calm-appear items-center rounded-full! bg-[#2f6b4a]! font-extrabold! whitespace-nowrap shadow-none! ${beside ? 'gap-3 px-5! text-2xl!' : 'gap-4 px-11! text-3xl!'} compact:h-16 compact:gap-2 compact:px-5! compact:text-xl!`}
            >
              {last ? 'All done' : 'Next'}
              {!last && <NextIcon className="h-6 w-8" />}
            </CalmButton>
          )}
        </div>
      </div>
    </div>
  );
}

/** Says the question again. The question is never written: that would show the word. */
function SpeakerButton({ beside, onTap }: { beside: boolean; onTap(): void }) {
  const tap = useCalmTap(onTap);
  return (
    <button
      type="button"
      {...tap}
      aria-label="Listen again"
      className={`ledge grid h-[clamp(4.5rem,14vh,7.25rem)] ${beside ? 'w-[clamp(6rem,17vh,8.5rem)] justify-self-start' : 'w-[clamp(7.5rem,24vh,12.5rem)]'} place-items-center rounded-[3rem] bg-[#ffe7a8] [--ledge:#ebcb7a] compact:h-24 compact:w-24 compact:rounded-[2rem]`}
    >
      <SpeakerIcon className="size-[clamp(2.75rem,9.2vh,4.75rem)]" />
    </button>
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
