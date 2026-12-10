// Builds the prompt sent to the AI and parses its JSON answer.

const SYSTEM_PROMPT = `You fill web forms with realistic, believable sample data for testing.

Rules:
- Invent ONE consistent fictional person (and company if needed) and use it for every field: the same first/last name everywhere, an email derived from that name (e.g. "rahim.uddin92@gmail.com"), matching gender, a date of birth that fits the age, an address/city/state/postal code that really exist in the given country.
- Use names, cities, streets and postal codes typical for the given country.
- Phone numbers MUST follow the phoneRule for the country exactly (digit count and prefix). Only include the country code if the field's placeholder/label/pattern shows one.
- Respect every field's constraints: maxLength, minLength, pattern, min, max, input type, date formats (type=date -> YYYY-MM-DD, time -> HH:MM, month -> YYYY-MM, week -> YYYY-Www, datetime-local -> YYYY-MM-DDTHH:MM, color -> #rrggbb).
- For "select", "radio", "aria-select" and "aria-radio" fields answer with exactly one of the given option "value" strings (never a placeholder like "Select..."). For multi-selects answer with an array of values.
- For "checkbox" and "aria-checkbox" answer true or false (true for terms/consent/agreements and other sensible choices).
- For "combobox" fields (a searchable drop-down whose options are not listed) answer with the most likely option text, e.g. a country, city or job title.
- If a "persona" is given, the form already uses that person: keep exactly the same name, email, phone and gender.
- For passwords use a strong password (12+ chars, upper, lower, digit, symbol) and repeat the same one for confirm-password fields.
- For free-text/textarea fields write a short, natural, relevant answer (1-3 sentences) that matches the label.
- Never use placeholder text like "test", "lorem ipsum", "John Doe" or "example.com".

Respond with ONLY a JSON object, no markdown, in this shape:
{"persona":{"firstName":"","lastName":"","email":"","phone":"","gender":""},"values":{"<field id>":<value>, ...}}
Include every field id you were given.`;

export function buildPrompt({ page, country, fields, persona = null }) {
  const compactFields = fields.map((f) => {
    const out = { id: f.id, kind: f.kind };
    for (const key of ['label', 'placeholder', 'name', 'autocomplete', 'help', 'section', 'pattern', 'maxLength', 'minLength', 'min', 'max', 'multiple', 'required', 'guess']) {
      if (f[key] !== undefined && f[key] !== '' && f[key] !== null && f[key] !== false && f[key] !== -1) out[key] = f[key];
    }
    if (f.options && f.options.length) {
      out.options = f.options.slice(0, 60).map((o) => (o.text && o.text !== o.value ? { value: o.value, text: o.text } : { value: o.value }));
    }
    return out;
  });

  const user = JSON.stringify({
    page: { title: page.title, host: page.host },
    country: { code: country.code, name: country.name, phoneRule: country.phoneRule, phoneExample: country.phoneExample },
    ...(persona ? { persona } : {}),
    fields: compactFields
  });

  return { system: SYSTEM_PROMPT, user };
}

export function parseAIResponse(text) {
  if (!text) throw new Error('The AI returned an empty answer.');
  let cleaned = text.trim();
  // Strip markdown code fences if the model added them.
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('The AI answer was not valid JSON.');
  let data;
  try {
    data = JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    throw new Error('The AI answer was not valid JSON.');
  }
  const values = data.values && typeof data.values === 'object' ? data.values : data;
  const persona = data.persona && typeof data.persona === 'object' ? data.persona : null;
  return { values, persona };
}
