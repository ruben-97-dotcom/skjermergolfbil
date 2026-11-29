import type { CartController } from "../types";

/** Mock av ESP32-reléet. Logger til konsollen. */
export class MockCartController implements CartController {
  battery = 82;
  locked = true;

  async unlock() {
    this.locked = false;
    console.info("[MockCart] unlock()");
  }
  async lock() {
    this.locked = true;
    console.info("[MockCart] lock()");
  }
  async getBattery() {
    return this.battery;
  }
}
