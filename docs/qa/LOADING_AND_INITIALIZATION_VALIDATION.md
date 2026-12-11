# Loading and initialization QA

The previous fixture watched Canvas2D despite mandatory WebGL2. The corrected fixture intercepts actual draw calls on the gameplay canvas, checks initial state and buffer size, then restores original methods. Missing artwork and invalid registry still must fail or recover safely without altering saves.
