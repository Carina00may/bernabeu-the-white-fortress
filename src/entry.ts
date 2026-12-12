import {progress} from './boot';
const loading = document.getElementById('loading')!;
function fail(message:string) {
  loading.hidden = false;
  document.getElementById('loadStatus')!.textContent = message;
  document.getElementById('retry')!.hidden = false;
}
document.getElementById('retry')!.onclick = () => location.reload();
window.addEventListener('vite:preloadError', () => fail('场景文件未能载入，请检查连接并重试。'));
const params=new URLSearchParams(location.search);
if(params.get('capture')==='1'){
  let seed=(Number(params.get('seed'))||1947)>>>0;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  document.body.classList.add('capture');
}
await progress('正在读取球场场景');
try {
  await import('./main');
} catch {
  fail('无法打开三维场景。请检查网络连接及浏览器的 WebGL 2 支持，然后重试。');
}
