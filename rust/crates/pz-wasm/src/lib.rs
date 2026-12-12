#![forbid(unsafe_code)]
use std::cell::RefCell;
use wasm_bindgen::prelude::*;

const CAPACITY: usize = 100_000;
thread_local! {
 static SCRATCH:RefCell<[f64;CAPACITY]>=const {RefCell::new([0.;CAPACITY])};
}
#[wasm_bindgen]
pub fn abi() -> u32 {
    1
}
#[wasm_bindgen]
pub fn capacity() -> usize {
    CAPACITY
}
#[wasm_bindgen]
pub fn address() -> usize {
    SCRATCH.with(|s| s.as_ptr() as usize)
}
#[wasm_bindgen]
pub fn execute(op: u32, len: usize) -> usize {
    if len > CAPACITY {
        return 0;
    }
    SCRATCH.with(|s| {
        let mut buf = s.borrow_mut();
        let (input, output) = buf.split_at_mut(len);
        pz_core::compute(op, input, output).unwrap_or_default()
    })
}
