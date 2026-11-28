- Current task: plan audit recheck, cycle 4, of the D2 change to the look test spec (draft PR #3).
- Last commit examined: `f9e12fb` (branch `claude/project-thread-eeasju`), against `main` at `85a136e`.
- Next step: the planning thread fixes R3; this auditor rechecks only that.
- Open decisions: none for the owner.

# Look test: plan audit, cycle 4 (recheck of D2)

**f9e12fb FAIL: 1 important**

Scope: only `git diff 85a136e...f9e12fb` (the spec's sections 6, 7 and AC17, one tracking line, one `history.md` line).

## What was checked, and held

- mattdesl/dictionary-of-colour-combinations at `c142bd0`, `colors.json`: combination 321 is exactly Light Brown Drab
  `#b59392`, Sulpher Yellow `#f5ecc2`, Deep Slate Olive `#253122` and Salvia Blue `#97acc8`. Its licence is MIT
  (`LICENSE.md`, Matt DesLauriers, 2020). All as the spec says.
- Deep Slate Olive on Sulpher Yellow: 11.46 to 1, measured (WCAG relative luminance). The spec's "11.5 to 1" and
  AC17's "at least 7 to 1" hold.
- D2, the tracking line and `history.md` agree with each other and with section 6. The exception is limited to this
  screen, and the rules files are not changed. The owner's own words were not read by this auditor; the planning
  thread reports them.

## Finding

### R3. The accents cannot be seen against the ground or each other

- UNIT: section 6, the colour table; AC17.
- TAG: Important.
- REQUIREMENT: `REVIEW.md` "Contrast ... measured from the pixels"; CLAUDE.md drunk-grandma test ("big obvious
  buttons", "nothing that needs explaining"); `build` quality bar (focus always visible).
- REASON: the slider's knob (Salvia Blue) sits on its track (Light Brown Drab) at 1.20 to 1, and a ticked box shown in
  Salvia Blue on the ground is 1.95 to 1. The knob and the ticked state, which are how a person sees where the light is
  and which switches are on, are close to invisible. AC17 measures text only, so no check would catch it.
- EVIDENCE: measured: Salvia Blue on Sulpher Yellow 1.95, Light Brown Drab on Sulpher Yellow 2.34, Salvia Blue on Light
  Brown Drab 1.20. Section 6: "Salvia Blue ... the slider's knob, a ticked box"; "Light Brown Drab ... the slider's
  track".
- EXPECTED: every control's edge, the knob against its track, a ticked box against an unticked one and the focus ring
  each measure at least 3 to 1 against what is next to them, using only the four colours.
- FIX: in section 6, give the knob, a tick and every control's border and focus ring in Deep Slate Olive (11.46 to 1),
  keeping the two accents as fills inside an olive outline only; add to AC17 "control edges, the knob, the ticked
  state and the focus ring measure at least 3 to 1 against their neighbours". Files: the spec only.
