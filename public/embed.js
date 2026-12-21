/**
 * Burnline Embeddable Widget (<script> bonus)
 * Usage:
 *   <script
 *     src="https://your-burnline-domain.vercel.app/embed.js"
 *     data-model="gpt-6.3-astra"
 *     data-requests="40000"
 *     data-in="2800"
 *     data-out="450"
 *   ></script>
 */
(function () {
  var script = document.currentScript;
  if (!script) return;

  var parsedUrl;
  try {
    parsedUrl = new URL(script.src);
  } catch (e) {
    return;
  }
  if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
    return;
  }
  var baseUrl = parsedUrl.origin;
  var params = new URLSearchParams();

  var model = script.getAttribute("data-model");
  var requests = script.getAttribute("data-requests");
  var avgIn = script.getAttribute("data-in");
  var avgOut = script.getAttribute("data-out");

  if (model) params.set("model", model);
  if (requests) params.set("requests", requests);
  if (avgIn) params.set("in", avgIn);
  if (avgOut) params.set("out", avgOut);

  var iframe = document.createElement("iframe");
  iframe.src = baseUrl + "/embed?" + params.toString();
  iframe.title = "Burnline LLM Cost Estimator";
  iframe.loading = "lazy";
  iframe.style.width = "100%";
  iframe.style.maxWidth = "460px";
  iframe.style.height = "345px";
  iframe.style.border = "0";
  iframe.style.background = "transparent";
  iframe.style.display = "block";
  iframe.setAttribute("sandbox", "allow-scripts allow-popups allow-same-origin");

  script.parentNode.insertBefore(iframe, script.nextSibling);
})();
