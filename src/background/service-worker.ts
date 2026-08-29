/// <reference types="chrome"/>
import type { Message } from "../shared/types";

console.log("Service Worker loaded");

chrome.runtime.onInstalled.addListener(() => {
  console.log("Extension installed");
});

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) {
    return;
  }

  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      alert("Hello");
    },
  });
});

// Example message listener
chrome.runtime.onMessage.addListener(
  (
    message: Message,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: unknown) => void,
  ) => {
    if (message.type === "CONTENT_SCRIPT_LOADED") {
      console.log("[myext] Content script handshake received", {
        tabId: sender.tab?.id,
        url: message.url,
      });
    }

    if (message.type === "GET_STATUS") {
      sendResponse({ status: "Ready" });
    }
    return true;
  },
);
