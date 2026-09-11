# Larong Blackjack (Blackjack Game)

**[English](./README.en.md) | [繁體中文](./README.md) | [한국어](./README.ko.md) | Filipino**

---

Isang kumpletong web blackjack simulator na may AI auto-play, labing-isang sistema ng card counting, mga hint ng strategy deviation at malawak na pag-customize ng mga patakaran. Ginawa gamit ang React, TypeScript at Vite.

## Live Demo
<img width="1903" height="905" alt="image" src="https://github.com/user-attachments/assets/b3d2b761-58fa-4161-85db-3ff8de65ba46" />

🎮 **[Maglaro Ngayon](https://mason276752.github.io/blackjack/)**

## Mga Tampok

### Pangunahing Gameplay
- **Kumpletong blackjack**: hit, stand, double down, split, surrender
- **Custom na patakaran**: bilang ng deck, kilos ng dealer, payout at iba pa
- **Mga preset**: Vegas Strip, Atlantic City, European variants sa isang click
- **Makatotohanang dealer AI**: maaaring i-configure ang hit/stand sa soft 17
- **Dealer peek**: kapag may blackjack ang dealer, natatapos agad ang round kaya hindi nawawala ang pera ng double at split
- **Insurance**: inaalok kapag A ang upcard ng dealer, manual o awtomatiko, bayad 2:1

### Ang Mesa
- **Palitan ang mesa**: iwan ang kasalukuyang shoe para sa bagong balasa — bumabalik ang running count sa simulang halaga ng sistema, nananatili ang balanse at estadistika
- **Computer players (0-5)**: basic strategy lang, walang chips. Nariyan sila para ubusin ang shoe, kaya mas mabilis gumalaw ang count at mas kaunting round bawat shoe — gaya ng totoong mesa
- **Panonood (back-counting)**: umalis sa upuan at manood habang patuloy na binibigyan ng baraha ang ibang upuan; magbibilang ka lang. Hindi ginagalaw ng pinanood na round ang balanse at estadistika, pero patuloy na gumagalaw ang running count — iyan ang silbi ng back-counting
- **Posisyon ng upuan**: piliin kung saang upuan ka. **Nauunang gumalaw ang mga upuang nasa unahan mo**, kaya kapag mas nasa hulihan ka, mas maraming baraha ang nakikita mo bago magpasya
- **Maraming box (1-3)**: tumaya sa ilang magkakasunod na box nang sabay, bawat isa may sariling kamay at sariling taya
- **Patakaran sa pagpasok sa gitna ng shoe**: kung pinapayagan ng mesang ito ang pagsali sa shoe na nagsimula na

### Card Counting (11 Sistema)
- **Hi-Lo** (balanced, inirerekomenda sa nagsisimula)
  - Kapares na estratehiya: Illustrious 18 (18 pangunahing deviation)
  - Betting correlation 0.97 | Playing efficiency 0.51
- **KO** (unbalanced)
  - Kapares na estratehiya: KO Preferred (14 deviation)
  - Betting correlation 0.98 | Playing efficiency 0.55
- **Omega II** (advanced multi-level)
  - Kapares na estratehiya: Omega II Matrix (17 index)
  - Betting correlation 0.99 | Playing efficiency 0.67
- **Zen Count** (tumpak na multi-level)
  - Kapares na estratehiya: Zen Indices (21 index)
  - Betting correlation 0.96 | Playing efficiency 0.63
- **CAC2** (Catch And Count 2)
  - Kapares na estratehiya: Catch 22 (22 deviation)
  - Betting correlation 0.98 | Playing efficiency 0.60
- **Hi-Opt I** (level 1, ang Ace ay 0)
  - Kapares na estratehiya: **Hi-Opt I Indices** (23 play, sinukat ng proyektong ito)
  - Betting correlation 0.88 | Playing efficiency 0.61
- **Hi-Opt II** (level 2, ang Ace ay 0)
  - Kapares na estratehiya: **Hi-Opt II Indices** (23 play, sinukat ng proyektong ito)
  - Betting correlation 0.91 | Playing efficiency 0.67
- **Uston APC** (level 3, ang Ace ay 0, pinakamabigat sa isip)
  - Kapares na estratehiya: **Uston APC Indices** (23 play, sinukat ng proyektong ito)
  - Betting correlation 0.91 | Playing efficiency 0.69
- **FELT** (Fairly Easy Level Two, magkapareho ang halaga ng Ace at sampu)
  - Kapares na estratehiya: **ang nailathalang FELT-F index table** (30 play, anim na deck S17)
  - Betting correlation 0.98 | Playing efficiency 0.55
- **REKO** (Ridiculously Easy KO, unbalanced)
  - Kapares na estratehiya: REKO Indices (lahat ng index ay +2)
  - Betting correlation 0.98 | Playing efficiency 0.55
- **RAPC** (Revere Advanced Point Count, level 4)
  - Kapares na estratehiya: **RAPC Indices** (23 play, sinukat ng proyektong ito)
  - Betting correlation **1.00** | Playing efficiency 0.53

**Hard-locked na pagpapares**: bawat sistema ng counting ay tumatakbo lamang sa sarili nitong strategy set.

> Walang mapagkakatiwalaang nailathalang index table na makokopya ang Hi-Opt I / Hi-Opt II / Uston APC / RAPC
> (nasa mga libro o Casino Vérité binaries lang), kaya **sinukat ng sariling engine ng proyektong ito** ang mga index:
> bawat decision cell ay nilaro muli nang 2,000,000 beses, at ang index ay ang count kung saan nagkakrus ang EV ng dalawang aksyon.
> Ang parehong generator sa Hi-Lo ay tumpak na nagbabalik ng 15 sa 21 nailathalang play at ang natitirang 6 ay nasa loob ng 1.
> Paraan at buong talahanayan: [Paano kinalkula ang mga index table](#paano-kinalkula-ang-mga-index-table).

> Ang Hi-Opt I / Hi-Opt II / Uston APC / Omega II ay pawang **nagbibilang ng Ace bilang 0** at idinisenyong tumakbo
> kasama ng hiwalay na Ace side count para sa pagtaya. Walang Ace side count ang proyektong ito, kaya mas mababa sa
> teoretikal ang resulta ng pagtaya ng apat na ito — tingnan ang [Paraan at Datos ng Backtest](#paraan-at-datos-ng-backtest).

### Sistema ng Strategy Deviation
- **Live na hint ng deviation** mula sa true/running count
- **Index Plays panel** na nagpapakita ng kasalukuyang naaangkop na deviation (hal. 16 vs 10 stand at TC+0)
- **Decision engine**: inilalapat ng AI ang sariling deviation ng sistema ng counting
- **Gabay na may kulay** para sa hit, stand, double, split, surrender

### AI Auto-Play
- **Mga desisyon**: basic strategy tables kasama ang strategy deviations
- **1-12 spread na nakaangkla sa Kelly**: isang unit = Kelly bet sa entry count ÷ mga unit na hinihingi ng spread doon, umaayon sa bankroll; bawat antas ay may cap na Kelly. Ang cap ay maaaring 1/4, 1/2, 3/4 o full Kelly — dito nagmumula ang sukat na ruin at drawdown
- **Back-counting**: manood kapag mahina ang count, umupo kapag maganda (kailangan ng ibang manlalaro sa mesa)
- **Box muna**: binubuksan muna ng mga unit ng spread ang mga box (hanggang 3); nagpapatong lang ng chips kapag puno na ang mga box
- **Patay na shoe**: kalkulahin ang pinakamataas na true count na maaabot pa ng shoe; kung hindi na aabot sa entry count, magpalit ng mesa
- **Bilis na maaaring ayusin** mula 10ms hanggang 5000ms
- **Live na pangangatwiran** para sa bawat aksyon ng AI, kasama ang bahagi ng bankroll na nakataya
- **Estadistika**: mga round, desisyon, average na taya
- **Recovery**: pagtuklas ng pagkabara at retry button

> Lahat ng default na ito ay galing sa backtest — tingnan ang [Paraan at Datos ng Backtest](#paraan-at-datos-ng-backtest).

### Strategy Assistant
- **Interactive na strategy table**:
  - Hard totals (5-20 vs dealer 2-A)
  - Soft totals (A-2 hanggang A-9 vs dealer 2-A)
  - Pairs (2-2 hanggang A-A vs dealer 2-A)
- **Highlight** ng kasalukuyang kamay sa talahanayan
- **Aksyon na may kulay**: hit, stand, double, split, surrender
- **Manual na tab**: hindi kusang nagpapalit ang hard/soft/pairs

### User Interface
- **Tatlong-kolum na layout**: strategy tables (kaliwa, 520px), laro (gitna), rules panel (kanan, 400px)
- **Responsive** para sa desktop at tablet
- **Apat na wika**: Ingles, Tradisyonal na Tsino, Koreano, Filipino
- **Mga larawan ng baraha** na may suit at rank
- **Statistics dashboard**: bankroll, mga kamay, win rate

## Tech Stack

- **React 18.2** na may hooks at context
- **TypeScript 5.2**
- **Vite 5.2**
- **i18next** na may language detection
- **ESLint**

## Istruktura ng Proyekto

```
src/
├── components/
│   ├── ai/              # AI control panel at UI
│   ├── common/          # Mga reusable component (language switcher, ...)
│   ├── counting/        # Count display at system selector
│   ├── game/            # Pangunahing game UI (board, baraha, kontrol)
│   ├── layout/          # Mga layout component (header, grid)
│   ├── settings/        # UI ng pag-configure ng patakaran
│   ├── statistics/      # Pagpapakita ng estadistika
│   └── strategy/        # Mga strategy table component
├── context/
│   ├── GameContext.tsx  # Global na game state provider
│   ├── gameReducer.ts   # Lohika ng state management
│   └── gameActions.ts   # Mga action dispatcher
├── hooks/
│   ├── useAIPlayer.ts   # Orkestrasyon ng AI game loop
│   ├── useGameLogic.ts  # Pangunahing lohika ng laro (hit, stand, ...)
│   ├── useInterval.ts   # Matibay na interval hook
│   └── useBreakpoint.ts # Helper para sa responsive design
├── lib/
│   ├── ai/              # Lohika at desisyon ng AI player
│   ├── counting/        # Implementasyon ng card counting
│   ├── dealer/          # Dealer AI
│   ├── deck/            # Pamamahala ng baraha at shoe
│   ├── hand/            # Pagsusuri ng kamay
│   ├── rules/           # Kalkulasyon ng payout at patakaran
│   └── strategy/        # Basic strategy tables at deviation resolver
├── i18n/
│   ├── locales/         # Mga salin (en, zh-TW, ko, fil)
│   └── config.ts        # i18n configuration
├── types/               # Mga TypeScript type
└── constants/           # Mga constant at default ng laro
    └── strategies/      # Mga strategy deviation set (Illustrious 18, KO Preferred, ...)
```

## Pagsisimula

### Mga Kailangan
- Node.js 16+
- npm o yarn

### Pag-install

```bash
# I-clone ang proyekto
git clone https://github.com/mason276752/blackjack.git
cd blackjack

# I-install ang mga dependency
npm install

# Simulan ang dev server
npm run dev
```

Tumatakbo ang app sa `http://localhost:5173`.

### Build para sa Production

```bash
npm run build
```

### Preview ng Production Build

```bash
npm run preview
```

### Patakbuhin ang mga Test

```bash
npm test
```

## Paggamit

### Manual na Paglalaro

1. **I-configure ang patakaran** (opsyonal): i-click ang gear icon para i-customize o pumili ng preset
2. **Pumili ng sistema ng counting** (opsyonal) sa header
3. **Tumaya** gamit ang mga chip button
4. **Deal**: i-click ang "Deal" para simulan ang round
5. **Magpasya**: hit, stand, double, split, surrender
6. **Mga hint**: ipinapakita ng talahanayan sa kaliwa ang inirerekomendang play
7. **Subaybayan ang count**: running at true count sa header
8. **Mga deviation**: kapag lumampas ang count sa isang index, ipinapakita ng gitnang hint ang deviation

### Mga Kontrol ng Mesa (ibaba ng screen)

- **👀 Manood / 🪑 Sumali**: pag-alis mo, patuloy na binibigyan ng baraha ang ibang upuan at magbibilang ka lang.
  Hindi ginagalaw ng pinanood na round ang balanse at estadistika
- **🔄 Palitan ang mesa**: bagong balasang shoe, na-reset ang running count
- **Ibang manlalaro 0-5**: magdagdag ng computer players para maubos ang shoe gaya ng totoong mesa
- **Iyong mga box 1-3**: ilang magkakasunod na box ang tatayaan
- **Iyong upuan**: kung saan ka uupo. Nauunang gumalaw ang nasa unahan, kaya mas marami kang nakikitang baraha bago magpasya

Lahat ng ito ay mababago lamang sa pagitan ng mga round.

### AI Auto-Play

1. **Simulan** ang AI gamit ang play button (▶) sa AI panel
2. **Bilis**: itinatakda ng slider ang bilis ng laro (10-5000ms)
3. **Money management**: 1/4 / 1/2 / 3/4 / full — ang Kelly cap ng spread; ito ang nagtatakda ng drawdown at panganib ng ruin
4. **Back-counting at box spreading**: dalawang checkbox, naka-on bilang default
5. **Panoorin ang mga desisyon**: live na pangangatwiran at estadistika, kasama ang bahagi ng bankroll ng bawat taya
6. **Pause / ituloy** gamit ang ⏸ at ▶
7. **Ihinto** gamit ang ⏹ para tumigil at i-reset ang estadistika ng AI
8. **Retry**: kung nabara ang AI, i-click ang "Retry" sa error display

## Mga Patakaran ng Laro

### Default na Configuration
- **Mga deck**: 6
- **Dealer**: stand sa soft 17 (S17)
- **Bayad sa blackjack**: 3:2
- **Double**: anumang dalawang baraha
- **Double after split**: pinapayagan
- **Resplit**: hanggang 3 beses (4 na kamay)
- **Resplit Aces**: hindi pinapayagan
- **Hit split Aces**: hindi pinapayagan
- **Late surrender**: pinapayagan
- **Insurance**: inaalok kapag A ang dealer
- **Penetration**: 75% (reshuffle kapag 1.5 deck na lang)
- **Simulang bankroll**: $25,000
- **Minimum na taya**: $25
- **Maximum na taya**: $5,000

### Pag-customize ng Patakaran
Lahat ay mababago sa settings panel:
- Bilang ng deck (1-8)
- Dealer soft 17 (hit/stand)
- Bayad sa blackjack (6:5, 3:2, 2:1)
- Mga limitasyon sa double
- Mga patakaran sa split / resplit
- Availability ng insurance
- Mga opsyon sa surrender

### Pag-round ng Pera
Bawat payout ay **eksakto** — walang ni-round laban sa manlalaro:

| Sitwasyon | Pormula | Halimbawa ($25 na taya)|
|------|------|--------------|
| Blackjack 3:2 | `taya × 2.5` | $62.50 |
| surrender | `taya × 0.5` | $12.50 |
| Insurance | gastos `taya ÷ 2`, bayad 2:1 | bayad $12.50, panalo $37.50 |

Nire-round lang ang payout sa buong sentimo, para hindi mag-ipon ng float noise ang 6:5 (`× 2.2`).
Ibinaba (floor) ng naunang bersyon ang bawat payout, na ayon sa sukat ay parang nagbigay sa bahay ng dagdag na **0.056%**.

## Mga Sistema ng Card Counting at Strategy Deviations

### Hi-Lo + Illustrious 18 (inirerekomenda sa nagsisimula)
**Mga halaga**:
- **Mababa (2-6)**: +1
- **Neutral (7-9)**: 0
- **Mataas (10-A)**: -1

**Profile**:
- **Uri**: balanced, kailangan ng true-count conversion
- **Pros**: madaling matutunan, epektibo
- **Betting correlation**: 0.97
- **Playing efficiency**: 0.51

**Mga deviation**: Illustrious 18 (18 pangunahing play)
- Insurance: TC >= +3
- 16 vs 10 surrender: TC >= 0
- 15 vs 10 stand: TC >= +4
- ... (18 lahat)

### KO + KO Preferred (walang true-count conversion)
**Mga halaga**:
- **Mababa (2-7)**: +1
- **Neutral (8-9)**: 0
- **Mataas (10-A)**: -1

**Profile**:
- **Uri**: unbalanced, hindi kailangan ng true count
- **Pros**: mas simple kaysa Hi-Lo, walang pagtantiya ng natitirang deck
- **Betting correlation**: 0.98
- **Playing efficiency**: 0.55

**Mga deviation**: KO Preferred (14 play)
- Insurance: RC >= +2 (sinukat dito; +3 ang nailathala)
- 16 vs 10 stand: Key Count (-4) o mas mataas
- 12 vs 4/5/6 hit: IRC (-20) o mas mababa
- ... (14 lahat)

### Omega II + Omega II Matrix (advanced multi-level)
**Mga halaga**:
- **+2 (4, 5)**: +2
- **+1 (2, 3, 7)**: +1
- **Neutral (8, 9, A)**: 0
- **-1 (9)**: -1
- **-2 (10, J, Q, K)**: -2

**Profile**:
- **Uri**: balanced multi-level
- **Pros**: pinakamataas na teoretikal na katumpakan
- **Cons**: mas kumplikado, kailangan ng pagsasanay
- **Betting correlation**: 0.99
- **Playing efficiency**: 0.67

**Mga deviation**: Omega II Matrix (17 index)
- Insurance: TC >= +5 (sinukat dito)
- 16 vs 10 stand: TC >= 0
- 10 vs 10 double: TC >= +9
- ... (17 lahat)

### Zen Count + Zen Indices (tumpak na multi-level)
**Mga halaga**:
- **+2 (4, 5, 6)**: +2
- **+1 (2, 3, 7)**: +1
- **Neutral (8, 9)**: 0
- **-1 (A)**: -1
- **-2 (10, J, Q, K)**: -2

**Profile**:
- **Uri**: balanced multi-level
- **Pros**: magandang balanse ng katumpakan at pagiging kumplikado
- **Betting correlation**: 0.96
- **Playing efficiency**: 0.63

**Mga deviation**: Zen Indices (21 index)
- Insurance: TC >= +5 (sinukat dito)
- 16 vs 10 stand: TC >= 0
- 11 vs A double: TC >= +1
- ... (21 lahat)

### CAC2 + Catch 22 (Catch And Count 2)
**Mga halaga**:
- **+2 (3, 4, 5)**: +2
- **+1 (2, 6, 7)**: +1
- **Neutral (8, 9)**: 0
- **-1 (A)**: -1
- **-2 (10, J, Q, K)**: -2

**Profile**:
- **Uri**: balanced multi-level
- **Pros**: 22 deviation para sa malawak na saklaw
- **Betting correlation**: 0.98
- **Playing efficiency**: 0.60

**Mga deviation**: Catch 22 (22 play)
- Insurance: TC >= +5 (sinukat dito)
- 16 vs 10 stand: TC >= 0
- Soft 19 vs 5/6 double: TC >= +2/+1
- 8 vs 5/6 double: TC >= +3
- ... (22 lahat)

### Hi-Opt I + Hi-Opt I Indices (level 1, nangangailangan ng Ace side count)
**Mga halaga**:
- **+1**: 3, 4, 5, 6
- **0**: 2, 7, 8, 9, A
- **-1**: 10, J, Q, K

**Profile**:
- **Uri**: balanced
- **Pros**: mas kaunting baraha ang bibilangin kaysa Hi-Lo, mas mataas na playing efficiency
- **Cons**: 0 ang Ace; kung walang side count, 0.88 lang ang betting correlation
- **Betting correlation**: 0.88 | **Playing efficiency**: 0.61

### Hi-Opt II + Hi-Opt II Indices (level 2, nangangailangan ng Ace side count)
**Mga halaga**:
- **+2**: 4, 5
- **+1**: 2, 3, 6, 7
- **0**: 8, 9, A
- **-2**: 10, J, Q, K

**Profile**:
- **Uri**: balanced
- **Pros**: playing efficiency 0.67; ikalawang grupo sa back-counting backtest, ikatlo kapag naglalaro sa bawat round
- **Betting correlation**: 0.91 | **Playing efficiency**: 0.67

### Uston APC + Uston APC Indices (level 3, nangangailangan ng Ace side count)
**Mga halaga**:
- **+3**: 5
- **+2**: 3, 4, 6, 7
- **+1**: 2, 8
- **0**: A
- **-1**: 9
- **-3**: 10, J, Q, K

**Profile**:
- **Uri**: balanced
- **Pros**: pinakamataas na playing efficiency dito (0.69)
- **Cons**: tatlong antas at halos bawat baraha may halaga — pinakamabigat sa isip
- **Betting correlation**: 0.91 | **Playing efficiency**: 0.69

> **Sinukat ng proyektong ito ang index table ng apat na ito (kasama ang RAPC sa ibaba) — hindi ito "Hi-Lo index × level".**
> Ang opisyal na talahanayan ng Hi-Opt I/II, Uston APC at Revere RAPC ay nasa mga libro o Casino Vérité binaries lang,
> at walang mapagkakatiwalaang buong transcription online. Sa halip na kopyahin ang mga bilang na hindi malinaw ang pinagmulan,
> kinalkula ang mga ito sa paraan ng commercial software: bawat decision cell ay nilaro muli nang 2,000,000 beses gamit ang totoong engine,
> sinukat ang EV bilang function ng count, at ang krus ng EV ng dalawang aksyon ang index. Paraan at pagpapatunay sa
> [Paano kinalkula ang mga index table](#paano-kinalkula-ang-mga-index-table).

### FELT + FELT-F index table (Fairly Easy Level Two)
**Mga halaga**:
- **+2**: 3, 4, 5, 6
- **+1**: 2, 7
- **0**: 8, 9
- **-2**: 10, J, Q, K, **A**

**Profile**:
- **Uri**: balanced, level 2
- **Pros**: **magkapareho ang halaga ng Ace at sampu kaya hindi kailangan ng side count** — betting correlation 0.98
- **Cons**: playing efficiency 0.55, mas mahina ang playing decisions kaysa Hi-Opt II / Uston APC
- **Betting correlation**: 0.98 | **Playing efficiency**: 0.55
- **Pinagmulan**: Norm Wattenberger, *Modern Blackjack*; hango sa Revere Point Count

**Index table**: ang **FELT-F (FELT-Full) risk-averse indices** sa appendix ng libro, anim na deck S17,
30 play, buong na-transcribe mula sa publikasyon.

- **Insurance**: TC ≥ +6 (anim na deck; +3 sa isang deck, +5 sa dalawa)
- **Surrender**: 15v9 +4, 15vA +3, 14v9 +10, 14v10 +5, 14vA +8, 13v10 +13, 8,8v10 +1;
  at **tumigil sa pag-surrender** sa 16v9 pababa ng −1, 16v10 pababa ng −6, 16vA pababa ng −4, 15v10 pababa ng −1
- **Soft doubles**: A8v4 +7, A8v5 +3, A8v6 0, A7v2 +1, A4v4 0, A2v5 0
- **Hard doubles**: 11vA +2, 10v10 +13, 10vA +8, 9v2 +2, 9v7 +10, 8v4 +14, 8v5 +10, 8v6 +5;
  at **tumigil sa pag-double** sa 11v10 pababa ng −9, 10v9 pababa ng −3, 9v3 pababa ng −2, 9v4 pababa ng −5

> Kailangan ng strict inequality (`direction: 'lt'`) ang mga "tumigil": ang nailathalang "16v9 index −1" ay
> nangangahulugang surrender sa −1 pataas, **hit pababa ng −1**, samantalang laging nag-su-surrender ang basic strategy,
> kaya pabaligtad ang direksyon ng deviation. Kaya sinusuportahan ng `StrategyDeviation.direction` ang `gte`/`lte`/`gt`/`lt`.

Malaki ang pagbuti nang palitan ang FELT mula sa "threshold na pinarami sa level" patungo sa totoong FELT-F table,
na nagpakitang hindi maaasahan ang pagpaparami ng Hi-Lo threshold sa level ng sistema. Kaya sa huli **sinukat** lahat ng
index ng Hi-Opt I / Hi-Opt II / Uston APC / RAPC — tingnan ang [Paano kinalkula ang mga index table](#paano-kinalkula-ang-mga-index-table).

> Ang orihinal na "+42%, ika-9 patungong ika-4" ay galing sa lumang 700,000-round sample at lumang advantage lines,
> isang laki ng sample na napatunayang kulang para mag-rank (tingnan ang "Aral muna"). Bawat ranking sa README na ito
> ay mula na sa buong grid: **5,000,000 betting rounds bawat sistema** at 18,000 simulated na session.

### REKO + REKO Indices (Ridiculously Easy KO)
**Mga halaga** (pareho sa KO):
- **+1**: 2, 3, 4, 5, 6, 7
- **0**: 8, 9
- **-1**: 10, J, Q, K, A

**Profile**:
- **Uri**: unbalanced, walang true-count conversion
- **Initial running count (nailathala)**: 1 deck −1, 2 deck −5, 6 deck −20, 8 deck −27
  (iba pang bilang ng deck ay ini-interpolate; `initialRunningCounts` sa code)
- **Pros**: **lahat ng index ay +2** — wala nang ibang kabisaduhin
- **Betting correlation**: 0.98 | **Playing efficiency**: 0.55
- **Pinagmulan**: [QFIT — A Simple Card Counting Strategy](https://www.qfit.com/simplecardcountingstrategy.htm)

**Index table** (bawat threshold = running count +2):
- Insurance
- Stand: 16 vs 10, 15 vs 10, 12 vs 2, 12 vs 3, 12 vs 4
- Double: 11 vs A, 10 vs A, 9 vs 2, 9 vs 7, 8 vs 5, 8 vs 6, A8 vs 5, A8 vs 6

### RAPC + RAPC Indices (Revere Advanced Point Count)
**Mga halaga**:
- **+4**: 5
- **+3**: 3, 4, 6
- **+2**: 2, 7
- **0**: 8
- **-1**: 9
- **-3**: 10, J, Q, K
- **-4**: A

**Profile**:
- **Uri**: balanced, level 4
- **Pros**: **betting correlation 1.00** — ang tanging perpekto dito; halos eksaktong sinusundan ng mga halaga ang epekto ng
  pagtanggal ng bawat baraha sa bentahe. Sukat na edge bawat box 2.06%, pinakamataas sa lahat
- **Cons**: apat na antas at halos bawat baraha may halaga — mas mabigat sa isip kaysa sa iba; ang playing efficiency 0.53 ay nasa likurang bahagi
- **Betting correlation**: 1.00 | **Playing efficiency**: 0.53
- **Pinagmulan**: [QFIT — Revere RAPC](https://www.qfit.com/cardcounting/Revere-RAPC/)

## Pagtaya ng AI at Money Management

Bawat desisyon ng AI ay na-backtest; ang mga bilang at ang pinagmulan nito ay nasa susunod na kabanata.

### Laki ng taya: 1-12 spread na nakaangkla sa Kelly

Tumataya ang AI ng **1-2-4-8-12 unit spread** (ang tinatanggap na hangganan sa anim na deck — mas mabilis mapansin kaysa kumita
ang mas malawak na spread), pero ang "magkano ang isang unit" ay hindi fixed na chip. Itinatakda ito ng Kelly mula sa
**kasalukuyang bankroll**, kaya lumiliit ang buong spread kapag natatalo:

```
unit         = Kelly bet sa entry count ÷ mga unit na hinihingi ng spread sa entry count
gusto        = unit × mga unit ng spread(count)                    (1, 2, 4, 8, 12)
nakataya     = min(gusto, Kelly total para sa ganoong dami ng box)  ← laging cap ang Kelly
Kelly bet    = kellyFraction × edge(count) / [ variance × (1 + (box−1) × correlation) ] × bankroll
```

- **edge(count)**: bawat sistema ay may sariling sukat na linya (`CountingSystem.edgeModel`)
- **variance = 1.311** (bawat unit ng taya, bawat round), **spot correlation = 0.363**
- **kellyFraction** default **1/2**; nag-aalok ang panel ng 1/4, 1/2, 3/4, 1
- **Box muna**: ikinakalat ang pera sa pinakamaraming box na kayang magdala ng tig-isang unit (hanggang 3) bago
  magpatong ng chips. Ang dalawang unit ay dalawang box ng tig-isa, hindi isang box ng dalawa — parehong kabuuan sa mas
  maraming box ay mas maliit ang variance, at ang nakikita sa mesa ay tumpok ng maliliit na taya, hindi isang malaki.

Ganito ang hitsura (Hi-Lo, half Kelly, $25 na chips):

| Bankroll | Unit | TC +2 (pasok) | TC +3 | TC +4 pataas |
|-----:|-----:|------------:|------:|---------:|
| $25,000 | $12.5 | 3 box × $25 = $75 | 3 × $25 | 3 × $50 = $150 |
| $50,000 | $31.25 | 3 × $50 = $150 | 3 × $75 | 3 × $125 = $375 |
| $100,000 | $62.5 | 3 × $75 = $225 | 3 × $175 | 3 × $250 = $750 |

Sa $25,000, pinapatag ng laki ng chip ang spread sa dalawang antas ($75 / $150); lumilitaw lang ang hugis 1-12 mula sa mga $50,000 pataas.

**Mas maliit** ang taya nito kaysa purong Kelly: sa $25,000 at TC +6, $325 sa isang box ang purong half Kelly, $150 lang ang spread
(tatlong box ng $50). Mas mabagal ang paglago; mas mababa ang drawdown at ruin at hindi kapansin-pansin ang mga taya.
Pinaghahambing ang dalawa sa [Paraan at Datos ng Backtest](#paraan-at-datos-ng-backtest).

### Kailan uupo: back-counting (Wonging)

Kapag mas mababa sa `betThresholds[1]` (+2 sa Hi-Lo), umaalis at nanonood ang AI; umuupo ulit kapag umabot o lumampas.
Kailangan ng kahit isang computer player (kung hindi, walang lumalabas na baraha habang nanonood) at mesang pinapayagan ang pagpasok sa gitna ng shoe.

### Box spreading

Hindi na hiwalay na desisyon ang bilang ng box — itinatakda ito ng spread: ilang unit ang hinihingi, ganoong dami ng box ang
unang binubuksan (hanggang 3). Humihingi na ng 4 na unit ang entry count, kaya halos laging tatlong box tuwing uupo ang AI.
Ang Kelly total ng tatlong box ay hinati na sa correlation term; walang dagdag na diskwento.

**Epekto: mabilis maubos ng tatlong box ang magandang shoe.** Dalawang dagdag na kamay bawat round ay isang-katlong mas kaunting
round bawat shoe, kaya mas maagang natatapos ang matataas na count — sa isang box, 20% ng round ng Hi-Lo ang lampas sa entry
count; sa tatlong box sa totoong laro, 11% lang (tingnan ang talahanayan ng sukat sa kabanata ng backtest).

### Patay na shoe — palitan ang mesa

Gamit ang **aktuwal na komposisyon ng hindi pa nakikitang baraha**, ipinapalabas muna ng `ShoeAnalysis.getMaxAchievableTrueCount()`
ang mga barahang pinakamataas ang tag at kinakalkula ang **kisame** na maaabot ng true count bago ang cut card.
Kisame na mas mababa sa entry count → walang saysay ang paghihintay → palitan ang mesa.

Ito ay matibay na kisame, hindi hula: martingale ang true count, laging kasalukuyang halaga ang expectation nito, kaya
hindi kailanman dahilan para umalis ang "malamang hindi na gaganda" — tanging ang "hindi na maaaring gumanda".

## Paraan at Datos ng Backtest

Wala sa mga default sa itaas ang pinili nang basta-basta; lahat ay galing sa pagsukat sa **mismong engine na ito**.
Nakalista sa ibaba ang paraan, datos at kilalang limitasyon para maulit o mabaligtad mo.

### Paraan

1. **Kolektahin**: patakbuhin ang **flat-bet** na round sa totoong `gameReducer` + `AIPlayer` + `Shoe`
   (**5,000,000 betting rounds** bawat sistema, mga 25-40 milyong round na na-deal), itinatala ang true count sa sandali
   ng bawat taya at ang resulta ng round sa unit ng isang taya. Mahalaga ang flat betting — kapag may spread, hindi mapaghihiwalay
   ang "edge" at "mas malaking taya". Dito nagmumula ang advantage line ng bawat sistema (`edgeModel`, para sa Kelly).
   Sinusukat muli ang bankroll grid gamit ang **headless twin ng frontend** (60 milyong round bawat sistema):
   flat pa rin ang taya, pero ang mga box, back-counting at pagpapalit ng mesa ay sumusunod sa totoong kilos ng app,
   dahil malaki ang pagkakaiba ng count path ng tatlong box sa isang box.
2. **Regression**: weighted least squares sa bawat true-count bucket ang nagbibigay ng "edge = a + b × count".
3. **Resample**: itago ang **aktuwal na distribusyon ng resulta** ng bawat bucket (hindi normal approximation) at ang
   **totoong true-count sequence**, at magpatakbo ng libu-libong independent na bankroll path mula rito. Mahalaga ang totoong
   sequence dahil nagkukumpulan ang matataas na count at gayundin ang malalaking taya — minamaliit ng pag-aakalang independent
   ang bawat round ang panganib ng ruin.

Isang beses na analysis script ang mga simulation at wala sa repo, pero lahat ng input ay galing sa totoong lohika sa `src/`,
kaya direktang lumalabas sa mga bilang ang anumang pagbabago sa estratehiya.

### Ang tatlong sukat na constant

| Constant | Halaga | Paliwanag |
|------|-----|------|
| Variance kada round | **1.311** | kada unit ng taya |
| Correlation ng mga box | **0.363** | sinukat sa 2 at 3 box, parehong resulta |
| Linya ng bentahe | isa bawat sistema | tingnan ang `CountingSystem.edgeModel` |

Sukat na edge ng Hi-Lo (anim na deck, S17, DAS, late surrender, 3:2):

| True count | Rounds | Sukat na bentahe | 95% error |
|-----:|-----:|--------:|--------:|
| −2 | 2,168,544 | −1.615% | ±0.153% |
| 0 | 6,877,298 | −0.307% | ±0.085% |
| +2 | 2,187,358 | +0.638% | ±0.150% |
| +4 | 692,065 | +1.634% | ±0.268% |
| +6 | 220,177 | +3.763% | ±0.484% |
| +8 | 63,020 | +5.098% | ±0.911% |

(Sinukat ang bawat sistema hanggang **5,000,000 betting rounds** — 24,700,002 round na na-deal para sa Hi-Lo.
700,000 round lang ang naunang bersyon at wala pang 150,000 betting rounds; 7 beses na mas malaki ang error ng mean edge noon.
Nasa "Aral muna" sa ibaba ang kinahinatnan.)

> **Dalawang bitag sa pagsukat**, itinala para hindi maulit:
> 1. Ang pagsiksik ng lahat ng true count na lampas ±8 sa mga gilid na bucket ay nagpaikot sa regression line at nag-overstate ng edge nang isang-katlo.
> 2. Ang pag-map ng ibang sistema sa curve ng Hi-Lo sa pamamagitan ng `betThresholds` ay **nag-over-bet sa KO ng 26%** —
>    hindi hinahati sa natitirang deck ang running count, kaya hindi ito ma-convert nang ganoon.
>
> Ngayon ay hiwalay na fini-fit ang bawat sistema, at **sa mga count lang na talagang tinatayaan** (nasisira ang linya kapag ini-extrapolate sa mababang count).

### Paano kinalkula ang mga index table

Ang deviation threshold ng Hi-Opt I, Hi-Opt II, Uston APC at Revere RAPC ay dating Hi-Lo threshold ng Illustrious 18 na pinarami
sa level ng sistema (×1 / ×2 / ×3 / ×4) bilang approximation. Pinalitan ito ng bersyong ito ng **sukat na index table**.

#### Bakit hindi basta kinopya ang nailathalang talahanayan

Naghanap muna; ang konklusyon ay walang mapagkakatiwalaang buong transcription na makokopya para sa apat na ito:

- [QFIT — Hi-Opt I](https://www.qfit.com/cardcounting/Hi-Opt-I/),
  [Uston APC](https://www.qfit.com/cardcounting/Uston-APC/),
  [Revere RAPC](https://www.qfit.com/cardcounting/Revere-RAPC/): mga halaga at correlation lang, **walang index table**.
- [blackjackinfo thread 8977](https://www.blackjackinfo.com/community/threads/strategy-numbers-for-hi-opt-i.8977/),
  [Wizard of Vegas thread 21609](https://wizardofvegas.com/forum/gambling/blackjack/21609-hi-lo-and-hi-opt-indices/):
  walang bilang, parehong tumuturo sa libreng download ng Casino Vérité.
- Pangalan lang ng mga index set ("Multi1", "Single1") ang inilalarawan ng dokumento ng Deep Net Technologies para sa Hi-Opt I;
  nasa Palm OS `.pdb` binaries ang mga bilang.
- Ang tanging buong Hi-Opt I table na natagpuan ay nasa [textfiles.com](http://textfiles.com/fun/hi-opt-1.txt),
  pero para sa **isang deck** ito at isinulat mismo ng may-akda ang *"I do not guarantee that these tables are correct."*
- Mga libro ang orihinal na awtoridad: Humble & Cooper, *The World's Greatest Blackjack Book*;
  Uston, *Million Dollar Blackjack*; Revere, *Playing Blackjack as a Business*.

Mas masama kaysa sariling kalkulasyon ang pagkopya ng mga bilang na hindi malinaw ang pinagmulan at para pa sa ibang bilang ng deck. Kaya sariling kinalkula.

#### Algorithm

Pareho sa paraan ng commercial software (tulad ng CVData) sa paggawa ng index table, pero Monte Carlo dito:

1. **Nilaro muli ang bawat decision cell nang 2,000,000 beses.** Ang cell = (hugis ng dalawang baraha ng manlalaro × upcard ng dealer),
   280 cell lahat na sumasaklaw sa hard 8-17, soft A2-A9 at bawat pair laban sa dealer 2-A. Bawat trial ay nagsisimula sa anim na deck
   na shoe na **na-deal hanggang random na lalim**, binawasan ng tatlong barahang nasa mesa.
2. **Nilalaro ang bawat kandidatong aksyon sa iisang trial**, mula sa parehong natitirang shoe at parehong hole card ng dealer
   (common random numbers). Kaya ang "gaano kas mas maganda ang stand kaysa hit" ay direktang sukat na pagkakaiba, hindi
   pagkakaiba ng dalawang magulong average — isa hanggang dalawang order of magnitude na mas maliit ang error.
3. **Weighted regression ng EV(deviation) − EV(basic) laban sa count**; ang index ay kung saan tumatawid sa zero ang linya.
   Kinakalkula rin ang standard error ng krus, at itinatapon ang mga cell na masyadong malaki ang error.
4. **Pagraranggo ayon sa "magkano ang halaga bawat round"**: ang na-fit na pagkakaiba ng EV, na-weight ng **true-count distribution
   ng totoong laro** (count path ng 700,000 round), na pinarami sa dalas ng kamay na iyon. Kinuha ang nangungunang 22.
   Iyan mismo ang patakarang pumili sa Illustrious 18.

Itinatala ng bawat trial ang count ng lahat ng 11 sistema nang sabay, kaya isang pass ang nagbubunga ng 11 talahanayan.

#### Pagpapatunay: pagsagot sa Hi-Lo

May nailathalang sagot ang Hi-Lo, kaya pinatakbo muna ang parehong generator dito para tingnan kung naibabalik ang Illustrious 18 at Fab 4:

| Play | Nailathalang index (Illustrious 18 / Fab 4) | Sukat dito | Rounded | Diff |
|------|--------------------------------:|----------:|--------:|---:|
| Insurance | +3 | 2.91 | +3 | ✅ pareho |
| 16 vs 10 stand | 0 | 1.15 | +1 | +1 |
| 15 vs 10 stand | +4 | 3.45 | +3 | -1 |
| 10,10 vs 5 split | +5 | 4.86 | +5 | ✅ pareho |
| 10,10 vs 6 split | +4 | 4.45 | +4 | ✅ pareho |
| 10 vs 10 double | +4 | 3.93 | +4 | ✅ pareho |
| 12 vs 3 stand | +2 | 2.31 | +2 | ✅ pareho |
| 12 vs 2 stand | +3 | 3.64 | +4 | +1 |
| 11 vs A double | +1 | 0.58 | +1 | ✅ pareho |
| 9 vs 2 double | +1 | 1.03 | +1 | ✅ pareho |
| 10 vs A double | +4 | 3.56 | +4 | ✅ pareho |
| 9 vs 7 double | +3 | 3.28 | +3 | ✅ pareho |
| 16 vs 9 stand | +5 | 5.14 | +5 | ✅ pareho |
| 13 vs 2 stand | -1 | -0.31 | 0 | +1 |
| 12 vs 4 stand | 0 | 0.43 | 0 | ✅ pareho |
| 12 vs 5 stand | -2 | -1.24 | -1 | +1 |
| 12 vs 6 stand | -1 | -0.77 | -1 | ✅ pareho |
| 13 vs 3 stand | -2 | -1.86 | -2 | ✅ pareho |
| 14 vs 10 surrender (Fab 4) | +3 | 3.25 | +3 | ✅ pareho |
| 15 vs 9 surrender (Fab 4) | +2 | 2.09 | +2 | ✅ pareho |
| 15 vs 10 surrender (Fab 4) | 0 | -0.51 | -1 | -1 |

**15 sa 21 play ang eksaktong pareho, ang natitirang 6 ay 1 ang layo, wala ni isang 2 o higit pa.**

May tiyak na dahilan ang mga 1 ang layo:
- **16 vs 10**: average ng "lahat ng 16" ang nailathalang index; 10+6 ang sinukat dito. Kilalang composition-dependent ang cell na ito
  (higit sa 2 ang pagitan ng tamang index ng 10-6 at 9-7).
- **15 vs 10 / 15 vs 10 surrender**: default na **late surrender** ang proyektong ito, kung saan nag-su-surrender na ang basic strategy
  sa 15 vs 10, kaya iba ang reference point sa nailathalang talahanayang walang surrender.
- Ang iba (12 vs 2, 12 vs 5, 13 vs 2) ay nasa loob ng ±0.5 ng hangganan ng rounding.

#### Ano ang mali sa lumang "× level"

Ang parehong sukat sa apat na sistema, laban sa lumang scaled na halaga:

| Play | Hi-Opt I<br>luma (×1) → sukat | Hi-Opt II<br>luma (×2) → sukat | Uston APC<br>luma (×3) → sukat | RAPC<br>luma (×4) → sukat |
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
| **Average na pagkakaiba** | 0.47 TC | 1.28 TC | 1.92 TC | 2.45 TC |

- **Ang Hi-Opt I (level 1) ay 0.47 lang ang average na pagkakaiba** — kapareho ng level ng Hi-Lo, kaya halos tama na ang scaling.
- Kapag mas mataas ang level, mas malayo: **2.45 ang average sa RAPC**.
- At pare-pareho ang direksyon: **laging humihingi ang lumang table ng mas matinding count kaysa sa totoong krus**, kaya hindi
  nag-deviate kung kailan dapat at nag-iwan ng pera. Ang dahilan: **hindi level ang sukat ng true count**. Ang sukat na
  standard deviation ng true count ay Hi-Lo 2.36, Hi-Opt I 2.12, Hi-Opt II 3.94, Uston APC 5.94, RAPC 7.52 — ratio sa Hi-Lo
  na 0.90 / 1.67 / 2.51 / 3.18, hindi 1 / 2 / 3 / 4.

#### Magkano ang halaga ng pagpapalit

Gamit ang parehong EV curves, pinahalagahan ang luma at bagong table sa **buong true-count distribution**
("magkano pa bawat round") — walang dagdag na simulation, kaya walang dagdag na ingay:

| Sistema | Lumang table (× level) | Bagong table (sukat) | Pagbuti |
|------|------------:|-----------:|-----:|
| Hi-Opt I | 0.0508% | 0.0896% | **+0.0388%**/round（×1.76） |
| Hi-Opt II | 0.0561% | 0.1021% | **+0.0460%**/round（×1.82） |
| Uston APC | 0.0551% | 0.1034% | **+0.0483%**/round（×1.88） |
| RAPC | 0.0430% | 0.0887% | **+0.0457%**/round（×2.06） |

Sa madaling salita, **halos dumodoble ang halaga ng index play kapag pinalitan ng sukat na index**.
(Flat-bet na weighting; mas malaki ang taya ng totoong laro sa matataas na count, kung saan pinakamadalas mag-trigger ang deviation,
kaya mas malaki ang epekto sa kita — tingnan ang buong backtest sa ibaba.)

#### Ang mga nabuong talahanayan

"Halaga/round" = magkano pa ang kinikita ng index na ito bawat round na na-deal, average sa buong count distribution, sa unit ng isang taya.

**Hi-Opt I** (true-count SD 2.12)

| # | Kamay | Dealer | Basic | Deviation | Index | Sukat na crossing | Halaga/round |
|--:|------|-----|---------|-----|-----:|-----------:|--------:|
| 1 | Insurance | A | tanggihan | kunin | TC ≥ +3 | 2.55 | — |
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

| # | Kamay | Dealer | Basic | Deviation | Index | Sukat na crossing | Halaga/round |
|--:|------|-----|---------|-----|-----:|-----------:|--------:|
| 1 | Insurance | A | tanggihan | kunin | TC ≥ +4 | 4.40 | — |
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

| # | Kamay | Dealer | Basic | Deviation | Index | Sukat na crossing | Halaga/round |
|--:|------|-----|---------|-----|-----:|-----------:|--------:|
| 1 | Insurance | A | tanggihan | kunin | TC ≥ +7 | 6.68 | — |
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

| # | Kamay | Dealer | Basic | Deviation | Index | Sukat na crossing | Halaga/round |
|--:|------|-----|---------|-----|-----:|-----------:|--------:|
| 1 | Insurance | A | tanggihan | kunin | TC ≥ +10 | 9.76 | — |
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

#### Mga insurance index na naitama sa daan

Ang expectation ng insurance ay `3 × P(sampu ang hole card) − 1`, na direktang makakalkula sa bawat natitirang shoe nang walang nilalarong kamay.
Sinukat sa parehong paraan sa 4,000,000 shoe:

| Sistema | Dati | Sukat na crossing | Ngayon |
|------|-----:|-----------:|-----:|
| Hi-Lo | +3 | 2.91 | +3 (walang pagbabago; tugma sa nailathala) |
| KO | +3 | 1.89 | **+2** |
| Omega II | +6 | 5.02 | **+5** |
| Zen | +3 | 4.75 | **+5** |
| CAC2 | +3 | 4.75 | **+5** |
| Hi-Opt I | +3 | 2.55 | +3 (walang pagbabago) |
| Hi-Opt II | +6 | 4.40 | **+4** |
| Uston APC | +9 | 6.68 | **+7** |
| FELT | +6 | 5.42 | +6 (walang pagbabago; nananatili ang FELT-F) |
| REKO | +2 | 1.89 | +2 (walang pagbabago; tugma sa nailathala) |
| RAPC | +12 | 9.76 | **+10** |

Ang Zen at CAC2 sa +3 ang pinakamasama: parehong level-2 na dapat malapit sa +5 ang threshold, kaya ang +3 ay
**pagbili ng insurance kung kailan hindi dapat**.

#### Nasukat sa daan: hindi optimal ang Illustrious 18 sa mesang may surrender

Nang patakbuhin ang generator sa Hi-Lo, nasukat din ito sa ilalim ng default na patakaran ng proyekto (**late surrender on**):

| Hi-Lo index table | Halaga/round |
|------|------:|
| Kasalukuyang Illustrious 18 ng repo | 0.0467% |
| Naitamang transcription (16/15 vs 10 pabalik sa nailathalang "stand") | **−0.0131%** |
| Top 22 na sinukat ng parehong generator | **0.0854%** |

Tatlong bagay:

1. Na-transcribe ng `illustrious18.ts` ng repo ang "16 vs 10 **stand** at TC ≥ 0" at "15 vs 10 **stand** at TC ≥ +4" bilang "**surrender**".
   Nag-su-surrender na ang basic strategy sa dalawang kamay na ito kapag available ang surrender, kaya walang epekto ang dalawang entry.
2. **Mas masama kapag ibinalik sa nailathalang "stand".** Ang sukat na EV ng stand sa 16 vs 10 ay −0.53 hanggang −0.60 sa TC −10 hanggang +9,
   laging mas mababa sa −0.50 ng surrender. Kinalkula ang dalawang index ng Illustrious 18 para sa mesang **walang** surrender;
   sa mesang may surrender, ang tamang play ay surrender ng basic strategy, at hit lang sa **napakababang** count (TC ≤ −3).
3. Kaya may parehong puwang para bumuti ang Hi-Lo: 0.0854% ang halaga ng sukat na top 22, halos doble ng kasalukuyan.

**Pinapanatili ng proyekto ang nailathalang Illustrious 18** (sinadya ang hard lock ng sistema at estratehiya; ang matututunan ng
gumagamit ay dapat ang tunay). Itinala lang dito ang mga sukat na bilang.

### Money management: bakit half Kelly

Simula $25,000, 20,000 round bawat session, 4,000 session:

| Money management | Ruin | Nahati | Median | Avg max drawdown |
|--------------|-------:|--------:|-------:|------------:|
| Fixed $25 unit, 1-12 spread (luma) | **5.7%** | 25.4% | $43,275 | 48.2% |
| Full Kelly | 2.9% | 48.7% | $41,725 | 73.9% |
| 3/4 Kelly | 0.6% | 34.1% | $41,188 | 63.5% |
| **Half Kelly + back-counting** | **0.0%** | **11.3%** | **$42,838** | 46.2% |
| 1/4 Kelly | 0.0% | 3.6% | $30,238 | 31.0% |

Halos parehong median sa lumang bersyon ang nakuha ng half Kelly na may back-counting, na **bumaba ang ruin mula 5.7% sa 0%**.

> Bumalik sa 1-12 spread ang kasalukuyang bersyon, na may isang pagkakaiba sa "luma": fixed na $25 ang lumang unit — kahit
> $10,000 na lang ay 12 × $25 pa rin ang taya; ang kasalukuyang unit ay ang Kelly bet sa entry count na hinati sa mga unit ng spread doon,
> **umaayon sa bankroll**, at bawat antas ay may cap na Kelly. Galing ang ruin sa "tayang hindi lumiliit kasabay ng bankroll",
> hindi sa spread mismo. Ang mga row na "full / 3/4 / half / 1/4 Kelly" sa talahanayang ito ay purong Kelly sa isang box at ginamit
> para piliin ang kellyFraction; nasa grid sa ibaba ang buong bilang ng spread.

Purong lugi ang over-betting, hindi "mataas na panganib, mataas na kita":

| Kelly multiple | Median | Nahati |
|-----------:|-------:|--------:|
| 1.0 × | $60,475 | 35.4% |
| 1.3 × | **$55,988** | **51.4%** |

Sa 1.3× Kelly, mas mababa ang paglago at kalahating mas mataas ang panganib.

### Kaya bang bumangon pagkatapos bumagsak

Half Kelly, TC ≥ +2, target: bumalik sa $25,000:

| Simula | 5k rounds | 10k rounds | 20k rounds | 50k rounds | 100k rounds | Median rounds na kailangan |
|------|-----:|------:|------:|------:|-------:|----------:|
| $14,863 (pinakamasamang 5%) | 20.9% | 46.6% | 70.8% | 91.5% | 98.5% | 11,144 rounds |
| $12,500 (kalahati) | 8.2% | 29.4% | 58.9% | 87.5% | 97.6% | 16,253 rounds |
| $6,250 (quarter) | 0.0% | 1.4% | 16.3% | 63.1% | 90.5% | 36,365 rounds |

Kapag sapat ang round, halos laging nakakabalik, pero **mahirap kapag bumaba sa ikaapat** — hindi dahil lumalala ang tsansa,
kundi dahil nagsisimulang pilitin ng $25 na minimum ang over-bet:

| Simula | Bahagi ng rounds na napipilitang mag-over-bet dahil sa minimum |
|------|-------------------------:|
| $12,500 | 0.2% |
| $6,250 | **31.9%** |
| $2,813 | **92.0%** |

Gusto ng half Kelly sa TC +2 ang 0.34% ng bankroll. Sa ibaba ng mga **$7,400**, over-bet na mismo ang $25 na minimum at wala na
ang sariling proteksyon ng proporsyonal na pagtaya. Kinakalkula ng `getRecommendedBankroll()` ang threshold na ito.

### Sweep ng entry count

Half Kelly, fixed na round na na-deal:

| Entry count | Play rate | Nahati | Pinakamasama | Median |
|----------|------:|--------:|-----:|-------:|
| Walang back-counting (bawat round) | 100% | 7.5% | $0 | $39,763 |
| TC ≥ +1 | 36.3% | 3.7% | $4,413 | $43,675 |
| **TC ≥ +2** | **20.1%** | **3.3%** | **$5,788** | **$44,025** |
| TC ≥ +3 | 11.3% | 2.9% | $5,863 | $43,450 |
| TC ≥ +4 | 6.3% | 1.6% | $8,275 | $42,275 |
| TC ≥ +6 | 2.0% | 0.6% | $8,438 | $34,500 |

**Patag ang optimum**: mula break-even hanggang +2 walang pagbabago sa paglago, at sa itaas pa lang nito bumababa.
Pinili ang +2 dahil, sa loob ng patag na rehiyong iyon, mas maganda ang downside nito at kalahati lang ang oras ng exposure.

### Labing-isang sistema × dalawang frame × apat na money-management mode

#### Aral muna: karamihan sa nakaraang ranking ay ingay

Sa nakaraang grid (700,000 round bawat sistema), una ang CAC2 sa frame A half Kelly ($80,717); nang sukatin muli sa 2,000,000 round,
bumagsak ito sa likurang bahagi ($50,917). Hindi nagbago ang code — ni isang linya ng mga halaga ng CAC2, Catch 22 o resolver —
**parehong nasa loob ng measurement error ang dalawang bilang**.

Direkta ang pagsusuri: parehong code, sinukat muli ang CAC2 nang 9 na beses nang independent sa 700,000 round, bawat isa dinaan sa grid:

| Independent na sukat | Mean edge sa bet rounds | Frame A half-Kelly median | Frame B half-Kelly median |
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

Iisang sistema, median mula $32k hanggang $101k — tatlong beses. Tatlong patong ang dahilan:

1. **Masyadong kaunti ang betting rounds.** TC ≥ 4 ang entry ng CAC2; sa 700,000 round, mga 107,000 lang ang talagang tinayaan.
   Sa SD na 1.15 bawat round, ang standard error ng mean edge ay 1.15 / √107,000 ≈ **0.35%**, 95% interval na ±0.7% —
   sa edge na mga 1.6%, hindi masasabi kung 1% o 2%.
2. **Pinapakuwadrado ng Kelly ang error.** Taya ∝ edge, growth rate ∝ edge². Kapag na-overstate ang edge ng 40%, dumodoble ang median.
   Nagkataong mataas ang lumang sample ng CAC2 (4.28% sa TC 7, 4.76% sa TC 10; 1.83% at 2.46% sa 2M-round na bersyon).
3. **Hindi ito nakikita ng "seed SD".** Nire-resample ng tatlong random seed ang **iisang** sukat, kaya pinaghahatian ng tatlo ang error nito;
   mukhang matatag ang ±993 samantalang ±$20k o higit pa ang totoong kawalang-katiyakan. Mali ang lumang patakarang
   "makabuluhan ang agwat na mas malaki sa seed SD".

Hindi lang CAC2 — pare-pareho ang 11 sistema — kaya karamihan sa "sino ang pang-ilan" sa lumang grid ay hindi mapagkakatiwalaan;
tanging mga konklusyong ilang beses ang agwat (full Kelly vs flat minimum, may back-counting vs wala) ang naninindigan.

**Ang binago ng bersyong ito**:

- Sinukat ang bawat sistema hanggang **5,000,000 betting rounds** (mga 25-40 milyong round na na-deal depende sa play rate,
  mga 350 milyon lahat), na nagdadala ng standard error sa mga **0.05%**, isang-kapito ng dati.
- Nadagdagan ang grid ng kolum na **"measurement band (±1σ)"**: inilipat pababa at pataas ng isang standard error ang advantage line,
  pinatakbo muli ang buong bankroll simulation, at ang saklaw ng median na lumabas. Iyan ang "gaano kawalang-katiyakan ang bilang";
  ingay lang ng resampling ang seed SD.
- Isinusulat lang bilang konklusyon ang ranking kapag **hindi nagsasapawan** ang band ng dalawang sistema.

#### Setup

Nakadepende sa frame ng paghahambing ang konklusyon, kaya pareho ang kinalkula:

- **Frame A — fixed na round na na-deal (50,000)**: isang mesa lang, **oras** ang gastos. Walang kinikita ang mapiling sistema habang naghihintay, kaya mas kaunti ang taya nito.
- **Frame B — fixed na taya (10,000)**: kayang mag-back-count sa ilang mesa nang sabay, kaya **pagkakataong tumaya** ang gastos.
  Libre ang paghihintay dito; mas maraming round lang ang kailangan ng mapiling sistema.

Ang taya ay ang kasalukuyang **1-12 spread** ng app ([Pagtaya ng AI at Money Management](#pagtaya-ng-ai-at-money-management)):
unit na nakaangkla sa Kelly bet sa entry count, bawat antas may cap na Kelly, box muna, hanggang 3. Nagkakaiba lang ang apat na mode
sa kung aling Kelly fraction ang cap ng spread, kasama ang "flat minimum" — parehong layout ng box na laging $25 bawat box — para makita ang halaga ng ramp mismo.

**Pagsukat: sa pamamagitan ng headless twin ng frontend, hindi na isang flat na box.**
Sinusundan ng `src/__tests__/helpers/frontendTwin.ts` ang mga desisyon ng `useAIPlayer` nang hakbang-hakbang (pag-upo at pag-alis,
pag-iwan ng patay na shoe, ilang box ang binubuksan ng spread); pinatutunayan ng `FrontendParity` test na pareho ang baraha nito sa browser
mula sa iisang seed. Sa pagsukat, flat na $25 bawat box, binubuksan ang mga box gaya ng gagawin ng spread sa $25,000 na bankroll,
at itinatala ng bawat round ang true count sa taya (isang decimal), ang mga binuksang box at ang resulta ng buong round sa unit ng taya ng isang box.
Bawat sistema: **60,000,000 round na na-deal, ≥ 4.95 milyon ang talagang tinayaan**:

| Sistema | Entry count | Play rate | Sukat: rounds na na-deal | Sukat: rounds na tinayaan | Avg box | Mean edge kada box ± s.e. | Linya ng bentahe (para sa Kelly) |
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

- **Malayong mas mababa ang play rate kaysa sa isang box** (Hi-Lo 20.1% → 11.0%): dalawang dagdag na kamay bawat round ang tatlong box,
  isang-katlong mas kaunting round bawat shoe, at mas maagang nababalasa ang matataas na count. Iyan ang totoong gastos ng tatlong box, na hindi nakikita sa lumang path.
- Ang "mean edge bawat box" ay magkano ang panalo ng bawat box bawat round sa itaas ng sariling entry count ng sistema.
  Sinasalamin nito ang kakayahan ng sistemang makilala ang magandang shoe **at kung gaano kapili ang threshold nito**; nariyan ang dalawang frame para paghiwalayin ang dalawa.
- Ang advantage line (para sa Kelly) ay ang isang-box na 5M-round fit (`CountingSystem.edgeModel`), pareho sa app.

**Bankroll simulation**: bawat cell ay **3 independent na seed × 6,000 session** (18,000 session), simulang bankroll $25,000.
Sinusundan ng bawat session ang sukat na count path; sa mga round na talagang tinayaan ng twin, tinatantiya ng `getSpreadBet()`
(direktang na-import mula sa app) ang bawat box mula sa kasalukuyang bankroll at kinukuha ang resulta mula sa histogram ng count at bilang ng box na iyon.

**May nasisira ba ang resampling?** Sinuri laban sa 300 **full-engine** na session ng twin (50,000 round, half Kelly):

| Sistema | | Taya | Avg stake | −1σ (16%) | Median | +1σ (84%) |
|------|---|------:|------:|------:|------:|------:|
| Hi-Lo | totoong twin | 5,473 | $120 | $28,213 | $36,288 | $48,138 |
| | resampled grid | 5,477 | $120 | $27,942 | $36,850 | $49,638 |
| RAPC | totoong twin | 4,119 | $204 | $30,388 | $40,813 | $61,275 |
| | resampled grid | 4,127 | $210 | $29,867 | $43,833 | $64,913 |
| FELT | totoong twin | 5,260 | $188 | $30,588 | $43,538 | $66,425 |
| | resampled grid | 5,284 | $188 | $29,529 | $43,563 | $64,388 |
| CAC2 | totoong twin | 4,738 | $141 | $25,713 | $35,900 | $51,788 |
| | resampled grid | 4,729 | $143 | $26,746 | $36,813 | $52,158 |

Halos magkapareho ang bilang ng taya at average na stake; 1-7% ang pagkakaiba ng median (mga ±4% mismo ang error ng median ng 300 session).
Mataas ng 3-9% ang unang pagsusuri dahil ni-round ng path ang true count sa buong bilang, at hagdan sa integer threshold ang bilang ng unit ng spread —
ang TC 2.5-2.9 na ni-round sa 3 ay tumalon mula 4 na unit sa 8. Naayos nang itago ang isang decimal; kaya mas mahalaga ang full-engine na pagsusuri kaysa pagtitiwala sa resampling.

> **Paano basahin ang tatlong sukat ng error**
>
> - **Seed SD**: standard deviation ng median ng tatlong seed. Ingay lang ng resampling — **hindi kasama ang measurement error**.
> - **Measurement band (±1σ)**: inilipat pababa / pataas ng isang standard error (mga 0.04%) ang advantage line at pinatakbo muli ang buong simulation;
>   ang saklaw ng median. Ito ang "gaano kawalang-katiyakan ang median mismo". Kinalkula lang sa mga talahanayan ng half Kelly (default).
> - **Ang mararanasan ng manlalaro**: −1σ (16%) ~ +1σ (84%) ang sumasaklaw sa 68% ng session, −2σ (5%) ~ +2σ (95%) sa 90%,
>   at ang "pinakamasama" ang pinakamababa sa 18,000. Hal. FELT, frame A half Kelly: 68% ng session ay nagtatapos sa $29.5k hanggang $64.4k,
>   90% sa $23.0k hanggang $83.2k. Normal na hitsura ng compounding ang pagkiling pakanan, kaya median ang pinaghahambing.
>
> Patakaran: **kapag hindi nagsasapawan ang measurement band ng dalawang sistema saka lang masasabing mas mahusay ang isa.**

#### Frame A (50,000 round na na-deal)

**1-12 spread | full-Kelly cap**

| Sistema | Rounds na na-deal | Taya | Avg stake | Avg box | Ruin | Nahati | Pinakamasama | −2σ (5%) | −1σ (16%) | Median | Seed SD | +1σ (84%) | +2σ (95%) | Max DD |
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

**1-12 spread | half-Kelly cap (default ng app)**

| Sistema | Rounds na na-deal | Taya | Avg stake | Avg box | Ruin | Nahati | Pinakamasama | −2σ (5%) | −1σ (16%) | Median | Seed SD | Measurement band (±1σ) | +1σ (84%) | +2σ (95%) | Max DD |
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

| Sistema | Rounds na na-deal | Taya | Avg stake | Avg box | Ruin | Nahati | Pinakamasama | −2σ (5%) | −1σ (16%) | Median | Seed SD | +1σ (84%) | +2σ (95%) | Max DD |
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

**Flat minimum (parehong layout ng box)**

| Sistema | Rounds na na-deal | Taya | Avg stake | Avg box | Ruin | Nahati | Pinakamasama | −2σ (5%) | −1σ (16%) | Median | Seed SD | +1σ (84%) | +2σ (95%) | Max DD |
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

#### Frame B (10,000 taya)

**1-12 spread | full-Kelly cap**

| Sistema | Rounds na na-deal | Taya | Avg stake | Avg box | Ruin | Nahati | Pinakamasama | −2σ (5%) | −1σ (16%) | Median | Seed SD | +1σ (84%) | +2σ (95%) | Max DD |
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

**1-12 spread | half-Kelly cap (default ng app)**

| Sistema | Rounds na na-deal | Taya | Avg stake | Avg box | Ruin | Nahati | Pinakamasama | −2σ (5%) | −1σ (16%) | Median | Seed SD | Measurement band (±1σ) | +1σ (84%) | +2σ (95%) | Max DD |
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

| Sistema | Rounds na na-deal | Taya | Avg stake | Avg box | Ruin | Nahati | Pinakamasama | −2σ (5%) | −1σ (16%) | Median | Seed SD | +1σ (84%) | +2σ (95%) | Max DD |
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

**Flat minimum (parehong layout ng box)**

| Sistema | Rounds na na-deal | Taya | Avg stake | Avg box | Ruin | Nahati | Pinakamasama | −2σ (5%) | −1σ (16%) | Median | Seed SD | +1σ (84%) | +2σ (95%) | Max DD |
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

#### Pagbasa sa grid

**1. Halos kalahati lang ng purong Kelly ang agresibo ng spread, at mas malaki pa ang bawas sa panganib.**
Sa half-Kelly cap, 55-65% ng purong half Kelly sa isang box ang median ng frame A (FELT $70,154 → $43,563, Hi-Lo $67,742 → $36,850),
pero bumaba ang max drawdown mula 45-52% sa 17-26% at ang "nahati" mula 7-11% sa ≤ 0.3%. Halos pareho ang ibabang gilid ng 68% band
($25k-$30k vs $26k-$32k) habang lumiit ang itaas mula $105k-$156k sa $41k-$65k — pangunahing upside ang tinatabas ng spread; galing sa mas
mababaw na drawdown ang proteksyon sa ibaba, hindi sa mas magandang pinakamasamang session. Simple ang dahilan: 3× lang ng entry Kelly bet
ang tuktok ng spread, samantalang 6× o higit pa ang taya ng purong Kelly sa TC +6.

**2. "Spread na may full-Kelly cap" ≈ "purong half Kelly".**
Frame A, full-Kelly cap: RAPC $66,625, FELT $66,004, drawdown 47%, nahati 8% — halos kung saan nakaupo ang lumang purong half Kelly
sa isang box ($52k-$70k, drawdown 44-49%, nahati 7-10%). Nasa ilalim ng Kelly ang spread sa karamihan ng oras, kaya kailangan ng full-Kelly cap
para tumaya nang kasindami ng purong half Kelly. Para sa lumang paglago, itakda ang panel sa "full".

**3. Ranking: tabla ang RAPC at FELT; huli ang KO / REKO — at huli dahil sa spread.**
- Frame A half Kelly: nagsasapawan ang RAPC $43,833 at FELT $43,563, tablang una; Uston APC at Hi-Opt II ang ikalawang grupo;
  Hi-Opt I / Hi-Lo / CAC2 / Zen / Omega II ay siksik sa $36k-$37k; REKO $34,121 at KO $33,500 ang huli.
- Frame B half Kelly: **malinaw na una ang RAPC $98,417** (band $95k-$109k, walang nakakaabot), Uston APC $79k, Hi-Opt II $72k, FELT $71k ang ikalawang grupo, huli pa rin ang KO / REKO.
- Bakit huli ang KO at REKO: nakaangkla ang unit ng spread sa **Kelly bet sa entry count**, at running count −2 ang entry nila kung saan
  0.4% lang ang edge; nakapako sa $25 na sahig ang Kelly bet at $6.25 ang unit — $75 lang ang labindalawang unit nito. Tingnan ang kolum na
  "avg stake": KO $84, REKO $103, ang iba $120-$210. Sa parehong dahilan magkapareho ang quarter-Kelly row ng KO / REKO at ang "flat minimum".
  Hindi ito kahinaan ng bilang kundi ng angkla para sa mga sistemang mababa ang entry; dapat maayos ito kapag itinaas ang entry nila sa RC 0, pero hindi pa nasusubukan.

**4. Magkano ang halaga ng spread mismo?** Parehong layout, $25 bawat box (flat minimum): median $30k-$31.5k; itinataas iyon ng half-Kelly-capped
na spread sa $33.5k-$43.8k (+8% hanggang +43%), ng full-Kelly cap sa $42k-$67k. Halos lahat ng paglago ay galing sa "tumaya nang mas malaki kapag mataas ang count", hindi sa sistema.

**5. Sumusunod sa cap ang ruin at drawdown.** Full-Kelly cap: drawdown 30-56%, nahati 1-11%, at sa frame B lumilitaw ang unang 0.01-0.02% na ruin;
half-Kelly cap: drawdown 17-33%, nahati ≤ 0.6%, ruin 0; quarter-Kelly cap: drawdown 13-18%, nahati ≤ 0.1%.

**6. Limitasyon pa rin ang Ace side count.** Pawang 0 ang Ace sa Hi-Opt I, Hi-Opt II, Uston APC at Omega II at walang side count ang proyektong ito.
Gayunman, hindi na huli ang Hi-Opt I sa bersyong ito (frame A $37,075, tabla sa Hi-Lo), dahil ang spread ay gumagamit lang ng discrimination ng
count malapit sa entry point, kung saan mas maliit ang epekto ng bigat ng Ace.

**7. Paano pumili.**
- Konserbatibo na ang default (half-Kelly-capped na spread): walang ruin sa 18,000 session, nahati ≤ 0.6%;
- Isang mesa lang: **FELT o RAPC**, tabla; hindi kailangan ng FELT ang Ace side count, nailathala ang talahanayan nito at mas magaan sa isip;
- Back-counting sa ilang mesa: **RAPC**, mga 24% ang lamang sa pangalawa sa frame B, pero level 4 ang pinakamabigat sa isip;
- Ang lumang paglago: itakda ang panel sa "full" — ang full-Kelly cap ng spread ≈ purong half Kelly;
- **Iwasan muna ang KO / REKO**: sa kasalukuyang angkla halos hindi nila naitataya ang spread.

### Halos lahat ng halaga ng counting ay nasa pagtaya

Frame B, ang **parehong 10,000 taya**, pagtaya lang ang pinalitan:

| Pagtaya | Pinakamahusay | Pinakamasama | Agwat ng median |
|----------|--------:|--------:|----------:|
| 1-12 spread, half-Kelly cap | RAPC $98,417 | KO $39,096 | **152%** |
| Flat minimum (parehong layout) | RAPC $38,863 | REKO $34,033 | **14%** |

Sa flat na taya, kaunting EV lang ang naidaragdag ng counting sa pamamagitan ng **playing deviations** at pagpili ng tatayaang round,
at siksik sa $34k-$39k ang 11 median; kapag sumunod sa count ang taya, ang pagkakaiba ng mga sistema sa pagtukoy kung "sulit bang tayaan nang malaki
ang round na ito" ang napapalaki. Mas mahalaga ang tamang money management kaysa lumipat mula Hi-Lo sa mas kumplikadong count.

### Sitwasyon 2: walang ibang tao sa mesa, naglalaro sa bawat round

Ipinapalagay ng grid sa itaas na may dalawang computer player sa mesa, kaya puwede kang tumayo sa likod at magbilang at umupo lang sa magandang shoe.
Kinukuha ng seksyong ito ang isa pang karaniwang sitwasyon: **ikaw lang at ang dealer**. Walang nagpapalabas ng baraha para sa iyo, kaya walang panonood —
bawat round ay tinatayaan, ang minimum sa ibaba ng entry count (humihingi ang spread ng 1-2 unit, 1-2 box), at kapag lumampas na ang count sa entry threshold
saka lang bubukas ang tatlong box at "seryosong maglalaro" ang spread. Gumagana pa rin ang pag-iwan ng patay na shoe (kayang magpalit ng mesa nang mag-isa).

Sinukat sa parehong paraan (headless twin, flat $25, 60 milyong round bawat sistema) na 0 ang computer players:

| Sistema | Seryosong-laro count | Play rate | Sukat: rounds na na-deal | Sukat: rounds na tinayaan | Avg box | Mean edge kada box (flat) ± s.e. | Linya ng bentahe (para sa Kelly) |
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

- **Tinatayaan ang bawat round**, kaya ang "mean edge bawat box" ay flat-bet na edge sa lahat ng round kasama ang nasa ibaba ng entry count,
  at **negatibo ito sa bawat sistema**: kapag nag-iisa at naglalaro sa bawat round, hinihila lang ng index plays ang −0.3% ng bahay pabalik sa mga zero pero hindi lumalampas.
  Lahat ng positibo ay kailangang manggaling sa spread sa itaas ng entry count.
- Ang mga nasa tuktok dito ay ang may **mataas na playing efficiency** (Uston APC 0.69, Hi-Opt II 0.67), ibang pagkakasunod kaysa sa back-counting —
  kapag flat ang taya, playing deviations lang ang nakakatulong, gaya ng sinasabi ng teorya.
- Kapag nag-iisa, ikaw at ang dealer lang ang binibigyan ng baraha bawat round, kaya mas maraming round ang shoe at mas lumalalim bago ang cut card —
  mas madalas talaga ang matinding count (12.9% ng round ng Hi-Lo ang lampas sa entry count, 11.0% kapag may dalawang computer player);
  ang kapalit ay ang ibang 87% ay tinatayaan sa negatibong edge.

**Pagpapatunay** (300 full-engine na session ng twin, 50,000 round, half Kelly, 0 computer player):

| Sistema | | Avg stake | −1σ (16%) | Median | +1σ (84%) |
|------|---|------:|------:|------:|------:|
| Hi-Lo | totoong twin | $36 | $17,088 | $28,350 | $41,750 |
| | resampled grid | $36 | $17,346 | $27,979 | $42,042 |
| RAPC | totoong twin | $43 | $19,088 | $35,163 | $58,075 |
| | resampled grid | $45 | $19,583 | $36,688 | $61,288 |

#### Fixed na 50,000 round (= 50,000 taya)

**1-12 spread | full-Kelly cap**

| Sistema | Rounds na na-deal | Taya | Avg stake | Avg box | Ruin | Nahati | Pinakamasama | −2σ (5%) | −1σ (16%) | Median | Seed SD | +1σ (84%) | +2σ (95%) | Max DD |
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

**1-12 spread | half-Kelly cap (default ng app)**

| Sistema | Rounds na na-deal | Taya | Avg stake | Avg box | Ruin | Nahati | Pinakamasama | −2σ (5%) | −1σ (16%) | Median | Seed SD | Measurement band (±1σ) | +1σ (84%) | +2σ (95%) | Max DD |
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

| Sistema | Rounds na na-deal | Taya | Avg stake | Avg box | Ruin | Nahati | Pinakamasama | −2σ (5%) | −1σ (16%) | Median | Seed SD | +1σ (84%) | +2σ (95%) | Max DD |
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

**Flat minimum (parehong layout ng box)**

| Sistema | Rounds na na-deal | Taya | Avg stake | Avg box | Ruin | Nahati | Pinakamasama | −2σ (5%) | −1σ (16%) | Median | Seed SD | +1σ (84%) | +2σ (95%) | Max DD |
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

Ang "fixed na 10,000 taya" ay 10,000 round lang sa sitwasyong ito, masyadong maikli para sulit na italahanayan; nasa `full8.txt` ang mga bilang,
at bawat half-Kelly median ay nasa $24.4k-$26.4k.

#### Sitwasyon 1 vs sitwasyon 2 (50,000 round, half-Kelly cap)

| Sistema | Sitwasyon 1: back-counting (median) | Sitwasyon 2: bawat round (median) | Diff | S1 nahati | S2 nahati | S2 ruin |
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

#### Pagbasa sa seksyong ito

**1. Ang paglalaro sa bawat round ay nagbabawas ng 16-32% sa paglago at nagtataas ng panganib nang isang order of magnitude.**
Parehong 50,000 round, parehong spread: RAPC $43,833 → $36,688, FELT $43,563 → $31,733, Hi-Lo $36,850 → $27,979.
Ang "nahati" ay mula ≤ 0.3% naging 10-17%, ang max drawdown mula 17-26% naging 37-40%, at **nagsimulang magpakita ng ruin ang half Kelly (0.2-0.5%)** —
wala nito ang sitwasyon 1 sa 18,000 session. Hindi mas kaunting magandang shoe ang dahilan (mas marami pa nga) kundi ang 87% ng round sa ibaba ng entry
count na nagbabayad ng mga −0.3% na upa bawat isa: 43,500 round × mga $32 × −0.3% ≈ −$4,000, na bahagi lang ang nababawi ng flat na round sa itaas
ng entry count (−$1k hanggang −$2.4k ang net ng flat minimum); kailangan munang punan ng paglago ng spread ang butas na iyon.

**2. Nalulugi ang flat minimum.** Parehong layout, $25 bawat box: lahat ng 11 median ay $22.6k-$24.6k, mas mababa sa simulang bankroll —
talo ang flat-betting counter sa mesang ito; ang spread lang ang pinagmumulan ng positibong kita.

**3. Kahit ang spread ay hindi makapagligtas sa KO.** Half-Kelly median $22,942, REKO $25,821, halos hindi lumalampas sa "flat minimum":
mas malupit dito ang problema ng angkla (punto 3 ng naunang seksyon) dahil nag-uubos din ng pera ang mga round sa ibaba ng entry count.

**4. Lumilipat ang ranking patungo sa playing efficiency.** Tabla ang RAPC / FELT sa sitwasyon 1; dito nag-iisang nangunguna ang RAPC,
umakyat sa ika-2 at ika-3 ang Uston APC at Hi-Opt II, bumaba sa ika-4 ang FELT — kapag kailangang laruin ang bawat round, may bigat na sa wakas ang kalidad ng playing deviations (PE).

**5. Ano ang gagawin.** Mag-back-count kapag kaya: kahit isang ibang tao lang sa mesa na magpapalabas ng baraha, mas mahusay sa lahat ng bilang ng sitwasyon 1 kaysa dito.
Kapag talagang nag-iisa, huwag itaas ang cap: 0.7-1.8% ang ruin ng full-Kelly cap dito at 17-25% ang nahati.

### Mga Kilalang Limitasyon

- **Nakatali sa default na patakaran ang mga constant** (anim na deck, S17, DAS, late surrender, 3:2). Sa 6:5 o isang deck, inililipat ng `ruleEdgeShift`
  ang buong linya ayon sa pagkakaiba ng house edge, pero first-order approximation lang iyon; walang sinukat muli bawat set ng patakaran.
- **Limitado ang kumpiyansa sa ranking.** Dinadala ng 5,000,000 betting rounds bawat sistema ang standard error ng mean edge sa 0.05%, pero mga ±4% pa rin
  ang band ng half-Kelly median at karaniwang nagsasapawan ang magkatabing puwesto; tanging mga konklusyong malayo sa band ("mas mahalaga ang taya kaysa sistema",
  "sumusunod sa Kelly fraction ang ruin", "nangunguna ang RAPC sa frame B") ang naninindigan.
- **Dalawang uri ng index table.** Ginagamit ng FELT ang nailathalang FELT-F, ng REKO ang nailathalang +2, ng Hi-Lo / KO / Omega II / Zen / CAC2 ang kani-kanilang
  pampublikong index; ang Hi-Opt I / Hi-Opt II / Uston APC / RAPC ay **sinukat ng proyektong ito** (tingnan ang [Paano kinalkula ang mga index table](#paano-kinalkula-ang-mga-index-table)).
  Tumpak na naibabalik ng sukat na talahanayan ang 15 sa 21 nailathalang play ng Hi-Lo at ang iba sa loob ng 1, pero kinalkula ito **para sa default na patakaran ng proyekto** — kapag binago ang patakaran, kailangan itong kalkulahin muli.
- **Hindi optimal ang Illustrious 18 sa mesang may surrender** (nasa naunang kabanata ang sukat na agwat). Ipinatutupad pa rin ito ayon sa nailathala dahil sinadya ang hard lock.
- **Laban sa mga sistemang mababa ang entry count ang angkla ng spread.** Unit = Kelly bet sa entry count ÷ mga unit ng spread doon; pumapasok ang KO / REKO sa running count −2
  kung saan 0.4% ang edge, nakapako sa $25 na sahig ang Kelly bet at $6.25 ang unit, kaya hindi umaandar ang spread (konklusyon 3 ng grid). Hindi pa nasusubukan ang pag-angkla sa mas mataas o pagtataas ng entry nila.
- **Resampling ang bankroll grid, hindi full-engine na pagtakbo bawat session.** Sinuri ito laban sa 300 full-engine na session ng twin at 1-7% ang pagkakaiba ng median,
  sa loob ng error ng 300 session; pero half Kelly, frame A at apat na sistema lang ang napatunayan nito.
- **Nasukat pero hindi ipinatupad ang Ace side count ng Omega II.** Sensitibo ang bigat ng Ace: sinubukan ang 1, 2 at 3, at **bigat 1 lang ang tiyak na tumatalo sa walang side count** (+8.6% sa frame B);
  mas masama ang bigat 2 (−4.5% sa frame A). Magkaibang bigat ang nakalista sa dalawang talahanayan, kaya nakakalito ang direktang paghahambing. Kailangang subaybayan ang bilang ng Ace sa state para ipatupad; hindi pa napagpapasyahan ang trade-off.
- **Libre ang paghihintay sa simulation.** Sa totoong mesa, may gastos na oras ang back-counting, kaya ideal na upper bound ang mga bilang ng frame B.

## 🌍 Suporta sa Maraming Wika (i18n)

### Mga Suportadong Wika
- **English** (Ingles)
- **繁體中文** (Tradisyonal na Tsino)
- **한국어** (Koreano)
- **Filipino**

### Implementasyon
- **i18next**: kumpletong internationalization framework
- **Language detection** mula sa browser
- **Persistence** ng pinili sa localStorage
- **Mga namespace**:
  - `common`: karaniwang teksto ng UI
  - `game`: mga termino ng laro
  - `actions`: mga action button
  - `strategy`: mga label ng strategy table
  - `stats`: mga label ng estadistika
  - `count`: mga pangalan ng sistema ng counting
  - `hand`: katayuan ng kamay
  - `betting`: UI ng pagtaya
  - `rules`: pag-configure ng patakaran
  - `ai`: AI control panel

### Default na Wika

Sa unang pagbukas, **sumusunod sa browser** ang wika; Ingles lang kapag hindi kilala ang wika ng browser.

| Ulat ng browser | Ipinapakita |
|------------|------|
| `zh-TW`、`zh-Hant-TW`、`zh-HK`、`zh-MO`、`zh-CN` | 繁體中文 |
| `ko`、`ko-KR` | 한국어 |
| `fil`、`fil-PH`、`tl`、`tl-PH` | Filipino |
| `en`、`en-US`、`en-GB` … | English |
| Iba pa (`de`、`ja`、`fr`、`ar` …） | English |

Ang **pangunahing subtag** ang tinutugma, hindi ang buong tag (`normalizeLanguage()`). Isa-isang tinatanggal lang ng sariling fallback chain
ng i18next ang mga subtag — `zh-Hant-TW` → `zh-Hant` → `zh` — wala sa mga ito ang katumbas ng `zh-TW`, kaya mahuhulog sa Ingles ang browser ng
Hong Kong o Macau. Naaayos iyon ng pagtutugma ng pangunahing subtag.

Isa lang ang Chinese locale (Tradisyonal), kaya lahat ng `zh-*` ay napupunta rito, kasama ang Simplified na `zh-CN`.

Kapag pumili nang manu-mano ang gumagamit, naitatago ang pinili sa `localStorage` (key na `blackjack-language`) at **nangingibabaw sa setting ng browser**.

### Pagpapalit ng Wika
Gamitin ang language switcher sa kanang itaas ng header:
- 🇬🇧 English
- 🇹🇼 繁體中文
- 🇰🇷 한국어
- 🇵🇭 Filipino

### Pagdaragdag ng Wika
1. Gumawa ng folder sa `src/i18n/locales/` (hal. `ja/` para sa Hapon)
2. Kopyahin ang umiiral na mga translation file (`en/` o `zh-TW/`)
3. Isalin ang JSON file ng bawat namespace
4. Irehistro ang wika sa `src/i18n/config.ts`
5. Idagdag sa language switcher

## Mga Tala sa Performance

- 50ms ang pinakamababang bilis ng AI para maiwasan ang problema sa performance
- Awtomatikong reshuffle sa naka-configure na penetration
- React.memo at useMemo para maiwasan ang hindi kailangang re-render
- Mahusay na rendering ng card sprite

## Suporta sa Browser

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

## Pag-troubleshoot

### Tumitigil ang AI
- Built-in na pagtuklas ng pagkabara (10-segundong timeout)
- Kapag na-trigger, lumalabas ang error message at "Retry" button
- Kung magpatuloy, i-click ang "Stop" at pagkatapos ay "Play"

### Hindi nag-a-update ang estadistika
- Siguraduhing wala sa betting phase (nag-a-update ang estadistika pagkatapos ma-resolve ang kamay)
- Tingnan ang browser console para sa mga error

### Hindi nagha-highlight ang strategy table
- Tiyaking turno ng manlalaro
- Tingnan kung may valid na baraha ang kasalukuyang kamay

### Hindi matanggihan ang insurance
- Siguraduhing na-click ang decline button (✕)
- Pagkatapos tumanggi, nagiging -1 (tinanggihan) ang `insuranceBet`

## Development at Deployment

### GitHub Actions CI/CD
Nagde-deploy ang proyekto sa GitHub Pages sa pamamagitan ng GitHub Actions:
- Pinapatakbo ang test suite
- Binubuo ang production bundle
- Dine-deploy sa GitHub Pages

### Lokal na Development
```bash
# Dev mode (hot reload)
npm run dev

# Type check
npm run type-check

# Lint
npm run lint

# Mga test
npm test

# Production build
npm run build
```

## Pag-aambag

Personal na proyekto ito, pero malugod na tinatanggap ang mga mungkahi at feedback.

## Lisensya

MIT License - tingnan ang LICENSE file.

## Pasasalamat

- Basic strategy tables batay sa pagsusuri ni Edward Thorp
- Mga sistema ng counting mula sa *Beat the Dealer* at literatura ng blackjack
- Illustrious 18 ni Don Schlesinger
- KO mula sa *Knock-Out Blackjack*
- Omega II ni Bryce Carlson
- Zen Count ni Arnold Snyder
- UI na hango sa modernong casino interface
- Mga larawan ng baraha mula sa pampublikong pinagkukunan

## Kasaysayan ng Bersyon

### v3.0.0 (kasalukuyan)

**Mga pag-aayos sa katumpakan ng patakaran** (mga +0.33% na expectation lahat, sinukat)
- ✅ Hindi na inilalapat ang index plays sa soft hands (hindi sinu-surrender ang A,5 vs 10)
- ✅ May tahasang `direction` ang deviation thresholds sa halip na hulaan mula sa sign
  (naayos ang baligtad na `12 vs 4` at KO `16 vs 10`)
- ✅ Dealer peek: hindi na nawawala ang double at split sa na-deal na blackjack
- ✅ Talagang nagbabayad ang insurance (dati ay sinisingil pero hindi kailanman binabayaran)
- ✅ Eksaktong payout sa halip na floor
- ✅ Tinatapos lang ng surrender ang kasalukuyang kamay, hindi ang ibang split hand
- ✅ Isang baraha lang ang split Aces; talagang umaandar ang `canResplitAces` / `doubleOn`
- ✅ Naitama ang `9` ng Omega II sa −1 (unbalanced ang count pero naka-flag na balanced)
- ✅ Nadagdagan ng Initial Running Count ang KO (dati sa 0 nagsisimula ang bawat shoe, 20 ang layo ng buong sukat)

**Mga tampok ng mesa**
- ✅ Palitan ang mesa, 0-5 computer player, panonood / back-counting, posisyon ng upuan, 1-3 box
- ✅ Patakarang "pinapayagan ang pagpasok sa gitna ng shoe"
- ✅ Button na sa action bar ang insurance (dating dialog), naka-disable kapag hindi available
- ✅ Naayos ang insurance deadlock ng AI (naghihintay ng insurance ang mga upuang nasa unahan, naghihintay ng mga upuan ang AI)

**Mga sistema ng counting (5 → 11)**
- ✅ Idinagdag ang Hi-Opt I, Hi-Opt II, Uston APC, FELT, REKO, RAPC
- ✅ Sinusuportahan ng `CountingSystem` ang nailathalang initial running count table (ginagamit ng REKO)
- ✅ Ginagamit ng FELT ang nailathalang FELT-F table, +42% na sukat na edge
- ✅ Sinusuportahan ng `StrategyDeviation.direction` ang strict inequalities (`gt`/`lt`) para sa nailathalang "huwag gawin pababa ng index"
- ✅ Data-driven ang system selector; kusang lumilitaw ang bagong sistema

**AI at money management**
- ✅ 1-12 spread na ang unit ay nakaangkla sa Kelly bet sa entry count, bawat antas may cap na Kelly, box muna
- ✅ Back-counting, pagpapalit ng mesa sa patay na shoe; walang panonood sa mesang bawal ang pagpasok sa gitna ng shoe
- ✅ Bawat sistema ng counting ay may sariling sukat na advantage line (5,000,000 betting rounds)
- ✅ Hindi kailanman umaaksyon nang dalawang beses sa iisang state snapshot ang polling loop (`isStaleTick`)
- ✅ Estadistikang `roundsDealt`: binibilang bilang na-deal ang pinanood na round

**Mga index table at backtest**
- ✅ Sinukat ng proyektong ito ang index table ng Hi-Opt I / Hi-Opt II / Uston APC / RAPC
  (2,000,000 trial bawat cell; naibabalik ng Hi-Lo check ang 15 sa 21 nailathalang play)
- ✅ Sinukat muli ang lahat ng insurance index (naitama ang Zen / CAC2 mula +3 sa +5)
- ✅ Sinusukat na ang backtest grid sa pamamagitan ng headless twin ng frontend (60 milyong round bawat sistema),
  may measurement band at ±1σ / ±2σ na saklaw, at sitwasyong "walang ibang tao sa mesa"

**Mga test**
- ✅ 272 test (mula 104), kasama ang 5,000-round na end-to-end simulation (na-reconcile ang balanse,
  sinuri ang running count laban sa bawat nakalantad na baraha) at ang browser / twin parity test

### v2.0.0
- ✅ 5 sistema ng counting (Hi-Lo, KO, Omega II, Zen Count, CAC2)
- ✅ Hard-locked na pagpapares ng sistema/estratehiya
- ✅ Live na hint ng strategy deviation
- ✅ Index Plays panel
- ✅ Apat na wika (Ingles, Tradisyonal na Tsino, Koreano, Filipino)
- ✅ Manual na tab ng strategy table (walang auto-switch)
- ✅ Lapad ng kamay ng dealer na katugma ng manlalaro
- ✅ Pag-aayos sa pagtanggi ng insurance (-1 state)
- ✅ Mas mataas na strategy hint (170px)

### v1.0.0
- ✅ Kumpletong implementasyon ng blackjack
- ✅ AI auto-play
- ✅ 3 sistema ng counting (Hi-Lo, KO, Omega II)
- ✅ Interactive na strategy table
- ✅ Dalawang wika (Tradisyonal na Tsino, Ingles)
- ✅ Insurance
- ✅ Deployment sa GitHub Pages
- ✅ Buong test coverage (104 test)

## Mga Teknikal na Highlight

### State Management
- React Context + useReducer
- Immutable na state update
- Type-safe na action at state

### Implementasyon ng AI
- Decision engine batay sa basic strategy tables
- Pagtaya na batay sa count
- Strategy deviation resolver (StrategyResolver)
- Tatlong-antas na pagtuklas ng pagkabara at recovery
- Buong pagsubaybay ng estadistika

### Card Counting at Mga Deviation
- 11 sistema ng counting, bawat isa may sariling strategy set
- Iisang format ng `StrategyDeviation`
- Awtomatikong paghawak sa balanced / unbalanced (TC / RC)
- Ipinapatupad sa compile time ang pagpapares ng sistema/estratehiya

### Internationalization
- Buong integrasyon ng i18next
- Language detection at persistence
- Mga namespace (common, game, ai, rules, ...)
- Apat na wika, kumpletong saklaw

### Mga Test (272)
- Payout at pag-settle ng insurance
- Mga patakaran ng round (peek, saklaw ng surrender, split Aces, pagsulong ng kamay)
- Mga depinisyon ng sistema ng counting (balanse, IRC, sukat ng taya)
- Pagresolba ng deviation (direksyon ng threshold, soft/hard)
- Pagsusuri ng shoe (maaabot na true count, patay na shoe)
- Money management (Kelly formula, spot correlation, inirerekomendang bankroll)
- Mga tampok ng mesa (palitan ang mesa, computer players, panonood, upuan, maraming box, pagpasok sa gitna ng shoe)
- End-to-end simulation: 5,000 buong round, na-reconcile ang balanse bawat round, sinuri ang running count laban sa bawat nakalantad na baraha
- Frontend parity (FrontendParity): parehong baraha, taya at count ang nilalaro ng totoong `GameProvider` + `GameBoard` at ng headless twin mula sa iisang seed

---

**Developer**: Mason
**Proyekto**: [GitHub Repository](https://github.com/mason276752/blackjack)
**Live**: [Maglaro Ngayon](https://mason276752.github.io/blackjack/)
