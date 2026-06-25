export class FrameManager { constructor(api){ this.api=api; this.frames=[]; } async load(){ this.frames=await this.api.listFrames(); return this.frames; } }
