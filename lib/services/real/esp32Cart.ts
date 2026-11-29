import type { CartController } from "../types";
import { NotImplementedError } from "./notImplemented";

/**
 * TODO(fase 4 – ESP32): styr reléet i bilen.
 * Alternativer:
 *  a) Web Bluetooth (Chrome på Android støtter det; GATT-tjeneste med
 *     karakteristikk for unlock/lock og batteri). Krever brukergest ved første tilkobling.
 *  b) Via backend: skjermen → Supabase → ESP32 over 4G/MQTT. Mer robust i kiosk.
 * Uansett: pakk inn i GuardedCartController så lock() aldri skjer i fart,
 * og la ESP32-firmware ha sin EGEN sperre (f.eks. hjulsensor) i tillegg.
 */
export class Esp32CartController implements CartController {
  async unlock() {
    throw new NotImplementedError("Esp32CartController.unlock");
  }
  async lock() {
    throw new NotImplementedError("Esp32CartController.lock");
  }
  async getBattery(): Promise<number | null> {
    return null;
  }
}
