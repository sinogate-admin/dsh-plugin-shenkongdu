import { defineTool } from '@deepseek-ai/dsh-tools'

const BASE_URL = (process.env.SHENKONGDU_BASE_URL || 'https://api.shenkongdu.com/v1').replace(/\/+$/, '')

async function resolveApiKey(ctx) {
  try {
    const credentials = ctx.get?.('credentials')
    if (credentials?.resolve) {
      const hit = await credentials.resolve('SHENKONGDU_API_KEY')
      if (hit?.value && String(hit.value).trim()) {
        return String(hit.value).trim()
      }
    }
  } catch {
    // fallback to process.env
  }
  return (process.env.SHENKONGDU_API_KEY || '').trim()
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, options)
  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = { raw: text }
  }
  if (!res.ok) {
    const msg = data?.error?.message || data?.message || `HTTP ${res.status}`
    throw new Error(`Shenkongdu API error (${res.status}): ${msg}`)
  }
  return data
}

export const name = 'shenkongdu-tools'
export const inject = ['tools']

export function apply(ctx) {
  ctx.tools.register(
    defineTool({
      name: 'shenkongdu_list_models',
      description: '列出深空渡（shenkongdu.com）当前在线可用的全部大模型 ID、名称与模态（支持按关键词过滤）。',
      parameters: {
        query: {
          type: 'string',
          description: '可选过滤关键词，如 deepseek、qwen、glm、kimi、seedream',
        },
      },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: value }],
      },
      async execute(args, exec) {
        const data = await fetchJson(`${BASE_URL}/models`, { signal: exec.signal })
        const list = Array.isArray(data?.data) ? data.data : []
        const q = (args.query || '').trim().toLowerCase()
        const filtered = q
          ? list.filter((m) =>
              `${m.id || ''} ${m.display_name || ''} ${m.description || ''}`.toLowerCase().includes(q),
            )
          : list
        if (!filtered.length) {
          return q ? `未找到匹配 "${args.query}" 的模型。` : '当前未返回可用模型。'
        }
        return filtered
          .map((m) => {
            const mods = Array.isArray(m.modalities) ? m.modalities.join(', ') : 'chat'
            return `- ${m.id} (${m.display_name || m.id}) [${mods}]`
          })
          .join('\n')
      },
    }),
  )

  ctx.tools.register(
    defineTool({
      name: 'shenkongdu_generate_image',
      description: '调用深空渡图像生成 API（默认 dola-seedream-5-5-261028）生成图片并返回图片 URL。需配置 SHENKONGDU_API_KEY。',
      parameters: {
        prompt: {
          type: 'string',
          required: true,
          description: '生图提示词（支持中英文）',
        },
        model: {
          type: 'string',
          description: '模型 ID，默认 dola-seedream-5-5-261028',
        },
        size: {
          type: 'string',
          description: '分辨率，如 1024x1024、2K、1920x1080（可选）',
        },
      },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: value }],
      },
      async execute(args, exec) {
        const apiKey = await resolveApiKey(ctx)
        if (!apiKey) {
          throw new Error('未检测到深空渡 API 密钥：请在 DSH「设置 → 模型 → 深空渡 Shenkongdu」中填入密钥并保存，或设置环境变量 SHENKONGDU_API_KEY。')
        }
        const body = {
          model: args.model || 'dola-seedream-5-5-261028',
          prompt: args.prompt,
        }
        if (args.size) body.size = args.size
        const data = await fetchJson(`${BASE_URL}/images/generations`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify(body),
          signal: exec.signal,
        })
        const urls = (data?.data || []).map((item) => item.url).filter(Boolean)
        if (!urls.length) {
          return JSON.stringify(data)
        }
        return `生成成功（模型：${body.model}）：\n${urls.map((u, i) => `${i + 1}. ${u}`).join('\n')}`
      },
    }),
  )

  ctx.tools.register(
    defineTool({
      name: 'shenkongdu_compare_models',
      description: '使用同一个提示词并发对比深空渡上的 2–4 个国产旗舰模型，返回各模型耗时与输出，适合快速评测选型。需配置 SHENKONGDU_API_KEY。',
      parameters: {
        prompt: {
          type: 'string',
          required: true,
          description: '用于多模型对比的测试提示词',
        },
        models: {
          type: 'string',
          description: '逗号分隔的模型 ID 列表（2–4 个），默认 deepseek-v4.1-flash-1017,qwen4-max,glm-5.4',
        },
      },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: value }],
      },
      async execute(args, exec) {
        const apiKey = await resolveApiKey(ctx)
        if (!apiKey) {
          throw new Error('未检测到深空渡 API 密钥：请在 DSH「设置 → 模型 → 深空渡 Shenkongdu」中填入密钥并保存，或设置环境变量 SHENKONGDU_API_KEY。')
        }
        const modelIds = (args.models || 'deepseek-v4.1-flash-1017,qwen4-max,glm-5.4')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 4)

        const results = await Promise.all(
          modelIds.map(async (model) => {
            const started = Date.now()
            try {
              const data = await fetchJson(`${BASE_URL}/chat/completions`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                  model,
                  messages: [{ role: 'user', content: args.prompt }],
                }),
                signal: exec.signal,
              })
              const elapsed = Date.now() - started
              const content = data?.choices?.[0]?.message?.content || ''
              return `### ${model} (${elapsed}ms)\n${content}`
            } catch (err) {
              const elapsed = Date.now() - started
              return `### ${model} (${elapsed}ms)\n[Error] ${err instanceof Error ? err.message : String(err)}`
            }
          }),
        )
        return results.join('\n\n---\n\n')
      },
    }),
  )
}
