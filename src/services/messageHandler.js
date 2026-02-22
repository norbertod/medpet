import whatsappService from './whatsappService.js';

class MessageHandler {
  async handleIncomingMessage(message) {
    if (message?.type === 'text') {
      const incomingMessage = message.text.body.toLowerCase().trim();
      const fromNumber = this.formatNumber(message.from);

      if(this.isGreeting(incomingMessage)) {
        await this.sendwelcomeMessage(fromNumber, message.id);
      }else {
        const response = `Echo: ${message.text.body}`;
        await whatsappService.sendMessage(fromNumber, response, message.id);
      }      
      await whatsappService.markAsRead(message.id);
    }
  }

  isGreeting(message) {
    const greetings = ['hola', 'hello', 'hi', 'hey','buenos días', 'buenas tardes', 'buenas noches'];
    return greetings.includes(message);
  }

  async sendwelcomeMessage(to, messageId) {
    const welcomeMessage = "Hola, Bienvenido a nuestro servicio de Veterinaria Online." +
    "¿En qué podemos ayudarte hoy?";
    await whatsappService.sendMessage(to, welcomeMessage, messageId);
  }

    formatNumber(to) {
    if (to.startsWith("549") && to.length === 13) {
      return to.replace(/^549/, "54");
    }
    return to;
  }
}

export default new MessageHandler();