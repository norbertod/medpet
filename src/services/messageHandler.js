import whatsappService from './whatsappService.js';
import appendToSheet from './googleSheetsService.js';

import phoneHelper from '../utils/phoneHelper.js';
import openAiService from './openAiService.js';

class MessageHandler {

  constructor() {
    this.appointmentState = {};
    this.assistandState = {};
  }

  async handleIncomingMessage(message, senderInfo) {
    const fromNumber = phoneHelper.formatNumber(message.from);
    console.log('message.from original:', message.from, '→ formateado:', fromNumber);
    if (message?.type === 'text') {
      const incomingMessage = message.text.body.toLowerCase().trim();
      if (this.isGreeting(incomingMessage)) {
        await this.sendWelcomeMessage(fromNumber, message.id, senderInfo);
        await this.sendWelcomeMenu(fromNumber);
      } else if (incomingMessage === 'media') {
        await this.sendMedia(fromNumber);
      } else if (this.appointmentState[fromNumber]) {
        await this.handleAppointmentFlow(fromNumber, incomingMessage);
      } else if (this.assistandState[fromNumber]) {
        await this.handleAssistantFlow(fromNumber, incomingMessage);
      }
      else {
        await this.handleMenuOption(fromNumber, incomingMessage);
      }
      await whatsappService.markAsRead(message.id);
    } else if (message?.type === 'interactive') {
      //const option = message?.interactive?.button_reply?.title.toLowerCase().trim();
      const option = message?.interactive?.button_reply.id;
      await this.handleMenuOption(fromNumber, option);
      await whatsappService.markAsRead(message.id);
    }
  }

  isGreeting(message) {
    const greetings = ['hola', 'hello', 'hi', 'hey', 'buenos días', 'buenas tardes', 'buenas noches'];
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

  async sendWelcomeMessage(to, messageId, senderInfo) {
    const name = this.getSenderName(senderInfo)
    const welcomeMessage = `Hola ${name}, Bienvenido a MEDPET , Tu tienda de mascotas en linea.
¿En qué podemos ayudarte hoy?`;
    await whatsappService.sendMessage(to, welcomeMessage, messageId);
  }

  async sendWelcomeMenu(to) {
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
      case 'option_1':
        this.appointmentState[to] = { step: 'name' }
        response = "Por favor, ingresa tu nombre:";
        break;
      case 'option_2':
        this.assistandState[to] = { step: 'question' };
        response = "Realiza tu consulta";
        break
      case 'option_3':
        response = 'Te esperamos en nuestra sucursal.';
        await this.sendLocation(to);
        break
      case 'option_6':
        response = "Si esto es una emergencia, te invitamos a llamar a nuestra linea de atención"
        await this.sendContact(to);
      default:
        response = "Lo siento, no entendí tu selección, Por Favor, elige una de las opciones del menú."
    }
    await whatsappService.sendMessage(to, response);
  }

  async sendMedia(to) {
    // const mediaUrl = 'https://s3.amazonaws.com/gndx.dev/medpet-audio.aac';
    // const caption = 'Bienvenida';
    // const type = 'audio';

    // const mediaUrl = 'https://s3.amazonaws.com/gndx.dev/medpet-imagen.png';
    // const caption = 'Esto es una Imagen!';
    // const type = 'image';

    // const mediaUrl = 'https://s3.amazonaws.com/gndx.dev/medpet-video.mp4';
    // const caption = 'Esto es una video!';
    // const type = 'video';

    const mediaUrl = 'https://s3.amazonaws.com/gndx.dev/medpet-file.pdf';
    const caption = 'Esto es un PDF!';
    const type = 'document';

    await whatsappService.sendMediaMessage(to, type, mediaUrl, caption);
  }

  completeAppointment(to) {
    const apointment = this.appointmentState[to];
    // /Libera la memoria de lo que estaba antes
    if (apointment) {
      delete this.appointmentState[to];
    }

    const userData = [
      to,
      apointment.name,
      apointment.petName,
      apointment.petType,
      apointment.reason,
      new Date().toISOString()
    ];
    //console.log('Cita Completa:', userData);
    appendToSheet(userData);

    return `Gracias por agendar tu cita.
    Resumen de tu cita:
    Nombre: ${apointment.name}
    Nombre de la Mascota: ${apointment.petName}
    Tipo de Mascota: ${apointment.petType}
    Motivo de Consulta: ${apointment.reason}
    
    Nos pondremos en contacto contigo pronto para confirmar la fecha y hora de tu cita.`;
  }

  async handleAppointmentFlow(to, message) {
    const state = this.appointmentState[to];
    let response;

    switch (state.step) {
      case 'name':
        state.name = message;
        state.step = 'petName';
        response = "Gracias, Ahora, Cual es el nombre de tu Mascota?"
        break;
      case 'petName':
        state.petName = message;
        state.step = 'petType';
        response = 'Que tipo de mascota es? (por ejemplo: perro, gato, huron, etc.)'
        break;
      case 'petType':
        state.petType = message;
        state.step = 'reason';
        response = 'Cual es el motivo de la Consulta?';
        break;
      case 'reason':
        state.reason = message;
        response = this.completeAppointment(to);
        break;
    }
    await whatsappService.sendMessage(to, response);
  }

  async handleAssistantFlow(to, message) {
    const state = this.assistandState[to];
    let response;

    const menuMessage = "¿La respuesta fue de tu ayuda?";
    const buttons = [
      { type: 'reply', reply: { id: 'option_4', title: "Si, Gracias" } },
      { type: 'reply', reply: { id: 'option_5', title: 'Hacer otra pregunta' } },
      { type: 'reply', reply: { id: 'option_6', title: 'Emergencia' } }
    ];

    if (state.step === 'question') {
      console.log('Llamando a OpenAI con:', message);
      response = await openAiService(message);
      console.log('Respuesta de OpenAI:', response);
    }

    delete this.assistandState[to];
    await whatsappService.sendMessage(to, response || 'Lo siento, no pude procesar tu consulta.');
    await whatsappService.sendInteractiveButtons(to, menuMessage, buttons);
  }

  async sendContact(to) {
    const contact = {
      addresses: [
        {
          street: "123 Calle de las Mascotas",
          city: "Ciudad",
          state: "Estado",
          zip: "12345",
          country: "País",
          country_code: "PA",
          type: "WORK"
        }
      ],
      emails: [
        {
          email: "contacto@medpet.com",
          type: "WORK"
        }
      ],
      name: {
        formatted_name: "MedPet Contacto",
        first_name: "MedPet",
        last_name: "Contacto",
        middle_name: "",
        suffix: "",
        prefix: ""
      },
      org: {
        company: "MedPet",
        department: "Atención al Cliente",
        title: "Representante"
      },
      phones: [
        {
          phone: "+1234567890",
          wa_id: "1234567890",
          type: "WORK"
        }
      ],
      urls: [
        {
          url: "https://www.medpet.com",
          type: "WORK"
        }
      ]
    };

    await whatsappService.sendContactMessage(to, contact);
  }

  async sendLocation(to) {
    const latitude = 6.2071694;
    const longitude = -75.574607;
    const name = 'Platzi Medellín';
    const address = 'Cra. 43A #5A - 113, El Poblado, Medellín, Antioquia.'

    await whatsappService.sendLocationMessage(to, latitude, longitude, name, address);
  }
}

export default new MessageHandler();