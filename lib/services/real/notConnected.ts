/**
 * Funksjoner som ikke er koblet til klubben ennå. `available: false` skjuler dem på skjermen, så ingen tror at en beskjed er sendt.
 * TODO: koble til når klubben har bestemt det. «Spill igjennom» og alarmen finnes i SafeGolf-appen, og skal gå gjennom de samme
 * serverfunksjonene, med en egen, tilfeldig nøkkel per runde som aldri knyttes til bookingen.
 */
import type { EmergencyService, PlayThroughService, TournamentService } from "../types";

const none = () => () => {};
export const noPlayThrough: PlayThroughService = { available: false, start() {}, answer() {}, clear() {}, subscribe: none };
export const noEmergency: EmergencyService = { available: false, demo: false, send: () => Promise.reject(new Error("Ikke koblet til")), cancel: async () => {}, reset() {}, subscribe: none };
export const noTournaments: TournamentService = { available: false, join: async () => null };
