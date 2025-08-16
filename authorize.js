const { google } = require('googleapis');
const path = require('path');
const fs = require('fs');
const readlineSync = require('readline-sync');

// Carrega o arquivo de credenciais
const CREDENTIALS_PATH = path.join(__dirname, 'credentials_old.json');
const TOKEN_PATH = path.join(__dirname, 'token.json');
const SCOPES = ['https://www.googleapis.com/auth/gmail.readonly'];

async function authorize() {
  const credentials = JSON.parse(fs.readFileSync(CREDENTIALS_PATH));
  const { client_secret, client_id, redirect_uris } = credentials.installed;
  const oAuth2Client = new google.auth.OAuth2(client_id, client_secret, redirect_uris[0]);

  // Gera a URL de autorização
  const authUrl = oAuth2Client.generateAuthUrl({
    access_type: 'offline', // 'offline' é ESSENCIAL para obter o refresh_token
    scope: SCOPES,
  });

  console.log('Autorize este aplicativo visitando esta URL:');
  console.log(authUrl);

  // Pede ao usuário para colar o código de autorização
  const code = readlineSync.question('Cole o código da URL de redirecionamento aqui: ');

  try {
    const { tokens } = await oAuth2Client.getToken(code);
    oAuth2Client.setCredentials(tokens);

    // Salva o token, incluindo o precioso refresh_token
    fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens));
    console.log('Token salvo com sucesso em', TOKEN_PATH);
    console.log('O refresh_token é:', tokens.refresh_token);
    console.log('Você não precisará executar este script novamente.');
  } catch (err) {
    console.error('Erro ao tentar obter o token de acesso', err.message);
  }
}

authorize();