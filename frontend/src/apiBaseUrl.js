const configuredApiUrl = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");

const apiBaseUrl =
  /^https?:\/\//i.test(configuredApiUrl) && !/\/api$/i.test(configuredApiUrl)
    ? `${configuredApiUrl}/api`
    : configuredApiUrl;

export default apiBaseUrl;
