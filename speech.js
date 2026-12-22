// Inference stays on this device. Remote requests are static engine/model downloads only.
import {pipeline,env} from './vendor/asr.js?v=150';
let engine;
async function load(precise){
 env.allowLocalModels=false;env.useBrowserCache=true;
 const wasm=env.backends.onnx.wasm;
 wasm.numThreads=1;wasm.proxy=false;
 const file='@huggingface/transformers@3.8.1/dist/ort-wasm-simd-threaded.jsep.wasm';
 const cache=await self.caches?.open('nex-model-1').catch(()=>null);
 const key=new URL('./runtime-3.8.1.wasm',location.href).href;
 let resp=await cache?.match(key);
 if(!resp){
  for(const root of ['https://cdn.jsdelivr.net/npm/','https://unpkg.com/']){
   try{
    const r=await fetch(root+file,{credentials:'omit',integrity:'sha256-xGZV6KlK/EUzjUyyuEBHX4jlAS1SRQmRblBQecAL+jk=',signal:AbortSignal.timeout(60000)});
    if(!r.ok)continue;
    resp=r;await cache?.put(key,r.clone()).catch(()=>{});break
   }catch{}
  }
 }
 if(!resp)throw Error('runtime');
 wasm.wasmPaths=new URL('./vendor/',self.location.href).href; wasm.wasmBinary=await resp.arrayBuffer();
 postMessage({status:'Загружаем модель речи…'});
 const create=(name,revision)=>pipeline('automatic-speech-recognition','Xenova/whisper-'+name,{revision,device:'wasm',dtype:'q8'});
 if(precise){
  try{return await create('small','2d67713f236afa48a18992566e7647f6ca848e13')}
  catch{postMessage({status:'Открываем стандартную модель…'})}
 }
 try{
  return await create('base','64da57285918e20ea79ea5c88eed7197933abaa8')
 }catch{
  postMessage({status:'Открываем компактную модель…'});
  return create('tiny','5332fcc35e32a33b86612b9a57a89be7906102b1')
 }
}
self.onmessage=async({data})=>{
 try{
  engine??=await load(data.precise);postMessage({status:'Распознаём речь…'});
  const params={task:'transcribe',chunk_length_s:27,stride_length_s:4,return_timestamps:false,do_sample:false,no_repeat_ngram_size:5};
  if(data.language&&data.language!=='auto')params.language=data.language;
  const out=await engine(data.audio,params);
  postMessage({text:out.text})
 }catch(e){postMessage({error:true,reason:e?.message?.slice(0,160)})}
};
