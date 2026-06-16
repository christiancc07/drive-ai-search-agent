import OpenAI from 'openai';
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function analyzeImages(base64Images, contextName = '') {
  const content = [
    {
      type: 'text',
      text: `Analyze this media from Google Drive named "${contextName}". Return strict JSON with: description string, tags array of visible objects/scenes/people/brands/colors/actions. Include simple searchable words like banana, food, beach, car, laptop if visible. Do not invent objects.`
    },
    ...base64Images.map((b64) => ({
      type: 'image_url',
      image_url: { url: `data:image/jpeg;base64,${b64}` }
    }))
  ];

  const response = await client.chat.completions.create({
    model: 'gpt-5.5',
    messages: [{ role: 'user', content }],
    response_format: { type: 'json_object' }
  });

  try {
    const parsed = JSON.parse(response.choices[0].message.content);
    return { description: parsed.description || '', tags: parsed.tags || [] };
  } catch {
    return { description: response.choices[0].message.content || '', tags: [] };
  }
}
