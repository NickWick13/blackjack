# Blackjack Game

**English | [繁體中文](./README.md) | [한국어](./README.ko.md) | [Filipino](./README.fil.md)**

---

A full-featured web blackjack simulator with AI auto-play, eleven card counting systems, strategy deviation hints and comprehensive rule customization. Built with React, TypeScript and Vite.

## Live Demo
<img width="1903" height="905" alt="image" src="https://github.com/user-attachments/assets/b3d2b761-58fa-4161-85db-3ff8de65ba46" />

🎮 **[Play Now](https://mason276752.github.io/blackjack/)**

## Features

### Core Gameplay
- **Complete blackjack**: hit, stand, double down, split, surrender
- **Custom rules**: deck count, dealer behaviour, payouts and more
- **Rule presets**: Vegas Strip, Atlantic City, European variants in one click
- **Realistic dealer AI**: configurable hit/stand on soft 17
- **Dealer peek**: a dealer blackjack ends the round on the spot, so doubles and splits are never lost into it
- **Insurance**: offered on a dealer Ace, manual or automatic, pays 2:1

### The Table
- **Change table**: walk away from the current shoe for a freshly shuffled one - the running count goes back to the system's starting value, balance and statistics carry over
- **Computer players (0-5)**: basic strategy only, no chips. They exist to consume the shoe, so the count moves faster and fewer rounds fit in a shoe, just like a real table
- **Watching (back-counting)**: step away and watch while the cards keep going to the other seats; you only count. Watched rounds touch neither the balance nor the statistics, but the running count keeps moving - which is the whole point
- **Seat position**: choose which seat you sit in. **Seats ahead of you act before you decide**, so the further back you sit, the more cards you see before choosing
- **Multiple boxes (1-3)**: bet several consecutive boxes at once, each with its own hand and its own stake
- **Mid-shoe entry rule**: whether this table lets you join a shoe that is already in play

### Card Counting (11 Systems)
- **Hi-Lo** (balanced, recommended for beginners)
  - Paired strategy: Illustrious 18 (18 key deviations)
  - Betting correlation 0.97 | Playing efficiency 0.51
- **KO** (unbalanced)
  - Paired strategy: KO Preferred (14 deviations)
  - Betting correlation 0.98 | Playing efficiency 0.55
- **Omega II** (advanced multi-level)
  - Paired strategy: Omega II Matrix (17 indices)
  - Betting correlation 0.99 | Playing efficiency 0.67
- **Zen Count** (precise multi-level)
  - Paired strategy: Zen Indices (21 indices)
  - Betting correlation 0.96 | Playing efficiency 0.63
- **CAC2** (Catch And Count 2)
  - Paired strategy: Catch 22 (22 deviations)
  - Betting correlation 0.98 | Playing efficiency 0.60
- **Hi-Opt I** (level 1, Ace counts 0)
  - Paired strategy: **Hi-Opt I Indices** (23 plays, measured by this project)
  - Betting correlation 0.88 | Playing efficiency 0.61
- **Hi-Opt II** (level 2, Ace counts 0)
  - Paired strategy: **Hi-Opt II Indices** (23 plays, measured by this project)
  - Betting correlation 0.91 | Playing efficiency 0.67
- **Uston APC** (level 3, Ace counts 0, the heaviest mental load here)
  - Paired strategy: **Uston APC Indices** (23 plays, measured by this project)
  - Betting correlation 0.91 | Playing efficiency 0.69
- **FELT** (Fairly Easy Level Two, Ace and ten share a value)
  - Paired strategy: **the published FELT-F index table** (30 plays, six decks S17)
  - Betting correlation 0.98 | Playing efficiency 0.55
- **REKO** (Ridiculously Easy KO, unbalanced)
  - Paired strategy: REKO Indices (every index is +2)
  - Betting correlation 0.98 | Playing efficiency 0.55
- **RAPC** (Revere Advanced Point Count, level 4)
  - Paired strategy: **RAPC Indices** (23 plays, measured by this project)
  - Betting correlation **1.00** | Playing efficiency 0.53

**Hard-locked pairing**: every counting system runs only with its own strategy set.

> Hi-Opt I / Hi-Opt II / Uston APC / RAPC have no trustworthy published index table to copy
> (they live in books or in Casino Vérité binaries), so their indices were **measured with this
> project's own engine**: every decision cell replayed 2,000,000 times, the index being the count
> where the two actions' EVs cross. The same generator run on Hi-Lo reproduces 15 of 21 published
> plays exactly and the other 6 within 1. Method and the full tables: [How the index tables were computed](#how-the-index-tables-were-computed).

> Hi-Opt I / Hi-Opt II / Uston APC / Omega II all **count the Ace as 0** and are designed to run
> with a separate Ace side count for betting. This project has no Ace side count, so their betting
> results fall short of their theoretical values - see [Backtest Method and Data](#backtest-method-and-data).

### Strategy Deviation System
- **Live deviation hints** from the true/running count
- **Index Plays panel** showing the deviations that currently apply (e.g. 16 vs 10 stand at TC+0)
- **Decision engine**: the AI applies the counting system's own deviations
- **Colour-coded guidance** for hit, stand, double, split, surrender

### AI Auto-Play
- **Decisions**: basic strategy tables plus strategy deviations
- **1-12 spread anchored to Kelly**: one unit = the Kelly bet at the entry count ÷ the spread's units there, scaling with the bankroll; every level is capped by Kelly. The cap can be 1/4, 1/2, 3/4 or full Kelly - measured ruin and drawdown follow from it
- **Back-counting**: watch when the count is poor, sit in when it is good (needs other players at the table)
- **Boxes first**: the spread's units open boxes first (up to 3); chips stack only when the boxes are full
- **Dead shoe**: compute the highest true count this shoe could still reach; if it can never reach the entry count, change tables
- **Adjustable speed** from 10ms to 5000ms
- **Live reasoning** for every AI action, including the fraction of the bankroll at risk
- **Statistics**: rounds played, decisions, average bet
- **Recovery**: stuck-state detection with a retry button

> All of these defaults come from backtests - see [Backtest Method and Data](#backtest-method-and-data).

### Strategy Assistant
- **Interactive strategy tables**:
  - Hard totals (5-20 vs dealer 2-A)
  - Soft totals (A-2 to A-9 vs dealer 2-A)
  - Pairs (2-2 to A-A vs dealer 2-A)
- **Highlighting** of the current hand on the tables
- **Colour-coded actions**: hit, stand, double, split, surrender
- **Manual tabs**: hard/soft/pairs tabs never switch on their own

### User Interface
- **Three-column layout**: strategy tables (left, 520px), game area (centre), rules panel (right, 400px)
- **Responsive** for desktop and tablet
- **Four languages**: English, Traditional Chinese, Korean, Filipino
- **Card images** with suits and ranks
- **Statistics dashboard**: bankroll, hands played, win rate

## Tech Stack

- **React 18.2** with hooks and context
- **TypeScript 5.2** end to end
- **Vite 5.2** for development and production builds
- **i18next** with language detection
- **ESLint**

## Project Structure

```
src/
├── components/
│   ├── ai/              # AI control panel and UI
│   ├── common/          # Reusable components (language switcher, ...)
│   ├── counting/        # Count display and system selector
│   ├── game/            # Core game UI (board, cards, controls)
│   ├── layout/          # Layout components (header, grid)
│   ├── settings/        # Rule configuration UI
│   ├── statistics/      # Statistics display
│   └── strategy/        # Strategy table components
├── context/
│   ├── GameContext.tsx  # Global game state provider
│   ├── gameReducer.ts   # State management logic
│   └── gameActions.ts   # Action dispatchers
├── hooks/
│   ├── useAIPlayer.ts   # AI game-loop orchestration
│   ├── useGameLogic.ts  # Core game logic (hit, stand, ...)
│   ├── useInterval.ts   # Robust interval hook
│   └── useBreakpoint.ts # Responsive design helper
├── lib/
│   ├── ai/              # AI player logic and decisions
│   ├── counting/        # Card counting implementation
│   ├── dealer/          # Dealer AI
│   ├── deck/            # Cards and shoe management
│   ├── hand/            # Hand evaluation
│   ├── rules/           # Payout and rule calculations
│   └── strategy/        # Basic strategy tables and deviation resolver
├── i18n/
│   ├── locales/         # Translations (en, zh-TW, ko, fil)
│   └── config.ts        # i18n configuration
├── types/               # TypeScript type definitions
└── constants/           # Game constants and defaults
    └── strategies/      # Strategy deviation sets (Illustrious 18, KO Preferred, ...)
```

## Getting Started

### Prerequisites
- Node.js 16+
- npm or yarn

### Installation

```bash
# Clone the project
git clone https://github.com/mason276752/blackjack.git
cd blackjack

# Install dependencies
npm install

# Start the dev server
npm run dev
```

The app runs at `http://localhost:5173`.

### Build for Production

```bash
npm run build
```

### Preview the Production Build

```bash
npm run preview
```

### Run Tests

```bash
npm test
```

## Usage

### Bankroll simulator

Open **Simulator** in the header to compare a flat $25 opening bet with ¼, ½, ¾ and full Kelly.
The simulation runs locally in a worker. It has its own shoe, random stream and balances.
Closing the dialog cancels the run. Export the CSV before closing to keep the results.

- **Matched deals.** All five strategies share each round and its playing decisions, including
  insurance, splits and doubles. Only the opening stake varies. The table uses Vegas Strip rules,
  one spot, two other players, six decks and 75% penetration. The counting system starts with
  the one selected at the table. Watch mode skips rounds below its entry threshold, including
  the first deal. Turn it off to bet every round. The horizon includes watched rounds.
- **Stake sizes.** Direct sizing applies the Kelly fraction to the current balance times the
  system's estimated edge divided by round variance. Spread mode calls the game's 1–12 sizing
  function with one spot. Both modes use $25 chips and opening bets of $25–$5,000. The minimum
  can exceed the calculated amount. These estimates depend on the built-in edge model.
- **Risk.** Each session stops if the balance falls below $25. If it cannot fund the entire
  prescribed play, the simulator freezes the balance before that round. This avoids borrowing or
  changing decisions in just one strategy. Both stops count towards the reported risk of ruin.
  The CSV distinguishes them. Stopped balances remain in all summaries and chart samples.
- **Reading the table.** Drawdown is computed after every settled round relative to the highest
  balance so far, including the initial balance. The table reports the median of each session's
  deepest drawdown. The chart samples the median balance at up to 121 checkpoints. The 95% Wilson
  interval covers sampling uncertainty in the stop rate across sessions, excluding model error.
- **Repeatability.** Each session advances the unsigned 32-bit seed by one. Use the same settings
  and seed to replay a run. Advance the seed by the number of sessions for a disjoint batch.
  The CSV pairs all five rows by session seed. Runs allow up to 1,000 sessions and 1,000,000
  total rounds. A single long session gives only one observation of whether each strategy stopped.

### Manual Play

1. **Configure rules** (optional): click the gear icon to customise the rules or pick a preset
2. **Choose a counting system** (optional) in the header
3. **Bet** with the chip buttons
4. **Deal**: click "Deal" to start the round
5. **Decide**: hit, stand, double, split, surrender
6. **Strategy hints**: the tables on the left show the recommended play
7. **Track the count**: running and true count in the header
8. **Deviations**: when the count crosses an index, the centre hint shows the deviation

### Table Controls (bottom of the screen)

- **👀 Watch / 🪑 Join**: after stepping away the cards keep going to the other seats and you only count.
  Watched rounds touch neither the balance nor the statistics
- **🔄 Change table**: a freshly shuffled shoe, running count reset
- **Other players 0-5**: add computer players so the shoe is consumed like a real table
- **Your boxes 1-3**: how many consecutive boxes you bet
- **Your seat**: where you sit. Seats ahead of you act first, so you see more cards before deciding

All of these can only be changed between rounds.

### AI Auto-Play

1. **Start** the AI with the play button (▶) in the AI panel
2. **Speed**: the slider sets the game speed (10-5000ms)
3. **Money management**: 1/4 / 1/2 / 3/4 / full - the Kelly cap on the spread; it sets drawdown and ruin risk
4. **Back-counting and box spreading**: two checkboxes, on by default
5. **Watch the decisions**: live reasoning and statistics, including each bet's share of the bankroll
6. **Pause / resume** with ⏸ and ▶
7. **Stop** with ⏹ to stop and reset the AI statistics
8. **Retry**: if the AI gets stuck, click "Retry" in the error display

## Game Rules

### Default Configuration
- **Decks**: 6
- **Dealer**: stands on soft 17 (S17)
- **Blackjack pays**: 3:2
- **Double**: any two cards
- **Double after split**: allowed
- **Resplit**: up to 3 times (4 hands)
- **Resplit Aces**: not allowed
- **Hit split Aces**: not allowed
- **Late surrender**: allowed
- **Insurance**: offered on a dealer Ace
- **Penetration**: 75% (reshuffle with 1.5 decks left)
- **Starting bankroll**: $25,000
- **Minimum bet**: $25
- **Maximum bet**: $5,000

### Rule Customization
Everything is configurable in the settings panel:
- Deck count (1-8)
- Dealer soft 17 (hit/stand)
- Blackjack payout (6:5, 3:2, 2:1)
- Double restrictions
- Split / resplit rules
- Insurance availability
- Surrender options

### Money Rounding
Every payout is **exact** - nothing is rounded against the player:

| Scenario | Formula | Example ($25 bet)|
|------|------|--------------|
| Blackjack 3:2 | `bet × 2.5` | $62.50 |
| surrender | `bet × 0.5` | $12.50 |
| Insurance | costs `bet ÷ 2`, pays 2:1 | pay $12.50, win $37.50 |

Payouts are rounded to whole cents only, to keep 6:5 (`× 2.2`) from accumulating float noise.
An earlier version floored every payout, which measured as handing the house an extra **0.056%**.

## Card Counting Systems & Strategy Deviations

### Hi-Lo + Illustrious 18 (recommended for beginners)
**Tags**:
- **Low (2-6)**: +1
- **Neutral (7-9)**: 0
- **High (10-A)**: -1

**Profile**:
- **Type**: balanced, needs true-count conversion
- **Pros**: simple to learn, effective
- **Betting correlation**: 0.97
- **Playing efficiency**: 0.51

**Deviations**: Illustrious 18 (18 key plays)
- Insurance: TC >= +3
- 16 vs 10 surrender: TC >= 0
- 15 vs 10 stand: TC >= +4
- ... (18 in total)

### KO + KO Preferred (no true-count conversion)
**Tags**:
- **Low (2-7)**: +1
- **Neutral (8-9)**: 0
- **High (10-A)**: -1

**Profile**:
- **Type**: unbalanced, no true count needed
- **Pros**: simpler than Hi-Lo, no decks-remaining estimate
- **Betting correlation**: 0.98
- **Playing efficiency**: 0.55

**Deviations**: KO Preferred (14 plays)
- Insurance: RC >= +2 (measured here; the published value is +3)
- 16 vs 10 stand: Key Count (-4) or above
- 12 vs 4/5/6 hit: IRC (-20) or below
- ... (14 in total)

### Omega II + Omega II Matrix (advanced multi-level)
**Tags**:
- **+2 (4, 5)**: +2
- **+1 (2, 3, 7)**: +1
- **Neutral (8, 9, A)**: 0
- **-1 (9)**: -1
- **-2 (10, J, Q, K)**: -2

**Profile**:
- **Type**: balanced multi-level
- **Pros**: the highest theoretical accuracy
- **Cons**: more complex, needs practice
- **Betting correlation**: 0.99
- **Playing efficiency**: 0.67

**Deviations**: Omega II Matrix (17 indices)
- Insurance: TC >= +5 (measured here)
- 16 vs 10 stand: TC >= 0
- 10 vs 10 double: TC >= +9
- ... (17 in total)

### Zen Count + Zen Indices (precise multi-level)
**Tags**:
- **+2 (4, 5, 6)**: +2
- **+1 (2, 3, 7)**: +1
- **Neutral (8, 9)**: 0
- **-1 (A)**: -1
- **-2 (10, J, Q, K)**: -2

**Profile**:
- **Type**: balanced multi-level
- **Pros**: a good balance of accuracy and complexity
- **Betting correlation**: 0.96
- **Playing efficiency**: 0.63

**Deviations**: Zen Indices (21 indices)
- Insurance: TC >= +5 (measured here)
- 16 vs 10 stand: TC >= 0
- 11 vs A double: TC >= +1
- ... (21 in total)

### CAC2 + Catch 22 (Catch And Count 2)
**Tags**:
- **+2 (3, 4, 5)**: +2
- **+1 (2, 6, 7)**: +1
- **Neutral (8, 9)**: 0
- **-1 (A)**: -1
- **-2 (10, J, Q, K)**: -2

**Profile**:
- **Type**: balanced multi-level
- **Pros**: 22 deviations for broad coverage
- **Betting correlation**: 0.98
- **Playing efficiency**: 0.60

**Deviations**: Catch 22 (22 plays)
- Insurance: TC >= +5 (measured here)
- 16 vs 10 stand: TC >= 0
- Soft 19 vs 5/6 double: TC >= +2/+1
- 8 vs 5/6 double: TC >= +3
- ... (22 in total)

### Hi-Opt I + Hi-Opt I Indices (level 1, wants an Ace side count)
**Tags**:
- **+1**: 3, 4, 5, 6
- **0**: 2, 7, 8, 9, A
- **-1**: 10, J, Q, K

**Profile**:
- **Type**: balanced
- **Pros**: fewer cards to count than Hi-Lo, better playing efficiency
- **Cons**: the Ace counts 0; without a side count the betting correlation is only 0.88
- **Betting correlation**: 0.88 | **Playing efficiency**: 0.61

### Hi-Opt II + Hi-Opt II Indices (level 2, wants an Ace side count)
**Tags**:
- **+2**: 4, 5
- **+1**: 2, 3, 6, 7
- **0**: 8, 9, A
- **-2**: 10, J, Q, K

**Profile**:
- **Type**: balanced
- **Pros**: playing efficiency 0.67; second group in the back-counting backtest, third when playing every round
- **Betting correlation**: 0.91 | **Playing efficiency**: 0.67

### Uston APC + Uston APC Indices (level 3, wants an Ace side count)
**Tags**:
- **+3**: 5
- **+2**: 3, 4, 6, 7
- **+1**: 2, 8
- **0**: A
- **-1**: 9
- **-3**: 10, J, Q, K

**Profile**:
- **Type**: balanced
- **Pros**: the highest playing efficiency here (0.69)
- **Cons**: three levels and a value on nearly every card - the heaviest mental load
- **Betting correlation**: 0.91 | **Playing efficiency**: 0.69

> **The index tables of these four (RAPC below included) were measured by this project - they are not "Hi-Lo index × level".**
> The official tables for Hi-Opt I/II, Uston APC and Revere RAPC exist only in books or in
> Casino Vérité binaries, and no trustworthy full transcription exists online. Rather than copy
> numbers of unknown provenance, they were computed the way commercial software does it: every
> decision cell replayed 2,000,000 times with the real engine, EV measured as a function of the
> count, the crossing of the two actions' EVs taken as the index. Method and validation in
> [How the index tables were computed](#how-the-index-tables-were-computed).

### FELT + FELT-F index table (Fairly Easy Level Two)
**Tags**:
- **+2**: 3, 4, 5, 6
- **+1**: 2, 7
- **0**: 8, 9
- **-2**: 10, J, Q, K, **A**

**Profile**:
- **Type**: balanced, level 2
- **Pros**: **the Ace shares the ten's value, so no side count is needed** - betting correlation 0.98
- **Cons**: playing efficiency 0.55, weaker playing decisions than Hi-Opt II / Uston APC
- **Betting correlation**: 0.98 | **Playing efficiency**: 0.55
- **Source**: Norm Wattenberger, *Modern Blackjack*; derived from the Revere Point Count

**Index table**: the book's appendix **FELT-F (FELT-Full) risk-averse indices**, six decks S17,
30 plays, transcribed in full from the publication.

- **Insurance**: TC ≥ +6 (six decks; +3 single deck, +5 double deck)
- **Surrender**: 15v9 +4, 15vA +3, 14v9 +10, 14v10 +5, 14vA +8, 13v10 +13, 8,8v10 +1;
  and **stop surrendering** 16v9 below −1, 16v10 below −6, 16vA below −4, 15v10 below −1
- **Soft doubles**: A8v4 +7, A8v5 +3, A8v6 0, A7v2 +1, A4v4 0, A2v5 0
- **Hard doubles**: 11vA +2, 10v10 +13, 10vA +8, 9v2 +2, 9v7 +10, 8v4 +14, 8v5 +10, 8v6 +5;
  and **stop doubling** 11v10 below −9, 10v9 below −3, 9v3 below −2, 9v4 below −5

> The "stop" entries need a strict inequality (`direction: 'lt'`): the published "16v9 index −1"
> means surrender at −1 and above, **hit below −1**, while basic strategy already surrenders
> everywhere, so the deviation runs the other way. `StrategyDeviation.direction` therefore
> supports `gte`/`lte`/`gt`/`lt`.

Swapping FELT from "thresholds scaled by level" to the real FELT-F table was a large improvement,
which showed that multiplying Hi-Lo thresholds by a system's level is unreliable. That is why the
Hi-Opt I / Hi-Opt II / Uston APC / RAPC indices were later all **measured** -
see [How the index tables were computed](#how-the-index-tables-were-computed).

> The original "+42%, 9th to 4th place" came from the old 700,000-round sample and the old
> advantage lines, a sample size later shown to be too small to rank anything (see
> "A lesson first"). Every ranking in this README now comes from the full grid: **5,000,000
> betting rounds per system** plus 18,000 simulated sessions.

### REKO + REKO Indices (Ridiculously Easy KO)
**Tags** (same as KO):
- **+1**: 2, 3, 4, 5, 6, 7
- **0**: 8, 9
- **-1**: 10, J, Q, K, A

**Profile**:
- **Type**: unbalanced, no true-count conversion
- **Initial running count (published)**: 1 deck −1, 2 decks −5, 6 decks −20, 8 decks −27
  (other deck counts interpolated; `initialRunningCounts` in the code)
- **Pros**: **every index is +2** - nothing else to memorise
- **Betting correlation**: 0.98 | **Playing efficiency**: 0.55
- **Source**: [QFIT — A Simple Card Counting Strategy](https://www.qfit.com/simplecardcountingstrategy.htm)

**Index table** (every threshold = running count +2):
- Insurance
- Stand: 16 vs 10, 15 vs 10, 12 vs 2, 12 vs 3, 12 vs 4
- Double: 11 vs A, 10 vs A, 9 vs 2, 9 vs 7, 8 vs 5, 8 vs 6, A8 vs 5, A8 vs 6

### RAPC + RAPC Indices (Revere Advanced Point Count)
**Tags**:
- **+4**: 5
- **+3**: 3, 4, 6
- **+2**: 2, 7
- **0**: 8
- **-1**: 9
- **-3**: 10, J, Q, K
- **-4**: A

**Profile**:
- **Type**: balanced, level 4
- **Pros**: **betting correlation 1.00** - the only perfect one here; the tags track almost exactly
  what removing each card does to the advantage. Measured edge per box 2.06%, the highest of all
- **Cons**: four levels and a value on nearly every card - far heavier mental load than the others;
  playing efficiency 0.53 is in the back half
- **Betting correlation**: 1.00 | **Playing efficiency**: 0.53
- **Source**: [QFIT — Revere RAPC](https://www.qfit.com/cardcounting/Revere-RAPC/)

## AI Betting and Money Management

Every AI decision was backtested; the numbers and their derivation are in the next chapter.

### Bet sizing: a 1-12 spread anchored to Kelly

The AI bets a **1-2-4-8-12 unit spread** (the accepted ceiling for six decks - a wider spread draws
attention faster than it earns), but "how much a unit is" is not a fixed chip. Kelly sets it from the
**live bankroll**, so the whole spread shrinks on a losing run:

```
unit         = Kelly bet at the entry count ÷ units the spread asks for at the entry count
wanted       = unit × spread units(count)                      (1, 2, 4, 8, 12)
staked       = min(wanted, Kelly total for that many boxes)    ← Kelly is always the cap
Kelly bet    = kellyFraction × edge(count) / [ variance × (1 + (boxes−1) × correlation) ] × bankroll
```

- **edge(count)**: every counting system carries its own measured line (`CountingSystem.edgeModel`)
- **variance = 1.311** (per unit staked, per round), **spot correlation = 0.363**
- **kellyFraction** defaults to **1/2**; the panel offers 1/4, 1/2, 3/4, 1
- **Boxes first**: the money is spread over as many boxes as can each carry a unit (up to 3)
  before chips stack on any of them. Two units are two boxes of one unit, not one box of two -
  the same total on more boxes has less variance, and the table sees a pile of small bets rather
  than one big one.

What it looks like (Hi-Lo, half Kelly, $25 chips):

| Bankroll | Unit | TC +2 (entry) | TC +3 | TC +4 and up |
|-----:|-----:|------------:|------:|---------:|
| $25,000 | $12.5 | 3 boxes × $25 = $75 | 3 × $25 | 3 × $50 = $150 |
| $50,000 | $31.25 | 3 × $50 = $150 | 3 × $75 | 3 × $125 = $375 |
| $100,000 | $62.5 | 3 × $75 = $225 | 3 × $175 | 3 × $250 = $750 |

At $25,000 the chip size flattens the spread into two levels ($75 / $150); the 1-12 shape only
appears from about $50,000 up.

This bets **less** than pure Kelly: pure half Kelly at $25,000 and TC +6 puts $325 on one box, the
spread puts $150 (three boxes of $50). Growth is slower; drawdown and ruin are lower and the bets do
not stand out. Both are compared in [Backtest Method and Data](#backtest-method-and-data).

### When to sit in: back-counting (Wonging)

Below `betThresholds[1]` (+2 for Hi-Lo) the AI steps out and watches; it sits back in once the count
is at or above it. This needs at least one computer player (otherwise no cards come out while watching)
and a table that allows mid-shoe entry.

### Box spreading

The number of boxes is no longer a separate decision - the spread sets it: however many units the
spread asks for, that many boxes open first (up to 3). The entry count already asks for 4 units, so
whenever the AI sits down it is nearly always on three boxes. The three-box Kelly total already
divides by the correlation term; no extra discount is applied.

**Side effect: three boxes burn a good shoe fast.** Two more hands per round means a third fewer
rounds per shoe, so the high-count stretches end sooner - with one box Hi-Lo has 20% of its rounds
above the entry count, with three boxes in real play only 11% (see the measurement table in the
backtest chapter).

### Dead shoe - change table

`ShoeAnalysis.getMaxAchievableTrueCount()` takes the **actual unseen composition**, deals the
highest-tagged cards first and computes the **ceiling** the true count could reach before the cut
card. Ceiling below the entry count → waiting is pointless → change table.

This is a hard ceiling, not a forecast: the true count is a martingale, its expectation is always
its current value, so "it probably won't improve" is never a reason to leave - only "it cannot".

## Backtest Method and Data

None of the defaults above were picked by feel; all of them come from measuring **this engine
itself**. Method, data and known limits are listed below so you can rerun or overturn them.

### Method

1. **Collect**: run **flat-bet** rounds through the real `gameReducer` + `AIPlayer` + `Shoe`
   (**5,000,000 betting rounds** per system, about 25-40 million rounds dealt), recording the
   true count at the moment of each bet and the round's result in units of one bet.
   Flat betting is essential - with a spread you cannot separate "edge" from "bet more".
   This step produces each system's advantage line (`edgeModel`, used for Kelly sizing).
   The bankroll grid is measured a second time with the **frontend's headless twin** (60 million
   rounds per system): still flat bets, but boxes, back-counting and table changes follow the app's
   real behaviour, because the count path of three-box play differs a lot from one box.
2. **Regress**: weighted least squares over the true-count buckets gives "edge = a + b × count".
3. **Resample**: keep every bucket's **actual result distribution** (not a normal approximation)
   and the **real true-count sequence**, and run thousands of independent bankroll paths from
   them. The real sequence matters because high counts come in clusters and so do big bets -
   assuming independent rounds understates the risk of ruin.

The simulation scripts are one-off analysis code and not in the repo, but every input comes from
the real logic under `src/`, so any strategy change shows up in the numbers directly.

### The three measured constants

| Constant | Value | Note |
|------|-----|------|
| Variance per round | **1.311** | per unit staked |
| Spot correlation | **0.363** | measured with 2 and 3 boxes, same result |
| Advantage line | one per system | see `CountingSystem.edgeModel` |

Hi-Lo's measured edge (six decks, S17, DAS, late surrender, 3:2):

| True count | Rounds | Measured edge | 95% error |
|-----:|-----:|--------:|--------:|
| −2 | 2,168,544 | −1.615% | ±0.153% |
| 0 | 6,877,298 | −0.307% | ±0.085% |
| +2 | 2,187,358 | +0.638% | ±0.150% |
| +4 | 692,065 | +1.634% | ±0.268% |
| +6 | 220,177 | +3.763% | ±0.484% |
| +8 | 63,020 | +5.098% | ±0.911% |

(Every system was measured to **5,000,000 betting rounds** - 24,700,002 rounds dealt for Hi-Lo.
The previous version had 700,000 rounds and under 150,000 betting rounds; the error on a system's
mean edge was 7 times what it is now. The consequences are in "A lesson first" below.)

> **Two measurement traps**, recorded so they are not repeated:
> 1. Clamping every true count beyond ±8 into the edge buckets rotated the regression line and
>    overstated the edge by a third.
> 2. Mapping the other systems onto Hi-Lo's curve through `betThresholds` **over-bet KO by 26%** -
>    a running count is not divided by decks remaining, so it cannot be converted that way.
>
> Every system is now fitted on its own, and **only over the counts it actually bets into**
> (extrapolating to low counts distorts the line).

### How the index tables were computed

The deviation thresholds of Hi-Opt I, Hi-Opt II, Uston APC and Revere RAPC used to be the
Illustrious 18's Hi-Lo thresholds multiplied by the system's level (×1 / ×2 / ×3 / ×4). This version
replaces them with **measured index tables**.

#### Why not copy a published table

A search came first; the conclusion was that no trustworthy full transcription exists for these four:

- [QFIT — Hi-Opt I](https://www.qfit.com/cardcounting/Hi-Opt-I/),
  [Uston APC](https://www.qfit.com/cardcounting/Uston-APC/),
  [Revere RAPC](https://www.qfit.com/cardcounting/Revere-RAPC/): tags and correlations only,
  **no index tables**.
- [blackjackinfo thread 8977](https://www.blackjackinfo.com/community/threads/strategy-numbers-for-hi-opt-i.8977/),
  [Wizard of Vegas thread 21609](https://wizardofvegas.com/forum/gambling/blackjack/21609-hi-lo-and-hi-opt-indices/):
  no numbers, both point to the Casino Vérité free downloads.
- Deep Net Technologies' Hi-Opt I document only names the index sets ("Multi1", "Single1");
  the numbers live in Palm OS `.pdb` binaries.
- The only full Hi-Opt I table found is on [textfiles.com](http://textfiles.com/fun/hi-opt-1.txt),
  but it is for **single deck** and its author writes *"I do not guarantee that these tables are correct."*
- The authoritative sources are books: Humble & Cooper, *The World's Greatest Blackjack Book*;
  Uston, *Million Dollar Blackjack*; Revere, *Playing Blackjack as a Business*.

Copying numbers of unknown provenance for a different deck count is worse than computing them. So they were computed.

#### Algorithm

The same approach commercial software (CVData and the like) uses to generate index tables, done here by Monte Carlo:

1. **Replay every decision cell 2,000,000 times.** A cell is (the shape of the player's two cards ×
   the dealer's upcard) - 280 cells covering hard 8-17, soft A2-A9 and every pair against dealer 2-A.
   Each trial starts from a six-deck shoe **dealt to a random depth**, minus the three cards on the table.
2. **Play every candidate action in the same trial**, from the same remaining shoe and the same
   dealer hole card (common random numbers). "How much better is standing than hitting" is then a
   directly measured difference, not the difference of two noisy averages - one to two orders of
   magnitude less error.
3. **Regress EV(deviation) − EV(basic) on the count**; where the line crosses zero is the index.
   The standard error of that crossing is computed too, and cells with too much error are dropped.
4. **Rank by "what it is worth per round"**: the fitted EV difference weighted by the **true-count
   distribution of real play** (a 700,000-round count path), times how often the hand comes up.
   Keep the top 22. That is exactly the rule the Illustrious 18 was selected by.

Every trial records all 11 systems' counts at once, so one pass produces 11 index tables.

#### Validation: checking the generator against Hi-Lo

Hi-Lo has published answers, so the same generator was run on Hi-Lo first to see whether it
reproduces the Illustrious 18 and the Fab 4:

| Play | Published index (Illustrious 18 / Fab 4) | Measured here | Rounded | Diff |
|------|--------------------------------:|----------:|--------:|---:|
| Insurance | +3 | 2.91 | +3 | ✅ same |
| 16 vs 10 stand | 0 | 1.15 | +1 | +1 |
| 15 vs 10 stand | +4 | 3.45 | +3 | -1 |
| 10,10 vs 5 split | +5 | 4.86 | +5 | ✅ same |
| 10,10 vs 6 split | +4 | 4.45 | +4 | ✅ same |
| 10 vs 10 double | +4 | 3.93 | +4 | ✅ same |
| 12 vs 3 stand | +2 | 2.31 | +2 | ✅ same |
| 12 vs 2 stand | +3 | 3.64 | +4 | +1 |
| 11 vs A double | +1 | 0.58 | +1 | ✅ same |
| 9 vs 2 double | +1 | 1.03 | +1 | ✅ same |
| 10 vs A double | +4 | 3.56 | +4 | ✅ same |
| 9 vs 7 double | +3 | 3.28 | +3 | ✅ same |
| 16 vs 9 stand | +5 | 5.14 | +5 | ✅ same |
| 13 vs 2 stand | -1 | -0.31 | 0 | +1 |
| 12 vs 4 stand | 0 | 0.43 | 0 | ✅ same |
| 12 vs 5 stand | -2 | -1.24 | -1 | +1 |
| 12 vs 6 stand | -1 | -0.77 | -1 | ✅ same |
| 13 vs 3 stand | -2 | -1.86 | -2 | ✅ same |
| 14 vs 10 surrender (Fab 4) | +3 | 3.25 | +3 | ✅ same |
| 15 vs 9 surrender (Fab 4) | +2 | 2.09 | +2 | ✅ same |
| 15 vs 10 surrender (Fab 4) | 0 | -0.51 | -1 | -1 |

**15 of 21 plays exactly, the other 6 off by 1, none off by 2 or more.**

The ones off by 1 have specific reasons:
- **16 vs 10**: the published index averages over "every 16"; this project measured 10+6.
  This cell is notoriously composition-dependent (10-6 and 9-7 differ by more than 2).
- **15 vs 10 / 15 vs 10 surrender**: this project defaults to **late surrender**, where basic
  strategy already surrenders 15 vs 10, so the reference point differs from a no-surrender table.
- The rest (12 vs 2, 12 vs 5, 13 vs 2) are within ±0.5 of a rounding boundary.

#### What the old "× level" got wrong

The same measurement applied to the four systems, against the old scaled values:

| Play | Hi-Opt I<br>old (×1) → measured | Hi-Opt II<br>old (×2) → measured | Uston APC<br>old (×3) → measured | RAPC<br>old (×4) → measured |
|------|---:|---:|---:|---:|
| 16 vs 10 stand | 0 → **+1** | 0 → **+1** | 0 → **+2** | 0 → **+3** |
| 15 vs 10 stand | +4 → **+3** | +8 → **+5** | +12 → **+7** | +16 → **+11** |
| 10,10 vs 5 split | +5 → **+5** | +10 → **+8** | +15 → **+12** | +20 → **+16** |
| 10,10 vs 6 split | +4 → **+4** | +8 → **+7** | +12 → **+11** | +16 → **+15** |
| 10 vs 10 double | +4 → **+4** | +8 → **+7** | +12 → **+9** | +16 → **+11** |
| 12 vs 3 stand | +2 → **+2** | +4 → **+3** | +6 → **+4** | +8 → **+7** |
| 12 vs 2 stand | +3 → **+2** | +6 → **+5** | +9 → **+6** | +12 → **+11** |
| 11 vs A double | +1 → **+1** | +2 → **+1** | +3 → **+2** | +4 → **+2** |
| 9 vs 2 double | +1 → **+1** | +2 → **+2** | +3 → **+2** | +4 → **+3** |
| 10 vs A double | +4 → **+4** | +8 → **+6** | +12 → **+9** | +16 → **+11** |
| 9 vs 7 double | +3 → **+3** | +6 → **+6** | +9 → **+9** | +12 → **+11** |
| 16 vs 9 stand | +5 → **+4** | +10 → **+8** | +15 → **+13** | +20 → **+19** |
| 13 vs 2 hit | -1 → **0** | -2 → **-1** | -3 → **-1** | -4 → **-1** |
| 12 vs 4 hit | 0 → **0** | 0 → **0** | 0 → **0** | 0 → **+1** |
| 12 vs 5 hit | -2 → **-1** | -4 → **-2** | -6 → **-3** | -8 → **-4** |
| 12 vs 6 hit | -1 → **-1** | -2 → **-1** | -3 → **-2** | -4 → **-3** |
| 13 vs 3 hit | -2 → **-1** | -4 → **-3** | -6 → **-4** | -8 → **-5** |
| **Mean deviation** | 0.47 TC | 1.28 TC | 1.92 TC | 2.45 TC |

- **Hi-Opt I (level 1) is off by only 0.47 on average** - same level as Hi-Lo, so the scaling was nearly right.
- The higher the level, the further off: **RAPC is off by 2.45 on average**.
- And the direction is consistent: **the old table always demanded a more extreme count than the
  real crossing**, so it failed to deviate when it should have and left money on the table. The
  reason: **the true-count scale is not the level**. Measured true-count standard deviations are
  Hi-Lo 2.36, Hi-Opt I 2.12, Hi-Opt II 3.94, Uston APC 5.94, RAPC 7.52 - ratios to Hi-Lo of
  0.90 / 1.67 / 2.51 / 3.18, not 1 / 2 / 3 / 4.

#### What the swap is worth

Using the same EV curves, the old and new tables were each valued over the **full true-count
distribution** ("how much more per round") - no further simulation, so no extra noise:

| System | Old table (× level) | New table (measured) | Gain |
|------|------------:|-----------:|-----:|
| Hi-Opt I | 0.0508% | 0.0896% | **+0.0388%**/round（×1.76） |
| Hi-Opt II | 0.0561% | 0.1021% | **+0.0460%**/round（×1.82） |
| Uston APC | 0.0551% | 0.1034% | **+0.0483%**/round（×1.88） |
| RAPC | 0.0430% | 0.0887% | **+0.0457%**/round（×2.06） |

In other words, **switching to measured indices roughly doubles the value of index play**.
(Flat-bet weighting; real play bets more at high counts, which is exactly where deviations fire
most, so the effect on returns is larger - see the full backtest below.)

#### The generated tables

"Value/round" = how much more this index earns per round dealt, averaged over the whole count
distribution, in units of one bet.

**Hi-Opt I** (true-count SD 2.12)

| # | Hand | Dealer | Basic | Deviation | Index | Measured crossing | Value/round |
|--:|------|-----|---------|-----|-----:|-----------:|--------:|
| 1 | Insurance | A | decline | take | TC ≥ +3 | 2.55 | — |
| 2 | 15 | 10 | surrender | hit | TC ≤ 0 | -0.46 ± 0.03 | 1.80e-4 |
| 3 | 12 | 4 | stand | hit | TC ≤ 0 | 0.13 ± 0.06 | 0.90e-4 |
| 4 | 11 | A | double | hit | TC ≤ +1 | 0.79 ± 0.03 | 0.86e-4 |
| 5 | 13 | 2 | stand | hit | TC ≤ 0 | -0.46 ± 0.07 | 0.64e-4 |
| 6 | 12 | 6 | stand | hit | TC ≤ -1 | -0.79 ± 0.05 | 0.48e-4 |
| 7 | 14 | 10 | hit | surrender | TC ≥ +3 | 2.54 ± 0.09 | 0.39e-4 |
| 8 | 16 | 9 | surrender | hit | TC ≤ 0 | -0.16 ± 0.05 | 0.37e-4 |
| 9 | 12 | 5 | stand | hit | TC ≤ -1 | -1.26 ± 0.07 | 0.36e-4 |
| 10 | 13 | 3 | stand | hit | TC ≤ -1 | -1.40 ± 0.07 | 0.36e-4 |
| 11 | 16 | 10 | surrender | hit | TC ≤ -3 | -2.52 ± 0.09 | 0.32e-4 |
| 12 | 12 | 3 | hit | stand | TC ≥ +2 | 1.60 ± 0.08 | 0.28e-4 |
| 13 | 9 | 2 | hit | double | TC ≥ +1 | 0.73 ± 0.08 | 0.21e-4 |
| 14 | 15 | 9 | hit | surrender | TC ≥ +2 | 1.73 ± 0.04 | 0.20e-4 |
| 15 | 15 | A | hit | surrender | TC ≥ +1 | 1.10 ± 0.06 | 0.18e-4 |
| 16 | 9 | 3 | double | hit | TC ≤ -1 | -0.97 ± 0.06 | 0.16e-4 |
| 17 | 12 | 2 | hit | stand | TC ≥ +2 | 2.40 ± 0.10 | 0.16e-4 |
| 18 | 13 | 4 | stand | hit | TC ≤ -3 | -2.76 ± 0.10 | 0.15e-4 |
| 19 | 10 | 9 | double | hit | TC ≤ -1 | -1.38 ± 0.12 | 0.12e-4 |
| 20 | A8 | 6 | stand | double | TC ≥ +1 | 0.74 ± 0.04 | 0.11e-4 |
| 21 | 11 | 10 | double | hit | TC ≤ -4 | -3.70 ± 0.15 | 0.11e-4 |
| 22 | A2 | 5 | double | hit | TC ≤ 0 | -0.15 ± 0.07 | 0.11e-4 |
| 23 | 8 | 6 | hit | double | TC ≥ +2 | 1.57 ± 0.05 | 0.10e-4 |

**Hi-Opt II** (true-count SD 3.94)

| # | Hand | Dealer | Basic | Deviation | Index | Measured crossing | Value/round |
|--:|------|-----|---------|-----|-----:|-----------:|--------:|
| 1 | Insurance | A | decline | take | TC ≥ +4 | 4.40 | — |
| 2 | 15 | 10 | surrender | hit | TC ≤ -1 | -0.94 ± 0.10 | 1.60e-4 |
| 3 | 12 | 4 | stand | hit | TC ≤ 0 | 0.50 ± 0.10 | 1.07e-4 |
| 4 | 11 | A | double | hit | TC ≤ +1 | 1.24 ± 0.07 | 0.86e-4 |
| 5 | 13 | 2 | stand | hit | TC ≤ -1 | -0.80 ± 0.10 | 0.70e-4 |
| 6 | 12 | 6 | stand | hit | TC ≤ -1 | -1.37 ± 0.10 | 0.54e-4 |
| 7 | 14 | 10 | hit | surrender | TC ≥ +4 | 4.25 ± 0.11 | 0.47e-4 |
| 8 | 12 | 5 | stand | hit | TC ≤ -2 | -1.93 ± 0.12 | 0.44e-4 |
| 9 | 13 | 3 | stand | hit | TC ≤ -3 | -2.87 ± 0.11 | 0.35e-4 |
| 10 | 16 | 9 | surrender | hit | TC ≤ -1 | -0.59 ± 0.10 | 0.35e-4 |
| 11 | 16 | 10 | surrender | hit | TC ≤ -5 | -4.79 ± 0.11 | 0.32e-4 |
| 12 | 12 | 3 | hit | stand | TC ≥ +3 | 2.73 ± 0.16 | 0.31e-4 |
| 13 | 9 | 3 | double | hit | TC ≤ -2 | -1.56 ± 0.10 | 0.21e-4 |
| 14 | 9 | 2 | hit | double | TC ≥ +2 | 1.68 ± 0.09 | 0.20e-4 |
| 15 | 12 | 2 | hit | stand | TC ≥ +5 | 4.57 ± 0.18 | 0.16e-4 |
| 16 | 13 | 4 | stand | hit | TC ≤ -5 | -5.08 ± 0.13 | 0.16e-4 |
| 17 | 11 | 10 | double | hit | TC ≤ -6 | -6.37 ± 0.23 | 0.15e-4 |
| 18 | 15 | 9 | hit | surrender | TC ≥ +4 | 3.65 ± 0.13 | 0.14e-4 |
| 19 | 10 | 9 | double | hit | TC ≤ -2 | -2.46 ± 0.15 | 0.14e-4 |
| 20 | 14 | 2 | stand | hit | TC ≤ -5 | -5.09 ± 0.16 | 0.13e-4 |
| 21 | 15 | A | hit | surrender | TC ≥ +2 | 2.45 ± 0.14 | 0.13e-4 |
| 22 | 8 | 6 | hit | double | TC ≥ +2 | 2.41 ± 0.09 | 0.11e-4 |
| 23 | A8 | 6 | stand | double | TC ≥ +1 | 1.15 ± 0.10 | 0.11e-4 |

**Uston APC** (true-count SD 5.94)

| # | Hand | Dealer | Basic | Deviation | Index | Measured crossing | Value/round |
|--:|------|-----|---------|-----|-----:|-----------:|--------:|
| 1 | Insurance | A | decline | take | TC ≥ +7 | 6.68 | — |
| 2 | 15 | 10 | surrender | hit | TC ≤ -1 | -1.41 ± 0.10 | 1.59e-4 |
| 3 | 12 | 4 | stand | hit | TC ≤ 0 | 0.32 ± 0.15 | 0.97e-4 |
| 4 | 11 | A | double | hit | TC ≤ +2 | 1.99 ± 0.10 | 0.88e-4 |
| 5 | 13 | 2 | stand | hit | TC ≤ -1 | -1.09 ± 0.13 | 0.79e-4 |
| 6 | 14 | 10 | hit | surrender | TC ≥ +6 | 5.82 ± 0.20 | 0.53e-4 |
| 7 | 12 | 6 | stand | hit | TC ≤ -2 | -2.06 ± 0.15 | 0.53e-4 |
| 8 | 13 | 3 | stand | hit | TC ≤ -4 | -3.64 ± 0.16 | 0.44e-4 |
| 9 | 12 | 5 | stand | hit | TC ≤ -3 | -3.07 ± 0.16 | 0.42e-4 |
| 10 | 12 | 3 | hit | stand | TC ≥ +4 | 4.10 ± 0.19 | 0.31e-4 |
| 11 | 16 | 9 | surrender | hit | TC ≤ -1 | -1.07 ± 0.14 | 0.30e-4 |
| 12 | 16 | 10 | surrender | hit | TC ≤ -8 | -7.62 ± 0.21 | 0.26e-4 |
| 13 | 9 | 2 | hit | double | TC ≥ +2 | 2.08 ± 0.14 | 0.23e-4 |
| 14 | 9 | 3 | double | hit | TC ≤ -2 | -2.24 ± 0.13 | 0.22e-4 |
| 15 | 13 | 4 | stand | hit | TC ≤ -7 | -7.09 ± 0.16 | 0.20e-4 |
| 16 | 12 | 2 | hit | stand | TC ≥ +6 | 6.47 ± 0.21 | 0.17e-4 |
| 17 | 11 | 10 | double | hit | TC ≤ -9 | -9.07 ± 0.34 | 0.16e-4 |
| 18 | 15 | 9 | hit | surrender | TC ≥ +5 | 5.34 ± 0.18 | 0.14e-4 |
| 19 | 14 | 2 | stand | hit | TC ≤ -8 | -7.79 ± 0.24 | 0.13e-4 |
| 20 | 15 | A | hit | surrender | TC ≥ +4 | 3.66 ± 0.20 | 0.13e-4 |
| 21 | 10 | 9 | double | hit | TC ≤ -4 | -4.15 ± 0.25 | 0.12e-4 |
| 22 | A8 | 6 | stand | double | TC ≥ +2 | 2.13 ± 0.16 | 0.10e-4 |
| 23 | 8 | 6 | hit | double | TC ≥ +4 | 3.98 ± 0.15 | 0.10e-4 |

**RAPC** (true-count SD 7.52)

| # | Hand | Dealer | Basic | Deviation | Index | Measured crossing | Value/round |
|--:|------|-----|---------|-----|-----:|-----------:|--------:|
| 1 | Insurance | A | decline | take | TC ≥ +10 | 9.76 | — |
| 2 | 15 | 10 | surrender | hit | TC ≤ -1 | -1.32 ± 0.14 | 1.76e-4 |
| 3 | 12 | 4 | stand | hit | TC ≤ +1 | 1.05 ± 0.23 | 0.94e-4 |
| 4 | 13 | 2 | stand | hit | TC ≤ -1 | -1.14 ± 0.19 | 0.70e-4 |
| 5 | 11 | A | double | hit | TC ≤ +2 | 1.82 ± 0.14 | 0.67e-4 |
| 6 | 14 | 10 | hit | surrender | TC ≥ +9 | 8.65 ± 0.28 | 0.44e-4 |
| 7 | 12 | 6 | stand | hit | TC ≤ -3 | -3.12 ± 0.34 | 0.36e-4 |
| 8 | 16 | 9 | surrender | hit | TC ≤ -1 | -0.90 ± 0.17 | 0.35e-4 |
| 9 | 12 | 5 | stand | hit | TC ≤ -4 | -4.26 ± 0.25 | 0.34e-4 |
| 10 | 13 | 3 | stand | hit | TC ≤ -5 | -5.35 ± 0.26 | 0.33e-4 |
| 11 | 16 | 10 | surrender | hit | TC ≤ -9 | -9.39 ± 0.24 | 0.29e-4 |
| 12 | 9 | 2 | hit | double | TC ≥ +3 | 3.10 ± 0.19 | 0.18e-4 |
| 13 | 9 | 3 | double | hit | TC ≤ -3 | -3.13 ± 0.18 | 0.18e-4 |
| 14 | 12 | 3 | hit | stand | TC ≥ +7 | 7.13 ± 0.32 | 0.18e-4 |
| 15 | 15 | A | hit | surrender | TC ≥ +4 | 3.68 ± 0.25 | 0.17e-4 |
| 16 | 15 | 9 | hit | surrender | TC ≥ +7 | 6.81 ± 0.20 | 0.16e-4 |
| 17 | 13 | 4 | stand | hit | TC ≤ -10 | -10.26 ± 0.40 | 0.15e-4 |
| 18 | A8 | 6 | stand | double | TC ≥ +2 | 1.53 ± 0.19 | 0.12e-4 |
| 19 | 10 | 10 | hit | double | TC ≥ +11 | 11.09 ± 0.66 | 0.11e-4 |
| 20 | 10 | 9 | double | hit | TC ≤ -5 | -5.42 ± 0.36 | 0.11e-4 |
| 21 | 10,10 | 6 | stand | split | TC ≥ +15 | 14.70 ± 0.29 | 0.11e-4 |
| 22 | 14 | 2 | stand | hit | TC ≤ -11 | -10.94 ± 0.35 | 0.11e-4 |
| 23 | A8 | 5 | stand | double | TC ≥ +3 | 3.48 ± 0.23 | 0.10e-4 |

#### Insurance indices, corrected along the way

The expectation of insurance is `3 × P(hole card is a ten) − 1`, which can be computed directly on
each remaining shoe with no hands played. Measured the same way over 4,000,000 shoes:

| System | Before | Measured crossing | Now |
|------|-----:|-----------:|-----:|
| Hi-Lo | +3 | 2.91 | +3 (unchanged; matches the published value) |
| KO | +3 | 1.89 | **+2** |
| Omega II | +6 | 5.02 | **+5** |
| Zen | +3 | 4.75 | **+5** |
| CAC2 | +3 | 4.75 | **+5** |
| Hi-Opt I | +3 | 2.55 | +3 (unchanged) |
| Hi-Opt II | +6 | 4.40 | **+4** |
| Uston APC | +9 | 6.68 | **+7** |
| FELT | +6 | 5.42 | +6 (unchanged; keeps the published FELT-F value) |
| REKO | +2 | 1.89 | +2 (unchanged; matches the published value) |
| RAPC | +12 | 9.76 | **+10** |

Zen and CAC2 at +3 were the worst of these: both are level-2 counts whose threshold should be near
+5, so +3 meant **buying insurance when it should not be bought**.

#### Measured along the way: the Illustrious 18 is not optimal at a table with surrender

Running the generator on Hi-Lo also measured this, under the project's default rules (**late surrender on**):

| Hi-Lo index table | Value/round |
|------|------:|
| The repo's current Illustrious 18 | 0.0467% |
| Transcription corrected (16/15 vs 10 back to the published "stand") | **−0.0131%** |
| Top 22 measured by the same generator | **0.0854%** |

Three things:

1. The repo's `illustrious18.ts` transcribed "16 vs 10 **stand** at TC ≥ 0" and "15 vs 10 **stand**
   at TC ≥ +4" as "**surrender**". Basic strategy already surrenders both hands when surrender is
   available, so the two entries do nothing.
2. **Correcting them back to the published "stand" makes things worse.** The measured EV of standing
   on 16 vs 10 is −0.53 to −0.60 across TC −10 to +9, always below surrender's −0.50. Those two
   Illustrious 18 indices were computed for tables **without** surrender; with surrender the right
   play is basic strategy's surrender, switching to a hit only at **very low** counts (TC ≤ −3).
3. So Hi-Lo has the same room to improve: the measured top 22 are worth 0.0854%, nearly twice the current set.

The project **keeps the published Illustrious 18** (the hard lock between system and strategy is
deliberate; what a user learns should be the real thing). The numbers are recorded here only.

### Money management: why half Kelly

Starting at $25,000, 20,000 rounds per session, 4,000 sessions:

| Money management | Ruin | Halved | Median | Avg max drawdown |
|--------------|-------:|--------:|-------:|------------:|
| Fixed $25 unit, 1-12 spread (old) | **5.7%** | 25.4% | $43,275 | 48.2% |
| Full Kelly | 2.9% | 48.7% | $41,725 | 73.9% |
| 3/4 Kelly | 0.6% | 34.1% | $41,188 | 63.5% |
| **Half Kelly + back-counting** | **0.0%** | **11.3%** | **$42,838** | 46.2% |
| 1/4 Kelly | 0.0% | 3.6% | $30,238 | 31.0% |

Half Kelly with back-counting reaches nearly the same median as the old version with **ruin down from 5.7% to 0%**.

> The current version is back on a 1-12 spread, with one difference from the "old" one: the old
> unit was a fixed $25 - down to $10,000 it was still betting 12 × $25; the current unit is the Kelly
> bet at the entry count divided by the spread's units there, **scaling with the bankroll**, and
> every level is capped by Kelly. Ruin came from "bets that do not shrink with the bankroll", not
> from the spread itself. The "full / 3/4 / half / 1/4 Kelly" rows in this table are pure Kelly on
> one box and were used to choose kellyFraction; the spread's full numbers are in the grid below.

Over-betting is a pure loss, not "high risk, high reward":

| Kelly multiple | Median | Halved |
|-----------:|-------:|--------:|
| 1.0 × | $60,475 | 35.4% |
| 1.3 × | **$55,988** | **51.4%** |

At 1.3× Kelly the growth is lower and the risk half again as high.

### Can it climb back after a fall

Half Kelly, TC ≥ +2, target: back to $25,000:

| Start | 5k rounds | 10k rounds | 20k rounds | 50k rounds | 100k rounds | Median rounds needed |
|------|-----:|------:|------:|------:|-------:|----------:|
| $14,863 (worst 5%) | 20.9% | 46.6% | 70.8% | 91.5% | 98.5% | 11,144 rounds |
| $12,500 (half) | 8.2% | 29.4% | 58.9% | 87.5% | 97.6% | 16,253 rounds |
| $6,250 (quarter) | 0.0% | 1.4% | 16.3% | 63.1% | 90.5% | 36,365 rounds |

Given enough rounds it nearly always climbs back, but **below a quarter it gets hard** - not because
the odds change, but because the $25 table minimum starts forcing over-bets:

| Start | Share of rounds the table minimum forces an over-bet |
|------|-------------------------:|
| $12,500 | 0.2% |
| $6,250 | **31.9%** |
| $2,813 | **92.0%** |

Half Kelly at TC +2 wants 0.34% of the bankroll. Below about **$7,400** the $25 minimum is already an
over-bet and proportional betting's self-protection is gone. `getRecommendedBankroll()` computes this threshold.

### Entry-count sweep

Half Kelly, fixed rounds dealt:

| Entry count | Play rate | Halved | Worst | Median |
|----------|------:|--------:|-----:|-------:|
| No back-counting (every round) | 100% | 7.5% | $0 | $39,763 |
| TC ≥ +1 | 36.3% | 3.7% | $4,413 | $43,675 |
| **TC ≥ +2** | **20.1%** | **3.3%** | **$5,788** | **$44,025** |
| TC ≥ +3 | 11.3% | 2.9% | $5,863 | $43,450 |
| TC ≥ +4 | 6.3% | 1.6% | $8,275 | $42,275 |
| TC ≥ +6 | 2.0% | 0.6% | $8,438 | $34,500 |

**The optimum is flat**: from break-even up to +2 growth does not change, and only above that does
it decline. +2 is taken because, within that flat region, it has the better downside and half the
exposure time.

### Eleven systems × two frames × four money-management modes

#### A lesson first: most of the previous ranking was noise

In the previous grid (700,000 rounds per system) CAC2 was first in frame A at half Kelly ($80,717);
remeasured at 2,000,000 rounds it dropped to the back half ($50,917). The code had not changed - not
a line of CAC2's tags, Catch 22 or the resolver - **both numbers were inside the measurement error**.

The check was direct: the same code, CAC2 remeasured 9 times independently at 700,000 rounds, each
run through the grid:

| Independent run | Mean edge on bet rounds | Frame A half-Kelly median | Frame B half-Kelly median |
|---|---:|---:|---:|
| #1 | 2.06% | $87,183 | $129,400 |
| #2 | 0.99% | **$32,413** | $35,117 |
| #3 | 2.23% | **$100,933** | $149,413 |
| #4 | 1.29% | $53,629 | $68,217 |
| #5 | 1.87% | $70,667 | $95,988 |
| #6 | 2.09% | $64,508 | $87,175 |
| #7 | 2.02% | $70,563 | $96,150 |
| #8 | 0.88% | $37,817 | $43,254 |
| 2M rounds | 1.59% | $50,963 | $64,121 |

The same system, medians from $32k to $101k - a factor of 3. Three layers of cause:

1. **Too few betting rounds.** CAC2 enters at TC ≥ 4; of 700,000 rounds only about 107,000 were
   actually bet. With a per-round SD of 1.15 the standard error of the mean edge is
   1.15 / √107,000 ≈ **0.35%**, a 95% interval of ±0.7% - on an edge near 1.6% that cannot tell 1%
   from 2%.
2. **Kelly squares the error.** Bet ∝ edge, growth rate ∝ edge². Overstate the edge by 40% and the
   median doubles. The old CAC2 sample happened to be a high draw (TC 7 measured 4.28%, TC 10
   measured 4.76%; the 2M-round version has 1.83% and 2.46%).
3. **The "seed SD" cannot see this.** Three random seeds resample the **same** measurement, so its
   error is shared by all three; ±993 looked stable while the real uncertainty was ±$20k or more.
   The old rule "a gap larger than the seed SD is meaningful" was wrong.

This is not just CAC2 - all 11 systems are alike - so "who is in which place" in the old grids is
mostly untrustworthy; only conclusions that differ by multiples (full Kelly vs flat minimum,
back-counting vs none) stand.

**What this version changes**:

- Every system is measured to **5,000,000 betting rounds** (about 25-40 million rounds dealt
  depending on its play rate, roughly 350 million in total), bringing the standard error to about
  **0.05%**, one seventh of before.
- The grid gains a **"measurement band (±1σ)"** column: the advantage line shifted down and up by
  one standard error, the whole bankroll simulation rerun, and the resulting range of medians. That
  is what "how uncertain is this number" means; the seed SD is only resampling noise.
- A ranking is stated only when two systems' bands **do not overlap**.

#### Setup

The frame of comparison decides the conclusion, so both are computed:

- **Frame A - fixed rounds dealt (50,000)**: one table, **time** is the cost. A picky system earns
  nothing while it waits, so it bets fewer times.
- **Frame B - fixed bets placed (10,000)**: you can back-count several tables, so **betting
  opportunities** are the cost. Waiting is free here; a picky system just needs more rounds dealt.

Bets are the app's current **1-12 spread** ([AI Betting and Money Management](#ai-betting-and-money-management)):
unit anchored to the Kelly bet at the entry count, every level capped by Kelly, boxes first, up to
3. The four modes differ only in which Kelly fraction caps the spread, plus "flat minimum" - the same
box layout with $25 on every box - to show what the ramp itself is worth.

**Measurement: through the frontend's headless twin, no longer one flat box.**
`src/__tests__/helpers/frontendTwin.ts` follows `useAIPlayer`'s decisions step by step (sitting in
and out, leaving dead shoes, how many boxes the spread opens); the `FrontendParity` test proves it
deals the same cards as the browser from the same seed. For the measurement each box is a flat $25,
the boxes open as the spread would for a $25,000 bankroll, and every round records the true count
at the bet (one decimal), the boxes opened and the whole round's result in units of one box's bet.
Per system: **60,000,000 rounds dealt, ≥ 4.95 million actually bet**:

| System | Entry count | Play rate | Measured: rounds dealt | Measured: rounds bet | Avg boxes | Mean edge per box ± s.e. | Advantage line (for Kelly) |
|------|-------:|------:|-------------:|-------------:|-------:|---------------------:|:-----------------|
| FELT | 4 | 10.6% | 60,000,000 | 6,340,899 | 2.76 | **1.738%** ± 0.035% | -0.343% + 0.313% x count |
| Hi-Opt II | 4 | 8.7% | 60,000,000 | 5,219,472 | 2.73 | **1.822%** ± 0.038% | -0.536% + 0.372% x count |
| Omega II | 4 | 9.5% | 60,000,000 | 5,700,418 | 2.74 | **1.544%** ± 0.038% | -0.513% + 0.321% x count |
| Zen | 4 | 9.5% | 60,000,000 | 5,692,705 | 2.74 | **1.642%** ± 0.039% | -0.651% + 0.354% x count |
| REKO | -2 | 12.9% | 60,000,000 | 7,719,123 | 2.69 | **1.347%** ± 0.033% | 0.943% + 0.234% x count |
| Uston APC | 6 | 8.8% | 60,000,000 | 5,262,892 | 2.73 | **1.813%** ± 0.038% | -0.339% + 0.227% x count |
| CAC2 | 4 | 9.5% | 60,000,000 | 5,676,066 | 2.74 | **1.610%** ± 0.039% | -0.561% + 0.339% x count |
| RAPC | 8 | 8.3% | 60,000,000 | 4,953,315 | 2.72 | **2.031%** ± 0.040% | -0.447% + 0.195% x count |
| Hi-Opt I | 2 | 9.7% | 60,000,000 | 5,791,182 | 2.75 | **1.633%** ± 0.037% | -0.427% + 0.614% x count |
| Hi-Lo | 2 | 11.0% | 60,000,000 | 6,572,581 | 2.76 | **1.703%** ± 0.035% | -0.759% + 0.695% x count |
| KO | -2 | 12.8% | 60,000,000 | 7,693,433 | 2.68 | **1.403%** ± 0.033% | 0.901% + 0.263% x count |

- **The play rate is far below the one-box figure** (Hi-Lo 20.1% → 11.0%): three boxes deal two
  more hands per round, a shoe has a third fewer rounds, and the high-count stretches are shuffled
  away sooner. That is the real cost of three boxes, invisible on the old one-box path.
- "Mean edge per box" is how much each box wins per round above the system's own entry count.
  It reflects both how well the system spots a good shoe **and how picky its threshold is**;
  the two frames exist to separate those.
- The advantage line (for Kelly sizing) is the one-box 5M-round fit (`CountingSystem.edgeModel`),
  the same as the app.

**Bankroll simulation**: every cell is **3 independent seeds × 6,000 sessions** (18,000 sessions),
starting bankroll $25,000. Each session walks the measured count path; on the rounds the twin
actually bet, `getSpreadBet()` (imported straight from the app) sizes each box from the live
bankroll and the result is drawn from the histogram for that count and box count.

**Does the resampling distort anything?** Checked against 300 **full-engine** twin sessions
(50,000 rounds, half Kelly):

| System | | Bets | Avg stake | −1σ (16%) | Median | +1σ (84%) |
|------|---|------:|------:|------:|------:|------:|
| Hi-Lo | real twin | 5,473 | $120 | $28,213 | $36,288 | $48,138 |
| | resampled grid | 5,477 | $120 | $27,942 | $36,850 | $49,638 |
| RAPC | real twin | 4,119 | $204 | $30,388 | $40,813 | $61,275 |
| | resampled grid | 4,127 | $210 | $29,867 | $43,833 | $64,913 |
| FELT | real twin | 5,260 | $188 | $30,588 | $43,538 | $66,425 |
| | resampled grid | 5,284 | $188 | $29,529 | $43,563 | $64,388 |
| CAC2 | real twin | 4,738 | $141 | $25,713 | $35,900 | $51,788 |
| | resampled grid | 4,729 | $143 | $26,746 | $36,813 | $52,158 |

Bet counts and average stakes match; medians differ by 1-7% (a 300-session median itself carries
about ±4%). The first check came out 3-9% high because the path rounded the true count to whole
numbers, and the spread's unit count is a staircase on integer thresholds - TC 2.5-2.9 rounded to 3
jumped from 4 units to 8. Storing one decimal fixed it; this is why a full-engine check matters more
than trusting the resampling.

> **How to read the three error measures**
>
> - **Seed SD**: the standard deviation of the three seeds' medians. Resampling noise only - **it
>   does not include measurement error**.
> - **Measurement band (±1σ)**: the advantage line shifted down / up by one standard error (about
>   0.04%) and the whole simulation rerun; the range of medians. This is "how uncertain the median
>   itself is". Computed for the half-Kelly (default) tables only.
> - **What a player will experience**: −1σ (16%) ~ +1σ (84%) covers 68% of sessions,
>   −2σ (5%) ~ +2σ (95%) covers 90%, "worst" is the lowest of 18,000. E.g. FELT, frame A half Kelly:
>   68% of sessions end between $29.5k and $64.4k, 90% between $23.0k and $83.2k. The right skew is
>   what compounding looks like, which is why medians are compared.
>
> Rule: **only when two systems' measurement bands do not overlap can one be called better.**

#### Frame A (50,000 rounds dealt)

**1-12 spread | full-Kelly cap**

| System | Rounds dealt | Bets | Avg stake | Avg boxes | Ruin | Halved | Worst | −2σ (5%) | −1σ (16%) | Median | Seed SD | +1σ (84%) | +2σ (95%) | Max DD |
|------|--------:|--------:|-------:|-------:|------:|--------:|-----:|--------:|---------:|-------:|------:|---------:|---------:|--------:|
| RAPC | 50,000 | 4,127 | $610 | 2.72 | 0.00% | 8.2% | $3,925 | $18,454 | $30,813 | **$66,625** | ±640 | $145,075 | $244,238 | 46.7% |
| FELT | 50,000 | 5,284 | $547 | 2.76 | 0.00% | 8.3% | $3,125 | $18,458 | $30,242 | **$66,004** | ±514 | $143,913 | $240,308 | 46.7% |
| Uston APC | 50,000 | 4,384 | $534 | 2.73 | 0.00% | 7.9% | $2,329 | $18,067 | $28,613 | **$60,554** | ±494 | $126,013 | $204,971 | 45.7% |
| Hi-Opt II | 50,000 | 4,351 | $467 | 2.73 | 0.01% | 6.2% | $3,292 | $18,483 | $28,683 | **$56,992** | ±1,134 | $112,100 | $177,513 | 43.0% |
| Hi-Lo | 50,000 | 5,477 | $309 | 2.76 | 0.00% | 3.0% | $5,750 | $20,296 | $29,617 | **$52,113** | ±839 | $91,883 | $134,633 | 37.3% |
| Hi-Opt I | 50,000 | 4,825 | $379 | 2.75 | 0.00% | 5.0% | $4,592 | $18,454 | $27,642 | **$51,458** | ±357 | $96,750 | $146,442 | 41.0% |
| CAC2 | 50,000 | 4,729 | $373 | 2.74 | 0.00% | 7.6% | $1,783 | $16,600 | $25,483 | **$49,717** | ±688 | $98,233 | $152,538 | 43.8% |
| Zen | 50,000 | 4,746 | $349 | 2.74 | 0.00% | 6.7% | $2,775 | $16,917 | $26,000 | **$49,104** | ±150 | $92,454 | $140,954 | 42.4% |
| Omega II | 50,000 | 4,751 | $346 | 2.74 | 0.00% | 6.2% | $4,817 | $16,858 | $25,613 | **$47,992** | ±344 | $89,929 | $136,500 | 41.9% |
| REKO | 50,000 | 6,433 | $239 | 2.69 | 0.00% | 3.0% | $5,058 | $18,663 | $26,283 | **$44,442** | ±432 | $76,325 | $106,492 | 36.5% |
| KO | 50,000 | 6,413 | $177 | 2.68 | 0.00% | 1.0% | $6,800 | $20,646 | $27,508 | **$41,858** | ±214 | $63,513 | $83,138 | 29.7% |

**1-12 spread | half-Kelly cap (the app's default)**

| System | Rounds dealt | Bets | Avg stake | Avg boxes | Ruin | Halved | Worst | −2σ (5%) | −1σ (16%) | Median | Seed SD | Measurement band (±1σ) | +1σ (84%) | +2σ (95%) | Max DD |
|------|--------:|--------:|-------:|-------:|------:|--------:|-----:|--------:|---------:|-------:|------:|---------------:|---------:|---------:|--------:|
| RAPC | 50,000 | 4,127 | $210 | 2.72 | 0.00% | 0.2% | $11,071 | $22,971 | $29,867 | **$43,833** | ±255 | $43,011 ~ $45,637 | $64,913 | $84,071 | 26.4% |
| FELT | 50,000 | 5,284 | $188 | 2.76 | 0.00% | 0.3% | $9,654 | $23,013 | $29,529 | **$43,563** | ±210 | $42,184 ~ $44,725 | $64,388 | $83,208 | 26.4% |
| Uston APC | 50,000 | 4,384 | $192 | 2.73 | 0.00% | 0.2% | $9,250 | $22,246 | $28,275 | **$41,329** | ±181 | $40,329 ~ $42,354 | $59,963 | $76,813 | 25.8% |
| Hi-Opt II | 50,000 | 4,351 | $172 | 2.73 | 0.00% | 0.2% | $9,696 | $22,592 | $28,221 | **$39,950** | ±420 | $39,053 ~ $41,442 | $56,079 | $70,083 | 24.1% |
| Hi-Opt I | 50,000 | 4,825 | $145 | 2.75 | 0.00% | 0.1% | $11,354 | $22,700 | $27,533 | **$37,075** | ±152 | $36,660 ~ $38,415 | $51,254 | $63,104 | 22.7% |
| Hi-Lo | 50,000 | 5,477 | $120 | 2.76 | 0.00% | 0.1% | $10,813 | $23,496 | $27,942 | **$36,850** | ±298 | $36,536 ~ $38,794 | $49,638 | $59,996 | 20.4% |
| CAC2 | 50,000 | 4,729 | $143 | 2.74 | 0.00% | 0.3% | $8,375 | $21,079 | $26,746 | **$36,813** | ±177 | $36,278 ~ $38,138 | $52,158 | $64,963 | 24.6% |
| Zen | 50,000 | 4,746 | $137 | 2.74 | 0.00% | 0.3% | $9,379 | $21,096 | $26,958 | **$36,750** | ±88 | $36,113 ~ $37,350 | $50,438 | $62,108 | 23.7% |
| Omega II | 50,000 | 4,751 | $136 | 2.74 | 0.00% | 0.2% | $11,042 | $21,000 | $26,767 | **$36,217** | ±218 | $35,779 ~ $36,981 | $49,629 | $61,088 | 23.4% |
| REKO | 50,000 | 6,433 | $103 | 2.69 | 0.00% | 0.1% | $10,458 | $21,783 | $27,138 | **$34,121** | ±123 | $34,288 ~ $35,171 | $45,204 | $53,225 | 20.5% |
| KO | 50,000 | 6,413 | $84 | 2.68 | 0.00% | 0.0% | $11,763 | $22,579 | $25,467 | **$33,500** | ±147 | $31,554 ~ $35,122 | $41,338 | $46,983 | 17.3% |

**1-12 spread | quarter-Kelly cap**

| System | Rounds dealt | Bets | Avg stake | Avg boxes | Ruin | Halved | Worst | −2σ (5%) | −1σ (16%) | Median | Seed SD | +1σ (84%) | +2σ (95%) | Max DD |
|------|--------:|--------:|-------:|-------:|------:|--------:|-----:|--------:|---------:|-------:|------:|---------:|---------:|--------:|
| FELT | 50,000 | 5,284 | $89 | 2.76 | 0.00% | 0.0% | $13,679 | $24,325 | $28,308 | **$34,117** | ±44 | $41,475 | $47,225 | 15.2% |
| RAPC | 50,000 | 4,127 | $92 | 2.72 | 0.00% | 0.0% | $16,413 | $24,729 | $27,783 | **$33,646** | ±146 | $40,613 | $46,317 | 14.1% |
| Hi-Opt II | 50,000 | 4,351 | $85 | 2.73 | 0.00% | 0.0% | $13,625 | $24,221 | $27,554 | **$32,458** | ±146 | $38,254 | $43,154 | 13.6% |
| Hi-Opt I | 50,000 | 4,825 | $82 | 2.75 | 0.00% | 0.0% | $15,329 | $23,217 | $26,579 | **$32,342** | ±40 | $37,892 | $41,479 | 14.1% |
| CAC2 | 50,000 | 4,729 | $81 | 2.74 | 0.00% | 0.0% | $13,388 | $22,542 | $25,758 | **$32,150** | ±66 | $38,242 | $41,938 | 15.3% |
| Uston APC | 50,000 | 4,384 | $88 | 2.73 | 0.00% | 0.0% | $14,246 | $24,408 | $27,492 | **$32,063** | ±78 | $39,563 | $44,192 | 14.1% |
| Zen | 50,000 | 4,746 | $79 | 2.74 | 0.00% | 0.0% | $13,325 | $22,879 | $25,650 | **$31,913** | ±99 | $37,858 | $41,567 | 14.8% |
| Omega II | 50,000 | 4,751 | $79 | 2.74 | 0.00% | 0.0% | $14,850 | $22,704 | $25,413 | **$31,613** | ±82 | $37,354 | $41,113 | 14.6% |
| Hi-Lo | 50,000 | 5,477 | $73 | 2.76 | 0.00% | 0.0% | $13,904 | $24,021 | $26,971 | **$31,221** | ±163 | $37,767 | $41,879 | 13.3% |
| KO | 50,000 | 6,413 | $67 | 2.68 | 0.00% | 0.0% | $11,833 | $22,942 | $26,171 | **$31,138** | ±88 | $36,017 | $39,138 | 14.3% |
| REKO | 50,000 | 6,433 | $67 | 2.69 | 0.00% | 0.0% | $11,821 | $22,875 | $25,983 | **$30,833** | ±73 | $35,663 | $38,788 | 14.5% |

**Flat minimum (same box layout)**

| System | Rounds dealt | Bets | Avg stake | Avg boxes | Ruin | Halved | Worst | −2σ (5%) | −1σ (16%) | Median | Seed SD | +1σ (84%) | +2σ (95%) | Max DD |
|------|--------:|--------:|-------:|-------:|------:|--------:|-----:|--------:|---------:|-------:|------:|---------:|---------:|--------:|
| Hi-Lo | 50,000 | 5,477 | $69 | 2.76 | 0.00% | 0.0% | $13,904 | $24,029 | $26,996 | **$31,521** | ±158 | $36,038 | $38,908 | 12.7% |
| FELT | 50,000 | 5,284 | $69 | 2.76 | 0.00% | 0.0% | $14,763 | $24,121 | $26,975 | **$31,367** | ±47 | $35,708 | $38,713 | 12.2% |
| KO | 50,000 | 6,413 | $67 | 2.68 | 0.00% | 0.0% | $11,833 | $22,942 | $26,171 | **$31,138** | ±88 | $36,017 | $39,138 | 14.3% |
| REKO | 50,000 | 6,433 | $67 | 2.69 | 0.00% | 0.0% | $11,821 | $22,875 | $25,983 | **$30,833** | ±73 | $35,663 | $38,792 | 14.5% |
| RAPC | 50,000 | 4,127 | $68 | 2.72 | 0.00% | 0.0% | $17,146 | $24,358 | $26,925 | **$30,713** | ±66 | $34,554 | $37,138 | 10.9% |
| Zen | 50,000 | 4,746 | $69 | 2.74 | 0.00% | 0.0% | $13,371 | $23,146 | $26,058 | **$30,483** | ±56 | $34,850 | $37,629 | 13.0% |
| Hi-Opt II | 50,000 | 4,351 | $68 | 2.73 | 0.00% | 0.0% | $14,188 | $23,971 | $26,567 | **$30,463** | ±157 | $34,392 | $36,979 | 11.3% |
| Hi-Opt I | 50,000 | 4,825 | $69 | 2.75 | 0.00% | 0.0% | $15,492 | $23,604 | $26,342 | **$30,413** | ±57 | $34,608 | $37,433 | 12.2% |
| Uston APC | 50,000 | 4,384 | $68 | 2.73 | 0.00% | 0.0% | $14,492 | $23,967 | $26,454 | **$30,400** | ±13 | $34,354 | $36,988 | 11.4% |
| CAC2 | 50,000 | 4,729 | $69 | 2.74 | 0.00% | 0.0% | $13,783 | $22,979 | $25,838 | **$30,200** | ±22 | $34,663 | $37,646 | 13.2% |
| Omega II | 50,000 | 4,751 | $69 | 2.74 | 0.00% | 0.0% | $15,146 | $22,975 | $25,867 | **$30,163** | ±88 | $34,371 | $37,138 | 12.8% |

#### Frame B (10,000 bets placed)

**1-12 spread | full-Kelly cap**

| System | Rounds dealt | Bets | Avg stake | Avg boxes | Ruin | Halved | Worst | −2σ (5%) | −1σ (16%) | Median | Seed SD | +1σ (84%) | +2σ (95%) | Max DD |
|------|--------:|--------:|-------:|-------:|------:|--------:|-----:|--------:|---------:|-------:|------:|---------:|---------:|--------:|
| RAPC | 121,169 | 10,000 | $1,636 | 2.72 | 0.01% | 10.5% | $1,004 | $35,533 | $79,467 | **$270,200** | ±4,071 | $907,304 | $1,445,338 | 55.9% |
| Uston APC | 114,038 | 10,000 | $1,254 | 2.73 | 0.00% | 10.0% | $3,225 | $29,338 | $61,571 | **$186,367** | ±4,901 | $575,017 | $1,112,129 | 54.8% |
| Hi-Opt II | 114,954 | 10,000 | $1,046 | 2.73 | 0.01% | 8.4% | $1,200 | $28,917 | $57,833 | **$162,758** | ±2,631 | $456,246 | $905,754 | 52.2% |
| FELT | 94,609 | 10,000 | $1,059 | 2.76 | 0.01% | 10.2% | $1,854 | $26,004 | $53,142 | **$155,479** | ±4,255 | $446,125 | $938,825 | 53.8% |
| Hi-Opt I | 103,623 | 10,000 | $683 | 2.75 | 0.01% | 7.1% | $3,133 | $25,092 | $45,008 | **$111,083** | ±1,538 | $272,958 | $491,650 | 48.9% |
| CAC2 | 105,710 | 9,999 | $686 | 2.74 | 0.02% | 10.8% | $1,429 | $21,775 | $41,308 | **$108,425** | ±1,184 | $284,242 | $537,250 | 52.6% |
| Zen | 105,417 | 10,000 | $623 | 2.74 | 0.01% | 9.0% | $1,421 | $22,196 | $40,721 | **$101,050** | ±1,328 | $255,563 | $476,150 | 50.9% |
| Omega II | 105,297 | 10,000 | $597 | 2.74 | 0.01% | 9.1% | $888 | $21,429 | $39,317 | **$96,879** | ±972 | $237,917 | $431,650 | 50.4% |
| Hi-Lo | 91,354 | 10,000 | $477 | 2.76 | 0.02% | 4.3% | $1,733 | $26,917 | $43,396 | **$93,783** | ±1,911 | $204,100 | $336,988 | 43.2% |
| REKO | 77,737 | 10,000 | $301 | 2.69 | 0.00% | 3.9% | $4,217 | $21,238 | $31,954 | **$61,750** | ±769 | $120,563 | $185,450 | 40.8% |
| KO | 77,979 | 10,000 | $213 | 2.68 | 0.00% | 1.5% | $7,925 | $23,000 | $32,767 | **$55,350** | ±653 | $92,792 | $130,683 | 33.5% |

**1-12 spread | half-Kelly cap (the app's default)**

| System | Rounds dealt | Bets | Avg stake | Avg boxes | Ruin | Halved | Worst | −2σ (5%) | −1σ (16%) | Median | Seed SD | Measurement band (±1σ) | +1σ (84%) | +2σ (95%) | Max DD |
|------|--------:|--------:|-------:|-------:|------:|--------:|-----:|--------:|---------:|-------:|------:|---------------:|---------:|---------:|--------:|
| RAPC | 121,157 | 10,000 | $360 | 2.72 | 0.00% | 0.5% | $9,050 | $35,671 | $53,288 | **$98,417** | ±357 | $91,872 ~ $105,349 | $178,679 | $264,775 | 33.1% |
| Uston APC | 114,038 | 10,000 | $294 | 2.73 | 0.00% | 0.5% | $11,821 | $31,550 | $45,558 | **$79,338** | ±880 | $75,109 ~ $84,859 | $138,958 | $201,575 | 32.0% |
| Hi-Opt II | 114,956 | 10,000 | $254 | 2.73 | 0.00% | 0.4% | $9,504 | $30,367 | $43,208 | **$72,308** | ±440 | $68,483 ~ $77,277 | $121,567 | $169,108 | 30.2% |
| FELT | 94,611 | 10,000 | $258 | 2.76 | 0.00% | 0.4% | $10,417 | $29,021 | $41,550 | **$71,167** | ±995 | $66,863 ~ $75,009 | $120,783 | $174,504 | 31.3% |
| CAC2 | 105,722 | 10,000 | $190 | 2.74 | 0.00% | 0.6% | $9,596 | $26,333 | $35,583 | **$58,279** | ±440 | $55,359 ~ $61,648 | $93,888 | $128,425 | 30.4% |
| Hi-Opt I | 103,620 | 10,000 | $191 | 2.75 | 0.00% | 0.3% | $11,475 | $27,675 | $36,621 | **$57,879** | ±225 | $55,065 ~ $60,822 | $90,675 | $122,371 | 27.8% |
| Zen | 105,422 | 10,000 | $178 | 2.74 | 0.00% | 0.5% | $9,438 | $26,208 | $35,079 | **$55,417** | ±339 | $53,095 ~ $58,869 | $88,538 | $120,804 | 29.3% |
| Omega II | 105,272 | 10,000 | $176 | 2.74 | 0.00% | 0.5% | $7,096 | $25,675 | $34,646 | **$54,117** | ±437 | $52,018 ~ $57,284 | $85,396 | $114,758 | 28.9% |
| Hi-Lo | 91,365 | 10,000 | $146 | 2.76 | 0.00% | 0.1% | $7,963 | $27,496 | $35,150 | **$51,746** | ±603 | $48,965 ~ $54,533 | $76,133 | $98,167 | 24.1% |
| REKO | 77,737 | 10,000 | $113 | 2.69 | 0.00% | 0.2% | $9,821 | $23,946 | $30,654 | **$41,838** | ±265 | $39,832 ~ $43,187 | $57,671 | $71,392 | 23.1% |
| KO | 77,979 | 10,000 | $90 | 2.68 | 0.00% | 0.0% | $11,779 | $23,767 | $28,479 | **$39,096** | ±215 | $37,155 ~ $40,041 | $50,371 | $59,575 | 19.4% |

**1-12 spread | quarter-Kelly cap**

| System | Rounds dealt | Bets | Avg stake | Avg boxes | Ruin | Halved | Worst | −2σ (5%) | −1σ (16%) | Median | Seed SD | +1σ (84%) | +2σ (95%) | Max DD |
|------|--------:|--------:|-------:|-------:|------:|--------:|-----:|--------:|---------:|-------:|------:|---------:|---------:|--------:|
| RAPC | 121,157 | 10,000 | $115 | 2.72 | 0.00% | 0.0% | $14,200 | $30,671 | $38,179 | **$51,238** | ±113 | $69,521 | $84,475 | 18.1% |
| Uston APC | 114,038 | 10,000 | $104 | 2.73 | 0.00% | 0.0% | $14,863 | $29,325 | $34,879 | **$45,663** | ±274 | $60,733 | $73,300 | 17.7% |
| Hi-Opt II | 114,956 | 10,000 | $96 | 2.73 | 0.00% | 0.0% | $14,567 | $29,504 | $33,971 | **$44,729** | ±73 | $57,308 | $67,379 | 17.0% |
| FELT | 94,611 | 10,000 | $99 | 2.76 | 0.00% | 0.1% | $14,538 | $28,654 | $33,904 | **$44,454** | ±263 | $57,629 | $68,663 | 17.7% |
| CAC2 | 105,722 | 10,000 | $86 | 2.74 | 0.00% | 0.0% | $13,904 | $25,438 | $31,663 | **$40,263** | ±152 | $52,021 | $60,242 | 18.3% |
| Hi-Opt I | 103,620 | 10,000 | $87 | 2.75 | 0.00% | 0.0% | $14,371 | $26,908 | $32,583 | **$40,113** | ±66 | $51,058 | $58,400 | 16.6% |
| Zen | 105,422 | 10,000 | $84 | 2.74 | 0.00% | 0.0% | $11,021 | $25,346 | $31,458 | **$40,033** | ±191 | $50,642 | $58,567 | 17.7% |
| Omega II | 105,272 | 10,000 | $83 | 2.74 | 0.00% | 0.1% | $11,733 | $25,013 | $30,871 | **$39,313** | ±154 | $49,217 | $57,129 | 17.5% |
| Hi-Lo | 91,365 | 10,000 | $77 | 2.76 | 0.00% | 0.0% | $12,063 | $26,642 | $30,342 | **$38,779** | ±123 | $47,458 | $52,979 | 15.4% |
| KO | 77,979 | 10,000 | $67 | 2.68 | 0.00% | 0.0% | $11,779 | $24,458 | $28,396 | **$34,438** | ±141 | $40,463 | $44,479 | 15.8% |
| REKO | 77,737 | 10,000 | $68 | 2.69 | 0.00% | 0.1% | $11,250 | $24,100 | $28,050 | **$34,033** | ±109 | $40,058 | $45,163 | 16.0% |

**Flat minimum (same box layout)**

| System | Rounds dealt | Bets | Avg stake | Avg boxes | Ruin | Halved | Worst | −2σ (5%) | −1σ (16%) | Median | Seed SD | +1σ (84%) | +2σ (95%) | Max DD |
|------|--------:|--------:|-------:|-------:|------:|--------:|-----:|--------:|---------:|-------:|------:|---------:|---------:|--------:|
| RAPC | 121,157 | 10,000 | $68 | 2.72 | 0.00% | 0.0% | $16,329 | $28,800 | $32,746 | **$38,863** | ±102 | $44,854 | $48,696 | 12.8% |
| Hi-Opt II | 114,956 | 10,000 | $68 | 2.73 | 0.00% | 0.0% | $15,388 | $27,654 | $31,592 | **$37,492** | ±47 | $43,371 | $47,279 | 13.3% |
| Uston APC | 114,038 | 10,000 | $68 | 2.73 | 0.00% | 0.0% | $16,300 | $27,679 | $31,492 | **$37,358** | ±128 | $43,321 | $47,133 | 13.4% |
| FELT | 94,611 | 10,000 | $69 | 2.76 | 0.00% | 0.0% | $16,154 | $27,004 | $30,892 | **$36,946** | ±156 | $42,983 | $46,863 | 13.8% |
| Hi-Lo | 91,365 | 10,000 | $69 | 2.76 | 0.00% | 0.0% | $12,063 | $26,725 | $30,683 | **$36,767** | ±146 | $42,846 | $46,842 | 14.3% |
| Zen | 105,422 | 10,000 | $69 | 2.74 | 0.00% | 0.0% | $11,179 | $25,900 | $29,992 | **$36,288** | ±132 | $42,592 | $46,900 | 15.4% |
| Hi-Opt I | 103,620 | 10,000 | $69 | 2.75 | 0.00% | 0.0% | $14,621 | $26,483 | $30,383 | **$36,288** | ±111 | $42,238 | $46,079 | 14.2% |
| CAC2 | 105,722 | 10,000 | $69 | 2.74 | 0.00% | 0.0% | $14,475 | $25,525 | $29,783 | **$36,088** | ±174 | $42,367 | $46,525 | 15.6% |
| Omega II | 105,272 | 10,000 | $69 | 2.74 | 0.00% | 0.1% | $11,804 | $25,458 | $29,496 | **$35,642** | ±132 | $41,763 | $45,892 | 15.2% |
| KO | 77,979 | 10,000 | $67 | 2.68 | 0.00% | 0.0% | $11,779 | $24,458 | $28,396 | **$34,438** | ±141 | $40,463 | $44,479 | 15.8% |
| REKO | 77,737 | 10,000 | $67 | 2.69 | 0.00% | 0.1% | $11,250 | $24,100 | $28,050 | **$34,033** | ±109 | $40,138 | $44,079 | 16.0% |

#### Reading the grid

**1. The spread is about half as aggressive as pure Kelly, and the risk drops even more.**
With the half-Kelly cap, frame A medians are 55-65% of pure half Kelly on one box
(FELT $70,154 → $43,563, Hi-Lo $67,742 → $36,850), but max drawdown falls from 45-52% to 17-26%
and "halved" from 7-11% to ≤ 0.3%. The lower edge of the 68% band is about the same
($25k-$30k vs $26k-$32k) while the upper edge shrinks from $105k-$156k to $41k-$65k - the spread
mostly cuts the upside; the downside protection comes from shallower drawdowns, not better worst
cases. The reason is simple: the top of the spread is only 3× the entry Kelly bet, while pure Kelly
at TC +6 bets 6× or more.

**2. "Spread with a full-Kelly cap" ≈ "pure half Kelly".**
Frame A, full-Kelly cap: RAPC $66,625, FELT $66,004, drawdown 47%, halved 8% - practically where the
old pure half Kelly on one box sat ($52k-$70k, drawdown 44-49%, halved 7-10%). The spread sits below
Kelly most of the time, so it takes a full-Kelly cap to bet as much as pure half Kelly. For the old
growth, set the panel to "full".

**3. Ranking: RAPC and FELT tie; KO / REKO are last - and last because of the spread.**
- Frame A half Kelly: RAPC $43,833 and FELT $43,563 overlap, tied first; Uston APC and Hi-Opt II a
  second group; Hi-Opt I / Hi-Lo / CAC2 / Zen / Omega II packed at $36k-$37k; REKO $34,121 and KO
  $33,500 last.
- Frame B half Kelly: **RAPC $98,417 clearly first** (band $95k-$109k, nobody touches it), Uston APC
  $79k, Hi-Opt II $72k, FELT $71k a second group, KO / REKO still last.
- Why KO and REKO are last: the spread's unit is anchored to the **Kelly bet at the entry count**,
  and their entry is running count −2 where the edge is only 0.4%; the Kelly bet is pinned at the
  $25 floor and the unit is $6.25 - twelve units of it is $75. See the "avg stake" column: KO $84,
  REKO $103, the others $120-$210. The quarter-Kelly row for KO / REKO is identical to "flat
  minimum" for the same reason. This is not a weakness of the counts but of the anchor for systems
  with a low entry point; raising their entry to RC 0 should fix it, but that experiment has not
  been run.

**4. What is the spread itself worth?** Same layout, $25 per box (flat minimum): medians $30k-$31.5k;
the half-Kelly-capped spread lifts that to $33.5k-$43.8k (+8% to +43%), the full-Kelly cap to
$42k-$67k. Nearly all the growth comes from "bet more when the count is high", not from the system.

**5. Ruin and drawdown follow the cap.** Full-Kelly cap: drawdown 30-56%, halved 1-11%, and frame B
shows the first 0.01-0.02% ruin; half-Kelly cap: drawdown 17-33%, halved ≤ 0.6%, ruin 0;
quarter-Kelly cap: drawdown 13-18%, halved ≤ 0.1%.

**6. The Ace side count is still a limit.** Hi-Opt I, Hi-Opt II, Uston APC and Omega II all count
the Ace as 0 and this project has no side count. Hi-Opt I is no longer last in this version though
(frame A $37,075, tied with Hi-Lo), because the spread only uses the count's discrimination near the
entry point, where the Ace's weight matters less.

**7. How to choose.**
- The default (half-Kelly-capped spread) is already conservative: no ruin in 18,000 sessions, halved ≤ 0.6%;
- One table only: **FELT or RAPC**, tied; FELT needs no Ace side count, uses a published table and is far lighter to run;
- Back-counting several tables: **RAPC**, about 24% ahead of second in frame B, but level 4 is the heaviest mental load;
- The old growth: set the panel to "full" - the spread's full-Kelly cap ≈ pure half Kelly;
- **Avoid KO / REKO for now**: under the current anchor they barely bet the spread at all.

### Almost all of counting's value is in the betting

Frame B, the **same 10,000 bets**, only the betting scheme changed:

| Betting | Best | Worst | Median gap |
|----------|--------:|--------:|----------:|
| 1-12 spread, half-Kelly cap | RAPC $98,417 | KO $39,096 | **152%** |
| Flat minimum (same layout) | RAPC $38,863 | REKO $34,033 | **14%** |

Betting flat, counting adds a little EV through **playing deviations** and choosing which rounds to
bet, and the 11 medians are packed into $34k-$39k; once bets follow the count, the systems'
different ability to tell "is this round worth a big bet" is what gets amplified. Correct money
management matters far more than moving from Hi-Lo to a more complex count.

### Scenario 2: nobody else at the table, playing every round

The grid above assumes two computer players at the table, so you can stand behind it counting and sit
in only on good shoes. This section takes another common situation: **just you and the dealer**.
Nobody deals cards out for you, so there is no watching - every round is bet, the minimum below the
entry count (the spread asks for 1-2 units, 1-2 boxes), and only once the count crosses the entry
threshold do three boxes open and the spread "play seriously". Leaving dead shoes works as before
(you can change tables alone).

Measured the same way (headless twin, flat $25, 60 million rounds per system) with the computer
players set to 0:

| System | Serious-play count | Play rate | Measured: rounds dealt | Measured: rounds bet | Avg boxes | Mean edge per box (flat) ± s.e. | Advantage line (for Kelly) |
|------|-------:|------:|-------------:|-------------:|-------:|---------------------:|:-----------------|
| REKO | -2 | 100.0% | 60,000,000 | 60,000,000 | 1.25 | **-0.159%** ± 0.015% | 0.943% + 0.234% x count |
| Hi-Opt II | 4 | 100.0% | 60,000,000 | 60,000,000 | 1.24 | **-0.033%** ± 0.014% | -0.536% + 0.372% x count |
| CAC2 | 4 | 100.0% | 60,000,000 | 60,000,000 | 1.26 | **-0.142%** ± 0.015% | -0.561% + 0.339% x count |
| KO | -2 | 100.0% | 60,000,000 | 60,000,000 | 1.25 | **-0.149%** ± 0.015% | 0.901% + 0.263% x count |
| Zen | 4 | 100.0% | 60,000,000 | 60,000,000 | 1.26 | **-0.140%** ± 0.015% | -0.651% + 0.354% x count |
| Hi-Opt I | 2 | 100.0% | 60,000,000 | 60,000,000 | 1.26 | **-0.044%** ± 0.014% | -0.427% + 0.614% x count |
| RAPC | 8 | 100.0% | 60,000,000 | 60,000,000 | 1.23 | **-0.042%** ± 0.014% | -0.447% + 0.195% x count |
| Uston APC | 6 | 100.0% | 60,000,000 | 60,000,000 | 1.24 | **-0.030%** ± 0.014% | -0.339% + 0.227% x count |
| FELT | 4 | 100.0% | 60,000,000 | 60,000,000 | 1.28 | **-0.098%** ± 0.014% | -0.343% + 0.313% x count |
| Hi-Lo | 2 | 100.0% | 60,000,000 | 60,000,000 | 1.28 | **-0.067%** ± 0.014% | -0.759% + 0.695% x count |
| Omega II | 4 | 100.0% | 60,000,000 | 60,000,000 | 1.26 | **-0.104%** ± 0.014% | -0.513% + 0.321% x count |

- **Every round is bet**, so "mean edge per box" is the flat-bet edge over all rounds including those
  below the entry count, and **it is negative for every system**: sitting alone and playing every
  round, index plays pull the house's −0.3% back to about zero but not past it. Everything positive
  has to come from the spread above the entry count.
- The systems at the top here are the ones with **high playing efficiency** (Uston APC 0.69,
  Hi-Opt II 0.67), a different order from the back-counting scenario - when bets are flat only
  playing deviations help, as the theory says.
- Playing alone, each round deals only you and the dealer, so a shoe has more rounds and gets deeper
  before the cut card - extreme counts are actually more frequent (12.9% of Hi-Lo's rounds above the
  entry count, 11.0% with two computer players); the price is that the other 87% are bet at a
  negative edge.

**Validation** (300 full-engine twin sessions, 50,000 rounds, half Kelly, 0 computer players):

| System | | Avg stake | −1σ (16%) | Median | +1σ (84%) |
|------|---|------:|------:|------:|------:|
| Hi-Lo | real twin | $36 | $17,088 | $28,350 | $41,750 |
| | resampled grid | $36 | $17,346 | $27,979 | $42,042 |
| RAPC | real twin | $43 | $19,088 | $35,163 | $58,075 |
| | resampled grid | $45 | $19,583 | $36,688 | $61,288 |

#### Fixed 50,000 rounds (= 50,000 bets)

**1-12 spread | full-Kelly cap**

| System | Rounds dealt | Bets | Avg stake | Avg boxes | Ruin | Halved | Worst | −2σ (5%) | −1σ (16%) | Median | Seed SD | +1σ (84%) | +2σ (95%) | Max DD |
|------|--------:|--------:|-------:|-------:|------:|--------:|-----:|--------:|---------:|-------:|------:|---------:|---------:|--------:|
| RAPC | 49,844 | 49,844 | $98 | 1.23 | 1.34% | 21.9% | $0 | $8,671 | $20,913 | **$59,883** | ±545 | $155,117 | $279,596 | 55.1% |
| Hi-Opt II | 49,894 | 49,894 | $79 | 1.24 | 0.94% | 18.8% | $0 | $9,654 | $20,863 | **$52,775** | ±274 | $120,300 | $204,850 | 51.1% |
| Uston APC | 49,841 | 49,841 | $91 | 1.24 | 1.26% | 22.6% | $0 | $8,267 | $19,192 | **$52,517** | ±351 | $131,229 | $230,988 | 54.6% |
| FELT | 49,784 | 49,784 | $93 | 1.28 | 1.74% | 24.7% | $0 | $7,279 | $17,504 | **$51,504** | ±1,487 | $132,388 | $235,008 | 55.9% |
| Hi-Opt I | 49,918 | 49,918 | $69 | 1.26 | 0.87% | 19.6% | $0 | $8,942 | $17,975 | **$43,525** | ±512 | $94,021 | $152,304 | 50.2% |
| Hi-Lo | 49,924 | 49,924 | $58 | 1.28 | 0.79% | 17.7% | $0 | $9,329 | $18,117 | **$41,046** | ±313 | $81,917 | $123,771 | 46.8% |
| Omega II | 49,869 | 49,869 | $63 | 1.26 | 1.22% | 22.0% | $0 | $8,121 | $16,413 | **$39,979** | ±302 | $85,325 | $137,913 | 51.2% |
| CAC2 | 49,826 | 49,826 | $65 | 1.26 | 1.76% | 24.9% | $0 | $6,413 | $15,217 | **$39,454** | ±306 | $91,200 | $149,642 | 53.6% |
| Zen | 49,832 | 49,832 | $61 | 1.26 | 1.54% | 24.2% | $0 | $7,096 | $15,208 | **$37,525** | ±271 | $82,871 | $135,033 | 52.4% |
| REKO | 49,911 | 49,911 | $50 | 1.25 | 0.99% | 19.4% | $0 | $8,438 | $15,908 | **$33,571** | ±302 | $62,825 | $93,379 | 46.4% |
| KO | 49,945 | 49,945 | $42 | 1.25 | 0.70% | 17.4% | $0 | $9,054 | $16,063 | **$29,479** | ±203 | $50,408 | $69,275 | 42.6% |

**1-12 spread | half-Kelly cap (the app's default)**

| System | Rounds dealt | Bets | Avg stake | Avg boxes | Ruin | Halved | Worst | −2σ (5%) | −1σ (16%) | Median | Seed SD | Measurement band (±1σ) | +1σ (84%) | +2σ (95%) | Max DD |
|------|--------:|--------:|-------:|-------:|------:|--------:|-----:|--------:|---------:|-------:|------:|---------------:|---------:|---------:|--------:|
| RAPC | 49,983 | 49,983 | $45 | 1.23 | 0.23% | 10.9% | $0 | $12,588 | $19,583 | **$36,688** | ±38 | $35,825 ~ $36,834 | $61,288 | $84,546 | 38.6% |
| Uston APC | 49,982 | 49,982 | $44 | 1.24 | 0.23% | 10.9% | $0 | $12,504 | $19,604 | **$33,613** | ±359 | $33,455 ~ $34,541 | $55,408 | $76,400 | 38.3% |
| Hi-Opt II | 49,979 | 49,979 | $41 | 1.24 | 0.24% | 10.1% | $0 | $12,763 | $19,629 | **$32,433** | ±137 | $31,521 ~ $33,070 | $52,529 | $70,808 | 36.8% |
| FELT | 49,960 | 49,960 | $44 | 1.28 | 0.46% | 13.0% | $0 | $11,058 | $17,808 | **$31,733** | ±158 | $31,876 ~ $32,821 | $54,988 | $76,771 | 39.8% |
| Hi-Opt I | 49,979 | 49,979 | $39 | 1.26 | 0.27% | 11.6% | $0 | $11,571 | $18,133 | **$29,692** | ±126 | $28,651 ~ $30,075 | $46,242 | $60,104 | 36.9% |
| Omega II | 49,973 | 49,973 | $37 | 1.26 | 0.41% | 14.0% | $0 | $10,471 | $16,883 | **$28,279** | ±325 | $27,932 ~ $28,499 | $43,904 | $57,708 | 38.5% |
| CAC2 | 49,961 | 49,961 | $38 | 1.26 | 0.50% | 15.5% | $0 | $9,779 | $16,375 | **$28,008** | ±232 | $27,634 ~ $28,171 | $44,717 | $59,721 | 39.9% |
| Hi-Lo | 49,976 | 49,976 | $36 | 1.28 | 0.30% | 12.6% | $0 | $11,217 | $17,346 | **$27,979** | ±182 | $27,216 ~ $28,825 | $42,042 | $53,267 | 36.7% |
| Zen | 49,966 | 49,966 | $37 | 1.26 | 0.43% | 15.5% | $0 | $9,671 | $16,292 | **$27,554** | ±188 | $27,058 ~ $27,784 | $42,400 | $56,329 | 39.7% |
| REKO | 49,977 | 49,977 | $35 | 1.25 | 0.35% | 16.3% | $0 | $9,746 | $15,246 | **$25,821** | ±270 | $25,216 ~ $26,465 | $36,600 | $46,138 | 38.6% |
| KO | 49,974 | 49,974 | $32 | 1.25 | 0.36% | 17.3% | $0 | $9,708 | $14,879 | **$22,942** | ±14 | $22,685 ~ $23,463 | $33,958 | $40,804 | 38.8% |

**1-12 spread | quarter-Kelly cap**

| System | Rounds dealt | Bets | Avg stake | Avg boxes | Ruin | Halved | Worst | −2σ (5%) | −1σ (16%) | Median | Seed SD | +1σ (84%) | +2σ (95%) | Max DD |
|------|--------:|--------:|-------:|-------:|------:|--------:|-----:|--------:|---------:|-------:|------:|---------:|---------:|--------:|
| RAPC | 49,988 | 49,988 | $32 | 1.23 | 0.13% | 10.1% | $0 | $12,433 | $17,646 | **$26,692** | ±14 | $37,146 | $44,508 | 33.3% |
| Uston APC | 49,989 | 49,989 | $33 | 1.24 | 0.16% | 10.4% | $0 | $12,225 | $17,663 | **$26,588** | ±123 | $36,354 | $43,450 | 33.4% |
| Hi-Opt II | 49,993 | 49,993 | $32 | 1.24 | 0.11% | 10.3% | $0 | $12,217 | $17,446 | **$26,492** | ±40 | $35,283 | $42,513 | 33.4% |
| FELT | 49,975 | 49,975 | $34 | 1.28 | 0.33% | 14.5% | $0 | $10,567 | $15,958 | **$25,775** | ±132 | $35,088 | $43,000 | 36.1% |
| Hi-Opt I | 49,986 | 49,986 | $32 | 1.26 | 0.20% | 12.7% | $0 | $11,338 | $16,713 | **$25,179** | ±158 | $34,629 | $40,396 | 34.9% |
| Hi-Lo | 49,981 | 49,981 | $32 | 1.28 | 0.29% | 14.2% | $0 | $10,867 | $16,000 | **$24,013** | ±176 | $32,550 | $39,221 | 36.2% |
| Omega II | 49,984 | 49,984 | $32 | 1.26 | 0.25% | 15.4% | $0 | $10,329 | $15,475 | **$23,683** | ±161 | $33,333 | $39,446 | 37.0% |
| CAC2 | 49,974 | 49,974 | $32 | 1.26 | 0.37% | 17.2% | $0 | $9,546 | $14,983 | **$23,371** | ±165 | $33,429 | $39,342 | 38.2% |
| Zen | 49,970 | 49,970 | $32 | 1.26 | 0.42% | 17.5% | $0 | $9,658 | $15,029 | **$23,133** | ±73 | $32,713 | $38,913 | 38.4% |
| KO | 49,974 | 49,974 | $31 | 1.25 | 0.32% | 17.0% | $0 | $9,858 | $14,892 | **$22,742** | ±250 | $30,517 | $35,650 | 38.1% |
| REKO | 49,969 | 49,969 | $31 | 1.25 | 0.46% | 17.8% | $0 | $9,625 | $14,833 | **$22,563** | ±82 | $30,429 | $35,508 | 38.5% |

**Flat minimum (same box layout)**

| System | Rounds dealt | Bets | Avg stake | Avg boxes | Ruin | Halved | Worst | −2σ (5%) | −1σ (16%) | Median | Seed SD | +1σ (84%) | +2σ (95%) | Max DD |
|------|--------:|--------:|-------:|-------:|------:|--------:|-----:|--------:|---------:|-------:|------:|---------:|---------:|--------:|
| Uston APC | 49,992 | 49,992 | $31 | 1.24 | 0.13% | 11.5% | $0 | $11,917 | $16,850 | **$24,550** | ±246 | $32,213 | $37,400 | 34.1% |
| RAPC | 49,993 | 49,993 | $31 | 1.23 | 0.09% | 11.9% | $0 | $11,763 | $16,733 | **$24,433** | ±123 | $31,904 | $36,963 | 34.3% |
| Hi-Opt II | 49,989 | 49,989 | $31 | 1.24 | 0.13% | 11.6% | $0 | $11,817 | $16,783 | **$24,425** | ±144 | $32,083 | $37,125 | 34.2% |
| Hi-Opt I | 49,987 | 49,987 | $32 | 1.26 | 0.18% | 12.7% | $0 | $11,654 | $16,500 | **$24,413** | ±54 | $32,188 | $37,250 | 34.9% |
| Hi-Lo | 49,981 | 49,981 | $32 | 1.28 | 0.29% | 14.2% | $0 | $10,867 | $15,988 | **$24,008** | ±170 | $31,963 | $37,079 | 36.1% |
| FELT | 49,983 | 49,983 | $32 | 1.28 | 0.24% | 15.1% | $0 | $10,363 | $15,658 | **$23,563** | ±88 | $31,567 | $36,571 | 36.7% |
| Omega II | 49,982 | 49,982 | $31 | 1.26 | 0.24% | 15.8% | $0 | $10,363 | $15,504 | **$23,275** | ±131 | $31,138 | $36,383 | 37.0% |
| CAC2 | 49,974 | 49,974 | $31 | 1.26 | 0.37% | 17.5% | $0 | $9,725 | $14,929 | **$22,917** | ±19 | $30,663 | $35,754 | 38.3% |
| Zen | 49,970 | 49,970 | $31 | 1.26 | 0.46% | 17.2% | $0 | $9,975 | $14,888 | **$22,804** | ±201 | $30,667 | $35,971 | 38.3% |
| KO | 49,974 | 49,974 | $31 | 1.25 | 0.32% | 17.0% | $0 | $9,858 | $14,892 | **$22,742** | ±250 | $30,517 | $35,650 | 38.1% |
| REKO | 49,969 | 49,969 | $31 | 1.25 | 0.46% | 17.8% | $0 | $9,625 | $14,833 | **$22,563** | ±82 | $30,429 | $35,488 | 38.5% |

"Fixed 10,000 bets" is just 10,000 rounds in this scenario, too short to be worth a table; the
numbers are in `full8.txt`, and every half-Kelly median lands in $24.4k-$26.4k.

#### Scenario 1 vs scenario 2 (50,000 rounds, half-Kelly cap)

| System | Scenario 1: back-counting (median) | Scenario 2: every round (median) | Diff | S1 halved | S2 halved | S2 ruin |
|------|------:|------:|---:|------:|------:|------:|
| RAPC | $43,833 | **$36,688** | -16% | 0.2% | 10.9% | 0.23% |
| Uston APC | $41,329 | **$33,612** | -19% | 0.2% | 10.9% | 0.23% |
| Hi-Opt II | $39,950 | **$32,433** | -19% | 0.2% | 10.1% | 0.24% |
| FELT | $43,562 | **$31,733** | -27% | 0.3% | 13.0% | 0.46% |
| Hi-Opt I | $37,075 | **$29,692** | -20% | 0.1% | 11.6% | 0.27% |
| Omega II | $36,217 | **$28,279** | -22% | 0.2% | 14.0% | 0.41% |
| CAC2 | $36,812 | **$28,008** | -24% | 0.3% | 15.5% | 0.50% |
| Hi-Lo | $36,850 | **$27,979** | -24% | 0.1% | 12.6% | 0.30% |
| Zen | $36,750 | **$27,554** | -25% | 0.3% | 15.5% | 0.43% |
| REKO | $34,121 | **$25,821** | -24% | 0.1% | 16.3% | 0.35% |
| KO | $33,500 | **$22,942** | -32% | 0.0% | 17.3% | 0.36% |

#### Reading this section

**1. Playing every round costs 16-32% of growth and raises the risk by an order of magnitude.**
Same 50,000 rounds, same spread: RAPC $43,833 → $36,688, FELT $43,563 → $31,733, Hi-Lo $36,850 →
$27,979. "Halved" goes from ≤ 0.3% to 10-17%, max drawdown from 17-26% to 37-40%, and **half Kelly
starts showing ruin (0.2-0.5%)** - scenario 1 had none in 18,000 sessions. The cause is not fewer good
shoes (there are more) but the 87% of rounds below the entry count paying about −0.3% rent each:
43,500 rounds × about $32 × −0.3% ≈ −$4,000, of which the flat rounds above the entry count win back
only part (flat minimum nets −$1k to −$2.4k); the spread's growth has to fill that hole first.

**2. Flat minimum loses money.** Same layout, $25 per box: all 11 medians are $22.6k-$24.6k, below the
starting bankroll - a flat-betting counter loses at this table; the spread is the only source of
positive return.

**3. Even the spread cannot rescue KO.** Half-Kelly median $22,942, REKO $25,821, barely above "flat
minimum": the anchor problem (point 3 of the previous section) bites harder here because the rounds
below the entry count are burning money too.

**4. The ranking moves toward playing efficiency.** Scenario 1 had RAPC / FELT tied; here RAPC leads
alone, Uston APC and Hi-Opt II rise to 2nd and 3rd, FELT drops to 4th - when every round has to be
played, the quality of the playing deviations (PE) finally carries weight.

**5. What to do.** Back-count whenever you can: with even one other person at the table to deal the
cards, every number in scenario 1 beats this one. When you really are alone, do not raise the cap:
the full-Kelly cap here shows ruin of 0.7-1.8% and halved 17-25%.

### Known Limits

- **The constants are tied to the default rules** (six decks, S17, DAS, late surrender, 3:2).
  With 6:5 or single deck, `ruleEdgeShift` moves the whole line by the difference in house edge,
  but that is a first-order approximation; nothing was remeasured per rule set.
- **Confidence in the ranking is limited.** 5,000,000 betting rounds per system bring the standard
  error of the mean edge to 0.05%, but the half-Kelly median band is still about ±4% and adjacent
  places mostly overlap; only conclusions far outside the bands ("bet sizing beats system choice",
  "ruin follows the Kelly fraction", "RAPC leads in frame B") hold.
- **Two kinds of index tables.** FELT uses the published FELT-F table, REKO the published +2 rule,
  Hi-Lo / KO / Omega II / Zen / CAC2 their public indices; Hi-Opt I / Hi-Opt II / Uston APC / RAPC
  were **measured by this project** (see [How the index tables were computed](#how-the-index-tables-were-computed)).
  The measured tables reproduce 15 of 21 published Hi-Lo plays exactly and the rest within 1, but
  they were computed **for this project's default rules** - change the rules and they need recomputing.
- **The Illustrious 18 is not optimal at a table with surrender** (the measured gap is in the
  previous chapter). It is still implemented as published because the hard lock is deliberate.
- **The spread's anchor works against systems with a low entry count.** Unit = Kelly bet at the
  entry count ÷ the spread's units there; KO / REKO enter at running count −2 where the edge is
  0.4%, the Kelly bet is pinned to the $25 floor and the unit is $6.25, so the spread never gets
  off the ground (grid conclusion 3). Anchoring higher, or raising their entry count, is untested.
- **The bankroll grid is a resampling, not a full-engine run per session.** It was checked against
  300 full-engine twin sessions and the medians differed by 1-7%, within the 300-session error;
  but that only validated half Kelly, frame A and four systems.
- **Omega II's Ace side count was measured but not implemented.** The Ace weight is sensitive:
  weights 1, 2 and 3 were tried and **only weight 1 reliably beats no side count** (+8.6% in frame B);
  weight 2 is worse (−4.5% in frame A). The two tables list different weights, so a direct
  comparison misleads. Implementing it needs the Ace count tracked in state; that trade-off has not
  been made.
- **Waiting is free in the simulation.** At a real table back-counting costs time, so frame B's
  numbers are an ideal upper bound.

## 🌍 Multilingual Support (i18n)

### Supported Languages
- **English**
- **繁體中文** (Traditional Chinese)
- **한국어** (Korean)
- **Filipino**

### Implementation
- **i18next**: full internationalisation framework
- **Language detection** from the browser
- **Persistence** of the choice in localStorage
- **Namespaces**:
  - `common`: shared UI text
  - `game`: game terms
  - `actions`: action buttons
  - `strategy`: strategy table labels
  - `stats`: statistics labels
  - `count`: counting system names
  - `hand`: hand status
  - `betting`: betting UI
  - `rules`: rule configuration
  - `ai`: AI control panel

### Default Language

On first launch the language **follows the browser**; English is used only when the browser's
language is not recognised.

| Browser reports | Shown |
|------------|------|
| `zh-TW`、`zh-Hant-TW`、`zh-HK`、`zh-MO`、`zh-CN` | 繁體中文 |
| `ko`、`ko-KR` | 한국어 |
| `fil`、`fil-PH`、`tl`、`tl-PH` | Filipino |
| `en`、`en-US`、`en-GB` … | English |
| Others (`de`、`ja`、`fr`、`ar` …） | English |

The **primary subtag** is matched, not the full tag (`normalizeLanguage()`). i18next's own fallback
chain only strips subtags one at a time - `zh-Hant-TW` → `zh-Hant` → `zh` - none of which equals
`zh-TW`, so a Hong Kong or Macau browser would fall to English. Matching the primary subtag fixes that.

There is one Chinese locale (Traditional), so every `zh-*` maps to it, including Simplified `zh-CN`.

Once the user picks a language by hand the choice is stored in `localStorage` (key
`blackjack-language`) and **overrides the browser setting**.

### Switching Language
Use the language switcher in the top right of the header:
- 🇬🇧 English
- 🇹🇼 繁體中文
- 🇰🇷 한국어
- 🇵🇭 Filipino

### Adding a Language
1. Create a folder under `src/i18n/locales/` (e.g. `ja/` for Japanese)
2. Copy an existing set of translation files (`en/` or `zh-TW/`)
3. Translate every namespace's JSON file
4. Register the language in `src/i18n/config.ts`
5. Add it to the language switcher

## Performance Notes

- The AI speed floor is 50ms to avoid performance problems
- Automatic reshuffle at the configured penetration
- React.memo and useMemo to avoid needless re-renders
- Efficient card sprite rendering

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

## Troubleshooting

### The AI stops playing
- Built-in stuck detection (10-second timeout)
- When it triggers, an error message and a "Retry" button appear
- If it persists, click "Stop" and then "Play"

### Statistics not updating
- Make sure you are not in the betting phase (statistics update after hands resolve)
- Check the browser console for errors

### Strategy tables not highlighting
- Verify it is the player's turn
- Check that the current hand has valid cards

### Cannot decline insurance
- Make sure you click the decline button (✕)
- After declining, `insuranceBet` is set to -1 (declined)

## Development & Deployment

### GitHub Actions CI/CD
The project deploys to GitHub Pages through GitHub Actions:
- Runs the test suite
- Builds the production bundle
- Deploys to GitHub Pages

### Local Development
```bash
# Dev mode (hot reload)
npm run dev

# Type check
npm run type-check

# Lint
npm run lint

# Tests
npm test

# Production build
npm run build
```

## Contributing

A personal project, but suggestions and feedback are welcome.

## License

MIT License - see the LICENSE file.

## Acknowledgments

- Basic strategy tables based on Edward Thorp's analysis
- Counting systems from *Beat the Dealer* and the blackjack literature
- Illustrious 18 by Don Schlesinger
- KO from *Knock-Out Blackjack*
- Omega II by Bryce Carlson
- Zen Count by Arnold Snyder
- UI inspired by modern casino interfaces
- Card images from public sources

## Version History

### v3.0.0 (current)

**Rule correctness fixes** (about +0.33% expectation in total, measured)
- ✅ Index plays no longer apply to soft hands (A,5 vs 10 is not surrendered)
- ✅ Deviation thresholds carry an explicit `direction` instead of inferring it from the sign
  (fixes the inverted `12 vs 4` and KO `16 vs 10`)
- ✅ Dealer peek: doubles and splits are no longer lost into a dealt blackjack
- ✅ Insurance actually pays (it used to be charged and never settled)
- ✅ Exact payouts instead of flooring
- ✅ Surrender ends only the current hand, not the other split hands
- ✅ Split Aces get one card; `canResplitAces` / `doubleOn` actually apply
- ✅ Omega II's `9` corrected to −1 (the count was unbalanced yet flagged balanced)
- ✅ KO gained its Initial Running Count (every shoe used to start at 0, the whole scale off by 20)

**Table features**
- ✅ Change table, 0-5 computer players, watching / back-counting, seat position, 1-3 boxes
- ✅ "Mid-shoe entry allowed" rule
- ✅ Insurance is a button on the action bar (formerly a dialog), disabled when unavailable
- ✅ Fixed the AI's insurance deadlock (the seats ahead waited for insurance, the AI waited for the seats)

**Counting systems (5 → 11)**
- ✅ Added Hi-Opt I, Hi-Opt II, Uston APC, FELT, REKO, RAPC
- ✅ `CountingSystem` supports published initial running count tables (used by REKO)
- ✅ FELT uses the published FELT-F table, +42% measured edge
- ✅ `StrategyDeviation.direction` supports strict inequalities (`gt`/`lt`) for the published
  "do not do it below the index" half
- ✅ The system selector is data-driven; new systems appear automatically

**AI and money management**
- ✅ 1-12 spread with the unit anchored to the Kelly bet at the entry count, every level capped by Kelly, boxes first
- ✅ Back-counting, dead-shoe table changes; tables that bar mid-shoe entry offer no watching
- ✅ Every counting system carries its own measured advantage line (5,000,000 betting rounds)
- ✅ The polling loop never acts twice on one state snapshot (`isStaleTick`)
- ✅ `roundsDealt` statistic: watched rounds count as dealt

**Index tables and backtest**
- ✅ Hi-Opt I / Hi-Opt II / Uston APC / RAPC index tables measured by this project
  (2,000,000 trials per cell; the Hi-Lo check reproduces 15 of 21 published plays)
- ✅ All insurance indices remeasured (Zen / CAC2 corrected from +3 to +5)
- ✅ The backtest grid is measured through the frontend's headless twin (60 million rounds per
  system), with measurement bands and ±1σ / ±2σ ranges, plus a "nobody else at the table" scenario

**Tests**
- ✅ 272 tests (from 104), including a 5,000-round end-to-end simulation (balance reconciled,
  running count checked against every exposed card) and the browser / twin parity test

### v2.0.0
- ✅ 5 counting systems (Hi-Lo, KO, Omega II, Zen Count, CAC2)
- ✅ Hard-locked system/strategy pairing
- ✅ Live strategy deviation hints
- ✅ Index Plays panel
- ✅ Four languages (English, Traditional Chinese, Korean, Filipino)
- ✅ Manual strategy table tabs (no auto-switching)
- ✅ Dealer hand width matched to the player's
- ✅ Insurance decline fix (-1 state)
- ✅ Taller strategy hint (170px)

### v1.0.0
- ✅ Complete blackjack implementation
- ✅ AI auto-play
- ✅ 3 counting systems (Hi-Lo, KO, Omega II)
- ✅ Interactive strategy tables
- ✅ Bilingual (Traditional Chinese, English)
- ✅ Insurance
- ✅ GitHub Pages deployment
- ✅ Full test coverage (104 tests)

## Technical Highlights

### State Management
- React Context + useReducer
- Immutable state updates
- Type-safe actions and state

### AI Implementation
- Decision engine on basic strategy tables
- Count-driven bet sizing
- Strategy deviation resolver (StrategyResolver)
- Three-layer stuck detection and recovery
- Full statistics tracking

### Card Counting & Deviations
- 11 counting systems, each with its own strategy set
- One `StrategyDeviation` format
- Balanced / unbalanced handled automatically (TC / RC)
- System/strategy pairing enforced at compile time

### Internationalization
- Full i18next integration
- Language detection and persistence
- Namespaces (common, game, ai, rules, ...)
- Four languages, complete coverage

### Tests (272)
- Payouts and insurance settlement
- Round rules (peek, surrender scope, split Aces, hand advancement)
- Counting system definitions (balance, IRC, bet scale)
- Deviation resolution (threshold direction, soft/hard distinction)
- Shoe analysis (achievable true count, dead shoe)
- Money management (Kelly formula, spot correlation, recommended bankroll)
- Table features (change table, computer players, watching, seats, multiple boxes, mid-shoe entry)
- End-to-end simulation: 5,000 full rounds, balance reconciled every round, running count checked
  against every exposed card
- Frontend parity (FrontendParity): the real `GameProvider` + `GameBoard` and the headless twin play
  the same cards, bets and counts from one seed

---

**Developer**: Mason
**Project**: [GitHub Repository](https://github.com/mason276752/blackjack)
**Live**: [Play Now](https://mason276752.github.io/blackjack/)
