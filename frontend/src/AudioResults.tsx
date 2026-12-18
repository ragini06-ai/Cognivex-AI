import { useEffect, useRef, useState } from 'react'
import {
  AudioLines, Clock, Languages, FileText,
  Cpu, Zap, Copy, Download, BrainCircuit, Activity
} from 'lucide-react'
import {
  ResponsiveContainer, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip
} from 'recharts'

type Segment = {
  start: number
  end: number
  text: string
}

type AudioResult = {
  model: string
  device: string
  compute_type: string
  language: string
  language_confidence: number
  duration_seconds: number
  total_segments: number
  word_count: number
  transcription: string
  segments: Segment[]
  execution_seconds: number
}

function timestamp(seconds: number, srt = false) {
  const ms = Math.round(Math.max(0, seconds) * 1000)
  const h = Math.floor(ms / 3600000)
  const m = Math.floor(ms / 60000) % 60
  const s = Math.floor(ms / 1000) % 60
  const pad = (n: number) => String(n).padStart(2, '0')

  return srt
    ? `${pad(h)}:${pad(m)}:${pad(s)},${String(ms % 1000).padStart(3, '0')}`
    : `${pad(h)}:${pad(m)}:${pad(s)}`
}

function downloadText(text: string, name: string) {
  const url = URL.createObjectURL(
    new Blob([text], { type: 'text/plain;charset=utf-8' })
  )
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function AudioResults({
  raw, file
}: {
  raw: string
  file: File | null
}) {
  const data: AudioResult = JSON.parse(raw).result
  const [mediaUrl, setMediaUrl] = useState('')
  const [copied, setCopied] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const mediaRef = useRef<HTMLMediaElement | null>(null)

  useEffect(() => {
    if (!file) {
      setMediaUrl('')
      return
    }

    const url = URL.createObjectURL(file)
    setMediaUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const segments = data.segments || []
  const isVideo = file?.type.startsWith('video/') ||
    /\.(mp4|mov|webm)$/i.test(file?.name || '')

  const languageNames: Record<string, string> = {
    en: 'English',
    hi: 'Hindi'
  }

  const language = languageNames[data.language] ||
    data.language.toUpperCase()

  const metrics = [
    { label: 'AUDIO DURATION', value: timestamp(data.duration_seconds), icon: Clock },
    { label: 'DETECTED LANGUAGE', value: language, icon: Languages },
    { label: 'WORD COUNT', value: data.word_count, icon: FileText },
    { label: 'TOTAL SEGMENTS', value: data.total_segments, icon: AudioLines },
    { label: 'PROCESSING TIME', value: `${data.execution_seconds.toFixed(2)}s`, icon: Zap },
    { label: 'COMPUTE DEVICE', value: data.device, icon: Cpu }
  ]

  const chartData = segments.map((s, i) => ({
    segment: i + 1,
    duration: Number((s.end - s.start).toFixed(2))
  }))

  function seek(seconds: number) {
    if (!mediaRef.current) return
    mediaRef.current.currentTime = seconds
    mediaRef.current.play().catch(() => {})
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(data.transcription)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      window.alert('Clipboard unavailable. Use Export TXT.')
    }
  }

  function exportSrt() {
    const content = segments.map((s, i) =>
      `${i + 1}\n${timestamp(s.start, true)} --> ${timestamp(s.end, true)}\n${s.text}`
    ).join('\n\n')

    downloadText(content, 'cognivex_subtitles.srt')
  }

  return (
    <div className="audio-dashboard">

      <div className="audio-heading">
        <AudioLines size={32}/>
        <div>
          <h2>Audio Intelligence</h2>
          <p>Speech transcription completed successfully</p>
        </div>
      </div>

      <div className="audio-metrics">
        {metrics.map(({ label, value, icon: Icon }) => (
          <div className="audio-card" key={label}>
            <Icon size={25}/>
            <small>{label}</small>
            <strong>{value}</strong>
          </div>
        ))}
      </div>

      <section className="audio-section">
        <h3>Language Confidence</h3>
        <div className="audio-confidence-label">
          <span>{language}</span>
          <strong>
            {(data.language_confidence * 100).toFixed(2)}%
          </strong>
        </div>
        <div className="audio-track">
          <div style={{
            width: `${Math.min(100, Math.max(0, data.language_confidence * 100))}%`
          }}/>
        </div>
      </section>

      {mediaUrl && (
        <section className="audio-section">
          <h3>Original Media Playback</h3>
          <p className="audio-filename">{file?.name}</p>

          {isVideo ? (
            <video
              ref={el => { mediaRef.current = el }}
              src={mediaUrl}
              controls
              onTimeUpdate={e => setCurrentTime(e.currentTarget.currentTime)}
            />
          ) : (
            <audio
              ref={el => { mediaRef.current = el }}
              src={mediaUrl}
              controls
              onTimeUpdate={e => setCurrentTime(e.currentTarget.currentTime)}
            />
          )}
        </section>
      )}

      <section className="audio-section">
        <h3>AI Transcription</h3>

        <div className="audio-transcript">
          {data.transcription || 'No speech detected.'}
        </div>

        <div className="audio-actions">
          <button onClick={copyText}>
            <Copy size={17}/>
            {copied ? 'Copied!' : 'Copy Text'}
          </button>

          <button onClick={() =>
            downloadText(data.transcription, 'cognivex_transcription.txt')
          }>
            <Download size={17}/> Export TXT
          </button>

          <button onClick={exportSrt}>
            <Download size={17}/> Export SRT
          </button>
        </div>
      </section>

      <section className="audio-section">
        <h3>Timestamp-wise Transcription</h3>

        <div className="audio-segments">
          {segments.map((s, i) => (
            <button
              key={i}
              disabled={!mediaUrl}
              className={
                'audio-segment ' +
                (currentTime >= s.start && currentTime < s.end
                  ? 'audio-segment-active' : '')
              }
              onClick={() => seek(s.start)}
            >
              <span className="audio-timestamp">
                {timestamp(s.start)} - {timestamp(s.end)}
              </span>
              <span>{s.text}</span>
            </button>
          ))}
          {!segments.length && <p>No speech segments detected.</p>}
        </div>
      </section>

      {segments.length > 0 && (
        <section className="audio-section">
          <h3>Speech Segment Duration</h3>

          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData}>
              <CartesianGrid stroke="#ffffff0c" strokeDasharray="4 4"/>
              <XAxis dataKey="segment" stroke="#8994b2"/>
              <YAxis stroke="#8994b2" unit="s"/>
              <Tooltip contentStyle={{
                background: '#111626',
                border: '1px solid #333b58',
                borderRadius: 12
              }}/>
              <Bar dataKey="duration" name="Duration (seconds)"
                fill="#8b5cf6" radius={[6,6,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </section>
      )}

      <section className="audio-section">
        <h3>Audio Engine Configuration</h3>

        <div className="audio-metrics">
          <div className="audio-card">
            <BrainCircuit/>
            <small>SPEECH MODEL</small>
            <strong>{data.model}</strong>
          </div>

          <div className="audio-card">
            <Cpu/>
            <small>COMPUTE TYPE</small>
            <strong>{data.compute_type}</strong>
          </div>

          <div className="audio-card">
            <Activity/>
            <small>EXECUTION</small>
            <strong>Local Processing</strong>
          </div>
        </div>
      </section>
    </div>
  )
}
