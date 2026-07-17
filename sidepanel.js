pdfjsLib.GlobalWorkerOptions.workerSrc = "pdf.worker.js";

const contentArea = document.getElementById("content-area");
let currentFontSize = 15;

document.getElementById("font-inc").addEventListener("click", () => {
  currentFontSize += 1;
  contentArea.style.fontSize = currentFontSize + "px";
});

document.getElementById("font-dec").addEventListener("click", () => {
  if (currentFontSize > 11) {
    currentFontSize -= 1;
    contentArea.style.fontSize = currentFontSize + "px";
  }
});

chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  if (tabs[0]) handleTabSetup(tabs[0]);
});

chrome.runtime.onMessage.addListener((message) => {
  if (message.action === "load_pdf") {
    parsePDFSource(message.url, message.tabId);
  }
});

function handleTabSetup(tab) {
  if (!tab.url) return;
  const url = tab.url.toLowerCase();
  if (
    url.endsWith(".pdf") ||
    url.includes(".pdf?") ||
    url.startsWith("file:///")
  ) {
    if (url.startsWith("file:///") && !url.includes(".pdf")) return;
    parsePDFSource(tab.url, tab.id);
  }
}

function parsePDFSource(pdfUrl, tabId) {
  contentArea.innerHTML = "<em>Extracting and formatting text...</em>";

  if (pdfUrl.startsWith("file:///")) {
    chrome.tabs.sendMessage(
      tabId,
      { action: "fetch_local_pdf" },
      (response) => {
        if (chrome.runtime.lastError || !response || !response.success) {
          contentArea.innerHTML = `
          <p style="color: #ff453a; font-weight: bold;">Unable to read local PDF.</p>
          <p style="font-size: 13px; color: #8e8e93; line-height: 1.4;">Make sure "Allow access to file URLs" is toggled ON in extension settings and reload the page.</p>
        `;
          return;
        }
        const rawData = new Uint8Array(response.data);
        renderPDF({ data: rawData });
      },
    );
  } else {
    renderPDF({ url: pdfUrl });
  }
}

function renderPDF(pdfSource) {
  pdfjsLib
    .getDocument(pdfSource)
    .promise.then(async (pdf) => {
      contentArea.innerHTML = "";

      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();

        const pageBlock = document.createElement("div");
        pageBlock.className = "page-block";

        const pageLabel = document.createElement("div");
        pageLabel.className = "page-label";
        pageLabel.textContent = `Page ${pageNum}`;
        pageBlock.appendChild(pageLabel);

        const pageContentDiv = document.createElement("div");
        pageContentDiv.style.whiteSpace = "pre-wrap";

        let formattedHTML = "";
        let lastY = null;

        textContent.items.forEach((item) => {
          let str = item.str;
          if (!str.trim()) return;

          const isHeading =
            item.fontName &&
            (item.fontName.toLowerCase().includes("bold") ||
              item.fontName.toLowerCase().includes("h1") ||
              (str === str.toUpperCase() && str.length > 3 && str.length < 60));

          if (lastY !== null && Math.abs(item.transform[5] - lastY) > 12) {
            formattedHTML += "<br>";
            if (Math.abs(item.transform[5] - lastY) > 20) {
              formattedHTML += "<br>";
            }
          }

          const bionicFragment = applyBionicReading(str);

          if (isHeading) {
            formattedHTML += `<div style="font-size: 1.15em; font-weight: bold; margin-top: 12px; margin-bottom: 6px; color: #0a84ff;">${bionicFragment}</div>`;
          } else {
            formattedHTML += bionicFragment + " ";
          }

          lastY = item.transform[5];
        });

        pageContentDiv.innerHTML = formattedHTML;
        pageBlock.appendChild(pageContentDiv);
        contentArea.appendChild(pageBlock);
      }
    })
    .catch((err) => {
      console.error(err);
      contentArea.innerHTML = `<p style="color: #ff453a;"><strong>Error parsing PDF document details.</strong></p>`;
    });
}

function applyBionicReading(text) {
  return text
    .split(/(\s+)/)
    .map((word) => {
      if (word.trim() === "") return word;
      const mid = Math.ceil(word.length / 2);
      const boldPart = word.substring(0, mid);
      const restPart = word.substring(mid);
      return `<span class="bionic-word"><b>${boldPart}</b>${restPart}</span>`;
    })
    .join("");
}
