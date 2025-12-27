const { GoogleGenerativeAI } = require("@google/generative-ai");

// Array of API keys for rotation to bypass individual quota limits
const apiKeys = [
    process.env.GEMINI_API_KEY, 
    process.env.GEMINI_API_KEY_BACKUP
];
let currentKeyIndex = 0;

const summarizeTranscript = async (text) => {
    // 2025 Stable Model List
    const modelsToTry = [
        "gemini-1.5-flash", 
        "gemini-2.0-flash",
        "gemini-1.5-flash-8b"
    ];

    // Try each model in the list
    for (const modelId of modelsToTry) {
        // Rotate API keys for each model attempt to maximize success
        const activeKey = apiKeys[currentKeyIndex % apiKeys.length];
        const genAI = new GoogleGenerativeAI(activeKey);
        currentKeyIndex++;

        try {
            console.log(`Neural Link: Syncing with ${modelId} using Key_${currentKeyIndex % apiKeys.length}...`);
            const model = genAI.getGenerativeModel({ model: modelId });

            const prompt = `Summarize this bionic log into 3 clear bullet points: ${text}`;

            const result = await model.generateContent(prompt);
            const response = await result.response;
            const output = response.text();

            if (output) {
                console.log(`Link Established: ${modelId} active.`);
                return output;
            }
        } catch (err) {
            // Check specifically for Quota/Rate Limit (429) errors
            if (err.message.includes("429") || err.message.includes("Quota")) {
                console.error(`Quota Exceeded for ${modelId}. Rotating Key/Model...`);
                // Continue to next model/key iteration instead of immediate exit
                continue; 
            }
            console.warn(`Link Failed: ${modelId} - ${err.message.substring(0, 50)}`);
        }
    }

    console.error("Critical: All Neural Link endpoints and keys offline.");
    return "QUOTA_EXCEEDED"; // Return specific error to trigger "Dev Mode" or alert on frontend
};

module.exports = { summarizeTranscript };