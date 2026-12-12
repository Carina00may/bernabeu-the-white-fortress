import {captureMode} from '../capture';
import { approvedCaption } from '../integration';
import { stadiumArt } from './objects';
import { stops } from './layout';
export interface Pass {
  name: string;
  number: string;
  tone: string;
  date: string;
  serial: string;
  seen: string[];
  cards: string[];
}
const key = 'bernabeu.visitor.v2';
export function loadPass(): Pass {
  const d = new Date(),
    date = [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, '0'),
      String(d.getDate()).padStart(2, '0'),
    ].join('.');
  let raw: Partial<Pass> = {};
  try {
    if(!captureMode)raw = JSON.parse(localStorage.getItem(key) || '{}') || {};
  } catch {}
  return {
    name: approvedCaption(String(raw.name || 'Madrid Fan').slice(0, 18)),
    number: /^\d{1,2}$/.test(raw.number || '') ? raw.number! : '7',
    tone: raw.tone === 'violet' ? 'violet' : 'white',
    date: raw.date || date,
    serial: raw.serial || String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0'),
    seen: Array.isArray(raw.seen) ? raw.seen.filter((s) => stops.some((v) => v.id === s)) : [],
    cards: Array.isArray(raw.cards) ? raw.cards.filter((s) => typeof s === 'string') : [],
  };
}
export function savePass(p: Pass) {
  if(captureMode)return;
  try {
    localStorage.setItem(key, JSON.stringify(p));
  } catch {
    window.dispatchEvent(new Event('visitor-storage-unavailable'));
  }
}
export function drawPass(c: HTMLCanvasElement, v: Pass, certificate = false) {
  c.width = 1000;
  c.height = certificate ? 690 : 560;
  const p = c.getContext('2d')!,
    H = c.height;
  p.fillStyle = '#eee6d4';
  p.fillRect(0, 0, 1000, H);
  p.fillStyle = '#1a2b41';
  p.fillRect(0, 0, 1000, 200);
  stadiumArt(p, 595, 7, 365, 174);
  p.fillStyle = '#d8c298';
  p.font = '17px sans-serif';
  p.fillText('M A D R I D   /   E S P A Ñ A', 40, 48);
  p.fillStyle = '#f6edda';
  p.font = '63px Georgia';
  p.fillText('Bernabéu Tour', 38, 131);
  p.font = '18px sans-serif';
  p.fillText(certificate ? 'CERTIFICADO DE VISITA' : 'PASE DE VISITANTE', 42, 167);
  p.fillStyle = '#675d52';
  p.font = '16px sans-serif';
  p.fillText('VISITANTE   /   参观人', 40, 246);
  p.fillText('FECHA   /   日期', 640, 246);
  p.font = '35px Georgia';
  p.fillStyle = '#1f2b36';
  p.fillText(v.name, 40, 297, 550);
  p.fillText(v.date, 640, 297);
  p.strokeStyle = '#a69778';
  p.setLineDash([6, 6]);
  p.beginPath();
  p.moveTo(0, 329);
  p.lineTo(1000, 329);
  p.stroke();
  p.setLineDash([]);
  stops.forEach((s, i) => {
    const x = 44 + (i % 6) * 157,
      y = 363 + Math.floor(i / 6) * 57,
      ok = v.seen.includes(s.id);
    p.fillStyle = ok ? '#2e584e' : '#9b9387';
    p.font = '17px sans-serif';
    p.fillText((ok ? '●' : '○') + ' ' + s.name, x, y + 15);
  });
  p.fillStyle = '#1d3044';
  p.fillRect(0, H - 68, 1000, 68);
  p.fillStyle = '#dccaac';
  p.font = '19px monospace';
  p.fillText('B  /  ' + v.serial, 40, H - 26);
  p.fillText(v.seen.length + ' / ' + stops.length, 808, H - 26);
  if (certificate) {
    p.fillStyle = '#655a49';
    p.font = '35px Georgia';
    p.fillText('Recuerdo de una visita al Bernabéu', 40, 548);
  }
}

let capturePhotos:string[]=[];
export function savePhoto(thumbnail:string){
  const photos=[thumbnail,...readPhotos()].slice(0,6);
  if(captureMode)capturePhotos=photos;
  else localStorage.setItem('bernabeu.match.photos',JSON.stringify(photos));
}
export function readPhotos(): string[] {
    if(captureMode)return capturePhotos.slice();
    try {
      const data: unknown = JSON.parse(localStorage.getItem('bernabeu.match.photos') || '[]');
      return Array.isArray(data)
        ? data.filter((v): v is string => typeof v === 'string' && v.startsWith('data:image/jpeg;base64,'))
        : [];
    } catch {
      return [];
    }
  }
