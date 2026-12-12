#![forbid(unsafe_code)]

pub fn compute(op: u32, input: &[f64], out: &mut [f64]) -> Option<usize> {
    if !input.iter().all(|v| v.is_finite() && v.abs() <= 1e9) {
        return None;
    }
    match op {
        1 | 2 => boxes(op, input, out),
        3 | 4 => terrain(op, input, out),
        5 => rain(input, out),
        _ => None,
    }
}

// Header is local feet/radius/height or both local eye endpoints.
// JS supplies sin/cos so a boundary never depends on different libm versions.
fn boxes(op: u32, input: &[f64], out: &mut [f64]) -> Option<usize> {
    let (p, rows) = input.split_at_checked(6)?;
    if rows.is_empty() || !rows.len().is_multiple_of(8) || rows.len() > 8 * 4096 || out.is_empty() {
        return None;
    }
    if op == 1 && (p[3] < 0. || p[4] <= 0.) {
        return None;
    }
    let mut hit = false;
    for row in rows.chunks_exact(8) {
        let [x, y, z, hx, hy, hz, c, s]: [f64; 8] = row.try_into().ok()?;
        if hx < 0. || hy < 0. || hz < 0. || (c * c + s * s - 1.).abs() > 1e-12 {
            return None;
        }
        if hit {
            continue;
        }
        let local = |v: &[f64]| {
            let dx = v[0] - x;
            let dz = v[2] - z;
            [c * dx - s * dz, v[1] - y, s * dx + c * dz]
        };
        let a = local(p);
        if op == 1 {
            let e = 1e-7;
            hit = p[1] + 0.025 < y + hy - e
                && p[1] + p[4] > y - hy + e
                && a[0].abs() < hx + p[3] - e
                && a[2].abs() < hz + p[3] - e;
        } else {
            let b = local(&p[3..]);
            let mut lo = 0_f64;
            let mut hi = 1_f64;
            for (i, h) in [hx, hy, hz].into_iter().enumerate() {
                let h = h + 0.035;
                let d = b[i] - a[i];
                if d.abs() < 1e-9 {
                    if a[i].abs() > h {
                        hi = -1.;
                        break;
                    }
                    continue;
                }
                let u = (-h - a[i]) / d;
                let v = (h - a[i]) / d;
                lo = lo.max(u.min(v));
                hi = hi.min(u.max(v));
                if lo > hi {
                    break;
                }
            }
            hit = lo <= hi && hi > 1e-5 && lo < 1. - 1e-5;
        }
    }
    out[0] = if hit { 1. } else { 0. };
    Some(1)
}

// A clipped node grid (including a halo) followed by the requested axes.
fn terrain(op: u32, input: &[f64], out: &mut [f64]) -> Option<usize> {
    let (shape, data) = input.split_at_checked(4)?;
    if !shape
        .iter()
        .all(|v| (2.0..=512.0).contains(v) && v.fract() == 0.)
    {
        return None;
    }
    let [w, h, n, m] = [
        shape[0] as usize,
        shape[1] as usize,
        shape[2] as usize,
        shape[3] as usize,
    ];
    let stride = if op == 3 { 3 } else { 1 };
    let count = n * m * stride;
    if out.len() < count || data.len() != w + h + w * h + n + m {
        return None;
    }
    let (xs, data) = data.split_at(w);
    let (zs, data) = data.split_at(h);
    let (values, targets) = data.split_at(w * h);
    let (tx, tz) = targets.split_at(n);
    for axis in [xs, zs, tx, tz] {
        if axis[0] < 0. || axis[axis.len() - 1] > 300. || axis.windows(2).any(|a| a[0] >= a[1]) {
            return None;
        }
    }
    let r = if op == 3 { 0.03 } else { 0. };
    for (axis, t) in [(xs, tx), (zs, tz)] {
        if (t[0] - r).max(0.) < axis[0] || (t[t.len() - 1] + r).min(300.) > axis[axis.len() - 1] {
            return None;
        }
    }
    let bracket = |axis: &[f64], v: f64| {
        let v = v.clamp(0., 300.);
        let k = (axis.partition_point(|&s| s <= v) - 1).min(axis.len() - 2);
        (k, (v - axis[k]) / (axis[k + 1] - axis[k]))
    };
    let sample = |(i, u): (usize, f64), (j, v): (usize, f64)| {
        let k = j * w + i;
        let (a, b, c, d) = (values[k], values[k + 1], values[k + w], values[k + w + 1]);
        if u + v <= 1. {
            a + (b - a) * u + (c - a) * v
        } else {
            d + (c - d) * (1. - u) + (b - d) * (1. - v)
        }
    };
    for (i, &x) in tx.iter().enumerate() {
        let x0 = bracket(xs, x);
        let xp = bracket(xs, x + r);
        let xm = bracket(xs, x - r);
        for (j, &z) in tz.iter().enumerate() {
            let z0 = bracket(zs, z);
            let k = (j * n + i) * stride;
            out[k] = sample(x0, z0);
            if op == 3 {
                out[k + 1] = (sample(xp, z0) - sample(xm, z0)) / (2. * r);
                out[k + 2] =
                    (sample(x0, bracket(zs, z + r)) - sample(x0, bracket(zs, z - r))) / (2. * r);
            }
        }
    }
    Some(count)
}

// Precipitation on sediment-free domains only. Preserve per-cell counter order.
fn rain(input: &[f64], out: &mut [f64]) -> Option<usize> {
    const N: usize = 65 * 65;
    if input.len() != 4 + N * 3 || out.len() < N + 2 {
        return None;
    }
    let [added, infiltrated, rain, capacity]: [f64; 4] = input[..4].try_into().ok()?;
    if input.iter().any(|&v| v < 0.) || rain > 0.001 || capacity > 0.001 {
        return None;
    }
    out[N] = added;
    out[N + 1] = infiltrated;
    for i in 0..N {
        let depth = input[4 + i];
        let blocked = input[4 + N + i];
        let soak = input[4 + 2 * N + i];
        if !matches!(blocked, 0. | 1.) || !matches!(soak, 0. | 1.) || depth > 5000. {
            return None;
        }
        out[i] = depth;
        if blocked == 0. {
            let wet = depth + rain;
            let loss = if soak == 1. { wet.min(capacity) } else { 0. };
            out[i] = wet - loss;
            out[N] += rain * 0.25;
            out[N + 1] += loss * 0.25;
        }
    }
    Some(N + 2)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn contacts() {
        let mut data = [0., 0., 0., 0.23, 1.68, 0., 1.23, 0., 0., 1., 1., 1., 1., 0.];
        let mut out = [0.];
        assert_eq!(compute(1, &data, &mut out), Some(1));
        assert_eq!(out[0], 0.);
        data[6] -= 2e-7;
        compute(1, &data, &mut out);
        assert_eq!(out[0], 1.);
        data[3] = 3.;
        compute(2, &data, &mut out);
        assert_eq!(out[0], 1.);
        data[3] = f64::NAN;
        assert_eq!(compute(2, &data, &mut out), None);
    }
    #[test]
    fn plane() {
        let p = [
            2., 2., 2., 2., 0., 1., 0., 1., 0., 1., 1., 2., 0., 1., 0., 1.,
        ];
        let mut out = [0.; 4];
        assert_eq!(compute(4, &p, &mut out), Some(4));
        assert_eq!(out, [0., 1., 1., 2.]);
        assert_eq!(compute(3, &p, &mut out), None);
    }
    #[test]
    fn rain_balance() {
        let mut input = vec![0.; 4 + 4225 * 3];
        input[2] = 1e-6;
        input[4 + 4225] = 1.;
        let mut out = vec![0.; 4227];
        assert_eq!(compute(5, &input, &mut out), Some(4227));
        assert_eq!(out[0], 0.);
        assert_eq!(out[..4225].iter().sum::<f64>() * 0.25, out[4225]);
    }
    #[test]
    fn rejects_truncated() {
        for op in 0..7 {
            for n in 0..128 {
                assert_eq!(compute(op, &vec![2.; n], &mut [0.; 12]), None);
            }
        }
    }
}
