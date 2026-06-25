export class PhotoManager { constructor(api){ this.api=api; } async pick(){ const [file]=await this.api.openImages(); return file; } }
