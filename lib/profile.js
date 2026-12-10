export const PROFILE_KEY = "business-record:profile:v1";
export const PROFILE_EVENT = "business-record:profile-updated";

export function getProfile() {
  if (typeof window === "undefined") return { businessName: "" };
  try {
    const parsed = JSON.parse(window.localStorage.getItem(PROFILE_KEY) || "{}");
    return {
      businessName:
        typeof parsed.businessName === "string" ? parsed.businessName : "",
    };
  } catch {
    return { businessName: "" };
  }
}

export function saveProfile(profile) {
  if (typeof window === "undefined") {
    throw new Error("Profile storage is only available in a browser.");
  }
  const saved = {
    businessName: String(profile.businessName || "")
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 80),
  };
  window.localStorage.setItem(PROFILE_KEY, JSON.stringify(saved));
  window.dispatchEvent(new CustomEvent(PROFILE_EVENT));
  return saved;
}

export function subscribeToProfile(callback) {
  if (typeof window === "undefined") return () => {};
  const handleCustom = () => callback();
  const handleStorage = (event) => {
    if (event.key === PROFILE_KEY || event.key === null) callback();
  };
  window.addEventListener(PROFILE_EVENT, handleCustom);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(PROFILE_EVENT, handleCustom);
    window.removeEventListener("storage", handleStorage);
  };
}
