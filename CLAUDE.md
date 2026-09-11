# CLAUDE.md - AI Development Documentation

This document provides context for AI assistants (Claude Code, Cursor, etc.) working on this blackjack project.

## Project Overview

A sophisticated React/TypeScript blackjack simulator with:
- Full blackjack gameplay with all standard actions
- AI auto-play with basic strategy and card counting
- Multiple card counting systems (Hi-Lo, KO, Hi-Opt I/II, Omega II)
- Comprehensive rule customization
- Interactive strategy tables
- Bilingual UI (English/Traditional Chinese)

**Tech Stack**: React 18.2, TypeScript 5.2, Vite 5.2, i18next for i18n

## Architecture Overview

### State Management Pattern

The app uses **React Context + useReducer** for global state:

```typescript
// GameContext provides:
- state: GameState (all game data)
- dispatch: React.Dispatch<GameAction> (state updates)
- strategy: BasicStrategy instance (singleton)
- shoe: Shoe instance (card deck)
- dealerAI: DealerAI instance (dealer logic)
```

**Key Rule**: All state modifications MUST go through the reducer via `dispatch()`. Never mutate state directly.

### Game Phase Flow

```
betting → dealing → player_turn → dealer_turn → resolution
```

**Critical**: Actions are only valid in specific phases. Always check `state.phase` before enabling UI controls.

### Component Hierarchy

```
App
└── GameContext.Provider
    └── GameLayout
        ├── HeaderCard (stats, counting, language)
        ├── StrategyPanel (left sidebar)
        ├── GameBoard (center)
        │   ├── DealerHand
        │   ├── PlayerHand (multiple for splits)
        │   ├── ActionButtons
        │   ├── BettingControls
        │   ├── AIControlPanel
        │   └── Message display
        └── RulesPanel (right sidebar)
```

## Critical Implementation Details

### 1. AI Auto-Play Architecture

**Location**: [src/hooks/useAIPlayer.ts](src/hooks/useAIPlayer.ts)

**Architecture**: State machine with 9 explicit phases

```typescript
type AIPhase =
  | 'idle'
  | 'waiting_bet'
  | 'placing_bet'
  | 'dealing_cards'
  | 'waiting_deal_complete'
  | 'deciding_action'
  | 'waiting_dealer'
  | 'waiting_resolution'
  | 'starting_next_round';
```

**Key Design Decisions**:

1. **Single Interval, No setTimeout Chain**
   - Uses custom `useInterval` hook ([src/hooks/useInterval.ts](src/hooks/useInterval.ts))
   - Prevents stale closures with callback ref pattern
   - All timing controlled by one source of truth

2. **Explicit Phase Tracking**
   - AI phase tracked separately from game phase
   - Detects phase transitions explicitly
   - Resets iteration counter on every transition

3. **Recovery Mechanisms**
   - **Stuck Detection**: 10-second timeout per phase
   - **Infinite Loop Protection**: 50 iteration maximum per phase
   - **Immediate Stop**: Synchronous stop via `aiStateRef` (no async race conditions)
   - **Error UI**: User-facing retry button

4. **Why This Works (vs. Previous Implementations)**
   - Old approach: setTimeout chain + aggressive dependency array
   - Problem: Stale closures, race conditions, timer corruption
   - New approach: Polling state machine + explicit transitions
   - Result: Reliable continuous play tested to 50+ rounds

5. **Never act twice on one snapshot** (`actedOnRef` / `isStaleTick`)
   - The interval can fire before React has committed the previous tick's
     dispatch (a render slower than the interval). That tick runs the previous
     render's closure and would repeat its action - a second hit, insurance
     bought twice, a round dealt twice. Every dispatching phase handler checks
     `isStaleTick()` first and calls `markActed()` before dispatching.
   - `useInterval` refreshes its callback in `useLayoutEffect`, not
     `useEffect`, for the same reason.

6. **The browser plays the same game as the engine**
   ([FrontendParity.test.tsx](src/__tests__/FrontendParity.test.tsx))
   - Renders the real `GameProvider` + `GameBoard` + `AIControlPanel`, presses
     play, and drives it with fake timers from a seeded shuffle; a headless
     twin ([helpers/frontendTwin.ts](src/__tests__/helpers/frontendTwin.ts))
     follows the hook's decision path from the same seed. They must agree on
     every round's bet, balance, running count and statistics.
   - Any change to the AI's decision order (table decisions, bet, deal,
     insurance, seats, actions, dealer) has to be made in both places, and the
     test says so when they drift. The twin is also the fast stand-in for
     long measurements of exactly what the browser plays.

**When Modifying AI Logic**:
- Always use `useCallback` for phase handlers
- Never use setTimeout directly - extend state machine instead
- Test extensively with fast speed (50ms) to catch timing issues
- Check `state.activeHandIndex` bounds before accessing `state.hands[index]`
- Keep the headless twin in step (see 6 above)

### 2. Card Counting Implementation

**Location**: [src/lib/counting/CountTracker.ts](src/lib/counting/CountTracker.ts)

Each counting system has:
```typescript
{
  id: string;
  name: string;
  values: Record<Rank, number>;  // Card values
  isBalanced: boolean;           // Requires true count?
  description: string;
}
```

**True Count Calculation**:
```typescript
trueCount = runningCount / remainingDecks
```

Only meaningful for balanced systems (Hi-Lo, Hi-Opt I/II, Omega II). KO uses running count directly.

**When Adding New Counting System**:
1. Add to `COUNTING_SYSTEMS` array in CountTracker.ts
2. Add translations to i18n files (en/count.json, zh-TW/count.json)
3. Update CountingSystemSelector if special UI needed

### 3. Basic Strategy Tables

**Location**: [src/lib/strategy/StrategyTableData.ts](src/lib/strategy/StrategyTableData.ts)

**Action Codes**:
- `H` - Hit
- `S` - Stand
- `D` - Double (if available)
- `DH` - Double or Hit (fallback)
- `DS` - Double or Stand (fallback)
- `SP` - Split
- `SU` - Surrender

**Three Tables**:
1. **Hard Totals**: 5-20 vs dealer 2-A
2. **Soft Totals**: A-2 through A-9 vs dealer 2-A
3. **Pairs**: 2-2 through A-A vs dealer 2-A

**Critical**: BasicStrategy.getOptimalAction() expects:
```typescript
getOptimalAction(
  cards: Card[],          // Full Card objects
  dealerUpCard: Card,     // Full Card object (not just rank!)
  canDouble: boolean,
  canSplit: boolean,
  canSurrender: boolean
)
```

**Never** pass just rank strings - always pass full Card objects.

### 3.5 Rules the engine enforces (do not regress these)

These invariants were all broken at some point and each one cost the player real
expected value. They are covered by tests in `src/__tests__/`:

**Dealer peek** ([gameReducer.ts](src/context/gameReducer.ts) `DEAL_INITIAL_CARDS`)
The dealer checks the hole card before the player acts. With a ten up the round
ends immediately; with an Ace up the insurance decision happens first and the
peek follows it. Without the peek the player can double or split into a dealt
blackjack and lose that extra money - a European no-hole-card rule the strategy
tables here are not written for.

**Strategy deviations are hand-shape aware** ([StrategyResolver.ts](src/lib/strategy/StrategyResolver.ts))
Deviation keys encode the shape: `"16"` is a hard total, `"A8"` is soft 19,
`"10,10"` is a pair. A hard index play must never be applied to a soft hand of
the same total - surrendering a soft 16 (A,5) because of the hard 16 vs 10 index
is a large, frequent error.

**Deviation direction is explicit, never inferred from the sign**
Every `StrategyDeviation` carries `direction: 'gte' | 'lte'`. "Hit 12 vs 4 at
TC <= 0" and "stand 16 vs 10 at RC >= -4" are both real index plays whose
direction disagrees with the sign of their threshold.

**Money is exact** ([PayoutCalculator.ts](src/lib/rules/PayoutCalculator.ts))
A $25 blackjack pays $37.50, not $37. Payouts are rounded to whole cents only to
keep float noise out of the balance; use `formatMoney()` for display.

**Insurance is settled** (`RESOLVE_HANDS`)
It costs exactly half the bet, pays 2:1, and counts toward `totalWagered` /
`totalWon`. The AI's insurance decision lives in `handleDecidingActionPhase`,
which is the phase the AI actually reaches.

**Surrender ends one hand** (`SURRENDER`)
It is not offered after a split, and it does not jump to the dealer while other
split hands are still unplayed. Use `advanceHands()` after anything that
finishes a hand.

**Split aces get one card** (`SPLIT_CARDS`) unless `rules.canHitSplitAces`.

**Counting systems must balance** ([countingSystems.ts](src/constants/countingSystems.ts))
A system flagged `isBalanced` must sum to 0 over a full deck, otherwise the true
count drifts upward as the shoe is dealt and the AI bets the maximum on neutral
shoes. Unbalanced systems (KO) declare `tagSumPerDeck` and start each shoe at
`getInitialRunningCount()`, not 0. Bet ramps are per-system (`betThresholds`):
a level-2 count runs on roughly twice the Hi-Lo scale.

### 3.6 Table features

**Shuffle between rounds** (`useGameLogic.newRound()`)
A shoe past the cut card is shuffled when the table is cleared, before the
next bet, so the bet is sized on the new shoe's count. `dealCards()` keeps a
fallback check for a table set up mid-shoe. Shuffling at the deal let a bet
sized on the old shoe's count go down on a neutral shoe once every shoe.

**Change table** ([TableControls.tsx](src/components/game/TableControls.tsx) ->
`useGameLogic.changeTable()` -> `CHANGE_TABLE`)
Walks away from the current shoe: the deck is reshuffled, the running count goes
back to `getInitialRunningCount()` and the table is cleared. Balance and
statistics carry over. Only available between rounds.

**Computer-controlled seats** ([ComputerPlayer.ts](src/lib/ai/ComputerPlayer.ts))
Up to `MAX_COMPUTER_PLAYERS` other seats can share the table. They play textbook
basic strategy - no counting, no index plays - and hold no chips, so a "double"
is simply one more card. They exist to consume the shoe the way a real table
would: more seats means a faster moving count and fewer rounds before the
shuffle.

- Cards are dealt in seat order, two passes: human, each seat, then the dealer.
- Each seat plays its whole turn in one `PLAY_COMPUTER_HANDS` dispatch, after
  the human acts and before the dealer reveals - it has no decisions anyone
  waits on. Every card it drew is reported so the running count stays exact.
- Seats can only be added or removed between rounds.
- They are skipped entirely when the peek found a dealer blackjack.

**Bankroll management** ([BankrollManager.ts](src/lib/ai/BankrollManager.ts))
Bets are a fraction of the *live* bankroll, not a fixed unit, so a losing run
shrinks them instead of marching the bankroll into the ground. The constants
were measured from this engine over 5,000,000 flat-bet betting rounds per system
(25-40M rounds dealt) - and the bankroll grid over 60M rounds per system through
the headless twin - not taken from a book:

```
variance  = 1.311 per unit staked per round
correlation between the player's own spots = 0.363
advantage: each system carries its own measured line in `edgeModel`
```

Each counting system gets its **own** advantage line, fitted over the counts it
actually bets into (`count >= betThresholds[1]`). Two earlier versions of this
were wrong, and both showed up only when checked back against measurement:

- fitting over the whole count range - it overstated Hi-Lo by a third, because
  clamping the extreme buckets rotated the line;
- deriving the other systems from the Hi-Lo line through their `betThresholds` -
  it over-bet KO by 26%, since a running count does not scale like a true count.

**Sample size for ranking systems.** 700k dealt rounds per system (~100k
betting rounds) gives the betting-range edge a standard error of ~0.35%, and
Kelly turns that into a 3x spread in simulated median bankroll: nine independent
700k measurements of CAC2 ranged from $32k to $101k in the same grid cell. The
"seed SD" of a resampling grid does not see this - every seed resamples the same
measurement. Rank systems only on >= 5,000,000 betting rounds (s.e. ~0.05%),
and report the measurement band (edge line shifted by +/-1 s.e., re-simulated)
next to any median. The README's "先講一個教訓" section records the episode.

**Measure the bankroll grid with the twin, not a flat single-box run.** The
count path of real play (three boxes when the count is good, sitting out when
it is not, leaving dead shoes) is not the single-box path: Hi-Lo bets on 20% of
rounds with one box and 11% with the spread's three, because three boxes burn
a good shoe a third faster. `playHeadless(seed, rounds, { measure })` plays
exactly what the browser plays at a flat bet and records count, boxes and result
per round; the grid resamples from that. Store the count the bet was sized on
at one decimal - rounding it to integers pushed half the rounds across the
spread's integer thresholds and overstated the average stake by 10-15%.
Validate any resampling change against a few hundred full `playHeadless`
sessions before trusting it.
`computerSeats: 0` is the "alone at the table" scenario: no watching, every
round is bet, flat play is -0.03% to -0.16% per box for every system - the
README's 情境二 section has the grid and the comparison.

`ruleEdgeShift` moves the whole line by the difference in house edge when the
rules in play are not the ones the models were measured on (6 decks, S17, DAS,
late surrender, 3:2).

Kelly then gives `f* = advantage / [variance x (1 + (spots-1) x rho)]`, staked at
`kellyFraction` of full (default one half). Measured over 20,000 rounds from
$25,000: the old flat-unit spread went broke 5.7% of the time and halved 25% of
the time; half Kelly with back-counting reaches the same median bankroll with
ruin at essentially zero. Recovery is the other half of the story - a bankroll
that halves needs a median 16,000 rounds to climb back, and below about $16,000
the $25 table minimum forces over-betting, which is what makes deep holes hard
to climb out of.

Never reintroduce a fixed bet unit, and never size several spots at the same
fraction as one - correlated hands multiply risk faster than they multiply EV.

**AI table strategy** ([useAIPlayer.ts](src/hooks/useAIPlayer.ts) `handleTableDecisions`)
Before betting, the AI decides where to be, in this order: leave a shoe it cannot
play, step out of an unfavourable one, adjust how many spots to cover, then bet.
Each decision dispatches and returns, letting the polling loop re-evaluate on the
next tick.

- **Bet layout** (`getSpreadBet` in [BankrollManager.ts](src/lib/ai/BankrollManager.ts),
  memoised as `plannedBet`): the classic 1-2-4-8-12 spread over the system's
  `betThresholds`, **laid out spots first** - money goes onto as many boxes as
  can each carry a whole unit (up to `MAX_PLAYER_SPOTS`), and only then do the
  chips per box go up. Kelly still caps the total for that many boxes, so the
  spread never stakes more than Kelly allows and the spot-correlation term is
  already inside that cap - do not re-apply a per-spot factor. The unit is
  pinned to Kelly at the entry count (`anchor: 'entry'`, default) and moves
  with the bankroll; `anchor: 'top'` pins twelve units to the Kelly total at
  the top threshold instead (measured on FELT, 50k rounds from $25k: median
  $40k entry-anchored vs $49k top-anchored, 5th percentile $24k vs $23k; pure
  Kelly in the README grid was $70k with a $19k 5th percentile). The spot
  count and the chips come from one plan: `handleTableDecisions` opens the
  boxes, `handlePlacingBetPhase` pays for them.
- **Back-counting**: sits out below `betThresholds[1]` and sits back in at or
  above it - Hi-Lo true count +2. Sweeping the entry count (10,000 sessions of
  20,000 rounds) shows a *flat* optimum from break-even up to about +2, then a
  steady decline: +1 and +2 are within 1% of each other on median bankroll, +4
  gives up 4%, +6 gives up 22%. +2 is taken because within that flat region it
  has the better downside (worst case $5,788 against $4,413, and half the table
  time) for the same growth.
  It needs at least one computer seat, otherwise no cards come out while
  watching, and it needs `rules.midShoeEntry`, otherwise there is no way back in.
- **Dead shoe** ([ShoeAnalysis.ts](src/lib/ai/ShoeAnalysis.ts)): change tables
  when `getMaxAchievableTrueCount()` - a hard ceiling over the actual unseen
  composition, dealing the best cards first - falls below the entry count.
  A ceiling, not a forecast: the true count is a martingale, so "it probably
  will not improve" is never a reason to leave, only "it cannot".
  `isShoeDead` must never fire on a fresh shoe or the AI changes tables forever.

**Sitting out (back-counting)** (`SIT_IN` / `SIT_OUT`)
The player can stand behind the table and watch - only where
`rules.midShoeEntry` allows it. A table that bars mid-shoe entry offers no
watching at all (`canLeaveTable()`, `SIT_OUT` refuses with `noWatchingHere`,
`SET_RULES` seats a watching player): there would be no way back in, so the
player is either in the game or at another table. `DEAL_INITIAL_CARDS` with an
empty `playerCards` is an observation round: the other seats and the dealer play
it out, the count keeps moving, and nothing touches the balance, the balance
history or any statistic except `roundsDealt`. `RESOLVE_HANDS` returns early
when `state.hands` is empty - an observed round is not a hand played.
`handsPlayed` counts rounds the player was in; `roundsDealt` counts every round
that reached the table, so the participation rate is `handsPlayed / roundsDealt`.

**Multiple betting spots** (`playerSpots`, up to `MAX_PLAYER_SPOTS`)
The player can cover several consecutive boxes. Each spot is a `PlayerHand` of
its own carrying `currentBet`, tagged with `spotIndex`; splits inherit their
parent's `spotIndex`. Consequences to keep in mind:

- `DEAL_INITIAL_CARDS` takes `playerCards: Card[][]` - two cards per spot, empty
  while watching - and stakes `currentBet * spots`.
- The opening `activeHandIndex` comes from `advanceHands()`, so a spot dealt a
  blackjack is stepped over rather than being made the active hand.
- Insurance covers the whole block: `getTotalBet(state) / 2`. Never gate the
  insurance offer on `hands.length === 1` - use `isInsuranceDecisionPending()`.
- Surrender is a per-hand first decision (`!hand.split`), not a per-round one.

**Seat position** (`playerSeatIndex`, [gameSelectors.ts](src/context/gameSelectors.ts))
`getSeatOrder()` is the single source of truth for deal and action order; the
player's spots go in as one consecutive block at `playerSeatIndex`.
Seats before the player (`getComputerSeatsBeforePlayer`) act while the player is
still deciding - GameBoard triggers them once the insurance decision is settled -
and the rest act during the dealer turn. Sitting at third base therefore means
seeing more of the round before choosing, which is the point of the setting.
`useAIPlayer` waits on `hasPendingSeats()` for the same reason.

### 4. Reducer Pattern

**Location**: [src/context/gameReducer.ts](src/context/gameReducer.ts)

**Key Actions**:
- `PLACE_BET` - Sets currentBet, validates balance
- `DEAL_CARDS` - Deals initial 2 cards, checks for blackjacks
- `HIT` - Adds card to active hand, checks for bust
- `STAND` - Moves to next hand or dealer turn
- `DOUBLE_DOWN` - Doubles bet, hits once, stands
- `SPLIT` - Creates two hands from pair
- `SURRENDER` - Returns half bet, ends hand
- `RESOLVE_HANDS` - Calculates payouts, updates stats

**Immutability**: All state updates create new objects/arrays. Never use `.push()`, `.splice()`, etc.

**When Adding New Action**:
1. Define action type in gameActions.ts
2. Add case to reducer switch statement
3. Create action dispatcher in gameActions.ts
4. Update GameAction union type

### 5. Internationalization (i18n)

**Location**: [src/i18n/](src/i18n/)

**Namespaces**:
- `common` - Shared UI text
- `game` - Game-specific terms
- `actions` - Action button labels
- `strategy` - Strategy table labels
- `stats` - Statistics labels
- `count` - Counting system names
- `hand` - Hand status text
- `betting` - Betting UI text
- `rules` - Rule configuration text
- `ai` - AI control panel text

**Usage Pattern**:
```typescript
const { t } = useTranslation('namespace');
<button>{t('keyName')}</button>
```

**When Adding New Text**:
1. Add key to both `locales/en/<namespace>.json` and `locales/zh-TW/<namespace>.json`
2. Use descriptive keys (e.g., `dealCards` not `btn1`)
3. Keep translations in sync

### 6. Game Logic Hook

**Location**: [src/hooks/useGameLogic.ts](src/hooks/useGameLogic.ts)

Provides all game actions:
```typescript
const {
  dealCards,
  hit,
  stand,
  doubleDown,
  split,
  surrender,
  newRound
} = useGameLogic();
```

**Timing** - one pace for the whole table (`state.gameSpeed`, set by the
speed slider through `SET_GAME_SPEED`, persisted with the game state):
- Dealer reveal and every dealer card: `gameSpeed` (min 50ms)
- Each computer seat's turn: `gameSpeed`
- Resolution delay: 60% of `gameSpeed` (min 50ms)
- AI polling interval: `gameSpeed` (min 50ms)

The slider applies whether or not the AI is running; do not reintroduce a
separate "AI speed" or pass the pace through localStorage. The AI's stuck
timeout scales with `gameSpeed` and the number of seats, so a slow table is
not mistaken for a hung one.

**When Modifying Timing**:
- Balance responsiveness vs. visual clarity
- Test at AI max speed (50ms) to ensure no race conditions
- Consider user feedback on "feels too fast/slow"

## Common Development Scenarios

### Adding a New Rule Option

1. **Add to GameRules type** ([src/types/game.types.ts](src/types/game.types.ts))
2. **Update GAME_DEFAULTS** ([src/constants/gameDefaults.ts](src/constants/gameDefaults.ts))
3. **Add UI control** in CustomRulesForm.tsx
4. **Handle in reducer** if affects gameplay logic
5. **Update preset configurations** if relevant
6. **Add translations** for new rule label

### Modifying AI Behavior

1. **Bet spreading**: Modify `AIPlayer.calculateBet()` ([src/lib/ai/AIPlayer.ts](src/lib/ai/AIPlayer.ts))
2. **Decision logic**: Modify `AIPlayer.decideAction()` (uses BasicStrategy)
3. **Phase handling**: Modify phase handlers in useAIPlayer.ts
4. **Always test** with 20+ rounds at various speeds

### Adding a New Card Action

1. **Add reducer case** (e.g., `INSURANCE`)
2. **Create action dispatcher** in gameActions.ts
3. **Add UI button** in ActionButtons.tsx with proper `canInsure` logic
4. **Update BasicStrategy** if strategy table changes
5. **Add i18n translations**

### Debugging AI Stuck Issues

**Check these in order**:

1. **Console logs**: Development mode has `[AI]` prefixed logs
2. **Phase mismatch**: Is `aiState.aiPhase` stuck while `state.phase` changed?
3. **Iteration count**: Is it hitting 50 max? (infinite loop protection triggered)
4. **Timeout**: Has phase elapsed >10s? (stuck detection triggered)
5. **Hand validation**: Check `state.activeHandIndex` vs `state.hands.length`

**Common Causes**:
- Phase handler returning early without transition
- Missing `transitionToPhase()` call after action
- Race condition between reducer update and AI check

### Performance Optimization

**Current Optimizations**:
- Strategy tables use React.memo
- BasicStrategy instance is singleton (don't recreate)
- Card sprites preloaded
- Statistics calculated in reducer (not component)

**If Performance Issues**:
1. Check for unnecessary re-renders (React DevTools Profiler)
2. Verify useCallback/useMemo dependencies are correct
3. Consider virtualizing long lists (though not needed currently)
4. Profile with fast AI speed (50ms) for stress testing

## Testing Guidelines

### Manual Testing Checklist

**Basic Gameplay**:
- [ ] Place bet, deal, hit, stand, resolve correctly
- [ ] Double down (with/without sufficient balance)
- [ ] Split pairs (including resplit limits)
- [ ] Surrender (when allowed)
- [ ] Insurance on dealer Ace

**AI Auto-Play**:
- [ ] Runs 20+ consecutive rounds without stopping
- [ ] Handles splits correctly (multiple hands)
- [ ] Handles immediate blackjacks (player/dealer/both)
- [ ] Pauses and resumes mid-round
- [ ] Stops cleanly with "Stop" button
- [ ] Speed adjustment (50ms, 500ms, 2000ms)
- [ ] Recovery from stuck state (if triggered)

**Card Counting**:
- [ ] Running count updates on every card dealt
- [ ] True count calculation correct (for balanced systems)
- [ ] System switching resets count
- [ ] Count persists across rounds (until reshuffle)

**Rule Variations**:
- [ ] Dealer hits/stands on soft 17
- [ ] Different blackjack payouts (6:5, 3:2, 2:1)
- [ ] Double restrictions (any, 9-11, 10-11)
- [ ] Split/resplit rules enforced
- [ ] Surrender availability

**Internationalization**:
- [ ] All UI text renders in English
- [ ] All UI text renders in Traditional Chinese
- [ ] Language persists on refresh
- [ ] No missing translation keys

### Edge Cases to Test

1. **Balance edge cases**:
   - Bet entire balance
   - Double with exact balance remaining
   - Split with insufficient balance for second hand

2. **Split edge cases**:
   - Split to max hands (4)
   - Split Aces with hit restriction
   - Resplit same rank multiple times

3. **Shoe penetration**:
   - Verify reshuffle at configured penetration
   - Count resets after reshuffle
   - AI continues playing through reshuffle

4. **Phase transitions**:
   - Immediate blackjack (player)
   - Immediate blackjack (dealer)
   - Both blackjack (push)
   - All hands bust before dealer turn

## Code Style Guidelines

### TypeScript

- Use explicit types for function parameters and return values
- Prefer interfaces for object shapes, types for unions
- Use `const` by default, `let` only when reassignment needed
- Leverage type inference where obvious

### React

- Functional components only (no class components)
- Use hooks for all logic
- Extract complex logic to custom hooks
- Keep components focused (single responsibility)
- Use React.memo for expensive renders

### Naming Conventions

- Components: PascalCase (e.g., `GameBoard.tsx`)
- Hooks: camelCase with `use` prefix (e.g., `useGameLogic.ts`)
- Types/Interfaces: PascalCase (e.g., `GameState`)
- Constants: UPPER_SNAKE_CASE (e.g., `GAME_DEFAULTS`)
- Functions: camelCase (e.g., `calculatePayout`)

### File Organization

- Group by feature/domain, not by file type
- Components in `components/<feature>/`
- Keep related types close to usage
- Shared utilities in `lib/`
- Hooks in `hooks/`

## Known Issues and Limitations

### Current Limitations

1. **Desktop/Tablet Only**: Mobile layout not optimized (narrow screens may have poor UX)
2. **Single Player**: No multiplayer or multiple spots
3. **No Server Backend**: All logic client-side, no persistence
4. **No Sound Effects**: Silent gameplay
5. **No Animations**: Card dealing is instant (setTimeout delays only for pacing)

### Potential Future Enhancements

- **Mobile responsive design**: Collapsible sidebars, vertical layout
- **Sound effects**: Card dealing, win/loss sounds
- **Animations**: Card flip, chip stacking, smooth transitions
- **Persistence**: Save game state, statistics history
- **Advanced stats**: House edge calculator, risk of ruin, Kelly criterion
- **Multiplayer**: Multiple spots, chat, leaderboards
- **Practice mode**: Highlight mistakes, suggest corrections
- **Betting systems**: Martingale, Fibonacci, etc. (educational purposes)

## Deployment

### Build Process

```bash
npm run build
```

Output: `dist/` directory with optimized static files

### Environment Variables

None currently. All configuration is in-app.

### Hosting Recommendations

- **Vercel**: Zero-config, automatic deployments
- **Netlify**: Similar to Vercel
- **GitHub Pages**: Free for public repos
- **CloudFlare Pages**: Fast global CDN

All support static React apps with client-side routing.

## Troubleshooting Development Issues

### Build Errors

**"Cannot find module"**:
- Check import paths (case-sensitive on Linux)
- Verify file exists at specified path
- Check tsconfig.json paths configuration

**"Type errors"**:
- Run `npm run lint` to see all type errors
- Check that types are imported from correct files
- Verify React/TypeScript versions compatible

### Runtime Errors

**"Maximum update depth exceeded"**:
- Check for infinite loops in useEffect
- Verify dependencies array is correct
- Look for state updates that trigger themselves

**"Cannot read property of undefined"**:
- Check array bounds before accessing (e.g., `state.hands[state.activeHandIndex]`)
- Add optional chaining (`?.`) where appropriate
- Validate data before rendering

**AI stops playing**:
- Check browser console for `[AI Recovery]` or `[AI]` logs
- Verify no errors in reducer actions
- Test with slower speed to isolate timing issues
- Use error recovery UI (retry button)

### Hot Reload Issues

**Changes not reflecting**:
- Hard refresh (Cmd/Ctrl + Shift + R)
- Clear Vite cache: `rm -rf node_modules/.vite`
- Restart dev server

## Resources

### Blackjack Strategy References

- **"Beat the Dealer"** by Edward Thorp (card counting origin)
- **"The Theory of Blackjack"** by Peter Griffin (mathematical analysis)
- **Wizard of Odds**: https://wizardofodds.com/games/blackjack/ (rule variations)

### Technical Documentation

- **React Docs**: https://react.dev/
- **TypeScript Handbook**: https://www.typescriptlang.org/docs/
- **Vite Guide**: https://vitejs.dev/guide/
- **i18next Docs**: https://www.i18next.com/

## Contact and Contributions

This is a personal learning project. Contributions are not actively sought, but feel free to fork and modify for your own purposes.

## License

MIT License - Free to use, modify, and distribute with attribution.

---

**Last Updated**: 2026-02-19

**Tested with**:
- Node 18.x, 20.x
- Chrome 120+, Firefox 120+, Safari 17+

**Known Compatible AI Tools**:
- Claude Code CLI
- GitHub Copilot
- Cursor IDE

When working on this project, always prioritize:
1. Type safety (TypeScript strict mode)
2. State immutability (reducer pattern)
3. Performance (memo, callback, useMemo)
4. User experience (smooth animations, clear feedback)
5. Code readability (clear names, comments where needed)
