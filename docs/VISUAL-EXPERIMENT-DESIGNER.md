# Visual Experiment Designer

The Visual Stimulus Laboratory includes a browser-local experiment designer for its four exploratory tasks.

## Configurable session settings

- Experiment: visual search, Flanker, mental rotation, or visual memory.
- Trial count: 8, 12, 16, 20, 24, 32, 40, or 60.
- Difficulty: easy, standard, or advanced.
- Stimulus plans are randomized for each run. The generated configuration is included in JSON and CSV exports.

## Task parameters

| Task | Easy | Standard | Advanced |
| --- | --- | --- | --- |
| Visual search | 8 letters per display | 12 letters | 16 letters |
| Flanker | Balanced direction and congruency | Balanced direction and congruency | Balanced direction and congruency |
| Mental rotation | 0° and 90° | 0°, 90°, and 180° | 0°, 90°, 180°, and 270° |
| Visual memory | 2 locations in a 3×3 grid | 3–4 locations | 4–5 locations |

Visual search uses a 3:1 target-present to target-absent ratio. Flanker direction and congruency, and mental-rotation mirrored versus non-mirrored conditions, are balanced.

## Validation and safety

The planner accepts only trial counts that are multiples of four from 8 through 60. Unknown experiments and unsupported difficulty values are rejected.

Configurations and trial data remain in the active browser session until exported by the user. They are not automatically uploaded or attached to a client record. The tasks are exploratory demonstrations, not standardized psychological instruments or diagnostic assessments. Browser timing, display characteristics, and input devices can affect measurements.
