/*
 * INCEPT — Non-invasive timing instrumentation
 * ---------------------------------------------
 * What this does:
 *   - Measures how long each object detection call takes (Incept-Sight)
 *   - Measures how long speech recognition takes to return a result (PureVoice)
 *   - Logs everything to the browser console only — nothing appears in the app UI
 *   - Does NOT edit, replace, or touch any of your actual project files
 *
 * How to use it:
 *   1. Open your deployed INCEPT app in Chrome (the live Vercel link or localhost).
 *   2. Open DevTools: press F12 (or right-click -> Inspect), go to the "Console" tab.
 *   3. Paste this entire script into the console and press Enter.
 *      You should see: "[INCEPT-TIMING] Instrumentation active."
 *   4. Now use the app completely normally:
 *      - Start the camera / vision mode and point it at a few different objects
 *        (do this maybe 20-30 times across a few objects for a decent sample size)
 *      - Use voice capture a few times too, saying a short sentence each time
 *   5. When you're done collecting samples, type this in the console and press Enter:
 *          __inceptExport()
 *      This will:
 *      - Print summary numbers (average, median, min, max) straight to the console
 *      - Quietly download a file called incept_timing_results.json with the raw data
 *        (this is a normal file download, same as downloading a PDF — it won't
 *        show up inside the app itself)
 *
 * You can then report the printed average/median numbers directly in your paper,
 * e.g. "Across 25 on-device detections on a mid-range Android phone, average
 * detection latency was X ms (median Y ms)."
 */

(function () {
  window.__inceptVisionTimings = [];
  window.__inceptVoiceTimings = [];

  // --- Vision (Incept-Sight) timing ---
  if (typeof cocoSsd !== "undefined" && cocoSsd.load) {
    const originalLoad = cocoSsd.load;
    cocoSsd.load = async function (...args) {
      const model = await originalLoad.apply(this, args);
      const originalDetect = model.detect.bind(model);
      model.detect = async function (...detectArgs) {
        const t0 = performance.now();
        const result = await originalDetect(...detectArgs);
        const elapsed = performance.now() - t0;
        window.__inceptVisionTimings.push(elapsed);
        console.log(
          `[INCEPT-TIMING][vision] detection #${window.__inceptVisionTimings.length}: ${elapsed.toFixed(1)} ms`
        );
        return result;
      };
      return model;
    };
    console.log("[INCEPT-TIMING] Vision instrumentation active.");
  } else {
    console.log(
      "[INCEPT-TIMING] cocoSsd not found yet — paste this script BEFORE starting the camera."
    );
  }

  // --- Voice (PureVoice) timing ---
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR) {
    const originalStart = SR.prototype.start;
    SR.prototype.start = function (...args) {
      this.__inceptStartTime = performance.now();
      return originalStart.apply(this, args);
    };

    const originalAddEventListener = SR.prototype.addEventListener;
    SR.prototype.addEventListener = function (type, listener, ...rest) {
      if (type === "result") {
        const wrapped = function (event) {
          if (this.__inceptStartTime) {
            const elapsed = performance.now() - this.__inceptStartTime;
            window.__inceptVoiceTimings.push(elapsed);
            console.log(
              `[INCEPT-TIMING][voice] recognition #${window.__inceptVoiceTimings.length}: ${elapsed.toFixed(1)} ms`
            );
          }
          return listener.call(this, event);
        }.bind(this);
        return originalAddEventListener.call(this, type, wrapped, ...rest);
      }
      return originalAddEventListener.call(this, type, listener, ...rest);
    };

    // Also cover the .onresult = function(){} assignment style, which INCEPT uses
    const originalDescriptor = Object.getOwnPropertyDescriptor(
      SR.prototype,
      "onresult"
    );
    if (originalDescriptor && originalDescriptor.set) {
      Object.defineProperty(SR.prototype, "onresult", {
        set: function (fn) {
          const self = this;
          originalDescriptor.set.call(this, function (event) {
            if (self.__inceptStartTime) {
              const elapsed = performance.now() - self.__inceptStartTime;
              window.__inceptVoiceTimings.push(elapsed);
              console.log(
                `[INCEPT-TIMING][voice] recognition #${window.__inceptVoiceTimings.length}: ${elapsed.toFixed(1)} ms`
              );
            }
            return fn.call(self, event);
          });
        },
        get: originalDescriptor.get,
      });
    }
    console.log("[INCEPT-TIMING] Voice instrumentation active.");
  }

  console.log(
    "[INCEPT-TIMING] Ready. Use the app normally, then run __inceptExport() when done."
  );
})();

function __inceptStats(data, label) {
  if (!data || data.length === 0) {
    console.log(`No ${label} samples collected.`);
    return;
  }
  const sorted = [...data].sort((a, b) => a - b);
  const avg = data.reduce((a, b) => a + b, 0) / data.length;
  const median = sorted[Math.floor(sorted.length / 2)];
  console.log(`--- ${label} (n=${data.length}) ---`);
  console.log(`  average: ${avg.toFixed(1)} ms`);
  console.log(`  median:  ${median.toFixed(1)} ms`);
  console.log(`  min:     ${sorted[0].toFixed(1)} ms`);
  console.log(`  max:     ${sorted[sorted.length - 1].toFixed(1)} ms`);
}

function __inceptExport() {
  __inceptStats(window.__inceptVisionTimings, "Vision detection latency");
  __inceptStats(window.__inceptVoiceTimings, "Voice recognition latency");

  const payload = {
    collected_at: new Date().toISOString(),
    vision_detection_ms: window.__inceptVisionTimings || [],
    voice_recognition_ms: window.__inceptVoiceTimings || [],
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "incept_timing_results.json";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  console.log("Downloaded incept_timing_results.json — this file has your raw numbers.");
}
