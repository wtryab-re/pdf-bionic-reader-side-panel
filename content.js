// 1. LOCAL PDF BYPASS: Route the request through background.js to prevent CORS errors
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "fetch_local_pdf") {
    // Ask background.js (which has elevated origin privileges) to fetch the file path
    chrome.runtime.sendMessage(
      {
        action: "fetch_local_file_data",
        url: window.location.href,
      },
      (response) => {
        sendResponse(response);
      },
    );
    return true; // Keep message channel open for async response
  }
});

// 2. PERPETUAL FAB: Create the floating action button
function injectFAB() {
  if (document.getElementById("bionic-reader-fab")) return;

  const fab = document.createElement("button");
  fab.id = "bionic-reader-fab";
  fab.innerHTML = "📖 Open Bionic Reader";

  Object.assign(fab.style, {
    position: "fixed",
    bottom: "30px",
    right: "30px",
    zIndex: "2147483647", // Max z-index to stay visible on top of everything
    padding: "12px 20px",
    fontSize: "14px",
    fontWeight: "600",
    color: "#ffffff",
    backgroundColor: "#0a84ff",
    border: "none",
    borderRadius: "30px",
    cursor: "pointer",
    boxShadow: "0px 4px 12px rgba(0, 0, 0, 0.4)",
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    transition: "transform 0.2s ease, background-color 0.2s ease",
  });

  fab.addEventListener("mouseenter", () => {
    fab.style.backgroundColor = "#0070e0";
    fab.style.transform = "scale(1.05)";
  });
  fab.addEventListener("mouseleave", () => {
    fab.style.backgroundColor = "#0a84ff";
    fab.style.transform = "scale(1)";
  });

  fab.addEventListener("click", () => {
    chrome.runtime.sendMessage({ action: "user_triggered_open" });
  });

  (document.body || document.documentElement).appendChild(fab);
}

// 3. INITIALIZATION & OBSERVATION
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", injectFAB);
} else {
  injectFAB();
}

const observer = new MutationObserver(() => {
  const fabStillExists = document.getElementById("bionic-reader-fab");
  if (!fabStillExists) {
    injectFAB();
  }
});

observer.observe(document.documentElement, {
  childList: true,
  subtree: true,
});
