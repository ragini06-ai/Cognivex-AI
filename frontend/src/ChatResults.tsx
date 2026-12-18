import { useState } from 'react'
import {
  BrainCircuit, MessageSquare, Clock,
  Cpu, Copy, Download, CheckCircle, FileText
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'

export function ChatResults({ raw, prompt }: {
  raw: string
  prompt: string
}) {
  const [copied, setCopied] = useState(false)

  const data = JSON.parse(raw)
  const r = data.result || data

  const answer: string = r.response || r.answer || ''
  const words = answer.trim()
    ? answer.trim().split(/\s+/).length
    : 0

  const formatted = answer.replace(/^(\s*)•\s+/gm, '$1- ')

  const metrics = [
    { label: 'LANGUAGE MODEL', value: r.model || 'N/A', icon: BrainCircuit },
    { label: 'RESPONSE TIME', value: r.execution_seconds + 's', icon: Clock },
    { label: 'RESPONSE WORDS', value: words, icon: FileText },
    { label: 'INFERENCE PROVIDER', value: 'Ollama', icon: Cpu }
  ]

  async function copyAnswer() {
    try {
      await navigator.clipboard.writeText(answer)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      alert('Clipboard unavailable. Use Export Response.')
    }
  }

  function exportAnswer() {
    const content = [
      'COGNIVEX AI - CHAT INTELLIGENCE',
      'Model: ' + r.model,
      'Execution: ' + r.execution_seconds + 's',
      '',
      'USER QUERY',
      prompt,
      '',
      'AI RESPONSE',
      answer
    ].join('\n')

    const url = URL.createObjectURL(
      new Blob([content], {type: 'text/plain;charset=utf-8'})
    )

    const a = document.createElement('a')
    a.href = url
    a.download = 'cognivex-chat-response.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="chat-results">

      <div className="doc-title">
        <BrainCircuit size={34}/>
        <div>
          <h2>AI Chat Intelligence</h2>
          <p>Language model response generated</p>
        </div>
      </div>

      <div className="doc-metrics">
        {metrics.map(({label, value, icon: Icon}) => (
          <div className="doc-metric" key={label}>
            <Icon size={24}/>
            <small>{label}</small>
            <strong>{value}</strong>
          </div>
        ))}
      </div>

      <div className="chat-message chat-user">
        <div className="chat-message-heading">
          <MessageSquare size={20}/>
          <strong>You</strong>
        </div>
        <div className="chat-query">{prompt}</div>
      </div>

      <div className="chat-message chat-assistant">
        <div className="chat-message-heading">
          <BrainCircuit size={24}/>
          <strong>Cognivex AI</strong>
          <span className="chat-model">{r.model}</span>
        </div>

        <div className="chat-markdown">
          <ReactMarkdown>{formatted}</ReactMarkdown>
        </div>

        <div className="doc-actions">
          <button onClick={copyAnswer}>
            {copied ? <CheckCircle size={17}/> : <Copy size={17}/>}
            {copied ? 'Copied' : 'Copy Response'}
          </button>

          <button onClick={exportAnswer}>
            <Download size={17}/> Export Response
          </button>
        </div>
      </div>

      <div className="doc-card">
        <h3>Intelligence Configuration</h3>

        <div className="doc-config">
          <span>Language Model</span>
          <strong>{r.model}</strong>

          <span>Inference Provider</span>
          <strong>Ollama</strong>

          <span>Routing Method</span>
          <strong>{data.routing?.routing_method || 'N/A'}</strong>

          <span>Execution Time</span>
          <strong>{r.execution_seconds}s</strong>

          <span>Response Mode</span>
          <strong>Single-turn generation</strong>
        </div>
      </div>

      <p className="chat-disclaimer">
        AI-generated responses may contain inaccuracies.
        Verify important information independently.
      </p>

    </div>
  )
}
