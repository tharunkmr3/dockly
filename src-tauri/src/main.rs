#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{Manager, Window};
use std::time::Duration;
use tokio::time::sleep;

#[derive(Clone, serde::Serialize)]
#[allow(dead_code)] // Suppress warning if not used
struct Payload {
    message: String,
}

// Command to minimize the window
#[tauri::command]
fn minimize_window(window: Window) {
    let _ = window.minimize();
}

// Command to toggle maximize
#[tauri::command]
fn toggle_maximize_window(window: Window) {
    let _ = if window.is_maximized().unwrap() {
        window.unmaximize()
    } else {
        window.maximize()
    };
}

// Command to close the window
#[tauri::command]
fn close_window(window: Window) {
    let _ = window.close();
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            minimize_window,
            toggle_maximize_window,
            close_window
        ])
        .setup(|app| {
            let splashscreen_window = app.get_webview_window("splashscreen").unwrap();
            let main_window = app.get_webview_window("main").unwrap();
            
            // Close splashscreen and show main window after 2 seconds
            tauri::async_runtime::spawn(async move {
                sleep(Duration::from_secs(2)).await; // Use async sleep
                splashscreen_window.close().unwrap();
                main_window.show().unwrap();
            });

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}