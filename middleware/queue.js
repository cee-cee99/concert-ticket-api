class TicketQueue {
  constructor() { this.queues = {}; this.processing = {}; }
  addToQueue(concertId, userId, quantity = 1) {
    if (!this.queues[concertId]) this.queues[concertId] = [];
    const entry = { userId, timestamp: Date.now(), quantity, position: this.queues[concertId].length + 1 };
    this.queues[concertId].push(entry);
    return entry;
  }
  getQueuePosition(concertId, userId) {
    if (!this.queues[concertId]) return null;
    const entry = this.queues[concertId].find(e => e.userId === userId);
    return entry ? entry.position : null;
  }
  getNextInQueue(concertId) {
    if (!this.queues[concertId] || this.queues[concertId].length === 0) return null;
    return this.queues[concertId][0];
  }
  processBooking(concertId, userId) {
    if (!this.queues[concertId]) return false;
    const index = this.queues[concertId].findIndex(e => e.userId === userId);
    if (index !== -1) { this.queues[concertId].splice(index, 1); return true; }
    return false;
  }
  getQueueStats(concertId) {
    return { concertId, totalInQueue: this.queues[concertId]?.length || 0, isProcessing: this.processing[concertId] || false };
  }
  clearQueue(concertId) { delete this.queues[concertId]; }
}
const ticketQueue = new TicketQueue();
module.exports = { ticketQueue };
