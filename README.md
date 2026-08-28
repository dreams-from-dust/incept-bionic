# Incept Bionic Assistant 

A high-performance Progressive Web App (PWA) designed for universal accessibility, bridging the gap between human perception and AI-powered sensory modules.

## Key Features
* **Neural Vision (Incept-Sight):** Leverages the `coco-ssd` model via TensorFlow.js for real-time object detection through the device's lens.
* **PureVoice Audio:** Advanced Speech-to-Text transcription that generates compact "Neural Summaries" for quick cognitive processing.
* **Memory Bank:** A persistent, locally-stored archive of all sensory interactions, allowing users to "recall" past detections and transcriptions.
* **Haptic Pulse System:** Optimized for mobile immersion; uses the Vibration API to provide physical feedback (haptic pulses) during system events and sidebar interactions.
* **Neural Synthesis Kill-Switch:** A custom safety feature that instantly terminates background AI speech when navigating or refreshing to maintain system silence.

## Mobile-First Design (PWA)
* **Standalone UI:** Removes browser chrome for a native app feel.
* **Dynamic Navigation:** Includes a mobile-responsive hamburger menu and a dedicated 'X' close feature for small-screen ergonomics.
* **Offline Readiness:** Service Worker integration ensures the core "Bionic" shell remains accessible without a network.

## Technical Stack
* **Frontend:** Vanilla JavaScript (ES6+), CSS Grid/Flexbox.
* **Backend:** Node.js & Express.js.
* **Machine Learning:** TensorFlow.js / COCO-SSD.
* **APIs:** Web Speech (Recognition/Synthesis), Navigator Vibration API.

## Quick Start
1. **Sync Dependencies:** `npm install`
2. **Environment Setup:** Configure your `.env` file for API keys.
3. **Ignite System:** `node server.js`
4. **Link Access:** Open `http://localhost:5000` in a browser.

## Evaluation
Located in `/evaluation`:
* **`incept_timing_test.js`** — a non-invasive browser console script that measures Incept-Sight detection latency and PureVoice recognition latency using `performance.now()`, without modifying any app code or UI.
* **`incept_timing_results_combined.json`** — collected timing data: 49 on-device object detection samples (mean 239.6 ms) and 16 voice recognition samples (mean 5210.4 ms), after removing a double-logging artifact from the script's event hooks.

These numbers are self-collected on personal devices, not a controlled lab benchmark, and are reported as such in the accompanying paper.

## Live Demo
[Incept-Bionic Live Link](https://incept-bionic.vercel.app/)