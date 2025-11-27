// Final test: Verify gemini-2.5-flash works with generateContent
const apiKey = 'AIzaSyAmRYfUJ3clTG1ag32RABaZcgLIVj4XIaw';
const model = 'gemini-2.5-flash';
const baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models';

async function testGenerateContent() {
    console.log(`🧪 Testing ${model} with generateContent...\n`);

    const url = `${baseUrl}/${model}:generateContent?key=${apiKey}`;

    const payload = {
        contents: [{
            parts: [{ text: 'Say "Hello, I am working!" in exactly those words.' }]
        }],
        generationConfig: {
            temperature: 0.1,
            topK: 1,
            topP: 1,
        }
    };

    try {
        console.log(`📡 POST ${url.replace(apiKey, 'API_KEY')}`);
        console.log(`📦 Payload:`, JSON.stringify(payload, null, 2));

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        console.log(`\n📊 Response Status: ${response.status} ${response.statusText}`);

        const data = await response.json();

        if (!response.ok) {
            console.error('\n❌ API Error:', JSON.stringify(data, null, 2));
            return;
        }

        if (data.candidates && data.candidates.length > 0 && data.candidates[0].content) {
            const text = data.candidates[0].content.parts[0].text;
            console.log(`\n✅ SUCCESS!`);
            console.log(`📝 Response: "${text}"`);
            console.log(`\n💡 Configuration is CORRECT:`);
            console.log(`   - Endpoint: ${baseUrl}`);
            console.log(`   - Model: ${model}`);
            console.log(`   - Method: generateContent`);
        } else {
            console.log('\n⚠️ Unexpected response structure:', JSON.stringify(data, null, 2));
        }

    } catch (error) {
        console.error('\n❌ Network/Fetch Error:', error.message);
    }
}

testGenerateContent();
