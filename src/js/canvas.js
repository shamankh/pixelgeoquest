export const A4 = { width: 2480, height: 3508, half: 1754 };
const defaultSlot = (y) => ({ photo: null, x: A4.width / 2, y, zoom: 1, rotation: 0, mirrorH: false, mirrorV: false });

export class StudioCanvas {
  constructor(canvas, onSelect) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.onSelect = onSelect;
    this.state = { active: 'top', frame: null, frameImage: null, slots: { top: defaultSlot(A4.half / 2), bottom: defaultSlot(A4.half * 1.5) } };
    this.drag = null; this.bind(); this.render();
  }
  bind() { this.canvas.addEventListener('pointerdown', e => { this.state.active = this.hit(e); this.drag = this.point(e); this.onSelect?.(this.state.active); }); window.addEventListener('pointerup', () => this.drag = null); window.addEventListener('pointermove', e => { if (!this.drag) return; const p=this.point(e), s=this.slot(); s.x += p.x-this.drag.x; s.y += p.y-this.drag.y; this.drag=p; this.render(); }); this.canvas.addEventListener('wheel', e => { e.preventDefault(); this.slot().zoom=Math.max(.1, Math.min(4, this.slot().zoom + (e.deltaY > 0 ? -.05 : .05))); this.onSelect?.(this.state.active); this.render(); }, { passive:false }); }
  point(e){ const r=this.canvas.getBoundingClientRect(); return { x:(e.clientX-r.left)*this.canvas.width/r.width, y:(e.clientY-r.top)*this.canvas.height/r.height }; }
  hit(e){ return this.point(e).y < A4.half ? 'top' : 'bottom'; }
  slot(){ return this.state.slots[this.state.active]; }
  setActive(slot){ this.state.active=slot; this.render(); }
  async loadPhoto(path){ const img=await this.image(path); this.slot().photo={ path, img }; this.center(); }
  async setFrame(frame){ this.state.frame=frame; this.state.frameImage=frame ? await this.image(frame.path) : null; this.render(); }
  image(src){ return new Promise((resolve,reject)=>{ const img=new Image(); img.onload=()=>resolve(img); img.onerror=reject; img.src=src; }); }
  update(values){ Object.assign(this.slot(), values); this.render(); }
  center(){ const y=this.state.active==='top'?A4.half/2:A4.half*1.5; Object.assign(this.slot(), { x:A4.width/2, y }); this.render(); }
  reset(){ const photo=this.slot().photo; this.state.slots[this.state.active]=defaultSlot(this.state.active==='top'?A4.half/2:A4.half*1.5); this.slot().photo=photo; this.render(); }
  remove(){ this.slot().photo=null; this.render(); }
  serialize(){ return { active:this.state.active, frame:this.state.frame, slots: Object.fromEntries(Object.entries(this.state.slots).map(([k,s])=>[k,{...s, photo:s.photo?{path:s.photo.path}:null}])) }; }
  async hydrate(project){ this.state.active=project.active||'top'; Object.assign(this.state.slots.top, project.slots?.top); Object.assign(this.state.slots.bottom, project.slots?.bottom); for (const s of Object.values(this.state.slots)) if (s.photo?.path) s.photo={ path:s.photo.path, img:await this.image(s.photo.path) }; if (project.frame) await this.setFrame(project.frame); this.render(); }
  drawPhoto(slot, clip){ const s=this.state.slots[slot]; if(!s.photo) return; const {ctx}=this; ctx.save(); ctx.beginPath(); ctx.rect(clip.x,clip.y,clip.w,clip.h); ctx.clip(); ctx.translate(s.x,s.y); ctx.rotate(s.rotation*Math.PI/180); ctx.scale(s.mirrorH?-s.zoom:s.zoom, s.mirrorV?-s.zoom:s.zoom); ctx.drawImage(s.photo.img, -s.photo.img.width/2, -s.photo.img.height/2); ctx.restore(); }
  photoRect(slot){ const cfg=this.state.frame?.config?.photoRect; const y=slot==='top'?0:A4.half; return cfg ? { x:cfg.x, y:y+cfg.y, w:cfg.w, h:cfg.h } : { x:120, y:y+120, w:A4.width-240, h:A4.half-240 }; }
  render(){ const c=this.ctx; c.clearRect(0,0,A4.width,A4.height); c.fillStyle='white'; c.fillRect(0,0,A4.width,A4.height); ['top','bottom'].forEach(slot=>{ const r=this.photoRect(slot); c.fillStyle='#eef2ff'; c.fillRect(r.x,r.y,r.w,r.h); this.drawPhoto(slot,r); if(this.state.frameImage) c.drawImage(this.state.frameImage,0,slot==='top'?0:A4.half,A4.width,A4.half); c.strokeStyle=slot===this.state.active?'#3867ff':'#cbd5e1'; c.lineWidth=8; c.strokeRect(20,slot==='top'?20:A4.half+20,A4.width-40,A4.half-40); }); c.strokeStyle='#94a3b8'; c.setLineDash([24,16]); c.beginPath(); c.moveTo(0,A4.half); c.lineTo(A4.width,A4.half); c.stroke(); c.setLineDash([]); }
}
