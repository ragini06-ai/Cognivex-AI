import { useEffect, useState } from 'react'
import {
  ScanEye, Target, Timer, Cpu,
  Layers, Download, Activity
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'

type Detection = {
  object: string
  confidence: number
  bounding_box: number[]
}

type VisionResult = {
  model: string
  device: string
  image_size: number
  threshold: number
  total_objects: number
  object_counts: Record<string, number>
  average_confidence: number
  detections: Detection[]
  inference_ms: number
  annotated_image: string
  execution_seconds: number
}

export function VisionResults({
  result,
  file
}: {
  result: VisionResult
  file?: File | null
}) {
  const [original, setOriginal] = useState('')

  useEffect(() => {
    if (!file) {
      setOriginal('')
      return
    }

    const url = URL.createObjectURL(file)
    setOriginal(url)

    return () => URL.revokeObjectURL(url)
  }, [file])

  const percent = (n: number) =>
    (n * 100).toFixed(2) + '%'

  const distribution = Object.entries(
    result.object_counts
  ).map(([name, count]) => ({
    name,
    count
  })).sort((a, b) => b.count - a.count)

  const detections = [...result.detections]
    .sort((a, b) => b.confidence - a.confidence)

  const cards = [
    {
      icon: ScanEye,
      label: 'DETECTED OBJECTS',
      value: result.total_objects,
      sub: 'Total detections'
    },
    {
      icon: Layers,
      label: 'OBJECT CATEGORIES',
      value: distribution.length,
      sub: 'Unique classes'
    },
    {
      icon: Target,
      label: 'AVERAGE CONFIDENCE',
      value: percent(result.average_confidence),
      sub: 'Detection confidence'
    },
    {
      icon: Timer,
      label: 'INFERENCE TIME',
      value: result.inference_ms.toFixed(1) + ' ms',
      sub: 'Model inference'
    },
    {
      icon: Activity,
      label: 'EXECUTION TIME',
      value: result.execution_seconds.toFixed(2) + 's',
      sub: 'Engine processing'
    },
    {
      icon: Cpu,
      label: 'VISION MODEL',
      value: result.model,
      sub: result.device + ' processing'
    }
  ]

  return (
    <div className="visual-results">

      <div className="visual-title">
        <ScanEye size={28}/>
        <div>
          <h2>Computer Vision Intelligence</h2>
          <small>Object detection completed successfully</small>
        </div>
      </div>

      <div className="visual-kpis">
        {cards.map(({icon: Icon, label, value, sub}) => (
          <div className="visual-kpi" key={label}>
            <Icon/>
            <small>{label}</small>
            <strong>{value}</strong>
            <span>{sub}</span>
          </div>
        ))}
      </div>

      <div className="visual-card">
        <h3>AI Visual Analysis</h3>

        <div className="vision-images">

          {original && (
            <div className="vision-image-card">
              <h4>Original Image</h4>
              <img src={original} alt="Original input"/>
            </div>
          )}

          <div className="vision-image-card">
            <h4>AI Annotated Image</h4>
            <img
              src={result.annotated_image}
              alt="YOLO object detection result"
            />
          </div>

        </div>

        <a
          className="vision-download"
          href={result.annotated_image}
          download="cognivex_detection.jpg"
        >
          <Download size={18}/>
          Download Annotated Image
        </a>

      </div>

      <div className="visual-card">
        <h3>Object Distribution</h3>

        {distribution.length === 0 ? (
          <p>No objects detected at the current threshold.</p>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={distribution}>
              <CartesianGrid
                stroke="#ffffff12"
                strokeDasharray="4 4"
              />
              <XAxis
                dataKey="name"
                stroke="#8994b2"
              />
              <YAxis
                allowDecimals={false}
                stroke="#8994b2"
              />
              <Tooltip
                contentStyle={{
                  background: '#111626',
                  border: '1px solid #7766ff55',
                  borderRadius: 12
                }}
              />
              <Bar
                dataKey="count"
                name="Detected Objects"
                fill="#8b5cf6"
                radius={[6,6,0,0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="visual-card">
        <h3>Detection Confidence Analysis</h3>

        <div className="vision-confidence-list">
          {detections.map((d, i) => (
            <div className="vision-confidence" key={i}>
              <div className="vision-confidence-label">
                <span>{i + 1}. {d.object}</span>
                <strong>{percent(d.confidence)}</strong>
              </div>

              <div className="vision-track">
                <div style={{
                  width: `${d.confidence * 100}%`,
                  background: d.confidence >= 0.75
                    ? '#34d399'
                    : d.confidence >= 0.5
                      ? '#22d3ee'
                      : '#a78bfa'
                }}/>
              </div>
            </div>
          ))}

          {detections.length === 0 &&
            <p>No detections available.</p>}
        </div>
      </div>

      <div className="visual-card">
        <h3>Detailed Object Detection Results</h3>

        <div className="visual-table-wrap">
          <table className="visual-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Object</th>
                <th>Confidence</th>
                <th>Bounding Box (x1, y1, x2, y2)</th>
              </tr>
            </thead>
            <tbody>
              {detections.map((d, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td>{d.object}</td>
                  <td>{percent(d.confidence)}</td>
                  <td>{d.bounding_box.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="visual-card">
        <h3>Vision Engine Configuration</h3>

        <div className="vision-config">
          <div>
            <small>MODEL</small>
            <strong>{result.model}</strong>
          </div>
          <div>
            <small>DEVICE</small>
            <strong>{result.device}</strong>
          </div>
          <div>
            <small>INFERENCE SIZE</small>
            <strong>{result.image_size}px</strong>
          </div>
          <div>
            <small>CONFIDENCE THRESHOLD</small>
            <strong>{percent(result.threshold)}</strong>
          </div>
        </div>
      </div>

      <p className="visual-note">
        Confidence scores are model estimates,
        not guaranteed detection accuracy.
      </p>

    </div>
  )
}
