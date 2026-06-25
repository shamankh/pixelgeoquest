import { StudioCanvas } from './canvas.js';
import { FrameManager } from './frameManager.js';
import { ExportManager } from './exportManager.js';
import { ProjectManager } from './projectManager.js';
import { PhotoManager } from './photoManager.js';
import { ConfigManager } from './configManager.js';
import { BatchProcessor } from './batchProcessor.js';
import { PrintManager } from './printManager.js';
import { $, bindControls, renderFrames, setStatus } from './ui.js';

const api = window.studioAPI;
const studio = new StudioCanvas($('a4Canvas'), () => syncControls());
const frames = new FrameManager(api);
const photos = new PhotoManager(api);
const projects = new ProjectManager(api);
const settings = new ConfigManager(api);
const exporter = new ExportManager(api, $('a4Canvas'));
const printer = new PrintManager(exporter);
const batch = new BatchProcessor(api);
const syncControls = bindControls(studio);

async function refreshFrames(){ renderFrames(await frames.load(), studio.state.frame, async (frame)=>{ await studio.setFrame(frame); await settings.save({ lastFrame:frame.name }); renderFrames(frames.frames, frame, pickFrame); setStatus(`Moldura aplicada: ${frame.name}`); }); }
async function pickFrame(frame){ await studio.setFrame(frame); await settings.save({ lastFrame:frame.name }); renderFrames(frames.frames, frame, pickFrame); }

$('btnRefreshFrames').onclick=refreshFrames;
$('btnOpenPhoto').onclick=async()=>{ const file=await photos.pick(); if(file){ await studio.loadPhoto(file); setStatus(`Foto carregada na moldura ${studio.state.active}`); syncControls(); } };
$('btnExportPng').onclick=async()=>setStatus(`PNG exportado: ${await exporter.image('image/png')}`);
$('btnExportJpg').onclick=async()=>setStatus(`JPG exportado: ${await exporter.image('image/jpeg')}`);
$('btnPrint').onclick=()=>printer.print();
$('btnSave').onclick=async()=>setStatus(`Projeto salvo: ${await projects.save(studio.serialize())}`);
$('btnOpenProject').onclick=async()=>{ const project=await projects.open(); if(project){ await studio.hydrate(project); syncControls(); setStatus('Projeto aberto.'); } };
$('btnBatch').onclick=async()=>{ const folder=await batch.selectFolder(); setStatus(folder ? `Pasta selecionada para lote: ${folder}. A geração multipágina será expandida na Sprint 8.` : 'Seleção de lote cancelada.'); };
$('btnFrameEditor').onclick=()=>{ setStatus('Modo editor: arraste no canvas para definir a área da foto da moldura atual.'); startFrameEditor(); };

function startFrameEditor(){ let start=null; const canvas=$('a4Canvas'); canvas.classList.add('frame-editor-cursor'); const move=(event)=>{ if(!start) return; studio.render(); const p=studio.point(event); const ctx=canvas.getContext('2d'); ctx.strokeStyle='#ff6b00'; ctx.lineWidth=10; ctx.strokeRect(Math.min(start.x,p.x),Math.min(start.y,p.y),Math.abs(start.x-p.x),Math.abs(start.y-p.y)); }; const up=async(event)=>{ const end=studio.point(event); canvas.removeEventListener('pointermove',move); canvas.removeEventListener('pointerup',up); canvas.classList.remove('frame-editor-cursor'); if(!studio.state.frame) return setStatus('Selecione uma moldura PNG antes de salvar a área.'); const yOffset=Math.min(start.y,end.y) >= 1754 ? 1754 : 0; const rect={ x:Math.round(Math.min(start.x,end.x)), y:Math.round(Math.min(start.y,end.y)-yOffset), w:Math.round(Math.abs(start.x-end.x)), h:Math.round(Math.abs(start.y-end.y)) }; await api.saveFrameConfig({ name:studio.state.frame.name, config:{ photoRect:rect } }); studio.state.frame.config={ photoRect:rect }; studio.render(); setStatus(`Configuração salva para ${studio.state.frame.name}`); }; canvas.addEventListener('pointerdown', event=>{ start=studio.point(event); canvas.addEventListener('pointermove',move); canvas.addEventListener('pointerup',up,{once:true}); }, { once:true }); }

await settings.load();
await refreshFrames();
syncControls();
setInterval(()=>projects.save(studio.serialize()).catch(()=>{}), 120000);
