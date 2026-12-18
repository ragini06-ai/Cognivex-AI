import { VisionResults } from './VisionResults'
import { DeepLearningResults } from './DeepLearningResults'
import { useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import { Trophy, Database, Timer, Target } from 'lucide-react'

type ModelResult = {
  model: string
  accuracy: number
  precision: number
  recall: number
  f1_score: number
  confusion_matrix: number[][]
  execution_seconds: number
}

type MLResult = {
  dataset: string
  task: string
  total_samples: number
  training_samples: number
  testing_samples: number
  classes: string[]
  results: ModelResult[]
  best_on_test_split: string
}

export function VisualResults({ raw, file }: { raw: string; file?: File | null }) {
  if (!raw) return null

  try {
    const data = JSON.parse(raw)

    if (
      data.routing?.engine === 'vision' &&
      Array.isArray(data.result?.detections) &&
      typeof data.result?.annotated_image === 'string'
    ) {
      return <VisionResults result={data.result} file={file}/>
    }

    if (
      data.routing?.engine === 'deep_learning' &&
      Array.isArray(data.result?.training_history) &&
      data.result.training_history.length > 0
    ) {
      return <DeepLearningResults result={data.result}/>
    }

    if (
      data.routing?.engine === 'machine_learning' &&
      Array.isArray(data.result?.results) &&
      data.result.results.length > 0
    ) {
      return (
        <MLDashboard
          result={data.result}
          elapsed={data.total_execution_seconds}
        />
      )
    }

    return null
  } catch {
    return null
  }
}

function MLDashboard({
  result,
  elapsed
}: {
  result: MLResult
  elapsed: number
}) {
  const best = result.results.find(
    m => m.model === result.best_on_test_split
  ) || result.results[0]

  const [selected, setSelected] = useState(best.model)

  const current = result.results.find(
    m => m.model === selected
  ) || best

  const percent = (n: number) =>
    (n * 100).toFixed(2) + '%'

  const chartData = result.results.map(m => ({
    name: m.model === 'Support Vector Machine'
      ? 'SVM'
      : m.model === 'Logistic Regression'
        ? 'Logistic Reg.'
        : m.model,
    Accuracy: Number((m.accuracy * 100).toFixed(2)),
    Precision: Number((m.precision * 100).toFixed(2)),
    Recall: Number((m.recall * 100).toFixed(2)),
    F1: Number((m.f1_score * 100).toFixed(2))
  }))

  const maxCell = Math.max(
    1,
    ...current.confusion_matrix.flat()
  )

  return (
    <div className="visual-results">
      <div className="visual-title">
        <Trophy size={24}/>
        <div>
          <h2>Machine Learning Intelligence</h2>
          <small>Experiment completed successfully</small>
        </div>
      </div>

      <div className="visual-kpis">
        <div className="visual-kpi">
          <Target/>
          <small>BEST ACCURACY</small>
          <strong>{percent(best.accuracy)}</strong>
          <span>{best.model}</span>
        </div>

        <div className="visual-kpi">
          <Database/>
          <small>DATASET</small>
          <strong>{result.dataset}</strong>
          <span>{result.total_samples} samples</span>
        </div>

        <div className="visual-kpi">
          <Trophy/>
          <small>MODELS EVALUATED</small>
          <strong>{result.results.length}</strong>
          <span>{result.task}</span>
        </div>

        <div className="visual-kpi">
          <Timer/>
          <small>EXECUTION TIME</small>
          <strong>{Number(elapsed).toFixed(2)}s</strong>
          <span>Local CPU processing</span>
        </div>
      </div>

      <div className="visual-card">
        <h3>Model Performance Comparison</h3>

        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={chartData}>
            <CartesianGrid
              stroke="#ffffff12"
              strokeDasharray="4 4"
            />
            <XAxis
              dataKey="name"
              stroke="#8994b2"
              fontSize={11}
            />
            <YAxis
              domain={[0, 100]}
              stroke="#8994b2"
              tickFormatter={v => v + '%'}
            />
            <Tooltip
              contentStyle={{
                background: '#111626',
                border: '1px solid #7766ff55',
                borderRadius: 12
              }}
              formatter={v => Number(v).toFixed(2) + '%'}
            />
            <Legend/>
            <Bar dataKey="Accuracy" fill="#8b5cf6" radius={[5,5,0,0]}/>
            <Bar dataKey="Precision" fill="#22d3ee" radius={[5,5,0,0]}/>
            <Bar dataKey="Recall" fill="#60a5fa" radius={[5,5,0,0]}/>
            <Bar dataKey="F1" fill="#34d399" radius={[5,5,0,0]}/>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="visual-card">
        <h3>Detailed Evaluation Metrics</h3>

        <div className="visual-table-wrap">
          <table className="visual-table">
            <thead>
              <tr>
                <th>Model</th>
                <th>Accuracy</th>
                <th>Precision</th>
                <th>Recall</th>
                <th>F1 Score</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {result.results.map(m => (
                <tr key={m.model}>
                  <td>
                    {m.model}
                    {m.model === best.model &&
                      <span className="best-tag">BEST</span>}
                  </td>
                  <td>{percent(m.accuracy)}</td>
                  <td>{percent(m.precision)}</td>
                  <td>{percent(m.recall)}</td>
                  <td>{percent(m.f1_score)}</td>
                  <td>{m.execution_seconds.toFixed(3)}s</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="visual-card">
        <div className="visual-card-heading">
          <h3>Confusion Matrix</h3>

          <select value={selected}
            onChange={e => setSelected(e.target.value)}>
            {result.results.map(m => (
              <option key={m.model}>{m.model}</option>
            ))}
          </select>
        </div>

        <div className="visual-table-wrap">
          <table className="matrix-table">
            <thead>
              <tr>
                <th>Actual / Predicted</th>
                {result.classes.map(c => <th key={c}>{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {current.confusion_matrix.map((row, i) => (
                <tr key={i}>
                  <th>{result.classes[i]}</th>
                  {row.map((value, j) => (
                    <td key={j} style={{
                      background: i === j
                        ? `rgba(139,92,246,${0.12 + 0.7 * value / maxCell})`
                        : `rgba(244,63,94,${0.06 + 0.7 * value / maxCell})`
                    }}>
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <small className="visual-note">
          Rows represent actual classes.
          Columns represent predicted classes.
        </small>
      </div>

      <div className="visual-card">
        <h3>Dataset Distribution</h3>

        <div className="dataset-split">
          <div style={{
            width: `${result.training_samples / result.total_samples * 100}%`
          }}/>
          <div style={{
            width: `${result.testing_samples / result.total_samples * 100}%`
          }}/>
        </div>

        <div className="split-labels">
          <span>Training: {result.training_samples} samples</span>
          <span>Testing: {result.testing_samples} samples</span>
        </div>
      </div>

      <p className="visual-note">
        Best model is selected using accuracy on this test split.
        Results do not guarantee performance on unseen datasets.
      </p>
    </div>
  )
}
