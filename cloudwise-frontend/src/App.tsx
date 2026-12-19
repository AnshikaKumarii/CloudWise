
import { useMemo, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid
} from 'recharts'
import { calculateCloudCosts } from './lib/cloudEngine'
import type { Workload } from './lib/cloudEngine'
import './App.css'

const templates = {
  'College ERP': [20,20,25,25,30,40,80,120,160,180,200,180,160,140,120,100,80,60,50,40,30,25,20,20],
  'Food Delivery': [30,20,15,10,15,30,70,100,80,60,50,60,100,140,130,100,90,120,180,220,200,150,100,60],
  'Steady Traffic': Array(24).fill(80),
}

const money = (value: number) =>
  `₹${Math.round(value).toLocaleString('en-IN')}`

type Scenario = {
  id: number
  name: string
  users: number
  storage: number
  dataOut: number
  model: string
  deployment: string
  cost: number
}

function App() {
  const [activePage, setActivePage] = useState('Dashboard')

  const [users, setUsers] = useState(500)
  const [storage, setStorage] = useState(100)
  const [dataOut, setDataOut] = useState(50)
  const [osControl, setOsControl] = useState(false)
  const [campus, setCampus] = useState(false)
  const [traffic, setTraffic] = useState<number[]>(templates['College ERP'])
  const [trafficInput, setTrafficInput] = useState(templates['College ERP'].join(', '))
  const [showResult, setShowResult] = useState(false)
  const [error, setError] = useState('')
  const [savedScenarios, setSavedScenarios] = useState<Scenario[]>([])
  const [scenarioName, setScenarioName] = useState('My Cloud Scenario')

  const workload: Workload = {
    users,
    hourlyRequests: traffic,
    storageGB: storage,
    dataOutGB: dataOut,
    requiresOSControl: osControl,
    campusOnly: campus,
  }

  const result = useMemo(
    () => calculateCloudCosts(workload),
    [users, traffic, storage, dataOut, osControl, campus]
  )

  const costRows = [
    { name: 'On-demand IaaS', cost: result.costs.onDemandIaaS },
    { name: 'Reserved IaaS', cost: result.costs.reservedIaaS },
    { name: 'PaaS', cost: result.costs.paas },
    { name: 'SaaS', cost: result.costs.saas },
    { name: 'On-premise', cost: result.costs.onPremise },
  ]

  const chartData = costRows.map(item => ({
    model: item.name,
    cost: Math.round(item.cost),
  }))

  const updateTraffic = (value: string) => {
    setTrafficInput(value)

    const values = value.split(',').map(v => Number(v.trim()))

    if (
      values.length !== 24 ||
      values.some(v => !Number.isFinite(v) || v < 0)
    ) {
      setError('Please enter exactly 24 non-negative numbers separated by commas.')
      return
    }

    setTraffic(values)
    setError('')
  }

  const selectTemplate = (name: keyof typeof templates) => {
    const values = templates[name]
    setTraffic(values)
    setTrafficInput(values.join(', '))
    setError('')
  }

  const saveScenario = () => {
    const scenario: Scenario = {
      id: Date.now(),
      name: scenarioName.trim() || `Scenario ${savedScenarios.length + 1}`,
      users,
      storage,
      dataOut,
      model: result.recommendation.serviceModel,
      deployment: result.recommendation.deploymentModel,
      cost: result.costs.onDemandIaaS,
    }

    setSavedScenarios(old => [...old, scenario])
    setScenarioName(`Scenario ${savedScenarios.length + 2}`)
  }

  const deleteScenario = (id: number) => {
    setSavedScenarios(old => old.filter(item => item.id !== id))
  }

  const hourlyInstances = traffic.map(value =>
    Math.max(1, Math.ceil(value / 105))
  )

  const peakInstances = Math.max(...hourlyInstances)
  const elasticDailyCost = hourlyInstances.reduce(
    (sum, count) => sum + count * 6, 0
  )
  const fixedDailyCost = peakInstances * 6 * 24
  const wastePercent = fixedDailyCost > 0
    ? ((fixedDailyCost - elasticDailyCost) / fixedDailyCost) * 100
    : 0

  const delayRiskHours = hourlyInstances.filter(
    (count, index) => count > (index === 0 ? 1 : hourlyInstances[index - 1])
  ).length

  const navigation = [
    { name: 'Dashboard', icon: '▦' },
    { name: 'Cloud Advisor', icon: '◈' },
    { name: 'Cost Analysis', icon: '₹' },
    { name: 'Elasticity Simulator', icon: '↗' },
    { name: 'Saved Scenarios', icon: '◷' },
  ]

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">☁</div>
          <span>Cloud<span className="accent">Wise</span></span>
        </div>

        <p className="nav-heading">WORKSPACE</p>

        <nav>
          {navigation.map(item => (
            <button
              key={item.name}
              className={`nav-link ${activePage === item.name ? 'active' : ''}`}
              onClick={() => setActivePage(item.name)}
            >
              {item.icon} <span>{item.name}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="status-dot"></div>
          <span>CloudWise System Online</span>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <p className="eyebrow">CLOUD INTELLIGENCE PLATFORM</p>
            <h1>{activePage}</h1>
          </div>
          <div className="profile">
            <div className="avatar">CW</div>
            <span>Cloud Analyst</span>
          </div>
        </header>

        {activePage === 'Dashboard' && (
          <>
            <section className="welcome">
              <div>
                <span className="tag">SMART CLOUD ADVISORY</span>
                <h2>Make smarter cloud decisions.</h2>
                <p>
                  Analyze your workload, compare cloud costs and discover
                  the right cloud strategy for your application.
                </p>
              </div>
              <div className="cloud-art">☁</div>
            </section>

            <section className="stats">
              <div className="stat-card">
                <span className="stat-icon purple">◈</span>
                <p>Cloud Models</p>
                <h3>3</h3>
                <small>IaaS · PaaS · SaaS</small>
              </div>

              <div className="stat-card">
                <span className="stat-icon blue">₹</span>
                <p>Cost Estimation</p>
                <h3>5 Models</h3>
                <small>ABES fictional rate card</small>
              </div>

              <div className="stat-card">
                <span className="stat-icon green">↗</span>
                <p>Traffic Analysis</p>
                <h3>24 Hours</h3>
                <small>Hourly workload pattern</small>
              </div>
            </section>

            <section className="content-grid">
              <div className="panel workload-panel">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">CONFIGURATION</p>
                    <h2>Workload Details</h2>
                  </div>
                  <span className="step-badge">01 / INPUT</span>
                </div>

                <div className="field">
                  <label>Expected number of users</label>
                  <input
                    type="number"
                    min="1"
                    value={users}
                    onChange={e => setUsers(Math.max(1, Number(e.target.value)))}
                  />
                </div>

                <div className="field">
                  <label>Storage requirement (GB)</label>
                  <input
                    type="number"
                    min="0"
                    value={storage}
                    onChange={e => setStorage(Math.max(0, Number(e.target.value)))}
                  />
                </div>

                <div className="field">
                  <label>Monthly data transfer out (GB)</label>
                  <input
                    type="number"
                    min="0"
                    value={dataOut}
                    onChange={e => setDataOut(Math.max(0, Number(e.target.value)))}
                  />
                </div>

                <div className="field">
                  <label>Traffic pattern template</label>
                  <select
                    value=""
                    onChange={e => selectTemplate(e.target.value as keyof typeof templates)}
                  >
                    <option value="" disabled>Select a template</option>
                    <option>College ERP</option>
                    <option>Food Delivery</option>
                    <option>Steady Traffic</option>
                  </select>
                </div>

                <div className="field">
                  <label>24 hourly requests per second (comma-separated)</label>
                  <textarea
                    rows={4}
                    value={trafficInput}
                    onChange={e => updateTraffic(e.target.value)}
                  />
                  <small style={{ color: '#9299b1' }}>
                    Enter exactly 24 non-negative values.
                  </small>
                  {error && (
                    <p style={{ color: '#ff8585', fontSize: 11 }}>{error}</p>
                  )}
                </div>

                <div className="field">
                  <label>Do you require OS-level control?</label>
                  <select
                    value={osControl ? 'yes' : 'no'}
                    onChange={e => setOsControl(e.target.value === 'yes')}
                  >
                    <option value="no">No</option>
                    <option value="yes">Yes</option>
                  </select>
                </div>

                <div className="field">
                  <label>Must data stay on campus?</label>
                  <select
                    value={campus ? 'yes' : 'no'}
                    onChange={e => setCampus(e.target.value === 'yes')}
                  >
                    <option value="no">No</option>
                    <option value="yes">Yes</option>
                  </select>
                </div>

                <button
                  className="primary-btn"
                  onClick={() => {
                    if (
                      traffic.length !== 24 ||
                      error ||
                      traffic.some(v => !Number.isFinite(v) || v < 0)
                    ) {
                      setError('Please provide exactly 24 valid hourly values.')
                      return
                    }
                    setShowResult(true)
                  }}
                >
                  Analyze My Workload <span>→</span>
                </button>
              </div>

              <div className="panel result-panel">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">INTELLIGENT RECOMMENDATION</p>
                    <h2>Your Cloud Strategy</h2>
                  </div>
                  <span className="live-badge">● LIVE</span>
                </div>

                {!showResult ? (
                  <div className="empty-state">
                    <div className="empty-icon">✧</div>
                    <h3>Ready to analyze</h3>
                    <p>
                      Enter your workload details and click Analyze My
                      Workload to see your cloud recommendations.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="recommendation">
                      <span>RECOMMENDED SERVICE MODEL</span>
                      <h2>{result.recommendation.serviceModel}</h2>
                      <p>{result.recommendation.serviceReason}</p>
                    </div>

                    <div className="deployment">
                      <div>
                        <span>DEPLOYMENT MODEL</span>
                        <h3>{result.recommendation.deploymentModel}</h3>
                        <p style={{ color: '#9299b1', fontSize: 11, marginTop: 7 }}>
                          {result.recommendation.deploymentReason}
                        </p>
                      </div>
                      <span className="deployment-icon">◉</span>
                    </div>

                    <div className="cost-preview">
                      <span>ON-DEMAND IAAS MONTHLY ESTIMATE</span>
                      <h2>{money(result.costs.onDemandIaaS)}</h2>
                      <div className="cost-lines">
                        <p>Compute <b>{money(result.costs.iaasCompute)}</b></p>
                        <p>Storage <b>{money(result.costs.storage)}</b></p>
                        <p>Data transfer <b>{money(result.costs.transfer)}</b></p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </section>
          </>
        )}

        {activePage === 'Cloud Advisor' && (
          <section className="panel">
            <p className="eyebrow">INTELLIGENT RECOMMENDATION ENGINE</p>
            <h2>Your Cloud Strategy</h2>

            <div className="recommendation" style={{ marginTop: 20 }}>
              <span>RECOMMENDED SERVICE MODEL</span>
              <h2>{result.recommendation.serviceModel}</h2>
              <p>{result.recommendation.serviceReason}</p>
            </div>

            <div className="deployment" style={{ marginTop: 20 }}>
              <div>
                <span>DEPLOYMENT MODEL</span>
                <h3>{result.recommendation.deploymentModel}</h3>
                <p>{result.recommendation.deploymentReason}</p>
              </div>
            </div>

            <div className="cost-lines">
              <p>Expected users <b>{users}</b></p>
              <p>Storage requirement <b>{storage} GB</b></p>
              <p>Monthly data transfer <b>{dataOut} GB</b></p>
              <p>OS-level control <b>{osControl ? 'Required' : 'Not required'}</b></p>
              <p>Campus-only data <b>{campus ? 'Yes' : 'No'}</b></p>
            </div>

            <p style={{ marginTop: 20 }}>
              Change workload inputs on the Dashboard to update this recommendation.
            </p>
            <button className="primary-btn" onClick={() => setActivePage('Dashboard')}>
              Edit Workload →
            </button>
          </section>
        )}

        {activePage === 'Cost Analysis' && (
          <section className="panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">MONTHLY COST BREAKDOWN</p>
                <h2>Compare Cloud Service Models</h2>
              </div>
              <span className="step-badge">INR / MONTH</span>
            </div>

            <div style={{ width: '100%', height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 15, left: 10, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#30364c" />
                  <XAxis dataKey="model" stroke="#a5abc0" tick={{ fontSize: 10 }} />
                  <YAxis stroke="#a5abc0" tick={{ fontSize: 10 }} />
                  <Tooltip
                    formatter={value => money(Number(value))}
                    contentStyle={{ background: '#171c2d', border: '1px solid #3a4058' }}
                  />
                  <Bar dataKey="cost" fill="#9279ff" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="cost-lines">
              {costRows.map(item => (
                <p key={item.name}>
                  {item.name}
                  <b>{money(item.cost)}</b>
                </p>
              ))}
            </div>

            <h3 style={{ marginTop: 25 }}>Cost Components</h3>
            <div className="cost-lines">
              <p>IaaS compute <b>{money(result.costs.iaasCompute)}</b></p>
              <p>Reserved IaaS compute <b>{money(result.costs.reservedCompute)}</b></p>
              <p>PaaS compute <b>{money(result.costs.paasCompute)}</b></p>
              <p>Storage <b>{money(result.costs.storage)}</b></p>
              <p>Data transfer <b>{money(result.costs.transfer)}</b></p>
            </div>

            <h3 style={{ marginTop: 25 }}>Calculation Assumptions</h3>
            <div className="cost-lines">
              <p>Target utilization <b>70%</b></p>
              <p>Monthly hours <b>720</b></p>
              <p>Reserved IaaS discount <b>40%</b></p>
              <p>Storage rate <b>₹2 / GB-month</b></p>
              <p>Data transfer rate <b>₹5 / GB</b></p>
              <p>SaaS rate <b>₹150 / user-month</b></p>
            </div>
          </section>
        )}

        {activePage === 'Elasticity Simulator' && (
          <section className="panel">
            <p className="eyebrow">AUTO SCALING ANALYSIS</p>
            <h2>Elasticity Simulator</h2>
            <p style={{ marginTop: 10 }}>
              Simulate instance requirements using your 24-hour traffic pattern.
            </p>

            <div className="stats" style={{ marginTop: 25 }}>
              <div className="stat-card">
                <p>Peak Instances</p>
                <h3>{peakInstances}</h3>
                <small>At 70% utilization</small>
              </div>
              <div className="stat-card">
                <p>Elastic Daily Cost</p>
                <h3>{money(elasticDailyCost)}</h3>
                <small>Illustrative PaaS cost</small>
              </div>
              <div className="stat-card">
                <p>Fixed Daily Cost</p>
                <h3>{money(fixedDailyCost)}</h3>
                <small>Peak capacity all day</small>
              </div>
            </div>

            <div className="cost-lines">
              <p>Potential over-provisioning waste <b>{wastePercent.toFixed(1)}%</b></p>
              <p>Scale-up delay risk hours <b>{delayRiskHours}</b></p>
              <p>Scale-up delay assumption <b>1 hour</b></p>
              <p>Instance capacity <b>150 requests/sec</b></p>
              <p>Target utilization <b>70%</b></p>
            </div>

            <h3 style={{ marginTop: 25 }}>Hourly Instance Requirement</h3>
            <div style={{ width: '100%', height: 300, marginTop: 15 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourlyInstances.map((instances, hour) => ({
                  hour: `${hour}:00`,
                  instances,
                }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#30364c" />
                  <XAxis dataKey="hour" stroke="#a5abc0" tick={{ fontSize: 10 }} />
                  <YAxis stroke="#a5abc0" allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="instances" fill="#9279ff" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <small style={{ color: '#9299b1' }}>
              Educational simulation: delay-risk hours count increases in
              required instances compared with the previous hour. Actual
              SLA breach duration depends on the deployment and traffic.
            </small>
          </section>
        )}

        {activePage === 'Saved Scenarios' && (
          <section className="panel">
            <p className="eyebrow">SCENARIO MANAGEMENT</p>
            <h2>Saved Workload Scenarios</h2>
            <p style={{ marginTop: 10 }}>
              Save your current workload recommendation for later comparison.
            </p>

            <div className="field" style={{ marginTop: 20 }}>
              <label>Scenario name</label>
              <input
                value={scenarioName}
                onChange={e => setScenarioName(e.target.value)}
                placeholder="Enter scenario name"
              />
            </div>

            <button className="primary-btn" onClick={saveScenario}>
              Save Current Scenario +
            </button>

            {savedScenarios.length === 0 ? (
              <div className="empty-state" style={{ marginTop: 25 }}>
                <div className="empty-icon">◷</div>
                <h3>No saved scenarios yet</h3>
                <p>Save your first workload scenario to see it here.</p>
              </div>
            ) : (
              <div style={{ marginTop: 25 }}>
                {savedScenarios.map(scenario => (
                  <div className="panel" key={scenario.id} style={{ marginBottom: 15 }}>
                    <div className="panel-heading">
                      <h3>{scenario.name}</h3>
                      <button
                        className="primary-btn"
                        onClick={() => deleteScenario(scenario.id)}
                      >
                        Delete
                      </button>
                    </div>
                    <div className="cost-lines">
                      <p>Users <b>{scenario.users}</b></p>
                      <p>Storage <b>{scenario.storage} GB</b></p>
                      <p>Data transfer <b>{scenario.dataOut} GB</b></p>
                      <p>Service model <b>{scenario.model}</b></p>
                      <p>Deployment <b>{scenario.deployment}</b></p>
                      <p>On-demand IaaS estimate <b>{money(scenario.cost)}</b></p>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <small style={{ color: '#9299b1' }}>
              Current version stores scenarios in browser memory. Database
              persistence and shareable scenario links are not connected yet.
            </small>
          </section>
        )}

        <footer>
          <span>☁ CloudWise</span>
          <span>Cloud decisions made simpler.</span>
          <span>ABES Cloud Hackathon 2026</span>
        </footer>
      </main>
    </div>
  )
}

export default App
