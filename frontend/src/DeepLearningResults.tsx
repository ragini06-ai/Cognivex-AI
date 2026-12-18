import {
  LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'
import {
  Network, Target, Cpu, Timer,
  Database, Layers, Save, Activity
} from 'lucide-react'

type Epoch = {
  epoch: number
  training_loss: number
  training_accuracy: number
}

type DLResult = {
  model: string
  framework: string
  device: string
  dataset: string
  total_samples: number
  training_samples: number
  testing_samples: number
  epochs: number
  test_accuracy: number
  parameters: number
  training_history: Epoch[]
  confusion_matrix: number[][]
  model_saved: boolean
  model_path: string
  execution_seconds: number
}

export function DeepLearningResults({
  result
}: {
  result: DLResult
}) {
  const history = result.training_history

  const last = history[history.length - 1]

  const percent = (n: number) =>
    (n * 100).toFixed(2) + '%'

  const chartData = history.map(e => ({
    epoch: e.epoch,
    accuracy: Number(
      (e.training_accuracy * 100).toFixed(2)
    ),
    loss: e.training_loss
  }))

  const maxCell = Math.max(
    1,
    ...result.confusion_matrix.flat()
  )

  const cards = [
    {
      icon: Target,
      label: 'TEST ACCURACY',
      value: percent(result.test_accuracy),
      sub: 'Held-out test dataset'
    },
    {
      icon: Activity,
      label: 'TRAINING ACCURACY',
      value: percent(last.training_accuracy),
      sub: 'Final epoch'
    },
    {
      icon: Network,
      label: 'MODEL PARAMETERS',
      value: result.parameters.toLocaleString(),
      sub: result.framework
    },
    {
      icon: Timer,
      label: 'EXECUTION TIME',
      value: result.execution_seconds.toFixed(2) + 's',
      sub: result.device + ' processing'
    },
    {
      icon: Layers,
      label: 'TRAINING EPOCHS',
      value: result.epochs,
      sub: 'Completed epochs'
    },
    {
      icon: Database,
      label: 'DATASET SAMPLES',
      value: result.total_samples.toLocaleString(),
      sub: result.dataset
    },
    {
      icon: Activity,
      label: 'FINAL TRAINING LOSS',
      value: last.training_loss.toFixed(4),
      sub: 'Final epoch loss'
    },
    {
      icon: Cpu,
      label: 'COMPUTE DEVICE',
      value: result.device,
      sub: 'Local execution'
    }
  ]

  const tooltipStyle = {
    background: '#111626',
    border: '1px solid #7766ff55',
    borderRadius: 12
  }

  return (
    <div className="visual-results">

      <div className="visual-title">
        <Network size={26}/>
        <div>
          <h2>Deep Learning Intelligence</h2>
          <small>Neural network training completed</small>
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
        <h3>Training Accuracy Progression</h3>

        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid
              stroke="#ffffff12"
              strokeDasharray="4 4"
            />
            <XAxis
              dataKey="epoch"
              stroke="#8994b2"
            />
            <YAxis
              domain={[0,100]}
              stroke="#8994b2"
              tickFormatter={v => v + '%'}
            />
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={v => Number(v).toFixed(2) + '%'}
            />
            <Line
              type="monotone"
              dataKey="accuracy"
              name="Training Accuracy"
              stroke="#34d399"
              strokeWidth={3}
              dot={{r:5}}
              activeDot={{r:8}}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="visual-card">
        <h3>Training Loss Progression</h3>

        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid
              stroke="#ffffff12"
              strokeDasharray="4 4"
            />
            <XAxis
              dataKey="epoch"
              stroke="#8994b2"
            />
            <YAxis stroke="#8994b2"/>
            <Tooltip contentStyle={tooltipStyle}/>
            <Line
              type="monotone"
              dataKey="loss"
              name="Training Loss"
              stroke="#a78bfa"
              strokeWidth={3}
              dot={{r:5}}
              activeDot={{r:8}}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="visual-card">
        <h3>Epoch-wise Training History</h3>

        <div className="visual-table-wrap">
          <table className="visual-table">
            <thead>
              <tr>
                <th>Epoch</th>
                <th>Training Accuracy</th>
                <th>Training Loss</th>
              </tr>
            </thead>
            <tbody>
              {history.map(e => (
                <tr key={e.epoch}>
                  <td>{e.epoch}</td>
                  <td>{percent(e.training_accuracy)}</td>
                  <td>{e.training_loss.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="visual-card">
        <h3>Digit Classification Confusion Matrix</h3>

        <div className="visual-table-wrap">
          <table className="matrix-table dl-matrix">
            <thead>
              <tr>
                <th>Actual / Predicted</th>
                {result.confusion_matrix.map((_,i) => (
                  <th key={i}>{i}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.confusion_matrix.map((row,i) => (
                <tr key={i}>
                  <th>{i}</th>
                  {row.map((value,j) => (
                    <td key={j} style={{
                      background: i === j
                        ? `rgba(139,92,246,${0.12 + 0.7 * value/maxCell})`
                        : `rgba(244,63,94,${0.04 + 0.7 * value/maxCell})`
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
          Rows represent actual digits.
          Columns represent predicted digits.
        </small>
      </div>

      <div className="visual-card">
        <h3>Dataset Distribution</h3>

        <div className="dataset-split">
          <div style={{
            width: `${result.training_samples/result.total_samples*100}%`
          }}/>
          <div style={{
            width: `${result.testing_samples/result.total_samples*100}%`
          }}/>
        </div>

        <div className="split-labels">
          <span>Training: {result.training_samples}</span>
          <span>Testing: {result.testing_samples}</span>
        </div>
      </div>

      <div className="visual-card">
        <div className="visual-title">
          <Save size={24}/>
          <div>
            <h3>Model Artifact</h3>
            <small>
              {result.model_saved
                ? 'Model saved successfully'
                : 'Model not saved'}
            </small>
          </div>
        </div>

        <p>{result.model}</p>
        <p>Framework: {result.framework}</p>
        <pre>{result.model_path}</pre>
      </div>

    </div>
  )
}
