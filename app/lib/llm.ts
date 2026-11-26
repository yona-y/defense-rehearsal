const DEFAULT_BASE_URL = "https://api.deepseek.com";
const DEFAULT_MODEL = "deepseek-flash";

export async function chatRaw(system: string, user: string, images?: string[]): Promise<string> {
  const baseUrl = process.env.MODEL_BASE_URL || DEFAULT_BASE_URL;
  const apiKey = process.env.MODEL_API_KEY;
  const model = process.env.MODEL_NAME || DEFAULT_MODEL;
  if (!apiKey) {
    throw new Error("缺少 MODEL_API_KEY，请在 app/.env.local 里配置");
  }

  const userContent =
    images && images.length > 0
      ? [
          { type: "text", text: user },
          ...images.map((url) => ({ type: "image_url", image_url: { url } })),
        ]
      : user;

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: userContent },
      ],
      temperature: 0.2,
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`模型请求失败 ${res.status}: ${text.slice(0, 300)}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("模型返回为空");
  }
  return content;
}

export function parseJson<T>(content: string): T {
  const trimmed = content.trim();
  const noFence = trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const start = noFence.indexOf("{");
  const end = noFence.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("模型输出不含 JSON 对象");
  }
  return JSON.parse(noFence.slice(start, end + 1)) as T;
}

export async function chatJson<T>(system: string, user: string, images?: string[]): Promise<T> {
  const content = await chatRaw(system, user, images);
  return parseJson<T>(content);
}
