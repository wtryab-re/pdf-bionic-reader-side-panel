// Enable the side panel when the extension is installed
chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error) => console.error(error));
});

// Helper function to notify side panel of current PDF state
function notifySidePanel(tab) {
  if (!tab || !tab.url) return;
  const url = tab.url.toLowerCase();

  if (
    url.endsWith(".pdf") ||
    url.includes(".pdf?") ||
    url.startsWith("file:///")
  ) {
    if (url.startsWith("file:///") && !url.includes(".pdf")) return;

    chrome.runtime
      .sendMessage({
        action: "load_pdf",
        url: tab.url,
        tabId: tab.id,
      })
      .catch(() => {
        // Safe to ignore if side panel isn't active
      });
  }
}

// 1. BYPASS CORS: Read local file:// paths on behalf of content.js
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "fetch_local_file_data" && request.url) {
    fetch(request.url)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP status ${response.status}`);
        return response.arrayBuffer();
      })
      .then((buffer) => {
        const uint8Array = new Uint8Array(buffer);
        sendResponse({ success: true, data: Array.from(uint8Array) });
      })
      .catch((error) => {
        sendResponse({ success: false, error: error.message });
      });
    return true; // Keep message channel open for async response
  }

  // 2. Gesture click handler to slide open the side panel
  if (request.action === "user_triggered_open" && sender.tab) {
    chrome.sidePanel
      .open({ tabId: sender.tab.id })
      .then(() => {
        setTimeout(() => {
          notifySidePanel(sender.tab);
        }, 500);
      })
      .catch((err) =>
        console.error("Error opening side panel via gesture:", err),
      );
  }
});

// Auto-trigger parsing when switching tabs
chrome.tabs.onActivated.addListener((activeInfo) => {
  chrome.tabs.get(activeInfo.tabId, (tab) => {
    notifySidePanel(tab);
  });
});

// Auto-trigger parsing when a tab reloads
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete") {
    notifySidePanel(tab);
  }
});
