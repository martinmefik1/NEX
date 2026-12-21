// 20 ms frames, downmixed and sampled at 16 kHz. Nothing is sent to the speakers.
class NexMic extends AudioWorkletProcessor{
 constructor(){super();this.sum=this.n=this.f=this.pos=0;this.samples=new Float32Array(320)}
 process(input){
  const buf=input[0]?.[0];
  if(buf)for(const sample of buf){
   this.sum+=sample;this.n++;this.f+=16000;
   if(this.f<sampleRate)continue;
   this.f-=sampleRate;this.samples[this.pos++]=this.sum/this.n;this.sum=this.n=0;
   if(this.pos===320){
    this.port.postMessage(this.samples,[this.samples.buffer]);this.samples=new Float32Array(320);this.pos=0
   }
  }
  return true
 }
}
registerProcessor('nex-mic',NexMic);
