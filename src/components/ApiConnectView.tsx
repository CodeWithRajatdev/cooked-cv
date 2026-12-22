import { useState } from 'react'

type Lang = 'curl' | 'js' | 'python'

interface ApiConnectViewProps {
  userId: string
}

const BASE = 'https://unified-memory.memrail.workers.dev'

export function ApiConnectView({ userId }: ApiConnectViewProps) {
  const [lang, setLang] = useState<Lang>('curl')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const snippets: Record<Lang, Array<{ num: number; title: string; endpoint: string; code: string }>> = {
    curl: [
      {
        num: 1,
        title: 'Chat & Auto-Learn',
        endpoint: 'POST /api/chat',
        code: `curl -X POST ${BASE}/api/chat -H "content-type: application/json" -d '{"user_id":"${userId}","agent":"producktive","message":"I build AI tools in Pune"}'`,
      },
      {
        num: 2,
        title: 'Recall in Any Agent',
        endpoint: 'GET /api/memories/search',
        code: `curl "${BASE}/api/memories/search?user_id=${userId}&q=where+do+I+live"`,
      },
      {
        num: 3,
        title: 'Ask the Council',
        endpoint: 'POST /api/council',
        code: `curl -X POST ${BASE}/api/council -H "content-type: application/json" -d '{"user_id":"${userId}","message":"Best architecture for multi-agent memory?"}'`,
      },
    ],
    js: [
      {
        num: 1,
        title: 'Chat & Auto-Learn',
        endpoint: 'POST /api/chat',
        code: `await fetch("${BASE}/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ user_id: "${userId}", agent: "producktive", message: "I build AI tools in Pune" }) })`,
      },
      {
        num: 2,
        title: 'Recall in Any Agent',
        endpoint: 'GET /api/memories/search',
        code: `const res = await fetch("${BASE}/api/memories/search?user_id=${userId}&q=pune").then(r => r.json())`,
      },
      {
        num: 3,
        title: 'Ask the Council',
        endpoint: 'POST /api/council',
        code: `await fetch("${BASE}/api/council", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ user_id: "${userId}", message: "Plan our launch" }) })`,
      },
    ],
    python: [
      {
        num: 1,
        title: 'Chat & Auto-Learn',
        endpoint: 'POST /api/chat',
        code: `requests.post("${BASE}/api/chat", json={"user_id": "${userId}", "agent": "producktive", "message": "I build AI tools in Pune"})`,
      },
      {
        num: 2,
        title: 'Recall in Any Agent',
        endpoint: 'GET /api/memories/search',
        code: `requests.get("${BASE}/api/memories/search", params={"user_id": "${userId}", "q": "pune"}).json()`,
      },
      {
        num: 3,
        title: 'Ask the Council',
        endpoint: 'POST /api/council',
        code: `requests.post("${BASE}/api/council", json={"user_id": "${userId}", "message": "Plan our launch"}).json()`,
      },
    ],
  }

  function handleCopy(id: string, code: string) {
    navigator.clipboard.writeText(code).then(() => {
      setCopiedId(id)
      window.setTimeout(() => setCopiedId(null), 1500)
    })
  }

  return (
    <section className="api-connect-wrap">
      <div className="api-connect-head">
        <h2>Connect Your Agent</h2>
        <p>Any local or cloud bot, script, or AI app shares the same ProDucktive Memory Vault in 3 calls.</p>
      </div>

      <div className="api-card-shell">
        <div className="api-lang-bar">
          <button
            type="button"
            className={`lang-pill ${lang === 'curl' ? 'is-active' : ''}`}
            onClick={() => setLang('curl')}
          >
            cURL
          </button>
          <button
            type="button"
            className={`lang-pill ${lang === 'js' ? 'is-active' : ''}`}
            onClick={() => setLang('js')}
          >
            JavaScript
          </button>
          <button
            type="button"
            className={`lang-pill ${lang === 'python' ? 'is-active' : ''}`}
            onClick={() => setLang('python')}
          >
            Python
          </button>
        </div>

        <div className="api-rows">
          {snippets[lang].map((item) => {
            const key = `${lang}-${item.num}`
            return (
              <div key={key} className="api-row">
                <div className="api-row-meta">
                  <span className="num-circle">{item.num}</span>
                  <div>
                    <div className="api-row-title">{item.title}</div>
                    <div className="api-row-ep">{item.endpoint}</div>
                  </div>
                </div>

                <div className="api-code-box">
                  <code>{item.code}</code>
                  <button
                    type="button"
                    className="btn-copy-yellow"
                    onClick={() => handleCopy(key, item.code)}
                  >
                    {copiedId === key ? 'COPIED' : 'COPY'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        <div className="api-footer-green">
          <span>● LIVE: {BASE}</span>
          <span>NO API KEY REQUIRED · OPEN REST API</span>
        </div>
      </div>
    </section>
  )
}
