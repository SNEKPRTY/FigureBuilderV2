# Sheet model test (look test 2, unit 1)

Four fal.ai models that take several reference pictures, one sheet each, from the man's two input
pictures and the same prompt (`scripts/sheet.prompt.md`), on 2026-11-28. Prices were read the same
day from fal's pricing address, `https://api.fal.ai/v1/models/pricing?endpoint_id=<id>`. The
pictures here are reduced to 1600 pixels wide; each `.json` beside one is its full record.

Checklist, one point each, judged by eye: (1) seven views, with left and right as two sides;
(2) the same hair shape in every view, matching the input; (3) the same garments and colours in
every view, matching the input; (4) arms in an A-pose; (5) flat light and a plain ground, nothing
overlapping.

| Model | Price per picture | 1 Seven views | 2 Hair | 3 Garments | 4 A-pose | 5 Flat, plain, clear | Score |
|---|---|---|---|---|---|---|---|
| `blackforestlabs/flux-3/edit-image` | $0.048 | half: both side views face right | yes | yes, down to zip pockets and turned-up hems | yes | yes | **4.5** |
| `fal-ai/nano-banana-2/edit` | $0.08 | half: both side views face left, one cut off at the knee | yes | yes | no, arms at the sides | no, the head views cover the back view's legs | 2.5 |
| `fal-ai/nano-banana-pro/edit` | $0.15 | half: both side views face left | yes | no, shirt sleeves rolled up | no, arms at the sides | no, the head views cover the side views' legs | 2 |
| `fal-ai/kling-image/o1` | $0.028 | no: no three-quarter view, two three-quarter heads instead of front and side | no, black instead of dark brown | no, navy trousers instead of charcoal | no, arms at the sides | yes | 1 |

**Winner: `blackforestlabs/flux-3/edit-image`.** It is the only one in an A-pose with every view
clear of the others, and it kept the outfit's details. Its faces are the least "anime" of the four;
the prompt asks for anime eyes and the owner judges that on the candidates. It takes no seed, so a
sheet's record holds `seed: null`, and the sheet's sha256 is what pins it.

No model drew a true left and a true right side view: each drew one profile twice. The authoring
step (unit 6) mirrors the one profile for the other side, which a symmetric body allows.

Cost of the test: 4 pictures, $0.306 (`../spend.json`).
