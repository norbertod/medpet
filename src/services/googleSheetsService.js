import path from 'path';
import {google} from 'googleapis';

const sheets = google.sheets('v4');

async function addRowToSheet(auth, spreadsheetId, values) {
  const request = {
    spreadsheetId,
    range : 'reservas',
    valueInputOption: 'RAW',
    insertDataOption: 'INSERT_ROWS',
    resource: {
      values: [values],
    },
    auth,
  };

  try {
        const response = (await sheets.spreadsheets.values.append(request)).data;
        return response;

  } catch (error) {
     console.log(error);
  }
}

const appendToSheet = async (data) => {
    try {
        const auth = new google.auth.GoogleAuth({
          keyFile: path.join(process.cwd(), 'src/credentials', 'credentials.json'),
          scopes: ['https://www.googleapis.com/auth/spreadsheets'],
        });   
        
        const authClient = await auth.getClient();
        const spreadsheetId = '1H3lsXbBoVjCL0LX_9yGghan-LnHUf6F6PUQxkmy3kvQ';

        const result = await addRowToSheet(authClient, spreadsheetId, data);
        console.log('Respuesta de Sheets:', JSON.stringify(result));
        return 'Datos correctamente agregados a la hoja de cálculo';

    } catch (error) {
        console.log(error);
    }
}

export default appendToSheet;
