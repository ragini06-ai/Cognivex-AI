import { ChatResults } from './ChatResults'
import { NLPResults } from './NLPResults'
import { DocumentsResults } from './DocumentsResults'
import { AudioResults } from './AudioResults'
import { VisualResults } from './VisualResults'
import { useState, useEffect } from 'react'
import {
  BrainCircuit, LayoutDashboard, MessageSquare,
  ScanEye, AudioLines, FileText, Network,
  Cpu, Activity, Send, Paperclip, Sparkles,
  Zap, ShieldCheck, BarChart3, Loader2
} from 'lucide-react'
import { motion } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import './App.css'

const modules = [
  { name: 'Overview', icon: LayoutDashboard, prompt: '' },
  { name: 'AI Chat', icon: MessageSquare, prompt: '' },
  { name: 'Vision AI', icon: ScanEye, prompt: 'Detect objects in this image' },
  { name: 'Audio AI', icon: AudioLines, prompt: 'Transcribe this video' },
  { name: 'Documents', icon: FileText, prompt: 'Summarize this document in five bullet points' },
  { name: 'NLP Studio', icon: BrainCircuit, prompt: 'Analyze the sentiment of this text: ' },
  { name: 'ML Lab', icon: BarChart3, prompt: 'Run ML experiment' },
  { name: 'Deep Learning', icon: Network, prompt: 'Train a neural network' },
]

function App() {
  const [active, setActive] = useState('Overview')
  const [online, setOnline] = useState(false)
  const [prompt, setPrompt] = useState('')
  const [submittedPrompt, setSubmittedPrompt] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [model, setModel] = useState('llama3.2:3b')
  const [language, setLanguage] = useState('en')
  const [loading, setLoading] = useState(false)
  const [output, setOutput] = useState('')
  const [raw, setRaw] = useState('')
  const [engine, setEngine] = useState('')
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const check = () => {
      fetch('/api/health')
        .then(r => r.json())
        .then(d => setOnline(d.status === 'healthy'))
        .catch(() => setOnline(false))
    }
    check()
    const timer = setInterval(check, 15000)
    return () => clearInterval(timer)
  }, [])

  function selectModule(name: string, text: string) {
    setActive(name)
    setPrompt(text)
    setOutput('')
    setRaw('')
    setFile(null)
    setEngine('')
  }

  async function execute(confirmed = false) {
    if (!prompt.trim() || loading) return

    setSubmittedPrompt(prompt)
    setLoading(true)
    setOutput('')
    setRaw('')
    setEngine('')
    const started = performance.now()

    try {
      const body = new FormData()
      body.append('prompt', prompt)
      body.append('workspace', active)
      body.append('model', model)
      body.append('language', language)
      body.append('confirmed', String(confirmed))
      body.append('epochs', '10')
      if (file) body.append('file', file)

      const response = await fetch('/api/intelligence/execute', {
        method: 'POST',
        body
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(JSON.stringify(data.detail || data))
      }

      if (data.status === 'confirmation_required') {
        setLoading(false)
        if (window.confirm('Allow Cognivex to execute this training or experiment?')) {
          await execute(true)
        }
        return
      }

      setEngine(data.routing?.engine || 'AI')
      setRaw(JSON.stringify(data, null, 2))

      const result = data.result || data

      setOutput(
        result.answer ||
        result.response ||
        result.transcription ||
        '```json\n' + JSON.stringify(result, null, 2) + '\n```'
      )
    } catch (error) {
      setOutput('Request failed: ' + String(error))
    } finally {
      setElapsed((performance.now() - started) / 1000)
      setLoading(false)
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><BrainCircuit size={28}/></div>
          <div><strong>COGNIVEX</strong><small>INTELLIGENCE OS</small></div>
        </div>

        <div className="nav-label">WORKSPACE</div>

        {modules.map(({ name, icon: Icon, prompt: text }) => (
          <button key={name}
            disabled={loading}
            className={'nav-item ' + (active === name ? 'selected' : '')}
            onClick={() => selectModule(name, text)}>
            <Icon size={19}/><span>{name}</span>
          </button>
        ))}

        <div className="sidebar-bottom">
          <ShieldCheck size={19}/>
          <div>Local Intelligence<small>CPU-powered workspace</small></div>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div><Activity size={19}/> {active}</div>
          <div className={online ? 'status online' : 'status offline'}>
            <i/>{online ? 'SYSTEM ONLINE' : 'BACKEND OFFLINE'}
          </div>
        </header>

        <section className="hero">
          <div className="neural-core">
            <div className="orbit orbit-one"/>
            <div className="orbit orbit-two"/>
            <div className="orbit orbit-three"/>
            <motion.div className="core"
              animate={{ scale: [1, 1.08, 1] }}
              transition={{ duration: 3, repeat: Infinity }}>
              <BrainCircuit size={58}/>
            </motion.div>
          </div>

          <div className="eyebrow"><Sparkles size={14}/> NEXT GENERATION AI</div>
          <h1>Intelligence <span>without limits.</span></h1>
          <p>One workspace. Multiple AI engines. Endless possibilities.</p>
        </section>

        <section className="metrics">
          <div className="metric"><Cpu/><small>PROCESSING</small><strong>Local CPU</strong></div>
          <div className="metric"><Network/><small>AI ENGINES</small><strong>07</strong></div>
          <div className="metric"><ShieldCheck/><small>INFRASTRUCTURE</small><strong>Local-first</strong></div>
          <div className="metric"><Zap/><small>API STATUS</small><strong>{online ? 'Active' : 'Offline'}</strong></div>
        </section>

        <section className="module-grid">
          {modules.slice(2).map(({ name, icon: Icon, prompt: text }) => (
            <motion.button key={name} className="module-card"
              disabled={loading}
              whileHover={{ y: -4 }}
              onClick={() => selectModule(name, text)}>
              <Icon size={24}/>
              <strong>{name}</strong>
              <small>Open workspace</small>
            </motion.button>
          ))}
        </section>

        <section className="command-panel">
          <div className="panel-heading">
            <Sparkles size={19}/> Universal Intelligence
          </div>

          <textarea value={prompt}
            onChange={e => setPrompt(e.target.value)}
            placeholder="Ask Cognivex anything..."
            disabled={loading}/>

          {file && <div className="attachment">
            {file.name}
            <button disabled={loading} onClick={() => setFile(null)}>Remove</button>
          </div>}

          <div className="command-tools">
            <label className="upload">
              <Paperclip size={18}/> Attach file
              <input type="file" disabled={loading}
                onChange={e => { setFile(e.target.files?.[0] || null); setOutput(''); setRaw(''); setEngine('') }}/>
            </label>

            <select value={model} disabled={loading}
              onChange={e => setModel(e.target.value)}>
              <option value="llama3.2:3b">Llama 3.2</option>
              <option value="gemma3:4b">Gemma 3</option>
              <option value="qwen3:8b">Qwen 3</option>
            </select>

            <select value={language} disabled={loading}
              onChange={e => setLanguage(e.target.value)}>
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="auto">Auto</option>
            </select>

            <button className="execute"
              disabled={loading || !online || !prompt.trim()}
              onClick={() => execute()}>
              {loading ? <Loader2 className="spin" size={18}/> : <Send size={18}/>}
              {loading ? 'Processing...' : 'Execute'}
            </button>
          </div>
        </section>

        {loading && <div className="loading-bar"/>}

        {output && <section className="result-panel">
          <div className="panel-heading">
            <BrainCircuit size={20}/> Intelligence Result
          </div>
          <div className="result-meta">
            {engine && <span>Engine: {engine}</span>}
            <span>{elapsed.toFixed(2)} seconds</span>
          </div>
          {(engine === 'machine_learning' || engine === 'deep_learning' || (engine === 'vision' && raw.includes('annotated_image'))) && raw
            ? <VisualResults raw={raw} file={file}/>
            : engine === 'audio' && raw
              ? <AudioResults raw={raw} file={file}/>
              : engine === 'documents' && raw
              ? <DocumentsResults raw={raw}/>
              : engine === 'nlp' && raw
              ? <NLPResults raw={raw}/>
              : engine === 'llm' && raw
              ? <ChatResults raw={raw} prompt={submittedPrompt}/>
              : <ReactMarkdown>{output}</ReactMarkdown>}
          {raw && <details><summary>View raw API response</summary><pre>{raw}</pre></details>}
        </section>}

        <footer>COGNIVEX AI / LOCAL MULTIMODAL INTELLIGENCE</footer>
      </main>
    </div>
  )
}

export default App
