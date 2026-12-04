import { EventEmitter } from "events";
import type { Response } from "express";

export interface RealtimePosEvent {
  type: "NEW_ORDER" | "ORDER_UPDATED" | "PAYMENT_CONFIRMED" | "SALE_CREATED";
  storeId: string;
  payload: unknown;
  timestamp: string;
}

class PosRealtimeBroker extends EventEmitter {
  private clients: Map<string, Set<Response>> = new Map();

  addClient(storeId: string, res: Response): void {
    if (!this.clients.has(storeId)) {
      this.clients.set(storeId, new Set());
    }
    this.clients.get(storeId)!.add(res);
  }

  removeClient(storeId: string, res: Response): void {
    const set = this.clients.get(storeId);
    if (set) {
      set.delete(res);
      if (set.size === 0) {
        this.clients.delete(storeId);
      }
    }
  }

  broadcast(event: RealtimePosEvent): void {
    this.emit("pos_event", event);
    const set = this.clients.get(event.storeId);
    if (!set) return;
    const data = `data: ${JSON.stringify(event)}\n\n`;
    for (const res of set) {
      res.write(data);
    }
  }
}

export const posRealtime = new PosRealtimeBroker();
