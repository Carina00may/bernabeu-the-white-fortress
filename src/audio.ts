// All ambience is synthesized locally. The listener's zone controls filtering and echo.
export class Ambience {
  private ctx?: AudioContext;
  private master?: GainNode;
  private filter?: BiquadFilterNode;
  private echo?: GainNode;
  private hum?: GainNode;
  private crowd?: GainNode;
  private crowdTone?: BiquadFilterNode;
  private crowdPosition?: StereoPannerNode;
  private terraces:{voice:GainNode;pan:StereoPannerNode;vowel:BiquadFilterNode;pitch:OscillatorNode}[]=[];
  private exhibitPan = 0;
  private tourZone = '';
  private motor = 0;
  selectedVolume=false;
  ambientEnabled=true;
  residentMusic:boolean|null=null;
  private ambientMix?:GainNode;
  volume = 0;
  async set(value: number) {
    if (!this.ctx && value > 0) {
      try{this.ctx=new AudioContext();}catch{
        window.dispatchEvent(new Event('stadium-audio-blocked'));return;
      }
      const ctx=this.ctx,mix=this.master=ctx.createGain();
      mix.gain.value = 0;
      mix.connect(ctx.destination);
      const ambient=this.ambientMix=ctx.createGain();ambient.connect(mix);
      const data = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate),
        a = data.getChannelData(0);
      let last = 0;
      for (let i = 0; i < a.length; i++) {
        last = 0.83 * last + 0.17 * (Math.random() * 2 - 1);
        a[i] = last;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = data;
      noise.loop = true;
      const filter = (this.filter = ctx.createBiquadFilter());
      filter.type = 'lowpass';
      noise.connect(filter).connect(ambient);
      const crowdTone = (this.crowdTone = ctx.createBiquadFilter()),
        crowd = (this.crowd = ctx.createGain()),
        pan = (this.crowdPosition = ctx.createStereoPanner());
      crowdTone.type = 'bandpass';
      crowdTone.Q.value = 0.62;
      crowdTone.frequency.value = 810;
      crowd.gain.value = 0;
      noise.connect(crowdTone).connect(crowd).connect(pan).connect(ambient);
      const echo = (this.echo = ctx.createGain()),
        delay = ctx.createDelay();
      delay.delayTime.value = 0.22;
      filter.connect(delay).connect(echo).connect(delay);
      echo.connect(ambient);
      const osc = ctx.createOscillator(),
        hum = (this.hum = ctx.createGain());
      osc.frequency.value = 51;
      osc.connect(hum).connect(ambient);
      hum.gain.value = 0.005;
      // Three independent vowel formants approximate distant sung terrace responses.
      for(let i=0;i<3;i++){
        const pitch=ctx.createOscillator(),voice=ctx.createGain(),pan=ctx.createStereoPanner(),vowel=ctx.createBiquadFilter();
        pitch.type='sawtooth';pitch.detune.value=i*4-4;vowel.type='bandpass';vowel.Q.value=1.12;voice.gain.value=0;
        pitch.connect(vowel).connect(voice).connect(pan).connect(ambient);voice.connect(echo);pitch.start();
        this.terraces.push({voice,pan,vowel,pitch});
      }
      osc.start();
      noise.start();
    }
    this.volume = value;
    if (this.ctx) {
      this.ambientMix!.gain.setTargetAtTime(this.ambientEnabled?1:0,this.ctx.currentTime,.15);
      try{await this.ctx.resume();}catch{window.dispatchEvent(new Event('stadium-audio-blocked'));return;}
      this.master!.gain.setTargetAtTime(value * 0.3, this.ctx.currentTime, 0.12);
    }
  }
  cue(kind: string) {
    if (!this.ctx || !this.master || !this.volume) return;
    const ctx = this.ctx,
      t = ctx.currentTime,
      osc = ctx.createOscillator(),
      gain = ctx.createGain();
    if(kind==='music'&&this.residentMusic===false || kind!=='music'&&!this.ambientEnabled)return;
    const music = kind === 'music',
      foot = kind === 'step' || kind === 'echo',
      dur = music ? 1.9 : kind === 'lift' ? 0.65 : 0.17;
    osc.type = kind === 'shutter' ? 'square' : kind === 'door' ? 'triangle' : 'sine';
    const hz = music
      ? [196, 246.94, 293.66][Math.floor(t / 3.4) % 3]
      : foot
        ? 98
        : kind === 'door'
          ? 130
          : kind === 'lift'
            ? 390
            : 615;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(music ? hz : hz * 0.47, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(music ? 0.033 : foot ? 0.23 : 0.12, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const pan = ctx.createStereoPanner();
    pan.pan.value = music ? this.exhibitPan : 0;
    osc.connect(gain).connect(pan).connect(this.master);
    if (kind === 'echo') gain.connect(this.echo!);
    osc.start(t);
    osc.stop(t + dur + 0.02);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
      pan.disconnect();
    };
  }
  tourSound(zone: string, x: number, z: number, headingX: number, headingZ: number) {
    this.tourZone = zone;
    this.motor =
      zone === 'hall' ? Math.max(0, 1 - Math.hypot(x + 96.24, Math.max(0, Math.abs(z + 20.2) - 9.8)) / 5) : 0;
    if (!this.ctx || !this.crowd || !this.volume) return;
    const t = this.ctx.currentTime,
      dx = -35 - x,
      dz = -z,
      length = Math.max(0.01, Math.hypot(dx, dz));
    const towardExit =
      zone === 'passage'
        ? Math.max(0, Math.min(1, (x + 76) / 37))
        : zone === 'touch'
          ? 1
          : zone === 'suite'
            ? 0.17
            : zone === 'stands'
              ? 0.61
              : 0;
    this.crowd.gain.setTargetAtTime(
      towardExit * (1.5 + 0.45 * Math.sin(t * 1.4) + 0.23 * Math.cos(t * 2.17)),
      t,
      0.42,
    );
    this.crowdTone!.frequency.setTargetAtTime(360 + 1650 * towardExit, t, 0.4);
    this.crowdPosition!.pan.setTargetAtTime(
      Math.max(-1, Math.min(1, (-headingZ * dx + headingX * dz) / length)),
      t,
      0.21,
    );
    const ex = -82 - x,
      ez = -3.4 - z;
    this.exhibitPan = Math.max(
      -1,
      Math.min(1, (-headingZ * ex + headingX * ez) / Math.max(1, Math.hypot(ex, ez))),
    );
  }
  matchMix(energy:number, distance:number, pan:number, indoor:number){
    if(!this.ctx||!this.crowd)return;
    const t=this.ctx.currentTime;
    this.terraces.forEach(({voice,pan:panner,vowel,pitch},i)=>{
      const phrase=(t+i*.41)%8.2,beat=Math.max(0,Math.sin(phrase*Math.PI*1.48)),envelope=Math.sin(Math.PI*phrase/8.2)**2;
      const level=energy*(.005+.031*beat*envelope)*(1-.84*indoor);
      voice.gain.setTargetAtTime(level,t,.13);panner.pan.setTargetAtTime(Math.max(-1,Math.min(1,(i-1)*.65+pan*.32)),t,.3);
      pitch.frequency.setTargetAtTime([123.47,146.83,164.81,138.59][Math.floor((phrase+i*.8)/2.2)%4]*(1+i*.008),t,.08);
      vowel.frequency.setTargetAtTime(420+210*beat+82*i,t,.2);
    });
    this.crowd.gain.setTargetAtTime(energy*(1.6+.32*Math.sin(t*2.13)+.14*Math.sin(t*3.73))/(1+distance*.003)*(1-.72*indoor),t,.24);
    this.crowdTone!.frequency.setTargetAtTime((700+energy*575)*(1-.69*indoor),t,.34);
    this.crowdPosition!.pan.setTargetAtTime(pan*.72,t,.22);
  }
  matchCue(kind:'whistle'|'kick'|'net'|'clap',pan=0){
    if(!this.ctx||!this.master||!this.volume)return;
    const ctx=this.ctx,t=ctx.currentTime,osc=ctx.createOscillator(),amp=ctx.createGain(),stereo=ctx.createStereoPanner();
    const whistle=kind==='whistle',dur=whistle?.39:kind==='net'?.27:.09;
    osc.type=whistle?'sine':'triangle';osc.frequency.setValueAtTime(whistle?2210:kind==='kick'?169:480,t);
    osc.frequency.exponentialRampToValueAtTime(whistle?2440:48,t+dur);
    amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(whistle?.15:.31,t+.012);
    amp.gain.exponentialRampToValueAtTime(.0001,t+dur);stereo.pan.value=pan;
    osc.connect(amp).connect(stereo).connect(this.master);amp.connect(this.echo!);
    osc.start();osc.stop(t+dur+.02);osc.onended=()=>{osc.disconnect();amp.disconnect();stereo.disconnect();};
  }
  update(wet: number, night: number, zone: 'city' | 'pitch' | 'tunnel' | 'stands', roofClosure=0, underground=false) {
    if (!this.ctx || !this.volume) return;
    const t = this.ctx.currentTime;
    this.filter!.frequency.setTargetAtTime(
      (this.tourZone === 'shop'
        ? 780 + 110 * Math.sin(t * 0.72)
        : this.tourZone === 'cups'
          ? 145
          : zone === 'city'
            ? 560
            : 230) +
        wet * (this.tourZone && this.tourZone !== 'sky' ? 240 : 2800) +
        70 * Math.sin(t * 0.33),
      t,
      0.15,
    );
    this.echo!.gain.setTargetAtTime(zone === 'tunnel' ? 0.52 : zone === 'city' ? 0.04 : 0.26+.14*roofClosure, t, 0.15);
    this.hum!.gain.setTargetAtTime(
      (underground?.095:.007) + this.motor * 0.1 + 0.022 * night + (zone === 'city' ? 0.012 * (1 + Math.sin(t * 0.28)) : 0),
      t,
      0.15,
    );
  }
}
