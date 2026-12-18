import { useState } from 'react'
import {
  FileText, Database, Clock, BrainCircuit,
  Layers, Copy, Download, Search, CheckCircle
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'

type Chunk = {
  source: string
  text: string
  relevance_score?: number
}

type DocumentResult = {
  document?: string
  question?: string
  answer?: string
  llm?: string
  embedding_model?: string
  embedding_dimensions?: number
  total_chunks?: number
  total_sections?: number
  word_count?: number
  cache_hit?: boolean
  retrieval_mode?: string
  execution_seconds?: number
  generation_seconds?: number
  generated_tokens?: number
  generation_truncated?: boolean
  sources?: string[]
  retrieved_chunks?: Chunk[]
  sections?: Chunk[]
}

export function DocumentsResults({ raw }: { raw: string }) {
  const [copied, setCopied] = useState(false)

  const data = JSON.parse(raw)
  const r: DocumentResult = data.result || data

  const chunks = r.retrieved_chunks || r.sections || []
  const sources = r.sources || [...new Set(chunks.map(c => c.source))]
  const content = r.answer || chunks.map(c =>
    c.source + '\n' + c.text
  ).join('\n\n')

  const metrics = [
    { label: 'DOCUMENT', value: r.document || 'Document', icon: FileText },
    { label: 'INDEXED CHUNKS / SECTIONS', value: r.total_chunks ?? r.total_sections ?? 'N/A', icon: Layers },
    { label: 'RETRIEVED PASSAGES', value: chunks.length, icon: Search },
    { label: 'EMBEDDING DIMENSIONS', value: r.embedding_dimensions ?? 'N/A', icon: Database },
    { label: 'RETRIEVAL TIME', value: r.execution_seconds !== undefined ? r.execution_seconds + 's' : 'N/A', icon: Clock },
    { label: 'GENERATION TIME', value: r.generation_seconds !== undefined ? r.generation_seconds + 's' : 'N/A', icon: BrainCircuit }
  ]

  async function copyText() {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      alert('Clipboard unavailable. Use Export TXT instead.')
    }
  }

  function downloadText() {
    const blob = new Blob([content], {
      type: 'text/plain;charset=utf-8'
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'cognivex-document-analysis.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="doc-results">

      <div className="doc-title">
        <FileText size={32}/>
        <div>
          <h2>Document & RAG Intelligence</h2>
          <p>Document processing completed successfully</p>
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

      {r.question && <div className="doc-card">
        <h3>Document Query</h3>
        <p>{r.question}</p>
      </div>}

      {r.answer && <div className="doc-card">
        <h3>AI Generated Answer</h3>
        <div className="doc-answer">
          <ReactMarkdown>{r.answer}</ReactMarkdown>
        </div>
        {r.generation_truncated && <p className="doc-warning">
          Generation reached its output limit.
        </p>}
      </div>}

      <div className="doc-actions">
        <button onClick={copyText}>
          {copied ? <CheckCircle size={17}/> : <Copy size={17}/>}
          {copied ? 'Copied' : 'Copy Text'}
        </button>
        <button onClick={downloadText}>
          <Download size={17}/> Export TXT
        </button>
      </div>

      {sources.length > 0 && <div className="doc-card">
        <h3>Retrieved Evidence Sources</h3>
        <div className="doc-sources">
          {sources.map(source => (
            <span key={source}><FileText size={15}/> {source}</span>
          ))}
        </div>
      </div>}

      {chunks.length > 0 && <div className="doc-card">
        <h3>Retrieved Document Passages</h3>

        {chunks.map((chunk, i) => (
          <div className="doc-chunk" key={i}>
            <div className="doc-chunk-header">
              <strong>Passage {i + 1} - {chunk.source}</strong>
              {chunk.relevance_score !== undefined &&
                <span>Similarity: {chunk.relevance_score.toFixed(4)}</span>}
            </div>

            {chunk.relevance_score !== undefined &&
              <div className="doc-track">
                <div style={{
                  width: Math.max(0, Math.min(100,
                    chunk.relevance_score * 100)) + '%'
                }}/>
              </div>}

            <p>{chunk.text}</p>
          </div>
        ))}
      </div>}

      <div className="doc-card">
        <h3>RAG Engine Configuration</h3>
        <div className="doc-config">
          <span>Embedding Model</span>
          <strong>{r.embedding_model || 'Not used'}</strong>

          <span>Language Model</span>
          <strong>{r.llm || 'Not used'}</strong>

          <span>Retrieval Mode</span>
          <strong>{r.retrieval_mode || 'Text extraction'}</strong>

          <span>Document Cache</span>
          <strong>{r.cache_hit === undefined ? 'N/A' :
            r.cache_hit ? 'Cache Hit' : 'Cache Miss'}</strong>

          <span>Generated Tokens</span>
          <strong>{r.generated_tokens ?? 'N/A'}</strong>

          <span>Compute Infrastructure</span>
          <strong>Local CPU</strong>
        </div>
      </div>

    </div>
  )
}
