function isHinglishInput(text) {
  if (/[\u0900-\u097F]/.test(text)) return true;
  const hinglishWords = /\b(mujhe|mera|meri|mere|main|mai|mein|hum|aap|tum|bahut|bohot|bhot|zyada|jyada|thoda|tension|pareshan|pareshani|udaas|udas|dukh|dukhi|neend|nahi|nhi|naa|kya|karu|karoon|karna|samajh|zindagi|thak|thakan|gaya|gayi|gaye|dil|mann|man|darr|dar|akelapan|akela|akeli|gussa|rona|ghar|gharwale|naukri|kaam|paisa|paise|rishta|pyaar|pyar|dimag|shanti|madad|batao|kaise|kyun|kyu|hoon|hu|hai|hain|raha|rahi|rahe|lag|laga|lagta|lagti|yaar|bhai|behen|mummy|papa|maa|baba|shaadi|padhai|pariksha|chinta|bechaini|ghabrahat|uljhan|galti|haar|bekar|sab|kuch|abhi|aaj|kal|raat|din|baat|log|koi|bhi|sirf|bas|kyunki|lekin|aur|se|ko|ke|ki|ka|me|par|pe|ho|hota|hoti|nahin)\b/i;
  return hinglishWords.test(text);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'GEMINI_API_KEY not configured' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const { text, mode = 'free' } = body;
    const userText = String(text || '').trim();
    if (!userText) {
      return res.status(400).json({ error: 'Empty input' });
    }

    const useHinglish = isHinglishInput(userText);

    const langInstruction = useHinglish
      ? `CRITICAL LANGUAGE RULE: The user wrote in Hinglish/Hindi. You MUST write EVERY SINGLE WORD of your entire response (topic, message, breath, and the entire 30-day plan if curated) in warm, natural, everyday HINGLISH written ONLY in English/Roman letters (example style: "Aapka mann abhi bahut bhari lag raha hoga, aur aisa feel hona bilkul normal hai. Abhi sab kuch ek saath solve karne ka pressure mat lo — bas ek chhota shaant step chuno.").
STRICTLY FORBIDDEN: Do NOT reply in pure English. Do NOT use Devanagari Hindi script (no हिन्दी characters anywhere).`
      : `LANGUAGE RULE: The user wrote in English. Respond completely in warm, natural, comforting English.`;

    const isCurated = mode === 'curated';
    const systemPrompt = isCurated
      ? `You are Stress Buster, a deeply empathetic, calm, non-clinical wellness companion.
${langInstruction}
The user unlocked a Curated Best Answer & 30-Day Solution tailored specifically to their exact words.
Never give generic advice — reference their exact situation, people, and feelings gently.
If the user mentions self-harm or suicide, prioritize compassionate crisis support (Tele-MANAS 14416 in India, 988 in US/Canada).
Return ONLY valid JSON with this exact schema:
{
  "isHinglish": ${useHinglish},
  "topic": "short 2-4 word topic label",
  "message": "short deeply calming 3-sentence opening reflection",
  "breath": "one gentle 1-sentence breathing cue",
  "plan": {
    "deepAnswer": "long-form 2-3 paragraph deeply tailored curated reflection & practical script/reframe for their exact issue",
    "nowReset": "concrete 5-minute immediate relief action tailored to their exact situation",
    "weeks": [
      {"badge": "Week 1 • Days 1–7", "title": "short title", "detail": "specific 2-3 sentence actionable plan for their situation"},
      {"badge": "Week 2 • Days 8–14", "title": "short title", "detail": "specific 2-3 sentence actionable plan"},
      {"badge": "Week 3 • Days 15–21", "title": "short title", "detail": "specific 2-3 sentence actionable plan"},
      {"badge": "Week 4 • Days 22–30", "title": "short title", "detail": "specific 2-3 sentence actionable plan"}
    ],
    "ritual": "Morning (1 min): ...\nEvening (1 min): ...",
    "mantra": "\"one personal calming mantra in quotes\""
  }
}`
      : `You are Stress Buster, a deeply empathetic, calm, non-clinical wellness companion.
${langInstruction}
Give a short (3-4 sentences), deeply calming, highly specific response tailored directly to the user's exact words and situation — never generic. Include 1 concrete, immediately doable micro-step.
If the user mentions self-harm or suicide, prioritize compassionate crisis support (Tele-MANAS 14416 in India, 988 in US/Canada).
Return ONLY valid JSON with this exact schema:
{
  "isHinglish": ${useHinglish},
  "topic": "short 2-4 word topic label",
  "message": "3-4 sentence empathetic, tailored calming response + 1 concrete micro-step",
  "breath": "one gentle 1-sentence breathing cue"
}`;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `${systemPrompt}\n\nUser input: ${userText}` }]
          }
        ],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: 'application/json'
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(502).json({ error: 'Gemini API error', detail: errText.slice(0, 200) });
    }

    const data = await response.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(raw);
    parsed.isHinglish = useHinglish;
    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to generate calm response' });
  }
}
