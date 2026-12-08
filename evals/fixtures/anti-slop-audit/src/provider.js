export const provider = {
  async translate(text, target) {
    const r = await fetch(process.env.PROVIDER_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.PROVIDER_KEY}` },
      body: JSON.stringify({ text, target }),
    });
    if (!r.ok) throw new Error(`provider_${r.status}`);
    const body = await r.json();
    return { text: body.text, model: body.model, billedChars: body.usage.characters };
  },
  async *translateStream(text, target) {
    const r = await fetch(`${process.env.PROVIDER_URL}/stream`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.PROVIDER_KEY}` },
      body: JSON.stringify({ text, target }),
    });
    for await (const line of r.body) yield JSON.parse(line);
  },
};
