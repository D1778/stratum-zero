export function whoosh(ctx: AudioContext) {
  const bus = ctx.createGain();
  bus.connect(ctx.destination);
  const start = ctx.currentTime;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 1.25), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const sweep = ctx.createBiquadFilter(),
    gain = ctx.createGain(),
    noise = ctx.createBufferSource();
  noise.buffer = buffer;
  sweep.type = "bandpass";
  sweep.frequency.setValueAtTime(200, start);
  sweep.frequency.exponentialRampToValueAtTime(2000, start + 1.2);
  sweep.Q.value = 0.75;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(0.24, start + 0.22);
  gain.gain.linearRampToValueAtTime(0.28, start + 0.64);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.2);
  noise.connect(sweep).connect(gain).connect(bus);
  noise.start(start);
  for (let i = 0; i < 24; i++) {
    const t = start + 0.22 + Math.random() * 1.08;
    const burst = ctx.createBufferSource(),
      volume = ctx.createGain();
    burst.buffer = buffer;
    volume.gain.setValueAtTime(0.012 + Math.random() * 0.018, t);
    volume.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
    burst.connect(volume).connect(bus);
    burst.start(t, Math.random(), 0.028);
  }
  return () => bus.disconnect();
}
