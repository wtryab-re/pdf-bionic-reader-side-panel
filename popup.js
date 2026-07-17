document
  .getElementById("open-panel-btn")
  .addEventListener("click", async () => {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (tab) {
      await chrome.sidePanel.open({ tabId: tab.id });
      const url = tab.url.toLowerCase();
      if (
        url.endsWith(".pdf") ||
        url.includes(".pdf?") ||
        url.startsWith("file:///")
      ) {
        setTimeout(() => {
          chrome.runtime
            .sendMessage({
              action: "load_pdf",
              url: tab.url,
              tabId: tab.id,
            })
            .catch(() => {});
        }, 500);
      }
    }
    window.close();
  });
