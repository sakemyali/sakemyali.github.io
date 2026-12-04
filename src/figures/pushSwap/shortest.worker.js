import { shortestMoves } from './shortest.js';

self.onmessage = (event) => self.postMessage(shortestMoves(event.data));
