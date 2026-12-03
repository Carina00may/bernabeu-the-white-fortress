import {progress} from './boot';
const loading = document.getElementById('loading')!;
function fail(message:string) {
  loading.hidden = false;
  document.getElementById('loadStatus')!.textContent = message;
  document.getElementById('retry')!.hidden = false;
}
document.getElementById('retry')!.onclick = () => location.reload();
window.addEventListener('vite:preloadError', () => fail('场景文件未能载入，请检查连接并重试。'));
await progress('正在读取球场场景');
try {
  await import('./main');
} catch {
  fail('无法打开三维场景。请检查网络连接及浏览器的 WebGL 2 支持，然后重试。');
}
