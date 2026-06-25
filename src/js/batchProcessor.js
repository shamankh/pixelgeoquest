export class BatchProcessor { constructor(api){ this.api=api; } async selectFolder(){ return this.api.openFolder(); } }
