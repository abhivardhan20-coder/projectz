# Third-party software

The application uses Three.js 0.180.0 and its official addons under the MIT license, and fflate under the MIT license. Their license texts are included in `public/licenses/` and in dependency distributions.

Development tooling includes Vite (MIT), TypeScript (Apache-2.0), tsx (MIT), and the Three.js TypeScript definitions (MIT). Refer to the installed packages for their complete notices.

The optional Node artifact generator can use `@napi-rs/canvas` and its accompanying native components for image encoding. It is not part of the browser application. Its packages carry their own license notices.

The reference image is the user-supplied modeling blueprint. The kit uses procedural geometry and locally generated material resources; it downloads no runtime models, environment maps, fonts, or textures.
