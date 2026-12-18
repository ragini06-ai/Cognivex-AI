import { useState } from 'react'
import {
  BrainCircuit, Clock, Cpu, FileText,
  Copy, Download, CheckCircle, Activity
} from 'lucide-react'

type Score = {
  label?: string
  emotion?: string
  confidence: number
}

type Entity = {
  text: string
  type: string
  confidence: number
  start: number
  end: number
}

export function NLPResults({ raw }: { raw: string }) {
  const [copied, setCopied] = useState(false)

  const payload = JSON.parse(raw)
  const r = payload.result
  const result = r.result || {}
  const text: string = r.text || ''

  const entities: Entity[] = result.entities || []
  const scores: Score[] = result.emotions || result.categories || []

  const words = text.trim() ? text.trim().split(/\s+/).length : 0

  const taskNames: Record<string, string> = {
    sentiment: 'Sentiment Analysis',
    ner: 'Named Entity Recognition',
    emotion: 'Emotion Detection',
    classification: 'Zero-Shot Classification'
  }

  const primary = result.sentiment ||
    result.dominant_emotion ||
    result.predicted_category ||
    (r.task === 'ner' ? entities.length + ' Entities' : 'N/A')

  const confidence = result.confidence ??
    (scores.length ? Math.max(...scores.map(s => s.confidence)) : null)

  const color = result.sentiment === 'NEGATIVE'
    ? '#fb7185'
    : result.sentiment === 'POSITIVE'
    ? '#34d399'
    : '#b8a6ff'

  const metrics = [
    { label: 'ANALYSIS TYPE', value: taskNames[r.task] || r.task, icon: BrainCircuit },
    { label: 'PRIMARY RESULT', value: primary, icon: Activity },
    { label: 'MODEL CONFIDENCE', value: confidence === null ? 'N/A' : (confidence * 100).toFixed(2) + '%', icon: CheckCircle },
    { label: 'PROCESSING TIME', value: r.execution_seconds + 's', icon: Clock },
    { label: 'WORD COUNT', value: words, icon: FileText },
    { label: 'COMPUTE DEVICE', value: r.device, icon: Cpu }
  ]

  const exportData = JSON.stringify(r, null, 2)

  async function copyResult() {
    try {
      await navigator.clipboard.writeText(exportData)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      alert('Clipboard unavailable. Use Export JSON.')
    }
  }

  function downloadResult() {
    const url = URL.createObjectURL(
      new Blob([exportData], { type: 'application/json' })
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'cognivex-nlp-result.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function highlightEntities() {
    const sorted = [...entities].sort((a, b) => a.start - b.start)
    const characters = Array.from(text)
    let cursor = 0
    const parts = []

    for (const entity of sorted) {
      if (entity.start < cursor) continue

      parts.push(characters.slice(cursor, entity.start).join(''))

      parts.push(
        <mark className="nlp-entity-mark"
          key={entity.start}
          title={entity.type}>
          {characters.slice(entity.start, entity.end).join('')}
          <small>{entity.type}</small>
        </mark>
      )

      cursor = entity.end
    }

    parts.push(characters.slice(cursor).join(''))
    return parts
  }

  return (
    <div className="nlp-results">

      <div className="doc-title">
        <BrainCircuit size={34}/>
        <div>
          <h2>NLP Intelligence Studio</h2>
          <p>Natural language analysis completed</p>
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

      {r.task === 'sentiment' && confidence !== null &&
        <div className="doc-card">
          <h3>Sentiment Intelligence</h3>
          <div className="nlp-primary" style={{color}}>
            {primary}
          </div>
          <p>Model confidence: {(confidence * 100).toFixed(2)}%</p>
          <div className="nlp-track">
            <div style={{
              width: confidence * 100 + '%',
              background: color
            }}/>
          </div>
          <small className="nlp-muted">
            Confidence is a model score, not measured accuracy.
          </small>
        </div>
      }

      <div className="doc-card">
        <h3>Analyzed Text</h3>
        <div className="nlp-text">
          {r.task === 'ner' ? highlightEntities() : text}
        </div>
      </div>

      {scores.length > 0 &&
        <div className="doc-card">
          <h3>{r.task === 'emotion'
            ? 'Emotion Distribution'
            : 'Category Distribution'}</h3>

          {[...scores].sort((a,b) =>
            b.confidence - a.confidence
          ).map((score, i) => (
            <div className="nlp-score" key={i}>
              <div className="nlp-score-header">
                <strong>{score.label || score.emotion}</strong>
                <span>{(score.confidence * 100).toFixed(2)}%</span>
              </div>
              <div className="nlp-track">
                <div style={{width: score.confidence * 100 + '%'}}/>
              </div>
            </div>
          ))}
        </div>
      }

      {r.task === 'ner' &&
        <div className="doc-card">
          <h3>Detected Named Entities ({entities.length})</h3>

          {entities.length === 0
            ? <p>No named entities detected.</p>
            : <div className="nlp-table-wrap">
                <table className="nlp-table">
                  <thead>
                    <tr>
                      <th>Entity</th>
                      <th>Type</th>
                      <th>Confidence</th>
                      <th>Position</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entities.map((entity, i) => (
                      <tr key={i}>
                        <td>{entity.text}</td>
                        <td>{entity.type}</td>
                        <td>{(entity.confidence * 100).toFixed(2)}%</td>
                        <td>{entity.start} - {entity.end}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
          }
        </div>
      }

      <div className="doc-card">
        <h3>Text Statistics</h3>
        <div className="doc-config">
          <span>Words</span><strong>{words}</strong>
          <span>Characters</span><strong>{Array.from(text).length}</strong>
          <span>Detected Entities</span>
          <strong>{r.task === 'ner' ? entities.length : 'N/A'}</strong>
        </div>
      </div>

      <div className="doc-card">
        <h3>Model Configuration</h3>
        <div className="doc-config">
          <span>Model</span><strong>{r.model}</strong>
          <span>Framework</span><strong>Hugging Face Transformers</strong>
          <span>Compute Device</span><strong>{r.device}</strong>
          <span>Maximum Input</span><strong>512 tokens</strong>
          <span>Execution Time</span><strong>{r.execution_seconds}s</strong>
        </div>
      </div>

      <div className="doc-actions">
        <button onClick={copyResult}>
          {copied ? <CheckCircle size={17}/> : <Copy size={17}/>}
          {copied ? 'Copied' : 'Copy Results'}
        </button>
        <button onClick={downloadResult}>
          <Download size={17}/> Export JSON
        </button>
      </div>

    </div>
  )
}
