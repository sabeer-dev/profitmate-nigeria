"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { usePwa } from "./PwaProvider";
import { CloseIcon, InfoIcon, ShareIcon } from "./Icons";

export default function InstallAppButton({ className = "btn btn-primary" }) {
  const { installPrompt, installed, ios, setInstallPrompt } = usePwa();
  const [showInstructions, setShowInstructions] = useState(false);
  const [feedback, setFeedback] = useState("");

  async function handleInstall() {
    setFeedback("");
    if (!installPrompt) {
      setShowInstructions(true);
      return;
    }

    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setInstallPrompt(null);
      if (choice?.outcome === "accepted") {
        setFeedback("Follow your browser’s prompt to finish installing.");
      } else {
        setFeedback("Installation was cancelled. You can try again anytime.");
      }
    } catch (error) {
      console.error("The app install prompt could not be opened.", error);
      setFeedback("Your browser couldn’t start installation. Use its menu instead.");
    }
  }

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={handleInstall}
        disabled={installed}
      >
        {installed ? "App installed" : "Install App"}
      </button>
      {feedback ? (
        <p className="install-feedback" role="status">
          {feedback}
        </p>
      ) : null}
      {showInstructions ? createPortal(
        <div
          className="modal-overlay install-guidance-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowInstructions(false);
            }
          }}
        >
          <section
            className="modal install-guidance"
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-guidance-title"
          >
            <div className="modal-head">
              <div>
                <span className="modal-kicker">Install the app</span>
                <h2 id="install-guidance-title">Add Business Record to your device</h2>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close install instructions"
                onClick={() => setShowInstructions(false)}
              >
                <CloseIcon />
              </button>
            </div>
            {ios ? (
              <ol className="install-steps">
                <li>
                  <ShareIcon />
                  <span>
                    In Safari, tap <strong>Share</strong> at the bottom of the
                    screen.
                  </span>
                </li>
                <li>
                  <InfoIcon />
                  <span>
                    Choose <strong>Add to Home Screen</strong>, then tap{" "}
                    <strong>Add</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="install-steps">
                <li>
                  <InfoIcon />
                  <span>
                    Open this site’s browser menu and choose{" "}
                    <strong>Install app</strong> or{" "}
                    <strong>Add to Home screen</strong>.
                  </span>
                </li>
                <li>
                  <InfoIcon />
                  <span>
                    Confirm the prompt. The app will open in its own window
                    without the usual address bar.
                  </span>
                </li>
              </ol>
            )}
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowInstructions(false)}
            >
              Got it
            </button>
          </section>
        </div>,
        document.body,
      ) : null}
    </>
  );
}
