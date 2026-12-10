"use client";

import { useEffect, useState } from "react";
import { getProfile, saveProfile } from "@/lib/profile";
import { usePwa } from "./PwaProvider";
import InstallAppButton from "./InstallAppButton";
import Toast from "./Toast";
import { CheckIcon, LockIcon, ProfileIcon, ShieldIcon } from "./Icons";

export default function ProfileSettings() {
  const [businessName, setBusinessName] = useState("");
  const [toast, setToast] = useState(null);
  const { online, serviceWorkerError } = usePwa();

  useEffect(() => {
    setBusinessName(getProfile().businessName);
  }, []);

  function handleSubmit(event) {
    event.preventDefault();
    try {
      const saved = saveProfile({ businessName });
      setBusinessName(saved.businessName);
      setToast({
        id: Date.now(),
        type: "success",
        title: "Profile saved on this device",
        message: "Your business name is stored in this browser only.",
      });
    } catch (error) {
      console.error("Could not save local profile.", error);
      setToast({
        id: Date.now(),
        type: "error",
        title: "Could not save profile",
        message: "Browser storage is unavailable or full. Please try again.",
      });
    }
  }

  return (
    <div className="profile-page">
      <header className="subpage-head">
        <div className="subpage-copy">
          <span className="eyebrow"><ProfileIcon /> Profile &amp; settings</span>
          <h1>Your profile</h1>
          <p>Set a business name and review app, privacy and connection settings.</p>
        </div>
      </header>

      <div className="profile-layout">
        <form className="panel profile-form" onSubmit={handleSubmit}>
          <div className="panel-head">
            <span className="panel-icon"><ProfileIcon /></span>
            <div>
              <h2>Business details</h2>
              <p>This name personalizes your dashboard on this device.</p>
            </div>
          </div>
          <div className="field">
            <label htmlFor="profile-business-name">Business name</label>
            <input
              id="profile-business-name"
              className="input"
              type="text"
              autoComplete="organization"
              maxLength={80}
              placeholder="e.g. Ada's Market"
              value={businessName}
              onChange={(event) => setBusinessName(event.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            <CheckIcon /> Save profile
          </button>
        </form>

        <section className="dashboard-card profile-status">
          <div className="dashboard-section-head">
            <div>
              <h2>App and data status</h2>
              <p>Business Record works with saved data on this device.</p>
            </div>
            <ShieldIcon />
          </div>
          <ul className="profile-status-list">
            <li>
              <span>Internet connection</span>
              <strong className={online === false ? "status-offline" : "status-online"}>
                {online === null ? "Checking…" : online ? "Online" : "Offline"}
              </strong>
            </li>
            <li>
              <span>Storage</span>
              <strong>Browser on this device</strong>
            </li>
            <li>
              <span>Cloud account</span>
              <strong>Not connected</strong>
            </li>
            <li>
              <span>Authentication / sync</span>
              <strong>Not configured</strong>
            </li>
          </ul>
          {serviceWorkerError ? (
            <p className="profile-warning" role="status">{serviceWorkerError}</p>
          ) : null}
          <div className="profile-install">
            <div>
              <h3>Install Business Record</h3>
              <p>Add it to your device for a full-screen app experience.</p>
            </div>
            <InstallAppButton />
          </div>
        </section>

        <section className="dashboard-card privacy-card">
          <span className="dashboard-stat-icon"><LockIcon /></span>
          <div>
            <h2>Your privacy</h2>
            <p>
              Sales calculations, expenses and this profile are stored in this
              browser only. They are not encrypted for multiple people sharing
              one device, backed up, or synchronized. Avoid saving sensitive
              personal or customer information here. Clearing browser data may
              permanently remove these records.
            </p>
            <p className="privacy-next-step">
              Login, password reset and private cloud accounts are unavailable
              until a real authentication backend is configured.
            </p>
          </div>
        </section>
      </div>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
