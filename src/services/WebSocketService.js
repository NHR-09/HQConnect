class WebSocketService {
  constructor() {
    this.ws = null;
    this.listeners = {};
    this.baseUrl = '10.0.2.2'; // Emulator localhost mapping
  }

  connect() {
    try {
      this.ws = new WebSocket(`ws://${this.baseUrl}:8080`);
      
      this.ws.onopen = () => console.log('WebSocket connected');
      this.ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (this.listeners[data.type]) {
          this.listeners[data.type].forEach(callback => callback(data));
        }
      };
      this.ws.onclose = () => console.log('WebSocket disconnected');
      this.ws.onerror = (error) => console.log('WebSocket error:', error);
    } catch (error) {
      console.log('WebSocket connection failed:', error);
    }
  }

  send(data) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  on(type, callback) {
    if (!this.listeners[type]) this.listeners[type] = [];
    this.listeners[type].push(callback);
  }

  off(type, callback) {
    if (this.listeners[type]) {
      this.listeners[type] = this.listeners[type].filter(cb => cb !== callback);
    }
  }

  async fetchUsers() {
    try {
      const response = await fetch(`http://${this.baseUrl}:8080/users`);
      return await response.json();
    } catch (error) {
      console.error('Failed to fetch users:', error);
      return [];
    }
  }
}

export default new WebSocketService();