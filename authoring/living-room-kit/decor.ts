import {
  BufferGeometry, DataTexture, DoubleSide, Float32BufferAttribute,
  Group, Mesh, MeshStandardMaterial, PlaneGeometry, RGBAFormat,
  SRGBColorSpace, TorusGeometry,
} from 'three';
import { add, box, cylinder, group, lathe, pillow, random, sphere, tube } from './geometry';
import { collider, socket, type AssetDefinition, type BuildContext, type Vec3, type VisualBuild } from './types';

const version = '1.0.0';
const groundOrigin = 'Ground-level center of supporting footprint; +Y up, +Z front, meters.';
const propOrigin = 'Center of supporting base; +Y up, +Z front, meters.';
const clothMaterial = (ctx: BuildContext, slot = 'linen') => {
  const base = ctx.material(slot) as MeshStandardMaterial;
  return ctx.resources.get(`m:decor:double:${slot}:${ctx.finish}:${ctx.wear}`, () => {
    const m = base.clone(); m.side = DoubleSide; m.name = `${slot}_two_sided`; return m;
  });
};
const ring = (ctx: BuildContext, parent: Group, name: string, radius: number, thickness: number, position: Vec3, material = 'metal') => {
  const segments = [16, 10, 6][ctx.lod];
  const geometry = ctx.resources.get(`g:decor:ring:${radius}:${thickness}:${ctx.lod}`, () => new TorusGeometry(radius, thickness, 3, segments));
  return add(ctx, parent, name, geometry, position, material);
};

function lamp(ctx: BuildContext): VisualBuild {
  const root = new Group(); root.name = 'floor_lamp';
  const base = group(root, 'weighted_base', [0, 0, 0], [0, -.12, 0]);
  lathe(ctx, base, 'base_profile', [[0, 0], [.13, 0], [.147, .006], [.15, .014], [.145, .028], [.12, .039], [0, .039]], [0, 0, 0], 'metal');
  cylinder(ctx, root, 'stem', .009, .011, 1.29, [0, .683, 0], 'metal');
  cylinder(ctx, root, 'base_collar', .021, .024, .024, [0, .047, 0], 'exposedMetal');
  cylinder(ctx, root, 'socket', .025, .019, .070, [0, 1.315, 0], 'ceramic');
  const bulb = sphere(ctx, root, 'bulb', .035, [0, 1.375, 0], 'bulbOff', [1, 1.22, 1]);
  const shade = group(root, 'hollow_linen_shade', [0, 0, 0], [0, .20, 0]);
  lathe(ctx, shade, 'shade_shell', [[.20, 1.26], [.14, 1.55], [.1365, 1.55], [.1965, 1.26], [.20, 1.26]], [0, 0, 0], 'linen');
  if (ctx.lod < 2) {
    const rimLow = ring(ctx, shade, 'lower_bound_rim', .198, .002, [0, 1.263, 0], 'linen'); rimLow.rotation.x = Math.PI / 2;
    const rimHigh = ring(ctx, shade, 'upper_bound_rim', .138, .002, [0, 1.548, 0], 'linen'); rimHigh.rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3;
      tube(ctx, shade, `shade_spoke_${i}`, [[0, 1.33, 0], [.185 * Math.cos(a), 1.27, .185 * Math.sin(a)]], .0018, 'metal');
    }
    tube(ctx, root, 'power_cable', [[0, .016, -.11], [.035, .008, -.17], [.09, .005, -.18], [.14, .005, -.14]], .003, 'black');
    box(ctx, root, 'cord_exit', [.016, .013, .014], [0, .017, -.13], 'black', .003);
  }
  // These are shared immutable materials; only the mesh assignment changes.
  const on = ctx.material('bulbOn'), off = ctx.material('bulbOff');
  return { group: root, applyState: state => { bulb.material = state.lampOn ? on : off; } };
}

function rug(ctx: BuildContext): VisualBuild {
  const root = new Group(); root.name = 'bound_woven_rug';
  box(ctx, root, 'woven_body', [2.40, .006, 1.80], [0, .003, 0], 'rug', .002);
  box(ctx, root, 'binding_front', [2.40, .002, .018], [0, .007, .891], 'fabricDark', .0007);
  box(ctx, root, 'binding_rear', [2.40, .002, .018], [0, .007, -.891], 'fabricDark', .0007);
  box(ctx, root, 'binding_left', [.018, .002, 1.764], [-1.191, .007, 0], 'fabricDark', .0007);
  box(ctx, root, 'binding_right', [.018, .002, 1.764], [1.191, .007, 0], 'fabricDark', .0007);
  if (ctx.lod === 0) {
    // Thin bands give the rug a restrained woven border without creating raised obstacles.
    box(ctx, root, 'woven_border_front', [2.31, .0004, .007], [0, .00625, .853], 'linen', 0);
    box(ctx, root, 'woven_border_rear', [2.31, .0004, .007], [0, .00625, -.853], 'linen', 0);
    box(ctx, root, 'woven_border_left', [.007, .0004, 1.70], [-1.153, .00625, 0], 'linen', 0);
    box(ctx, root, 'woven_border_right', [.007, .0004, 1.70], [1.153, .00625, 0], 'linen', 0);
  }
  return { group: root };
}

/** Fixed topology cloth: the gather morph conserves vertical drop and increases fold depth. */
function curtainGeometry(side: -1 | 1, lod: number, hem = false): BufferGeometry {
  const nx = [48, 28, 12][lod], ny = hem ? 1 : [22, 12, 5][lod];
  const points: number[] = [], gathered: number[] = [], uvs: number[] = [], indices: number[] = [];
  for (let y = 0; y <= ny; y++) {
    const v = y / ny;
    for (let x = 0; x <= nx; x++) {
      const u = x / nx;
      const left = side === -1;
      const phase = u * Math.PI * 12;
      const fold = Math.sin(phase) * (.022 + .008 * (hem ? 1 : v)) + Math.sin(phase * 2 + .5) * .003;
      const closedX = left ? -1.145 + u * 1.143 : .002 + u * 1.143;
      const gatheredX = left ? -1.145 + u * .315 : .830 + u * .315;
      const sag = .008 * Math.sin(u * Math.PI * 6) ** 2 * Math.sin(v * Math.PI);
      const py = hem ? -2.302 - .038 * v : -.04 - 2.30 * v - sag;
      points.push(closedX, py, .061 + fold + (hem ? .0015 : 0));
      gathered.push(gatheredX, py, .061 + Math.sin(phase) * .039 + Math.sin(phase * 2 + .5) * .003 + (hem ? .0015 : 0));
      uvs.push(u * 1.143, v * 2.30);
    }
  }
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const a = y * (nx + 1) + x, b = a + 1, c = a + nx + 1, d = c + 1;
    indices.push(a, c, b, b, c, d);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(points, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2)); geo.setIndex(indices); geo.computeVertexNormals();
  geo.morphAttributes.position = [new Float32BufferAttribute(gathered, 3)];
  const target = new BufferGeometry(); target.setAttribute('position', new Float32BufferAttribute(gathered, 3)); target.setIndex(indices); target.computeVertexNormals();
  geo.morphAttributes.normal = [target.getAttribute('normal').clone()]; target.dispose();
  geo.computeBoundingBox(); geo.computeBoundingSphere(); return geo;
}

function curtains(ctx: BuildContext): VisualBuild {
  const root = new Group(); root.name = 'curtain_assembly';
  const rail = cylinder(ctx, root, 'curtain_rod', .011, .011, 2.312, [0, 0, .061], 'metal'); rail.rotation.z = Math.PI / 2;
  for (const side of [-1, 1] as const) {
    sphere(ctx, root, `rod_finial_${side}`, .022, [side * 1.178, 0, .061], 'metal');
    box(ctx, root, `wall_bracket_${side}`, [.035, .05, .009], [side * 1.08, 0, .0045], 'metal', .002);
    tube(ctx, root, `bracket_arm_${side}`, [[side * 1.08, 0, .008], [side * 1.08, 0, .061]], .005, 'metal');
  }
  const panels: { side: -1 | 1; mesh: Mesh; rings: Mesh[]; tabs: Mesh[]; hem: Mesh }[] = [];
  for (const side of [-1, 1] as const) {
    const geometry = ctx.resources.get(`g:decor:curtain:${side}:${ctx.lod}`, () => curtainGeometry(side, ctx.lod));
    const mesh = new Mesh(geometry, clothMaterial(ctx)); mesh.name = side < 0 ? 'panel_left' : 'panel_right'; mesh.castShadow = true; mesh.receiveShadow = true; root.add(mesh);
    // A second narrow cloth mesh at the hem follows exactly the same gather morph.
    const hemGeo = ctx.resources.get(`g:decor:curtainHem:${side}:${ctx.lod}`, () => curtainGeometry(side, ctx.lod, true));
    const hem = new Mesh(hemGeo, clothMaterial(ctx)); hem.name = side < 0 ? 'weighted_hem_left' : 'weighted_hem_right'; hem.castShadow = true; root.add(hem);
    const rings: Mesh[] = [], tabs: Mesh[] = [];
    const count = [9, 7, 5][ctx.lod];
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1), px = side < 0 ? -1.125 + u * 1.10 : .025 + u * 1.10;
      const r = ring(ctx, root, `ring_${side}_${i}`, .017, .0025, [px, -.003, .061], 'metal'); r.rotation.y = Math.PI / 2; rings.push(r);
      tabs.push(box(ctx, root, `tab_${side}_${i}`, [.018, .025, .004], [px, -.031, .063], 'linen', 0));
    }
    panels.push({ side, mesh, rings, tabs, hem });
  }
  return { group: root, applyState: state => {
    for (const panel of panels) {
      const key = panel.side < 0 ? 'curtainLeft' : 'curtainRight';
      const v = Math.min(1, Math.max(0, Number(state[key] ?? state.curtainOpenness ?? 0)));
      panel.mesh.morphTargetInfluences![0] = v; panel.hem.morphTargetInfluences![0] = v;
      panel.rings.forEach((r, i) => {
        const u = i / (panel.rings.length - 1);
        const a = panel.side < 0 ? -1.125 + u * 1.10 : .025 + u * 1.10;
        const b = panel.side < 0 ? -1.125 + u * .275 : .850 + u * .275;
        r.position.x = a + (b - a) * v; panel.tabs[i].position.x = r.position.x;
      });
    }
  } };
}

function artwork(ctx: BuildContext, variant: number): MeshStandardMaterial {
  const texture = ctx.resources.get(`t:decor:artTexture:${variant}`, () => {
    const w = 160, h = 224, data = new Uint8Array(w * h * 4), rng = random(3017 + variant * 109);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h, grain = (rng() - .5) * 10;
      let c = [227 - 22 * v, 224 - 22 * v, 206 - 18 * v];
      const distant = .40 + .055 * Math.sin(u * 6 + variant) + .025 * Math.cos(u * 16);
      const middle = .55 + .065 * Math.cos(u * 5 - variant) + .02 * Math.sin(u * 21);
      const near = .75 + .055 * Math.sin(u * 8 + variant * .7);
      if (v > distant) c = [157, 164, 151];
      if (v > middle) c = [122, 137, 111];
      if (v > near) c = [91, 110, 78];
      // Original botanical study: broken canopy and a narrow branching trunk.
      if (variant === 2) {
        const tx = u - .52, ty = v - .36;
        if (Math.abs(tx) < .018 && v > .35 && v < .83) c = [91, 86, 62];
        const canopy = (tx * tx / .095) + (ty * ty / .038);
        if (canopy < 1 && Math.sin(u * 95) * Math.cos(v * 81) + rng() > -.18) c = [100 + rng() * 35, 116 + rng() * 30, 72 + rng() * 22];
      }
      const p = (y * w + x) * 4; data[p] = c[0] + grain; data[p + 1] = c[1] + grain; data[p + 2] = c[2] + grain; data[p + 3] = 255;
    }
    const t = new DataTexture(data, w, h, RGBAFormat); t.colorSpace = SRGBColorSpace; t.flipY = true; t.needsUpdate = true; t.name = `original_landscape_${variant}`; return t;
  });
  return ctx.resources.get(`m:decor:artMaterial:${variant}`, () => new MeshStandardMaterial({ map: texture, roughness: .95, metalness: 0, name: `original_art_${variant}` }));
}

function frame(ctx: BuildContext, width: number, height: number, variant: number): VisualBuild {
  const root = new Group(); root.name = 'wall_frame';
  const border = .017;
  box(ctx, root, 'backing', [width - .008, height - .008, .003], [0, 0, .0025], 'oakDark', 0);
  box(ctx, root, 'top_rail', [width, border, .025], [0, (height - border) / 2, .0125], 'oakDark', .0015);
  box(ctx, root, 'bottom_rail', [width, border, .025], [0, -(height - border) / 2, .0125], 'oakDark', .0015);
  box(ctx, root, 'left_rail', [border, height - 2 * border, .025], [-(width - border) / 2, 0, .0125], 'oakDark', .0015);
  box(ctx, root, 'right_rail', [border, height - 2 * border, .025], [(width - border) / 2, 0, .0125], 'oakDark', .0015);
  box(ctx, root, 'paper_mount', [width - 2 * border, height - 2 * border, .002], [0, 0, .015], 'paper', 0);
  const g = ctx.resources.get(`g:decor:artPlane:${width}:${height}`, () => new PlaneGeometry(width - .078, height - .085));
  const m = new Mesh(g, artwork(ctx, variant)); m.position.z = .0162; m.name = 'original_artwork'; root.add(m);
  if (ctx.lod === 0) {
    // Rear mounting plate sits inside the backing, so origin and the 25 mm envelope stay exact.
    box(ctx, root, 'mount_plate', [.030, .016, .001], [0, height * .28, .0005], 'metal', .001);
  }
  return { group: root };
}

const screenW = 1.10 * 16 / Math.sqrt(337), screenH = 1.10 * 9 / Math.sqrt(337);
const tvWidth = screenW + .032, tvHeight = screenH + .080;
function television(ctx: BuildContext): VisualBuild {
  const root = new Group(); root.name = 'television';
  const cy = .048 + (screenH + .032) / 2;
  box(ctx, root, 'rear_housing', [tvWidth - .008, screenH + .026, .035], [0, cy, -.0125], 'black', .008);
  box(ctx, root, 'bezel', [tvWidth, screenH + .032, .014], [0, cy, .007], 'black', .004);
  const screen = box(ctx, root, 'display_surface', [screenW, screenH, .0015], [0, cy + .002, .0148], 'screenOff', .0004);
  for (const side of [-1, 1]) {
    // Tubular splayed support feet have flat floor-contact endpoints.
    tube(ctx, root, `foot_${side}_front`, [[side * .32, .073, -.002], [side * .355, .008, .085]], .0075, 'metal');
    tube(ctx, root, `foot_${side}_rear`, [[side * .32, .073, -.002], [side * .365, .008, -.085]], .0075, 'metal');
    box(ctx, root, `foot_pad_${side}_front`, [.034, .006, .026], [side * .355, .003, .087], 'black', .002);
    box(ctx, root, `foot_pad_${side}_rear`, [.034, .006, .026], [side * .365, .003, -.087], 'black', .002);
  }
  if (ctx.lod < 2) {
    box(ctx, root, 'rear_electronics_cover', [.42, .22, .020], [0, .25, -.036], 'black', .005);
    box(ctx, root, 'rear_port_recess', [.115, .052, .004], [.22, .20, -.031], 'metal', .001);
    for (let i = 0; i < (ctx.lod === 0 ? 5 : 3); i++) box(ctx, root, `rear_port_${i}`, [.012, .027, .003], [.18 + i * .019, .20, -.034], 'black', .0006);
    if (ctx.lod === 0) for (let i = 0; i < 14; i++) box(ctx, root, `cooling_vent_${i}`, [.018, .002, .001], [-.17 + i * .026, .33, -.0465], 'metal', 0);
  }
  const on = ctx.material('screenOn'), off = ctx.material('screenOff');
  return { group: root, applyState: state => { screen.material = state.tvOn ? on : off; } };
}

const bookColors = ['bookOlive', 'bookOchre', 'bookBlue', 'bookRed'];
function singleBook(ctx: BuildContext): VisualBuild {
  const root = new Group(); root.name = 'hardback_book';
  const color = bookColors[Math.floor(random(ctx.seed + 11)() * bookColors.length)];
  box(ctx, root, 'pages', [.150, .208, .025], [.002, .110, 0], 'paper', .0008);
  box(ctx, root, 'front_cover', [.16, .22, .0035], [0, .11, .01425], color, .001);
  box(ctx, root, 'rear_cover', [.16, .22, .0035], [0, .11, -.01425], color, .001);
  box(ctx, root, 'spine', [.008, .22, .032], [-.076, .11, 0], color, .0015);
  if (ctx.lod === 0) {
    box(ctx, root, 'spine_title_rule', [.0007, .040, .019], [-.0801, .145, 0], 'cream', 0);
    box(ctx, root, 'cover_rule', [.074, .001, .0003], [.008, .143, .0161], 'cream', 0);
  }
  return { group: root };
}

function bookStack(ctx: BuildContext): VisualBuild {
  const root = new Group(); root.name = 'book_stack';
  const books: Group[] = [];
  for (let i = 0; i < 6; i++) {
    const b = group(root, `book_${i}`, [0, i * .03, 0], [0, i * .025, 0]);
    const slot = bookColors[(i + ctx.seed % 4 + 4) % 4];
    box(ctx, b, 'page_block', [.228, .022, .158], [.002, .015, 0], 'paper', .0006);
    box(ctx, b, 'cover_bottom', [.24, .004, .17], [0, .002, 0], slot, .0009);
    box(ctx, b, 'cover_top', [.24, .004, .17], [0, .028, 0], slot, .0009);
    box(ctx, b, 'spine', [.009, .03, .17], [-.1155, .015, 0], slot, .001);
    books.push(b); b.visible = i < 3;
  }
  return { group: root, applyState: state => { const count = Math.max(1, Math.min(6, Math.round(Number(state.bookCount ?? 3)))); books.forEach((b, i) => { b.visible = i < count; }); } };
}

function mug(ctx: BuildContext): VisualBuild {
  const root = new Group(); root.name = 'ceramic_mug';
  lathe(ctx, root, 'hollow_cup', [[0, 0], [.033, 0], [.037, .005], [.042, .084], [.042, .094], [.036, .094], [.036, .019], [.029, .009], [0, .009]], [0, 0, 0], 'ceramic');
  tube(ctx, root, 'curved_handle', [[.039, .077, 0], [.061, .081, 0], [.075, .062, 0], [.073, .035, 0], [.057, .023, 0], [.039, .027, 0]], .006, 'ceramic');
  return { group: root };
}

function remote(ctx: BuildContext): VisualBuild {
  const root = new Group(); root.name = 'tv_remote';
  box(ctx, root, 'rounded_casing', [.048, .016, .17], [0, .008, 0], 'black', .0075);
  if (ctx.lod < 2) {
    const buttonCount = ctx.lod === 0 ? 4 : 2;
    for (let r = 0; r < buttonCount; r++) for (let c = 0; c < 3; c++) cylinder(ctx, root, `button_${r}_${c}`, .003, .0034, .003, [(c - 1) * .011, .0175, -.037 + r * .014], 'metal', 8);
    cylinder(ctx, root, 'navigation_pad', .012, .012, .003, [0, .0175, .031], 'metal', 12);
    cylinder(ctx, root, 'navigation_ok', .004, .004, .001, [0, .0195, .031], 'cream', 8);
    cylinder(ctx, root, 'power_button', .0035, .0035, .003, [-.012, .0175, -.065], 'bookRed', 8);
    box(ctx, root, 'infrared_window', [.018, .005, .001], [0, .009, -.0845], 'glass', .001);
  } else box(ctx, root, 'button_pad', [.026, .004, .095], [0, .018, -.008], 'metal', .002);
  return { group: root };
}

function foldedThrow(ctx: BuildContext): VisualBuild {
  const root = new Group(); root.name = 'folded_throw';
  const foldContext = ctx.lod === 0 ? { ...ctx, lod: 1 as const } : ctx;
  for (let i = 0; i < 3; i++) pillow(foldContext, root, `fold_${i}`, [.38 - i * .006, .025, .26 - i * .004], [0, .0125 + i * .025, 0], 'linen');
  if (ctx.lod === 0) {
    for (let i = 0; i < 5; i++) {
      const x = -.14 + i * .07;
      tube(ctx, root, `woven_stripe_${i}`, [[x, .073, -.10], [x + .002, .0738, 0], [x, .073, .10]], .001, 'fabricDark');
    }
    for (let i = 0; i < 8; i++) {
      const x = -.147 + i * .042;
      tube(ctx, root, `tassel_${i}`, [[x, .033, .117], [x, .027, .128]], .0013, 'linen');
    }
  }
  return { group: root };
}

function drapedThrow(ctx: BuildContext): VisualBuild {
  const root = new Group(); root.name = 'draped_throw';
  const geometry = ctx.resources.get(`g:decor:draped:${ctx.lod}`, () => {
    const nx = [20, 12, 5][ctx.lod], nz = [28, 16, 6][ctx.lod], vertices: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let z = 0; z <= nz; z++) for (let x = 0; x <= nx; x++) {
      const u = x / nx, t = z / nz, wave = Math.sin(u * Math.PI * 10) * .008;
      let py: number, pz: number;
      if (t < .5) { py = .55 - .05 * Math.sin(t * Math.PI); pz = -.33 + t * .88; }
      else { const v = (t - .5) * 2; py = .50 * (1 - v); pz = .11 + .22 * Math.sin(v * Math.PI / 2); }
      vertices.push((u - .5) * .44, py + wave * Math.sin(t * Math.PI), pz + wave * Math.sin(t * Math.PI)); uv.push(u * .44, t * .96);
    }
    for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { const a = z * (nx + 1) + x, c = a + nx + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(vertices, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  });
  const mesh = new Mesh(geometry, clothMaterial(ctx)); mesh.name = 'draped_fabric'; mesh.castShadow = true; mesh.receiveShadow = true; root.add(mesh);
  return { group: root };
}

function accentCushion(ctx: BuildContext, size: number, depth: number, variant: number): VisualBuild {
  const root = new Group(); root.name = variant ? 'olive_cushion' : 'linen_cushion';
  const slot = variant ? 'accent' : 'linen';
  pillow(ctx, root, 'filled_cushion', [size, size, depth], [0, size / 2, 0], slot);
  if (ctx.lod === 0) {
    const extent = size / 2 - .004, radius = .027, p: Vec3[] = [];
    for (let corner = 0; corner < 4; corner++) {
      const angle0 = corner * Math.PI / 2, cx = (corner === 0 || corner === 3 ? 1 : -1) * (extent - radius), cy = (corner < 2 ? 1 : -1) * (extent - radius);
      for (let i = 0; i < 5; i++) {
        const angle = angle0 + i * Math.PI / 8;
        p.push([cx + Math.cos(angle) * radius, size / 2 + cy + Math.sin(angle) * radius, 0]);
      }
    }
    tube(ctx, root, 'perimeter_seam', p, .0012, variant ? 'fabricDark' : 'seam', true);
  }
  return { group: root };
}

function plant(ctx: BuildContext): VisualBuild {
  const root = new Group(); root.name = 'potted_plant';
  lathe(ctx, root, 'ceramic_pot', [[0, 0], [.051, 0], [.057, .007], [.070, .135], [.070, .14], [.062, .14], [.059, .020], [0, .020]], [0, 0, 0], 'ceramic');
  cylinder(ctx, root, 'soil', .061, .059, .012, [0, .127, 0], 'soil');
  const rng = random(ctx.seed + 94), stems = [7, 5, 3][ctx.lod];
  for (let i = 0; i < stems; i++) {
    const angle = i * 2.399963, len = .19 + rng() * .085;
    const end: Vec3 = [.080 * Math.cos(angle), .14 + len, .080 * Math.sin(angle)];
    tube(ctx, root, `stem_${i}`, [[0, .13, 0], [end[0] * .35, .14 + len * .55, end[2] * .35], end], .0022, 'leaf');
    for (let leaf = 0; leaf < 3; leaf++) {
      const t = .48 + leaf * .23, a = angle + (leaf % 2 ? .9 : -.9);
      const px = end[0] * t + .025 * Math.cos(a), py = .14 + len * t, pz = end[2] * t + .025 * Math.sin(a);
      const mesh = sphere(ctx, root, `leaf_${i}_${leaf}`, 1, [px, py, pz], (i + leaf) % 2 ? 'leaf' : 'leafLight', [.021, .006, .047]);
      mesh.rotation.set(.35 + rng() * .25, -a + Math.PI / 2, (rng() - .5) * .45);
    }
  }
  return { group: root };
}

function tissueBox(ctx: BuildContext): VisualBuild {
  const root = new Group(); root.name = 'tissue_box';
  box(ctx, root, 'box_bottom', [.24, .006, .12], [0, .003, 0], 'cream', .001);
  box(ctx, root, 'box_front', [.24, .079, .004], [0, .0455, .058], 'cream', .001);
  box(ctx, root, 'box_back', [.24, .079, .004], [0, .0455, -.058], 'cream', .001);
  box(ctx, root, 'box_left', [.004, .079, .112], [-.118, .0455, 0], 'cream', .001);
  box(ctx, root, 'box_right', [.004, .079, .112], [.118, .0455, 0], 'cream', .001);
  box(ctx, root, 'lid_front', [.24, .004, .049], [0, .083, .0355], 'cream', .001);
  box(ctx, root, 'lid_back', [.24, .004, .049], [0, .083, -.0355], 'cream', .001);
  box(ctx, root, 'lid_left', [.055, .004, .022], [-.0925, .083, 0], 'cream', .001);
  box(ctx, root, 'lid_right', [.055, .004, .022], [.0925, .083, 0], 'cream', .001);
  const geometry = ctx.resources.get(`g:decor:tissue:${ctx.lod}`, () => {
    const nx = [12, 8, 4][ctx.lod], ny = [7, 4, 2][ctx.lod], p: number[] = [], uv: number[] = [], indices: number[] = [];
    for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) {
      const u = x / nx, v = y / ny;
      p.push((u - .5) * (.055 + .045 * v), .083 + .062 * v - .009 * Math.abs(u - .5) * v, .009 * Math.sin(u * Math.PI * 6) * (1 - .3 * v) + .014 * v * v);
      uv.push(u, v);
    }
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const a = y * (nx + 1) + x, c = a + nx + 1; indices.push(a, a + 1, c, c, a + 1, c + 1); }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(p, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setIndex(indices); g.computeVertexNormals(); return g;
  });
  const sheet = new Mesh(geometry, clothMaterial(ctx, 'paper')); sheet.name = 'protruding_tissue'; sheet.castShadow = true; root.add(sheet);
  return { group: root };
}

function tray(ctx: BuildContext): VisualBuild {
  const root = new Group(); root.name = 'shallow_oak_tray';
  box(ctx, root, 'base', [.28, .006, .20], [0, .003, 0], 'oak', .002);
  box(ctx, root, 'front_lip', [.28, .019, .008], [0, .0155, .096], 'oak', .002);
  box(ctx, root, 'rear_lip', [.28, .019, .008], [0, .0155, -.096], 'oak', .002);
  box(ctx, root, 'left_lip', [.008, .019, .184], [-.136, .0155, 0], 'oak', .002);
  box(ctx, root, 'right_lip', [.008, .019, .184], [.136, .0155, 0], 'oak', .002);
  return { group: root };
}

const clutter = (id: string, name: string, width: number, depth: number, height: number, materials: string[], build: AssetDefinition['build'], extra: Partial<AssetDefinition> = {}): AssetDefinition => ({
  id, name, category: 'Clutter', version, dimensions: { width, depth, height }, origin: propOrigin,
  materialSlots: materials, variants: ['reference'], defaultState: {}, sockets: [],
  colliders: [collider('pick', [0, height / 2, 0], [width, height, depth], 'selection')], build, ...extra,
});

export const decorDefinitions: AssetDefinition[] = [
  {
    id: 'LR_FloorLamp', name: 'Floor lamp', category: 'Lighting', version,
    dimensions: { width: .40, depth: .40, height: 1.55 }, origin: groundOrigin,
    materialSlots: ['metal', 'exposedMetal', 'linen', 'ceramic', 'bulbOff', 'bulbOn'], variants: ['reference'], defaultState: { lampOn: false },
    sockets: [socket('bulb', [0, 1.375, 0], 'Optional separately managed illumination', undefined, ['light'])],
    colliders: [collider('base', [0, .02, 0], [.30, .04, .30]), collider('stem', [0, .67, 0], [.025, 1.30, .025]), collider('pick', [0, .775, 0], [.40, 1.55, .40], 'selection')],
    build: lamp, notes: ['Shade defines the full 0.40 m horizontal envelope; base diameter is 0.30 m.', 'Visible emission is independent of scene light intensity.'],
  },
  {
    id: 'LR_Rug', name: 'Woven area rug', category: 'Textiles', version,
    dimensions: { width: 2.40, depth: 1.80, height: .008 }, origin: groundOrigin,
    materialSlots: ['rug', 'fabricDark', 'linen'], variants: ['reference'], defaultState: {}, sockets: [],
    colliders: [collider('pick', [0, .004, 0], [2.40, .008, 1.80], 'selection')], build: rug,
    notes: ['No navigation obstacle. Place root 1 mm above the floor to avoid z-fighting.'],
  },
  {
    id: 'LR_CurtainSet', name: 'Pleated curtain set', category: 'Textiles', version,
    dimensions: { width: 2.40, depth: .105, height: 2.365 }, origin: 'Rail mounting center; panels extend downward 2.34 m; +Z faces into the room.',
    materialSlots: ['linen', 'metal'], variants: ['reference'], defaultState: { curtainLeft: 0, curtainRight: 0 },
    sockets: [socket('rail_mount', [0, 0, 0], 'Wall mount', undefined, ['wall']), socket('panel_left_attachment', [-.57, -.04, .061], 'Left panel header', undefined, ['curtain']), socket('panel_right_attachment', [.57, -.04, .061], 'Right panel header', undefined, ['curtain'])],
    colliders: [collider('pick', [0, -1.1575, .0525], [2.40, 2.365, .105], 'selection')], build: curtains,
    notes: ['Rail total width 2.40 m including end caps. Exact fabric drop 2.30 m.', 'Top fabric edge is 0.04 m below the rail, leaving 0.01 m floor clearance at a 2.35 m rail height.', 'Gathering uses immutable shared morph geometry; each panel has independent influences and moving rings.'],
  },
  ...(['S', 'M', 'L'] as const).map((size, i): AssetDefinition => {
    const [w, h] = [[.30, .40], [.40, .60], [.50, .70]][i];
    return {
      id: `LR_WallFrame_${size}`, name: `Landscape frame · ${size}`, category: 'Decor', version,
      dimensions: { width: w, depth: .025, height: h }, origin: 'Rear mounting center; centered X/Y, depth from Z=0 to +0.025 m.',
      materialSlots: ['oakDark', 'paper', 'original_artwork'], variants: ['reference'], defaultState: {},
      sockets: [socket('wall_mount', [0, 0, 0], 'Wall mount', undefined, ['wall'])],
      colliders: [collider('pick', [0, 0, .0125], [w, h, .025], 'selection')], build: ctx => frame(ctx, w, h, i),
      notes: ['Original deterministic landscape artwork generated locally; no external image dependency.'],
    };
  }),
  {
    id: 'LR_Television', name: 'Television', category: 'Decor', version,
    dimensions: { width: tvWidth, depth: .20, height: tvHeight }, origin: groundOrigin,
    materialSlots: ['black', 'metal', 'screenOff', 'screenOn'], variants: ['reference'], defaultState: { tvOn: false },
    sockets: [socket('rear_ports', [.22, .20, -.035], 'Cable connection', undefined, ['cable'])],
    colliders: [collider('display', [0, tvHeight / 2, -.008], [tvWidth, tvHeight, .06], 'physical'), collider('pick', [0, tvHeight / 2, 0], [tvWidth, tvHeight, .20], 'selection')],
    build: television, notes: [`Screen only: ${screenW.toFixed(6)} × ${screenH.toFixed(6)} m; diagonal 1.10 m, aspect 16:9.`, 'Canonical dimensions include bezel, housing and tabletop feet.'],
  },
  clutter('LR_Book', 'Hardback book', .16, .032, .22, ['paper', ...bookColors], singleBook),
  clutter('LR_BookStack', 'Book stack', .24, .17, .09, ['paper', ...bookColors], bookStack, { defaultState: { bookCount: 3 }, notes: ['State bookCount accepts 1–6; canonical height is three books. Each additional book adds 0.03 m.'] }),
  clutter('LR_Mug', 'Ceramic mug', .124, .084, .094, ['ceramic'], mug, { notes: ['Origin is at the supporting circular base; the handle projects along +X. Overall render bounds are asymmetric.'] }),
  clutter('LR_Remote', 'TV remote', .048, .17, .020, ['black', 'metal', 'cream', 'bookRed'], remote),
  clutter('LR_ThrowFolded', 'Folded linen throw', .38, .26, .075, ['linen', 'fabricDark'], foldedThrow),
  clutter('LR_ThrowDraped', 'Draped linen throw', .44, .66, .55, ['linen'], drapedThrow, { notes: ['Catalog support contour: horizontal crest at Y=0.55, descending edge at Y=0. Adjust placement against a matching host support surface.'] }),
  clutter('LR_Cushion_A', 'Linen cushion', .38, .13, .38, ['linen', 'seam'], ctx => accentCushion(ctx, .38, .13, 0)),
  clutter('LR_Cushion_B', 'Olive cushion', .34, .14, .34, ['accent', 'fabricDark'], ctx => accentCushion(ctx, .34, .14, 1)),
  clutter('LR_Plant', 'Potted plant', .30, .30, .46, ['ceramic', 'soil', 'leaf', 'leafLight'], plant, { notes: ['Dimensions are a declared seeded foliage envelope. Ceramic pot diameter 0.14 m and height 0.14 m. Plant has its own reported triangle allowance.'] }),
  clutter('LR_TissueBox', 'Tissue box', .24, .12, .145, ['cream', 'paper'], tissueBox),
  clutter('LR_Tray', 'Shallow oak tray', .28, .20, .025, ['oak'], tray, { sockets: [socket('tray_surface', [0, .006, 0], 'Tray interior supporting surface', {width:.260,depth:.180})] }),
];
