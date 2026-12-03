import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronRight, Flame, Footprints, Layers3, Maximize2, Pause, Play, Radio, RotateCcw, Shield, Users, Volume2, VolumeX, Wind, X, Zap } from 'lucide-react'
import BuildingScene from './components/BuildingScene.jsx'
import GameScene from './components/GameScene.jsx'
import AutonomousSimulation from './components/AutonomousSimulation.jsx'
import { buildingGraph } from './algorithms/buildingGraph.js'
import { findSafestRoute } from './algorithms/evacuationPathfinding.js'
import { scoreRun } from './systems/scoringSystem.js'
import { createSoundSystem } from './systems/soundSystem.js'
import { getFireHazards, isNearFire } from './systems/hazardSystem.js'

const scenarios = [
  { id: 'fire', title: 'Fire emergency', sub: 'Smoke-aware evacuation', detail: 'Find a safe exit while fire and smoke change the routes around you.', icon: Flame, tone: 'ember', meta: 'HAZARD RESPONSE' },
  { id: 'quake', title: 'Earthquake', sub: 'Drop, cover & hold on', detail: 'Practise protective action, then assess the building before evacuation.', icon: Radio, tone: 'gold', meta: 'PROTECTIVE ACTION' },
]
const fmtTime = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

function Brand({ light = false }) {
  return <div className={`brand ${light ? 'brand-light' : ''}`}><span className="brand-mark"><span /><span /><span /></span><span>RESQ<span className="brand-accent">3D</span></span></div>
}

function Landing({ onStart, onAutonomous, scenario, setScenario }) {
  return <main className="landing">
    <nav className="topbar wrap"><Brand /><div className="top-links"><a href="#how">How it works</a><a href="#about">About the project</a></div><a className="lab-tag" href="#about"><span className="status-dot" /> CGVR LAB PROJECT <span className="tag-divider">/</span> 2025–26</a></nav>
    <section className="hero wrap">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-line" /> PREPAREDNESS, PRACTICED</div>
        <h1>Know what to do<br />when <span>every second</span><br />counts.</h1>
        <p className="hero-text">A hands-on 3D building simulator to practise emergency response, make safer choices, and find your way out.</p>
        <div className="hero-actions"><a className="button button-primary" href="#scenarios">Choose a scenario <ArrowRight size={17} /></a><a className="text-link" href="#how">Explore the simulator <ArrowDown size={15} /></a></div>
        <div className="hero-proof"><div className="proof-icons"><span><Layers3 size={14} /></span><span><Footprints size={14} /></span><span><Shield size={14} /></span></div><span>BUILT FOR THE CGVR LAB</span><i /> <span>NO HEADSET REQUIRED</span></div>
      </div>
      <div className="hero-art" aria-label="Isometric preview of the three storey ResQ3D training building"><div className="art-glow" /><div className="art-grid" /><div className="model-badge"><span className="pulse-dot" /> LIVE ENVIRONMENT <span>01 / 03</span></div><BuildingScene preview /><div className="art-caption"><span>TRAINING FACILITY</span><b>North wing · 3 floors</b></div><div className="art-scale">BUILDING MODEL <span>ISOMETRIC VIEW</span></div></div>
      <div className="hero-index"><span>01</span><i /><span>03</span></div>
    </section>
    <section className="scenario-section wrap" id="scenarios"><div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> SELECT YOUR SCENARIO</div><h2>Where will you start?</h2></div><p>Each simulation changes the environment<br />and asks you to think on your feet.</p></div><div className="scenario-grid">{scenarios.map((s, i) => { const Icon = s.icon; return <button key={s.id} className={`scenario-card ${scenario === s.id ? 'selected' : ''} ${s.tone}`} onClick={() => setScenario(s.id)}><div className="card-top"><span className="card-icon"><Icon size={19} /></span><span className="card-meta">0{i + 1} <i /> {s.meta}</span><span className="select-check"><Check size={14} /></span></div><div className="card-content"><h3>{s.title}</h3><h4>{s.sub}</h4><p>{s.detail}</p></div><div className="card-bottom"><span>{scenario === s.id ? 'SELECTED' : 'SELECT SCENARIO'}</span><ChevronRight size={16} /></div></button> })}</div><div className="start-row"><div className="start-note"><span className="note-dot" /> <span><b>Choose a mode.</b> The autonomous mode runs a five-floor incident.</span></div><div className="start-mode-actions"><button className="button button-start" onClick={onStart}>Guided evacuation <ArrowUpRight size={17} /></button><button className="button auto-start" onClick={onAutonomous}>Autonomous monitor <Users size={16} /></button></div></div></section>
    <section className="how-section" id="how"><div className="wrap how-inner"><div className="how-title"><div className="eyebrow"><span className="eyebrow-line" /> YOUR TRAINING RUN</div><h2>Learn the space.<br /><span>Trust your instincts.</span></h2><p>A guided practice environment built around real response principles.</p></div><div className="steps"><div className="step"><span className="step-no">01</span><div><h3>Orient yourself</h3><p>Explore a three-floor building and get familiar with the exits.</p></div><Layers3 size={18} /></div><div className="step"><span className="step-no">02</span><div><h3>Respond to the scenario</h3><p>Follow context-aware guidance as conditions change.</p></div><Zap size={18} /></div><div className="step"><span className="step-no">03</span><div><h3>Make your way to safety</h3><p>Use the recommended route to reach the assembly point.</p></div><Shield size={18} /></div></div></div></section>
    <footer className="footer wrap" id="about"><Brand /><p>An educational CGVR laboratory project.<br />For learning and demonstration purposes.</p><span>BUILT BY TWO STUDENTS <i /> RESQ3D © 2025–26</span></footer>
  </main>
}

function PerformanceReportLegacy({ report, scenario, onRestart, onHome }) {
  return <div className="report-backdrop"><section className="report-panel"><button className="report-close" onClick={onHome} aria-label="Close report"><X size={18} /></button><div className="eyebrow"><span className="eyebrow-line" /> TRAINING RUN COMPLETE</div><h2>{report.safeArrival ? 'You made it to safety.' : 'Run ended'}</h2><p className="report-sub">{scenario === 'fire' ? 'Fire emergency' : 'Earthquake'} · North wing training facility</p><div className="score-card"><div><span>RESPONSE SCORE</span><strong>{report.score}<small>/100</small></strong></div><div className="score-ring" style={{ '--score': `${report.score * 3.6}deg` }}><span>{report.score}</span></div></div><div className="report-stats"><div><span>TIME</span><b>{fmtTime(report.seconds)}</b></div><div><span>ROUTE SAFETY</span><b className={report.tookSafeRoute ? 'good' : 'bad'}>{report.tookSafeRoute ? 'Recommended' : 'Unsafe choices'}</b></div><div><span>PROTECTIVE ACTION</span><b>{report.correctActions}/{report.requiredActions} complete</b></div><div><span>UNSAFE DECISIONS</span><b>{report.unsafeDecisions}</b></div><div><span>HAZARDS ENCOUNTERED</span><b>{report.hazardsEncountered}</b></div><div><span>DESTINATION</span><b>{report.safeArrival ? 'Assembly point' : 'Not reached'}</b></div></div><div className="report-route"><span>RECOMMENDED ROUTE</span><p>{report.recommendedRoute.map((n) => buildingGraph.nodes[n]?.label || n).join('  →  ')}</p><span>ROUTE TAKEN</span><p>{report.actualRoute.length ? report.actualRoute.map((n) => buildingGraph.nodes[n]?.label || n).join('  →  ') : 'No evacuation route recorded'}</p></div><div className="suggestions"><b>Next time</b>{report.suggestions.map((s) => <p key={s}>• {s}</p>)}</div><div className="report-actions"><button className="button button-start" onClick={onRestart}><RotateCcw size={15} /> Run again</button><button className="report-home" onClick={onHome}>Back to briefing</button></div><p className="report-disclaimer">Educational simulation only. This is not a certified real-world evacuation system.</p></section></div>
}

const quizByScenario = {
  fire: [
    { question: 'You enter a smoke-filled corridor. What should you do?', options: ['Stand tall and move quickly', 'Crouch low and use a clear exit route'], answer: 1 },
    { question: 'A closed door handle feels hot. What is safest?', options: ['Keep it closed and find another route', 'Open it to check the room'], answer: 0 },
    { question: 'Which way should you leave a multi-storey building?', options: ['Use the elevator', 'Use the stairs and follow exit signs'], answer: 1 },
  ],
  quake: [
    { question: 'What should you do while the ground is shaking?', options: ['Drop, cover, and hold on', 'Run for the stairs'], answer: 0 },
    { question: 'After shaking stops, which route is safer?', options: ['Use an elevator', 'Check hazards and use the stairs'], answer: 1 },
    { question: 'If smoke is in your path, how can you reduce exposure?', options: ['Stay low and move to a clear route', 'Walk upright through it'], answer: 0 },
  ],
}

function PerformanceReport({ report, scenario, onRestart, onHome, onQuizComplete }) {
  const [answers, setAnswers] = useState([null, null, null])
  const [submitted, setSubmitted] = useState(report.quizSubmitted || false)
  const quiz = quizByScenario[scenario]
  const submitQuiz = () => {
    if (answers.some((answer) => answer === null) || submitted) return
    const correct = answers.reduce((count, answer, index) => count + Number(answer === quiz[index].answer), 0)
    setSubmitted(true); onQuizComplete(correct)
  }
  return <div className="report-backdrop"><section className="report-panel"><button className="report-close" onClick={onHome} aria-label="Close report"><X size={18} /></button><div className="eyebrow"><span className="eyebrow-line" /> TRAINING RUN COMPLETE</div><h2>{report.safeArrival ? 'You made it to safety.' : 'Run ended'}</h2><p className="report-sub">{scenario === 'fire' ? 'Fire emergency' : 'Earthquake'} · North wing training facility</p>
    <div className="score-card"><div><span>RESPONSE SCORE</span><strong>{report.score}<small>/100</small></strong></div><div className="score-ring" style={{ '--score': `${report.score * 3.6}deg` }}><span>{report.score}</span></div></div>
    <div className="report-stats"><div><span>TIME</span><b>{fmtTime(report.seconds)}</b></div><div><span>ROUTE SAFETY</span><b className={report.tookSafeRoute ? 'good' : 'bad'}>{report.tookSafeRoute ? 'Recommended' : 'Rerouted / unsafe'}</b></div><div><span>PROTECTIVE ACTION</span><b>{report.correctActions}/{report.requiredActions} complete</b></div><div><span>UNSAFE DECISIONS</span><b>{report.unsafeDecisions}</b></div><div><span>DECISIONS SAFE</span><b>{report.correctDecisions}/{report.totalDecisions}</b></div><div><span>HEALTH REMAINING</span><b>{report.healthRemaining}%</b></div><div><span>HAZARDS ENCOUNTERED</span><b>{report.hazardsEncountered}</b></div><div><span>DESTINATION</span><b>{report.safeArrival ? 'Assembly point' : 'Not reached'}</b></div></div>
    <div className="report-route"><span>RECOMMENDED ROUTE</span><p>{report.recommendedRoute.map((n) => buildingGraph.nodes[n]?.label || n).join('  →  ')}</p><span>ROUTE TAKEN</span><p>{report.actualRoute.length ? report.actualRoute.map((n) => buildingGraph.nodes[n]?.label || n).join('  →  ') : 'No evacuation route recorded'}</p></div>
    <div className="decision-review"><b>Decision review</b>{report.decisions.length ? report.decisions.map((item, i) => <p key={i}><span className={item.safe ? 'good' : 'bad'}>{item.safe ? 'SAFE' : 'UNSAFE'}</span> {item.title} · Chose “{item.choice}”; safest choice: “{item.safest}”.</p>) : <p>No decision prompts reached during this run.</p>}</div>
    <div className="quiz-panel"><div className="hud-label">3-QUESTION KNOWLEDGE CHECK</div>{quiz.map((item, questionIndex) => <div className="quiz-question" key={item.question}><b>{questionIndex + 1}. {item.question}</b>{item.options.map((option, optionIndex) => <button key={option} className={answers[questionIndex] === optionIndex ? 'selected' : ''} aria-pressed={answers[questionIndex] === optionIndex} disabled={submitted} onClick={() => setAnswers((previous) => previous.map((answer, i) => i === questionIndex ? optionIndex : answer))}>{option}</button>)}</div>)}{!submitted ? <button className="button button-start quiz-submit" disabled={answers.some((answer) => answer === null)} onClick={submitQuiz}>Submit answers</button> : <p className="quiz-result">Quiz result: {report.quizCorrect}/3 correct. Your score includes this result.</p>}</div>
    <div className="suggestions"><b>Next time</b>{report.suggestions.map((suggestion) => <p key={suggestion}>• {suggestion}</p>)}</div><div className="report-actions"><button className="button button-start" onClick={onRestart}><RotateCcw size={15} /> Run again</button><button className="report-home" onClick={onHome}>Back to briefing</button></div><p className="report-disclaimer">Educational simulation only. This is not a certified real-world evacuation system.</p></section></div>
}

function Simulation({ scenario, onBack, onRestart }) {
  const sound = useMemo(() => createSoundSystem(), [])
  const [paused, setPaused] = useState(false), [seconds, setSeconds] = useState(0), [floor, setFloor] = useState(0)
  const [nearby, setNearby] = useState(null), [doorOpen, setDoorOpen] = useState(true), [fireActive, setFireActive] = useState(true)
  const [fireLocation, setFireLocation] = useState('east')
  const [quakePhase, setQuakePhase] = useState(scenario === 'quake' ? 'shaking' : 'none'), [shelterDone, setShelterDone] = useState(false)
  const [extinguisherDone, setExtinguisherDone] = useState(false), [notice, setNotice] = useState('')
  const [volume, setVolume] = useState(0.25), [muted, setMuted] = useState(false), [safety, setSafety] = useState(100)
  const [health, setHealth] = useState(100), [crouched, setCrouched] = useState(false), [smokeExposure, setSmokeExposure] = useState(0)
  const secondsRef = useRef(seconds); secondsRef.current = seconds
  const [unsafeDecisions, setUnsafeDecisions] = useState(0), [hazardsEncountered, setHazardsEncountered] = useState(0)
  const [routeDeviation, setRouteDeviation] = useState(false)
  const [activeDecision, setActiveDecision] = useState(null), [explanation, setExplanation] = useState(null)
  const [decisions, setDecisions] = useState([]), decisionFlags = useRef(new Set())
  const playerPosition = useRef({ x: 0, z: 5.2, floor: 0 })
  const [eventHazards, setEventHazards] = useState({}), [blockedExit, setBlockedExit] = useState(null)
  const [powerCut, setPowerCut] = useState(false), [smokeStairwell, setSmokeStairwell] = useState(null), [fireBurst, setFireBurst] = useState(false)
  const [eventTriggered, setEventTriggered] = useState(false)
  const [runEvent] = useState(() => { const roll = Math.random(); return roll < .34 ? 'blocked-exit' : roll < .67 ? 'power-cut' : 'smoke-stairwell' })
  const [routeLog, setRouteLog] = useState(['f0-hall']), [report, setReport] = useState(null), [fireTouches, setFireTouches] = useState(0)
  const [selectedExit, setSelectedExit] = useState(null)
  const [currentNode, setCurrentNode] = useState('f0-hall')
  const fireHazards = useMemo(() => ({ ...(scenario === 'fire' ? getFireHazards(fireLocation, fireActive) : {}), ...eventHazards }), [scenario, fireActive, fireLocation, eventHazards])
  const routeResult = useMemo(() => findSafestRoute(buildingGraph, currentNode, selectedExit ? [selectedExit] : buildingGraph.exits, fireHazards), [currentNode, fireHazards, selectedExit])
  const alternateExit = routeResult.destination === 'f0-west-exit' ? 'f0-east-exit' : 'f0-west-exit'
  const alternateRoute = useMemo(() => findSafestRoute(buildingGraph, currentNode, [alternateExit], fireHazards), [currentNode, alternateExit, fireHazards])
  const [baselineRoute, setBaselineRoute] = useState(routeResult.path)
  const objective = scenario === 'fire' ? 'Avoid smoke and fire. Follow the green route to an exit, then reach the outdoor assembly point.' : quakePhase === 'shaking' ? 'Drop, cover and hold on under a sturdy table until the shaking stops.' : !shelterDone ? 'The shaking has stopped. Check your surroundings and evacuate by the stairs.' : 'Protective action recorded. Follow the route to the outdoor assembly point.'
  useEffect(() => { sound.unlock(); sound.setVolume(muted ? 0 : volume); if (scenario === 'fire') { sound.startLoop('fire'); sound.cue('alarm') } else { sound.startLoop('quake'); sound.cue('quake') } return () => sound.stopAll() }, [scenario, sound])
  useEffect(() => { sound.setVolume(muted ? 0 : volume) }, [volume, muted, sound])
  useEffect(() => { if (paused || report) return undefined; const id = window.setInterval(() => setSeconds((value) => value + 1), 1000); return () => window.clearInterval(id) }, [paused, report])
  useEffect(() => { if (scenario !== 'quake') return undefined; const id = window.setTimeout(() => { setQuakePhase('inspect'); sound.stopLoop('quake'); sound.cue('instruction'); setNotice('Shaking stopped. Look for hazards, then evacuate using the stairs.') }, 8500); return () => window.clearTimeout(id) }, [scenario, sound])
  useEffect(() => {
    const key = (e) => { if (e.code === 'Escape') { e.preventDefault(); if (!report && !activeDecision && !explanation) setPaused((p) => !p) } }
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key)
  }, [report, activeDecision, explanation])
  useEffect(() => { if (!notice) return undefined; const id = window.setTimeout(() => setNotice(''), 4200); return () => window.clearTimeout(id) }, [notice])

  const openDecision = useCallback((id) => {
    if (decisionFlags.current.has(id) || activeDecision || report) return
    decisionFlags.current.add(id); setActiveDecision(id); setPaused(true); document.exitPointerLock?.()
  }, [activeDecision, report])
  useEffect(() => {
    if (eventTriggered || seconds < 15 || report) return
    setEventTriggered(true)
    const side = scenario === 'fire' ? fireLocation : (Math.random() < .5 ? 'east' : 'west')
    const edge = side === 'east' ? 'f0-east->f0-east-exit' : 'f0-west->f0-west-exit'
    setBlockedExit(side); setEventHazards({ [edge]: 'blocked' })
    if (selectedExit === `f0-${side}-exit`) setSelectedExit(null)
    const hazardSnapshot = { ...(scenario === 'fire' ? getFireHazards(fireLocation, fireActive) : {}), [edge]: 'blocked' }
    setBaselineRoute(findSafestRoute(buildingGraph, currentNode, buildingGraph.exits, hazardSnapshot).path)
    if (runEvent === 'power-cut') {
      setPowerCut(true); setSeconds((value) => value + 2)
      window.setTimeout(() => setPowerCut(false), 7000)
      setNotice(`Power cut. Emergency lights are on and the ${side} exit is blocked; check the revised route.`)
    } else if (runEvent === 'smoke-stairwell') {
      setSmokeStairwell(side)
      setNotice(`Smoke has filled the ${side} stairwell. Keep clear; the ${side} exit is blocked and your route has changed.`)
    } else {
      setNotice(`Debris blocks the ${side} exit. The route guidance is being recalculated.`)
    }
    sound.cue('warning')
  }, [eventTriggered, seconds, report, scenario, fireLocation, fireActive, currentNode, selectedExit, runEvent, sound])
  useEffect(() => {
    const id = window.setInterval(() => {
      const { x, z, floor: playerFloor } = playerPosition.current
      const fireX = fireLocation === 'east' ? 5.8 : -5.8
      const fireSmoke = scenario === 'fire' && playerFloor === 0 && Math.abs(x - fireX) < 4.2 && Math.abs(z + .15) < 4
      const stairX = smokeStairwell === 'west' ? -7.7 : 7.7
      const stairSmoke = smokeStairwell && Math.abs(x - stairX) < 2.5 && z < -1.8
      const density = Math.max(0, Math.min(1, secondsRef.current / 55))
      const exposure = (fireSmoke || stairSmoke) ? density : 0
      setSmokeExposure(exposure)
      if (exposure > .18) {
        const damage = exposure * (crouched ? 1.4 : 6.5)
        setHealth((value) => Math.max(0, value - damage))
        setSafety((value) => Math.max(0, value - damage * .4))
      }
    }, 1000)
    return () => window.clearInterval(id)
  }, [fireLocation, scenario, smokeStairwell, crouched])
  useEffect(() => {
    const down = (event) => { if (event.code === 'KeyC' && !event.repeat && !paused && !report && !activeDecision && !explanation) setCrouched(true) }
    const up = (event) => { if (event.code === 'KeyC') setCrouched(false) }
    const blur = () => setCrouched(false)
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur) }
  }, [paused, report, activeDecision, explanation])

  const reset = onRestart
  const resolveDecision = useCallback((choiceId) => {
    if (!activeDecision) return
    const prompts = {
      elevator: { title: 'Elevator or stairs?', safest: 'Use the stairs', choices: { stairs: 'Use the stairs', elevator: 'Take the elevator' } },
      hotDoor: { title: 'The door handle feels hot. Open it?', safest: 'Keep it closed and find another route', choices: { closed: 'Keep it closed and find another route', open: 'Open it anyway' } },
      colleague: { title: 'A colleague is frozen with fear. What do you do?', safest: 'Call out and guide them toward the exit', choices: { help: 'Call out and guide them', leave: 'Keep going alone' } },
    }
    const prompt = prompts[activeDecision]
    if (!prompt) return
    const safe = choiceId === ({ elevator: 'stairs', hotDoor: 'closed', colleague: 'help' })[activeDecision]
    const choice = prompt.choices[choiceId]
    const body = activeDecision === 'elevator'
      ? (safe ? 'Stairs remain usable during a fire and power failure. Elevators can stop between floors and expose occupants to smoke.' : 'The lift loses power and stops between floors. Emergency lighting comes on; this delay and smoke exposure reduce your safety.')
      : activeDecision === 'hotDoor'
        ? (safe ? 'A hot handle can mean fire is on the other side. Keep the door shut and use the alternate route.' : 'Opening a door into a fire can feed the flames with fresh oxygen and expose you to heat and smoke.')
        : (safe ? 'A calm voice and clear direction can help a frozen person move. Stay together and keep toward the exit.' : 'Leaving a person in distress can slow the group later. Call out and guide them while continuing toward safety.')
    setDecisions((previous) => [...previous, { title: prompt.title, choice, safest: prompt.safest, safe }])
    if (activeDecision === 'hotDoor') setDoorOpen(safe ? false : true)
    if (!safe) {
      setUnsafeDecisions((value) => value + 1); setSafety((value) => Math.max(0, value - 22)); setHealth((value) => Math.max(0, value - 14))
      if (activeDecision === 'elevator') { setPowerCut(true); setSeconds((value) => value + 8); window.setTimeout(() => setPowerCut(false), 7000) }
      if (activeDecision === 'hotDoor') { setFireBurst(true); setHazardsEncountered((value) => value + 1); window.setTimeout(() => setFireBurst(false), 4500) }
    } else if (activeDecision === 'colleague') setSeconds((value) => value + 3)
    setActiveDecision(null); setExplanation({ title: prompt.title, safe, body }); sound.cue(safe ? 'instruction' : 'warning')
  }, [activeDecision, sound])

  const continueAfterExplanation = () => { setExplanation(null); setPaused(false) }
  const finishQuiz = (quizCorrect) => {
    setReport((previous) => {
      if (!previous) return previous
      const result = scoreRun({ ...previous.scoreInputs, quizCorrect })
      return { ...previous, ...result, quizCorrect, quizSubmitted: true }
    })
  }

  const finish = useCallback(() => {
    if (report) return
    const tookSafeRoute = !routeDeviation && unsafeDecisions === 0 && hazardsEncountered === 0
    const correctActions = scenario === 'fire' ? Number(extinguisherDone) : Number(shelterDone)
    const requiredActions = 1
    const correctDecisions = decisions.filter((item) => item.safe).length, totalDecisions = decisions.length
    const scoreInputs = { seconds, unsafeDecisions, hazardsEncountered, correctActions, requiredActions, safeArrival: true, tookSafeRoute, healthRemaining: Math.round(health), correctDecisions, totalDecisions, quizCorrect: 0, quizTotal: 3 }
    const result = scoreRun(scoreInputs)
    const full = { ...result, scoreInputs, seconds, unsafeDecisions, hazardsEncountered, correctActions, requiredActions, safeArrival: true, tookSafeRoute, recommendedRoute: baselineRoute, actualRoute: routeLog, healthRemaining: Math.round(health), decisions, correctDecisions, totalDecisions, quizCorrect: 0, quizSubmitted: false }
    setReport(full); setPaused(true); sound.stopAll(); sound.cue('complete')
  }, [report, baselineRoute, routeLog, scenario, extinguisherDone, shelterDone, seconds, unsafeDecisions, hazardsEncountered, routeDeviation, decisions, health, sound])

  const handleInteract = useCallback((id) => {
    sound.unlock()
    if (id === 'door' && scenario === 'fire') { openDecision('hotDoor') }
    else if (id === 'door') { setDoorOpen((open) => !open); setNotice(doorOpen ? 'Corridor door closed.' : 'Corridor door opened. Keep fire doors closed when evacuating.') }
    if (id === 'extinguisher') { setExtinguisherDone(true); setNotice('Extinguisher inspection: remember PASS — Pull, Aim, Squeeze, Sweep. Evacuate if the fire is spreading.'); sound.cue('instruction') }
    if (id === 'shelter') {
      if (scenario === 'quake' && quakePhase === 'shaking') { setShelterDone(true); setNotice('Drop, Cover and Hold On recorded. Stay sheltered until shaking stops.'); sound.cue('instruction') }
      else if (scenario === 'quake' && quakePhase === 'inspect' && !shelterDone) setNotice('Protective action was not recorded during shaking. Review Drop, Cover and Hold On and try again.')
      else setNotice('A sturdy table provides cover during shaking. Stay away from windows.')
    }
    if (id === 'stairs' || id === 'stairs-west') {
      const next = floor === 0 ? 1 : Math.max(floor - 1, 0)
      setFloor(next); const node = id === 'stairs-west' ? `f${next}-west-stairs` : `f${next}-stairs`; setCurrentNode(node); setRouteLog((prev) => [...prev, node]); setNotice(`You are now on floor ${next + 1}. Rechecking available routes.`)
    }
    if (id.startsWith('stairs-up') || id.startsWith('stairs-down')) {
      const up = id.startsWith('stairs-up'), west = id.endsWith('-west')
      const next = up ? Math.min(floor + 1, 4) : Math.max(floor - 1, 0)
      setFloor(next); const node = west ? `f${next}-west-stairs` : `f${next}-stairs`; setCurrentNode(node); setRouteLog((prev) => [...prev, node]); setNotice(`You are now on floor ${next + 1}. Rechecking available routes.`)
    }
    if (id === 'sign') setNotice('Exit sign inspected. Use stairs during an evacuation; never use elevators.')
    if (id === 'exit') setNotice('Continue outside to the marked green assembly point.')
  }, [doorOpen, floor, scenario, quakePhase, shelterDone, sound, openDecision])

  const handleNearby = useCallback((object) => setNearby(object), [])
  // A concise scene status callback is used for objective progress, not for every animation frame.
  const updatePosition = useCallback(({ x, z, floor: playerFloor }) => {
    playerPosition.current = { x, z, floor: playerFloor }
    if (playerFloor === 0) {
      if (Math.abs(x) < 2 && z > 4.2) openDecision('elevator')
      if (Math.abs(x) < 1.8 && Math.abs(z - 1.4) < 1.8) openDecision('colleague')
      const node = z < -2 && x > 4 ? 'f0-stairs' : z < -2 && x < -4 ? 'f0-west-stairs' : Math.abs(x) > 3.3 ? x < 0 ? 'f0-west' : 'f0-east' : 'f0-hall'
      if (node !== currentNode && buildingGraph.nodes[node]) {
        const recommended = findSafestRoute(buildingGraph, currentNode, selectedExit ? [selectedExit] : buildingGraph.exits, fireHazards).path
        if (!recommended.includes(node)) setRouteDeviation(true)
        setCurrentNode(node); setRouteLog((prev) => prev.includes(node) ? prev : [...prev, node])
      }
      const inFire = scenario === 'fire' && fireActive && isNearFire(x, z, fireLocation)
      if (inFire && !fireTouches) { setFireTouches(1); setHazardsEncountered((v) => v + 1); setSafety((v) => Math.max(0, v - 25)); setUnsafeDecisions((v) => v + 1); setNotice('Danger: you are near fire. Turn back and follow the alternate route.'); sound.cue('warning') }
    } else {
      const node = z < -2 && x > 4 ? `f${playerFloor}-stairs` : z < -2 && x < -4 ? `f${playerFloor}-west-stairs` : `f${playerFloor}-hall`
      if (node !== currentNode && buildingGraph.nodes[node]) {
        const recommended = findSafestRoute(buildingGraph, currentNode, selectedExit ? [selectedExit] : buildingGraph.exits, fireHazards).path
        if (!recommended.includes(node)) setRouteDeviation(true)
        setCurrentNode(node); setRouteLog((prev) => prev.includes(node) ? [...prev, node] : [...prev, node])
      }
    }
  }, [currentNode, scenario, fireActive, fireLocation, fireTouches, sound, fireHazards, selectedExit, openDecision])

  const startPaused = () => { if (!paused) { setPaused(true); document.exitPointerLock?.() } else { setPaused(false) } }
  const nearestLabel = nearby?.label
  const decisionOptions = activeDecision === 'elevator'
    ? { title: 'Elevator or stairs?', prompt: 'The lift is available, but alarms are sounding. What do you choose?', choices: [['stairs', 'Use the stairs'], ['elevator', 'Take the elevator']] }
    : activeDecision === 'hotDoor'
      ? { title: 'The handle feels hot.', prompt: 'A hot handle can signal fire on the other side. Open the door?', choices: [['closed', 'Keep it closed and find another route'], ['open', 'Open it anyway']] }
      : activeDecision === 'colleague'
        ? { title: 'A colleague is frozen.', prompt: 'They are not moving toward the exit. What do you do?', choices: [['help', 'Call out and guide them'], ['leave', 'Keep going alone']] }
        : null
  return <main className="game-shell">
    <GameScene scenario={scenario} floor={floor} route={routeResult.path} doorOpen={doorOpen} earthquake={scenario === 'quake' && quakePhase === 'shaking'} fireActive={fireActive} fireLocation={fireLocation} paused={paused || !!report || !!activeDecision || !!explanation} crouched={crouched} smokeIntensity={Math.min(1, seconds / 55)} blockedExit={blockedExit} smokeStairwell={smokeStairwell} powerCut={powerCut} fireBurst={fireBurst} setNearby={handleNearby} onInteract={handleInteract} onArrive={finish} onPosition={updatePosition} />
    {smokeExposure > 0 && <div className="smoke-vignette" style={{ opacity: Math.min(.78, smokeExposure * .78), backdropFilter: `blur(${smokeExposure * 4}px)` }} />}
    <div className="health-hud"><span>VITALS · {crouched ? 'LOW PROFILE' : 'STANDING'}</span><div className="health-bar"><i style={{ width: `${health}%` }} /></div><b>{Math.round(health)}%</b></div>
    {smokeExposure > .18 && <div className="smoke-warning">SMOKE EXPOSURE · HOLD C TO CROUCH</div>}
    <div className="game-topbar"><button className="game-back" onClick={onBack}><ArrowLeft size={15} /> BRIEFING</button><Brand /><div className={`scenario-pill ${scenario}`}><span>{scenario === 'fire' ? <Flame size={14} /> : <Radio size={14} />}</span>{scenario === 'fire' ? 'FIRE EMERGENCY' : 'EARTHQUAKE'}</div></div>
    <div className="game-hud hud-left"><div className="hud-label">EMERGENCY STATUS</div><div className="emergency-state"><span className="pulse-dot" />{scenario === 'fire' ? 'FIRE ACTIVE' : quakePhase === 'shaking' ? 'SHAKING' : 'ASSESS & EVACUATE'}</div><div className="timer-row"><span>ELAPSED</span><b>{fmtTime(seconds)}</b><span className="floor-tag">FLOOR {floor + 1} / 5</span></div><div className="safety-row"><span>SAFETY</span><div className="safety-bar"><i style={{ width: `${safety}%` }} /></div><b>{safety}%</b></div></div>
    <div className="game-hud hud-right"><div className="hud-label">ROUTE GUIDANCE <span className="route-dot" /></div>{scenario === 'fire' && <button className="fire-location-button" onClick={() => { const next = fireLocation === 'east' ? 'west' : 'east'; const hazards = getFireHazards(next, fireActive); setBaselineRoute(findSafestRoute(buildingGraph, currentNode, buildingGraph.exits, hazards).path); setFireLocation(next); setSelectedExit(null); setFireTouches(0); setSafety(100); setNotice('Fire location changed. Recalculating the lowest-risk route.') }}>{fireLocation === 'east' ? 'Fire: East corridor · Change' : 'Fire: West corridor · Change'}</button>}{routeResult.warning ? <div className="route-warning">{routeResult.warning}</div> : <><div className="route-destination">{buildingGraph.nodes[routeResult.destination]?.label}</div><div className="route-path">{routeResult.path.map((node, i) => <span key={node}>{i > 0 && <b>→</b>}{buildingGraph.nodes[node]?.label}</span>)}</div><div className="route-status"><span className="route-dot" />{selectedExit ? 'SELECTED SAFE ALTERNATE' : 'LOWEST-RISK AVAILABLE ROUTE'}</div>{(alternateRoute.destination || selectedExit) && <button className="alternate-route-button" onClick={() => setSelectedExit(selectedExit ? null : alternateExit)}>{selectedExit ? 'Return to lowest-risk route' : `Choose ${alternateExit === 'f0-west-exit' ? 'west' : 'east'} exit instead`}</button>}</>}</div>
    <div className="objective-card"><span className="objective-icon">{scenario === 'fire' ? <Wind size={17} /> : <Shield size={17} />}</span><div><span className="hud-label">CURRENT OBJECTIVE</span><p>{objective}</p></div></div>
    {notice && <div className="toast-message"><span className="note-dot" />{notice}<button onClick={() => setNotice('')} aria-label="Dismiss"><X size={13} /></button></div>}
    {nearestLabel && !paused && !report && <div className="interaction-prompt"><span className="keycap">E</span>{nearestLabel}</div>}
    {(nearby?.id === 'stairs' || nearby?.id === 'stairs-west') && floor > 0 && floor < 4 && !paused && !report && <div className="stair-choices"><button onClick={() => handleInteract(nearby.id === 'stairs-west' ? 'stairs-down-west' : 'stairs-down')}>Down · Floor {floor}</button><button onClick={() => handleInteract(nearby.id === 'stairs-west' ? 'stairs-up-west' : 'stairs-up')}>Up · Floor {floor + 2}</button></div>}
    <div className="game-controls"><div className="movement-keys"><div><kbd>W</kbd></div><div><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><kbd>SHIFT</kbd></div></div><span>MOVE · RUN</span><i /><span><kbd>MOUSE</kbd> LOOK</span><i /><span>CLICK SCENE TO CAPTURE MOUSE</span></div>
    <div className="game-actions"><label className="volume-control"><button onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Enable sound' : 'Mute sound'}>{muted ? <VolumeX size={16} /> : <Volume2 size={16} />}</button><input aria-label="Volume" type="range" min="0" max="0.8" step="0.05" value={muted ? 0 : volume} onChange={(e) => { setVolume(Number(e.target.value)); if (Number(e.target.value) > 0) setMuted(false) }} /></label><button onClick={startPaused}><Pause size={15} />{paused ? 'Resume' : 'Pause'}</button><button onClick={reset}><RotateCcw size={15} />Restart</button></div>
    {paused && !report && !activeDecision && !explanation && <div className="pause-shade"><section><span className="pause-icon"><Pause size={20} /></span><div className="eyebrow"><span className="eyebrow-line" /> SIMULATION PAUSED</div><h2>Take a moment.</h2><p>Your progress is saved for this run. Press resume when you’re ready.</p><button className="button button-start" onClick={() => setPaused(false)}><Play size={15} /> Resume simulation</button><button className="report-home" onClick={reset}>Restart this run</button></section></div>}
    {activeDecision && decisionOptions && <div className="decision-shade"><section className="decision-card"><div className="eyebrow"><span className="eyebrow-line" /> DECISION POINT · ACTION PAUSED</div><h2>{decisionOptions.title}</h2><p>{decisionOptions.prompt}</p><div className="decision-choices">{decisionOptions.choices.map(([id, label]) => <button key={id} onClick={() => resolveDecision(id)}>{label}<ArrowRight size={15} /></button>)}</div></section></div>}
    {explanation && <div className="decision-shade"><section className="decision-card"><div className={`eyebrow ${explanation.safe ? 'safe' : 'unsafe'}`}><span className="eyebrow-line" /> {explanation.safe ? 'SAFER CHOICE' : 'UNSAFE CHOICE · CONSEQUENCE APPLIED'}</div><h2>{explanation.title}</h2><p>{explanation.body}</p><button className="button button-start" onClick={continueAfterExplanation}><Play size={15} /> Continue</button></section></div>}
    {report && <PerformanceReport report={report} scenario={scenario} onRestart={reset} onHome={onBack} onQuizComplete={finishQuiz} />}
    <div className="edu-banner">EDUCATIONAL SIMULATION ONLY <i /> NOT A CERTIFIED REAL-WORLD EVACUATION SYSTEM</div>
  </main>
}

export default function App() {
  const [scenario, setScenario] = useState('fire'), [started, setStarted] = useState(false), [autonomous, setAutonomous] = useState(false), [runId, setRunId] = useState(0)
  if (autonomous) return <AutonomousSimulation onBack={() => setAutonomous(false)} />
  return started ? <Simulation key={`${scenario}-${runId}`} scenario={scenario} onBack={() => setStarted(false)} onRestart={() => setRunId((id) => id + 1)} /> : <Landing scenario={scenario} setScenario={setScenario} onStart={() => setStarted(true)} onAutonomous={() => setAutonomous(true)} />
}
