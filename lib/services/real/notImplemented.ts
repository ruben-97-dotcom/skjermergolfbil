export class NotImplementedError extends Error {
  constructor(what: string) {
    super(`${what} er ikke implementert ennå (se docs/ROADMAP.md)`);
    this.name = "NotImplementedError";
  }
}
