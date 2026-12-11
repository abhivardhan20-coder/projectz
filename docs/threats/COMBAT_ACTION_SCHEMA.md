# Combat action schema

Player request: a transient single pending melee input, consumed only once. Player persistent fields: stamina and the existing cooldown. Infected strike: mode, elapsed seconds and per-strike committed flag, plus actor cooldown and health. Presentation receives resolved state, never an effect command. An explicit reusable staged player action beyond this existing immediate commit is not yet supported.
