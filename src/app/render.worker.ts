import { make, type Key } from '../core/make';
self.onmessage = (e: MessageEvent<Key>) => { const b = make(e.data); (self as unknown as Worker).postMessage({ id: e.data, b }, [b[0].buffer, b[1].buffer]); };
