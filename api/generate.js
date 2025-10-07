// api/generate.js
// This is a Node.js serverless function that will run on Vercel.

export default async function handler(req, res) {
  // 1. Only allow POST requests for security.
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  // 2. Securely get the API key from server-side environment variables.
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.error('API key not configured on the server.');
    return res.status(500).json({ error: 'Server configuration error: API key is missing.' });
  }

  try {
    // 3. Get the prompt and text from the frontend request body.
    const { prompt, textToProcess } = req.body;

    if (!prompt || !textToProcess) {
      return res.status(400).json({ error: 'Bad Request: Missing prompt or textToProcess in the request body.' });
    }

    // 4. Construct the prompt and payload for the actual Gemini API call.
    const fullPrompt = `${prompt}\n\nAquí está el texto:\n\n---\n${textToProcess}\n---`;
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;
    const payload = {
      contents: [{ parts: [{ text: fullPrompt }] }],
    };

    // 5. Make the API call to Google Gemini.
    const geminiResponse = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    // Handle errors from the Gemini API.
    if (!geminiResponse.ok) {
      const errorText = await geminiResponse.text();
      console.error('Gemini API Error:', errorText);
      return res.status(geminiResponse.status).json({ error: `Error from AI service: ${geminiResponse.statusText}` });
    }

    const data = await geminiResponse.json();
    
    // Extract the generated text, with checks to prevent errors if the structure is unexpected.
    const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // 6. Send the successful response back to the frontend.
    res.status(200).json({ text: generatedText });

  } catch (err) {
    // Handle any other unexpected errors during the process.
    console.error('Internal Proxy Error:', err);
    res.status(500).json({ error: `An internal server error occurred.` });
  }
}
