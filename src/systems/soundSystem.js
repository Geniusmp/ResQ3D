export function createSoundSystem() {
  let context
  let master
  const active = new Map()
  const getContext = () => {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext
      if (!AudioContext) return null
      context = new AudioContext()
      master = context.createGain()
      master.gain.value = 0.25
      master.connect(context.destination)
    }
    if (context.state === 'suspended') context.resume()
    return context
  }
  const tone = (frequency, duration, type = 'sine', gain = 0.15, delay = 0) => {
    const ctx = getContext(); if (!ctx || !master) return
    const oscillator = ctx.createOscillator(), volume = ctx.createGain()
    oscillator.type = type; oscillator.frequency.value = frequency
    volume.gain.setValueAtTime(0, ctx.currentTime + delay)
    volume.gain.linearRampToValueAtTime(gain, ctx.currentTime + delay + 0.02)
    volume.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration)
    oscillator.connect(volume); volume.connect(master)
    oscillator.start(ctx.currentTime + delay); oscillator.stop(ctx.currentTime + delay + duration + 0.03)
  }
  return {
    unlock: getContext,
    setVolume(value) { getContext(); if (master) master.gain.value = value },
    cue(kind) {
      if (kind === 'alarm') { tone(880, .42, 'square', .06); tone(660, .42, 'square', .06, .5) }
      else if (kind === 'quake') { tone(48, 1.1, 'sawtooth', .15); tone(62, .9, 'triangle', .12, .35) }
      else if (kind === 'warning') { tone(420, .55, 'triangle', .13); tone(330, .7, 'triangle', .1, .48) }
      else if (kind === 'complete') { tone(523, .18, 'sine', .15); tone(659, .2, 'sine', .15, .16); tone(784, .42, 'sine', .15, .34) }
      else if (kind === 'instruction') tone(740, .13, 'sine', .11)
    },
    startLoop(kind) {
      const ctx = getContext(); if (!ctx || active.has(kind)) return
      const oscillator = ctx.createOscillator(), gain = ctx.createGain()
      oscillator.type = kind === 'fire' ? 'sawtooth' : 'triangle'
      oscillator.frequency.value = kind === 'fire' ? 58 : 42
      gain.gain.value = kind === 'fire' ? .035 : .075
      oscillator.connect(gain); gain.connect(master); oscillator.start()
      active.set(kind, { oscillator, gain })
    },
    stopLoop(kind) { const item = active.get(kind); if (item) { item.gain.gain.setTargetAtTime(0, context.currentTime, .1); item.oscillator.stop(context.currentTime + .5); active.delete(kind) } },
    stopAll() { for (const name of active.keys()) this.stopLoop(name) },
  }
}
