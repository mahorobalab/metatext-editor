use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder, WindowEvent};

pub const PANEL_RIGHT_LABEL: &str = "panel-right";
pub const PANEL_TAIL_LABEL: &str = "panel-tail";

pub fn label_for_panel(panel_id: &str) -> Result<&'static str, String> {
    match panel_id {
        "right" => Ok(PANEL_RIGHT_LABEL),
        "tail" => Ok(PANEL_TAIL_LABEL),
        other => Err(format!("Unknown detached panel id: {other}")),
    }
}

pub fn panel_id_for_label(label: &str) -> Option<&'static str> {
    match label {
        PANEL_RIGHT_LABEL => Some("right"),
        PANEL_TAIL_LABEL => Some("tail"),
        _ => None,
    }
}

pub fn open_detached_panel(
    app: &AppHandle,
    panel_id: &str,
    title: &str,
    width: f64,
    height: f64,
) -> Result<(), String> {
    let label = label_for_panel(panel_id)?;
    if let Some(existing) = app.get_webview_window(label) {
        let _ = existing.unminimize();
        let _ = existing.show();
        let _ = existing.set_focus();
        return Ok(());
    }

    let clamped_w = width.clamp(300.0, 1400.0);
    let clamped_h = height.clamp(220.0, 1100.0);

    let builder = WebviewWindowBuilder::new(app, label, WebviewUrl::App("index.html".into()))
        .title(title)
        .inner_size(clamped_w, clamped_h)
        .min_inner_size(280.0, 200.0)
        .resizable(true)
        .decorations(false)
        .shadow(true)
        .visible(true);

    let window = builder
        .build()
        .map_err(|e| format!("Failed to create detached panel window '{label}': {e}"))?;

    let _ = window.set_focus();
    Ok(())
}

pub fn close_detached_panel(app: &AppHandle, panel_id: &str) -> Result<(), String> {
    let label = label_for_panel(panel_id)?;
    if let Some(win) = app.get_webview_window(label) {
        win.close()
            .map_err(|e| format!("Failed to close detached panel '{label}': {e}"))?;
    }
    Ok(())
}

pub fn close_all_detached_panels(app: &AppHandle) {
    for label in [PANEL_RIGHT_LABEL, PANEL_TAIL_LABEL] {
        if let Some(win) = app.get_webview_window(label) {
            let _ = win.close();
        }
    }
}

pub fn handle_detached_window_event(app: &AppHandle, label: &str, event: &WindowEvent) {
    if let Some(panel_id) = panel_id_for_label(label) {
        if matches!(event, WindowEvent::CloseRequested { .. } | WindowEvent::Destroyed) {
            let _ = app.emit_to("main", "detached-panel-closed", panel_id);
        }
    }
}
