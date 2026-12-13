export interface Subscription { (): void; readonly ready: Promise<unknown> }
export interface Bridge {
  readonly hosted: boolean;
  info(): Promise<unknown>;
  request<T = unknown>(method: string, params?: unknown): Promise<T>;
  on<T = unknown>(event: string, listener: (data: T, meta: unknown) => void): Subscription;
}
export function connect(load?: () => Promise<{ default: Bridge }>): Promise<Bridge>;
