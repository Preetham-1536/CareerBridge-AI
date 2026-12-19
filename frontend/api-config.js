window.cbApiBase = location.hostname === "preetham-1536.github.io" ? "https://careerbridge-ai-vood.onrender.com" : "";
window.cbTransportFetch = function(url, options) {
  return fetch(typeof url === "string" && url.startsWith("/api/") ? window.cbApiBase + url : url, options);
};
