# Adding a new learning activity

EchoLink's Receptive Learning Engine runs **activity plug-ins**. Picture matching is the first one. Adding another
(for example *sound-to-picture*, listed as future work in Proposal Section 6) means **adding one folder**. No
existing file changes: not the engine, not the registry, not picture matching, not the backend.

This is the Modifiability & Extensibility quality attribute in practice.

## How it works

```
frontend/src/features/learning/
  activityTypes.ts        the contract every activity implements (ActivityPlugin)
  activityRegistry.ts     finds every activities/*/index.ts automatically (import.meta.glob)
  LearningEngine.tsx      runs a session of ANY plug-in: plan -> preload -> questions -> All done
  useErrorlessPrompt.ts   reusable errorless protocol (sway -> fade + glow) for "pick a card" activities
  sessionPlanner.ts       reusable helpers: shuffle, pickTargets, pickDistractors
  activities/
    pictureMatching/      plug-in #1
    <yourActivity>/       plug-in #2: just add this folder
```

The engine owns everything shared: preloading, the speaker button, the row of stars, the Next button, saving every
answer (offline-safe), the "All done" screen, and the profile settings. A plug-in only decides **what the
questions are** and **how one question looks**.

## The contract (`activityTypes.ts`)

| Member | What you provide |
|---|---|
| `id` | A stable string, stored with every session (e.g. `"sound-to-picture"`). Never rename it later. |
| `name` | `{ en, ms }` display names. |
| `buildQuestions(ctx)` | Plan the session. `ctx` gives the unit's cards (already in the child's language), the child's settings, `questionCount` and a `random()` source. |
| `area` | *Optional*, `'learn'` by default. `'numbers'` has its own level and needs no unit (see `activities/numbers/`). |
| `assetsFor(q, lang)` | The images and audio URLs one question needs. The engine preloads them all **before** question 1 (Performance). |
| `promptFor(q, lang)` | What the replay button and the engine say: `{ url, text }`. `text` is the text-to-speech fallback; it is never shown, because it contains the answer. |
| `answerFor(q, lang)` | *Optional.* What is said after the right answer, e.g. the word: `{ url, text }`. |
| `Component` | React component that renders **one** question. It receives `QuestionProps` (below). |
| `score(results)` | A 0..1 summary for the session. |

`QuestionProps` passed to your component:

| Prop | Use |
|---|---|
| `question`, `settings` | The question and the child's sensory settings (when to show the word, choices, ...). |
| `playPrompt()`, `playPhrase(key)` | Speak the prompt again, or a shared phrase such as `"try_again"`. |
| `msSincePrompt()` | Response time for the answer. |
| `onStar(from?)` | Call when the child earns a star. Pass the tapped card element as `from` so the star floats from it to the row at the top (optional). |
| `onAnswered(result)` | Call **once**, as soon as the answer is right. The engine saves it, says the word and shows **Next**. |

`result` is `{ targetCardId, firstSelectedCardId, wrongTaps, responseMs }`. The server decides "first-try correct"
from it (the first card tapped must be the target), so the Mastery Bridge works for every activity automatically.

## Step by step: a "sound-to-picture" activity

The child hears a **sound** (e.g. a cat meowing) and taps the matching picture.

1. **Create the folder** `frontend/src/features/learning/activities/soundToPicture/`.

2. **Plan the questions** in `planQuestions.ts`. Reuse the shared helpers:

   ```ts
   import type { ActivityContext } from '../../activityTypes';
   import { pickTargets, pickDistractors, shuffle } from '../../sessionPlanner';

   export function planSoundQuestions(ctx: ActivityContext) {
     const n = Math.min(ctx.settings.matchingChoices, ctx.cards.length);
     return pickTargets(ctx.cards, ctx.questionCount, ctx.random).map((target) => ({
       target,
       choices: shuffle([target, ...pickDistractors(ctx.cards, target, n - 1, ctx.random)], ctx.random),
     }));
   }
   ```

3. **Render one question** in `SoundToPicture.tsx`. To get the same errorless behaviour, reuse the hook:

   ```tsx
   import { LearnCard } from '../../LearnCard';
   import { useErrorlessPrompt } from '../../useErrorlessPrompt';
   import type { QuestionProps } from '../../activityTypes';

   export function SoundToPicture(props: QuestionProps<SoundQuestion>) {
     const { state, tap, cardState, cardMotion, isCorrect } = useErrorlessPrompt({ targetId: props.question.target.id, props });
     return (
       <div className="grid grid-cols-3 gap-6">
         {props.question.choices.map((card, i) => (
           <LearnCard key={card.id} card={card} position={i + 1} showWord={props.settings.showWord ?? 'after'}
                      state={cardState(card.id)} correct={isCorrect(card.id)}
                      gone={state.phase === 'correct' && !isCorrect(card.id)}
                      {...cardMotion(card.id)} onTap={() => tap(card.id)} />
         ))}
       </div>
     );
   }
   ```

4. **Export the plug-in** from `index.ts` (it must be the **default export**):

   ```ts
   import type { ActivityPlugin } from '../../activityTypes';

   const soundToPicture: ActivityPlugin<SoundQuestion> = {
     id: 'sound-to-picture',
     name: { en: 'Sound to picture', ms: 'Bunyi ke gambar' },
     buildQuestions: planSoundQuestions,
     assetsFor: (q) => ({ images: q.choices.map((c) => c.imageUrl), audio: [q.target.soundUrl] }),
     promptFor: (q) => ({ url: q.target.soundUrl, text: q.target.label }),
     Component: SoundToPicture,
     score: (results) => results.filter((r) => r.wrongTaps === 0).length / Math.max(1, results.length),
   };
   export default soundToPicture;
   ```

5. **Open it:** `/child/learn/<unitId>?activity=sound-to-picture`. The registry has already found it.

6. **Test it** like `activities/pictureMatching/pictureMatching.test.ts`: plan with a seeded `random()` and check
   the questions, then check `score()`.

## What you do NOT need to touch

- `LearningEngine.tsx`, `activityRegistry.ts`, `activityTypes.ts`
- the picture matching plug-in
- the backend: sessions store the activity `id` as plain data, and `/api/sync` accepts any activity
- the offline queue and the teacher dashboard: they work from the stored answers

## Rules for a calm activity

- Use `LearnCard` and `useCalmTap` (64 px targets, first-tap response, 300 ms repeat guard).
- Only the gentle animations in `theme.css` (`animate-calm-bounce`, `animate-calm-sway`, `animate-calm-appear`).
  They switch off automatically when the child's profile turns animations off.
- No error sounds. Wrong answers lead to a hint, never to a failure screen.
- Keep card positions fixed for the whole question.
