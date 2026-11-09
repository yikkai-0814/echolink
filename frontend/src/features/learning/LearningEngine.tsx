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
import { audioService } from '../../services/audioService';
import { saveRecord, flushRecords } from '../../services/recordWriter';
import { uuid } from '../../services/uuid';
import type { UnitData } from '../../services/childBundle';
import { CalmButton } from '../../components/CalmButton';
import { HoldButton } from '../../components/HoldButton';
import { ProgressBar } from '../../components/ProgressBar';
import { HomeIcon, SpeakerIcon } from '../../components/icons';
import { StarTray } from '../rewards/StarTray';
import { AllDone } from '../rewards/AllDone';
import { SESSION_COMPLETE_BONUS } from '../rewards/starRules';
import { DEFAULT_ACTIVITY_ID, getActivity } from './activityRegistry';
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

/** Decode images ahead of time so they appear instantly. */
function preloadImages(urls: string[]): Promise<HTMLImageElement[]> {
  return Promise.all(
    [...new Set(urls)].map((src) => {
      const img = new Image();
      img.src = src;
      return img.decode().then(
        () => img,
        () => img,
      );
    }),
  );
}

function Session({ unit, activity }: { unit: UnitData; activity: ActivityPlugin }) {
  const navigate = useNavigate();
  const { bundle, refresh } = useProfile();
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
      onStar: () => setStars((s) => s + 1),
    }),
    [settings, playPrompt, playPhrase, onAnswered],
  );

  const goHome = useCallback(() => {
    audioService.stopVoice();
    navigate('/child');
  }, [navigate]);

  const speakAllDone = useCallback(() => void playPhrase('all_done'), [playPhrase]);

  // ------------------------------------------------------------------ views

  if (questions.length === 0) {
    return (
      <Centered>
        <p className="text-2xl">There are no cards in this lesson yet.</p>
        <CalmButton variant="soft" onTap={goHome}>
          Home
        </CalmButton>
      </Centered>
    );
  }

  if (phase === 'done') return <AllDone stars={stars} onHome={goHome} speak={speakAllDone} />;

  if (phase === 'preparing') {
    return (
      <Centered>
        <p className="text-2xl text-calm-muted">Getting ready…</p>
      </Centered>
    );
  }

  if (phase === 'ready') {
    return (
      <Centered>
        <CalmButton
          variant="soft"
          className="h-40 w-64 text-3xl"
          onTap={() => {
            audioService.unlock();
            begin();
          }}
        >
          Start
        </CalmButton>
      </Centered>
    );
  }

  const Activity = activity.Component;
  return (
    <div className="flex min-h-full flex-col">
      <header className="grid grid-cols-[auto_1fr_auto] items-center gap-4 px-6 py-4">
        <HoldButton onHold={goHome}>
          <span className="flex items-center gap-2">
            <HomeIcon className="h-7 w-7" />
            <span className="sr-only">Hold for home</span>
          </span>
        </HoldButton>
        <div className="flex justify-center">
          <ProgressBar total={questions.length} done={index} />
        </div>
        <StarTray count={stars} />
      </header>

      <div className="flex justify-center py-2">
        <CalmButton variant="soft" onTap={() => void playPrompt()} label="Listen again" className="h-24 w-24 rounded-full! bg-calm-butter!">
          <SpeakerIcon className="mx-auto h-12 w-12" />
        </CalmButton>
      </div>

      <main className="flex flex-1 items-center pb-10">
        <Activity key={index} question={questions[index]} {...questionProps} />
      </main>
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-full flex-col items-center justify-center gap-6 px-6">{children}</div>;
}
