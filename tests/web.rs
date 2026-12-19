//! Test suite for the Web and headless browsers.

#![cfg(target_arch = "wasm32")]

extern crate wasm_bindgen_test;
use wasm_bindgen_test::*;

wasm_bindgen_test_configure!(run_in_browser);

#[wasm_bindgen_test]
fn exports_exist() {
    let promise = upiqrcode::svg_qr_code("upi://pay?pa=merchant%40bank&pn=Acme%20Corp".into());
    assert!(promise.is_object());
}
