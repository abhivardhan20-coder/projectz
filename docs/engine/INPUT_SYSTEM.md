# Player input — P02-004

Baseline ce6eabf. [Player input](../../game/src/player/player-input.mjs) owns physical-to-canonical held actions until that physical key is released. Previous keyup remapped through the current preference and could leave the original action held if binding changed between edges. Count aliases independently so release of one physical key does not clear another. Only known held actions enter this map; browser auto-repeat does not duplicate ownership. [Host](../../game/src/host/game.mjs) retains guarded DOM one-shot actions and remappable movement; the simulation consumes axis intent, never raw event timing for displacement.

| Context | Behavior |
|---|---|
| Active gameplay | WASD or configured equivalent and forward/back arrow; left/right arrows turn. Shift sprint, C crouch; E/R and existing equipment/menu keys preserved. Pointer look only when locked to the current canvas. |
| Menu/loading/graphics recovery/saving | Gates reject gameplay input; native menu and recovery controls retain their roles. |
| Pause/inventory/map/settings | No held movement accrues. Escape follows existing panel semantics; gameplay one-shots remain guarded. |
| Editable target | Do not consume typing as gameplay. Blur, hidden, pointer-lock loss, panel/session teardown clear held input; keyup releases ownership by original physical code even after preference changes. |

Focused Node: 20 pass covering press/release, aliases, context, normalization, presentation, configuration and interaction. Existing approach/reach/occlusion rules stay unchanged. Browser evidence in [camera contract](PLAYER_CAMERA_CONTRACT.md).
