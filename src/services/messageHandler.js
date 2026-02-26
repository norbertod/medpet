import whatsappService from './whatsappService.js';
import phoneHelper from '../utils/phoneHelper.js';

class MessageHandler {
  async handleIncomingMessage(message, senderInfo) {
    if (message?.type === 'text') {
      const incomingMessage = message.text.body.toLowerCase().trim();
      const fromNumber = phoneHelper.formatNumber(message.from);

      if(this.isGreeting(incomingMessage)) {
        await this.sendwelcomeMessage(fromNumber, message.id, senderInfo);
        await this.sendwelcomeMenu(fromNumber);
      }else {
        const response = `Echo: ${message.text.body}`;
        await whatsappService.sendMessage(fromNumber, response, message.id);
      }      
      await whatsappService.markAsRead(message.id);
    } else if(message?.type === 'interactive') {
      const option = message.interactive?.button_reply?.title.toLowerCase().trim();
      await this.handleMenuOption(phoneHelper.formatNumber(message.from), option);
      await whatsappService.markAsRead(message.id);
    }
  }

  isGreeting(message) {
    const greetings = ['hola', 'hello', 'hi', 'hey','buenos días', 'buenas tardes', 'buenas noches'];
    return greetings.includes(message);
  }

  getSenderName(senderInfo) {
    try {
      return senderInfo?.profile?.name || senderInfo.wa_id || "";      
    } catch (error) {
      console.log(error);
      console.log(senderInfo);
    }
  }

  async sendwelcomeMessage(to, messageId, senderInfo) {
    const name = this.getSenderName(senderInfo)
    const welcomeMessage = `Hola ${name}, Bienvenido a MEDPET , Tu tienda de mascotas en linea.
¿En qué podemos ayudarte hoy?`;
    await whatsappService.sendMessage(to, welcomeMessage, messageId);
  }

  async sendwelcomeMenu(to) {
    const menuMessage = "Elije una opcion";
    const buttons = [
      {
        type: 'reply',
        reply: {
          id: 'option_1',
          title: 'Agendar'
        }
      },
      {
        type: 'reply',
        reply: {
          id: 'option_2',
          title: 'Consultar'
        }
      },
      {
        type: 'reply',
        reply: {
          id: 'option_3',
          title: 'Ubicacion'
        }
      }
    ];

    await whatsappService.sendInteractiveButtons(to, menuMessage, buttons);
  }

  async handleMenuOption(to, option) {
    let response;
    switch (option) {
      case 'agendar':
        response = 'Agendar una Cita';
        break;
      case 'consultar':
        response = 'Realiza tu Consulta';
        break;
      case 'ubicacion':
        response = 'Esta es nuestra ubicacion';
        break;
      default:
        response = 'Opción no reconocida. Por favor, elige una opción válida.';
    }
    await whatsappService.sendMessage(to, response);
  }
}

export default new MessageHandler();